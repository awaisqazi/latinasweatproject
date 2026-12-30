// Runs 20261230120000_private_events.sql on a throwaway in-memory Postgres
// (PGlite) and checks the rules the screen relies on. Never touches Supabase.
//
// Run it after any change to that migration:
//   PGLITE=/path/to/@electric-sql/pglite/dist/index.js node supabase/tests/private_events.pglite.mjs
//
// PGlite is not a dependency of this site, so no other test command runs this.
// firebase-tools ships a copy; to find one that is already on this machine:
//   find "$(npm root -g)" -path "*@electric-sql/pglite/dist/index.js"
// Without PGLITE it stops with an error, so a skipped run never looks like a pass.
// PRIVACY: every name, address and number below is invented.

import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { emailDetails, noticeState } from "../../src/lib/dashboard/privateEventFlow.js";

if (!process.env.PGLITE) {
  console.error("\nNOT RUN: nothing in the private events migration was tested.\nSet PGLITE to the path of @electric-sql/pglite/dist/index.js. How to find it is at the top of this file.\n");
  process.exit(2);
}
const { PGlite } = await import(pathToFileURL(process.env.PGLITE).href);
const db = new PGlite();
const migration = readFileSync(new URL("../migrations/20261230120000_private_events.sql", import.meta.url), "utf8");

let passed = 0;
const failures = [];
function ok(name, cond, extra = "") {
  if (cond) passed += 1;
  else failures.push(`${name} ${extra}`);
}
const one = async (sql, args = []) => (await db.query(sql, args)).rows[0];
async function fails(name, code, fn) {
  try {
    await fn();
    ok(name, false, "(did not fail)");
  } catch (e) {
    ok(name, e.code === code, `(got ${e.code}: ${e.message})`);
    return e.message;
  }
  return "";
}

// The parts of the live database the migration builds on.
await db.exec(`
  create role anon; create role authenticated; create role service_role bypassrls;
  create schema auth; create schema app_private;
  grant usage on schema public, auth, app_private to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
  create table public.profiles (id uuid primary key, full_name text, email text not null);
  create table app_private.settings (key text primary key, value text not null);
  create function app_private.has_module(p text) returns boolean language sql stable security definer as $$ select coalesce(current_setting('test.spaces', true), '') = 'yes' $$;
  grant execute on function app_private.has_module(text) to authenticated;
  create function public.set_updated_at() returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end $$;
  create table public.studio_instructors (id uuid primary key default gen_random_uuid(), name text not null, email text, status text not null default 'active');
  create table public.class_history (session_date date not null, class_type text not null, instructors text not null default '', checked_in integer not null default 0);
  create publication supabase_realtime;
`);
await db.exec(migration);
await db.exec(migration); // safe to run twice

const STAFF = "00000000-0000-4000-8000-000000000001";
await db.query("insert into public.profiles values ($1, 'Staff Ejemplo', 'staff@example.com')", [STAFF]);
const person = async (name, email, status = "active") =>
  (await one("insert into public.studio_instructors (name, email, status) values ($1,$2,$3) returning id", [name, email, status])).id;
const ana = await person("Ana Prueba", "ana@example.com");
const bea = await person("Bea Muestra", "bea@example.com");
const cam = await person("Cam Sincorreo", null);

const as = async (role, spaces = "yes") => {
  await db.exec(`reset role; select set_config('test.uid', '${STAFF}', false), set_config('test.spaces', '${spaces}', false);`);
  if (role) await db.exec(`set role ${role}`);
};
const rpc = async (name, args) => {
  const keys = Object.keys(args);
  const json = (k) => args[k] !== null && typeof args[k] === "object" && k !== "p_taught";
  const cast = (k) => (json(k) ? "::jsonb" : k === "p_taught" ? "::uuid[]" : "");
  const sql = `select public.${name}(${keys.map((k, i) => `${k} => $${i + 1}${cast(k)}`).join(", ")}) as r`;
  return (await one(sql, keys.map((k) => (json(k) ? JSON.stringify(args[k]) : args[k])))).r;
};

const { today } = await one("select ((now() at time zone 'America/Chicago')::date)::text as today");
const plus = async (n) => (await one("select ($1::date + $2::int)::text as d", [today, n])).d;
const soon = await plus(10);
const later = await plus(17);
const past = await plus(-5);
const base = { event_name: "Acme Demo Day", event_date: soon, start_time: "18:00", duration_minutes: 45, format_name: "Yoga Flow", place: "Off site", address: "1 Invented Plaza", travel_minutes: 45, arrive_minutes: 15, instructors_needed: 1, headcount: 30, bring: "Mats", note_to_instructor: "Ask for the front desk", internal_notes: "SECRET INTERNAL" };
const P = (id) => ({ instructor_id: id, name: "" });
const ev = async (id) => {
  await as(null);
  return one("select * from public.private_events where id = $1", [id]);
};
const who = async (id) => {
  await as(null);
  return (await db.query("select * from public.private_event_instructors where event_id = $1 order by position, name", [id])).rows;
};

