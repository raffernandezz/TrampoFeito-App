import React, { createContext, useContext, useState, useCallback } from 'react';
import { FavoriteToast } from '@/components/ui/toast';

type ToastVariant = 'added' | 'removed';

type ToastState = {
  variant: ToastVariant;
  onUndo?: () => void;
};

type FavoriteToastContextType = {
  showFavoriteToast: (variant: ToastVariant, onUndo?: () => void) => void;
};

const FavoriteToastContext = createContext<FavoriteToastContextType | null>(null);

export function FavoriteToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null);

  const showFavoriteToast = useCallback((variant: ToastVariant, onUndo?: () => void) => {
    setToast({ variant, onUndo });
  }, []);

  const handleDismiss = useCallback(() => {
    setToast(null);
  }, []);

  return (
    <FavoriteToastContext.Provider value={{ showFavoriteToast }}>
      {children}
      {toast && (
        <FavoriteToast
          visible={true}
          variant={toast.variant}
          onDismiss={handleDismiss}
          onUndo={toast.onUndo}
        />
      )}
    </FavoriteToastContext.Provider>
  );
}

export function useFavoriteToast() {
  const ctx = useContext(FavoriteToastContext);
  if (!ctx) {
    return {
      showFavoriteToast: (_variant: ToastVariant, _onUndo?: () => void) => {},
    };
  }
  return ctx;
}
