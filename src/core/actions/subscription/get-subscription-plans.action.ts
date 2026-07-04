import { Platform } from 'react-native';
import { TSubscriptionPlan } from '@/core/schemas/subscription.dto';
import { getStoreProductId } from '@/services/in-app-purchase';

const platform = Platform.OS as 'ios' | 'android';

export async function getSubscriptionPlans(): Promise<TSubscriptionPlan[]> {
  // Planos de assinatura do TrampoFeito
  // priceId = Stripe (só usado no site/web). storeProductId = App Store ou Play Store conforme a plataforma.
  return [
    {
      id: 'monthly',
      name: 'Plano Mensal',
      price: 29.99,
      priceId: process.env.EXPO_PUBLIC_STRIPE_PRICE_ID_MONTHLY || '',
      interval: 'month',
      storeProductId: getStoreProductId('month', platform),
      features: [
        'Conecte-se com clientes locais',
        'Suporte por e-mail',
      ],
    },
    {
      id: 'yearly',
      name: 'Plano Anual',
      price: 239.90,
      priceId: process.env.EXPO_PUBLIC_STRIPE_PRICE_ID_YEARLY || '',
      interval: 'year',
      storeProductId: getStoreProductId('year', platform),
      features: [
        'Tudo no Plano Mensal',
        'Desconto no pagamento',
      ],
      popular: true,
    },
    {
      id: 'lifetime',
      name: 'Plano Vitalício',
      price: 639.90,
      priceId: process.env.EXPO_PUBLIC_STRIPE_PRICE_ID_LIFETIME || '',
      interval: 'lifetime',
      storeProductId: getStoreProductId('lifetime', platform),
      features: [
        'Todos os recursos atuais e futuros',
        'Acesso vitalício à plataforma',
      ],
      bestValue: true,
    },
  ];
}
