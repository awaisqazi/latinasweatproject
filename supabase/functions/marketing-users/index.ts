import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, PATCH, OPTIONS",
};

type UserRole = "superuser" | "admin" | "member";

const MODULE_KEYS = [
  "marketing",
  "board_projects",
  "volunteers",
  "subs",
  "events",
  "elections",
  "gala",
  "spaces",
  "fundraising",
  "inventory",
  "time_clock",
  "instructor_portal",
  "studio_ops",
] as const;

// Labels and one-line descriptions for the invite email. Keep in step with
// src/lib/dashboard/modules.js.
const MODULE_INFO: Record<string, { label: string; description: string }> = {
  marketing: { label: "Marketing", description: "Marketing projects, kanban, and publishing calendar." },
  board_projects: { label: "Board Projects", description: "Administrative project tracker with tasks and due dates." },
  volunteers: { label: "Volunteers", description: "Shift schedule, check-ins, and volunteer opportunities." },
  subs: { label: "Sub Requests", description: "Class substitute requests and approvals." },
  events: { label: "Events", description: "Public event listings on latinasweatproject.com." },
  elections: { label: "Elections", description: "Board election tallies and voting controls." },
  gala: { label: "Gala", description: "Gala guests, paddles, and donation tracking." },
  spaces: { label: "Studio Spaces", description: "Class schedule planning, space bookings, and utilization insights." },
  fundraising: { label: "Fundraising", description: "Donation history, donor relationships, and the grant/major-donor pipeline." },
  inventory: { label: "Inventory", description: "Studio supply levels, end-of-shift logs, and consumption trends." },
  time_clock: { label: "Time Clock", description: "Studio check-ins, timesheets, and kiosk messages." },
  instructor_portal: { label: "Instructor Portal", description: "Edit the weekly note, dates, and FAQ answers on the instructor portal." },
  studio_ops: { label: "Shift Checklists", description: "Assign shift tasks to coordinators, and read their checklists and notes." },
};

type Profile = {
  id: string;
  full_name: string | null;
  email: string;
  role: UserRole;
  created_at?: string;
  updated_at?: string;
};

type AuthUser = {
  id: string;
  email?: string;
  created_at?: string;
  invited_at?: string;
  last_sign_in_at?: string;
  confirmed_at?: string;
  email_confirmed_at?: string;
  user_metadata?: Record<string, unknown>;
  app_metadata?: Record<string, unknown>;
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return jsonResponse({}, 204);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ error: "Supabase function environment is not configured" }, 500);
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  const authContext = await getSuperuserContext(req, adminClient);

  if ("error" in authContext) {
    return jsonResponse({ error: authContext.error }, authContext.status);
  }

  try {
    if (req.method === "GET") {
      return jsonResponse({ users: await listMarketingUsers(adminClient) });
    }

    if (req.method === "POST") {
      const payload = await readJson(req);

      if (payload.action === "invite") {
        return await inviteUser(adminClient, payload, authContext.userId);
      }

      if (payload.action === "resendInvite") {
        return await resendInvite(adminClient, payload, authContext.userId);
      }

      return jsonResponse({ error: "Unsupported action" }, 400);
    }

    if (req.method === "PATCH") {
      const payload = await readJson(req);

      if (payload.action === "updateProfile") {
        return await updateUserProfile(adminClient, payload, authContext.userId);
      }

      return jsonResponse({ error: "Unsupported action" }, 400);
    }

    return jsonResponse({ error: "Method not allowed" }, 405);
  } catch (error) {
    return jsonResponse(
      { error: error instanceof Error ? error.message : "User management failed" },
      500,
    );
  }
});

async function getSuperuserContext(
  req: Request,
  adminClient: ReturnType<typeof createClient>,
): Promise<{ userId: string } | { error: string; status: number }> {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");

  if (!token) {
    return { error: "Missing authorization token", status: 401 };
  }

  const { data: authData, error: authError } = await adminClient.auth.getUser(token);

  if (authError || !authData.user) {
    return { error: "Unauthorized", status: 401 };
  }

  const { data: profile, error: profileError } = await adminClient
    .from("profiles")
    .select("id, role")
    .eq("id", authData.user.id)
    .maybeSingle();

  if (profileError) {
    return { error: profileError.message, status: 500 };
  }

  if (profile?.role !== "superuser") {
    return { error: "Forbidden", status: 403 };
  }

  return { userId: authData.user.id };
}

