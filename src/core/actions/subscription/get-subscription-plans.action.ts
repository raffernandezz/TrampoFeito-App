import { TSubscriptionPlan } from '@/core/schemas/subscription.dto';

export async function getSubscriptionPlans(): Promise<TSubscriptionPlan[]> {
  // Planos hardcoded - você pode buscar do banco de dados
  return [
    {
      id: 'monthly',
      name: 'Plano Mensal',
      price: 29.90,
      priceId: process.env.EXPO_PUBLIC_STRIPE_PRICE_ID_MONTHLY || '',
      interval: 'month',
      features: [
        'Acesso ilimitado a profissionais',
        'Contato direto via WhatsApp',
        'Avaliações e reviews',
        'Suporte prioritário',
      ],
    },
    {
      id: 'yearly',
      name: 'Plano Anual',
      price: 299.90,
      priceId: process.env.EXPO_PUBLIC_STRIPE_PRICE_ID_YEARLY || '',
      interval: 'year',
      features: [
        'Acesso ilimitado a profissionais',
        'Contato direto via WhatsApp',
        'Avaliações e reviews',
        'Suporte prioritário',
        'Economia de 16%',
      ],
      popular: true,
    },
  ];
}
