import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Star } from 'lucide-react-native';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { createReviewAction } from '@/core/actions/review/create-review.action';

type AddReviewFormProps = {
  workerId: string;
  onReviewAdded?: () => void;
};

export function AddReviewForm({ workerId, onReviewAdded }: AddReviewFormProps) {
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const handleSubmit = async () => {
    if (rating === 0) {
      setMessage({ type: 'error', text: 'Selecione uma classificação' });
      return;
    }

    setLoading(true);
    setMessage(null);

    const result = await createReviewAction({
      workerId,
      rating,
      comment: comment || undefined,
    });

    if (result.error) {
      setMessage({ type: 'error', text: result.error });
    } else {
      setMessage({
        type: 'success',
        text: 'Avaliação adicionada com sucesso!',
      });
      setRating(0);
      setComment('');
      if (onReviewAdded) {
        onReviewAdded();
      }
    }

    setLoading(false);
  };

  return (
    <View style={styles.container}>
      {message && (
        <Alert
          style={
            message.type === 'error'
              ? styles.errorAlert
              : styles.successAlert
          }
        >
          <AlertDescription
            style={
              message.type === 'error'
                ? styles.errorText
                : styles.successText
            }
          >
            {message.text}
          </AlertDescription>
        </Alert>
      )}

      <View style={styles.ratingContainer}>
        <Label>Nota</Label>
        <View style={styles.starsContainer}>
          {[1, 2, 3, 4, 5].map((star) => (
            <TouchableOpacity
              key={star}
              onPress={() => setRating(star)}
              style={styles.starButton}
            >
              <Star
                size={24}
                color={
                  star <= (hoveredRating || rating) ? '#fbbf24' : '#d1d5db'
                }
                fill={star <= (hoveredRating || rating) ? '#fbbf24' : 'transparent'}
              />
            </TouchableOpacity>
          ))}
          {rating > 0 && (
            <Text style={styles.ratingText}>
              {rating} estrela{rating !== 1 ? 's' : ''}
            </Text>
          )}
        </View>
      </View>

      <View style={styles.commentContainer}>
        <Label>Comentário (opcional)</Label>
        <Input
          placeholder="Compartilhe sua experiência trabalhando com este profissional..."
          value={comment}
          onChangeText={setComment}
          multiline
          numberOfLines={4}
          style={styles.textarea}
        />
      </View>

      <Button
        onPress={handleSubmit}
        disabled={loading || rating === 0}
        style={styles.submitButton}
      >
        {loading ? 'Adicionando...' : 'Adicionar'}
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
  errorAlert: {
    backgroundColor: '#fee2e2',
    borderColor: '#ef4444',
  },
  successAlert: {
    backgroundColor: '#d1fae5',
    borderColor: '#10b981',
  },
  errorText: {
    color: '#991b1b',
  },
  successText: {
    color: '#065f46',
  },
  ratingContainer: {
    gap: 8,
  },
  starsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  starButton: {
    padding: 4,
  },
  ratingText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#666',
  },
  commentContainer: {
    gap: 8,
  },
  textarea: {
    minHeight: 100,
    textAlignVertical: 'top',
    paddingTop: 12,
  },
  submitButton: {
    marginTop: 8,
  },
});
