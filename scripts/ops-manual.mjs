#!/usr/bin/env node
// Studio operations manual (/operations, /checklist): validate, push and pull
// the manual document, and see what is live. Contract: src/lib/opsManual/README.md.
//
// Talks to the database through the Supabase Management API SQL endpoint, with
// the Supabase CLI's own login token read from the macOS keychain (the same
// approach as scripts/instructor-portal.mjs). The token is never printed.
// Content is never printed either: only sizes, counts, ids and timestamps.
//
// Usage: node scripts/ops-manual.mjs --help

import { readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { validateManual, assignableTasks, describeRepeat, PARTS } from "../src/lib/opsManual/schema.js";
import { checkAssignments, assignmentsPushSql } from "./ops-manual-assignments.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PRIVATE_DIR = path.join(ROOT, "private/ops-manual");
const CONTENT_FILE = path.join(PRIVATE_DIR, "content.json");
const BACKUP_FILE = path.join(PRIVATE_DIR, "content.before-pull.json");
const ASSIGNMENTS_FILE = path.join(PRIVATE_DIR, "assignments.json");
const PROJECT_REF = "jcseaxtvsozylsbmykka";
const API = `https://api.supabase.com/v1/projects/${PROJECT_REF}/database/query`;
const DEFAULT_SLUG = "studio";
const SLUGS = new Set(["studio", "studio-dev"]);
const B64_RE = /^[A-Za-z0-9+/]*={0,2}$/;

const HELP = `Studio operations manual

  node scripts/ops-manual.mjs <command> [--slug studio|studio-dev] [--force]

Commands
  check     validate private/ops-manual/content.json against the contract, and
            private/ops-manual/assignments.json (the seed of assigned tasks)
            against the content
  status    what is live for the slug: when it changed, its size, sections and
            tasks, saved versions, and checklist runs (today, open, submitted)
  push      check, then store content.json as the live manual for the slug.
            The replaced document is kept in history (newest 50). Prints what
            changed: sections and tasks added, removed and edited.
  pull      rebuild content.json from the live manual. An existing content.json
            that differs is first copied to content.before-pull.json.
  assignments-push
            check, then store assignments.json as the slug's assignments.
            Refuses when the slug already has any (a chair may have edited
            them), unless --force is given, which replaces them all.

Options
  --slug <slug>   studio (default) or studio-dev for browser testing
  --force         assignments-push only: replace the stored assignments
  --help, -h      this text

status, push, pull and assignments-push use the Supabase CLI login from the macOS keychain
("supabase login" for the LSP account).`;

/* ------------------------------------------------------------------ *
 * args
 * ------------------------------------------------------------------ */

function fail(message, code = 1) {
  console.error(`error: ${message}`);
  process.exit(code);
}

function parseArgs(argv) {
  const args = { command: null, slug: DEFAULT_SLUG, help: false, force: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--help" || a === "-h") args.help = true;
    else if (a === "--force") args.force = true;
    else if (a === "--slug") {
      const v = argv[++i];
      if (v === undefined) fail("--slug needs a value");
      args.slug = v;
    } else if (a.startsWith("--slug=")) args.slug = a.slice("--slug=".length);
    else if (!args.command && !a.startsWith("-")) args.command = a;
    else fail(`unexpected argument "${a}". See --help.`);
  }
  if (!SLUGS.has(args.slug)) fail(`--slug must be one of: ${[...SLUGS].join(", ")}`);
  return args;
}

/* ------------------------------------------------------------------ *
 * content file
 * ------------------------------------------------------------------ */

const rel = (p) => path.relative(ROOT, p);

function loadContentFile() {
  if (!existsSync(CONTENT_FILE)) fail(`not found: ${rel(CONTENT_FILE)}`);
  try {
    return JSON.parse(readFileSync(CONTENT_FILE, "utf8"));
  } catch (e) {
    fail(`${rel(CONTENT_FILE)} is not valid JSON (${e.message})`);
  }
}

/** Sections, task groups and checklist tasks, by id. No text. */
export function outline(doc) {
  const sections = new Map();
  const tasks = new Map();
  let groups = 0;
  const byPart = Object.fromEntries(PARTS.map((p) => [p, 0]));
  for (const s of Array.isArray(doc?.sections) ? doc.sections : []) {
    if (!s || typeof s.id !== "string") continue;
    sections.set(s.id, JSON.stringify(s));
    for (const b of Array.isArray(s.blocks) ? s.blocks : []) {
      if (!b || b.type !== "tasks" || !Array.isArray(b.items)) continue;
      groups++;
      for (const t of b.items) {
        if (!t || typeof t.id !== "string") continue;
        tasks.set(t.id, JSON.stringify({ ...t, part: b.part, group: b.id }));
        if (byPart[b.part] !== undefined && t.checklist !== false && !t.remind) byPart[b.part]++;
      }
    }
  }
  return { sections, tasks, groups, byPart };
}

function loadAssignmentsFile() {
  if (!existsSync(ASSIGNMENTS_FILE)) return null;
  try {
    return JSON.parse(readFileSync(ASSIGNMENTS_FILE, "utf8"));
  } catch (e) {
    fail(`${rel(ASSIGNMENTS_FILE)} is not valid JSON (${e.message})`);
  }
}

/** Validates assignments.json against the content and prints counts. Returns the normalised list, or null when there is no file. */
function runAssignmentsCheck(doc) {
  const list = loadAssignmentsFile();
  if (!list) {
    console.log(`note  ${rel(ASSIGNMENTS_FILE)} not found: no assignment seed to check`);
    return null;
  }
  const { ok, assignments, errors } = checkAssignments(list, doc);
  for (const e of errors) console.log(`error    ${e}`);
  if (!ok) {
    console.log(`\nFAIL  ${rel(ASSIGNMENTS_FILE)}: ${errors.length} error${errors.length === 1 ? "" : "s"}`);
    process.exit(1);
  }
  const tasks = assignableTasks(doc);
  const by = { once: 0, weekly: 0, daily: 0 };
  for (const a of assignments) by[a.repeat]++;
  const used = new Set(assignments.filter((a) => a.task_id).map((a) => a.task_id));
  const custom = assignments.filter((a) => !a.task_id).length;
  const patterns = new Map();
  for (const a of assignments) patterns.set(describeRepeat(a), (patterns.get(describeRepeat(a)) || 0) + 1);
  console.log(
    `OK    ${rel(ASSIGNMENTS_FILE)}: ${assignments.length} assignments (once ${by.once}, weekly ${by.weekly}, daily ${by.daily}` +
      `${custom ? `, ${custom} custom` : ""}), ${used.size} of ${tasks.size} assignable tasks used`,
  );
  console.log(`      by repeat: ${[...patterns].map(([k, n]) => `${k} ${n}`).join("; ")}`);
  return assignments;
}

function runCheck() {
  const doc = loadContentFile();
  const { ok, errors, warnings } = validateManual(doc);
  for (const w of warnings) console.log(`warning  ${w}`);
  for (const e of errors) console.log(`error    ${e}`);
  if (!ok) {
    console.log(`\nFAIL  ${rel(CONTENT_FILE)}: ${errors.length} error${errors.length === 1 ? "" : "s"}`);
    process.exit(1);
  }
  const o = outline(doc);
  const bytes = Buffer.byteLength(JSON.stringify(doc), "utf8");
  const parts = PARTS.map((p) => `${p} ${o.byPart[p]}`).join(", ");
  console.log(
    `OK    ${rel(CONTENT_FILE)}: ${o.sections.size} sections, ${o.groups} task groups, ` +
      `${o.tasks.size} tasks (${bytes} bytes compact${warnings.length ? `, ${warnings.length} warning(s)` : ""})`,
  );
  console.log(`      checklist tasks by part: ${parts}`);
  return doc;
}

function runCheckAll() {
  const doc = runCheck();
  runAssignmentsCheck(doc);
  return doc;
}

/* ------------------------------------------------------------------ *
 * Management API (same approach as scripts/instructor-portal.mjs)
 * ------------------------------------------------------------------ */

function accessToken() {
  let raw;
  try {
    raw = execFileSync("security", ["find-generic-password", "-s", "Supabase CLI", "-w"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    fail('no Supabase CLI login found in the keychain. Run "supabase login" with the LSP account.');
  }
  const prefix = "go-keyring-base64:";
  if (raw.startsWith(prefix)) raw = Buffer.from(raw.slice(prefix.length), "base64").toString("utf8").trim();
  if (!/^sbp_[A-Za-z0-9]+$/.test(raw)) {
    fail('the keychain entry "Supabase CLI" is not a Supabase access token. Run "supabase login" with the LSP account.');
  }
  return raw;
}

function b64(text) {
  const out = Buffer.from(text, "utf8").toString("base64");
  if (!B64_RE.test(out)) fail("internal: base64 encoding produced unexpected characters");
  return out;
}

async function sql(query) {
  const token = accessToken();
  let res;
  try {
    res = await fetch(API, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ query }),
      signal: AbortSignal.timeout(30000),
    });
  } catch (e) {
    fail(`could not reach the Supabase Management API (${e.name === "TimeoutError" ? "timed out" : e.message})`);
  }
  if (res.status === 401 || res.status === 403) {
    fail(
      `the Management API refused the request (HTTP ${res.status}). The Supabase CLI is most likely ` +
        `logged in to a different account. Run "supabase login" for the LSP account and try again.`,
    );
  }
  const text = await res.text();
  if (!res.ok) {
    let message = text;
    try {
      message = JSON.parse(text).message || text;
    } catch {
      /* keep raw */
    }
    if (/studio_ops_(manual|assignments)" does not exist/.test(message)) {
      fail("the studio_ops tables are not in the database yet: apply supabase/migrations/20261206150000_studio_ops.sql first.");
    }
    fail(`Management API HTTP ${res.status}: ${String(message).slice(0, 400)}`);
  }
  try {
    return JSON.parse(text);
  } catch {
    fail("the Management API returned something that is not JSON");
  }
}

