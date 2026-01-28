import { supabase } from '@/utils/supabase';

const STRIPE_PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY || '';

export const getStripePublishableKey = () => {
  if (!STRIPE_PUBLISHABLE_KEY) {
    console.warn('⚠️ Stripe publishable key not configured');
  }
  return STRIPE_PUBLISHABLE_KEY;
};

/**
 * Cria um Payment Intent no backend via Supabase Edge Function
 */
export async function createPaymentIntent(amount: number, currency: string = 'brl') {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      throw new Error('Usuário não autenticado');
    }

    // Chama a Edge Function do Supabase que cria o Payment Intent
    const { data, error } = await supabase.functions.invoke('create-payment-intent', {
      body: {
        amount,
        currency,
        userId: user.id,
      },
    });

    if (error) {
      throw error;
    }

    return data;
  } catch (error) {
    console.error('Erro ao criar Payment Intent:', error);
    throw error;
  }
}

/**
 * Cria uma Subscription no backend via Supabase Edge Function
 */
export async function createSubscription(priceId: string) {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      throw new Error('Usuário não autenticado');
    }

    // Chama a Edge Function do Supabase que cria a Subscription
    const { data, error } = await supabase.functions.invoke('create-subscription', {
      body: {
        priceId,
        userId: user.id,
      },
    });

    if (error) {
      throw error;
    }

    // Retorna clientSecret e subscriptionId
    // A Edge Function deve retornar: { clientSecret: string, subscriptionId: string }
    return {
      clientSecret: data?.clientSecret || data?.subscription?.latest_invoice?.payment_intent?.client_secret,
      subscriptionId: data?.subscriptionId || data?.subscription?.id,
    };
  } catch (error) {
    console.error('Erro ao criar Subscription:', error);
    throw error;
  }
}

/**
 * Cancela uma subscription
 */
export async function cancelSubscription(subscriptionId: string) {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      throw new Error('Usuário não autenticado');
    }

    const { data, error } = await supabase.functions.invoke('cancel-subscription', {
      body: {
        subscriptionId,
        userId: user.id,
      },
    });

    if (error) {
      throw error;
    }

    return data;
  } catch (error) {
    console.error('Erro ao cancelar Subscription:', error);
    throw error;
  }
}

/**
 * Busca o status da subscription do usuário
 */
export async function getUserSubscription() {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return null;
    }

    const { data, error } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .single();

    if (error && error.code !== 'PGRST116') {
      // PGRST116 = no rows returned
      console.error('Erro ao buscar subscription:', error);
      return null;
    }

    return data;
  } catch (error) {
    console.error('Erro ao buscar subscription:', error);
    return null;
  }
}
