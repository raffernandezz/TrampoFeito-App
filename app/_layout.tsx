import { useState, useEffect } from 'react';
import { Stack } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StripeProvider } from '@stripe/stripe-react-native';
import { getStripePublishableKey } from '@/services/stripe';
import { SplashScreen } from '@/components/Loading/splash-screen';

export default function RootLayout() {
  const [isLoading, setIsLoading] = useState(true);
  const stripePublishableKey = getStripePublishableKey();

  useEffect(() => {
    // Prepara o app enquanto mostra o splash
    // O splash tem duração mínima de 2 segundos
  }, []);

  const handleSplashFinish = () => {
    setIsLoading(false);
  };

  // Mostra o splash screen durante o carregamento inicial
  if (isLoading) {
    return <SplashScreen onFinish={handleSplashFinish} />;
  }

  // Se não tiver chave do Stripe, renderiza sem o provider (para não travar)
  // O Stripe só será usado na tela de subscription
  if (!stripePublishableKey || stripePublishableKey.trim() === '') {
    return (
      <GestureHandlerRootView style={{ flex: 1 }}>
        <Stack
          screenOptions={{
            headerShown: false,
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="signin" options={{ headerShown: false }} />
          <Stack.Screen name="signup" options={{ headerShown: false }} />
          <Stack.Screen name="subscription" options={{ headerShown: false }} />
          <Stack.Screen name="recovery" options={{ headerShown: false }} />
          <Stack.Screen name="register-worker" options={{ headerShown: false }} />
          <Stack.Screen name="affiliate" options={{ headerShown: false }} />
        </Stack>
      </GestureHandlerRootView>
    );
  }

  return (
    <StripeProvider publishableKey={stripePublishableKey}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <Stack
          screenOptions={{
            headerShown: false,
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="signin" options={{ headerShown: false }} />
          <Stack.Screen name="signup" options={{ headerShown: false }} />
          <Stack.Screen name="subscription" options={{ headerShown: false }} />
          <Stack.Screen name="recovery" options={{ headerShown: false }} />
          <Stack.Screen name="register-worker" options={{ headerShown: false }} />
          <Stack.Screen name="affiliate" options={{ headerShown: false }} />
          {/* Rotas aninhadas (auth/, profile/) são gerenciadas automaticamente pelo Expo Router */}
        </Stack>
      </GestureHandlerRootView>
    </StripeProvider>
  );
}