const asJson = (v) => (typeof v === "string" ? JSON.parse(v) : v);

async function fetchLive(slug) {
  const rows = await sql(`select content, updated_at from public.studio_ops_manual where slug = '${slug}';`);
  if (!Array.isArray(rows) || rows.length === 0) return null;
  return { content: asJson(rows[0].content), updatedAt: rows[0].updated_at };
}

/* ------------------------------------------------------------------ *
 * commands
 * ------------------------------------------------------------------ */

function diffLine(label, before, after) {
  const added = [...after.keys()].filter((k) => !before.has(k));
  const removed = [...before.keys()].filter((k) => !after.has(k));
  const edited = [...after.keys()].filter((k) => before.has(k) && before.get(k) !== after.get(k));
  console.log(`${label.padEnd(9)} ${before.size} -> ${after.size}  (added ${added.length}, removed ${removed.length}, edited ${edited.length})`);
  if (added.length) console.log(`  added    ${added.join(", ")}`);
  if (removed.length) console.log(`  removed  ${removed.join(", ")}`);
  if (edited.length) console.log(`  edited   ${edited.join(", ")}`);
  return { added, removed, edited };
}

async function runPush(slug) {
  const doc = runCheck();
  const json = JSON.stringify(doc);
  const enc = b64(json);
  // One statement: the CTEs see the row as it was, the upsert replaces it and
  // the history trigger files the old document. No write when nothing changed.
  const rows = await sql(`
    with prev as (
      select content, updated_at from public.studio_ops_manual where slug = '${slug}'
    ),
    up as (
      insert into public.studio_ops_manual as m (slug, content, updated_at)
      values ('${slug}', convert_from(decode('${enc}', 'base64'), 'utf8')::jsonb, now())
      on conflict (slug) do update
        set content = excluded.content, updated_at = excluded.updated_at
        where m.content is distinct from excluded.content
      returning m.updated_at
    )
    select (select content from prev) as previous,
           (select updated_at from prev) as previous_at,
           (select updated_at from up) as updated_at;`);
  const r = rows?.[0];
  if (!r) fail("push returned no row");
  const previous = r.previous == null ? null : asJson(r.previous);

  if (!r.updated_at) {
    console.log(`in step  slug=${slug}  the live manual already matches content.json (live since ${r.previous_at})`);
    return;
  }
  console.log(`pushed   slug=${slug}  updated_at=${r.updated_at}  bytes=${Buffer.byteLength(json)}`);
  if (!previous) {
    const o = outline(doc);
    console.log(`first version: ${o.sections.size} sections, ${o.tasks.size} tasks`);
    return;
  }
  const before = outline(previous);
  const after = outline(doc);
  diffLine("sections", before.sections, after.sections);
  const t = diffLine("tasks", before.tasks, after.tasks);
  if (t.removed.length) {
    console.log("note     removed task ids stay in old runs' ticks but no longer count. Never reuse them.");
  }
  console.log(`history  the replaced version (live since ${r.previous_at}) is in studio_ops_manual_history`);
}