async function listMarketingUsers(adminClient: ReturnType<typeof createClient>) {
  const [
    { data: profilesData, error: profilesError },
    { data: grantsData, error: grantsError },
    authResult,
  ] = await Promise.all([
    adminClient
      .from("profiles")
      .select("id, full_name, email, role, created_at, updated_at")
      .order("full_name", { ascending: true, nullsFirst: false }),
    adminClient.from("profile_modules").select("profile_id, module"),
    adminClient.auth.admin.listUsers({ page: 1, perPage: 1000 }),
  ]);

  if (profilesError) {
    throw new Error(profilesError.message);
  }

  if (grantsError) {
    throw new Error(grantsError.message);
  }

  if (authResult.error) {
    throw new Error(authResult.error.message);
  }

  const profiles = (profilesData || []) as Profile[];
  const profilesById = new Map(profiles.map((profile) => [profile.id, profile]));
  const modulesByProfileId = getModulesByProfileId(grantsData || []);
  const authUsers = (authResult.data.users || []) as AuthUser[];

  const users = authUsers
    .map((user) =>
      mergeAuthUserWithProfile(
        user,
        profilesById.get(user.id),
        modulesByProfileId.get(user.id) || [],
      ),
    )
    .sort((a, b) =>
      String(a.full_name || a.email).localeCompare(String(b.full_name || b.email)),
    );

  const authUserIds = new Set(authUsers.map((user) => user.id));
  const profileOnlyUsers = profiles
    .filter((profile) => !authUserIds.has(profile.id))
    .map((profile) => ({
      id: profile.id,
      email: profile.email,
      full_name: profile.full_name,
      role: profile.role,
      created_at: profile.created_at || null,
      updated_at: profile.updated_at || null,
      invited_at: null,
      last_sign_in_at: null,
      confirmed_at: null,
      email_confirmed_at: null,
      account_status: "profile_only",
      modules: modulesByProfileId.get(profile.id) || [],
    }));

  return [...users, ...profileOnlyUsers];
}

function getModulesByProfileId(rows: Array<{ profile_id: string; module: string }>) {
  const modulesByProfileId = new Map<string, string[]>();

  for (const row of rows) {
    if (!MODULE_KEYS.includes(row.module as (typeof MODULE_KEYS)[number])) continue;

    modulesByProfileId.set(row.profile_id, [
      ...(modulesByProfileId.get(row.profile_id) || []),
      row.module,
    ]);
  }

  return modulesByProfileId;
}

function mergeAuthUserWithProfile(
  user: AuthUser,
  profile?: Profile,
  modules: string[] = [],
) {
  const fullNameFromMetadata =
    typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : typeof user.user_metadata?.name === "string"
        ? user.user_metadata.name
        : null;

  return {
    id: user.id,
    email: profile?.email || user.email || "",
    full_name: profile?.full_name || fullNameFromMetadata,
    role: profile?.role || metadataRole(user.app_metadata?.role),
    created_at: profile?.created_at || user.created_at || null,
    updated_at: profile?.updated_at || null,
    invited_at: user.invited_at || null,
    last_sign_in_at: user.last_sign_in_at || null,
    confirmed_at: user.confirmed_at || null,
    email_confirmed_at: user.email_confirmed_at || null,
    account_status: getAccountStatus(user),
    modules,
  };
}

function metadataRole(value: unknown): UserRole {
  if (value === "superuser") return "superuser";
  if (value === "admin") return "admin";
  return "member";
}

function getAccountStatus(user: AuthUser): "active" | "invited" | "pending" {
  // An invited person counts as active only once they have chosen a password
  // (app_metadata.password_set_at, stamped by a trigger on auth.users).
  // Opening the invite link alone confirms the email, so confirmed_at is not
  // enough.
  if (user.invited_at) {
    return hasChosenPassword(user) ? "active" : "invited";
  }

  if (user.email_confirmed_at || user.confirmed_at || user.last_sign_in_at) {
    return "active";
  }

  if (user.invited_at) {
    return "invited";
  }

  return "pending";
}

