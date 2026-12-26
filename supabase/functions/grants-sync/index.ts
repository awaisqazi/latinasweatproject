// Work queue for the grant folders script. Deployed with JWT verification OFF:
// the caller proves itself with an identity token signed by Google.
//
//   POST { action: "feed" }                       grants that need or have a
//                                                 folder, and the calendar
//   POST { action: "folder", prospect_id, ... }   a folder is ready, or failed
//   POST { action: "tick", prospect_id, step, done }
//   POST { action: "links", calendar_id, folder_url }
//
// Authorization: Bearer <Google identity token>. It must be for the account in
// app_private.settings 'grants_sync_email' and issued to the script in
// 'grants_sync_audience'. No shared secret exists, so none can leak.
// Caller: scripts/google/grant-folders/Code.gs. Rules: logic.ts.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { createRemoteJWKSet, jwtVerify } from "npm:jose@5";
import { buildFeed, checkIdentity, parseWrite } from "./logic.ts";

const GOOGLE_KEYS = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ ok: false, reason: "method" }, 405);
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) return json({ ok: false, reason: "not_configured" }, 500);

  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
  if (!token) return json({ ok: false, reason: "no_token" }, 401);
  let claims: Record<string, unknown>;
  try {
    claims = (await jwtVerify(token, GOOGLE_KEYS)).payload;
  } catch {
    return json({ ok: false, reason: "bad_token" }, 401);
  }

  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const config = await db.rpc("grant_sync_config");
  if (config.error) return json({ ok: false, reason: "database" }, 500);
  const who = checkIdentity(claims, config.data ?? {});
  if (who.ok === false) return json({ ok: false, reason: who.reason }, who.status);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ ok: false, reason: "bad_json" }, 400);
  }

  if (body.action === "feed") {
    const { data, error } = await db.rpc("grant_sync_feed");
    return error ? json({ ok: false, reason: "database" }, 500) : json(buildFeed(data ?? {}));
  }

  const write = parseWrite(body);
  if (!write) return json({ ok: false, reason: "bad_request" }, 400);
  const result = write.action === "folder"
    ? await db.rpc("grant_sync_folder_result", {
      p_prospect: write.id, p_ok: write.ok, p_folder_url: write.url, p_files: write.files, p_error: write.error,
    })
    : write.action === "tick"
    ? await db.rpc("grant_sync_tick", { p_prospect: write.id, p_step: write.step, p_done: write.done })
    : await db.rpc("grant_sync_save_links", { p_calendar_id: write.calendar, p_folder_url: write.folder });
  if (result.error) return json({ ok: false, reason: "database" }, 500);
  return json({ ok: true, changed: result.data ?? true });
});