async function runPull(slug) {
  const live = await fetchLive(slug);
  if (!live) fail(`no manual stored for slug ${slug}`);
  const body = `${JSON.stringify(live.content, null, 2)}\n`;
  mkdirSync(PRIVATE_DIR, { recursive: true });
  if (existsSync(CONTENT_FILE)) {
    const current = readFileSync(CONTENT_FILE, "utf8");
    let same = false;
    try {
      same = JSON.stringify(JSON.parse(current)) === JSON.stringify(live.content);
    } catch {
      /* unreadable working copy: back it up */
    }
    if (same) {
      console.log(`in step  slug=${slug}  content.json already matches the live manual (${live.updatedAt})`);
      return;
    }
    copyFileSync(CONTENT_FILE, BACKUP_FILE);
    console.log(`backup   ${rel(BACKUP_FILE)} (the working copy before this pull)`);
  }
  writeFileSync(CONTENT_FILE, body);
  const o = outline(live.content);
  console.log(`pulled   slug=${slug}  updated_at=${live.updatedAt}  bytes=${Buffer.byteLength(body)}`);
  console.log(`wrote    ${rel(CONTENT_FILE)}: ${o.sections.size} sections, ${o.tasks.size} tasks`);
}

async function runAssignmentsPush(slug, force) {
  const doc = runCheck();
  const assignments = runAssignmentsCheck(doc);
  if (!assignments) fail(`not found: ${rel(ASSIGNMENTS_FILE)}`);
  const existing = await sql(`select count(*)::int as n from public.studio_ops_assignments where slug = '${slug}';`);
  const stored = Number(existing?.[0]?.n || 0);
  if (stored && !force) {
    fail(`slug ${slug} already has ${stored} assignments. They may hold a chair's edits. Run again with --force to replace them.`);
  }
  const rows = await sql(assignmentsPushSql(slug, assignments, force));
  const r = rows?.[0] || {};
  if (!r.inserted && assignments.length) fail(`nothing was stored for ${slug} (it gained assignments meanwhile?). Nothing changed.`);
  console.log(
    `pushed   slug=${slug}  assignments: ${r.inserted} (once ${r.once}, weekly ${r.weekly}, daily ${r.daily})` +
      `${r.deleted ? `  (replaced ${r.deleted} stored ones)` : ""}`,
  );
}

