import { View, Text, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { Button } from '@/components/ui/button';
import { WorkerCard } from '@/components/Profile/work-card';
import { selectFeaturedProfissionals } from '@/core/actions/worker/select-featured-professionals';
import { TWorkerSearchResult } from '@/core/schemas/worker.dto';
import { SiteHeader } from '@/components/Header/site-header';
import { Search, MessageCircleQuestion, Briefcase } from 'lucide-react-native';
import { rp, rf, wp } from '@/utils/responsive';

export default function Home() {
  const router = useRouter();
  const [dataWorker, setDataWorker] = useState<TWorkerSearchResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadFeaturedWorkers();
  }, []);

  const loadFeaturedWorkers = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await selectFeaturedProfissionals();
      setDataWorker(data);
    } catch (error) {
      console.error('Erro ao carregar profissionais:', error);
      setError('Erro ao carregar profissionais. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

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
      <ScrollView style={styles.scrollView}>
        <View style={styles.hero}>
          <Text style={styles.title}>
            Conecte-se com trabalhadores qualificados em sua área
          </Text>
          <Text style={styles.subtitle}>
            Junte-se à nossa plataforma para oferecer seus serviços ou encontrar
            o profissional que você precisa!
          </Text>
          <View style={styles.buttonContainer}>
            <Button
              variant="outline"
              onPress={() => router.push('/(tabs)/find-workers')}
              style={styles.button}
            >
              <Search size={16} color="#000" />
              <Text style={styles.buttonText}>Encontrar Profissionais</Text>
            </Button>
            <Button
              onPress={() => router.push('/signup')}
              style={styles.button}
            >
              <Briefcase size={16} color="#fff" />
              <Text style={[styles.buttonText, styles.buttonTextPrimary]}>
                Cadastrar-se
              </Text>
            </Button>
          </View>
        </View>
        <View style={styles.divider} />
        <View style={styles.featuredSection}>
          <Text style={styles.sectionTitle}>Profissionais em destaque</Text>
          {error ? (
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>{error}</Text>
              <Button onPress={loadFeaturedWorkers} style={styles.retryButton}>
                <Text style={styles.retryButtonText}>Tentar novamente</Text>
              </Button>
            </View>
          ) : dataWorker.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>Nenhum profissional em destaque no momento.</Text>
            </View>
          ) : (
            <View style={styles.workersList}>
              {dataWorker.map((item) => (
                <WorkerCard key={item.id} worker={item} />
              ))}
            </View>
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
    gap: rp(12),
    maxWidth: wp(600),
    paddingHorizontal: rp(16),
  },
  button: {
    width: '100%',
    paddingVertical: rp(12),
    paddingHorizontal: rp(16),
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: rp(8),
    minHeight: 44, // Tamanho mínimo para touch target
  },
  buttonText: {
    fontSize: rf(16, 14, 18),
    color: '#000',
  },
  buttonTextPrimary: {
    color: '#fff',
  },
  divider: {
    height: 1,
    backgroundColor: '#e0e0e0',
    marginVertical: rp(16),
  },
  featuredSection: {
    paddingVertical: rp(16),
    backgroundColor: '#F7F7F7',
  },
  sectionTitle: {
    fontSize: rf(20, 18, 22),
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: rp(16),
    color: '#000',
    paddingHorizontal: rp(16),
  },
  workersList: {
    flexDirection: 'column',
    gap: 0,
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
