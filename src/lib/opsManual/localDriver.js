// Studio operations manual: a stand-in for every studio_ops RPC, for
// `astro dev` with ?local=1 (see remote.js, which only ever builds it under
// import.meta.env.DEV).
//
// It looks like a Supabase client (an rpc(name, args) that returns an object
// with abortSignal(), and is also awaitable directly), reads the manual
// through `loadContent` and the seed assignments through `loadAssignments`
// (the gitignored working copies), and keeps runs and assignment edits in `storage`
// (localStorage). Its answers follow
// supabase/migrations/20261206150000_studio_ops.sql: same reasons, same
// shapes, same clamping of tick times, same snapshot, assigned record and
// counts on submit. Tests hold the two to the same cases.
//
// The time clock is faked: two invented coordinators (LOCAL_PUNCHES) are
// always on shift, clocked in 3 and 2 hours before "now", and they are the
// time clock's employees unless `employees` says otherwise. Every caller holds
// both dashboard modules unless `modules` says otherwise. With `practice`
// (the ?local=1 preview) the seed gets one invented task for Test Beto M.
// only (PRACTICE_PERSONAL), so the preview shows a person's task.
//
// From migration 20261208160000 (README "Mid-shift saves from the iPad",
// "iPad editors", "Change log"): studio_ops_kiosk_tick and the iPad's own
// ticks (`kiosk_ticks`), the change log (studio_ops_assign_history) and the
// iPad editors list. Gaps, on purpose:
//   - The change log and the editors list live in memory only (this driver
//     instance), so a reload of ?local=1 starts them empty.
//   - Callers are modelled by `modules` as before: the assignment RPCs that
//     existed already still need `studio_ops` here (the server also lets a
//     `time_clock`-only caller in, with a badge), so `badge-required` is never
//     answered locally. A badge that is sent is checked as the server checks
//     it: an employee's tag is `rfid_tag` in `employees` (the fake coordinators
//     read off the punches have none, so any badge sent to them is
//     `not-editor`).
//   - There is no assign_override or assign_library here.
//
// Not a security boundary: tokens sit in localStorage next to the runs.

import {
  ID_RE, PART_SCOPES, PICKABLE_PARTS, LIMITS, checklistFrom,
  validateAssignment, resolveAssignments, assignedFor, forEmployee, snapshotTicks, ASSIGN_LIMITS,
} from "./schema.js";

export const SLUG_RE = /^[a-z0-9-]{3,40}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TOKEN_RE = /^[0-9a-f]{64}$/;
// The same pattern the server accepts before it tries to read a tick time.
const ISO_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,6})?)?(Z|[+-]\d{2}(:?\d{2})?)$/;
const FUTURE_SLACK_MS = 5 * 60 * 1000;
const STALE_MS = 20 * 60 * 60 * 1000;
const WRITE_STALE_MS = 36 * 60 * 60 * 1000;
const HANDOFF_MS = 4 * 24 * 60 * 60 * 1000;
// Starts without a punch per slug and Chicago day; linked starts are exempt.
const BUSY_RUNS_PER_DAY = 150;
// A stored tick value as every write leaves it: UTC with milliseconds.
const STORED_TICK_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const ON_SHIFT_MS = 18 * 60 * 60 * 1000;
const FOLLOW_MAX_DAYS = 120;

/**
 * The fake time clock: invented coordinators, fixed punch ids. hoursAgo is
 * when they clocked in, counted back from the driver's now().
 */
export const LOCAL_PUNCHES = Object.freeze([
  Object.freeze({
    id: "0000a001-0000-4000-8000-000000000001",
    employee_id: "0000b001-0000-4000-8000-000000000001",
    first_name: "Test Ana",
    last_name: "Rivera",
    shift_role: "coordinator",
    hoursAgo: 3,
  }),
  Object.freeze({
    id: "0000a002-0000-4000-8000-000000000002",
    employee_id: "0000b002-0000-4000-8000-000000000002",
    first_name: "Test Beto",
    last_name: "Mora",
    shift_role: "coordinator",
    hoursAgo: 2,
  }),
]);

/** The practice preview's one task for one person (invented wording). */
export const PRACTICE_PERSONAL = Object.freeze({
  id: "00000000-5eed-4000-8000-000000000900",
  text: "Practice task: check the lost and found shelf",
  repeat: "daily",
  note: "Only Test Beto sees this one",
  employee_id: LOCAL_PUNCHES[1].employee_id,
});

const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

/** { assignment id: employee id } for every person's assignment in a list of stored rows. */
function personMap(rows) {
  const map = new Map();
  for (const a of Array.isArray(rows) ? rows : []) {
    if (isObj(a) && typeof a.id === "string" && typeof a.employee_id === "string") map.set(a.id, a.employee_id.toLowerCase());
  }
  return map;
}

/** Is a tick on `key` by run `r` someone else's tick on a person's task? */
function foreignTick(persons, key, r) {
  if (!persons || !persons.has(key)) return false;
  return persons.get(key) !== (typeof r?.employee_id === "string" ? r.employee_id.toLowerCase() : null);
}

/* ------------------------------------------------------------------ *
 * Chicago calendar (the server decides with America/Chicago too)
 * ------------------------------------------------------------------ */

const chicagoFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Chicago",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** "YYYY-MM-DD" in Chicago for a Date (or ms). */
export function chicagoDate(when) {
  const parts = {};
  for (const p of chicagoFmt.formatToParts(new Date(when))) parts[p.type] = p.value;
  return `${parts.year}-${parts.month}-${parts.day}`;
}

/** The Monday on or before a "YYYY-MM-DD" date. */
export function weekStartOf(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const utc = Date.UTC(y, m - 1, d);
  const dow = new Date(utc).getUTCDay(); // 0 = Sunday
  const back = (dow + 6) % 7;
  return new Date(utc - back * 86400000).toISOString().slice(0, 10);
}

function addDays(dateStr, n) {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d) + n * 86400000).toISOString().slice(0, 10);
}

/** A tick value as the server stores it: ISO, UTC, milliseconds, "Z". */
export function normalizeTick(value, nowMs) {
  const now = new Date(nowMs).toISOString();
  if (typeof value !== "string" || !ISO_RE.test(value)) return now;
  const t = Date.parse(value);
  if (!Number.isFinite(t) || t > nowMs + FUTURE_SLACK_MS) return now;
  return new Date(t).toISOString();
}

/* ------------------------------------------------------------------ *
 * shared checks (mirroring the SQL)
 * ------------------------------------------------------------------ */

/** null when the parts are bad, else a sorted, de-duplicated array. */
export function cleanParts(parts) {
  if (parts === null || parts === undefined) return [];
  if (!Array.isArray(parts)) return null;
  const out = new Set();
  for (const p of parts) {
    if (!PICKABLE_PARTS.includes(p)) return null;
    out.add(p);
  }
  return PICKABLE_PARTS.filter((p) => out.has(p));
}

