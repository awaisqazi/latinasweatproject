// Emails one instructor about one private event (Studio Spaces > Private
// Events). The decisions are in handler.ts, the email in email.ts, and what
// may be sent in 20261230120000_private_events.sql.
//
// Secrets: PRIVATE_EVENT_MAILER_URL     the Apps Script web app
//          PRIVATE_EVENT_MAILER_SECRET  same value as its script property
// Without both, it still previews, says the sender is not set up, and sends
// nothing.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { type Deps, handle, readMailer } from "./handler.ts";

const MAILER_TIMEOUT_MS = 40_000;
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return json({ ok: false, code: "failed", message: "Method not allowed" }, 405);

  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anonKey || !serviceKey) {
    return json({ ok: false, code: "not_set_up", message: "The email sender is not set up yet. Nothing was sent." });
  }
  const auth = { autoRefreshToken: false, persistSession: false };
  const admin = createClient(url, serviceKey, { auth });
  const mailerUrl = Deno.env.get("PRIVATE_EVENT_MAILER_URL");
  const secret = Deno.env.get("PRIVATE_EVENT_MAILER_SECRET");

  const deps: Deps = {
    userId: async (token) => (await admin.auth.getUser(token)).data.user?.id ?? null,
    prepare: async (token, eventId, instructorId) =>
      await createClient(url, anonKey, { auth, global: { headers: { Authorization: `Bearer ${token}` } } })
        .rpc("private_event_notice_prepare", { p_event_id: eventId, p_instructor_id: instructorId }),
    claim: async ({ eventId, instructorId, userId, seen }) =>
      await admin.rpc("private_event_notice_claim", { p_event_id: eventId, p_instructor_id: instructorId, p_user: userId, p_seen: seen }),
    finish: async (noticeId, status, error) =>
      await admin.rpc("private_event_notice_finish", { p_notice_id: noticeId, p_status: status, p_error: error ?? null }),
    mailer: mailerUrl && secret
      ? async (mail) => {
        const res = await fetch(mailerUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: "private_event", secret, ...mail }),
          redirect: "follow",
          signal: AbortSignal.timeout(MAILER_TIMEOUT_MS),
        });
        return readMailer(res.status, await res.text());
      }
      : null,
  };

  try {
    const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
    const body = await req.json().catch(() => ({}));
    const reply = await handle(token, body && typeof body === "object" ? body : {}, deps);
    return json(reply.body, reply.status);
  } catch (error) {
    // Never echo details: they can hold an address or the mailer's URL.
    console.error("private-event-notify", error instanceof Error ? error.name : "error");
    return json({ ok: false, code: "unclear", message: "Something went wrong, so we cannot tell if this went out. Load the latest version before you try again." });
  }
});
