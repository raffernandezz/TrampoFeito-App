import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { SiteHeader } from '@/components/Header/site-header';
import { Heart, Search } from 'lucide-react-native';
import { Button } from '@/components/ui/button';
import { WorkerCard } from '@/components/Profile/work-card';
import { FavoriteButton } from '@/components/Profile/favorite-button';
import { selectFavoriteAction } from '@/core/actions/favorites/select-favorite.action';
import { selectStaticFilters } from '@/core/actions/search/select-static-filters.action';
import { FilterModalFTS } from '@/components/Search/filter-modal-fts';
import { TWorkerSearchResult } from '@/core/schemas/worker.dto';
import { supabase } from '@/utils/supabase';
import { rp, rf, wp } from '@/utils/responsive';

export default function Favorites() {
  const router = useRouter();
  const [favoriteWorkers, setFavoriteWorkers] = useState<TWorkerSearchResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [staticFilters, setStaticFilters] = useState<any>(null);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    checkAuth();
    loadStaticFilters();
  }, []);

  useEffect(() => {
    if (user?.id) {
      loadFavorites();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]); // Usa apenas o ID para evitar re-renders desnecessários

  const checkAuth = async () => {
    const {
      data: { user: currentUser },
    } = await supabase.auth.getUser();
    setUser(currentUser);
    if (!currentUser) {
      router.replace('/signin');
    }
  };

  const loadStaticFilters = async () => {
    try {
      const filters = await selectStaticFilters();
      setStaticFilters(filters);
    } catch (err) {
      console.error('Erro ao carregar filtros:', err);
    }
  };

  const loadFavorites = useCallback(async () => {
    if (!user) return;

    try {
      setLoading(true);
      const workers = await selectFavoriteAction(user.id);
      setFavoriteWorkers(workers);
    } catch (error) {
      console.error('Erro ao carregar favoritos:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadFavorites();
  }, [loadFavorites]);

  const handleFavoriteToggle = useCallback((workerId: string, favorited: boolean) => {
    if (!favorited) {
      setFavoriteWorkers((prev) => prev.filter((w) => String(w.id) !== String(workerId)));
    }
  }, []);

  const renderItem = useCallback(({ item }: { item: TWorkerSearchResult }) => (
    <View style={styles.workerCardWrapper}>
      <WorkerCard worker={item} onFavoriteToggle={handleFavoriteToggle} />
      <View style={styles.favoriteButtonContainer}>
        <FavoriteButton
          workerId={String(item.id)}
          initialFavorited={true}
          onToggle={handleFavoriteToggle}
        />
      </View>
    </View>
  ), [handleFavoriteToggle]);

  const keyExtractor = useCallback((item: TWorkerSearchResult) => item.id.toString(), []);

  const ListHeader = useMemo(() => (
    <View style={styles.header}>
      <View style={styles.headerRow}>
        <Heart size={24} color="#ee4c58" />
        <Text style={styles.title}>Salvos</Text>
      </View>
      <Text style={styles.subtitle}>
        Perfis que você salvou para fácil acesso e referência futura
      </Text>
    </View>
  ), []);

  const ListEmpty = useMemo(() => (
    <View style={styles.emptyState}>
      <Heart size={48} color="#d1d5db" />
      <Text style={styles.emptyTitle}>Nenhum trabalhador salvo ainda</Text>
      <Text style={styles.emptyText}>
        Comece a adicionar trabalhadores aos seus favoritos para encontrá-los
        facilmente mais tarde
      </Text>
      <Button
        variant="outline"
        style={styles.searchButton}
        onPress={() => router.push('/(tabs)/find-workers')}
      >
        <Search size={16} color="#000" />
        <Text style={styles.searchButtonText}>Encontrar Profissionais</Text>
      </Button>
    </View>
  ), [router]);

  const ListFooter = useMemo(() => {
    if (favoriteWorkers.length === 0) return null;
    return (
      <View style={styles.quickActions}>
        <Text style={styles.quickActionsTitle}>Salvos</Text>
        <Text style={styles.quickActionsText}>
          Você salvou {favoriteWorkers.length} perfil
          {favoriteWorkers.length !== 1 ? 's' : ''}. Você pode contatá-lo
          diretamente ou encontrar mais profissionais.
        </Text>
        {staticFilters && (
          <FilterModalFTS
            optionsSelect={staticFilters}
            onApply={() => router.push('/(tabs)/find-workers')}
          >
            <Button variant="outline" style={styles.searchButton}>
              <Search size={16} color="#000" />
              <Text style={styles.searchButtonText}>Encontrar Profissionais</Text>
            </Button>
          </FilterModalFTS>
        )}
      </View>
    );
  }, [favoriteWorkers.length, staticFilters, router]);

  if (!user) {
    return (
      <View style={styles.container}>
        <SiteHeader />
        <View style={styles.content}>
          <Text>Carregando...</Text>
        </View>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.container}>
        <SiteHeader />
        <View style={styles.loadingContainer}>
          <Text>Carregando favoritos...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <SiteHeader />
      <FlatList
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        data={favoriteWorkers}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        ListHeaderComponent={ListHeader}
        ListEmptyComponent={ListEmpty}
        ListFooterComponent={ListFooter}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        initialNumToRender={5}
        maxToRenderPerBatch={5}
        windowSize={10}
        removeClippedSubviews={true}
      />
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
    marginBottom: rp(24),
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(8),
    marginBottom: rp(8),
    flexWrap: 'wrap',
  },
  title: {
    fontSize: rf(24, 20, 28),
    fontWeight: 'bold',
    color: '#000',
  },
  subtitle: {
    fontSize: rf(14, 12, 16),
    color: '#666',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: rp(32),
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: rp(32),
    gap: rp(16),
  },
  emptyTitle: {
    fontSize: rf(18, 16, 20),
    fontWeight: '500',
    color: '#000',
    textAlign: 'center',
    paddingHorizontal: rp(16),
  },
  emptyText: {
    fontSize: rf(14, 12, 16),
    color: '#666',
    textAlign: 'center',
    marginBottom: rp(16),
    paddingHorizontal: rp(16),
  },
  searchButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(8),
    minHeight: 44,
  },
  searchButtonText: {
    fontSize: rf(14, 12, 16),
    color: '#000',
  },
  workersGrid: {
    flexDirection: 'column',
    gap: 0,
    paddingHorizontal: rp(16),
  },
  workerCardWrapper: {
    width: '100%',
    gap: rp(8),
  },
  favoriteButtonContainer: {
    marginTop: rp(8),
  },
  quickActions: {
    backgroundColor: '#dbeafe',
    borderWidth: 1,
    borderColor: '#93c5fd',
    borderRadius: 8,
    padding: rp(16),
    gap: rp(12),
    marginHorizontal: rp(16),
    marginBottom: rp(16),
  },
  quickActionsTitle: {
    fontSize: rf(16, 14, 18),
    fontWeight: '600',
    color: '#1e40af',
  },
  quickActionsText: {
    fontSize: rf(14, 12, 16),
    color: '#1e3a8a',
  },
});
