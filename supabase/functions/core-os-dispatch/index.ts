import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// core-os-dispatch: recebe eventos internos (via pg_net.http_post nos triggers)
// e encaminha pro Core OS (Banco Supremo) assinado com HMAC-SHA256.
// Contrato: POST https://core-stride-os.lovable.app/api/public/fitpro/event
// Headers: x-fitpro-signature (HMAC-SHA256 hex do body), x-fitpro-event-id, Content-Type: application/json

const CORE_OS_URL = "https://core-stride-os.lovable.app/api/public/fitpro/event";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  try {
    const { type, user_id, payload } = await req.json();

    if (!type || !user_id) {
      return new Response(JSON.stringify({ error: "type e user_id são obrigatórios" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const secret = Deno.env.get("FITPRO_WEBHOOK_SECRET");
    if (!secret) {
      console.error("FITPRO_WEBHOOK_SECRET não configurado nos Secrets");
      return new Response(JSON.stringify({ error: "webhook secret não configurado" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const eventId = crypto.randomUUID();
    const body = JSON.stringify({ type, user_id, payload: payload ?? {} });
    const signature = await hmacSha256Hex(secret, body);

    let responseStatus: number | null = null;
    let responseBody = "";

    try {
      const resp = await fetch(CORE_OS_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-fitpro-signature": signature,
          "x-fitpro-event-id": eventId,
        },
        body,
      });
      responseStatus = resp.status;
      responseBody = await resp.text();
    } catch (fetchErr) {
      console.error("Erro ao chamar Core OS:", fetchErr);
      responseBody = String(fetchErr);
    }

    // Log pra observabilidade (não bloqueia o retorno)
    await supabase.from("core_os_webhook_log").insert({
      event_type: type,
      event_id: eventId,
      user_id,
      payload: payload ?? {},
      response_status: responseStatus,
      response_body: responseBody?.slice(0, 2000),
    });

    return new Response(JSON.stringify({ ok: true, event_id: eventId, core_os_status: responseStatus }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("core-os-dispatch error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "erro desconhecido" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