/* ---------------- access ---------------- */
for (const role of ["anon", "authenticated"]) {
  for (const t of ["private_event_requests", "private_events", "private_event_instructors", "private_event_notices"]) {
    await as(role, "no");
    if (role === "anon") await fails(`anon cannot read ${t}`, "42501", () => db.query(`select * from public.${t}`));
    await fails(`${role} cannot insert ${t}`, "42501", () => db.query(`insert into public.${t} default values`));
    await fails(`${role} cannot delete ${t}`, "42501", () => db.query(`delete from public.${t}`));
  }
}
await as(null);
const fns = (await db.query(`select p.proname, has_function_privilege('anon', p.oid, 'execute') a, has_function_privilege('authenticated', p.oid, 'execute') u
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname in ('public', 'app_private') and p.proname ~ 'private_event|require_spaces|profile_name'`)).rows;
ok("only the intake is open to anon", fns.filter((f) => f.a).map((f) => f.proname).join() === "submit_private_event_request", JSON.stringify(fns.filter((f) => f.a)));
ok("claim, finish and helpers are closed to signed-in users", !fns.some((f) => f.u && /claim|finish|state|email_details|write_|lock_|sync_|reopen_|require|profile/.test(f.proname)));
await as("authenticated", "no");
await fails("no module, no save", "42501", () => rpc("save_private_event", { p_event: base }));
await fails("no module, no preview", "42501", () => rpc("private_event_notice_prepare", { p_event_id: STAFF, p_instructor_id: ana }));

/* ---------------- intake ---------------- */
await as(null);
const { value: secret } = await one("select value from app_private.settings where key = 'private_event_request_secret'");
const answers = { name: "Dora Cliente", email: "dora@example.com", phone: "(312) 555-0142", organization: "Acme", event_type: "Team day", date: "January 16, 2027", guests: "about 100", time: "Start time 6p", extra: "x" };
await as("anon", "no");
await fails("wrong secret", "42501", () => rpc("submit_private_event_request", { p_secret: "nope", p_response_id: "r1", p_answers: answers }));
let r = await rpc("submit_private_event_request", { p_secret: secret, p_response_id: "r1", p_answers: answers, p_payload: { q: "a" } });
ok("inserted", r.result === "inserted");
const req = r.id;
r = await rpc("submit_private_event_request", { p_secret: secret, p_response_id: "r1", p_answers: { ...answers, guests: "120" } });
ok("a new request is refreshed", r.result === "updated" && r.id === req);

/* ---------------- review ---------------- */
await as("authenticated", "yes");
await fails("needs an answer about the instructor", "22023", () => rpc("decide_private_event_request", { p_id: req, p_action: "approve" }));
await fails("needs a name", "22023", () => rpc("decide_private_event_request", { p_id: req, p_action: "approve", p_needs_instructor: true, p_event: { ...base, event_name: " " } }));
r = await rpc("decide_private_event_request", { p_id: req, p_action: "approve", p_needs_instructor: true, p_event: base });
const id = r.event_id;
ok("approve makes an event", r.status === "approved" && !!id);
await fails("cannot approve twice", "PT409", () => rpc("decide_private_event_request", { p_id: req, p_action: "approve", p_needs_instructor: false }));
await fails("cannot reopen while the event lives", "P0001", () => rpc("decide_private_event_request", { p_id: req, p_action: "reopen" }));
await as("anon", "no");
r = await rpc("submit_private_event_request", { p_secret: secret, p_response_id: "r1", p_answers: { ...answers, name: "Changed" } });
ok("a decided request is never overwritten", r.result === "skipped_already_decided");

/* ---------------- assign, versions ---------------- */
await as("authenticated");
await fails("a stale version is refused", "PT409", () => rpc("save_private_event", { p_event: base, p_people: [P(ana)], p_id: id, p_version: 99 }));
r = await rpc("save_private_event", { p_event: base, p_people: [P(ana)], p_id: id, p_version: 1 });
ok("assigned, still planning", r.status === "planning" && r.version === 2);

