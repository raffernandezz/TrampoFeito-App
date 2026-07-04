
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface GoogleTokenInfo {
  email?: string;
  email_verified?: string;
  name?: string;
  picture?: string;
  sub?: string;
  error?: string;
  error_description?: string;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Método não permitido' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 405,
    });
  }

  try {
    let body: { id_token?: string } = {};
    try {
      body = await req.json();
    } catch {
      return new Response(JSON.stringify({ error: 'Body JSON inválido' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      });
    }

    const idToken = (body?.id_token ?? '').trim();
    if (!idToken) {
      return new Response(JSON.stringify({ error: 'id_token é obrigatório' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      });
    }

    const tokenRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`
    );
    const tokenInfo = (await tokenRes.json()) as GoogleTokenInfo;

    if (tokenInfo.error || !tokenInfo.email) {
      const msg = tokenInfo.error_description || tokenInfo.error || 'Token Google inválido';
      return new Response(JSON.stringify({ error: msg }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 401,
      });
    }

    const email = tokenInfo.email.trim().toLowerCase();
    const name =
      (tokenInfo.name && tokenInfo.name.trim() && !tokenInfo.name.includes('undefined')
        ? tokenInfo.name.trim()
        : null) || email.split('@')[0] || 'Usuário';

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    if (!serviceRoleKey || !supabaseUrl) {
      return new Response(JSON.stringify({ error: 'Configuração do servidor inválida' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      });
    }

    const admin = createClient(supabaseUrl, serviceRoleKey);

    const { data: createdUser, error: createError } = await admin.auth.admin.createUser({
      email,
      password: crypto.randomUUID(),
      email_confirm: true,
      user_metadata: {
        full_name: name,
        name,
        picture: tokenInfo.picture || undefined,
        avatar_url: tokenInfo.picture || undefined,
        provider: 'google',
        sub: tokenInfo.sub,
      },
    });

    if (createdUser?.user) {
      const { error: insertError } = await admin.from('users').insert({
        auth_id: createdUser.user.id,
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
        console.warn('auth-google: insert users após createUser:', insertError.message);
      }
    }

    const { data: linkData, error: linkError } = await admin.auth.admin.generateLink({
      type: 'magiclink',
      email,
    });

    if (linkError) {
      console.error('auth-google: generateLink error:', linkError);
      return new Response(JSON.stringify({ error: linkError.message }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      });
    }

    const hashedToken = linkData?.properties?.hashed_token;
    if (!hashedToken) {
      return new Response(JSON.stringify({ error: 'Não foi possível gerar o link de sessão' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      });
    }

    return new Response(
      JSON.stringify({
        ok: true,
        hashed_token: hashedToken,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (e) {
    console.error('auth-google:', e);
    return new Response(JSON.stringify({ error: String(e) }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});
