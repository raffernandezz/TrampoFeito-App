import { View, Text, FlatList, StyleSheet, ActivityIndicator, RefreshControl, TouchableOpacity } from 'react-native';
import { useEffect, useState, useCallback, useMemo } from 'react';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { Button } from '@/components/ui/button';
import { WorkerCard } from '@/components/Profile/work-card';
import { selectFeaturedProfissionals } from '@/core/actions/worker/select-featured-professionals';
import { TWorkerSearchResult } from '@/core/schemas/worker.dto';
import { SiteHeader } from '@/components/Header/site-header';
import { Search, Briefcase } from 'lucide-react-native';
import { rp, rf, wp } from '@/utils/responsive';
import { supabase } from '@/utils/supabase';
import type { User } from '@supabase/supabase-js';

const HIGHLIGHTED_WORKER_IDS: string[] = [
  'f3de940d-d9a1-475b-a29c-3aa283f49d75',
  'ce9a6cce-a6d9-40bb-a196-abea4f724dce',
  '67b442cf-bb4c-49ad-a683-dc3a83d19110',
  '70e608ce-3bb9-47d9-b086-cacdf0ceb1ba',
  '3b8d6283-0159-4595-9426-30fd4d72a8b3',
  'e1b87277-5160-46d9-bf49-b768cadbed48',
  '378e0ba5-ed5c-4884-9bff-f179f85e5bb9',
  '1dd96bae-467f-45bc-945b-0bc9b24d5b95',
  'b695d363-77ee-4e6e-b14a-c2f5f0354e8b',
];

