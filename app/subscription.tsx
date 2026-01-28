import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { SiteHeader } from '@/components/Header/site-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Check, CreditCard, X } from 'lucide-react-native';
import { useStripe } from '@stripe/stripe-react-native';
import { getSubscriptionPlans } from '@/core/actions/subscription/get-subscription-plans.action';
import { getSubscriptionStatus } from '@/core/actions/subscription/get-subscription-status.action';
import { createSubscription } from '@/services/stripe';
import { TSubscriptionPlan, TSubscriptionStatus } from '@/core/schemas/subscription.dto';
import { supabase } from '@/utils/supabase';
import { rp, rf, wp } from '@/utils/responsive';

export default function SubscriptionPage() {
  const router = useRouter();
  const { initPaymentSheet, presentPaymentSheet } = useStripe();
  const [plans, setPlans] = useState<TSubscriptionPlan[]>([]);
  const [subscriptionStatus, setSubscriptionStatus] = useState<TSubscriptionStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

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

  const handleSubscribe = async (plan: TSubscriptionPlan) => {
    if (!plan.priceId) {
      Alert.alert('Erro', 'Plano não configurado corretamente');
      return;
    }

    try {
      setProcessing(plan.id);

      // Cria a subscription no backend
      const { clientSecret, subscriptionId } = await createSubscription(plan.priceId);

      if (!clientSecret) {
        throw new Error('Não foi possível criar a assinatura');
      }

      // Inicializa o Payment Sheet
      const { error: initError } = await initPaymentSheet({
        merchantDisplayName: 'TrampoFeito',
        paymentIntentClientSecret: clientSecret,
        defaultBillingDetails: {
          name: (await supabase.auth.getUser()).data.user?.email?.split('@')[0] || '',
        },
      });

      if (initError) {
        throw initError;
      }

      // Apresenta o Payment Sheet
      const { error: presentError } = await presentPaymentSheet();

      if (presentError) {
        if (presentError.code !== 'Canceled') {
          Alert.alert('Erro', presentError.message || 'Erro ao processar pagamento');
        }
        return;
      }

      // Sucesso - recarrega os dados
      Alert.alert('Sucesso', 'Assinatura ativada com sucesso!');
      await loadData();
    } catch (error: any) {
      console.error('Erro ao processar assinatura:', error);
      Alert.alert('Erro', error.message || 'Não foi possível processar a assinatura');
    } finally {
      setProcessing(null);
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <SiteHeader />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#ee4c58" />
          <Text style={styles.loadingText}>Carregando planos...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <SiteHeader />
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>Planos de Assinatura</Text>
          <Text style={styles.subtitle}>
            Escolha o plano ideal para você e tenha acesso completo à plataforma
          </Text>
        </View>

        {subscriptionStatus?.hasActiveSubscription && (
          <Card style={styles.activeSubscriptionCard}>
            <CardHeader>
              <CardTitle style={styles.activeTitle}>
                ✓ Assinatura Ativa
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Text style={styles.activeText}>
                Você está no plano: {subscriptionStatus.plan?.name}
              </Text>
              {subscriptionStatus.subscription?.current_period_end && (
                <Text style={styles.activeText}>
                  Renovação em:{' '}
                  {new Date(
                    subscriptionStatus.subscription.current_period_end
                  ).toLocaleDateString('pt-BR')}
                </Text>
              )}
            </CardContent>
          </Card>
        )}

        <View style={styles.plansContainer}>
          {plans.map((plan) => {
            const isActive =
              subscriptionStatus?.hasActiveSubscription &&
              subscriptionStatus.plan?.id === plan.id;
            const isProcessing = processing === plan.id;

            return (
              <Card
                key={plan.id}
                style={[
                  styles.planCard,
                  plan.popular ? styles.popularCard : undefined,
                  isActive ? styles.activeCard : undefined,
                ].filter(Boolean) as any}
              >
                {plan.popular && (
                  <View style={styles.popularBadge}>
                    <Text style={styles.popularText}>Mais Popular</Text>
                  </View>
                )}
                {isActive && (
                  <View style={styles.activeBadge}>
                    <Text style={styles.activeBadgeText}>Ativo</Text>
                  </View>
                )}

                <CardHeader>
                  <CardTitle style={styles.planTitle}>{plan.name}</CardTitle>
                  <View style={styles.priceContainer}>
                    <Text style={styles.price}>
                      R$ {plan.price.toFixed(2).replace('.', ',')}
                    </Text>
                    <Text style={styles.priceInterval}>
                      /{plan.interval === 'month' ? 'mês' : 'ano'}
                    </Text>
                  </View>
                </CardHeader>

                <CardContent>
                  <View style={styles.featuresList}>
                    {plan.features.map((feature, index) => (
                      <View key={index} style={styles.featureItem}>
                        <Check size={16} color="#10b981" />
                        <Text style={styles.featureText}>{feature}</Text>
                      </View>
                    ))}
                  </View>

                  <Button
                    onPress={() => handleSubscribe(plan)}
                    disabled={isActive || isProcessing}
                    style={[
                      styles.subscribeButton,
                      isActive ? styles.subscribeButtonActive : undefined,
                    ].filter(Boolean) as any}
                  >
                    {isProcessing ? (
                      <>
                        <ActivityIndicator size="small" color="#fff" />
                        <Text style={styles.subscribeButtonText}>Processando...</Text>
                      </>
                    ) : isActive ? (
                      <>
                        <Check size={16} color="#fff" />
                        <Text style={styles.subscribeButtonText}>Assinatura Ativa</Text>
                      </>
                    ) : (
                      <>
                        <CreditCard size={16} color="#fff" />
                        <Text style={styles.subscribeButtonText}>Assinar Agora</Text>
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Todos os planos incluem acesso completo à plataforma. Cancele a qualquer momento.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F7F7',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: rp(16),
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: rp(32),
  },
  loadingText: {
    marginTop: rp(16),
    fontSize: rf(14),
    color: '#666',
  },
  header: {
    marginBottom: rp(24),
    alignItems: 'center',
  },
  title: {
    fontSize: rf(28, 24, 32),
    fontWeight: 'bold',
    color: '#000',
    marginBottom: rp(8),
    textAlign: 'center',
  },
  subtitle: {
    fontSize: rf(14, 12, 16),
    color: '#666',
    textAlign: 'center',
    paddingHorizontal: rp(16),
  },
  activeSubscriptionCard: {
    backgroundColor: '#d1fae5',
    borderColor: '#10b981',
    marginBottom: rp(24),
  },
  activeTitle: {
    color: '#065f46',
  },
  activeText: {
    fontSize: rf(14),
    color: '#065f46',
    marginBottom: rp(4),
  },
  plansContainer: {
    gap: rp(16),
    marginBottom: rp(24),
  },
  planCard: {
    position: 'relative',
    overflow: 'visible',
  },
  popularCard: {
    borderWidth: 2,
    borderColor: '#ee4c58',
  },
  activeCard: {
    borderWidth: 2,
    borderColor: '#10b981',
    backgroundColor: '#f0fdf4',
  },
  popularBadge: {
    position: 'absolute',
    top: -12,
    right: rp(16),
    backgroundColor: '#ee4c58',
    paddingHorizontal: rp(12),
    paddingVertical: rp(4),
    borderRadius: 12,
    zIndex: 1,
  },
  popularText: {
    color: '#fff',
    fontSize: rf(12),
    fontWeight: '600',
  },
  activeBadge: {
    position: 'absolute',
    top: -12,
    right: rp(16),
    backgroundColor: '#10b981',
    paddingHorizontal: rp(12),
    paddingVertical: rp(4),
    borderRadius: 12,
    zIndex: 1,
  },
  activeBadgeText: {
    color: '#fff',
    fontSize: rf(12),
    fontWeight: '600',
  },
  planTitle: {
    fontSize: rf(20, 18, 22),
    marginBottom: rp(8),
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: rp(16),
  },
  price: {
    fontSize: rf(32, 28, 36),
    fontWeight: 'bold',
    color: '#000',
  },
  priceInterval: {
    fontSize: rf(16, 14, 18),
    color: '#666',
    marginLeft: rp(4),
  },
  featuresList: {
    gap: rp(12),
    marginBottom: rp(24),
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(8),
  },
  featureText: {
    fontSize: rf(14, 12, 16),
    color: '#000',
    flex: 1,
  },
  subscribeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: rp(8),
    minHeight: 44,
  },
  subscribeButtonActive: {
    backgroundColor: '#10b981',
  },
  subscribeButtonText: {
    color: '#fff',
    fontSize: rf(16, 14, 18),
    fontWeight: '600',
  },
  footer: {
    padding: rp(16),
    backgroundColor: '#f9fafb',
    borderRadius: 8,
    marginBottom: rp(16),
  },
  footerText: {
    fontSize: rf(12, 10, 14),
    color: '#666',
    textAlign: 'center',
  },
});
