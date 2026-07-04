import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Alert, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { useIAP, getAvailablePurchases } from 'expo-iap';
import { SiteHeader } from '@/components/Header/site-header';
import { Button } from '@/components/ui/button';
import { Check, Calendar } from 'lucide-react-native';
import { getSubscriptionPlans } from '@/core/actions/subscription/get-subscription-plans.action';
import { getSubscriptionStatus } from '@/core/actions/subscription/get-subscription-status.action';
import { getStoreProductId, validateStorePurchase } from '@/services/in-app-purchase';
import { TSubscriptionPlan, TSubscriptionStatus } from '@/core/schemas/subscription.dto';
import { rp, rf } from '@/utils/responsive';

const platform = Platform.OS as 'ios' | 'android';

const intervalToPlanType = (interval: string): 'monthly' | 'yearly' | 'lifetime' =>
  interval === 'year' ? 'yearly' : interval === 'lifetime' ? 'lifetime' : 'monthly';

export function SubscriptionScreenStore() {
  const router = useRouter();
  const [plans, setPlans] = useState<TSubscriptionPlan[]>([]);
  const [subscriptionStatus, setSubscriptionStatus] = useState<TSubscriptionStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [processingPlanId, setProcessingPlanId] = useState<string | null>(null);
  const [restoring, setRestoring] = useState(false);
  const lastSelectedPlanRef = React.useRef<'month' | 'year' | 'lifetime'>('month');

  const inferPlanTypeFromProductId = (id: string): 'monthly' | 'yearly' | 'lifetime' => {
    if (!id) return 'monthly';
    const lower = id.toLowerCase();
    if (lower.includes('yearly') || lower.includes('anual')) return 'yearly';
    if (lower.includes('lifetime') || lower.includes('vitalicio')) return 'lifetime';
    return 'monthly';
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const [plansData, status] = await Promise.all([
        getSubscriptionPlans(),
        getSubscriptionStatus(),
      ]);
      setPlans(plansData);
      setSubscriptionStatus(status);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      Alert.alert('Erro', 'Não foi possível carregar os planos de assinatura');
    } finally {
      setLoading(false);
    }
  };

  const {
    connected,
    fetchProducts,
    requestPurchase,
    finishTransaction,
    subscriptions: storeSubscriptions,
    products: storeProducts,
  } = useIAP({
    onPurchaseSuccess: async (purchase: any) => {
      // expo-iap pode retornar array em assinaturas (iOS); usar primeiro item
      const single = Array.isArray(purchase) ? purchase[0] : purchase;
      if (!single) {
        setProcessingPlanId(null);
        Alert.alert('Erro', 'Resposta da loja inválida. Tente novamente ou restaure compras.');
        return;
      }
      const productId = single.productId ?? single.product?.id ?? (single as any).productId;
      const transactionId = single.transactionId ?? single.transaction?.transactionIdentifier ?? (single as any).transactionId;
      const transactionReceipt = single.transactionReceipt ?? single.originalTransaction?.transactionReceipt ?? (single as any).transactionReceipt;
      const purchaseTokenUnified =
        single.purchaseToken ??
        transactionReceipt ??
        (single.originalTransaction as any)?.transactionReceipt ??
        JSON.stringify(single);
      // iOS StoreKit 2 pode vir só com purchaseToken (JWS); backend aceita receipt ou transactionId
      const receiptForBackend = transactionReceipt ?? (platform === 'ios' ? single.purchaseToken : undefined) ?? purchaseTokenUnified;

      try {
        const result = await validateStorePurchase({
          platform,
          productId: productId || '',
          purchaseToken: purchaseTokenUnified,
          transactionId: transactionId || undefined,
          receipt: receiptForBackend || purchaseTokenUnified,
          planType: intervalToPlanType(lastSelectedPlanRef.current),
        });

        if (!result.ok) {
          Alert.alert('Erro', result.error ?? 'Não foi possível ativar a assinatura.');
          return;
        }

        await finishTransaction({ purchase: single, isConsumable: false });
        Alert.alert('Sucesso', 'Assinatura ativada com sucesso!');
        await loadData();
      } catch (e: any) {
        Alert.alert('Erro', e?.message ?? 'Erro ao ativar assinatura.');
      } finally {
        setProcessingPlanId(null);
      }
    },
    onPurchaseError: (error: any) => {
      setProcessingPlanId(null);
      if (error?.code !== 'E_USER_CANCELLED') {
        Alert.alert('Erro', error?.message ?? 'Não foi possível concluir a compra.');
      }
    },
  });

  useEffect(() => {
    loadData();
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      loadData();
    }, [])
  );

  // No iOS o StoreKit precisa ter os produtos carregados antes de abrir a tela de compra.
  useEffect(() => {
    if (!connected || !plans.length) return;
    const subs = plans.filter((p) => p.interval !== 'lifetime').map((p) => getStoreProductId(p.interval, platform, p.storeProductId));
    const inApp = plans.filter((p) => p.interval === 'lifetime').map((p) => getStoreProductId(p.interval, platform, p.storeProductId));
    const loadStoreProducts = async () => {
      try {
        if (subs.length) await fetchProducts({ skus: subs, type: 'subs' });
        if (inApp.length) await fetchProducts({ skus: inApp, type: 'in-app' });
      } catch (e) {
        console.warn('Erro ao carregar produtos da loja:', e);
      }
    };
    loadStoreProducts();
  }, [connected, plans, fetchProducts]);

  const handleRestorePurchases = async () => {
    try {
      setRestoring(true);
      const purchases = await getAvailablePurchases({});
      const list = Array.isArray(purchases) ? purchases : purchases ? [purchases] : [];
      let synced = 0;
      for (const p of list) {
        const single = Array.isArray(p) ? p[0] : p;
        if (!single?.productId && !(single as any)?.product?.id) continue;
        const productId = single.productId ?? (single as any).product?.id ?? (single as any).productId;
        const transactionId = single.transactionId ?? (single as any).transaction?.transactionIdentifier;
        const transactionReceipt = single.transactionReceipt ?? (single as any).originalTransaction?.transactionReceipt;
        const purchaseTokenUnified =
          single.purchaseToken ?? transactionReceipt ?? (single as any).originalTransaction?.transactionReceipt ?? JSON.stringify(single);
        const receiptForBackend = transactionReceipt ?? (platform === 'ios' ? single.purchaseToken : undefined) ?? purchaseTokenUnified;
        const result = await validateStorePurchase({
          platform,
          productId: productId || '',
          purchaseToken: purchaseTokenUnified,
          transactionId: transactionId || undefined,
          receipt: receiptForBackend || purchaseTokenUnified,
          planType: inferPlanTypeFromProductId(productId),
        });
        if (result.ok) synced++;
      }
      await loadData();
      if (list.length === 0) {
        Alert.alert('Restaurar compras', 'Nenhuma compra anterior encontrada nesta conta.');
      } else {
        Alert.alert('Restaurar compras', synced > 0 ? `Assinatura(s) restaurada(s).` : 'Nada novo para restaurar. Se já assinou, faça login com a mesma conta.');
      }
    } catch (e: any) {
      Alert.alert('Erro', e?.message ?? 'Não foi possível restaurar as compras.');
    } finally {
      setRestoring(false);
    }
  };

  const handleSubscribe = async (plan: TSubscriptionPlan) => {
    const storeProductId = getStoreProductId(
      plan.interval,
      platform,
      plan.storeProductId
    );
    lastSelectedPlanRef.current = plan.interval;

    if (platform === 'ios') {
      const found = plan.interval === 'lifetime'
        ? storeProducts.some((p) => (p as any).id === storeProductId)
        : storeSubscriptions.some((s) => (s as any).id === storeProductId);
      if (!found) {
        Alert.alert(
          'Produto não disponível na App Store',
          'A Apple ainda não retornou este produto. No App Store Connect:\n\n1. Vá na versão do app (ex.: 1.0.0)\n2. Em "Compras dentro do app e assinaturas", adicione as assinaturas\n3. Envie a versão para revisão\n\nDepois aguarde alguns minutos e tente de novo.',
          [{ text: 'OK' }]
        );
        return;
      }
    }
    if (platform === 'android') {
      const found = plan.interval === 'lifetime'
        ? storeProducts.some((p) => (p as any).id === storeProductId)
        : storeSubscriptions.some((s) => (s as any).id === storeProductId);
      if (!found) {
        Alert.alert(
          'Produto não disponível na Play Store',
          'O Google ainda não retornou este produto. No Play Console:\n\n1. Assinaturas ou Produtos in-app → crie os IDs: trampofeito_plan_monthly, trampofeito_plan_yearly, trampofeito_vitalicio\n2. Ative a assinatura/licença de teste se necessário\n3. Aguarde alguns minutos e reabra o app.',
          [{ text: 'OK' }]
        );
        return;
      }
    }

    try {
      setProcessingPlanId(plan.id);
      const productType = plan.interval === 'lifetime' ? 'in-app' : 'subs';
      await requestPurchase({
        request: {
          apple: { sku: storeProductId },
          google: { skus: [storeProductId] },
        },
        type: productType,
      });
    } catch (e: any) {
      setProcessingPlanId(null);
      const code = e?.code ?? '';
      const msg = e?.message ?? '';
      const isUserCancel =
        code === 'E_USER_CANCELLED' ||
        /cancelado|canceled|cancelled/i.test(String(msg));
      if (isUserCancel) {
        return;
      }
      Alert.alert('Erro de compra', msg || 'Não foi possível iniciar a compra. Tente novamente.');
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  };

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      active: 'Ativa',
      trialing: 'Período de teste',
      past_due: 'Pagamento pendente',
      canceled: 'Cancelada',
      incomplete: 'Incompleta',
    };
    return labels[status] || status;
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <SiteHeader />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#ee4c58" />
          <Text style={styles.loadingText}>Carregando...</Text>
        </View>
      </View>
    );
  }

  if (subscriptionStatus?.isLoggedIn === false) {
    return (
      <View style={styles.container}>
        <SiteHeader />
        <View style={styles.needLoginBlock}>
          <Text style={styles.needLoginTitle}>Assinatura</Text>
          <Text style={styles.needLoginText}>Faça login para escolher um plano e assinar.</Text>
          <Button onPress={() => router.push('/signin')} style={styles.needLoginButton}>
            Entrar
          </Button>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <SiteHeader />
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Text style={styles.title}>Assinatura</Text>
          <Text style={styles.subtitle}>
            {subscriptionStatus?.hasActiveSubscription
              ? 'Seu plano atual'
              : 'Escolha um plano. A compra será feita pela ' +
                (platform === 'ios' ? 'App Store' : 'Play Store') +
                '.'}
          </Text>
        </View>

        {!connected && (
          <View style={styles.storeNote}>
            <Text style={styles.storeNoteText}>
              Conectando à {platform === 'ios' ? 'App Store' : 'Play Store'}…
            </Text>
          </View>
        )}

        {connected && plans.length > 0 && (storeSubscriptions?.length === 0) && (storeProducts?.length === 0) && (
          <View style={[styles.storeNote, styles.storeNoteError]}>
            <Text style={styles.storeNoteText}>
              {platform === 'ios'
                ? 'Nenhum produto carregou. No App Store Connect: cadastre as assinaturas, aceite o contrato de apps pagos e envie a versão. Aguarde alguns minutos e reabra o app.'
                : 'Nenhum produto carregou. No Play Console: cadastre assinaturas/produtos (trampofeito_plan_monthly, trampofeito_plan_yearly, trampofeito_vitalicio) e ative licença de teste. Aguarde alguns minutos e reabra o app.'}
            </Text>
          </View>
        )}

        {subscriptionStatus?.hasActiveSubscription && subscriptionStatus.subscription && (
          <View style={styles.currentPlanBlock}>
            <View style={styles.currentPlanRow}>
              <Text style={styles.currentPlanName}>{subscriptionStatus.plan?.name}</Text>
              <View style={styles.currentPlanStatus}>
                <Text style={styles.currentPlanStatusText}>
                  {getStatusLabel((subscriptionStatus.subscription as any).status)}
                </Text>
              </View>
            </View>
            {subscriptionStatus.plan?.interval !== 'lifetime' && (
              <>
                <View style={styles.currentPlanDetail}>
                  <Calendar size={14} color="#666" />
                  <Text style={styles.currentPlanDetailText}>
                    Renova em {formatDate((subscriptionStatus.subscription as any).current_period_end)}
                  </Text>
                </View>
                {(subscriptionStatus.subscription as any).cancel_at_period_end && (
                  <Text style={styles.cancelNote}>Cancelamento ao final do período.</Text>
                )}
                <Button
                  variant="outline"
                  onPress={() => router.push('/manage-subscription')}
                  style={styles.manageBtn}
                >
                  Gerenciar
                </Button>
              </>
            )}
            {subscriptionStatus.plan?.interval === 'lifetime' && (
              <Text style={styles.lifetimeNote}>Acesso vitalício</Text>
            )}
          </View>
        )}

        <Text style={styles.plansLabel}>Planos</Text>
        <View style={styles.plansContainer}>
          {plans.map((plan) => {
            const isActive =
              subscriptionStatus?.hasActiveSubscription && subscriptionStatus.plan?.id === plan.id;
            const isProcessing = processingPlanId === plan.id;

            return (
              <View
                key={plan.id}
                style={[styles.planBlock, isActive && styles.planBlockActive]}
              >
                <View style={styles.planHead}>
                  <Text style={styles.planName}>{plan.name}</Text>
                  {(plan.popular || plan.bestValue) && (
                    <Text style={styles.planTag}>
                      {plan.bestValue ? 'Melhor custo-benefício' : 'Popular'}
                    </Text>
                  )}
                </View>
                <View style={styles.planPriceRow}>
                  <Text style={styles.planPrice}>
                    R$ {plan.price.toFixed(2).replace('.', ',')}
                  </Text>
                  <Text style={styles.planPeriod}>
                    {plan.interval === 'month' ? '/mês' : plan.interval === 'year' ? '/ano' : ' único'}
                  </Text>
                </View>
                {plan.interval === 'month' && (
                  <Text style={styles.planTrial}>1 mês grátis, depois cobramos.</Text>
                )}
                <View style={styles.featuresList}>
                  {plan.features.map((feature, index) => (
                    <View key={index} style={styles.featureRow}>
                      <Check size={14} color="#ee4c58" strokeWidth={2.5} />
                      <Text style={styles.featureLabel}>{feature}</Text>
                    </View>
                  ))}
                </View>
                <Button
                  onPress={() => handleSubscribe(plan)}
                  disabled={isActive || !connected || isProcessing}
                  style={[styles.planCta, isActive && styles.planCtaDisabled]}
                >
                  {isProcessing ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : isActive ? (
                    <Text style={styles.planCtaText}>Plano atual</Text>
                  ) : (
                    <Text style={styles.planCtaText}>
                      {plan.interval === 'month' ? 'Começar teste grátis' : 'Assinar'}
                    </Text>
                  )}
                </Button>
              </View>
            );
          })}
        </View>

        <Text style={styles.footerNote}>Cancele quando quiser pela {platform === 'ios' ? 'App Store' : 'Play Store'}.</Text>

        <Button
          variant="outline"
          onPress={handleRestorePurchases}
          disabled={restoring || !connected}
          style={styles.restoreButton}
        >
          {restoring ? <ActivityIndicator size="small" color="#666" /> : 'Restaurar compras'}
        </Button>

        <View style={styles.legalLinks}>
          <Text
            style={styles.legalLink}
            onPress={() => router.push('/terms')}
          >
            Termos de Uso (EULA)
          </Text>
          <Text style={styles.legalLinkSeparator}> • </Text>
          <Text
            style={styles.legalLink}
            onPress={() => router.push('/privacy')}
          >
            Política de Privacidade
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  scrollView: { flex: 1 },
  content: { padding: rp(20), paddingBottom: rp(40) },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: rp(32) },
  loadingText: { marginTop: rp(16), fontSize: rf(14), color: '#666' },
  needLoginBlock: { flex: 1, padding: rp(24), justifyContent: 'center', alignItems: 'center' },
  needLoginTitle: { fontSize: rf(22), fontWeight: '700', color: '#1a1a1a', marginBottom: rp(12) },
  needLoginText: { fontSize: rf(15), color: '#666', textAlign: 'center', marginBottom: rp(24) },
  needLoginButton: { minWidth: 160 },
  header: { marginBottom: rp(28) },
  title: { fontSize: rf(24, 22, 28), fontWeight: '700', color: '#1a1a1a', marginBottom: rp(4) },
  subtitle: { fontSize: rf(14), color: '#666' },
  storeNote: { marginBottom: rp(16), padding: rp(12), backgroundColor: '#f5f5f5', borderRadius: 8 },
  storeNoteError: { backgroundColor: '#fef3c7' },
  storeNoteText: { fontSize: rf(13), color: '#666' },
  currentPlanBlock: {
    borderWidth: 1,
    borderColor: '#e5e5e5',
    borderRadius: 10,
    padding: rp(16),
    marginBottom: rp(28),
    backgroundColor: '#fafafa',
  },
  currentPlanRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: rp(8) },
  currentPlanName: { fontSize: rf(16), fontWeight: '600', color: '#1a1a1a' },
  currentPlanStatus: { backgroundColor: '#ee4c58', paddingHorizontal: rp(8), paddingVertical: rp(2), borderRadius: 6 },
  currentPlanStatusText: { fontSize: rf(11), fontWeight: '600', color: '#fff' },
  currentPlanDetail: { flexDirection: 'row', alignItems: 'center', gap: rp(6), marginBottom: rp(6) },
  currentPlanDetailText: { fontSize: rf(13), color: '#666' },
  cancelNote: { fontSize: rf(12), color: '#b45309', marginBottom: rp(8) },
  lifetimeNote: { fontSize: rf(13), color: '#666' },
  manageBtn: { marginTop: rp(12), alignSelf: 'flex-start' },
  plansLabel: { fontSize: rf(15), fontWeight: '600', color: '#1a1a1a', marginBottom: rp(14) },
  plansContainer: { gap: rp(18) },
  planBlock: {
    borderWidth: 1,
    borderColor: '#e5e5e5',
    borderRadius: 10,
    padding: rp(18),
    backgroundColor: '#fff',
  },
  planBlockActive: { borderColor: '#ee4c58', backgroundColor: '#fffafa' },
  planHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: rp(6), marginBottom: rp(10) },
  planName: { fontSize: rf(17), fontWeight: '600', color: '#1a1a1a' },
  planTag: { fontSize: rf(11), color: '#ee4c58', fontWeight: '600' },
  planPriceRow: { flexDirection: 'row', alignItems: 'baseline', marginBottom: rp(4) },
  planPrice: { fontSize: rf(26, 24, 30), fontWeight: '700', color: '#1a1a1a' },
  planPeriod: { fontSize: rf(14), color: '#666', marginLeft: rp(4) },
  planTrial: { fontSize: rf(12), color: '#666', marginBottom: rp(14) },
  featuresList: { gap: rp(8), marginBottom: rp(18) },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: rp(8) },
  featureLabel: { fontSize: rf(13), color: '#333', flex: 1 },
  planCta: { minHeight: 44, justifyContent: 'center' },
  planCtaDisabled: { backgroundColor: '#999' },
  planCtaText: { color: '#fff', fontSize: rf(15), fontWeight: '600' },
  footerNote: { fontSize: rf(12), color: '#888', textAlign: 'center', marginTop: rp(24) },
  restoreButton: { marginTop: rp(16), alignSelf: 'center', minWidth: 180 },
  legalLinks: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: rp(20),
    marginBottom: rp(16),
  },
  legalLink: { fontSize: rf(12), color: '#2563eb', textDecorationLine: 'underline' },
  legalLinkSeparator: { fontSize: rf(12), color: '#888' },
});