export default function Home() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [hasWorkerProfile, setHasWorkerProfile] = useState(false);
  const [dataWorker, setDataWorker] = useState<TWorkerSearchResult[]>([]);
  const [sortedWorkers, setSortedWorkers] = useState<TWorkerSearchResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadUser = useCallback(async () => {
    const { data: { user: u } } = await supabase.auth.getUser();
    setUser(u ?? null);
    if (!u) {
      setHasWorkerProfile(false);
      return;
    }
    const { data: worker } = await supabase
      .from('workerprofiles')
      .select('id')
      .eq('auth_id', u.id)
      .maybeSingle();
    setHasWorkerProfile(!!worker);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadUser();
    }, [loadUser])
  );

  useEffect(() => {
    loadFeaturedWorkers();
  }, []);

  const loadFeaturedWorkers = async () => {
    try {
      setLoading(true);
      setError(null);
      const [featuredData, allData] = await Promise.all([
        selectFeaturedProfissionals(HIGHLIGHTED_WORKER_IDS),
        selectFeaturedProfissionals(),
      ]);
      const featuredOrdered = HIGHLIGHTED_WORKER_IDS.map((id) =>
        featuredData.find((w) => w.user_auth_id === id)
      ).filter((w): w is TWorkerSearchResult => !!w);
      const featuredUserIds = new Set(featuredOrdered.map((w) => w.user_auth_id));
      const rest = (allData || []).filter((w) => w.user_auth_id && !featuredUserIds.has(w.user_auth_id));
      setDataWorker([...featuredOrdered, ...rest]);
      setSortedWorkers(rest);
    } catch (error) {
      console.error('Erro ao carregar profissionais:', error);
      setError('Erro ao carregar profissionais. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadFeaturedWorkers();
    setRefreshing(false);
  }, []);

  const keyExtractor = useCallback((item: TWorkerSearchResult) => item.id.toString(), []);

  const highlightedWorkers = useMemo(() => {
    if (!dataWorker.length) return [];
    const map = new Map(
      dataWorker
        .filter((w) => w.user_auth_id)
        .map((w) => [w.user_auth_id as string, w])
    );
    return HIGHLIGHTED_WORKER_IDS.map((id) => map.get(id)).filter(
      (w): w is TWorkerSearchResult => !!w
    );
  }, [dataWorker]);

  const highlightedIds = useMemo(
    () => new Set(highlightedWorkers.map((w) => w.id)),
    [highlightedWorkers]
  );

  const listData = useMemo(() => {
    if (error) return [];
    const rest = sortedWorkers.filter((w) => !highlightedIds.has(w.id));
    return [...highlightedWorkers, ...rest];
  }, [error, sortedWorkers, highlightedWorkers, highlightedIds]);

  const renderItem = useCallback(
    ({ item }: { item: TWorkerSearchResult }) => (
      <WorkerCard
        worker={item}
        variant={highlightedIds.has(item.id) ? 'featured' : 'full'}
      />
    ),
    [highlightedIds]
  );

  const ListHeader = useMemo(() => (
    <>
      <View style={styles.hero}>
        <Text style={styles.title}>
          Conecte-se com trabalhadores qualificados em sua área
        </Text>
        <Text style={styles.subtitle}>
          Junte-se à nossa plataforma para oferecer seus serviços ou encontrar
          o profissional que você precisa!
        </Text>
        <View style={styles.buttonContainer}>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => router.push('/(tabs)/find-workers')}
            style={[styles.button, styles.buttonOutline]}
          >
            <View style={styles.buttonIconWrap}>
              <Search size={20} color="#ee4c58" />
            </View>
            <Text style={styles.buttonOutlineText}>Encontrar Profissionais</Text>
          </TouchableOpacity>
          {!user ? (
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => router.push('/signup')}
              style={[styles.button, styles.buttonPrimary]}
            >
              <View style={styles.buttonIconWrap}>
                <Briefcase size={20} color="#fff" />
              </View>
              <Text style={styles.buttonPrimaryText}>Cadastrar-se</Text>
            </TouchableOpacity>
          ) : !hasWorkerProfile ? (
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => router.push('/register-worker')}
              style={[styles.button, styles.buttonPrimary]}
            >
              <View style={styles.buttonIconWrap}>
                <Briefcase size={20} color="#fff" />
              </View>
              <Text style={styles.buttonPrimaryText}>Registrar como profissional</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      <View style={styles.divider} />

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Profissionais em destaque</Text>
      </View>
      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <Button onPress={loadFeaturedWorkers} style={styles.retryButton}>
            <Text style={styles.retryButtonText}>Tentar novamente</Text>
          </Button>
        </View>
      )}
    </>
  ), [error, router, user, hasWorkerProfile]);

  const ListEmpty = useMemo(() => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyText}>Nenhum profissional em destaque no momento.</Text>
    </View>
  ), []);

  if (loading) {
    return (
      <View style={styles.container}>
        <SiteHeader />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#ee4c58" />
          <Text style={styles.loadingText}>Carregando profissionais...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <SiteHeader />
      <FlatList
        style={styles.scrollView}
        data={listData}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        ListHeaderComponent={ListHeader}
        ListEmptyComponent={!error && listData.length === 0 ? ListEmpty : null}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        initialNumToRender={5}
        maxToRenderPerBatch={5}
        windowSize={10}
        removeClippedSubviews={true}
        contentContainerStyle={styles.listContent}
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
  hero: {
    padding: rp(16),
    alignItems: 'center',
    paddingHorizontal: rp(20),
  },
  title: {
    fontSize: rf(24, 20, 28),
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: rp(12),
    color: '#000',
    paddingHorizontal: rp(16),
  },
  subtitle: {
    fontSize: rf(16, 14, 18),
    textAlign: 'center',
    color: '#666',
    marginBottom: rp(24),
    maxWidth: wp(600),
    paddingHorizontal: rp(16),
    lineHeight: rf(22, 20, 24),
  },
  buttonContainer: {
    width: '100%',
    gap: rp(14),
    maxWidth: wp(600),
    paddingHorizontal: rp(16),
  },
  button: {
    width: '100%',
    paddingVertical: rp(14),
    paddingHorizontal: rp(20),
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: rp(10),
    minHeight: 52,
  },
  buttonIconWrap: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonOutline: {
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#ee4c58',
    shadowColor: '#ee4c58',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 3,
  },
  buttonOutlineText: {
    fontSize: rf(16, 15, 18),
    fontWeight: '700',
    color: '#ee4c58',
    lineHeight: rf(20, 19, 22),
  },
  buttonPrimary: {
    backgroundColor: '#ee4c58',
    borderWidth: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  buttonPrimaryText: {
    fontSize: rf(16, 15, 18),
    fontWeight: '700',
    color: '#fff',
    lineHeight: rf(20, 19, 22),
  },
  divider: {
    height: 1,
    backgroundColor: '#e0e0e0',
    marginVertical: rp(16),
  },
  sectionHeader: {
    paddingHorizontal: rp(16),
    marginBottom: rp(16),
  },
  sectionTitle: {
    fontSize: rf(20, 18, 22),
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: rp(12),
    color: '#000',
  },
  listContent: {
    paddingBottom: rp(16),
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: rp(32),
  },
  loadingText: {
    marginTop: rp(16),
    fontSize: rf(16, 14, 18),
    color: '#666',
  },
  errorContainer: {
    padding: rp(16),
    alignItems: 'center',
  },
  errorText: {
    fontSize: rf(14, 12, 16),
    color: '#dc2626',
    marginBottom: rp(16),
    textAlign: 'center',
    paddingHorizontal: rp(16),
  },
  retryButton: {
    paddingHorizontal: rp(24),
    minHeight: 44,
  },
  retryButtonText: {
    color: '#fff',
  },
  emptyContainer: {
    padding: rp(32),
    alignItems: 'center',
  },
  emptyText: {
    fontSize: rf(14, 12, 16),
    color: '#666',
    textAlign: 'center',
    paddingHorizontal: rp(16),
  },
});
