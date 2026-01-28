import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Star } from 'lucide-react-native';
import { formatDate, formatUsername } from '@/lib/utils';
import { TReviews } from '@/core/schemas/reviews.dto';

type ReviewListProps = {
  reviews: TReviews[];
};

export function ReviewList({ reviews }: ReviewListProps) {
  return (
    <View style={styles.container}>
      {reviews.map((review) => (
        <View key={review.id} style={styles.reviewItem}>
          <View style={styles.reviewHeader}>
            <View style={styles.reviewHeaderLeft}>
              <View style={styles.stars}>
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    size={16}
                    color={i < review.rating ? '#fbbf24' : '#d1d5db'}
                    fill={i < review.rating ? '#fbbf24' : 'transparent'}
                  />
                ))}
              </View>
              <Text style={styles.username}>{formatUsername(review.username)}</Text>
              <Text style={styles.date}>{formatDate(review.created_at)}</Text>
            </View>
          </View>
          {review.comment && (
            <Text style={styles.comment}>{review.comment}</Text>
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
  reviewItem: {
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  reviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  reviewHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    flexWrap: 'wrap',
  },
  stars: {
    flexDirection: 'row',
    gap: 2,
  },
  username: {
    fontSize: 14,
    fontWeight: '500',
    color: '#000',
  },
  date: {
    fontSize: 12,
    color: '#666',
  },
  comment: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
  },
});