/* ---------------- notices ---------------- */
const mainId = id;
const prepare = async (pid, id = mainId) => {
  await as("authenticated");
  const sql = await rpc("private_event_notice_prepare", { p_event_id: id, p_instructor_id: pid });
  // The screen's own answer (privateEventFlow.js) has to match, every time.
  const event = await one("select e.*, e.event_date::text as event_date, e.start_time::text as start_time from public.private_events e where id = $1", [id]);
  event.people = (await db.query("select * from public.private_event_instructors where event_id = $1", [id])).rows;
  event.notices = (await db.query("select * from public.private_event_notices where event_id = $1", [id])).rows;
  const js = noticeState(event, { instructor_id: pid, name: "" }, { today });
  const due = sql.reason === "told_by_hand" ? null : sql.kind;
  ok("screen and database agree on what is due", js.due === due && js.also === (due ? null : sql.kind), `(${js.due}, ${js.also} / ${sql.kind}, ${sql.reason})`);
  if (sql.kind !== "cancel") {
    const mine = emailDetails(event, { instructor_id: pid });
    for (const k of Object.keys(sql.details)) ok(`same ${k}`, JSON.stringify(mine[k]) === JSON.stringify(sql.details[k]), `(${JSON.stringify(mine[k])} / ${JSON.stringify(sql.details[k])})`);
  }
  return sql;
};
const claim = async (pid, seen) => {
  await as("service_role");
  return rpc("private_event_notice_claim", { p_event_id: id, p_instructor_id: pid, p_user: STAFF, p_seen: seen });
};
const finish = async (nid, status, error = null) => {
  await as("service_role");
  return rpc("private_event_notice_finish", { p_notice_id: nid, p_status: status, p_error: error });
};
let s = await prepare(ana);
ok("first email is an assignment", s.kind === "assign" && s.ask === true && s.to === "ana@example.com");
ok("no secret or client contact in the details", !/SECRET|dora|555|Cliente/i.test(JSON.stringify(s)));
ok("the details are the fixed list", Object.keys(s.details).sort().join() === "address,arrive_minutes,audience,bring,date,event_name,format,guests,in_class,minutes,note,place,start,stay_minutes,with");
let c = await claim(ana, s);
await fails("a second click while sending is refused", "PT409", () => claim(ana, s));
await finish(c.notice_id, "failed", "mailer down");
s = await prepare(ana);
ok("a failed email leaves them not told", s.kind === "assign" && s.open_notice === null);
c = await claim(ana, s);
await finish(c.notice_id, "unknown");
s = await prepare(ana);
ok("an unclear email is flagged", s.open_notice?.state === "unknown");
await fails("and blocks another", "PT409", () => claim(ana, s));
await as("authenticated");
await rpc("resolve_private_event_notice", { p_notice_id: c.notice_id, p_sent: true });
s = await prepare(ana);
ok("resolved as sent", s.kind === null && s.reason === "already_sent");
await fails("no double send", "PT409", () => claim(ana, s));
await as("authenticated");
await fails("a settled email cannot be settled again", "PT409", () => rpc("resolve_private_event_notice", { p_notice_id: c.notice_id, p_sent: false }));

/* ---------------- replies, moved event ---------------- */
let people = await who(id);
let e = await ev(id);
await as("authenticated");
r = await rpc("set_private_event_reply", { p_event_id: id, p_person_id: people[0].id, p_reply: "accepted", p_version: e.version });
ok("one yes of one confirms it", r.status === "confirmed");
r = await rpc("save_private_event", { p_event: { ...base, note_to_instructor: "New door" }, p_id: id, p_version: r.version });
ok("a note change keeps the yes", r.status === "confirmed");
s = await prepare(ana);
ok("but they are due an update that asks nothing", s.kind === "update" && s.ask === false);
await as("authenticated");
r = await rpc("save_private_event", { p_event: { ...base, event_date: later }, p_id: id, p_version: r.version });
ok("a new date takes the yes back", r.status === "planning" && (await who(id))[0].reply === "waiting");
s = await prepare(ana);
ok("and the update asks again", s.kind === "update" && s.ask === true && s.details.date === later);
const stale = s;
e = await ev(id);
await as("authenticated");
r = await rpc("save_private_event", { p_event: { ...base, event_date: later, start_time: "19:00" }, p_id: id, p_version: e.version });
await fails("what was previewed is not what is there now", "PT409", () => claim(ana, stale));
s = await prepare(ana);
c = await claim(ana, s);
await finish(c.notice_id, "sent");

/* ---------------- decline, next person ---------------- */
people = await who(id);
await as("authenticated");
r = await rpc("set_private_event_reply", { p_event_id: id, p_person_id: people[0].id, p_reply: "declined", p_version: r.version });
r = await rpc("save_private_event", { p_event: { ...base, event_date: later, start_time: "19:00" }, p_people: [P(bea)], p_id: id, p_version: r.version });
people = await who(id);
ok("a no stays on file next to the new person", people.length === 2 && people.some((p) => p.instructor_id === ana && p.reply === "declined"));
s = await prepare(ana);
ok("someone who said no is not emailed again", s.kind === null);
s = await prepare(bea);
ok("the new person is not told about the one who said no", s.kind === "assign" && s.details.with.length === 0);
c = await claim(bea, s);
await finish(c.notice_id, "sent");
await as("authenticated");
r = await rpc("save_private_event", { p_event: { ...base, event_date: later, start_time: "19:00", instructors_needed: 2 }, p_people: [P(cam), P(null)].slice(0, 1), p_id: id, p_version: r.version });
s = await prepare(bea);
ok("taken off after the email: tell them", s.kind === "cancel" && s.cause === "not_needed");
s = await prepare(cam);
ok("no email on file", s.kind === "assign" && s.to === null);
await fails("no email, no send", "P0001", () => claim(cam, s));