async function runStatus(slug) {
  const q = `'${slug}'`;
  const rows = await sql(`
    select
      (select updated_at from public.studio_ops_manual where slug = ${q}) as updated_at,
      (select octet_length(content::text) from public.studio_ops_manual where slug = ${q}) as bytes,
      (select content from public.studio_ops_manual where slug = ${q}) as content,
      (select count(*) from public.studio_ops_manual_history where slug = ${q}) as versions,
      (select count(*) from public.studio_ops_runs
         where slug = ${q} and shift_date = (now() at time zone 'America/Chicago')::date) as runs_today,
      (select count(*) from public.studio_ops_runs
         where slug = ${q} and submitted_at is null and started_at > now() - interval '20 hours') as runs_open,
      (select count(*) from public.studio_ops_runs
         where slug = ${q} and submitted_at > now() - interval '7 days') as submitted_7d,
      (select max(submitted_at) from public.studio_ops_runs where slug = ${q}) as last_submitted;`);
  const s = rows?.[0];
  if (!s) fail("status returned no row");
  console.log(`slug                 ${slug}`);
  if (!s.updated_at) {
    console.log("manual stored        no (push to create it)");
  } else {
    const o = outline(asJson(s.content));
    console.log(`manual stored        yes (${s.updated_at}, ${s.bytes} bytes)`);
    console.log(`sections, tasks      ${o.sections.size}, ${o.tasks.size}`);
  }
  console.log(`saved versions       ${s.versions}`);
  console.log(`runs started today   ${s.runs_today}`);
  console.log(`runs open (< 20 h)   ${s.runs_open}`);
  console.log(`submitted, 7 days    ${s.submitted_7d}${s.last_submitted ? `  (last ${s.last_submitted})` : ""}`);
}

/* ------------------------------------------------------------------ *
 * main
 * ------------------------------------------------------------------ */

const args = parseArgs(process.argv.slice(2));
if (args.help || !args.command) {
  console.log(HELP);
  process.exit(args.help ? 0 : 1);
}

switch (args.command) {
  case "check":
    runCheckAll();
    break;
  case "status":
    await runStatus(args.slug);
    break;
  case "push":
    await runPush(args.slug);
    break;
  case "pull":
    await runPull(args.slug);
    break;
  case "assignments-push":
    await runAssignmentsPush(args.slug, args.force);
    break;
  default:
    fail(`unknown command "${args.command}". See --help.`);
}