async function inviteUser(
  adminClient: ReturnType<typeof createClient>,
  payload: Record<string, unknown>,
  currentUserId: string,
) {
  const email = normalizeEmail(payload.email);
  const fullName = normalizeString(payload.full_name);
  const role = normalizeRole(payload.role);
  const modules = normalizeModules(payload.modules);

  if (!email) {
    return jsonResponse({ error: "Email is required" }, 400);
  }

  const redirectTo = getInviteRedirect();
  const mailer = getInviteMailer();
  const userData = { full_name: fullName || email.split("@")[0] };
  let user;

  if (mailer) {
    // Themed path: generateLink creates the account WITHOUT Supabase sending
    // its own email. Its one-hour link is not used: the email carries a
    // signed 7-day link to the dashboard-invite function, which makes a
    // fresh Supabase link at the moment it is clicked.
    const { data: linkData, error: linkError } = await adminClient.auth.admin.generateLink({
      type: "invite",
      email,
      options: { data: userData, redirectTo },
    });

    if (linkError) {
      return jsonResponse({ error: linkError.message }, 400);
    }

    user = linkData.user;
  } else {
    const { data: inviteData, error: inviteError } =
      await adminClient.auth.admin.inviteUserByEmail(email, { data: userData, redirectTo });

    if (inviteError) {
      return jsonResponse({ error: inviteError.message }, 400);
    }

    user = inviteData.user;
  }

  if (!user) {
    return jsonResponse({ error: "Invite did not return a user" }, 500);
  }

  const profile = await upsertProfile(adminClient, {
    id: user.id,
    email,
    full_name: fullName || user.user_metadata?.full_name || email.split("@")[0],
    role,
  });

  await updateAuthRole(adminClient, user.id, role, user.app_metadata);

  const grantsResult = await replaceModuleGrants(
    adminClient,
    user.id,
    role === "superuser" ? [] : modules,
    currentUserId,
  );

  if ("error" in grantsResult) {
    return jsonResponse(
      { error: `Invite sent, but module access could not be saved: ${grantsResult.error}` },
      500,
    );
  }

  let emailError = "";

  if (mailer) {
    emailError = await sendThemedInvite(adminClient, mailer, {
      kind: "invite",
      email,
      fullName: profile.full_name || fullName,
      role,
      modules: role === "superuser" ? [] : modules,
      userId: user.id,
      inviterId: currentUserId,
    });
  }

  return jsonResponse({
    ok: true,
    emailSent: !emailError,
    emailError: emailError || undefined,
    user: mergeAuthUserWithProfile(
      {
        id: user.id,
        email: user.email,
        created_at: user.created_at,
        invited_at: user.invited_at,
        last_sign_in_at: user.last_sign_in_at,
        confirmed_at: user.confirmed_at,
        email_confirmed_at: user.email_confirmed_at,
        user_metadata: user.user_metadata,
        app_metadata: { ...(user.app_metadata || {}), role },
      },
      profile,
      role === "superuser" ? [] : modules,
    ),
  });
}

async function resendInvite(
  adminClient: ReturnType<typeof createClient>,
  payload: Record<string, unknown>,
  currentUserId: string,
) {
  const userId = normalizeString(payload.user_id);

  if (!userId) {
    return jsonResponse({ error: "user_id is required" }, 400);
  }

  const mailer = getInviteMailer();

  if (!mailer) {
    return jsonResponse({ error: "The invite mailer is not configured" }, 500);
  }

  const { data: userData, error: userError } = await adminClient.auth.admin.getUserById(userId);

  if (userError || !userData.user) {
    return jsonResponse({ error: userError?.message || "User not found" }, 404);
  }

  const authUser = userData.user as AuthUser;

  if (hasChosenPassword(authUser) || !authUser.email) {
    return jsonResponse(
      { error: "This person has already set up their login. They can use Forgot password on the sign-in page." },
      400,
    );
  }

  const email = authUser.email.toLowerCase();

  const [{ data: profile }, { data: grants }] = await Promise.all([
    adminClient.from("profiles").select("full_name, role").eq("id", userId).maybeSingle(),
    adminClient.from("profile_modules").select("module").eq("profile_id", userId),
  ]);

  const role = normalizeRole(profile?.role);
  const emailError = await sendThemedInvite(adminClient, mailer, {
    kind: "reinvite",
    email,
    fullName:
      profile?.full_name ||
      (typeof authUser.user_metadata?.full_name === "string" ? authUser.user_metadata.full_name : ""),
    role,
    modules: role === "superuser" ? [] : normalizeModules((grants || []).map((row) => row.module)),
    userId,
    inviterId: currentUserId,
  });

  if (emailError) {
    return jsonResponse({ error: `The invite email did not send: ${emailError}` }, 502);
  }

  return jsonResponse({ ok: true, emailSent: true });
}

function hasChosenPassword(user: AuthUser) {
  return Boolean(user.app_metadata?.password_set_at);
}