/* ---------------- client contact typed into a visible field ---------------- */
await as("authenticated");
r = await rpc("save_private_event", { p_event: { ...base, event_date: later, note_to_instructor: "Call Dora at 312.555.0142" }, p_people: [P(ana)], p_id: id, p_version: r.version });
s = await prepare(ana);
ok("client phone in the note is caught", s.contact_leak === true);
await fails("and not sent", "P0001", () => claim(ana, s));

/* ---------------- told, said no, then the event moves ---------------- */
{
  await as("authenticated");
  let x = await rpc("save_private_event", { p_event: base, p_people: [P(ana)] });
  const xid = x.id;
  const state = async () => { await as("authenticated"); return rpc("private_event_notice_prepare", { p_event_id: xid, p_instructor_id: ana }); };
  const seen = await state();
  await as("service_role");
  const n = await rpc("private_event_notice_claim", { p_event_id: xid, p_instructor_id: ana, p_user: STAFF, p_seen: seen });
  await finish(n.notice_id, "sent");
  const pid = (await who(xid))[0].id;
  await as("authenticated");
  x = await rpc("set_private_event_reply", { p_event_id: xid, p_person_id: pid, p_reply: "declined", p_version: x.version });
  x = await rpc("save_private_event", { p_event: { ...base, event_date: later }, p_id: xid, p_version: x.version });
  const row = (await who(xid))[0];
  const noDay = (await one("select no_date::text as d from public.private_event_instructors where id = $1", [row.id])).d;
  ok("a no is kept when the event moves, with the date it was for", row.reply === "declined" && noDay === soon, noDay);
  ok("so nobody who said no is sent a cancellation", (await state()).kind === null);
  await as("authenticated");
  x = await rpc("save_private_event", { p_event: { ...base, event_date: later }, p_people: [P(ana)], p_id: xid, p_version: x.version });
  const again = (await who(xid))[0];
  ok("asked again for the new date", again.reply === "waiting" && again.no_date === null);
  ok("with an update, because they had the first email", (await state()).kind === "update");
  await as("authenticated");
  const twice = await fails("the same person twice", "22023", () => rpc("save_private_event", { p_event: base, p_people: [P(ana), P(ana)] }));
  ok("in plain words", /Ana Prueba is picked twice/.test(twice), twice);

  /* cancelled: they have to know before it can be deleted */
  x = await rpc("set_private_event_status", { p_id: xid, p_status: "cancelled", p_version: x.version });
  const refused = await fails("not deleted before they know", "P0001", () => rpc("delete_private_event", { p_id: xid, p_version: x.version }));
  ok("and it says who", /Ana Prueba has not been told/.test(refused), refused);
  await as("authenticated", "no");
  await fails("no module, no marking", "42501", () => rpc("mark_private_event_told", { p_event_id: xid, p_instructor_id: ana, p_version: x.version }));
  await as("authenticated");
  await fails("told about an older version", "PT409", () => rpc("mark_private_event_told", { p_event_id: xid, p_instructor_id: ana, p_version: x.version - 1 }));
  await rpc("mark_private_event_told", { p_event_id: xid, p_instructor_id: ana, p_version: x.version });
  s = await prepare(ana, xid);
  ok("told another way: nothing more is due, though it can be emailed too", s.kind === "cancel" && s.reason === "told_by_hand" && s.cause === "event_cancelled");
  await as("authenticated");
  await fails("only once", "PT409", () => rpc("mark_private_event_told", { p_event_id: xid, p_instructor_id: ana, p_version: x.version }));
  await rpc("delete_private_event", { p_id: xid, p_version: x.version });
}

/* ---------------- told by text or call, instead of an email ---------------- */
{
  await as("authenticated");
  let x = await rpc("save_private_event", { p_event: base, p_people: [P(cam)] });
  const state = () => prepare(cam, x.id);
  const told = async () => { await as("authenticated"); return rpc("mark_private_event_told", { p_event_id: x.id, p_instructor_id: cam, p_version: x.version }); };
  await told();
  const n = await one("select kind, status, email, sent_by_name from public.private_event_notices where event_id = $1", [x.id]);
  ok("recorded with who, and no email needed", n.kind === "assign" && n.status === "by_hand" && n.email === null && !!n.sent_by_name, JSON.stringify(n));
  s = await state();
  ok("then nothing is due, but the details can be emailed too", s.kind === "assign" && s.reason === "told_by_hand");
  await as("authenticated");
  await fails("told once is enough", "PT409", () => rpc("mark_private_event_told", { p_event_id: x.id, p_instructor_id: cam, p_version: x.version }));
  await as("authenticated");
  await fails("told: cannot just be deleted", "P0001", () => rpc("delete_private_event", { p_id: x.id, p_version: x.version }));
  x = await rpc("save_private_event", { p_event: { ...base, start_time: "19:00" }, p_id: x.id, p_version: x.version });
  ok("a change is due to them too", (await state()).kind === "update");
  await told();
  await as("authenticated");
  x = await rpc("set_private_event_status", { p_id: x.id, p_status: "cancelled", p_version: x.version });
  s = await state();
  ok("and so is a cancellation, with what they were last told", s.kind === "cancel" && s.details.start === "19:00");
  await told();
  await as("authenticated");
  await rpc("delete_private_event", { p_id: x.id, p_version: x.version });
}

