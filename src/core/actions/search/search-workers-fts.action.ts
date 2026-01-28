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

    // Se for geo, buscamos um pool maior e filtramos no cliente (só se existirem coords no retorno).
    const queryLimit = useGeo ? 200 : limit;
    const queryOffset = useGeo ? 0 : offset;

    const selectWithGeo =
      `id,
        service_category,
        service_description,
        experience,
        hourly_rate,
        average_rating,
        total_reviews,
        availability,
        users (name, city, profile_image_url, latitude, longitude)`;

    const selectWithoutGeo =
      `id,
        service_category,
        service_description,
        experience,
        hourly_rate,
        average_rating,
        total_reviews,
        availability,
        users (name, city, profile_image_url)`;

    const runQuery = async (select: string) => {
      let query = supabase
        .from('workerprofiles')
        .select(select, { count: 'exact' })
        .eq('active', true);

      if (filters.city) {
        query = query.eq('users.city', filters.city);
      }

      if (filters.rating && filters.rating !== 'Todos') {
        const minRating = parseFloat(filters.rating);
        query = query.gte('average_rating', minRating);
      }

      if (filters.availability && filters.availability !== 'Todos') {
        query = query.eq('availability', filters.availability);
      }

      if (filters.search) {
        query = query.or(
          `service_category.ilike.%${filters.search}%,service_description.ilike.%${filters.search}%`
        );
      }

      query = query.order('average_rating', { ascending: false });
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
      const isMissingGeoColumn =
        msg.toLowerCase().includes('latitude') ||
        msg.toLowerCase().includes('longitude') ||
        msg.toLowerCase().includes('column') ||
        msg.toLowerCase().includes('does not exist');

      if (isMissingGeoColumn) {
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
      id: item.id,
      user_name: fixOneToOne(item.users)?.name || '',
      user_city: fixOneToOne(item.users)?.city || '',
      profile_image_url: fixOneToOne(item.users)?.profile_image_url || '',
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

    // Aplica geo filtro no cliente (somente se tiver coords dos profissionais)
    if (useGeo) {
      const lat = filters.userLat as number;
      const lng = filters.userLng as number;
      const radiusKm = filters.radiusKm as number;

      const hasAnyWorkerCoords = workers.some(
        (w) =>
          typeof w.user_latitude === 'number' && typeof w.user_longitude === 'number'
      );

      const withDistance = workers
        .map((w) => {
          if (
            typeof w.user_latitude !== 'number' ||
            typeof w.user_longitude !== 'number'
          ) {
            return w;
          }
          const d = haversineDistanceKm(lat, lng, w.user_latitude, w.user_longitude);
          return { ...w, distance_km: d };
        })
        .filter((w) => typeof w.distance_km === 'number')
        .filter((w) => (w.distance_km as number) <= radiusKm)
        .sort((a, b) => (a.distance_km as number) - (b.distance_km as number));

      // Se não vieram coords, não dá pra aplicar "perto de mim"
      if (!hasAnyWorkerCoords) {
        return {
          workers: [],
          totalCount: 0,
          totalPages: 0,
          geoUnsupported: true,
        };
      }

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