/** null when the ticks are bad, else the normalised ticks object. */
export function cleanTicks(ticks, nowMs) {
  if (!isObj(ticks)) return null;
  const keys = Object.keys(ticks);
  if (keys.length > LIMITS.tasks) return null;
  const out = {};
  for (const k of keys) {
    if (!ID_RE.test(k)) return null;
    out[k] = normalizeTick(ticks[k], nowMs);
  }
  return out;
}

export function cleanNote(note) {
  if (typeof note !== "string") return null;
  const t = note.trim().slice(0, LIMITS.note).trim();
  return t === "" ? null : t;
}

/** "Ana R." (first name, last initial), at most 40 characters; "Coordinator" when empty. */
export function shortName(first, last) {
  const f = String(first ?? "").trim();
  const l = String(last ?? "").trim();
  const name = [f, l ? `${l[0].toUpperCase()}.` : ""].filter(Boolean).join(" ");
  return (name || "Coordinator").slice(0, 40);
}

/** "Ana Rivera", or null. */
export function fullName(first, last) {
  const name = [String(first ?? "").trim(), String(last ?? "").trim()].filter(Boolean).join(" ");
  return name ? name.slice(0, 120) : null;
}

/** ISO weekday, 1 = Monday ... 7 = Sunday, of a "YYYY-MM-DD" date. */
export function isoWeekday(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return dow === 0 ? 7 : dow;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
function validDate(value) {
  if (typeof value !== "string" || !DATE_RE.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}

function randomHex(bytes) {
  const buf = new Uint8Array(bytes);
  globalThis.crypto.getRandomValues(buf);
  return Array.from(buf, (b) => b.toString(16).padStart(2, "0")).join("");
}

function randomUuid() {
  if (typeof globalThis.crypto?.randomUUID === "function") return globalThis.crypto.randomUUID();
  const h = randomHex(16);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

/* ------------------------------------------------------------------ *
 * board and snapshot
 * ------------------------------------------------------------------ */

/**
 * Latest tick per task in [fromDate, toDate] (Chicago dates), skipping one run.
 * Like the server, reads only runs whose shift_date is from 3 days before the
 * window to 1 day after it, and only tick values in the stored shape. With
 * `persons` (personMap), a tick on a person's task counts only from that
 * person's run.
 */
function latestTicks(runs, fromDate, toDate, skipRunId, persons = null) {
  const best = new Map();
  const lo = addDays(fromDate, -3);
  const hi = addDays(toDate, 1);
  for (const r of runs) {
    if (r.id === skipRunId || !isObj(r.ticks)) continue;
    if (typeof r.shift_date === "string" && (r.shift_date < lo || r.shift_date > hi)) continue;
    for (const [taskId, at] of Object.entries(r.ticks)) {
      if (typeof at !== "string" || !STORED_TICK_RE.test(at)) continue;
      if (foreignTick(persons, taskId, r)) continue;
      const t = Date.parse(at);
      if (!Number.isFinite(t) || new Date(t).toISOString() !== at) continue;
      const day = chicagoDate(t);
      if (day < fromDate || day > toDate) continue;
      const prev = best.get(taskId);
      if (!prev || t > prev.t) best.set(taskId, { t, task_id: taskId, name: r.coordinator_name, at });
    }
  }
  return [...best.values()]
    .sort((a, b) => (a.task_id < b.task_id ? -1 : a.task_id > b.task_id ? 1 : 0))
    .map(({ task_id, name, at }) => ({ task_id, name, at }));
}

/** The submit snapshot: see the README ("submit"). The day and week are the run's shift_date's. */
export function buildSnapshot(content, run, otherRuns, nowMs, persons = null) {
  const today = typeof run.shift_date === "string" ? run.shift_date : chicagoDate(nowMs);
  const weekStart = weekStartOf(today);
  const windows = {
    day: new Map(latestTicks(otherRuns, today, today, run.id, persons).map((e) => [e.task_id, e])),
    week: new Map(latestTicks(otherRuns, weekStart, addDays(weekStart, 6), run.id, persons).map((e) => [e.task_id, e])),
  };
  const snapshot = [];
  for (const part of checklistFrom(content, run.parts)) {
    const scope = PART_SCOPES[part.part];
    for (const g of part.groups) {
      for (const t of g.tasks) {
        if (t.remind) continue;
        let doneAt = isObj(run.ticks) && typeof run.ticks[t.id] === "string" ? run.ticks[t.id] : null;
        let doneBy = null;
        if (!doneAt && (scope === "day" || scope === "week")) {
          const e = windows[scope].get(t.id);
          if (e) {
            doneAt = e.at;
            doneBy = e.name;
          }
        }
        snapshot.push({
          part: part.part,
          group_id: g.id,
          group_title: g.title,
          task_id: t.id,
          text: t.text,
          lead: t.lead,
          done_at: doneAt,
          done_by: doneBy,
        });
      }
    }
  }
  return snapshot;
}

/**
 * The assigned record a submit writes (README "submit"): one entry per
 * applicable assigned item for the run's shift date that is for anyone or for
 * the run's employee. Own tick first; for day (week) scope the latest tick by
 * another run on that date (in that week).
 */
export function buildAssignedRecord(assigned, run, runs, persons = null) {
  const date = run.shift_date;
  const weekStart = weekStartOf(date);
  const windows = {
    day: new Map(latestTicks(runs, date, date, run.id, persons).map((e) => [e.task_id, e])),
    week: new Map(latestTicks(runs, weekStart, addDays(weekStart, 6), run.id, persons).map((e) => [e.task_id, e])),
  };
  return forEmployee(assignedFor(assigned, run.parts), run.employee_id).map((a) => {
    let doneAt = isObj(run.ticks) && typeof run.ticks[a.key] === "string" ? run.ticks[a.key] : null;
    let doneBy = null;
    if (!doneAt && (a.scope === "day" || a.scope === "week")) {
      const e = windows[a.scope].get(a.key);
      if (e) {
        doneAt = e.at;
        doneBy = e.name;
      }
    }
    return {
      key: a.key, assignment_id: a.assignment_id ?? null, task_id: a.task_id, text: a.text, note: a.note,
      time: a.time ?? null, when: a.when ?? null, part: a.part, done_at: doneAt, done_by: doneBy,
      employee_id: a.employee_id ?? null,
    };
  });
}

/** Latest tick per assigned key by any run: [ { key, name, at } ] in assigned order. */
export function assignedDone(runs, date, assigned, persons = null) {
  const weekStart = weekStartOf(date);
  const day = new Map(latestTicks(runs, date, date, null, persons).map((e) => [e.task_id, e]));
  const week = new Map(latestTicks(runs, weekStart, addDays(weekStart, 6), null, persons).map((e) => [e.task_id, e]));
  const out = [];
  for (const a of assigned) {
    const e = (a.scope === "week" ? week : day).get(a.key);
    if (e) out.push({ key: a.key, name: e.name, at: e.at });
  }
  return out;
}

/* ------------------------------------------------------------------ *
 * the driver
 * ------------------------------------------------------------------ */

/** The id a seed assignment gets: fixed, so ticks on it survive a reload. */
export const seedAssignmentId = (i) => `00000000-5eed-4000-8000-${String(i).padStart(12, "0")}`;

/** created_at as the server writes it: UTC, microseconds, "Z" (sorts as text). */
const createdAt = (ms) => new Date(ms).toISOString().replace(/\.(\d{3})Z$/, ".$1000Z");

/** The stamp of a change to a row: now, and at least 2 ms after the row's last stamp. */
function stampAfter(ms, prev) {
  const before = typeof prev === "string" ? Date.parse(prev) : NaN;
  return createdAt(Number.isFinite(before) ? Math.max(ms, before + 2) : ms);
}

/**
 * `if_updated_at` of a save: { has: false } when absent or null, { has: true,
 * ms } for a timestamp string, { bad: true } for anything else.
 */
function readIfUpdatedAt(a) {
  if (!a || typeof a !== "object" || Array.isArray(a) || !("if_updated_at" in a) || a.if_updated_at === null) return { has: false };
  const v = a.if_updated_at;
  const ms = typeof v === "string" && /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(v) ? Date.parse(v) : NaN;
  return Number.isFinite(ms) ? { has: true, ms } : { bad: true };
}

/** Whether a row's stamp is the one the caller loaded (to the millisecond). */
const sameStamp = (stored, ms) => typeof stored === "string" && Math.abs(Date.parse(stored) - ms) < 1;

/** JSON with keys in order, to tell whether two rows hold the same values. */
function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (isObj(value)) return `{${Object.keys(value).sort().map((k) => `${JSON.stringify(k)}:${canonical(value[k])}`).join(",")}}`;
  return JSON.stringify(value ?? null);
}

/** The text of a manual task as the manual has it now (first occurrence), or null. */
function manualTaskText(doc, id) {
  for (const s of isObj(doc) && Array.isArray(doc.sections) ? doc.sections : []) {
    for (const b of Array.isArray(s?.blocks) ? s.blocks : []) {
      if (b?.type !== "tasks" || !Array.isArray(b.items)) continue;
      for (const t of b.items) if (t?.id === id && typeof t.text === "string") return t.text;
    }
  }
  return null;
}

/**
 * @param {{ loadContent: (slug: string) => Promise<object|null>,
 *           loadAssignments?: (slug: string) => Promise<object[]|null>,
 *           storage: Storage|null,
 *           now?: () => number,
 *           punches?: object[],
 *           employees?: object[],
 *           modules?: string[],
 *           practice?: boolean }} opts
 *   loadAssignments answers the seed file (a list of assignments without ids);
 *   until the first edit of a slug its seed rows stand in, with fixed ids.
 *   punches replaces LOCAL_PUNCHES: { id, employee_id, first_name, last_name,
 *   shift_role, hoursAgo | clock_in_at, clock_out_at?, deleted? }.
 *   employees replaces the employees read off the punches (each a
 *   coordinator): { id, first_name, last_name, profile_role, is_active?, deleted? }.
 *   practice adds PRACTICE_PERSONAL to the seed when its employee exists.
 */
export function createLocalDriver({
  loadContent,
  loadAssignments = async () => null,
  storage,
  now = () => Date.now(),
  punches = LOCAL_PUNCHES,
  employees = null,
  modules = ["studio_ops", "time_clock"],
  practice = false,
}) {
  // Every slug's runs under one key, so a run id resolves without its slug,
  // as it does in the table.
  const STATE_KEY = "lsp.opsManual.local.runs";
  const ASSIGN_KEY = "lsp.opsManual.local.assignments";
  const memory = { [STATE_KEY]: "[]", [ASSIGN_KEY]: "{}" }; // used when storage is missing or throws

  function readKey(key, fallback) {
    let raw = memory[key];
    try {
      if (storage) raw = storage.getItem(key) ?? fallback;
    } catch {
      raw = memory[key];
    }
    try {
      return JSON.parse(raw || fallback);
    } catch {
      return JSON.parse(fallback);
    }
  }

  function writeKey(key, value) {
    memory[key] = JSON.stringify(value);
    try {
      storage?.setItem(key, memory[key]);
    } catch {
      /* memory copy holds it for this page */
    }
  }

  function readAll() {
    const v = readKey(STATE_KEY, "[]");
    return Array.isArray(v) ? v.filter(isObj) : [];
  }
  const writeAll = (runs) => writeKey(STATE_KEY, runs);
  const readRuns = (slug) => readAll().filter((r) => r.slug === slug);

  function readStored() {
    const v = readKey(ASSIGN_KEY, "{}");
    return isObj(v) ? v : {};
  }
  const writeStored = (map) => writeKey(ASSIGN_KEY, map);

  function findRun(runId, token) {
    if (typeof runId !== "string" || !UUID_RE.test(runId)) return null;
    if (typeof token !== "string" || !TOKEN_RE.test(token)) return null;
    const all = readAll();
    const i = all.findIndex((r) => r.id === runId.toLowerCase());
    if (i < 0 || all[i].token !== token) return null;
    return { all, run: all[i] };
  }

  async function manual(slug) {
    if (typeof slug !== "string" || !SLUG_RE.test(slug.trim())) return null;
    try {
      const doc = await loadContent(slug.trim());
      return isObj(doc) ? doc : null;
    } catch {
      return null;
    }
  }

  /** The fake time clock's employees: `employees`, else one coordinator per punch's employee. */
  function clockEmployees() {
    if (Array.isArray(employees)) {
      return employees.filter(isObj).map((e) => ({
        ...e,
        id: String(e.id).toLowerCase(),
        profile_role: e.profile_role ?? "coordinator",
        is_active: e.is_active !== false,
        deleted: e.deleted === true,
      }));
    }
    const out = new Map();
    for (const p of Array.isArray(punches) ? punches : []) {
      if (!isObj(p) || typeof p.employee_id !== "string" || out.has(p.employee_id.toLowerCase())) continue;
      out.set(p.employee_id.toLowerCase(), {
        id: p.employee_id.toLowerCase(), first_name: p.first_name, last_name: p.last_name,
        profile_role: "coordinator", is_active: true, deleted: false,
      });
    }
    return [...out.values()];
  }

  const employeeById = (id) => clockEmployees().find((e) => e.id === String(id ?? "").toLowerCase()) || null;
  const isCoordinator = (e) => !!e && !e.deleted && (e.profile_role === "coordinator" || e.profile_role === "both");

  /** A stored row as the RPCs answer it: plus employee_name (the full name, whatever the role is now). */
  function rowOut(row) {
    const e = typeof row.employee_id === "string" ? employeeById(row.employee_id) : null;
    return { ...row, employee_id: row.employee_id ?? null, employee_name: e ? fullName(e.first_name, e.last_name) : null };
  }

  /** The seed file as stored rows: fixed ids and created_at, checked like a save. */
  async function seedRows(slug, doc) {
    let file = null;
    try {
      file = await loadAssignments(slug);
    } catch {
      file = null;
    }
    const rows = [];
    (Array.isArray(file) ? file : []).forEach((a, i) => {
      const v = validateAssignment(a, doc);
      if (!v.ok || rows.length >= ASSIGN_LIMITS.perSlug) return;
      rows.push({
        ...v.assignment,
        id: seedAssignmentId(i + 1),
        created_at: `2026-01-01T00:00:00.${String(i + 1).padStart(6, "0")}Z`,
        updated_at: null,
        updated_by_name: "seed",
      });
    });
    if (practice && rows.length < ASSIGN_LIMITS.perSlug && employeeById(PRACTICE_PERSONAL.employee_id)) {
      const v = validateAssignment(PRACTICE_PERSONAL, doc);
      if (v.ok) {
        rows.push({ ...v.assignment, id: PRACTICE_PERSONAL.id, created_at: "2026-01-01T00:00:00.000900Z", updated_at: null, updated_by_name: "seed" });
      }
    }
    return rows;
  }

  /** A slug's assignments, oldest first: the local edits once there are any, else the seed. */
  async function assignmentsOf(slug, doc) {
    const stored = readStored()[slug];
    const rows = Array.isArray(stored) ? stored.filter(isObj) : await seedRows(slug, doc);
    return [...rows].sort((a, b) => (a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  }

  async function assignedOn(slug, date) {
    const doc = await manual(slug);
    return resolveAssignments(doc || {}, await assignmentsOf(slug, doc || {}), date);
  }

  /** The fake time clock's punches with absolute times. */
  function clockPunches() {
    const nowMs = now();
    return (Array.isArray(punches) ? punches : []).map((p) => ({
      ...p,
      clock_in_at: p.clock_in_at ?? new Date(nowMs - (p.hoursAgo ?? 1) * 3600000).toISOString(),
      clock_out_at: p.clock_out_at ?? null,
      shift_role: p.shift_role ?? "coordinator",
      deleted: p.deleted === true,
    }));
  }

  const fail = (reason) => ({ ok: false, reason });
  const can = (module) => modules.includes(module);
  // assign_history and editor_check: either module (app_private.studio_ops_can_assign).
  const canAssign = () => can("studio_ops") || can("time_clock");

  /* ---------------- iPad editors and the change log (memory only) ---------------- */

  const editorsOf = new Map(); // slug -> Map(employee id -> { added_at, added_by_name })
  const changeLog = []; // { id, slug, op, at, via, by, before, after }
  let logSeq = 0;

  /** The editor a badge belongs to: exactly one not-deleted employee with that tag, active, on the list. */
  function badgeEditor(slug, badge) {
    const tag = typeof badge === "string" ? badge.trim() : "";
    if (!tag) return null;
    const all = clockEmployees().filter((e) => !e.deleted && typeof e.rfid_tag === "string" && e.rfid_tag === tag);
    if (all.length !== 1 || !all[0].is_active) return null;
    if (!editorsOf.get(slug)?.has(all[0].id)) return null;
    return { id: all[0].id, name: fullName(all[0].first_name, all[0].last_name) || "Someone" };
  }

  /**
   * README "Badge to save", for a caller already let in: no badge is fine (it
   * holds studio_ops); a badge must be an editor's. Answers { editor } or a fail.
   */
  async function writeGate(p_slug, p_badge) {
    if (typeof p_badge !== "string" || p_badge.trim() === "") return { editor: null };
    if (!(await manual(p_slug))) return fail("no-manual");
    const editor = badgeEditor(String(p_slug).trim(), p_badge);
    return editor ? { editor } : fail("not-editor");
  }

  /** A row as the log keeps it: as answered, without updated_at and updated_by_name. */
  function logRow(row) {
    if (!row) return null;
    const { updated_at, updated_by_name, ...rest } = rowOut(row);
    return rest;
  }

  /** Files one change, as the server's trigger does; an update that changes nothing is not filed. */
  function logChange(slug, op, before, after, editor) {
    const b = logRow(before);
    const a = logRow(after);
    if (op === "update" && canonical(b) === canonical(a)) return;
    changeLog.push({
      id: ++logSeq,
      slug,
      op,
      at: new Date(now()).toISOString(),
      via: editor ? "kiosk" : "web",
      by: editor ? editor.name : "Local preview",
      before: b,
      after: a,
    });
  }

  /** The slug's editors and the people who could be made one, as studio_ops_editors_list answers. */
  function editorsAnswer(slug) {
    const byName = (x, y) => {
      const a = x.name.toLowerCase();
      const b = y.name.toLowerCase();
      return a < b ? -1 : a > b ? 1 : x.id < y.id ? -1 : x.id > y.id ? 1 : 0;
    };
    const list = editorsOf.get(slug) || new Map();
    const staff = clockEmployees().filter((e) => !e.deleted);
    const editors = staff
      .filter((e) => list.has(e.id))
      .map((e) => ({ id: e.id, name: fullName(e.first_name, e.last_name) || "Someone", ...list.get(e.id) }))
      .sort(byName);
    const people = staff
      .filter((e) => e.is_active)
      .map((e) => ({ id: e.id, name: fullName(e.first_name, e.last_name) || "Someone" }))
      .sort(byName);
    return { ok: true, editors, people };
  }

  function newRun(fields, nowMs) {
    const at = new Date(nowMs).toISOString();
    return {
      id: randomUuid().toLowerCase(),
      token: null,
      slug: fields.slug,
      shift_date: fields.shift_date,
      coordinator_name: fields.coordinator_name,
      parts: fields.parts,
      ticks: {},
      handoff_note: null,
      staff_note: null,
      skip_note: null,
      started_at: at,
      updated_at: at,
      submitted_at: null,
      snapshot: null,
      done_count: null,
      task_count: null,
      employee_id: fields.employee_id ?? null,
      punch_id: fields.punch_id ?? null,
      employee_name: fields.employee_name ?? null,
      source: fields.source ?? "web",
      assigned: null,
      assigned_count: null,
      assigned_done: null,
    };
  }

  /** Stamps submitted_at and writes snapshot, assigned record and counts. */
  async function finish(r, all, nowMs) {
    const doc = await manual(r.slug);
    const slugRuns = all.filter((x) => x.slug === r.slug);
    const list = await assignedOn(r.slug, r.shift_date);
    const persons = personMap(await assignmentsOf(r.slug, doc || {}));
    // An assigned manual task ticked under its assignment key counts for the
    // task too, when the item is for this run's coordinator.
    const credited = { ...r, ticks: snapshotTicks(r.ticks, forEmployee(assignedFor(list, r.parts), r.employee_id)) };
    const snapshot = buildSnapshot(doc || {}, credited, slugRuns, nowMs, persons);
    const assigned = buildAssignedRecord(list, r, slugRuns, persons);
    const at = new Date(nowMs).toISOString();
    Object.assign(r, {
      snapshot,
      task_count: snapshot.length,
      done_count: snapshot.filter((x) => x.done_at).length,
      assigned,
      assigned_count: assigned.length,
      assigned_done: assigned.filter((x) => x.done_at).length,
      submitted_at: at,
      updated_at: at,
    });
  }

  const handlers = {
    async studio_ops_manual_get({ p_slug }) {
      const doc = await manual(p_slug);
      if (!doc) return fail("no-manual");
      return { ok: true, content: doc, content_updated_at: null };
    },

    async studio_ops_board({ p_slug }) {
      const doc = await manual(p_slug);
      if (!doc) return fail("no-manual");
      const slug = p_slug.trim();
      const nowMs = now();
      const today = chicagoDate(nowMs);
      const weekStart = weekStartOf(today);
      const runs = readRuns(slug);
      const handoff = runs
        .filter((r) => r.submitted_at && r.handoff_note && Date.parse(r.submitted_at) > nowMs - HANDOFF_MS)
        .sort((a, b) => Date.parse(b.submitted_at) - Date.parse(a.submitted_at))
        .slice(0, 3)
        .map((r) => ({ name: r.coordinator_name, note: r.handoff_note, submitted_at: r.submitted_at }));
      const signedOff = new Set(runs.filter((r) => r.punch_id && r.submitted_at).map((r) => r.punch_id));
      const open = clockPunches()
        .filter(
          (p) =>
            p.shift_role === "coordinator" &&
            !p.clock_out_at &&
            !p.deleted &&
            Date.parse(p.clock_in_at) > nowMs - ON_SHIFT_MS &&
            !signedOff.has(p.id),
        )
        .sort((a, b) => Date.parse(a.clock_in_at) - Date.parse(b.clock_in_at))
        .map((p) => ({ punch_id: p.id, employee_id: String(p.employee_id ?? "").toLowerCase(), name: shortName(p.first_name, p.last_name) }));
      const persons = personMap(await assignmentsOf(slug, doc));
      // A person's item only while they are clocked in; the employee id stays here.
      const assigned = [];
      for (const { employee_id: emp, ...item } of await assignedOn(slug, today)) {
        if (typeof emp !== "string") {
          assigned.push({ ...item, for_name: null, for_punches: null });
          continue;
        }
        const mine = open.filter((p) => p.employee_id === emp);
        if (mine.length) assigned.push({ ...item, for_name: mine[0].name, for_punches: mine.map((p) => p.punch_id) });
      }
      return {
        ok: true,
        today,
        week_start: weekStart,
        day: latestTicks(runs, today, today, null, persons),
        week: latestTicks(runs, weekStart, addDays(weekStart, 6), null, persons),
        handoff,
        assigned,
        on_shift: open.map((p) => ({ punch_id: p.punch_id, name: p.name })),
      };
    },

    async studio_ops_run_start({ p_slug, p_name, p_parts, p_punch_id }) {
      const doc = await manual(p_slug);
      if (!doc) return fail("no-manual");
      const slug = p_slug.trim();
      const parts = cleanParts(p_parts);
      if (!parts) return fail("bad-parts");
      const nowMs = now();
      const today = chicagoDate(nowMs);
      const all = readAll();
      let fields = { slug, shift_date: today, parts, source: "web" };

      if (p_punch_id !== undefined && p_punch_id !== null) {
        const punch = clockPunches().find(
          (p) => p.id === String(p_punch_id).toLowerCase() && p.shift_role === "coordinator" && !p.clock_out_at && !p.deleted,
        );
        if (!punch) return fail("bad-punch");
        // One run per punch; its token is never handed out again.
        const existing = all.find((r) => r.slug === slug && r.punch_id === punch.id);
        if (existing && (existing.submitted_at || existing.token)) return fail(existing.submitted_at ? "signed-off" : "in-use");
        if (existing) {
          // The iPad made this run (a mid-shift save) and no phone holds it
          // yet: this phone takes it over, the iPad's ticks kept.
          Object.assign(existing, { parts, updated_at: new Date(nowMs).toISOString(), token: randomHex(32) });
          writeAll(all);
          return { ok: true, run_id: existing.id, token: existing.token, shift_date: existing.shift_date, started_at: existing.started_at };
        }
        fields = {
          ...fields,
          shift_date: chicagoDate(Date.parse(punch.clock_in_at)),
          coordinator_name: shortName(punch.first_name, punch.last_name),
          employee_name: fullName(punch.first_name, punch.last_name),
          employee_id: punch.employee_id,
          punch_id: punch.id,
        };
      } else {
        const name = typeof p_name === "string" ? p_name.trim() : "";
        if (name.length < 1 || name.length > LIMITS.name) return fail("bad-name");
        fields.coordinator_name = name;
        if (all.filter((r) => r.slug === slug && r.shift_date === today && !r.punch_id).length >= BUSY_RUNS_PER_DAY) return fail("busy");
      }

      const run = newRun(fields, nowMs);
      run.token = randomHex(32);
      all.push(run);
      writeAll(all);
      return { ok: true, run_id: run.id, token: run.token, shift_date: run.shift_date, started_at: run.started_at };
    },

    async studio_ops_run_save(args) {
      return save(args, false);
    },

    async studio_ops_run_submit(args) {
      return save(args, true);
    },

    async studio_ops_run_resume({ p_run_id, p_token }) {
      const found = findRun(p_run_id, p_token);
      if (!found) return fail("not-found");
      const r = found.run;
      if (r.submitted_at) return fail("submitted");
      if (Date.parse(r.started_at) < now() - STALE_MS) return fail("stale");
      return {
        ok: true,
        run: {
          run_id: r.id,
          name: r.coordinator_name,
          parts: r.parts,
          ticks: r.ticks,
          handoff_note: r.handoff_note,
          staff_note: r.staff_note,
          skip_note: r.skip_note ?? null,
          linked: !!r.punch_id,
          shift_date: r.shift_date,
          started_at: r.started_at,
        },
      };
    },

    /* ---------------- dashboard (module studio_ops) ---------------- */

    async studio_ops_assign_list({ p_slug, p_from, p_to }) {
      if (!can("studio_ops")) return fail("forbidden");
      const doc = await manual(p_slug);
      if (!doc) return fail("no-manual");
      if (!validDate(p_from) || !validDate(p_to) || p_from > p_to) return fail("bad-range");
      if ((Date.parse(p_to) - Date.parse(p_from)) / 86400000 >= ASSIGN_LIMITS.rangeDays) return fail("bad-range");
      const slug = p_slug.trim();
      const rows = await assignmentsOf(slug, doc);
      const runs = readRuns(slug);
      const persons = personMap(rows);
      const days = {};
      for (let d = p_from; d <= p_to; d = addDays(d, 1)) {
        const done = new Map(latestTicks(runs, d, d, null, persons).map((e) => [e.task_id, e]));
        days[d] = resolveAssignments(doc, rows, d).map((a) => {
          const e = done.get(a.key);
          return { ...a, done: e ? { name: e.name, at: e.at } : null };
        });
      }
      const coordinators = clockEmployees()
        .filter((e) => isCoordinator(e) && e.is_active)
        .map((e) => ({ id: e.id, name: fullName(e.first_name, e.last_name) || "Coordinator" }))
        .sort((a, b) => {
          const x = a.name.toLowerCase();
          const y = b.name.toLowerCase();
          return x < y ? -1 : x > y ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
        });
      return { ok: true, today: chicagoDate(now()), assignments: rows.map(rowOut), days, coordinators };
    },

    async studio_ops_assign_save({ p_slug, p_assignment, p_badge }) {
      if (!can("studio_ops")) return fail("forbidden");
      const gate = await writeGate(p_slug, p_badge);
      if (gate.reason) return gate;
      const byName = gate.editor ? gate.editor.name : "Local preview";
      const doc = await manual(p_slug);
      if (!doc) return fail("no-manual");
      // `if_updated_at` is not a field of the row: it is read, then taken out.
      const stamp = readIfUpdatedAt(p_assignment);
      if (stamp.bad) return fail("bad-assignment");
      let input = p_assignment;
      if (input && typeof input === "object" && !Array.isArray(input) && "if_updated_at" in input) {
        input = { ...input };
        delete input.if_updated_at;
      }
      const v = validateAssignment(input, doc);
      if (!v.ok) return fail(v.reason);
      if (v.assignment.employee_id && !isCoordinator(employeeById(v.assignment.employee_id))) return fail("bad-employee");
      const slug = p_slug.trim();
      const rows = await assignmentsOf(slug, doc);
      const at = createdAt(now());
      let row;
      if (v.assignment.id) {
        const i = rows.findIndex((r) => r.id === v.assignment.id);
        if (i < 0) return fail("not-found");
        if (stamp.has && !sameStamp(rows[i].updated_at, stamp.ms)) {
          return { ok: false, reason: "changed", assignment: rowOut(rows[i]) };
        }
        row = { ...v.assignment, created_at: rows[i].created_at, updated_at: stampAfter(now(), rows[i].updated_at), updated_by_name: byName };
        logChange(slug, "update", rows[i], row, gate.editor);
        rows[i] = row;
      } else {
        if (rows.length >= ASSIGN_LIMITS.perSlug) return fail("too-many");
        row = { ...v.assignment, id: randomUuid().toLowerCase(), created_at: at, updated_at: at, updated_by_name: byName };
        logChange(slug, "insert", null, row, gate.editor);
        rows.push(row);
      }
      writeStored({ ...readStored(), [slug]: rows });
      return { ok: true, assignment: rowOut(row) };
    },

    async studio_ops_assign_delete({ p_slug, p_id, p_badge }) {
      if (!can("studio_ops")) return fail("forbidden");
      const gate = await writeGate(p_slug, p_badge);
      if (gate.reason) return gate;
      const slug = typeof p_slug === "string" ? p_slug.trim() : "";
      const doc = await manual(slug);
      const id = String(p_id ?? "").toLowerCase();
      const rows = await assignmentsOf(slug, doc || {});
      const gone = rows.find((r) => r.id === id);
      if (gone) {
        logChange(slug, "delete", gone, null, gate.editor);
        writeStored({ ...readStored(), [slug]: rows.filter((r) => r.id !== id) });
      }
      return { ok: true };
    },

    async studio_ops_assign_skip({ p_slug, p_id, p_date, p_skip, p_badge }) {
      if (!can("studio_ops")) return fail("forbidden");
      const gate = await writeGate(p_slug, p_badge);
      if (gate.reason) return gate;
      const slug = typeof p_slug === "string" ? p_slug.trim() : "";
      const doc = await manual(slug);
      const id = String(p_id ?? "").toLowerCase();
      const rows = await assignmentsOf(slug, doc || {});
      const i = rows.findIndex((r) => r.id === id);
      if (i < 0) return fail("not-found");
      if (!validDate(p_date) || rows[i].repeat === "once") return fail("bad-assignment");
      const set = new Set(rows[i].skip_dates || []);
      if (p_skip === false) set.delete(p_date);
      else set.add(p_date);
      const at = stampAfter(now(), rows[i].updated_at);
      const next = {
        ...rows[i],
        skip_dates: [...set].sort().slice(-ASSIGN_LIMITS.skips),
        updated_at: at,
        updated_by_name: gate.editor ? gate.editor.name : "Local preview",
      };
      logChange(slug, "update", rows[i], next, gate.editor);
      rows[i] = next;
      writeStored({ ...readStored(), [slug]: rows });
      return { ok: true, assignment: rowOut(rows[i]) };
    },

    async studio_ops_assign_history({ p_slug, p_limit, p_before }) {
      if (!canAssign()) return fail("forbidden");
      const doc = await manual(p_slug);
      if (!doc) return fail("no-manual");
      const slug = p_slug.trim();
      const n = p_limit === null || p_limit === undefined ? 100 : Math.trunc(Number(p_limit));
      const limit = Math.min(Math.max(Number.isFinite(n) ? n : 100, 1), 200);
      const before = p_before === null || p_before === undefined ? null : Number(p_before);
      const entries = changeLog
        .filter((l) => l.slug === slug && (before === null || l.id < before))
        .sort((a, b) => b.id - a.id)
        .slice(0, limit)
        .map((l) => {
          const cur = l.after || l.before || {};
          const skipsOnly =
            l.op === "update" && canonical({ ...l.before, skip_dates: null }) === canonical({ ...l.after, skip_dates: null });
          const was = Array.isArray(l.before?.skip_dates) ? l.before.skip_dates : [];
          const is = Array.isArray(l.after?.skip_dates) ? l.after.skip_dates : [];
          return {
            id: l.id,
            at: l.at,
            by: l.by,
            via: l.via,
            action:
              l.op === "insert" ? "added" : l.op === "delete" ? "removed" : skipsOnly ? (is.length >= was.length ? "skipped" : "unskipped") : "changed",
            title: (typeof cur.text === "string" && cur.text !== "" ? cur.text : null) ?? (typeof cur.task_id === "string" ? manualTaskText(doc, cur.task_id) : null),
            dates: skipsOnly ? [...new Set([...is.filter((d) => !was.includes(d)), ...was.filter((d) => !is.includes(d))])].sort() : [],
            before: l.before,
            after: l.after,
          };
        });
      return { ok: true, entries };
    },

    async studio_ops_editor_check({ p_slug, p_badge }) {
      if (!canAssign()) return fail("forbidden");
      const editor = badgeEditor(String(p_slug ?? "").trim(), p_badge);
      return editor ? { ok: true, id: editor.id, name: editor.name } : fail("not-editor");
    },

    async studio_ops_editors_list({ p_slug }) {
      if (!can("studio_ops")) return fail("forbidden");
      if (!(await manual(p_slug))) return fail("no-manual");
      return editorsAnswer(p_slug.trim());
    },

    async studio_ops_editors_set({ p_slug, p_employee_id, p_on }) {
      if (!can("studio_ops")) return fail("forbidden");
      if (!(await manual(p_slug))) return fail("no-manual");
      const slug = p_slug.trim();
      const id = String(p_employee_id ?? "").toLowerCase();
      if (!editorsOf.has(slug)) editorsOf.set(slug, new Map());
      const list = editorsOf.get(slug);
      if (p_on !== false) {
        const e = employeeById(id);
        if (!e || e.deleted || !e.is_active) return fail("bad-employee");
        if (!list.has(id)) list.set(id, { added_at: new Date(now()).toISOString(), added_by_name: "Local preview" });
      } else {
        list.delete(id);
      }
      return editorsAnswer(slug);
    },

    async studio_ops_followthrough({ p_slug, p_from, p_to }) {
      if (!can("studio_ops")) return fail("forbidden");
      if (!validDate(p_from) || !validDate(p_to) || p_from > p_to) return fail("bad-range");
      if ((Date.parse(p_to) - Date.parse(p_from)) / 86400000 >= FOLLOW_MAX_DAYS) return fail("bad-range");
      const slug = typeof p_slug === "string" ? p_slug.trim() : "";
      const runs = readRuns(slug);
      const eligible = clockPunches().filter((p) => p.shift_role === "coordinator" && !p.deleted);
      const eligibleIds = new Set(eligible.map((p) => p.id));
      const row = (punch, r) => ({
        punch_id: punch ? punch.id : r.punch_id,
        run_id: r ? r.id : null,
        employee_id: punch ? punch.employee_id : r.employee_id,
        name: punch ? fullName(punch.first_name, punch.last_name) ?? r?.employee_name ?? r?.coordinator_name ?? null : r.employee_name ?? r.coordinator_name,
        shift_date: punch ? chicagoDate(Date.parse(punch.clock_in_at)) : r.shift_date,
        clock_in_at: punch ? punch.clock_in_at : null,
        clock_out_at: punch ? punch.clock_out_at : null,
        status: r?.submitted_at ? "signed-off" : r ? "in-progress" : "none",
        source: r ? r.source ?? "web" : null,
        assigned_count: r?.assigned_count ?? null,
        assigned_done: r?.assigned_done ?? null,
        has_skip_note: !!r?.skip_note,
      });
      const rows = [];
      for (const p of eligible) {
        const day = chicagoDate(Date.parse(p.clock_in_at));
        if (day < p_from || day > p_to) continue;
        rows.push(row(p, runs.find((r) => r.punch_id === p.id) || null));
      }
      for (const r of runs) {
        if (r.shift_date < p_from || r.shift_date > p_to) continue;
        if (r.punch_id && eligibleIds.has(r.punch_id)) continue;
        rows.push(row(null, r));
      }
      rows.sort((a, b) => {
        if (a.shift_date !== b.shift_date) return a.shift_date < b.shift_date ? 1 : -1;
        const ta = a.clock_in_at ? Date.parse(a.clock_in_at) : -Infinity;
        const tb = b.clock_in_at ? Date.parse(b.clock_in_at) : -Infinity;
        if (ta !== tb) return tb - ta;
        return String(a.name).localeCompare(String(b.name));
      });
      return { ok: true, rows };
    },

    /* ---------------- kiosk (module time_clock) ---------------- */

    async studio_ops_kiosk_plan({ p_slug }) {
      if (!can("time_clock")) return fail("forbidden");
      if (!(await manual(p_slug))) return fail("no-manual");
      const slug = p_slug.trim();
      const today = chicagoDate(now());
      const runs = readRuns(slug);
      const assigned = await assignedOn(slug, today);
      const persons = personMap(await assignmentsOf(slug, (await manual(slug)) || {}));
      return {
        ok: true,
        today,
        assigned,
        day: assignedDone(runs, today, assigned, persons),
        runs: runs
          .filter((r) => r.shift_date === today && r.punch_id)
          .sort((a, b) => Date.parse(a.started_at) - Date.parse(b.started_at))
          .map((r) => ({
            punch_id: r.punch_id,
            parts: r.parts,
            ticked: Object.keys(r.ticks || {}).sort(),
            submitted_at: r.submitted_at,
            ticks: r.ticks || {},
            kiosk_ticked: Object.keys(r.kiosk_ticks || {}).sort(),
          })),
      };
    },

    async studio_ops_kiosk_signoff(args) {
      return kioskWrite(args, true);
    },

    // Save and stay clocked in (README "Mid-shift saves from the iPad").
    async studio_ops_kiosk_tick(args) {
      return kioskWrite(args, false);
    },
  };

  /** The keys of p_done or p_undone: null and missing are none; anything not a list of ids is null. */
  function cleanKeys(list) {
    if (list === null || list === undefined) return [];
    if (!Array.isArray(list) || list.length > LIMITS.tasks || list.some((k) => typeof k !== "string" || !ID_RE.test(k))) return null;
    return list;
  }

  /**
   * The iPad's write: the sign-off (submit true) and the mid-shift save
   * (submit false), as app_private.studio_ops_kiosk_write.
   */
  async function kioskWrite({ p_slug, p_punch_id, p_opened, p_closing, p_done, p_undone, p_skip_note, p_at, p_done_at }, submit) {
    if (!can("time_clock")) return fail("forbidden");
    if (!(await manual(p_slug))) return fail("no-manual");
    const slug = p_slug.trim();
    const done = cleanKeys(p_done);
    const undone = submit ? [] : cleanKeys(p_undone);
    if (!done || !undone) return fail("bad-done");
    if (p_done_at !== null && p_done_at !== undefined && (!isObj(p_done_at) || Object.keys(p_done_at).length > LIMITS.tasks)) {
      return fail("bad-done");
    }
    const punch = clockPunches().find(
      (p) => p.id === String(p_punch_id ?? "").toLowerCase() && p.shift_role === "coordinator" && !p.deleted,
    );
    if (!punch) return fail("bad-punch");
    const nowMs = now();
    const t = typeof p_at === "string" ? Date.parse(p_at) : NaN;
    const atMs = !Number.isFinite(t) || t > nowMs + FUTURE_SLACK_MS ? nowMs : t;
    const atText = new Date(atMs).toISOString();
    const clockIn = Date.parse(punch.clock_in_at);
    // The time a box was ticked on the iPad when it is usable, else the sign-off time.
    const tickTime = (k) => {
      const v = isObj(p_done_at) ? p_done_at[k] : undefined;
      const ms = typeof v === "string" && ISO_RE.test(v) ? Date.parse(v) : NaN;
      return Number.isFinite(ms) && ms <= atMs && ms >= clockIn - FUTURE_SLACK_MS ? new Date(ms).toISOString() : atText;
    };
    // A mid-shift save never says which shift it is: that is told at sign-off.
    const flags = submit ? [p_opened ? "opening" : null, p_closing ? "closing" : null].filter(Boolean) : [];
    const note = submit ? cleanNote(p_skip_note) : null;

    const all = readAll();
    let r = all.find((x) => x.slug === slug && x.punch_id === punch.id);
    // Another person's task is not this coordinator's to tick: leave it out.
    const persons = personMap(await assignmentsOf(slug, (await manual(slug)) || {}));
    const mineOnly = done.filter((k) => !foreignTick(persons, k, { employee_id: punch.employee_id }));
    // Every check before a run is made, so a refused call leaves nothing.
    const ticks = { ...(r?.ticks || {}) };
    const kiosk = { ...(r?.kiosk_ticks || {}) };
    // A box ticked on the iPad can be unticked on the iPad, until the sign-off.
    if (r && !r.submitted_at) {
      for (const k of undone) {
        if (k in kiosk) {
          delete ticks[k];
          delete kiosk[k];
        }
      }
    }
    for (const k of mineOnly) {
      if (!(k in ticks)) {
        ticks[k] = tickTime(k);
        kiosk[k] = ticks[k];
      }
    }
    if (Object.keys(ticks).length > LIMITS.tasks) return fail("bad-done");
    if (!r) {
      // A mid-shift save with nothing ticked makes no run.
      if (!submit && mineOnly.length === 0) return { ok: true, run_id: null, submitted: false, ticks: {}, kiosk_ticked: [] };
      r = newRun(
        {
          slug,
          // A new run files the shift on the punch's clock-in date.
          shift_date: chicagoDate(clockIn),
          coordinator_name: shortName(punch.first_name, punch.last_name),
          employee_name: fullName(punch.first_name, punch.last_name),
          employee_id: punch.employee_id,
          punch_id: punch.id,
          parts: cleanParts(flags),
          source: "kiosk",
        },
        nowMs,
      );
      all.push(r);
    }
    const already = !!r.submitted_at;
    const recount = async () => {
      const assigned = buildAssignedRecord(await assignedOn(slug, r.shift_date), r, all.filter((x) => x.slug === slug), persons);
      Object.assign(r, {
        assigned,
        assigned_count: assigned.length,
        assigned_done: assigned.filter((x) => x.done_at).length,
        updated_at: new Date(nowMs).toISOString(),
      });
    };

    if (!submit) {
      // The ticks only: parts, notes and the sign-off are left as they are.
      if (canonical(ticks) !== canonical(r.ticks || {}) || canonical(kiosk) !== canonical(r.kiosk_ticks || {})) {
        Object.assign(r, { ticks, kiosk_ticks: kiosk, updated_at: new Date(nowMs).toISOString() });
        // A save that syncs after the sign-off still counts in its record.
        if (already) await recount();
      }
      writeAll(all);
      return { ok: true, run_id: r.id, submitted: already, ticks: r.ticks, kiosk_ticked: Object.keys(r.kiosk_ticks || {}).sort() };
    }

    const parts = cleanParts([...(r.parts || []), ...flags]);
    let changed = parts.join() !== (r.parts || []).join() || Object.keys(ticks).length !== Object.keys(r.ticks || {}).length;
    if (note && note !== r.skip_note) changed = true;
    Object.assign(r, { parts, ticks, kiosk_ticks: kiosk, skip_note: note || r.skip_note || null });

    if (!already) {
      await finish(r, all, nowMs);
    } else if (changed) {
      await recount();
    }
    writeAll(all);
    return { ok: true, run_id: r.id, assigned_count: r.assigned_count, assigned_done: r.assigned_done, already };
  }

  async function save({ p_run_id, p_token, p_ticks, p_parts, p_handoff_note, p_staff_note, p_skip_note }, submit) {
    const found = findRun(p_run_id, p_token);
    if (!found) return fail("not-found");
    const { all, run: r } = found;
    if (r.submitted_at) return fail("submitted");
    const nowMs = now();
    // A checklist from an earlier shift takes no more writes.
    if (Date.parse(r.started_at) < nowMs - WRITE_STALE_MS) return fail("stale");
    const ticks = cleanTicks(p_ticks, nowMs);
    if (!ticks) return fail("bad-ticks");
    const parts = cleanParts(p_parts);
    if (!parts) return fail("bad-parts");
    // A person's task is ticked only by that person; anyone else's tick is dropped.
    const persons = personMap(await assignmentsOf(r.slug, (await manual(r.slug)) || {}));
    for (const k of Object.keys(ticks)) if (foreignTick(persons, k, r)) delete ticks[k];
    const at = new Date(nowMs).toISOString();
    Object.assign(r, {
      // The phone sends only what it ticked: boxes ticked on the iPad stay.
      ticks: { ...(isObj(r.kiosk_ticks) ? r.kiosk_ticks : {}), ...ticks },
      parts,
      handoff_note: cleanNote(p_handoff_note),
      staff_note: cleanNote(p_staff_note),
      skip_note: cleanNote(p_skip_note),
      updated_at: at,
    });
    if (!submit) {
      writeAll(all);
      return { ok: true, saved_at: at };
    }
    await finish(r, all, nowMs);
    writeAll(all);
    return {
      ok: true,
      submitted_at: r.submitted_at,
      done_count: r.done_count,
      task_count: r.task_count,
      assigned_count: r.assigned_count,
      assigned_done: r.assigned_done,
    };
  }

  return {
    local: true,
    /**
     * Supabase-client shaped: rpc(name, args) answers { data, error }, either
     * through .abortSignal(signal) (api.js) or awaited directly (the
     * dashboard helpers).
     */
    rpc(name, args) {
      const handler = handlers[name];
      const run = async () => {
        if (!handler) return { data: null, error: { code: "PGRST202", message: "unknown function" } };
        try {
          return { data: await handler(args || {}), error: null };
        } catch {
          return { data: null, error: { code: "LOCAL", message: "local driver failed" } };
        }
      };
      return {
        abortSignal: () => run(),
        then: (resolve, reject) => run().then(resolve, reject),
      };
    },
    /** For tests and a "start over" button: forget every local run and assignment edit of a slug. */
    reset(slug) {
      writeAll(readAll().filter((r) => r.slug !== slug));
      const stored = readStored();
      delete stored[slug];
      writeStored(stored);
    },
  };
}