/* ---------------- told by hand, undone, and emailed too ---------------- */
{
  await as("authenticated");
  let x = await rpc("save_private_event", { p_event: { ...base, format_name: "" }, p_people: [P(ana)] });
  const state = () => prepare(ana, x.id);
  const tell = async () => { await as("authenticated"); return rpc("mark_private_event_told", { p_event_id: x.id, p_instructor_id: ana, p_version: x.version }); };
  const save = async (event) => { await as("authenticated"); x = await rpc("save_private_event", { p_event: { ...base, ...event }, p_id: x.id, p_version: x.version }); };
  const last = async () => { await as(null); return one("select id, status, kind from public.private_event_notices where event_id = $1 order by created_at desc limit 1", [x.id]); };
  const undo = async (nid) => { await as("authenticated"); return rpc("undo_private_event_told", { p_notice_id: nid }); };
  const mail = async (seen) => {
    await as("service_role");
    const c = await rpc("private_event_notice_claim", { p_event_id: x.id, p_instructor_id: ana, p_user: STAFF, p_seen: seen });
    return rpc("private_event_notice_finish", { p_notice_id: c.notice_id, p_status: "sent" });
  };
  ok("a format comes first, as for an email", /format/.test(await fails("no format, not told", "P0001", tell)));
  await save({});
  await tell();
  let n = await last();
  await as("authenticated", "no");
  await fails("no module, no undo", "42501", () => rpc("undo_private_event_told", { p_notice_id: n.id }));
  await undo(n.id);
  s = await state();
  ok("undone: due as before, and the record stays", s.kind === "assign" && s.reason === null && (await last()).status === "undone");
  await fails("undone once", "PT409", () => undo(n.id));
  await tell();
  n = await last();
  s = await state();
  ok("told again: the first email, asking", s.kind === "assign" && s.reason === "told_by_hand" && s.ask === true);
  await mail(s);
  s = await state();
  ok("emailed too: nothing left, both on file", s.kind === null && s.reason === "already_sent");
  await as(null);
  ok("three rows: undone, by hand, sent", (await db.query("select status from public.private_event_notices where event_id = $1 order by created_at", [x.id])).rows.map((r) => r.status).join() === "undone,by_hand,sent");
  await fails("nothing under a newer email is undone", "PT409", () => undo(n.id));
  await save({ event_name: " Acme   Demo Day ", note_to_instructor: "Ask for the\n\nfront desk " });
  ok("new spacing is not a change", (await state()).kind === null);
  await save({ start_time: "19:00" });
  ok("a new time is", (await state()).kind === "update");
  await tell();
  s = await state();
  ok("changes told by hand can be emailed too, against the last email", s.kind === "update" && s.reason === "told_by_hand" && s.previous.start === "18:00" && s.details.start === "19:00");
  await undo((await last()).id);
  s = await state();
  ok("undone: the change is due again", s.kind === "update" && s.reason === null);
  // Taken off while the event goes on.
  await as("authenticated");
  x = await rpc("save_private_event", { p_event: { ...base, start_time: "19:00" }, p_people: [P(bea)], p_id: x.id, p_version: x.version });
  s = await state();
  ok("taken off: due, and not called an event that is off", s.kind === "cancel" && s.cause === "not_needed" && s.reason === null);
  await tell();
  s = await state();
  ok("told by hand: can be emailed too", s.kind === "cancel" && s.reason === "told_by_hand");
  await mail(s);
  ok("and then it is settled", (await state()).kind === null);
  await as("authenticated");
  x = await rpc("set_private_event_status", { p_id: x.id, p_status: "cancelled", p_version: x.version });
  await rpc("delete_private_event", { p_id: x.id, p_version: x.version });
}

