// Kids Yoga waiver for the public /kidsyoga/waiver page.
// Checks the answers, verifies a Cloudflare Turnstile token, then passes the
// signed waiver to a Google Form in the collab@ account. Nothing is stored in
// Supabase and nothing about the family is logged.
//
// The form's address is in app_settings (kids_yoga_waiver_form_url), which the
// public cannot read, so a bot cannot skip the Turnstile check by posting to
// the form directly. Do not write that address in this repo: it is public.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { chicagoDate, formBody, isFormUrl, validateWaiver } from "./validate.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, apikey, content-type, x-client-info, x-supabase-api-version",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return jsonResponse({}, 204);
  if (req.method !== "POST") return jsonResponse({ ok: false, reason: "method_not_allowed" }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const turnstileSecret = Deno.env.get("TURNSTILE_SECRET_KEY");
  if (!supabaseUrl || !serviceRoleKey || !turnstileSecret) {
    return jsonResponse({ ok: false, reason: "not_configured" }, 500);
  }

  let payload: Record<string, unknown>;
  try {
    payload = await req.json();
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) throw new Error();
  } catch {
    return jsonResponse({ ok: false, reason: "invalid_json" }, 400);
  }

  const checked = validateWaiver(payload);
  if (!checked.ok) return jsonResponse({ ok: false, reason: checked.reason }, 400);
  const v = checked.value;

  const verifyBody = new URLSearchParams({ secret: turnstileSecret, response: v.turnstileToken });
  const remoteIp = req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for");
  if (remoteIp) verifyBody.set("remoteip", remoteIp.split(",")[0].trim());

  let turnstileOk = false;
  try {
    const verifyResponse = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      { method: "POST", body: verifyBody, signal: AbortSignal.timeout(10000) },
    );
    turnstileOk = Boolean((await verifyResponse.json())?.success);
  } catch {
    turnstileOk = false;
  }
  if (!turnstileOk) return jsonResponse({ ok: false, reason: "captcha_failed" }, 403);

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: setting, error } = await supabase
    .from("app_settings")
    .select("value")
    .eq("key", "kids_yoga_waiver_form_url")
    .maybeSingle();
  if (error || !isFormUrl(setting?.value)) {
    console.error("kids-yoga-waiver: form address missing", error?.code || "");
    return jsonResponse({ ok: false, reason: "not_configured" }, 500);
  }

  // Google answers 200 when it saved the response and 4xx when it did not, so
  // a family only sees "signed" when there is a signed waiver on file.
  try {
    const saved = await fetch(setting.value, {
      method: "POST",
      body: formBody(v, chicagoDate(new Date())),
      signal: AbortSignal.timeout(15000),
    });
    await saved.body?.cancel();
    if (!saved.ok) {
      console.error("kids-yoga-waiver: Google Form answered", saved.status);
      return jsonResponse({ ok: false, reason: "not_saved" }, 502);
    }
  } catch {
    console.error("kids-yoga-waiver: Google Form did not answer");
    return jsonResponse({ ok: false, reason: "not_saved" }, 502);
  }

  return jsonResponse({ ok: true }, 200);
});

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(status === 204 ? null : JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
