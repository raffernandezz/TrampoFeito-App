import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "npm:@supabase/supabase-js@2.94.0"

const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send"

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders })
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    )

    const { user_ids, user_id, title, body, data, send_to_all } = await req.json()

    if (!title || !body) {
      return new Response(
        JSON.stringify({ error: "title e body são obrigatórios" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      )
    }

    let query = supabase
      .from("push_tokens")
      .select("token, user_id")
      .eq("active", true)

    if (send_to_all) {
      // busca todos
    } else if (user_ids?.length) {
      query = query.in("user_id", user_ids)
    } else if (user_id) {
      query = query.eq("user_id", user_id)
    } else {
      return new Response(
        JSON.stringify({ error: "Especifique user_id, user_ids ou send_to_all" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      )
    }

    const { data: tokens, error: tokensError } = await query

    if (tokensError) {
      return new Response(
        JSON.stringify({ error: "Erro ao buscar tokens" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      )
    }

    if (!tokens?.length) {
      return new Response(
        JSON.stringify({ message: "Nenhum token encontrado", sent: 0 }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      )
    }

    const messages = tokens.map((t: any) => ({
      to: t.token,
      title,
      body,
      data: data || {},
      sound: "default",
      channelId: "default",
    }))

    let totalSent = 0
    const errors: any[] = []

    for (let i = 0; i < messages.length; i += 100) {
      const chunk = messages.slice(i, i + 100)
      
      const response = await fetch(EXPO_PUSH_URL, {
        method: "POST",
        headers: {
          "Accept": "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(chunk),
      })

      const result = await response.json()

      if (result.data) {
        result.data.forEach((item: any, idx: number) => {
          if (item.status === "ok") {
            totalSent++
          } else {
            errors.push({ token: chunk[idx].to, error: item.message })
            
            if (item.details?.error === "DeviceNotRegistered") {
              supabase
                .from("push_tokens")
                .update({ active: false })
                .eq("token", chunk[idx].to)
            }
          }
        })
      }
    }

    return new Response(
      JSON.stringify({ sent: totalSent, total: messages.length, errors: errors.length ? errors : undefined }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    )

  } catch (error) {
    return new Response(
      JSON.stringify({ error: "Erro interno" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    )
  }
})
