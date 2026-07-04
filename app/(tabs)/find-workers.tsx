import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, RefreshControl, Platform, TextInput, TouchableOpacity, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { SiteHeader } from '@/components/Header/site-header';
import { Button } from '@/components/ui/button';
import { Filter, Search as SearchIcon, MapPin, ChevronRight, ArrowUpDown } from 'lucide-react-native';
import { FilterModalFTS } from '@/components/Search/filter-modal-fts';
import { WorkerResults } from '@/components/Search/worker-results';
import { selectStaticFilters } from '@/core/actions/search/select-static-filters.action';
import { searchWorkersFTS } from '@/core/actions/search/search-workers-fts.action';
import { TSearchFTSFilter } from '@/core/schemas/search.dto';
import { TWorkerSearchResult } from '@/core/schemas/worker.dto';
import { sanitizeStr } from '@/lib/sanitize-str';
import { Alert as AlertBox, AlertDescription } from '@/components/ui/alert';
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
    name: null,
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
  const [sortBy, setSortBy] = useState<'relevance' | 'rating' | 'price_asc' | 'price_desc'>('relevance');
  const isInitialMount = useRef(true);
  const lastParamsRef = useRef<string>('');
  const searchRequestIdRef = useRef(0);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const applyingFiltersRef = useRef(false);

  // Carrega filtros estáticos uma vez
  useEffect(() => {
    loadStaticFilters();
  }, []);

  // Ao focar na tela, se não houver filtros e ainda não carregou, busca todos os profissionais
  useFocusEffect(
    useCallback(() => {
      const hasNoFilters =
        !params?.search &&
        !params?.name &&
        !params?.city &&
        !params?.rating &&
        !params?.availability;
      const paramsKey = '|||';
      if (hasNoFilters && staticFilters && lastParamsRef.current !== paramsKey) {
        lastParamsRef.current = paramsKey;
        const emptyFilters: TSearchFTSFilter = {
          search: null,
          name: null,
          city: null,
          rating: null,
          availability: null,
          nearMe: geo.nearMe,
          radiusKm: geo.radiusKm,
          userLat: geo.userLat,
          userLng: geo.userLng,
          page: 1,
        };
        setFilters(emptyFilters);
        loadWorkers(emptyFilters);
      }
    }, [params?.search, params?.name, params?.city, params?.rating, params?.availability, staticFilters, geo.nearMe, geo.radiusKm, geo.userLat, geo.userLng, loadWorkers])
  );

  // Limpa debounce ao desmontar
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  // Memoiza loadWorkers para evitar recriações
  const loadWorkers = useCallback(async (filtersToUse: TSearchFTSFilter, isRefresh = false) => {
    const requestId = ++searchRequestIdRef.current;

    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      const textQuery =
        (filtersToUse.search || '').trim() || (filtersToUse.name || '').trim() || '';

      if (textQuery) {
        const valid = sanitizeStr(textQuery, false, 100);
        if (!valid.ok) {
          setError(valid.errors[0]);
          if (isRefresh) setRefreshing(false);
          else setLoading(false);
          return;
        }
      }

      const result: any = await searchWorkersFTS({
        ...filtersToUse,
        page: 1,
      });

      // Ignora resposta se outra busca foi iniciada (evita race condition)
      if (requestId !== searchRequestIdRef.current) return;

      setWorkers(result.workers);
      setTotalCount(result.totalCount);
      setTotalPages(result.totalPages);
      setCurrentPage(1);
    } catch (err) {
      if (requestId !== searchRequestIdRef.current) return;
      console.error('Erro ao buscar profissionais:', err);
      setError('Erro ao buscar profissionais. Tente novamente.');
    } finally {
      if (requestId === searchRequestIdRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  // Carrega trabalhadores quando params mudam
  useEffect(() => {
    if (applyingFiltersRef.current) return;

    const searchParam = ((params?.search as string | undefined) || '').trim() || null;
    const nameLegacy = ((params?.name as string | undefined) || '').trim() || null;
    // Um único termo na barra: aceita `search` ou `name` na URL (legado)
    const unifiedSearch = searchParam || nameLegacy;
    const city = (params?.city as string | undefined) || null;
    const rating = (params?.rating as string | undefined) || null;
    const availability = (params?.availability as string | undefined) || null;

    const paramsKey = `${unifiedSearch || ''}|${city || ''}|${rating || ''}|${availability || ''}`;

    if (lastParamsRef.current === paramsKey) {
      return;
    }

    lastParamsRef.current = paramsKey;
    isInitialMount.current = false;

    const newFilters: TSearchFTSFilter = {
      search: unifiedSearch || null,
      name: null,
      city: city || null,
      rating: rating && ratingArr.includes(rating) ? rating : null,
      availability: availability && availabilityArr.includes(availability) ? availability : null,
      nearMe: geo.nearMe,
      radiusKm: geo.radiusKm,
      userLat: geo.userLat,
      userLng: geo.userLng,
      page: 1,
    };

    setFilters(newFilters);
    loadWorkers(newFilters);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params?.search, params?.name, params?.city, params?.rating, params?.availability, geo.nearMe, geo.radiusKm, geo.userLat, geo.userLng]);

  const DEBOUNCE_MS = 400;

  const debouncedSearch = useCallback((newFilters: TSearchFTSFilter) => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = setTimeout(() => {
      debounceTimerRef.current = null;
      const paramsKey = `${newFilters.search || ''}|${newFilters.city || ''}|${newFilters.rating || ''}|${newFilters.availability || ''}`;
      lastParamsRef.current = paramsKey;
      loadWorkers(newFilters);
    }, DEBOUNCE_MS);
  }, [loadWorkers]);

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
      applyingFiltersRef.current = true;

      const textFromForm =
        (formFilters?.search?.trim() || formFilters?.name?.trim() || '') || null;
      const newFilters: TSearchFTSFilter = {
        search: textFromForm,
        name: null,
        city: formFilters?.city?.trim() || null,
        rating: formFilters?.rating || null,
        availability: formFilters?.availability || null,
        nearMe: !!formFilters?.nearMe,
        radiusKm: formFilters?.radiusKm ? Number(formFilters.radiusKm) : 10,
        userLat: typeof formFilters?.userLat === 'number' ? formFilters.userLat : null,
        userLng: typeof formFilters?.userLng === 'number' ? formFilters.userLng : null,
        page: 1,
      };

      const paramsKey = `${newFilters.search || ''}|${newFilters.city || ''}|${newFilters.rating || ''}|${newFilters.availability || ''}`;
      lastParamsRef.current = paramsKey;

      setFilters(newFilters);
      setGeo({
        nearMe: !!newFilters.nearMe,
        radiusKm: typeof newFilters.radiusKm === 'number' ? newFilters.radiusKm : 10,
        userLat: typeof newFilters.userLat === 'number' ? newFilters.userLat : null,
        userLng: typeof newFilters.userLng === 'number' ? newFilters.userLng : null,
      });

      const queryParams: Record<string, string> = {};
      if (newFilters.search) queryParams.search = newFilters.search;
      if (newFilters.city) queryParams.city = newFilters.city;
      if (newFilters.rating) queryParams.rating = newFilters.rating;
      if (newFilters.availability) queryParams.availability = newFilters.availability;

      if (Object.keys(queryParams).length === 0) {
        router.setParams({});
      } else {
        router.setParams(queryParams);
      }

      setError(null);

      setTimeout(() => {
        loadWorkers(newFilters);
        applyingFiltersRef.current = false;
      }, 0);
    } catch (err) {
      console.error('Erro ao aplicar filtros:', err);
      setError('Erro ao aplicar filtros. Tente novamente.');
      applyingFiltersRef.current = false;
    }
  }, [router, loadWorkers]);

  const handleApplyFiltersLive = useCallback((formFilters: any) => {
    try {
      const textFromFormLive =
        (formFilters?.search?.trim() || formFilters?.name?.trim() || '') || null;
      const newFilters: TSearchFTSFilter = {
        search: textFromFormLive,
        name: null,
        city: formFilters?.city?.trim() || null,
        rating: formFilters?.rating || null,
        availability: formFilters?.availability || null,
        nearMe: !!formFilters?.nearMe,
        radiusKm: formFilters?.radiusKm ? Number(formFilters.radiusKm) : 10,
        userLat: typeof formFilters?.userLat === 'number' ? formFilters.userLat : null,
        userLng: typeof formFilters?.userLng === 'number' ? formFilters.userLng : null,
        page: 1,
      };

      const paramsKey = `${newFilters.search || ''}|${newFilters.city || ''}|${newFilters.rating || ''}|${newFilters.availability || ''}`;
      lastParamsRef.current = paramsKey;

      setFilters(newFilters);
      setGeo({
        nearMe: !!newFilters.nearMe,
        radiusKm: typeof newFilters.radiusKm === 'number' ? newFilters.radiusKm : 10,
        userLat: typeof newFilters.userLat === 'number' ? newFilters.userLat : null,
        userLng: typeof newFilters.userLng === 'number' ? newFilters.userLng : null,
      });

      const queryParams: Record<string, string> = {};
      if (newFilters.search) queryParams.search = newFilters.search;
      if (newFilters.city) queryParams.city = newFilters.city;
      if (newFilters.rating) queryParams.rating = newFilters.rating;
      if (newFilters.availability) queryParams.availability = newFilters.availability;

      if (Object.keys(queryParams).length === 0) {
        router.setParams({});
      } else {
        router.setParams(queryParams);
      }

      setError(null);
      loadWorkers(newFilters);
    } catch (err) {
      console.error('Erro ao aplicar filtros (live):', err);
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
      setWorkers((prev) => {
        const seen = new Set(prev.map((w) => w.id));
        const next = result.workers.filter((w: TWorkerSearchResult) => !seen.has(w.id));
        return [...prev, ...next];
      });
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

  const handleSortPress = useCallback(() => {
    Alert.alert(
      'Ordenar por',
      undefined,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Avaliação (maior)', onPress: () => setSortBy('rating') },
        { text: 'Preço (menor)', onPress: () => setSortBy('price_asc') },
        { text: 'Preço (maior)', onPress: () => setSortBy('price_desc') },
        { text: 'Relevância', onPress: () => setSortBy('relevance') },
      ]
    );
  }, []);

  const sortedWorkers = useMemo(() => {
    if (!workers.length) return workers;
    const arr = [...workers];
    switch (sortBy) {
      case 'rating':
        return arr.sort((a, b) => b.average_rating - a.average_rating);
      case 'price_asc':
        return arr.sort((a, b) => a.hourly_rate - b.hourly_rate);
      case 'price_desc':
        return arr.sort((a, b) => b.hourly_rate - a.hourly_rate);
      default:
        return arr;
    }
  }, [workers, sortBy]);

  const activeFilter =
    filters?.search ||
    filters?.name ||
    filters?.city ||
    filters?.rating ||
    filters?.availability ||
    geo.nearMe;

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
        keyboardShouldPersistTaps="handled"
        stickyHeaderIndices={[0]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        {/* Cabeçalho fixo ao rolar: local + busca + Filtros | Ordenar (como na referência) */}
        <View style={styles.searchBar}>
          <FilterModalFTS
            optionsSelect={staticFilters}
            onApply={handleApplyFilters}
            onApplyLive={handleApplyFiltersLive}
            initialFilters={{ ...filters, ...geo }}
            trigger={
              <TouchableOpacity style={styles.locationRow} activeOpacity={0.7}>
                <MapPin size={18} color="#666" />
                <Text style={styles.locationText} numberOfLines={1}>
                  {filters?.city?.trim() || 'Todo o Brasil'}
                </Text>
                <ChevronRight size={18} color="#999" />
              </TouchableOpacity>
            }
          />

          <View style={styles.searchFieldFull}>
            <SearchIcon size={20} color="#888" style={styles.searchIcon} />
            <TextInput
              placeholder="nome ou profissão"
              placeholderTextColor="#888"
              value={filters?.search || ''}
              onChangeText={(text) => {
                const rawVal = text;
                const newFilters = { ...filters, search: rawVal, name: null, page: 1 };
                setFilters(newFilters);
                const q: Record<string, string> = {};
                const trimmed = rawVal.trim();
                q.search = trimmed;
                if (filters?.city) q.city = filters.city;
                if (filters?.rating) q.rating = filters.rating || '';
                if (filters?.availability) q.availability = filters.availability || '';
                router.setParams(q);
                lastParamsRef.current = `${newFilters.search || ''}|${newFilters.city || ''}|${newFilters.rating || ''}|${newFilters.availability || ''}`;
                debouncedSearch(newFilters);
              }}
              style={styles.searchInputFull}
              {...(Platform.OS === 'android' && { includeFontPadding: false })}
              underlineColorAndroid="transparent"
              selectionColor="#ee4c58"
            />
          </View>

          <View style={styles.actionsRow}>
            <FilterModalFTS
              optionsSelect={staticFilters}
              onApply={handleApplyFilters}
              onApplyLive={handleApplyFiltersLive}
              initialFilters={{ ...filters, ...geo }}
              trigger={
                <TouchableOpacity style={styles.actionItem} activeOpacity={0.7}>
                  <Filter size={18} color="#333" />
                  <Text style={styles.actionLabel}>Filtros</Text>
                </TouchableOpacity>
              }
            />
            <View style={styles.actionDivider} />
            <TouchableOpacity style={styles.actionItem} onPress={handleSortPress} activeOpacity={0.7}>
              <ArrowUpDown size={18} color="#333" />
              <Text style={styles.actionLabel}>Ordenar</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.scrollContent}>
        {error && (
          <AlertBox style={styles.errorAlert}>
            <AlertDescription style={styles.errorText}>{error}</AlertDescription>
          </AlertBox>
        )}

        {activeFilter && (
          <View style={styles.activeFiltersContainer}>
            <Text style={styles.activeFiltersTitle}>Filtros ativos:</Text>
            <View style={styles.activeFiltersList}>
              {(filters?.search || filters?.name) && (
                <View style={styles.activeFilterBadge}>
                  <Text style={styles.activeFilterText}>
                    Busca: {filters.search || filters.name}
                  </Text>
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
            workers={sortedWorkers}
            totalCount={totalCount}
            totalPages={totalPages}
            currentPage={currentPage}
            loadingMore={loadingMore}
            onLoadMore={handleLoadMore}
            isNearMeSearch={geo.nearMe}
            radiusKm={geo.radiusKm}
          />
        )}
        </View>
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
    paddingBottom: rp(24),
  },
  scrollContent: {
    padding: rp(16),
  },
  searchBar: {
    backgroundColor: '#fff',
    paddingHorizontal: rp(16),
    paddingTop: rp(12),
    paddingBottom: rp(12),
    borderBottomWidth: 1,
    borderBottomColor: '#e8e8e8',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 2,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: rp(10),
    gap: rp(6),
  },
  locationText: {
    flex: 1,
    fontSize: rf(15),
    color: '#333',
    fontWeight: '500',
  },
  searchFieldFull: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
    borderRadius: 10,
    paddingHorizontal: rp(14),
    minHeight: 48,
    marginBottom: rp(12),
  },
  searchIcon: {
    marginRight: rp(10),
  },
  searchInputFull: {
    flex: 1,
    borderWidth: 0,
    backgroundColor: 'transparent',
    paddingVertical: rp(12),
    paddingHorizontal: 0,
    fontSize: rf(16),
    minHeight: 24,
    color: '#000',
    ...(Platform.OS === 'android' && { textAlignVertical: 'center' as const }),
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#eee',
    paddingTop: rp(10),
  },
  actionItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: rp(6),
    paddingVertical: rp(6),
  },
  actionLabel: {
    fontSize: rf(14),
    color: '#333',
    fontWeight: '500',
  },
  actionDivider: {
    width: 1,
    height: rp(20),
    backgroundColor: '#e0e0e0',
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
