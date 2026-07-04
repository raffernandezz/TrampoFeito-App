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
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    if (!serviceRoleKey) {
      return new Response(JSON.stringify({ ok: false, error: 'Configuração do servidor inválida' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      });
    }

    const authClient = createClient(supabaseUrl, supabaseAnonKey);
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await authClient.auth.getUser(token);

    if (authError || !user) {
      return new Response(JSON.stringify({ ok: false, error: 'Token inválido ou expirado' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 401,
      });
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    let body: { name?: string } = {};
    try {
      body = req.method === 'POST' && req.body ? await req.json() : {};
    } catch {
      // body opcional
    }
    const nameFromBody = (body?.name && String(body.name).trim() && !String(body.name).includes('undefined')) || undefined;

    const { data: existingByAuthId } = await adminClient
      .from('users')
      .select('id,name')
      .eq('auth_id', user.id)
      .maybeSingle();

    if (existingByAuthId) {
      const currentName = (existingByAuthId.name || '').trim();
      const badName = /^auth_[0-9a-f-]{36}$/i.test(currentName) || currentName === '';
      if (nameFromBody && badName) {
        await adminClient.from('users').update({ name: nameFromBody }).eq('auth_id', user.id);
      }
      return new Response(JSON.stringify({ ok: true, alreadyExists: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      });
    }

    const isPlaceholderEmail = (e: string) => !e || e.endsWith('@trampofeito.placeholder');
    const emailForName = !isPlaceholderEmail((user.email || '').trim()) ? (user.email || '').trim().split('@')[0] : undefined;
    const safeStr = (v: unknown) => (v != null && String(v).trim() && String(v) !== 'undefined' ? String(v).trim() : '');
    const fromMeta = [
      safeStr(user.user_metadata?.full_name),
      safeStr(user.user_metadata?.name),
      [safeStr(user.user_metadata?.given_name), safeStr(user.user_metadata?.family_name)].filter(Boolean).join(' '),
    ].find((s) => s.length > 0);
    const name = nameFromBody || fromMeta || nameFromEmail || 'Usuário';
    const rawEmail = (user.email || user.user_metadata?.email || '').trim().toLowerCase();
    const email = rawEmail || `auth_${user.id}@trampofeito.placeholder`;

    const { data: existingByEmail } = await adminClient
      .from('users')
      .select('id')
      .eq('email', email)
      .maybeSingle();

    if (existingByEmail) {
      const { error: updateError } = await adminClient
        .from('users')
        .update({ auth_id: user.id, name: name || undefined })
        .eq('id', existingByEmail.id);
      if (updateError) {
        console.error('ensure-user update error:', updateError);
        return new Response(JSON.stringify({ ok: false, error: updateError.message }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 500,
        });
      }
      return new Response(JSON.stringify({ ok: true, linked: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      });
    }

    const { error: insertError } = await adminClient.from('users').insert({
      auth_id: user.id,
      name,
      email,
      cpf: '',
      date_of_birth: null,
      cep: '',
      street: '',
      neighborhood: '',
      city: '',
      state: '',
    });

    if (insertError) {
      console.error('ensure-user insert error:', insertError);
      return new Response(JSON.stringify({ ok: false, error: insertError.message }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      });
    }

    return new Response(JSON.stringify({ ok: true, created: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (e) {
    console.error('ensure-user:', e);
    return new Response(JSON.stringify({ ok: false, error: String(e) }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});