/* ---------------- class counts ---------------- */
{
  await as(null);
  const { monday } = await one("select date_trunc('week', $1::timestamp)::date::text as monday", [today]);
  const add = (weeksAgo, who, type = "Yoga Flow") => db.query("insert into public.class_history values ($1::date - $2::int, $3, $4, 10)", [monday, weeksAgo * 7, type, who]);
  // Classes 3 to 8 weeks ago, none for six weeks, then classes 15 to 24 weeks ago.
  for (const w of [3, 4, 5, 6, 7, 8, ...Array.from({ length: 10 }, (_, i) => i + 15)]) await add(w, "Ana Prueba, Bea Muestra");
  await add(8, "Cam Sincorreo", "Chair Yoga");
  await db.query("insert into public.class_history values ($1::date + 3, 'Yoga Flow', 'Ana Prueba', 0)", [today]);
  await as("authenticated", "no");
  await fails("no module, no counts", "42501", () => rpc("get_private_event_class_counts", {}));
  await as("authenticated");
  const h = await rpc("get_private_event_class_counts", {});
  await as(null);
  const ago = async (w) => (await one("select ($1::date - $2::int)::text as d", [monday, w * 7])).d;
  ok("12 weeks that had classes, over the gap", h.weeks === 12 && h.since === (await ago(20)) && h.through === (await ago(3)), JSON.stringify(h));
  const flow = h.rows.find((r) => r.class_type === "Yoga Flow" && r.instructor.includes(","));
  ok("all time and in those weeks, nothing from the future", flow.sessions === 16 && flow.recent === 12 && h.rows.length === 2, JSON.stringify(h.rows));
  await db.exec("delete from public.class_history");
  await as("authenticated");
  const none = await rpc("get_private_event_class_counts", {});
  ok("no history is empty, not an error", none.weeks === 0 && none.through === null && none.rows.length === 0);
}

/* ---------------- an email that is missing something ---------------- */
{
  await as("authenticated");
  let x = await rpc("save_private_event", { p_event: { ...base, address: "", format_name: "" }, p_people: [P(ana)] });
  const seen = await rpc("private_event_notice_prepare", { p_event_id: x.id, p_instructor_id: ana });
  ok("no address and no format are named", seen.needs.join() === "address,format", JSON.stringify(seen.needs));
  const send = async (v) => { await as("service_role"); return rpc("private_event_notice_claim", { p_event_id: x.id, p_instructor_id: ana, p_user: STAFF, p_seen: v }); };
  ok("no address, no send", /no address/.test(await fails("off site with no address", "P0001", () => send(seen))));
  await as("authenticated");
  x = await rpc("save_private_event", { p_event: { ...base, format_name: "" }, p_id: x.id, p_version: x.version });
  ok("no format, no send", /no format/.test(await fails("no format", "P0001", () => send(seen))));
  await as("authenticated");
  await rpc("delete_private_event", { p_id: x.id, p_version: x.version });
}

/* ---------------- what has to be filled in ---------------- */
await as("authenticated");
for (const [key, words] of [["event_date", /date/], ["start_time", /start time/], ["duration_minutes", /length/], ["place", /place/]]) {
  ok(`planning needs ${key}`, words.test(await fails(`no ${key}`, "22023", () => rpc("save_private_event", { p_event: { ...base, [key]: "" } }))));
}
{
  let x = await rpc("save_private_event", { p_event: { ...base, event_date: past, start_time: "", duration_minutes: "" }, p_people: [{ instructor_id: null, name: "Guest Teacher", taught: true }], p_done: true });
  ok("a past event is saved with the time unknown", x.status === "done" && (await ev(x.id)).start_time === null);
  await as("authenticated");
  await fails("but not with no place", "22023", () => rpc("save_private_event", { p_event: { ...base, event_date: past, place: "" }, p_done: true }));
  await rpc("delete_private_event", { p_id: x.id, p_version: x.version });
}

/* ---------------- only the space ---------------- */
{
  await as("anon", "no");
  const q = await rpc("submit_private_event_request", { p_secret: secret, p_response_id: "r4", p_answers: answers });
  await as("authenticated");
  const yes = { p_id: q.id, p_action: "approve", p_needs_instructor: false };
  await fails("only the space needs a place", "22023", () => rpc("decide_private_event_request", { ...yes, p_event: { event_name: "Solo Espacio" } }));
  const a = await rpc("decide_private_event_request", { ...yes, p_event: { event_name: "Solo Espacio", place: "Event space", instructors_needed: 3 } });
  let x = await ev(a.event_id);
  ok("kept as an event with nobody on it, whatever was sent", x.instructors_needed === 0 && x.event_date === null && x.status === "planning");
  await as("authenticated");
  let v = await rpc("save_private_event", { p_event: { event_name: "Solo Espacio", place: "Event space", event_date: soon, instructors_needed: 0 }, p_people: [], p_id: x.id, p_version: x.version });
  ok("a date alone does not confirm it", v.status === "planning");
  const solo = { event_name: "Solo Espacio", place: "Event space", event_date: soon, instructors_needed: 0 };
  ok("nobody can be put on it", /only the space/.test(await fails("people on only the space", "22023", () => rpc("save_private_event", { p_event: solo, p_people: [P(ana)], p_id: x.id, p_version: v.version }))));
  await as("authenticated");
  v = await rpc("save_private_event", { p_event: base, p_people: [P(ana)], p_id: x.id, p_version: v.version });
  v = await rpc("save_private_event", { p_event: solo, p_id: x.id, p_version: v.version });
  ok("whoever was on it comes off when it becomes only the space", (await who(x.id)).length === 0);
  await as("authenticated");
  // It turns out they want a class after all, and then they do not.
  v = await rpc("save_private_event", { p_event: base, p_people: [P(ana)], p_id: x.id, p_version: v.version });
  await rpc("decide_private_event_request", { p_id: q.id, p_action: "withdraw" });
  await rpc("decide_private_event_request", { p_id: q.id, p_action: "reopen" });
  x = await ev(a.event_id);
  await as("authenticated");
  const b = await rpc("decide_private_event_request", { ...yes, p_event: { event_name: "Solo Espacio", place: "Event space" }, p_event_version: x.version });
  ok("approved again as only the space: same event, nobody on it", b.event_id === a.event_id && (await who(a.event_id)).length === 0);
  // And approved again with people still on it, but no date.
  x = await ev(a.event_id);
  await as("authenticated");
  v = await rpc("save_private_event", { p_event: base, p_people: [P(ana)], p_id: x.id, p_version: x.version });
  await rpc("decide_private_event_request", { p_id: q.id, p_action: "withdraw" });
  await rpc("decide_private_event_request", { p_id: q.id, p_action: "reopen" });
  x = await ev(a.event_id);
  await as("authenticated");
  await rpc("decide_private_event_request", { ...yes, p_needs_instructor: true, p_event: { event_name: "Solo Espacio" }, p_event_version: x.version });
  x = await ev(a.event_id);
  await as("authenticated");
  s = await rpc("private_event_notice_prepare", { p_event_id: x.id, p_instructor_id: ana });
  ok("nobody is told about an event with no day", s.needs.includes("when"));
  await fails("not by hand either", "P0001", () => rpc("mark_private_event_told", { p_event_id: x.id, p_instructor_id: ana, p_version: x.version }));
  await rpc("delete_private_event", { p_id: x.id, p_version: x.version });
  await as(null);
  await db.query("delete from public.private_event_requests where id = $1", [q.id]);
}

