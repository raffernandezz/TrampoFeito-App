import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { WorkerCard } from '../Profile/work-card';
import { TWorkerSearchResult } from '@/core/schemas/worker.dto';
import { Button } from '../ui/button';
import { rp, rf } from '@/utils/responsive';

type WorkerResultsProps = {
  workers: TWorkerSearchResult[];
  totalCount: number;
  totalPages: number;
  currentPage: number;
  loadingMore?: boolean;
  onLoadMore?: () => void;
  isNearMeSearch?: boolean;
  radiusKm?: number;
};

export function WorkerResults({
  workers,
  totalCount,
  totalPages,
  currentPage,
  loadingMore = false,
  onLoadMore,
  isNearMeSearch = false,
  radiusKm,
}: WorkerResultsProps) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>
          {totalCount} {totalCount === 1 ? 'Profissional Encontrado' : 'Profissionais Encontrados'}
        </Text>
      </View>

      {workers.length > 0 ? (
        <>
          <View style={styles.results}>
            {workers.map((worker) => (
              <WorkerCard key={worker.id} worker={worker} variant="search" />
            ))}
          </View>

          {totalPages > 1 && currentPage < totalPages && onLoadMore && (
            <View style={styles.loadMoreContainer}>
              <Button
                variant="outline"
                onPress={onLoadMore}
                disabled={loadingMore}
                style={styles.showMoreButton}
              >
                {loadingMore ? 'Carregando...' : 'Mostrar mais'}
              </Button>
            </View>
          )}
        </>
      ) : (
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>🔍</Text>
          <Text style={styles.emptyTitle}>
            {isNearMeSearch 
              ? `Nenhum trabalhador encontrado em um raio de ${radiusKm || 10}km`
              : 'Nenhum trabalhador encontrado'}
          </Text>
          <Text style={styles.emptyText}>
            {isNearMeSearch
              ? `Não há profissionais cadastrados próximos a você neste raio. Tente aumentar o raio de busca ou ajustar os filtros.`
              : 'Tente ajustar seus filtros ou pesquise em uma área diferente'}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    marginBottom: rp(16),
  },
  title: {
    fontSize: rf(18),
    fontWeight: '600',
    color: '#000',
  },
  results: {
    gap: rp(16),
    paddingBottom: rp(16),
  },
  loadMoreContainer: {
    paddingVertical: rp(20),
    alignItems: 'center',
  },
  showMoreButton: {
    minWidth: 160,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: rp(32),
    minHeight: 200,
  },
  emptyIcon: {
    fontSize: rf(48),
    marginBottom: rp(16),
  },
  emptyTitle: {
    fontSize: rf(18),
    fontWeight: '500',
    marginBottom: rp(8),
    color: '#000',
  },
  emptyText: {
    fontSize: rf(14),
    color: '#666',
    textAlign: 'center',
  },
});
