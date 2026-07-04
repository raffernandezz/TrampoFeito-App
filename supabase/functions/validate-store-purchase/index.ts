import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ ok: false, error: 'Não autorizado' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 401,
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    const authClient = createClient(supabaseUrl, supabaseAnonKey);
    const token = authHeader.replace('Bearer ', '');

    const { data: { user }, error: authError } = await authClient.auth.getUser(token);

    if (authError || !user) {
      return new Response(JSON.stringify({ ok: false, error: 'Token inválido ou expirado' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 401,
      });
    }

    const body = await req.json();
    let { platform, productId, purchaseToken, transactionId, receipt, planType: planTypeFromBody } = body;
    // Garantir string para inferência de planType
    const productIdStr = productId != null ? String(productId).trim() : '';
    if (platform !== 'ios' && platform !== 'android') {
      return new Response(JSON.stringify({ ok: false, error: 'platform deve ser "ios" ou "android"' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      });
    }
    // iOS StoreKit 2 pode enviar JWS em purchaseToken; aceitar como receipt se receipt vier vazio
    if (platform === 'ios' && !receipt && purchaseToken) {
      receipt = purchaseToken;
    }

    if (!productIdStr) {
      return new Response(JSON.stringify({ ok: false, error: 'productId é obrigatório' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      })
    }
    if (platform === 'android' && !purchaseToken) {
      return new Response(JSON.stringify({ ok: false, error: 'purchaseToken é obrigatório no Android' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      });
    }
    if (platform === 'ios' && !receipt && !transactionId) {
      return new Response(JSON.stringify({ ok: false, error: 'receipt ou transactionId é obrigatório no iOS' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      });
    }

    const planType =
      planTypeFromBody === 'yearly' || planTypeFromBody === 'lifetime' || planTypeFromBody === 'monthly'
        ? planTypeFromBody
        : productIdStr.includes('yearly') || productIdStr.includes('anual')
          ? 'yearly'
          : (productIdStr.includes('lifetime') || productIdStr.includes('vitalicio'))
            ? 'lifetime'
            : productIdStr.includes('monthly') || productIdStr.includes('mensal')
              ? 'monthly'
              : 'monthly';
    const now = new Date();
    let periodEnd: Date;
    if (planType === 'lifetime') {
      periodEnd = new Date('2099-12-31');
    } else if (planType === 'yearly') {
      periodEnd = new Date(now);
      periodEnd.setFullYear(periodEnd.getFullYear() + 1);
    } else {
      periodEnd = new Date(now);
      periodEnd.setMonth(periodEnd.getMonth() + 1);
    }

    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const adminClient = createClient(supabaseUrl, supabaseKey);

    const usersRes = await adminClient.from('users').select('id').eq('auth_id', user.id).single();
    if (usersRes.error || !usersRes.data) {
      return new Response(JSON.stringify({ ok: false, error: 'Usuário não encontrado' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 404,
      });
    }
    const userId = usersRes.data.id;

    const iosId =
      transactionId ||
      (typeof receipt === 'string' ? receipt.slice(0, 32) : receipt ? JSON.stringify(receipt).slice(0, 32) : '') ||
      'unknown';
    const storeSubId =
      platform === 'ios'
        ? `store_apple_${String(iosId).replace(/[^a-zA-Z0-9_-]/g, '_')}`
        : `store_google_${String(purchaseToken).slice(0, 80).replace(/[^a-zA-Z0-9_.-]/g, '_')}`;

    const subBody = {
      user_id: userId,
      stripe_subscription_id: storeSubId,
      stripe_customer_id: null,
      stripe_price_id: productIdStr.slice(0, 256),
      plan_type: planType,
      status: 'active',
      current_period_start: now.toISOString(),
      current_period_end: periodEnd.toISOString(),
      updated_at: now.toISOString(),
    };

    const existing = await adminClient
      .from('subscriptions')
      .select('id')
      .eq('stripe_subscription_id', storeSubId)
      .maybeSingle();

    if (existing.data) {
      const { error: updateErr } = await adminClient
        .from('subscriptions')
        .update({
          status: 'active',
          current_period_start: now.toISOString(),
          current_period_end: periodEnd.toISOString(),
          updated_at: now.toISOString(),
          plan_type: planType,
        })
        .eq('stripe_subscription_id', storeSubId);
      if (updateErr) {
        console.error('Erro ao atualizar subscription:', updateErr);
        return new Response(JSON.stringify({ ok: false, error: 'Erro ao atualizar assinatura' }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 500,
        });
      }
    } else {
      const { error: insertErr } = await adminClient.from('subscriptions').insert(subBody);
      if (insertErr) {
        console.error('Erro ao inserir subscription:', insertErr);
        return new Response(JSON.stringify({ ok: false, error: 'Erro ao criar assinatura' }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 500,
        });
      }
    }

    return new Response(JSON.stringify({ ok: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (e) {
    console.error('validate-store-purchase error:', e);
    return new Response(JSON.stringify({ ok: false, error: e?.message ?? 'Erro interno' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});