function getInviteRedirect() {
  const siteUrl = (Deno.env.get("SITE_URL") || "https://latinasweatproject.com").replace(/\/+$/, "");
  return `${siteUrl}/admin/marketing/reset-password`;
}

type InviteMailer = { url: string; secret: string; linkSecret: string; functionsUrl: string };

const INVITE_LINK_DAYS = 7;

function getInviteMailer(): InviteMailer | null {
  const url = Deno.env.get("DASHBOARD_INVITE_WEBAPP_URL");
  const secret = Deno.env.get("DASHBOARD_INVITE_SECRET");
  const linkSecret = Deno.env.get("DASHBOARD_INVITE_LINK_SECRET");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");

  if (!url || !secret || !linkSecret || !supabaseUrl) return null;

  return { url, secret, linkSecret, functionsUrl: `${supabaseUrl.replace(/\/+$/, "")}/functions/v1` };
}

// Signed link to the dashboard-invite function: base64url(JSON {u, e}) + "." +
// base64url(HMAC-SHA256). Same format is verified in dashboard-invite/index.ts.
async function makeInviteLink(mailer: InviteMailer, userId: string): Promise<string> {
  const payload = b64url(
    new TextEncoder().encode(
      JSON.stringify({ u: userId, e: Math.floor(Date.now() / 1000) + INVITE_LINK_DAYS * 86400 }),
    ),
  );
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(mailer.linkSecret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload)));
  return `${mailer.functionsUrl}/dashboard-invite?t=${payload}.${b64url(sig)}`;
}

function b64url(bytes: Uint8Array): string {
  let bin = "";
  for (const byte of bytes) bin += String.fromCharCode(byte);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// Returns "" on success, or the reason the email did not go out.
async function sendThemedInvite(
  adminClient: ReturnType<typeof createClient>,
  mailer: InviteMailer,
  invite: {
    kind: "invite" | "reinvite";
    email: string;
    fullName: string;
    role: UserRole;
    modules: string[];
    userId: string;
    inviterId: string;
  },
): Promise<string> {
  const { data: inviter } = await adminClient
    .from("profiles")
    .select("full_name")
    .eq("id", invite.inviterId)
    .maybeSingle();

  try {
    const response = await fetch(mailer.url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        secret: mailer.secret,
        kind: invite.kind,
        email: invite.email,
        fullName: invite.fullName,
        inviterName: inviter?.full_name || "",
        role: invite.role,
        modules: invite.modules.map((key) => MODULE_INFO[key] || { label: key, description: "" }),
        actionLink: await makeInviteLink(mailer, invite.userId),
        linkDays: INVITE_LINK_DAYS,
      }),
      redirect: "follow",
    });

    const text = await response.text();
    let result: { ok?: boolean; error?: string } = {};

    try {
      result = JSON.parse(text);
    } catch {
      return `The mailer answered with HTTP ${response.status}`;
    }

    return result.ok ? "" : result.error || "The mailer did not confirm the send";
  } catch (error) {
    return error instanceof Error ? error.message : "The mailer could not be reached";
  }
}

async function updateUserProfile(
  adminClient: ReturnType<typeof createClient>,
  payload: Record<string, unknown>,
  currentUserId: string,
) {
  const userId = normalizeString(payload.userId);
  const role = normalizeRole(payload.role);
  const fullName = normalizeString(payload.full_name);

  if (!userId) {
    return jsonResponse({ error: "User ID is required" }, 400);
  }

  if (currentUserId === userId && role !== "superuser") {
    return jsonResponse({ error: "You cannot remove your own superuser access." }, 400);
  }

  if (role !== "superuser" && (await isLastSuperuser(adminClient, userId))) {
    return jsonResponse({ error: "At least one superuser account is required." }, 400);
  }

  const { data: existingProfile, error: profileError } = await adminClient
    .from("profiles")
    .select("id, full_name, email, role")
    .eq("id", userId)
    .maybeSingle();

  if (profileError) {
    return jsonResponse({ error: profileError.message }, 500);
  }

  if (!existingProfile) {
    return jsonResponse({ error: "Profile not found" }, 404);
  }

  const { data: updatedProfile, error: updateError } = await adminClient
    .from("profiles")
    .update({
      full_name: fullName || existingProfile.full_name,
      role,
    })
    .eq("id", userId)
    .select("id, full_name, email, role, created_at, updated_at")
    .single();

  if (updateError) {
    return jsonResponse({ error: updateError.message }, 500);
  }

  const { data: userData, error: userError } = await adminClient.auth.admin.getUserById(
    userId,
  );

  if (userError) {
    return jsonResponse({ error: userError.message }, 500);
  }

  const user = userData.user as AuthUser;

  await updateAuthProfile(
    adminClient,
    userId,
    role,
    user.app_metadata,
    user.user_metadata,
    updatedProfile.full_name,
  );

  const modules = role === "superuser" ? [] : normalizeModules(payload.modules);
  const grantsResult = await replaceModuleGrants(
    adminClient,
    userId,
    modules,
    currentUserId,
  );

  if ("error" in grantsResult) {
    return jsonResponse({ error: grantsResult.error }, 500);
  }

  return jsonResponse({
    ok: true,
    user: mergeAuthUserWithProfile(
      {
        ...user,
        app_metadata: { ...(user.app_metadata || {}), role },
      },
      updatedProfile as Profile,
      modules,
    ),
  });
}

