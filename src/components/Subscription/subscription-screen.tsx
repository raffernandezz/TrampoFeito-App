import React, { Suspense, lazy } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Platform } from 'react-native';
import { SiteHeader } from '@/components/Header/site-header';
import { rp, rf } from '@/utils/responsive';

const SubscriptionScreenStoreLazy = lazy(() =>
  import('./subscription-screen-store').then((m) => ({ default: m.SubscriptionScreenStore }))
);

function StoreFallback() {
  return (
    <View style={storeFallbackStyles.container}>
      <SiteHeader />
      <View style={storeFallbackStyles.content}>
        <Text style={storeFallbackStyles.title}>Assinatura</Text>
        <Text style={storeFallbackStyles.text}>
          A compra in-app está disponível em build de desenvolvimento. Use{' '}
          <Text style={storeFallbackStyles.code}>npx expo run:ios</Text> ou{' '}
          <Text style={storeFallbackStyles.code}>npx expo run:android</Text> para testar.
        </Text>
        <Text style={storeFallbackStyles.sub}>No app, a assinatura é feita apenas por In-App Purchase (App Store / Play Store).</Text>
      </View>
    </View>
  );
}

function WebFallback() {
  return (
    <View style={storeFallbackStyles.container}>
      <SiteHeader />
      <View style={storeFallbackStyles.content}>
        <Text style={storeFallbackStyles.title}>Assinatura</Text>
        <Text style={storeFallbackStyles.text}>
          A assinatura está disponível no app para iOS e Android. Abra o TrampoFeito no celular e vá na aba Assinatura para assinar com In-App Purchase.
        </Text>
      </View>
    </View>
  );
}

const storeFallbackStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  content: { flex: 1, padding: 24, justifyContent: 'center' },
  title: { fontSize: 22, fontWeight: '700', color: '#1a1a1a', marginBottom: 12 },
  text: { fontSize: 15, color: '#333', lineHeight: 22, marginBottom: 8 },
  code: { fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', backgroundColor: '#f0f0f0', paddingHorizontal: 6 },
  sub: { fontSize: 14, color: '#666' },
});

class SubscriptionErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError = () => ({ hasError: true });
  componentDidCatch() {}
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export function SubscriptionScreen() {
  if (Platform.OS === 'ios' || Platform.OS === 'android') {
    return (
      <SubscriptionErrorBoundary fallback={<StoreFallback />}>
        <Suspense fallback={
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' }}>
            <SiteHeader />
            <ActivityIndicator size="large" color="#ee4c58" style={{ marginTop: 100 }} />
          </View>
        }>
          <SubscriptionScreenStoreLazy />
        </Suspense>
      </SubscriptionErrorBoundary>
    );
  }
  return <WebFallback />;
}
