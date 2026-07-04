// @ts-nocheck - Edge Functions rodam em Deno
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import Stripe from 'https://esm.sh/stripe@14.14.0?target=deno';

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
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { subscriptionId } = await req.json();

    if (!subscriptionId) {
      throw new Error('subscriptionId é obrigatório');
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';

    // Plano vitalício: subscriptionId é o paymentIntentId (pi_xxx)
    if (subscriptionId.startsWith('pi_')) {
      const paymentIntent = await stripe.paymentIntents.retrieve(subscriptionId);

      if (paymentIntent.status !== 'succeeded') {
        throw new Error('Pagamento ainda não foi confirmado');
      }

      const userId = paymentIntent.metadata?.supabase_db_id;
      const priceId = paymentIntent.metadata?.price_id;

      if (!userId) {
        throw new Error('Metadados do pagamento inválidos');
      }

      // Cria/atualiza o registro de assinatura vitalícia
      const lifetimeEnd = new Date('2099-12-31').toISOString();
      const body = {
        user_id: userId,
        stripe_subscription_id: `lifetime_${subscriptionId}`,
        stripe_customer_id: paymentIntent.customer,
        stripe_price_id: priceId || null,
        status: 'active',
        current_period_start: new Date().toISOString(),
        current_period_end: lifetimeEnd,
        updated_at: new Date().toISOString(),
      };

      const upsertResponse = await fetch(`${supabaseUrl}/rest/v1/subscriptions`, {
        method: 'POST',
        headers: {
          apikey: supabaseKey,
          Authorization: `Bearer ${supabaseKey}`,
          'Content-Type': 'application/json',
          Prefer: 'return=representation,resolution=merge-duplicates',
        },
        body: JSON.stringify(body),
      });

      if (!upsertResponse.ok) {
        const errText = await upsertResponse.text();
        throw new Error('Erro ao salvar assinatura vitalícia: ' + errText);
      }

      return new Response(
        JSON.stringify({ success: true, status: 'active' }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200,
        }
      );
    }

    const subscription = await stripe.subscriptions.retrieve(subscriptionId);

    if (subscription.status === 'incomplete' || subscription.status === 'incomplete_expired') {
      throw new Error('Assinatura ainda não foi concluída. Complete o cadastro do cartão.');
    }

    const userRes = await fetch(
      `${supabaseUrl}/rest/v1/users?stripe_customer_id=eq.${subscription.customer}&select=id`,
      {
        headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` },
      }
    );
    const users = await userRes.json();
    const dbUser = users?.[0];
    if (!dbUser) {
      throw new Error('Usuário não encontrado para o customer do Stripe');
    }

    const priceId = subscription.items?.data?.[0]?.price?.id || subscription.items?.data?.[0]?.plan?.id;
    const body = {
      user_id: dbUser.id,
      stripe_subscription_id: subscription.id,
      stripe_customer_id: subscription.customer,
      stripe_price_id: priceId || null,
      status: subscription.status,
      current_period_start: new Date(subscription.current_period_start * 1000).toISOString(),
      current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
    };

    const postResponse = await fetch(`${supabaseUrl}/rest/v1/subscriptions`, {
      method: 'POST',
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify(body),
    });

    if (!postResponse.ok) {
      const patchRes = await fetch(
        `${supabaseUrl}/rest/v1/subscriptions?stripe_subscription_id=eq.${subscriptionId}`,
        {
          method: 'PATCH',
          headers: {
            apikey: supabaseKey,
            Authorization: `Bearer ${supabaseKey}`,
            'Content-Type': 'application/json',
            Prefer: 'return=minimal',
          },
          body: JSON.stringify({
            status: subscription.status,
            current_period_start: new Date(subscription.current_period_start * 1000).toISOString(),
            current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
          }),
        }
      );
      if (!patchRes.ok) {
        const errText = await patchRes.text();
        throw new Error('Erro ao sincronizar subscription: ' + errText);
      }
    }

    return new Response(
      JSON.stringify({ success: true, status: subscription.status }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error) {
    console.error('Erro ao sincronizar subscription:', error);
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
