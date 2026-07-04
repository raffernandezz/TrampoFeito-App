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
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const { subscriptionId, userId } = await req.json();
    if (!subscriptionId) throw new Error('subscriptionId é obrigatório');
    if (!userId) throw new Error('userId é obrigatório');

    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    if (!stripeKey || stripeKey.length < 20) throw new Error('STRIPE_SECRET_KEY não configurada');

    const userRes = await fetch(
      `${supabaseUrl}/rest/v1/users?auth_id=eq.${userId}&select=id`,
      { headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` } }
    );
    const users = await userRes.json();
    const dbUser = users?.[0];
    if (!dbUser) throw new Error('Usuário não encontrado');

    let stripeSubId = subscriptionId;
    if (!subscriptionId.startsWith('sub_')) {
      const subRes = await fetch(
        `${supabaseUrl}/rest/v1/subscriptions?user_id=eq.${dbUser.id}&select=stripe_subscription_id`,
        { headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` } }
      );
      const subs = await subRes.json();
      const sub = subs?.find((s: any) => s.stripe_subscription_id?.startsWith('sub_'));
      if (!sub) throw new Error('Assinatura não encontrada');
      stripeSubId = sub.stripe_subscription_id;
    }

    const subscription = await stripe.subscriptions.retrieve(stripeSubId);
    if (subscription.cancel_at_period_end) {
      return new Response(JSON.stringify({ success: true, message: 'Cancelamento já agendado' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      });
    }

    await stripe.subscriptions.update(stripeSubId, { cancel_at_period_end: true });

    await fetch(
      `${supabaseUrl}/rest/v1/subscriptions?stripe_subscription_id=eq.${stripeSubId}`,
      {
        method: 'PATCH',
        headers: {
          apikey: supabaseKey,
          Authorization: `Bearer ${supabaseKey}`,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({
          cancel_at_period_end: true,
          updated_at: new Date().toISOString(),
        }),
      }
    );

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Cancelamento agendado para o final do período',
        cancel_at: subscription.current_period_end,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return new Response(JSON.stringify({ error: message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    });
  }
});
