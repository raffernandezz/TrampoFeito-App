import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  Modal,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Linking,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SiteHeader } from '@/components/Header/site-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Crown,
  Calendar,
  AlertTriangle,
  ArrowUpCircle,
  X,
  CreditCard,
} from 'lucide-react-native';
import { supabase } from '@/utils/supabase';
import { isStoreSubscription } from '@/lib/subscription-source';
import { rp, rf, wp } from '@/utils/responsive';

type SubscriptionData = {
  status: string;
  created: string;
  current_period_start: string;
  current_period_end: string;
  cancel_at_period_end: boolean;
  interval: string;
  price: number;
  plan_type: string;
  stripe_subscription_id?: string;
  id?: string;
};

const cancellationReasons = [
  'Muito caro',
  'Quase não uso o serviço',
  'Encontrei uma alternativa melhor',
  'Problemas técnicos',
  'Atendimento ao cliente ruim',
  'Outros',
];

const STORE_SUBSCRIPTION_URLS = {
  ios: 'https://apps.apple.com/account/subscriptions',
  android: 'https://play.google.com/store/account/subscriptions',
} as const;

export default function ManageSubscriptionPage() {
  const router = useRouter();
  const [subscription, setSubscription] = useState<SubscriptionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelModalVisible, setCancelModalVisible] = useState(false);
  const [cancelStep, setCancelStep] = useState(1);
  const [selectedReason, setSelectedReason] = useState('');
  const [feedback, setFeedback] = useState('');
  const [canceling, setCanceling] = useState(false);

  useEffect(() => {
    loadSubscription();
  }, []);

  const loadSubscription = async () => {
    try {
      setLoading(true);
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        router.replace('/signin');
        return;
      }

      const { data: dbUser } = await supabase
        .from('users')
        .select('id')
        .eq('auth_id', user.id)
        .single();

      const { data: sub, error } = await supabase
        .from('subscriptions')
        .select(
          `status,
          price_id,
          stripe_price_id,
          plan_type,
          created,
          cancel_at_period_end,
          current_period_start,
          current_period_end,
          stripe_subscription_id,
          id`
        )
        .or(dbUser?.id ? `user_id.eq.${user.id},user_id.eq.${dbUser.id}` : `user_id.eq.${user.id}`)
        .in('status', ['active', 'trialing'])
        .order('created_at', { ascending: false })
        .limit(1);

      if (error || !sub?.length) {
        setSubscription(null);
        return;
      }

      const subData = sub[0] as any;
      const isStore = isStoreSubscription(subData);

      if (isStore) {
        const planType = subData.plan_type || 'monthly';
        const interval = planType === 'yearly' ? 'year' : planType === 'lifetime' ? 'lifetime' : 'month';
        const planNames: Record<string, string> = {
          monthly: 'Plano Mensal',
          yearly: 'Plano Anual',
          lifetime: 'Plano Vitalício',
        };
        const planPricesCents: Record<string, number> = {
          monthly: 2999,
          yearly: 23990,
          lifetime: 63990,
        };
        setSubscription({
          status: subData.status,
          created: subData.created,
          current_period_start: subData.current_period_start,
          current_period_end: subData.current_period_end,
          cancel_at_period_end: subData.cancel_at_period_end ?? false,
          interval,
          price: planPricesCents[planType] ?? 2999,
          plan_type: planNames[planType] ?? 'Plano Premium',
          stripe_subscription_id: subData.stripe_subscription_id,
          id: subData.id,
        });
        return;
      }

      const { data: price } = await supabase
        .from('prices')
        .select(
          `id,
          unit_amount,
          interval,
          products (name)`
        )
        .eq('id', subData.price_id)
        .eq('active', true)
        .single();

      if (price) {
        const productName = Array.isArray(price.products)
          ? price.products[0]?.name
          : (price.products as any)?.name;

        setSubscription({
          status: subData.status,
          created: subData.created,
          current_period_start: subData.current_period_start,
          current_period_end: subData.current_period_end,
          cancel_at_period_end: subData.cancel_at_period_end,
          interval: price.interval || 'month',
          price: price.unit_amount || 0,
          plan_type: productName || 'Plano Premium',
          stripe_subscription_id: subData.stripe_subscription_id,
          id: subData.id,
        });
      }
    } catch (error) {
      console.error('Erro ao carregar assinatura:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price: number) => {
    return `R$ ${(price / 100).toFixed(2).replace('.', ',')}`;
  };

  const getIntervalText = (interval: string) => {
    switch (interval) {
      case 'month':
        return '/mês';
      case 'year':
        return '/ano';
      case 'lifetime':
        return ' (vitalício)';
      default:
        return '';
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('pt-BR');
  };

  const handleCancelSubscription = async () => {
    if (!selectedReason) {
      Alert.alert('Erro', 'Selecione um motivo para o cancelamento');
      return;
    }

    try {
      setCanceling(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        Alert.alert('Erro', 'Usuário não autenticado');
        return;
      }

      const { error: reasonError } = await supabase.from('reason_cancellation').insert({
        auth_id: user.id,
        reason: selectedReason,
        feedback: feedback,
      });
      if (reasonError) {
        console.warn('Aviso ao salvar motivo:', reasonError.message);
      }

      if (isStoreSubscription(subscription)) {
        return;
      }
      const subscriptionId = subscription?.stripe_subscription_id || subscription?.id;
      if (!subscriptionId) {
        throw new Error('ID da assinatura não encontrado');
      }
      Alert.alert(
        'Cancelar assinatura',
        'Assinaturas feitas fora do app (ex.: site) devem ser canceladas entrando em contato: tech.trampofeito@gmail.com',
        [{ text: 'OK', onPress: () => { setCanceling(false); setCancelModalVisible(false); setCancelStep(1); setSelectedReason(''); setFeedback(''); } }]
      );
      return;
    } catch (error: any) {
      Alert.alert('Erro', error.message || 'Não foi possível cancelar a assinatura');
    } finally {
      setCanceling(false);
    }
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

  if (!subscription) {
    return (
      <View style={styles.container}>
        <SiteHeader />
        <View style={styles.emptyContainer}>
          <CreditCard size={48} color="#999" />
          <Text style={styles.emptyTitle}>Nenhuma assinatura ativa</Text>
          <Text style={styles.emptyText}>
            Você ainda não possui uma assinatura ativa.
          </Text>
          <Button onPress={() => router.push('/subscription')} style={styles.subscribeBtn}>
            <Text style={styles.subscribeBtnText}>Ver Planos</Text>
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
          <Text style={styles.title}>Gerenciar Assinatura</Text>
          <Text style={styles.subtitle}>
            Gerencie suas preferências de assinatura, cobrança e conta
          </Text>
        </View>

        <Card style={styles.subscriptionCard}>
          <CardHeader>
            <View style={styles.cardHeaderRow}>
              <View style={styles.cardTitleRow}>
                <Crown size={20} color="#eab308" />
                <CardTitle>Assinatura Atual</CardTitle>
              </View>
              <Badge
                style={StyleSheet.flatten([
                  styles.statusBadge,
                  subscription.status === 'active'
                    ? styles.activeBadge
                    : styles.canceledBadge,
                ])}
              >
                <Text
                  style={[
                    styles.statusText,
                    subscription.status === 'active'
                      ? styles.activeText
                      : styles.canceledText,
                  ]}
                >
                  {subscription.status === 'active' ? 'Ativo' : 'Cancelado'}
                </Text>
              </Badge>
            </View>
          </CardHeader>
          <CardContent>
            <View style={styles.subscriptionDetails}>
              <View style={styles.planInfo}>
                <Text style={styles.planName}>{subscription.plan_type}</Text>
                <Text style={styles.planPrice}>
                  {formatPrice(subscription.price)}
                  <Text style={styles.planInterval}>
                    {getIntervalText(subscription.interval)}
                  </Text>
                </Text>
              </View>
              <View style={styles.renewalInfo}>
                <View style={styles.renewalRow}>
                  <Calendar size={16} color="#666" />
                  <Text style={styles.renewalText}>
                    {subscription.interval === 'lifetime'
                      ? 'Acesso vitalício - sem renovação'
                      : `Renova em ${formatDate(subscription.current_period_end)}`}
                  </Text>
                </View>
              </View>
            </View>

            {subscription.cancel_at_period_end && (
              <View style={styles.cancelWarning}>
                <AlertTriangle size={16} color="#b91c1c" />
                <Text style={styles.cancelWarningText}>
                  Sua assinatura será cancelada em {formatDate(subscription.current_period_end)}.
                  Você pode reativá-la a qualquer momento antes desta data.
                </Text>
              </View>
            )}
          </CardContent>
        </Card>

        <View style={styles.actionsContainer}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => router.push('/subscription')}
          >
            <ArrowUpCircle size={24} color="#2563eb" />
            <Text style={styles.actionTitle}>Alterar Plano</Text>
            <Text style={styles.actionSubtitle}>Trocar plano atual</Text>
          </TouchableOpacity>

          {subscription.interval !== 'lifetime' && !subscription.cancel_at_period_end && (
            <TouchableOpacity
              style={[styles.actionButton, styles.cancelActionButton]}
              onPress={() => {
                if (isStoreSubscription(subscription)) {
                  const storeName = Platform.OS === 'ios' ? 'App Store' : 'Play Store';
                  const url = STORE_SUBSCRIPTION_URLS[Platform.OS as 'ios' | 'android'] ?? STORE_SUBSCRIPTION_URLS.android;
                  Alert.alert(
                    'Cancelar assinatura',
                    `Para cancelar, abra as configurações da assinatura na ${storeName}. Deseja abrir agora?`,
                    [
                      { text: 'Não', style: 'cancel' },
                      { text: 'Abrir', onPress: () => Linking.openURL(url) },
                    ]
                  );
                } else {
                  setCancelModalVisible(true);
                }
              }}
            >
              <X size={24} color="#dc2626" />
              <Text style={[styles.actionTitle, styles.cancelText]}>Cancelar</Text>
              <Text style={styles.actionSubtitle}>
                {isStoreSubscription(subscription)
                  ? `Gerenciar na ${Platform.OS === 'ios' ? 'App Store' : 'Play Store'}`
                  : 'Encerrar assinatura'}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.infoSection}>
          <Text style={styles.infoText}>
            Dúvidas sobre sua assinatura? Entre em contato pelo email:{' '}
            <Text style={styles.infoEmail}>tech.trampofeito@gmail.com</Text>
          </Text>
        </View>
      </ScrollView>

      <Modal
        visible={cancelModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => {
          setCancelModalVisible(false);
          setCancelStep(1);
          setSelectedReason('');
          setFeedback('');
        }}
      >
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.modalKeyboardAvoid}
            {...(Platform.OS === 'ios' && { keyboardVerticalOffset: 60 })}
          >
          <View style={styles.modalContent}>
            {cancelStep === 1 && (
              <>
                <View style={styles.modalHeader}>
                  <AlertTriangle size={24} color="#dc2626" />
                  <Text style={styles.modalTitle}>Cancelar Assinatura</Text>
                </View>
                <Text style={styles.modalDescription}>
                  Lamentamos sua partida. Sua assinatura permanecerá ativa até{' '}
                  {formatDate(subscription.current_period_end)}.
                </Text>

                <View style={styles.warningBox}>
                  <AlertTriangle size={16} color="#b45309" />
                  <Text style={styles.warningText}>
                    Após o cancelamento, você perderá o acesso a: Conecte-se com clientes
                    locais
                  </Text>
                </View>

                <View style={styles.modalButtons}>
                  <Button
                    onPress={() => {
                      setCancelModalVisible(false);
                      setCancelStep(1);
                    }}
                    style={styles.keepButton}
                  >
                    <Text style={styles.keepButtonText}>Manter Assinatura</Text>
                  </Button>
                  <Button
                    onPress={() => setCancelStep(2)}
                    style={styles.continueButton}
                  >
                    <Text style={styles.continueButtonText}>Continuar Cancelamento</Text>
                  </Button>
                </View>
              </>
            )}

            {cancelStep === 2 && (
              <>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Ajude-nos a Melhorar</Text>
                </View>
                <Text style={styles.modalDescription}>
                  Por favor, informe-nos o motivo do cancelamento para que possamos
                  melhorar nosso serviço.
                </Text>

                <Text style={styles.reasonLabel}>Motivo do cancelamento:</Text>
                <ScrollView style={styles.reasonList}>
                  {cancellationReasons.map((reason) => (
                    <TouchableOpacity
                      key={reason}
                      style={[
                        styles.reasonItem,
                        selectedReason === reason && styles.reasonItemSelected,
                      ]}
                      onPress={() => setSelectedReason(reason)}
                    >
                      <View
                        style={[
                          styles.radioButton,
                          selectedReason === reason && styles.radioButtonSelected,
                        ]}
                      />
                      <Text style={styles.reasonText}>{reason}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                <Text style={styles.feedbackLabel}>Feedback adicional (opcional):</Text>
                <TextInput
                  style={styles.feedbackInput}
                  placeholder="Conte-nos mais sobre sua experiência..."
                  multiline
                  numberOfLines={3}
                  value={feedback}
                  onChangeText={setFeedback}
                />

                <View style={styles.modalButtons}>
                  <Button
                    onPress={() => setCancelStep(1)}
                    style={styles.backButton}
                  >
                    <Text style={styles.backButtonText}>Voltar</Text>
                  </Button>
                  <Button
                    onPress={handleCancelSubscription}
                    disabled={!selectedReason || canceling}
                    style={StyleSheet.flatten([
                      styles.cancelButton,
                      (!selectedReason || canceling) ? styles.disabledButton : {},
                    ])}
                  >
                    {canceling ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <Text style={styles.cancelButtonText}>Cancelar Assinatura</Text>
                    )}
                  </Button>
                </View>
              </>
            )}
          </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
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
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: rp(32),
  },
  emptyTitle: {
    fontSize: rf(20),
    fontWeight: 'bold',
    color: '#000',
    marginTop: rp(16),
    marginBottom: rp(8),
  },
  emptyText: {
    fontSize: rf(14),
    color: '#666',
    textAlign: 'center',
    marginBottom: rp(24),
  },
  subscribeBtn: {
    paddingHorizontal: rp(24),
  },
  subscribeBtnText: {
    color: '#fff',
    fontWeight: '600',
  },
  header: {
    marginBottom: rp(24),
  },
  title: {
    fontSize: rf(28, 24, 32),
    fontWeight: 'bold',
    color: '#000',
    marginBottom: rp(8),
  },
  subtitle: {
    fontSize: rf(14, 12, 16),
    color: '#666',
  },
  subscriptionCard: {
    marginBottom: rp(24),
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(8),
  },
  statusBadge: {
    paddingHorizontal: rp(12),
    paddingVertical: rp(4),
    borderRadius: 4,
  },
  activeBadge: {
    backgroundColor: '#dcfce7',
  },
  canceledBadge: {
    backgroundColor: '#fee2e2',
  },
  statusText: {
    fontSize: rf(14),
    fontWeight: '600',
  },
  activeText: {
    color: '#15803d',
  },
  canceledText: {
    color: '#b91c1c',
  },
  subscriptionDetails: {
    gap: rp(16),
  },
  planInfo: {
    gap: rp(4),
  },
  planName: {
    fontSize: rf(18),
    fontWeight: '600',
    color: '#000',
  },
  planPrice: {
    fontSize: rf(28),
    fontWeight: 'bold',
    color: '#ee4c58',
  },
  planInterval: {
    fontSize: rf(14),
    fontWeight: 'normal',
    color: '#666',
  },
  renewalInfo: {
    gap: rp(8),
  },
  renewalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(8),
  },
  renewalText: {
    fontSize: rf(14),
    color: '#666',
  },
  cancelWarning: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: rp(8),
    backgroundColor: '#fef2f2',
    padding: rp(12),
    borderRadius: 8,
    marginTop: rp(16),
  },
  cancelWarningText: {
    flex: 1,
    fontSize: rf(14),
    color: '#b91c1c',
  },
  actionsContainer: {
    flexDirection: 'row',
    gap: rp(12),
    marginBottom: rp(24),
  },
  actionButton: {
    flex: 1,
    backgroundColor: '#fff',
    padding: rp(16),
    borderRadius: 8,
    alignItems: 'center',
    gap: rp(8),
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  cancelActionButton: {
    borderColor: '#fecaca',
  },
  actionTitle: {
    fontSize: rf(14),
    fontWeight: '600',
    color: '#000',
  },
  actionSubtitle: {
    fontSize: rf(12),
    color: '#666',
  },
  cancelText: {
    color: '#dc2626',
  },
  infoSection: {
    backgroundColor: '#f9fafb',
    padding: rp(16),
    borderRadius: 8,
    marginBottom: rp(16),
  },
  infoText: {
    fontSize: rf(14),
    color: '#666',
    textAlign: 'center',
  },
  infoEmail: {
    color: '#2563eb',
    fontWeight: '500',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: rp(16),
  },
  modalKeyboardAvoid: {
    width: '100%',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: rp(24),
    width: '100%',
    maxWidth: 400,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(8),
    marginBottom: rp(12),
  },
  modalTitle: {
    fontSize: rf(18),
    fontWeight: 'bold',
    color: '#000',
  },
  modalDescription: {
    fontSize: rf(14),
    color: '#666',
    marginBottom: rp(16),
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: rp(8),
    backgroundColor: '#fffbeb',
    padding: rp(12),
    borderRadius: 8,
    marginBottom: rp(24),
  },
  warningText: {
    flex: 1,
    fontSize: rf(14),
    color: '#b45309',
  },
  modalButtons: {
    gap: rp(12),
  },
  keepButton: {
    backgroundColor: '#f3f4f6',
  },
  keepButtonText: {
    color: '#000',
    fontWeight: '600',
  },
  continueButton: {
    backgroundColor: '#dc2626',
  },
  continueButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  reasonLabel: {
    fontSize: rf(14),
    fontWeight: '600',
    color: '#000',
    marginBottom: rp(12),
  },
  reasonList: {
    maxHeight: 200,
    marginBottom: rp(16),
  },
  reasonItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(12),
    paddingVertical: rp(10),
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  reasonItemSelected: {
    backgroundColor: '#fef2f2',
    marginHorizontal: -rp(8),
    paddingHorizontal: rp(8),
    borderRadius: 4,
  },
  radioButton: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#d1d5db',
  },
  radioButtonSelected: {
    borderColor: '#dc2626',
    backgroundColor: '#dc2626',
  },
  reasonText: {
    fontSize: rf(14),
    color: '#000',
  },
  feedbackLabel: {
    fontSize: rf(14),
    fontWeight: '600',
    color: '#000',
    marginBottom: rp(8),
  },
  feedbackInput: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: rp(12),
    fontSize: rf(14),
    minHeight: 80,
    textAlignVertical: 'top',
    marginBottom: rp(24),
  },
  backButton: {
    backgroundColor: '#f3f4f6',
  },
  backButtonText: {
    color: '#000',
    fontWeight: '600',
  },
  cancelButton: {
    backgroundColor: '#dc2626',
  },
  cancelButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  disabledButton: {
    opacity: 0.5,
  },
});
