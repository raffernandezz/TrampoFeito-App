import { useRef, useState, useEffect, useCallback } from 'react';
import { KeyboardAvoidingView, Platform, View, StyleSheet, Animated, Easing } from 'react-native';
import { Stack } from 'expo-router';
import * as SplashScreenNative from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SplashScreen } from '@/components/Loading/splash-screen';
import { useNotifications } from '@/hooks/useNotifications';
import { FavoriteToastProvider } from '@/contexts/FavoriteToastContext';
import { AuthProvider } from '@/contexts/AuthContext';

// Mantém a splash nativa visível até nossa animação estar pronta
SplashScreenNative.preventAutoHideAsync();

function NotificationHandler({ children }: { children: React.ReactNode }) {
  useNotifications();
  return <>{children}</>;
}

const stackScreens = (
  <Stack screenOptions={{ headerShown: false }}>
    <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
    <Stack.Screen name="signin" options={{ headerShown: false }} />
    <Stack.Screen name="signup" options={{ headerShown: false }} />
    <Stack.Screen name="subscription" options={{ headerShown: false }} />
    <Stack.Screen name="recovery" options={{ headerShown: false }} />
    <Stack.Screen name="reset-password" options={{ headerShown: false }} />
    <Stack.Screen name="register-worker" options={{ headerShown: false }} />
    <Stack.Screen name="affiliate" options={{ headerShown: false }} />
    <Stack.Screen name="help" options={{ headerShown: false }} />
    <Stack.Screen name="privacy" options={{ headerShown: false }} />
    <Stack.Screen name="terms" options={{ headerShown: false }} />
    <Stack.Screen name="manage-subscription" options={{ headerShown: false }} />
  </Stack>
);

function AppShell() {
  const content = (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <NotificationHandler>{stackScreens}</NotificationHandler>
      </GestureHandlerRootView>
    </KeyboardAvoidingView>
  );

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <FavoriteToastProvider>
          <StatusBar style="dark" />
          {content}
        </FavoriteToastProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const SETTLE_DURATION = 720;

const isMobile = Platform.OS === 'ios' || Platform.OS === 'android';

export default function RootLayout() {
  // No iOS e Android: ao abrir o app, mostrar primeiro a intro animada. Na web: ir direto ao app.
  const [showSplash, setShowSplash] = useState(() => isMobile);
  const appScale = useRef(new Animated.Value(0.98)).current;
  const appOpacity = useRef(new Animated.Value(0.94)).current;

  useEffect(() => {
    if (isMobile) {
      SplashScreenNative.hideAsync();
    }
  }, []);

  const handleSplashStartExit = useCallback(() => {
    const easing = Easing.bezier(0.33, 0.01, 0.2, 1);
    Animated.parallel([
      Animated.timing(appScale, {
        toValue: 1,
        duration: SETTLE_DURATION,
        easing,
        useNativeDriver: true,
      }),
      Animated.timing(appOpacity, {
        toValue: 1,
        duration: SETTLE_DURATION,
        easing,
        useNativeDriver: true,
      }),
    ]).start();
  }, [appScale, appOpacity]);

  const handleSplashFinish = useCallback(() => {
    setShowSplash(false);
  }, []);

  return (
    <View style={styles.root}>
      <Animated.View
        style={[
          styles.appWrapper,
          {
            opacity: appOpacity,
            transform: [{ scale: appScale }],
          },
        ]}
      >
        <AppShell />
      </Animated.View>
      {showSplash && isMobile && (
        <View style={styles.splashOverlay} pointerEvents="box-none">
          <SplashScreen onStartExit={handleSplashStartExit} onFinish={handleSplashFinish} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#ee4c58', // mesma cor da splash — evita flash de outras telas ao abrir o app
  },
  appWrapper: {
    flex: 1,
  },
  splashOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9999,
    elevation: 9999,
  },
});