/* ---------------- approved before there is a date ---------------- */
{
  await as("anon", "no");
  const q = await rpc("submit_private_event_request", { p_secret: secret, p_response_id: "r3", p_answers: answers });
  await as("authenticated");
  const a = await rpc("decide_private_event_request", { p_id: q.id, p_action: "approve", p_needs_instructor: true, p_event: { event_name: "Sin Fecha", place: "Event space", event_date: "", start_time: null } });
  let x = await ev(a.event_id);
  ok("the date can wait", x.event_date === null && x.start_time === null && x.status === "planning");
  await as("authenticated");
  await fails("but nobody goes on it without one", "22023", () => rpc("save_private_event", { p_event: { ...base, event_date: "" }, p_people: [P(ana)], p_id: a.event_id, p_version: x.version }));
  await fails("and it cannot be done", "P0001", () => rpc("set_private_event_status", { p_id: a.event_id, p_status: "done", p_version: x.version }));
  // Cancelled, and the request opened again: only a review opens the event.
  await rpc("decide_private_event_request", { p_id: q.id, p_action: "withdraw" });
  await rpc("decide_private_event_request", { p_id: q.id, p_action: "reopen" });
  x = await ev(a.event_id);
  await as("authenticated");
  await fails("not opened again while the request is in review", "P0001", () => rpc("set_private_event_status", { p_id: a.event_id, p_status: "planning", p_version: x.version }));
  const yes = { p_id: q.id, p_action: "approve", p_needs_instructor: true, p_event: base };
  await fails("approving over an event needs its version", "PT409", () => rpc("decide_private_event_request", yes));
  await fails("and the latest one", "PT409", () => rpc("decide_private_event_request", { ...yes, p_event_version: x.version - 1 }));
  await rpc("decide_private_event_request", { ...yes, p_event_version: x.version });
  x = await ev(a.event_id);
  await as("authenticated");
  await rpc("delete_private_event", { p_id: a.event_id, p_version: x.version });
  await as(null);
  await db.query("delete from public.private_event_requests where id = $1", [q.id]);
}

/* ---------------- withdrawn after assigning ---------------- */
e = await ev(id);
await as("authenticated");
r = await rpc("save_private_event", { p_event: { ...base, event_date: later, note_to_instructor: "Door B" }, p_people: [P(bea)], p_id: id, p_version: e.version });
await fails("emailed and upcoming: cannot be deleted", "P0001", () => rpc("delete_private_event", { p_id: id, p_version: r.version }));
r = await rpc("decide_private_event_request", { p_id: req, p_action: "withdraw", p_note: "Changed plans" });
e = await ev(id);
ok("withdrawing cancels the event", e.status === "cancelled");
s = await prepare(bea);
ok("and the emailed person is due a cancellation", s.kind === "cancel" && s.cause === "event_cancelled" && s.details.start === "19:00");
c = await claim(bea, s);
await finish(c.notice_id, "sent");
s = await prepare(bea);
ok("told once", s.kind === null);
await as("authenticated");
await fails("event cannot reopen while the request is closed", "P0001", () => rpc("set_private_event_status", { p_id: id, p_status: "planning", p_version: e.version }));
await rpc("decide_private_event_request", { p_id: req, p_action: "reopen" });
r = await rpc("decide_private_event_request", { p_id: req, p_action: "approve", p_needs_instructor: true, p_event: { ...base, event_date: later }, p_event_version: e.version });
ok("approving again uses the same event", r.event_id === id && (await ev(id)).status === "planning");
s = await prepare(bea);
ok("after a cancellation they are asked fresh", s.kind === "assign");

