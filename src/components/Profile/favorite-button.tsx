import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Heart } from 'lucide-react-native';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useFavoriteToast } from '@/contexts/FavoriteToastContext';
import { supabase } from '@/utils/supabase';
import { toggleFavorite } from '@/core/actions/favorites/toogle-favorite.action';
import { selectFavoriteStatusAction } from '@/core/actions/favorites/select-favorite-status.action';

type FavoriteButtonProps = {
  workerId: string;
  initialFavorited?: boolean;
  style?: any;
  onToggle?: (workerId: string, favorited: boolean) => void;
};

export function FavoriteButton({
  workerId,
  initialFavorited = false,
  style,
  onToggle,
}: FavoriteButtonProps) {
  const [favorited, setFavorited] = useState(initialFavorited);
  const [isLoading, setIsLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [message, setMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const { showFavoriteToast } = useFavoriteToast();

  useEffect(() => {
    checkFavoriteStatus();
  }, [workerId]);

  const checkFavoriteStatus = async () => {
    try {
      const { favorited: isFavorited } = await selectFavoriteStatusAction(workerId);
      setFavorited(isFavorited);
    } catch (error) {
      console.error('Error checking favorite status:', error);
    } finally {
      setChecking(false);
    }
  };

  const handleUndoRemove = useCallback(async () => {
    const req = await toggleFavorite(workerId);
    if (req.success) {
      setFavorited(true);
      onToggle?.(workerId, true);
    }
  }, [workerId, onToggle]);

  const handleToggleFavorite = async () => {
    setIsLoading(true);

    try {
      const req = await toggleFavorite(workerId);
      if (req.success) {
        const newState = !favorited;
        setFavorited(newState);
        onToggle?.(workerId, newState);
        setMessage(null);
        if (newState) {
          showFavoriteToast('added');
          supabase.functions.invoke('notify-favorited', { body: { worker_id: workerId } }).catch(() => {});
        } else {
          showFavoriteToast('removed', handleUndoRemove);
        }
      } else {
        setMessage({ type: 'error', text: req.message });
      }
    } catch (error: unknown) {
      console.error('Form submission error:', error);
      setMessage({
        type: 'error',
        text: String(error) || 'Erro desconhecido',
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (checking) {
    return (
      <View style={[styles.container, style]}>
        <ActivityIndicator size="small" color="#ee4c58" />
      </View>
    );
  }

  return (
    <View style={[styles.container, style]}>
      {message?.type === 'error' && (
        <Alert style={styles.alert}>
          <AlertDescription style={styles.alertText}>
            {message.text}
          </AlertDescription>
        </Alert>
      )}

      <TouchableOpacity
        onPress={handleToggleFavorite}
        disabled={isLoading}
        style={[
          styles.button,
          favorited ? styles.buttonFavorited : styles.buttonNotFavorited,
          isLoading && styles.buttonDisabled,
        ]}
      >
        {isLoading ? (
          <ActivityIndicator size="small" color={favorited ? '#fff' : '#ee4c58'} />
        ) : (
          <>
            <Heart
              size={16}
              color={favorited ? '#fff' : '#ee4c58'}
              fill={favorited ? '#fff' : 'transparent'}
            />
            <Text
              style={[
                styles.buttonText,
                favorited ? styles.buttonTextFavorited : styles.buttonTextNotFavorited,
              ]}
            >
              {favorited ? 'Salvo' : 'Adicionar aos favoritos'}
            </Text>
          </>
        )}
      </TouchableOpacity>
    </View>
  );
}

export function FavoriteButtonDisabled() {
  return (
    <View style={styles.container}>
      <View style={[styles.button, styles.buttonDisabled]}>
        <Heart size={16} color="#999" />
        <Text style={[styles.buttonText, styles.buttonTextDisabled]}>
          Adicionar aos favoritos
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  alert: {
    backgroundColor: '#fee2e2',
    borderColor: '#ef4444',
  },
  alertText: {
    color: '#991b1b',
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    minHeight: 36,
  },
  buttonFavorited: {
    backgroundColor: '#ee4c58',
  },
  buttonNotFavorited: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ee4c58',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '500',
  },
  buttonTextFavorited: {
    color: '#fff',
  },
  buttonTextNotFavorited: {
    color: '#ee4c58',
  },
  buttonTextDisabled: {
    color: '#999',
  },
});