async function upsertProfile(
  adminClient: ReturnType<typeof createClient>,
  profile: Pick<Profile, "id" | "email" | "full_name" | "role">,
): Promise<Profile> {
  const { data, error } = await adminClient
    .from("profiles")
    .upsert(profile, { onConflict: "id" })
    .select("id, full_name, email, role, created_at, updated_at")
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data as Profile;
}

async function updateAuthRole(
  adminClient: ReturnType<typeof createClient>,
  userId: string,
  role: UserRole,
  appMetadata: Record<string, unknown> | undefined,
) {
  const { error } = await adminClient.auth.admin.updateUserById(userId, {
    app_metadata: {
      ...(appMetadata || {}),
      role,
    },
  });

  if (error) {
    throw new Error(error.message);
  }
}

async function updateAuthProfile(
  adminClient: ReturnType<typeof createClient>,
  userId: string,
  role: UserRole,
  appMetadata: Record<string, unknown> | undefined,
  userMetadata: Record<string, unknown> | undefined,
  fullName: string | null,
) {
  const updatePayload: {
    app_metadata: Record<string, unknown>;
    user_metadata?: Record<string, unknown>;
  } = {
    app_metadata: {
      ...(appMetadata || {}),
      role,
    },
  };

  if (fullName) {
    updatePayload.user_metadata = {
      ...(userMetadata || {}),
      full_name: fullName,
      name: fullName,
    };
  }

  const { error } = await adminClient.auth.admin.updateUserById(
    userId,
    updatePayload,
  );

  if (error) {
    throw new Error(error.message);
  }
}

async function replaceModuleGrants(
  adminClient: ReturnType<typeof createClient>,
  userId: string,
  modules: string[],
  grantedBy: string,
): Promise<{ ok: true } | { error: string }> {
  const { error: deleteError } = await adminClient
    .from("profile_modules")
    .delete()
    .eq("profile_id", userId);

  if (deleteError) {
    return { error: deleteError.message };
  }

  if (!modules.length) {
    return { ok: true };
  }

  const { error: insertError } = await adminClient.from("profile_modules").insert(
    modules.map((module) => ({
      profile_id: userId,
      module,
      granted_by: grantedBy,
    })),
  );

  if (insertError) {
    return { error: insertError.message };
  }

  return { ok: true };
}

async function isLastSuperuser(
  adminClient: ReturnType<typeof createClient>,
  userId: string,
): Promise<boolean> {
  const { count, error } = await adminClient
    .from("profiles")
    .select("id", { count: "exact", head: true })
    .eq("role", "superuser");

  if (error) {
    throw new Error(error.message);
  }

  if ((count || 0) > 1) {
    return false;
  }

  const { data: profile, error: profileError } = await adminClient
    .from("profiles")
    .select("id, role")
    .eq("id", userId)
    .maybeSingle();

  if (profileError) {
    throw new Error(profileError.message);
  }

  return profile?.role === "superuser";
}

async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    return await req.json();
  } catch {
    throw new Error("Invalid JSON payload");
  }
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(status === 204 ? null : JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

function normalizeString(value: unknown): string {
  if (value === null || value === undefined) {
    return "";
  }

  return String(value).trim();
}

function normalizeEmail(value: unknown): string {
  return normalizeString(value).toLowerCase();
}

function normalizeRole(value: unknown): UserRole {
  if (value === "superuser") return "superuser";
  if (value === "admin") return "admin";
  return "member";
}

function normalizeModules(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const allowed = new Set<string>(MODULE_KEYS);

  return Array.from(
    new Set(
      value
        .map((item) => normalizeString(item))
        .filter((item) => allowed.has(item)),
    ),
  );
}
