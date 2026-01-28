import { supabase } from '@/utils/supabase';
import { TSubscriptionStatus } from '@/core/schemas/subscription.dto';

export async function getSubscriptionStatus(): Promise<TSubscriptionStatus> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return {
        hasActiveSubscription: false,
        subscription: null,
        plan: null,
      };
    }

    const { data: subscription, error } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', user.id)
      .in('status', ['active', 'trialing'])
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (error || !subscription) {
      return {
        hasActiveSubscription: false,
        subscription: null,
        plan: null,
      };
    }

    // Busca o plano associado baseado no plan_type ou stripe_price_id
    const planType = (subscription as any).plan_type || 'monthly';
    const plan = getPlanById(planType === 'monthly' ? 'monthly' : 'yearly');

    return {
      hasActiveSubscription: true,
      subscription: subscription as any,
      plan: plan || null,
    };
  } catch (error) {
    console.error('Erro ao buscar status da subscription:', error);
    return {
      hasActiveSubscription: false,
      subscription: null,
      plan: null,
    };
  }
}

function getPlanById(planId: string) {
  // Planos hardcoded - você pode mover isso para o banco de dados
  const plans = [
    {
      id: 'monthly',
      name: 'Plano Mensal',
      price: 29.90,
      priceId: process.env.EXPO_PUBLIC_STRIPE_PRICE_ID_MONTHLY || '',
      interval: 'month' as const,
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
      interval: 'year' as const,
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

  return plans.find((p) => p.id === planId) || null;
}
