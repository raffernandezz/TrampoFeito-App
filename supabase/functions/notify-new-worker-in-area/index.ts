import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'npm:@supabase/supabase-js@2.94.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Não autorizado' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const token = authHeader.replace('Bearer ', '');
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') || '';
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';

    if (!supabaseUrl || !serviceKey) {
      return new Response(JSON.stringify({ error: 'Configuração incompleta' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const authClient = createClient(supabaseUrl, supabaseAnonKey);
    const { data: { user }, error: authError } = await authClient.auth.getUser(token);
    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Sessão inválida' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const workerAuthId = user.id;
    const adminClient = createClient(supabaseUrl, serviceKey);

    const { data: workerProfile, error: profileError } = await adminClient
      .from('workerprofiles')
      .select('worker_user, users(name, city)')
      .eq('auth_id', workerAuthId)
      .single();

    if (profileError || !workerProfile) {
      return new Response(JSON.stringify({ error: 'Perfil de trabalhador não encontrado' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const workerUser = workerProfile as any;
    const usersRel = workerUser?.users;
    const city = (Array.isArray(usersRel) ? usersRel[0]?.city : usersRel?.city)?.trim();
    const workerName = Array.isArray(usersRel) ? usersRel[0]?.name : usersRel?.name;
    const displayName = workerName || 'Um novo profissional';

    if (!city) {
      return new Response(JSON.stringify({ ok: true, skipped: 'no_city' }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: usersInCity, error: usersError } = await adminClient
      .from('users')
      .select('auth_id')
      .eq('city', city)
      .neq('auth_id', workerAuthId);

    if (usersError || !usersInCity?.length) {
      return new Response(JSON.stringify({ ok: true, sent: 0 }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const userIds = usersInCity.map((u: { auth_id: string }) => u.auth_id);

    const pushRes = await fetch(`${supabaseUrl}/functions/v1/send-push-notification`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        user_ids: userIds,
        title: 'Novo profissional na sua região',
        body: `${displayName} acabou de se cadastrar no TrampoFeito. Confira o perfil!`,
        data: { type: 'new_worker_in_area' },
      }),
    });

    const pushData = await pushRes.json();
    return new Response(JSON.stringify({ ok: true, push: pushData }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('notify-new-worker-in-area error:', error);
    return new Response(JSON.stringify({ error: 'Erro interno' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
