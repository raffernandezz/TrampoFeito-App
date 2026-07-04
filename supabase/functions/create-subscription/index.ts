// @ts-nocheck - Edge Functions rodam em Deno; o IDE pode mostrar erros mas o código funciona no Supabase
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import Stripe from 'https://esm.sh/stripe@14.14.0?target=deno';

// Remove espaços, quebras de linha e caracteres invisíveis que podem causar "Invalid API Key"
const rawKey = Deno.env.get('STRIPE_SECRET_KEY') || '';
const stripeKey = rawKey.trim().replace(/[\r\n\s]/g, '');

const stripe = new Stripe(stripeKey, {
  apiVersion: '2023-10-16',
  httpClient: Stripe.createFetchHttpClient(),
});

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { priceId, userId } = await req.json();

    if (!priceId) {
      throw new Error('priceId é obrigatório');
    }

    if (!userId) {
      throw new Error('userId é obrigatório');
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    if (!stripeKey || stripeKey.length < 20) {
      throw new Error('STRIPE_SECRET_KEY não configurada. Adicione em Edge Functions → Secrets');
    }

    if (!stripeKey.startsWith('sk_live_') && !stripeKey.startsWith('sk_test_')) {
      throw new Error('STRIPE_SECRET_KEY deve começar com sk_live_ ou sk_test_');
    }

    const userResponse = await fetch(
      `${supabaseUrl}/rest/v1/users?auth_id=eq.${userId}&select=id,email,name,stripe_customer_id`,
      {
        headers: {
          apikey: supabaseKey,
          Authorization: `Bearer ${supabaseKey}`,
        },
      }
    );

    const users = await userResponse.json();
    const user = users[0];

    if (!user) {
      const errDetail = Array.isArray(users) ? `(${users.length} usuários)` : JSON.stringify(users?.message || users);
      throw new Error(`Usuário não encontrado na tabela users. auth_id=${userId} ${errDetail}`);
    }

    let customerId = user.stripe_customer_id;

    // Se o usuário não tem um customer_id no Stripe, cria um novo
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        name: user.name,
        metadata: {
          supabase_user_id: userId,
          supabase_db_id: user.id,
        },
      });

      customerId = customer.id;

      // Atualiza o usuário no Supabase com o stripe_customer_id
      await fetch(`${supabaseUrl}/rest/v1/users?id=eq.${user.id}`, {
        method: 'PATCH',
        headers: {
          apikey: supabaseKey,
          Authorization: `Bearer ${supabaseKey}`,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({ stripe_customer_id: customerId }),
      });
    }

    // Verifica se é preço one-time (plano vitalício) ou recorrente
    const price = await stripe.prices.retrieve(priceId);
    const isLifetime = price.type === 'one_time';

    let clientSecret: string;
    let subscriptionId: string;
    let useSetupIntent = false;

    if (isLifetime) {
      // Plano vitalício: pagamento único via Payment Intent
      const paymentIntent = await stripe.paymentIntents.create({
        amount: price.unit_amount || 63999, // R$ 639,99 em centavos (fallback)
        currency: price.currency || 'brl',
        customer: customerId,
        metadata: {
          supabase_user_id: userId,
          supabase_db_id: user.id,
          plan_type: 'lifetime',
          price_id: priceId,
        },
        automatic_payment_methods: { enabled: true },
      });

      if (!paymentIntent.client_secret) {
        throw new Error('Não foi possível obter o client_secret do pagamento');
      }

      clientSecret = paymentIntent.client_secret;
      subscriptionId = paymentIntent.id; // pi_xxx - usado no sync para identificar
    } else {
      const isMonthly = price.recurring?.interval === 'month';
      const subscriptionParams = {
        customer: customerId,
        items: [{ price: priceId }],
        payment_behavior: 'default_incomplete',
        payment_settings: {
          save_default_payment_method: 'on_subscription',
        },
        expand: ['latest_invoice.payment_intent', 'pending_setup_intent'],
      };
      if (isMonthly) {
        subscriptionParams.trial_period_days = 30;
      }
      const subscription = await stripe.subscriptions.create(subscriptionParams);

      const invoice = subscription.latest_invoice as Stripe.Invoice;
      const paymentIntent = invoice?.payment_intent as Stripe.PaymentIntent | null;
      const setupIntent = subscription.pending_setup_intent as Stripe.SetupIntent | null;

      if (paymentIntent?.client_secret) {
        clientSecret = paymentIntent.client_secret;
      } else if (setupIntent?.client_secret) {
        clientSecret = setupIntent.client_secret;
        useSetupIntent = true;
      } else {
        throw new Error('Não foi possível obter o client_secret');
      }
      subscriptionId = subscription.id;
    }

    return new Response(
      JSON.stringify({
        clientSecret,
        subscriptionId,
        useSetupIntent,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error) {
    console.error('Erro ao criar subscription:', error);
    const message = error instanceof Error ? error.message : String(error);
    return new Response(
      JSON.stringify({ error: message }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      }
    );
  }
});
