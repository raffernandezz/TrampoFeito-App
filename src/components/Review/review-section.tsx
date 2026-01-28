import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { AddReviewForm } from './add-review-form';
import { ReviewList } from './review-list';
import { TReviews } from '@/core/schemas/reviews.dto';
import { selectReviewsAction } from '@/core/actions/review/select-review.action';
import { Card } from '../ui/card';

type TReviewSection = {
  workerId: string;
  userAuthId?: string;
  reviews?: TReviews[];
  AddReview?: boolean;
};

export function ReviewSection({
  workerId,
  userAuthId,
  AddReview = true,
}: TReviewSection) {
  const [reviews, setReviews] = useState<TReviews[]>([]);
  const [enableReview, setEnableReview] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadReviews();
  }, [workerId, userAuthId]);

  const loadReviews = async () => {
    try {
      setLoading(true);
      const [reviewsData, canReview] = await selectReviewsAction(workerId, userAuthId);
      setReviews(reviewsData);
      setEnableReview(canReview);
    } catch (error) {
      console.error('Erro ao carregar reviews:', error);
    } finally {
      setLoading(false);
    }
  };

  const enabled = AddReview && enableReview;

  return (
    <View style={styles.container}>
      {enabled && (
        <Card style={styles.card}>
          <Text style={styles.cardTitle}>
            Avaliações dos Usuários ({reviews.length})
          </Text>
          <AddReviewForm workerId={workerId} onReviewAdded={loadReviews} />
        </Card>
      )}

      {reviews.length > 0 && (
        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Avaliações recentes</Text>
          <ReviewList reviews={reviews} />
        </Card>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 24,
  },
  card: {
    padding: 16,
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
    color: '#000',
  },
});
