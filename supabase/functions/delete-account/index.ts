import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'npm:@supabase/supabase-js@2.94.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Token de autenticação ausente' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const token = authHeader.replace('Bearer ', '');
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') || '';
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';

    if (!supabaseUrl || !supabaseServiceKey) {
      return new Response(JSON.stringify({ error: 'Configuração do servidor incompleta' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Verifica o usuário autenticado
    const authClient = createClient(supabaseUrl, supabaseAnonKey);
    const { data: { user }, error: authError } = await authClient.auth.getUser(token);

    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Sessão inválida ou expirada' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const userId = user.id;

    // Cliente com service role para operações administrativas
    const adminClient = createClient(supabaseUrl, supabaseServiceKey);

    // Busca ID do perfil de trabalhador (se existir)
    const { data: workerProfile } = await adminClient
      .from('workerprofiles')
      .select('id')
      .eq('auth_id', userId)
      .maybeSingle();

    const workerProfileId = workerProfile?.id;

    // Ordem de exclusão para respeitar FKs
    // 1. worker_images (worker_id = auth user id)
    await adminClient.from('worker_images').delete().eq('worker_id', userId);

    // 2. reviews onde o usuário é o revisor
    await adminClient.from('reviews').delete().eq('reviewer_id', userId);

    // 3. reviews onde o usuário é o trabalhador avaliado
    if (workerProfileId) {
      await adminClient.from('reviews').delete().eq('worker_id', workerProfileId);
    }

    // 4. favorites onde o usuário é o cliente
    await adminClient.from('favorites').delete().eq('auth_id', userId);

    // 5. favorites onde o usuário é o trabalhador favoritado
    if (workerProfileId) {
      await adminClient.from('favorites').delete().eq('worker_id', workerProfileId);
    }

    // 6. reason_cancellation
    await adminClient.from('reason_cancellation').delete().eq('auth_id', userId);

    // 7. subscriptions
    await adminClient.from('subscriptions').delete().eq('user_id', userId);

    // 8. workerprofiles (após subscriptions)
    await adminClient.from('workerprofiles').delete().eq('auth_id', userId);

    // 9. users (tabela public)
    await adminClient.from('users').delete().eq('auth_id', userId);

    // 10. push_tokens
    await adminClient.from('push_tokens').delete().eq('user_id', userId);

    // 11. Excluir usuário do Auth (remove auth.users e auth.sessions)
    const { error: deleteAuthError } = await adminClient.auth.admin.deleteUser(userId);

    if (deleteAuthError) {
      console.error('Erro ao excluir usuário do Auth:', deleteAuthError);
      return new Response(JSON.stringify({ error: 'Falha ao excluir a conta. Tente novamente.' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(
      JSON.stringify({ success: true, message: 'Conta excluída com sucesso' }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('Erro ao excluir conta:', error);
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