/* ---------------- done, past, delete ---------------- */
e = await ev(id);
await as("authenticated");
await fails("a future event cannot be done", "P0001", () => rpc("set_private_event_status", { p_id: id, p_status: "done", p_version: e.version }));
r = await rpc("save_private_event", { p_event: { ...base, event_date: past, format_name: "" }, p_people: [{ ...P(ana), taught: false }, { instructor_id: null, name: "Guest Teacher", taught: true }], p_done: true });
ok("a past event can be logged", r.status === "done" && (await who(r.id)).length === 2);
await as("authenticated");
ok("planned and taught are kept apart", (await who(r.id)).map((p) => p.taught).join() === "false,true");
await as("authenticated");
await fails("a done event cannot move to the future", "P0001", () => rpc("save_private_event", { p_event: base, p_id: r.id, p_version: r.version }));
await fails("future event cannot be logged as done", "P0001", () => rpc("save_private_event", { p_event: base, p_done: true }));
await rpc("delete_private_event", { p_id: r.id, p_version: r.version });
// The teacher is unknown, and a group that joined a regular class.
r = await rpc("save_private_event", { p_event: { ...base, event_date: past, place: "Gage Park Room", in_class: true, audience: ["spanish", "kids", "kids"] }, p_people: [], p_done: true });
e = await ev(r.id);
ok("an event with no known teacher can be logged", e.status === "done" && (await who(r.id)).length === 0);
ok("in a class, and who the group was", e.in_class === true && e.audience.join() === "kids,spanish");
ok("a regular class adds no minutes, whatever was sent", e.arrive_minutes === 0 && e.stay_minutes === 0);
await as("authenticated");
await fails("a class is never off site", "23514", () => rpc("save_private_event", { p_event: { ...base, in_class: true } }));
await fails("unknown group", "23514", () => rpc("save_private_event", { p_event: { ...base, audience: ["robots"] } }));
await rpc("delete_private_event", { p_id: r.id, p_version: r.version });
// Marked done by hand: who taught, or nobody knows.
r = await rpc("save_private_event", { p_event: { ...base, event_date: past }, p_people: [P(ana), P(cam)] });
const two = await who(r.id);
await as("authenticated");
let t = await rpc("set_private_event_status", { p_id: r.id, p_status: "done", p_version: r.version, p_taught: [two[1].id] });
ok("only the one who taught", (await who(r.id)).map((p) => p.taught).join() === "false,true");
await as("authenticated");
t = await rpc("set_private_event_status", { p_id: r.id, p_status: "planning", p_version: t.version });
ok("opening it again clears that", (await who(r.id)).every((p) => p.taught === null));
await as("authenticated");
t = await rpc("set_private_event_status", { p_id: r.id, p_status: "done", p_version: t.version });
ok("nobody knows who taught", (await who(r.id)).every((p) => p.taught === null));
await as("authenticated");
await rpc("delete_private_event", { p_id: r.id, p_version: t.version });
await as("anon", "no");
const r2 = await rpc("submit_private_event_request", { p_secret: secret, p_response_id: "r2", p_answers: answers });
await as("authenticated");
let d = await rpc("decide_private_event_request", { p_id: r2.id, p_action: "approve", p_needs_instructor: true, p_event: base });
await rpc("delete_private_event", { p_id: d.event_id, p_version: 1 });
await as(null);
ok("deleting a planned event sends the request back to review", (await one("select status from public.private_event_requests where id = $1", [r2.id])).status === "new");
await as("authenticated");
d = await rpc("decide_private_event_request", { p_id: r2.id, p_action: "approve", p_needs_instructor: false });
ok("approved with no instructor has no event", d.status === "approved" && d.event_id === null);
await fails("bad place", "23514", () => rpc("save_private_event", { p_event: { ...base, place: "Cafe" } }));
const rows = (await db.query("select * from public.private_events")).rows;
ok("the module can read", rows.length === 1, String(rows.length));
await as("authenticated", "no");
ok("without the module there is nothing to read", (await db.query("select * from public.private_events")).rows.length === 0);
await as(null);
await db.query("delete from public.studio_instructors where id = $1", [bea]);
ok("deleting an instructor keeps the record of their emails", (await db.query("select * from public.private_event_notices where instructor_name = 'Bea Muestra'")).rows.length >= 2);

const total = passed + failures.length;
if (failures.length) {
  console.log(`\nFAIL  ${failures.length} of ${total} checks failed\n`);
  for (const f of failures) console.log(`  x ${f}`);
  process.exit(1);
}
console.log(`\nPASS  ${passed} of ${total} checks passed\n`);
process.exit(0);
