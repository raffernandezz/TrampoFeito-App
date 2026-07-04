import { supabase } from '@/utils/supabase';
import { TSubscriptionStatus, TSubscriptionPlan } from '@/core/schemas/subscription.dto';

export async function getSubscriptionStatus(): Promise<TSubscriptionStatus> {
  try {
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();

    if (!authUser) {
      return {
        hasActiveSubscription: false,
        subscription: null,
        plan: null,
        isLoggedIn: false,
      };
    }

    // Busca o user_id da tabela users (subscriptions.user_id referencia users.id, não auth_id)
    const { data: dbUser, error: userError } = await supabase
      .from('users')
      .select('id')
      .eq('auth_id', authUser.id)
      .single();

    if (userError || !dbUser) {
      return {
        hasActiveSubscription: false,
        subscription: null,
        plan: null,
        isLoggedIn: true,
      };
    }

    const { data: subscriptions, error } = await supabase
      .from('subscriptions')
      .select('*')
      .or(`user_id.eq.${dbUser.id},user_id.eq.${authUser.id}`)
      .in('status', ['active', 'trialing'])
      .order('created_at', { ascending: false })
      .limit(3);

    if (error || !subscriptions?.length) {
      return {
        hasActiveSubscription: false,
        subscription: null,
        plan: null,
        isLoggedIn: true,
      };
    }

    const now = new Date();
    const subscription = subscriptions.find((sub: any) => {
      const hasId = !!(sub.stripe_subscription_id || sub.id);
      if (!hasId) return false;
      const end = sub.current_period_end ? new Date(sub.current_period_end) : null;
      if (!end) return false;
      return end > now;
    });

    if (!subscription) {
      return {
        hasActiveSubscription: false,
        subscription: null,
        plan: null,
        isLoggedIn: true,
      };
    }

    const planType = (subscription as any).plan_type || 'monthly';
    const priceOrProductId = (subscription as any).stripe_price_id || (subscription as any).price_id;
    // Stripe: price_id. Loja (iOS/Android): stripe_price_id = productId (ex: trampofeito_plan_monthly). Sem relação com Stripe.
    const plan = getPlanByPriceIdOrType(priceOrProductId, planType);

    return {
      hasActiveSubscription: true,
      subscription: subscription as any,
      plan: plan || null,
      isLoggedIn: true,
    };
  } catch (error) {
    console.error('Erro ao buscar status da subscription:', error);
    return {
      hasActiveSubscription: false,
      subscription: null,
      plan: null,
      isLoggedIn: false,
    };
  }
}

function getPlanByPriceIdOrType(stripePriceId: string | null, planType: string): TSubscriptionPlan | null {
  const plans: TSubscriptionPlan[] = [
    {
      id: 'monthly',
      name: 'Plano Mensal',
      price: 29.99,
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
      price: 239.99,
      priceId: process.env.EXPO_PUBLIC_STRIPE_PRICE_ID_YEARLY || '',
      interval: 'year',
      features: [
        'Acesso ilimitado a profissionais',
        'Contato direto via WhatsApp',
        'Avaliações e reviews',
        'Suporte prioritário',
        'Economia de 33%',
      ],
      popular: true,
    },
    {
      id: 'lifetime',
      name: 'Plano Vitalício',
      price: 639.99,
      priceId: process.env.EXPO_PUBLIC_STRIPE_PRICE_ID_LIFETIME || '',
      interval: 'lifetime',
      features: [
        'Acesso ilimitado a profissionais',
        'Contato direto via WhatsApp',
        'Avaliações e reviews',
        'Suporte prioritário',
        'Pagamento único',
        'Acesso vitalício à plataforma',
        'Sem renovações',
      ],
      bestValue: true,
    },
  ];

  // Stripe (site): price_id da tabela prices.
  if (stripePriceId) {
    const planByPriceId = plans.find((p) => p.priceId === stripePriceId);
    if (planByPriceId) {
      return planByPriceId;
    }
    // Assinaturas do app (loja): productId da App Store (mensal/anual/plano_vitalicio) ou Play Store (monthly/yearly/vitalicio).
    const storePlanByProductId = plans.find((p) => {
      const id = p.id;
      if (id === 'monthly') return /monthly|month|mensal/.test(stripePriceId);
      if (id === 'yearly') return /yearly|year|anual/.test(stripePriceId);
      if (id === 'lifetime') return /vitalicio|lifetime|plano_vitalicio/.test(stripePriceId);
      return false;
    });
    if (storePlanByProductId) {
      return storePlanByProductId;
    }
  }

  // Fallback: busca pelo plan_type (monthly, yearly, lifetime)
  return plans.find((p) => p.id === planType) || null;
}
