import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

// The "Set my password" button in LSP Dashboard invite emails points here.
// Supabase's own login links expire after one hour (auth mailer_otp_exp), so
// the email carries a signed link that lasts 7 days instead, and this
// function makes a fresh Supabase link at the moment it is clicked.
//
//   valid link, no login yet  -> fresh one-time Supabase link -> reset-password page
//   person already signed in  -> dashboard sign-in page
//   expired or broken link    -> forgot-password page (enter email, new link)
//
// Deployed with verify_jwt = false: the HMAC signature is the auth. The token
// format is made by makeInviteLink() in marketing-users/index.ts.

Deno.serve(async (req: Request) => {
  const site = (Deno.env.get("SITE_URL") || "https://latinasweatproject.com").replace(/\/+$/, "");
  const forgot = `${site}/admin/marketing/forgot-password`;
  const login = `${site}/admin/marketing/login`;

  // Link scanners send HEAD requests; never make a login link for those.
  if (req.method !== "GET") {
    return new Response(null, { status: req.method === "HEAD" ? 200 : 405 });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const linkSecret = Deno.env.get("DASHBOARD_INVITE_LINK_SECRET");

  if (!supabaseUrl || !serviceRoleKey || !linkSecret) {
    return redirect(forgot);
  }

  const token = new URL(req.url).searchParams.get("t") || "";
  const userId = await verifyToken(token, linkSecret);

  if (!userId) {
    return redirect(forgot);
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data, error } = await admin.auth.admin.getUserById(userId);
  const user = data?.user;

  if (error || !user?.email) {
    return redirect(forgot);
  }

  // Already chose a password (stamped by a trigger on auth.users): send them
  // to sign in. Opening an invite link confirms the email even if they never
  // finished, so confirmed_at alone does not count.
  if (user.app_metadata?.password_set_at) {
    return redirect(login);
  }

  const redirectTo = `${site}/admin/marketing/reset-password`;
  let link = "";

  for (const type of ["invite", "recovery"] as const) {
    const { data: linkData, error: linkError } = await admin.auth.admin.generateLink({
      type,
      email: user.email,
      options: { redirectTo },
    });

    if (!linkError && linkData?.properties?.action_link) {
      link = linkData.properties.action_link;
      break;
    }

    console.error(`generateLink ${type} failed`, linkError?.message);
  }

  return redirect(link || forgot);
});

function redirect(location: string): Response {
  return new Response(null, {
    status: 302,
    headers: { location, "cache-control": "no-store", "referrer-policy": "no-referrer" },
  });
}

async function verifyToken(token: string, secret: string): Promise<string> {
  const [payload, sig] = token.split(".");

  if (!payload || !sig) return "";

  try {
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"],
    );
    const ok = await crypto.subtle.verify(
      "HMAC",
      key,
      fromB64url(sig),
      new TextEncoder().encode(payload),
    );

    if (!ok) return "";

    const body = JSON.parse(new TextDecoder().decode(fromB64url(payload)));

    if (typeof body.u !== "string" || typeof body.e !== "number") return "";
    if (body.e < Math.floor(Date.now() / 1000)) return "";

    return body.u;
  } catch {
    return "";
  }
}

function fromB64url(value: string): Uint8Array<ArrayBuffer> {
  const b64 = value.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((value.length + 3) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
