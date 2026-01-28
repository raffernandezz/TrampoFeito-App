import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, RefreshControl } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SiteHeader } from '@/components/Header/site-header';
import { Button } from '@/components/ui/button';
import { Filter } from 'lucide-react-native';
import { FilterModalFTS } from '@/components/Search/filter-modal-fts';
import { WorkerResults } from '@/components/Search/worker-results';
import { selectStaticFilters } from '@/core/actions/search/select-static-filters.action';
import { searchWorkersFTS } from '@/core/actions/search/search-workers-fts.action';
import { TSearchFTSFilter } from '@/core/schemas/search.dto';
import { TWorkerSearchResult } from '@/core/schemas/worker.dto';
import { sanitizeStr } from '@/lib/sanitize-str';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { availabilityArr, ratingArr } from '@/core/actions/filters-options';
import { rp, rf, wp, hp } from '@/utils/responsive';

export default function FindWorkers() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const [workers, setWorkers] = useState<TWorkerSearchResult[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [staticFilters, setStaticFilters] = useState<any>(null);
  const [filters, setFilters] = useState<TSearchFTSFilter>({
    search: null,
    city: null,
    rating: null,
    availability: null,
    page: 1,
  });
  const [geo, setGeo] = useState<{
    nearMe: boolean;
    radiusKm: number;
    userLat: number | null;
    userLng: number | null;
  }>({
    nearMe: false,
    radiusKm: 10,
    userLat: null,
    userLng: null,
  });
  const [error, setError] = useState<string | null>(null);
  const isInitialMount = useRef(true);
  const lastParamsRef = useRef<string>('');

  // Carrega filtros estáticos uma vez
  useEffect(() => {
    loadStaticFilters();
  }, []);

  // Memoiza loadWorkers para evitar recriações
  const loadWorkers = useCallback(async (filtersToUse: TSearchFTSFilter, isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      const search = filtersToUse.search || '';

      // Valida busca se houver
      if (search) {
        const valid_search = sanitizeStr(search);
        if (!valid_search.ok) {
          setError(valid_search.errors[0]);
          if (isRefresh) setRefreshing(false);
          else setLoading(false);
          return;
        }
      }

      const result: any = await searchWorkersFTS({
        ...filtersToUse,
        page: 1,
      });

      setWorkers(result.workers);
      setTotalCount(result.totalCount);
      setTotalPages(result.totalPages);
      setCurrentPage(1);

      if (filtersToUse.nearMe && result?.geoUnsupported) {
        setError(
          'Ainda não dá para buscar por raio: os profissionais não possuem localização (lat/lng) cadastrada no sistema.'
        );
      }
    } catch (err) {
      console.error('Erro ao buscar profissionais:', err);
      setError('Erro ao buscar profissionais. Tente novamente.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Carrega trabalhadores quando params mudam
  useEffect(() => {
    const search = (params?.search as string | undefined) || null;
    const city = (params?.city as string | undefined) || null;
    const rating = (params?.rating as string | undefined) || null;
    const availability = (params?.availability as string | undefined) || null;

    // Cria uma string única para comparar params
    const paramsKey = `${search || ''}|${city || ''}|${rating || ''}|${availability || ''}`;

    // Ignora se for o mount inicial e não houver params
    if (isInitialMount.current && !paramsKey) {
      isInitialMount.current = false;
      return;
    }

    // Ignora se os params não mudaram
    if (lastParamsRef.current === paramsKey) {
      return;
    }

    lastParamsRef.current = paramsKey;
    isInitialMount.current = false;

    const newFilters: TSearchFTSFilter = {
      search: search || null,
      city: city || null,
      rating: rating && ratingArr.includes(rating) ? rating : null,
      availability: availability && availabilityArr.includes(availability) ? availability : null,
      // mantém geo fora da URL
      nearMe: geo.nearMe,
      radiusKm: geo.radiusKm,
      userLat: geo.userLat,
      userLng: geo.userLng,
      page: 1,
    };

    setFilters(newFilters);
    loadWorkers(newFilters);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params?.search, params?.city, params?.rating, params?.availability, geo.nearMe, geo.radiusKm, geo.userLat, geo.userLng]);

  const loadStaticFilters = async () => {
    try {
      const filters = await selectStaticFilters();
      setStaticFilters(filters);
    } catch (err) {
      console.error('Erro ao carregar filtros:', err);
    }
  };

  const handleApplyFilters = useCallback((formFilters: any) => {
    try {
      // Processa os filtros (igual ao site)
      const newFilters: TSearchFTSFilter = {
        search: formFilters?.search?.trim() || null,
        city: formFilters?.city?.trim() || null,
        rating: formFilters?.rating || null,
        availability: formFilters?.availability || null,
        nearMe: !!formFilters?.nearMe,
        radiusKm: formFilters?.radiusKm ? Number(formFilters.radiusKm) : 10,
        userLat: typeof formFilters?.userLat === 'number' ? formFilters.userLat : null,
        userLng: typeof formFilters?.userLng === 'number' ? formFilters.userLng : null,
        page: 1,
      };

      // Atualiza os filtros localmente
      setFilters(newFilters);
      setGeo({
        nearMe: !!newFilters.nearMe,
        radiusKm: typeof newFilters.radiusKm === 'number' ? newFilters.radiusKm : 10,
        userLat: typeof newFilters.userLat === 'number' ? newFilters.userLat : null,
        userLng: typeof newFilters.userLng === 'number' ? newFilters.userLng : null,
      });

      // Prepara os params para a URL (igual ao site: só adiciona se tiver valor)
      const queryParams: Record<string, string> = {};
      if (newFilters.search) queryParams.search = newFilters.search;
      if (newFilters.city) queryParams.city = newFilters.city;
      if (newFilters.rating) queryParams.rating = newFilters.rating;
      if (newFilters.availability) queryParams.availability = newFilters.availability;

      // Atualiza a URL (igual ao site: router.push com query string)
      if (Object.keys(queryParams).length === 0) {
        // Remove todos os params se não houver filtros
        router.setParams({});
      } else {
        router.setParams(queryParams);
      }

      // Carrega os trabalhadores imediatamente (não espera o useEffect)
      loadWorkers(newFilters);
    } catch (err) {
      console.error('Erro ao aplicar filtros:', err);
      setError('Erro ao aplicar filtros. Tente novamente.');
    }
  }, [router, loadWorkers]);

  const handleLoadMore = useCallback(async () => {
    if (currentPage >= totalPages || loadingMore || loading || !filters) return;

    try {
      setLoadingMore(true);
      const nextPage = currentPage + 1;
      const newFilters: TSearchFTSFilter = {
        ...filters,
        nearMe: geo.nearMe,
        radiusKm: geo.radiusKm,
        userLat: geo.userLat,
        userLng: geo.userLng,
        page: nextPage,
      };
      const result: any = await searchWorkersFTS(newFilters);
      setWorkers((prev) => [...prev, ...result.workers]);
      setCurrentPage(nextPage);
    } catch (err) {
      console.error('Erro ao carregar mais:', err);
      setError('Erro ao carregar mais resultados.');
    } finally {
      setLoadingMore(false);
    }
  }, [currentPage, totalPages, loadingMore, loading, filters, geo.nearMe, geo.radiusKm, geo.userLat, geo.userLng]);

  const handleRefresh = useCallback(() => {
    loadWorkers(filters, true);
  }, [filters, loadWorkers]);

  const activeFilter =
    filters?.search || filters?.city || filters?.rating || filters?.availability || geo.nearMe;

  if (!staticFilters) {
    return (
      <View style={styles.container}>
        <SiteHeader />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#ee4c58" />
          <Text style={styles.loadingText}>Carregando filtros...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <SiteHeader />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.title}>Busca Personalizada</Text>
            <Text style={styles.subtitle}>
              Encontre profissionais qualificados em sua área
            </Text>
          </View>

          <FilterModalFTS
            optionsSelect={staticFilters}
            onApply={handleApplyFilters}
            initialFilters={{ ...filters, ...geo }}
            trigger={
              <Button variant="outline" style={styles.filterButton}>
                <Filter size={16} color="#000" />
                <Text style={styles.filterButtonText}>Filtrar</Text>
              </Button>
            }
          />
        </View>

        {error && (
          <Alert style={styles.errorAlert}>
            <AlertDescription style={styles.errorText}>{error}</AlertDescription>
          </Alert>
        )}

        {activeFilter && (
          <View style={styles.activeFiltersContainer}>
            <Text style={styles.activeFiltersTitle}>Filtros ativos:</Text>
            <View style={styles.activeFiltersList}>
              {filters?.search && (
                <View style={styles.activeFilterBadge}>
                  <Text style={styles.activeFilterText}>{filters.search}</Text>
                </View>
              )}
              {filters?.city && (
                <View style={styles.activeFilterBadge}>
                  <Text style={styles.activeFilterText}>{filters.city}</Text>
                </View>
              )}
              {filters?.rating && (
                <View style={styles.activeFilterBadge}>
                  <Text style={styles.activeFilterText}>
                    {filters.rating} ⭐
                  </Text>
                </View>
              )}
              {filters?.availability && (
                <View style={styles.activeFilterBadge}>
                  <Text style={styles.activeFilterText}>
                    {filters.availability}
                  </Text>
                </View>
              )}
              {geo.nearMe && (
                <View style={styles.activeFilterBadge}>
                  <Text style={styles.activeFilterText}>Perto de mim • {geo.radiusKm}km</Text>
                </View>
              )}
            </View>
          </View>
        )}

        {loading && workers.length === 0 ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#ee4c58" />
            <Text style={styles.loadingText}>Buscando profissionais...</Text>
          </View>
        ) : (
          <WorkerResults
            workers={workers}
            totalCount={totalCount}
            totalPages={totalPages}
            currentPage={currentPage}
            loadingMore={loadingMore}
            onLoadMore={handleLoadMore}
          />
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F7F7',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: rp(16),
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: rp(16),
    gap: rp(12),
    flexWrap: 'wrap',
  },
  headerText: {
    flex: 1,
    minWidth: wp(200),
  },
  title: {
    fontSize: rf(24),
    fontWeight: 'bold',
    marginBottom: rp(4),
    color: '#000',
  },
  subtitle: {
    fontSize: rf(14),
    color: '#666',
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(8),
    minHeight: 44,
  },
  filterButtonText: {
    fontSize: rf(14),
    color: '#000',
  },
  activeFiltersContainer: {
    backgroundColor: '#dbeafe',
    borderWidth: 1,
    borderColor: '#93c5fd',
    borderRadius: 8,
    padding: rp(12),
    marginBottom: rp(16),
  },
  activeFiltersTitle: {
    fontSize: rf(14),
    fontWeight: '500',
    color: '#1e40af',
    marginBottom: rp(8),
  },
  activeFiltersList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: rp(8),
  },
  activeFilterBadge: {
    backgroundColor: '#bfdbfe',
    paddingHorizontal: rp(10),
    paddingVertical: rp(4),
    borderRadius: 12,
  },
  activeFilterText: {
    fontSize: rf(12),
    color: '#1e40af',
    fontWeight: '500',
  },
  errorAlert: {
    backgroundColor: '#fee2e2',
    borderColor: '#ef4444',
    marginBottom: rp(16),
  },
  errorText: {
    color: '#991b1b',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: rp(32),
    minHeight: hp(200),
  },
  loadingText: {
    marginTop: rp(12),
    fontSize: rf(14),
    color: '#666',
  },
});
