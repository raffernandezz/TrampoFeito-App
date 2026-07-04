import { TSearchFTSFilter } from '@/core/schemas/search.dto';
import { TWorkerSearchResult } from '@/core/schemas/worker.dto';
import { supabase } from '@/utils/supabase';
import { fixOneToOne } from '@/core/schemas/utils';

function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
) {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371; // km
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function normalizeSearchText(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

// Cache simples para coordenadas de cidades (evita múltiplas chamadas à API)
const cityCoordsCache = new Map<string, { lat: number; lng: number } | null>();

/**
 * Obtém coordenadas de uma cidade usando geocodificação
 * Usa OpenStreetMap Nominatim (gratuito, sem chave necessária)
 */
async function getCityCoordinates(
  cityName: string,
  country: string = 'Brasil'
): Promise<{ lat: number; lng: number } | null> {
  if (!cityName || !cityName.trim()) {
    return null;
  }

  // Verifica cache
  const cacheKey = `${cityName.trim().toLowerCase()}, ${country}`;
  if (cityCoordsCache.has(cacheKey)) {
    return cityCoordsCache.get(cacheKey) || null;
  }

  try {
    // Limpa o nome da cidade (remove " - Estado" se houver)
    const cleanCityName = cityName.split(' - ')[0].trim();
    
    // Monta query para Nominatim
    const query = encodeURIComponent(`${cleanCityName}, ${country}`);
    const url = `https://nominatim.openstreetmap.org/search?q=${query}&format=json&limit=1&addressdetails=1`;

    const response = await fetch(url, {
      headers: {
        'User-Agent': 'TrampoFeito-Mobile/1.0', // Nominatim requer User-Agent
      },
    });

    if (!response.ok) {
      console.warn(`Erro ao geocodificar cidade ${cleanCityName}:`, response.statusText);
      cityCoordsCache.set(cacheKey, null);
      return null;
    }

    const data = await response.json();
    
    if (Array.isArray(data) && data.length > 0) {
      const result = data[0];
      const coords = {
        lat: parseFloat(result.lat),
        lng: parseFloat(result.lon),
      };

      // Valida coordenadas
      if (!isNaN(coords.lat) && !isNaN(coords.lng)) {
        cityCoordsCache.set(cacheKey, coords);
        return coords;
      }
    }

    cityCoordsCache.set(cacheKey, null);
    return null;
  } catch (error) {
    console.warn(`Erro ao geocodificar cidade ${cityName}:`, error);
    cityCoordsCache.set(cacheKey, null);
    return null;
  }
}

/**
 * Busca profissionais em nível nacional (Brasil inteiro)
 * - Permite buscar profissionais em qualquer estado/cidade
 * - Não há restrições baseadas no estado de cadastro do usuário
 * - Clientes podem buscar trabalhadores em qualquer localização
 * - Trabalhadores podem atender em qualquer estado/cidade
 */
export async function searchWorkersFTS(filters: TSearchFTSFilter) {
  try {
    const page = filters.page || 1;
    const limit = 12;
    const offset = (page - 1) * limit;

    const useGeo =
      !!filters.nearMe &&
      typeof filters.userLat === 'number' &&
      typeof filters.userLng === 'number' &&
      typeof filters.radiusKm === 'number' &&
      filters.radiusKm > 0;

    // Termo único: barra de busca ou modal pode enviar em `search` e/ou `name` (legado URL)
    const textQuery = (filters.search?.trim() || filters.name?.trim() || '') as string;
    const normalizedQuery = normalizeSearchText(textQuery);
    const queryTokens = normalizedQuery ? normalizedQuery.split(' ').filter(Boolean) : [];
    const useClientTextFilter = queryTokens.length > 0;

    // Para busca textual sem acento, buscamos um pool maior e filtramos no cliente.
    // Isso garante match para "rafael" x "Ráfael" e profissão com/sem acento.
    const queryLimit = useGeo || useClientTextFilter ? 2000 : limit;
    const queryOffset = useGeo || useClientTextFilter ? 0 : offset;

    // users!inner quando filtrar por cidade ou por texto (inclui users.name no OR)
    const needsUsersInner = !!(filters.city || useClientTextFilter);
    const usersSelect = needsUsersInner
      ? 'users!inner(name, city, state, profile_image_url, latitude, longitude)'
      : 'users(name, city, state, profile_image_url, latitude, longitude)';
    const usersSelectNoGeo = needsUsersInner
      ? 'users!inner(name, city, state, profile_image_url)'
      : 'users(name, city, state, profile_image_url)';

    const selectWithGeo =
      `id,
        phone,
        service_category,
        service_description,
        experience,
        hourly_rate,
        average_rating,
        total_reviews,
        availability,
        ${usersSelect}`;

    const selectWithoutGeo =
      `id,
        phone,
        service_category,
        service_description,
        experience,
        hourly_rate,
        average_rating,
        total_reviews,
        availability,
        ${usersSelectNoGeo}`;

    const runQuery = async (select: string) => {
      let query = supabase
        .from('workerprofiles')
        .select(select, { count: 'exact' })
        .eq('active', true);

      if (filters.city) {
        // Extrai apenas o nome da cidade (remove " - Estado" se houver)
        // Formato do filtro: "Cidade - Estado" ou apenas "Cidade"
        // No banco: apenas "Cidade" está salvo (formato usado no site web)
        // Compatível com cidades já cadastradas no site
        const cityName = filters.city.split(' - ')[0].trim();
        // Normaliza espaços extras para garantir compatibilidade
        const normalizedCityName = cityName.replace(/\s+/g, ' ').trim();
        // Usa ilike para busca case-insensitive (funciona mesmo se houver diferenças de maiúsculas/minúsculas)
        // Busca exata (sem wildcards) para encontrar a cidade correta
        // Ex: "São Paulo" no banco será encontrado mesmo se buscar "são paulo" ou "SÃO PAULO"
        query = query.ilike('users.city', normalizedCityName);
      }

      if (filters.rating && filters.rating !== 'Todos') {
        const minRating = parseFloat(filters.rating);
        query = query.gte('average_rating', minRating);
      }

      if (filters.availability && filters.availability !== 'Todos') {
        query = query.eq('availability', filters.availability);
      }

      // Ordem estável: empates em average_rating quebravam paginação (OFFSET repetia linhas)
      query = query
        .order('average_rating', { ascending: false })
        .order('id', { ascending: true });
      query = query.range(queryOffset, queryOffset + queryLimit - 1);

      return await query;
    };

    // 1) tenta com latitude/longitude; 2) se falhar (coluna não existe), cai pro select antigo
    let data: any[] | null = null;
    let error: any = null;
    let count: number | null = null;

    {
      const res = await runQuery(selectWithGeo);
      data = (res as any).data ?? null;
      error = (res as any).error ?? null;
      count = (res as any).count ?? null;
    }

    if (error) {
      const msg = String(error?.message || error);
      const isMissingColumn =
        msg.toLowerCase().includes('latitude') ||
        msg.toLowerCase().includes('longitude') ||
        msg.toLowerCase().includes('column') ||
        msg.toLowerCase().includes('does not exist');

      if (isMissingColumn) {
        // Fallback: usa select sem latitude/longitude (colunas não existem na tabela users)
        const res = await runQuery(selectWithoutGeo);
        data = (res as any).data ?? null;
        error = (res as any).error ?? null;
        count = (res as any).count ?? null;
      }
    }

    if (error) {
      console.error('Error searching workers fts:', error);
      return {
        workers: [],
        totalCount: 0,
        totalPages: 0,
      };
    }

    let workers: TWorkerSearchResult[] = (data || []).map((item: any) => ({
      id: String(item.id),
      user_name: fixOneToOne(item.users)?.name || '',
      user_city: fixOneToOne(item.users)?.city || '',
      user_state: fixOneToOne(item.users)?.state || '',
      profile_image_url: fixOneToOne(item.users)?.profile_image_url || '',
      phone: item.phone || undefined,
      user_latitude: (fixOneToOne(item.users) as any)?.latitude ?? null,
      user_longitude: (fixOneToOne(item.users) as any)?.longitude ?? null,
      service_category: item.service_category,
      service_description: item.service_description,
      hourly_rate: item.hourly_rate,
      average_rating: item.average_rating || 0,
      total_reviews: item.total_reviews || 0,
      experience: String(item.experience),
      availability: item.availability,
    }));

    if (useClientTextFilter) {
      workers = workers.filter((w) => {
        const searchable = normalizeSearchText(
          `${w.user_name || ''} ${w.service_category || ''} ${w.service_description || ''}`
        );
        return queryTokens.every((token) => searchable.includes(token));
      });
    }

    // Aplica geo filtro no cliente
    // Se não tiver coordenadas GPS dos profissionais, usa geocodificação das cidades
    if (useGeo) {
      const lat = filters.userLat as number;
      const lng = filters.userLng as number;
      const radiusKm = filters.radiusKm as number;

      // Verifica se algum profissional tem coordenadas GPS
      const hasAnyWorkerCoords = workers.some(
        (w) =>
          typeof w.user_latitude === 'number' && typeof w.user_longitude === 'number'
      );

      // Se não houver coordenadas GPS, usa geocodificação das cidades
      if (!hasAnyWorkerCoords) {
        // Obtém coordenadas de todas as cidades únicas dos profissionais
        // Remove duplicatas e cidades vazias
        // Busca funciona em nível nacional - qualquer cidade do Brasil
        const uniqueCities = Array.from(
          new Set(
            workers
              .map(w => w.user_city)
              .filter(Boolean)
              .map(city => city.trim())
          )
        );
        const cityCoordsMap = new Map<string, { lat: number; lng: number }>();

        // Geocodifica todas as cidades em paralelo de uma vez (mais rápido)
        // Limita a 50 cidades simultâneas para não sobrecarregar a API
        const maxConcurrent = 50;
        const citiesToProcess = uniqueCities.slice(0, maxConcurrent);
        
        const coordsPromises = citiesToProcess.map(city => 
          getCityCoordinates(city, 'Brasil').then(coords => ({ city, coords }))
        );
        const results = await Promise.all(coordsPromises);
        
        results.forEach(({ city, coords }) => {
          if (coords) {
            cityCoordsMap.set(city, coords);
          }
        });

        // Calcula distâncias usando coordenadas das cidades
        // Busca funciona em nível nacional - qualquer cidade do Brasil
        const withDistance = workers
          .map((w) => {
            if (!w.user_city || !w.user_city.trim()) {
              return null;
            }

            const cityName = w.user_city.trim();
            const cityCoords = cityCoordsMap.get(cityName);
            if (!cityCoords) {
              return null; // Cidade não encontrada na geocodificação
            }

            const d = haversineDistanceKm(lat, lng, cityCoords.lat, cityCoords.lng);
            return { ...w, distance_km: d };
          })
          .filter((w): w is TWorkerSearchResult & { distance_km: number } => w !== null)
          .filter((w) => w.distance_km <= radiusKm)
          .sort((a, b) => {
            const d = a.distance_km - b.distance_km;
            if (d !== 0) return d;
            return String(a.id).localeCompare(String(b.id));
          });

        // Se não encontrou nenhum profissional no raio
        if (withDistance.length === 0) {
          return {
            workers: [],
            totalCount: 0,
            totalPages: 0,
            geoUnsupported: false,
          };
        }

        const start = (page - 1) * limit;
        const paged = withDistance.slice(start, start + limit);
        const totalCount = withDistance.length;
        const totalPages = Math.ceil(totalCount / limit);

        return {
          workers: paged,
          totalCount,
          totalPages,
          geoUnsupported: false,
        };
      }

      // Se tem coordenadas GPS, usa diretamente (comportamento original)
      const withDistance = workers
        .map((w) => {
          if (
            typeof w.user_latitude !== 'number' ||
            typeof w.user_longitude !== 'number'
          ) {
            return null;
          }
          const d = haversineDistanceKm(lat, lng, w.user_latitude, w.user_longitude);
          return { ...w, distance_km: d };
        })
        .filter((w): w is TWorkerSearchResult & { distance_km: number } => w !== null)
        .filter((w) => w.distance_km <= radiusKm)
        .sort((a, b) => {
          const d = a.distance_km - b.distance_km;
          if (d !== 0) return d;
          return String(a.id).localeCompare(String(b.id));
        });

      // Se tem coords, mas ninguém está no raio, é um "0 resultados" normal
      if (withDistance.length === 0) {
        return {
          workers: [],
          totalCount: 0,
          totalPages: 0,
          geoUnsupported: false,
        };
      }

      const start = (page - 1) * limit;
      const paged = withDistance.slice(start, start + limit);
      const totalCount = withDistance.length;
      const totalPages = Math.ceil(totalCount / limit);

      return {
        workers: paged,
        totalCount,
        totalPages,
        geoUnsupported: false,
      };
    }

    if (useClientTextFilter) {
      const totalCount = workers.length;
      const totalPages = Math.ceil(totalCount / limit);
      const paged = workers.slice(offset, offset + limit);

      return {
        workers: paged,
        totalCount,
        totalPages,
      };
    }

    const totalCount = count || 0;
    const totalPages = Math.ceil(totalCount / limit);

    return {
      workers,
      totalCount,
      totalPages,
    };
  } catch (error) {
    console.error('Error in searchWorkersFTS:', error);
    return {
      workers: [],
      totalCount: 0,
      totalPages: 0,
    };
  }
}
