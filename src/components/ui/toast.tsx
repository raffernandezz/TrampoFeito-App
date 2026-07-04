import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Animated,
  TouchableOpacity,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Heart, Check } from 'lucide-react-native';

const TOAST_HEIGHT = 56;
const DURATION_MS = 2000;

type ToastVariant = 'added' | 'removed';

type FavoriteToastProps = {
  visible: boolean;
  variant: ToastVariant;
  onDismiss: () => void;
  onUndo?: () => void;
};

export function FavoriteToast({
  visible,
  variant,
  onDismiss,
  onUndo,
}: FavoriteToastProps) {
  const insets = useSafeAreaInsets();
  const translateY = useRef(new Animated.Value(120)).current;
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!visible) return;

    translateY.setValue(120);
    Animated.spring(translateY, {
      toValue: 0,
      useNativeDriver: true,
      tension: 65,
      friction: 11,
    }).start();

    timeoutRef.current = setTimeout(() => {
      Animated.timing(translateY, {
        toValue: 120,
        duration: 250,
        useNativeDriver: true,
      }).start(() => {
        onDismiss();
      });
    }, DURATION_MS);

    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [visible]);

  const handleUndo = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    onUndo?.();
    Animated.timing(translateY, {
      toValue: 120,
      duration: 200,
      useNativeDriver: true,
    }).start(() => onDismiss());
  };

  if (!visible) return null;

  const isAdded = variant === 'added';
  const message = isAdded
    ? 'Adicionado aos favoritos'
    : 'Removido dos favoritos';

  return (
    <Modal transparent visible={true} statusBarTranslucent animationType="none">
      <View
        style={[
          styles.overlay,
          { paddingBottom: insets.bottom + 20, paddingHorizontal: 16 },
        ]}
        pointerEvents="box-none"
      >
        <Animated.View
          style={[
            styles.toast,
            isAdded ? styles.toastAdded : styles.toastRemoved,
            { transform: [{ translateY }] },
          ]}
        >
          <View style={styles.iconWrap}>
            {isAdded ? (
              <Check size={22} color="#fff" strokeWidth={2.5} />
            ) : (
              <Heart size={20} color="#fff" />
            )}
          </View>
          <Text style={styles.message} numberOfLines={1}>
            {message}
          </Text>
          {!isAdded && onUndo && (
            <TouchableOpacity
              onPress={handleUndo}
              style={styles.undoButton}
              activeOpacity={0.7}
            >
              <Text style={styles.undoText}>Desfazer</Text>
            </TouchableOpacity>
          )}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'stretch',
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: TOAST_HEIGHT,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  toastAdded: {
    backgroundColor: '#ee4c58',
  },
  toastRemoved: {
    backgroundColor: '#333',
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  message: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: '#fff',
  },
  undoButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  undoText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fff',
    textDecorationLine: 'underline',
  },
});
