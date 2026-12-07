// Shift Checklists dashboard module (`studio_ops`): data calls and the pure
// helpers behind StudioOpsView and RunDrawer.
// Contract: src/lib/opsManual/README.md ("Server contract", "Dashboard").
//
// Holders of the `studio_ops` module read and delete public.studio_ops_runs
// directly under RLS, and read and write the assignments (assigned tasks) and
// the Time Clock follow-through through the dashboard RPCs. Nothing here
// throws: data calls answer { ..., error } where error is a plain sentence or
// null. The RPC calls also carry `reason` when they fail (the RPC's own word,
// or "network"), so a view can tell "forbidden" and "no-manual" apart.
//
// Names and notes come from the public. Callers render them as text only.

import { PARTS, PART_LABELS, PICKABLE_PARTS, checklistFrom } from "../opsManual/schema.js";

export const STUDIO_SLUG = "studio";
export const TIME_ZONE = "America/Chicago";
/** A run started this long ago and never submitted is no longer "in progress". */
export const IN_PROGRESS_HOURS = 20;
export const RANGE_DAYS = Object.freeze([7, 30, 90]);

const TABLE = "studio_ops_runs";
// Everything the list needs. The snapshot can be large, so it is read one run
// at a time when the drawer opens (loadSnapshot).
export const RUN_COLUMNS =
  "id, slug, shift_date, coordinator_name, parts, ticks, handoff_note, staff_note, started_at, updated_at, submitted_at, done_count, task_count, " +
  "employee_id, punch_id, employee_name, source, skip_note, assigned_count, assigned_done";

const LOAD_ERROR = "Could not load the shift checklists. Check your connection and try again.";
const SNAPSHOT_ERROR = "Could not load this checklist's tasks. Check your connection and try again.";
const DELETE_ERROR = "Could not delete this checklist. Check your connection and try again.";
const DELETE_NONE =
  "This checklist was not deleted. It may already be gone, or your account may not be allowed to delete it.";
const FORBIDDEN = "Your account does not have access to Shift Checklists. Ask an admin to turn it on in User Access.";
const NO_MANUAL = "The operations manual is not set up yet, so there is nothing to assign from.";
const ASSIGN_LOAD_ERROR = "Could not load the assigned tasks. Check your connection and try again.";
const ASSIGN_SAVE_ERROR = "Could not save this change. Check your connection and try again.";
const ASSIGN_BAD =
  "This task could not be saved: it needs words (up to 200 characters), a note of 80 characters or less, " +
  "a day, at least one weekday when it repeats weekly, and an end date on or after its start.";
const ASSIGN_BAD_TASK = "This task is no longer in the operations manual, so it cannot be assigned.";
const ASSIGN_NOT_FOUND = "This task was removed in the meantime. Reload to see the latest list.";
const ASSIGN_BAD_EMPLOYEE =
  "This person is no longer a coordinator on the Time Clock. Pick someone else, or Any coordinator.";
const ASSIGN_CHANGED =
  "This task was changed on the front desk iPad or in another window while you had it open. " +
  "The list now shows the latest. Make your change again if it is still needed.";
const ASSIGN_TOO_MANY = "There are 300 assigned tasks already. Remove some you no longer need first.";
const ASSIGN_RANGE = "Pick a range of 62 days or less.";
const ASSIGN_REMOVE_ERROR = "Could not remove this task. Check your connection and try again.";
// The website never sends a badge, so these two only show if that changes.
const ASSIGN_BADGE_REQUIRED = "This change needs a badge scan to be saved, so nothing was changed.";
const ASSIGN_NOT_EDITOR = "That badge is not on the iPad access list, so nothing was changed.";
const HISTORY_ERROR = "Could not load the changes. Check your connection and try again.";
const EDITORS_ERROR = "Could not load who has iPad access. Check your connection and try again.";
const EDITORS_SAVE_ERROR = "Could not save this change to iPad access. Check your connection and try again.";
const EDITORS_BAD_EMPLOYEE = "That person is no longer on the time clock, so they cannot be given access.";
const FOLLOW_ERROR = "Could not load sign-offs. Check your connection and try again.";
const FOLLOW_RANGE = "Pick a range of 120 days or less.";
const MANUAL_ERROR = "Could not load the operations manual. Check your connection and try again.";
const RUN_ERROR = "Could not load this checklist. Check your connection and try again.";
const RUN_MISSING = "This checklist is no longer there. It may have been deleted.";

/** A plain sentence for a dashboard RPC that did not answer ok. */
function rpcError(reason, fallback) {
  if (reason === "forbidden") return FORBIDDEN;
  if (reason === "no-manual") return NO_MANUAL;
  return fallback;
}

/** Calls an RPC; answers { data } with the ok answer, or { reason }. Never throws. */
async function callRpc(supabase, name, args) {
  try {
    const { data, error } = await supabase.rpc(name, args);
    if (error) return { reason: "network" };
    if (!data || typeof data !== "object" || Array.isArray(data)) return { reason: "network" };
    if (data.ok !== true) return { reason: typeof data.reason === "string" ? data.reason : "network" };
    return { data };
  } catch {
    return { reason: "network" };
  }
}

/* ------------------------------------------------------------------ *
 * Data calls
 * ------------------------------------------------------------------ */

/** Runs for a slug from sinceDate ("YYYY-MM-DD", Chicago) on, newest first. */
export async function loadRuns(supabase, { slug = STUDIO_SLUG, sinceDate } = {}) {
  try {
    let query = supabase.from(TABLE).select(RUN_COLUMNS).eq("slug", slug);
    if (sinceDate) query = query.gte("shift_date", sinceDate);
    const { data, error } = await query
      .order("shift_date", { ascending: false })
      .order("started_at", { ascending: false });
    if (error) return { rows: [], error: LOAD_ERROR };
    return { rows: Array.isArray(data) ? data : [], error: null };
  } catch {
    return { rows: [], error: LOAD_ERROR };
  }
}

/** One run's snapshot and assigned record. Answers { snapshot: array | null, assigned: array | null, error }. */
export async function loadSnapshot(supabase, id) {
  try {
    const { data, error } = await supabase
      .from(TABLE)
      .select("id, snapshot, assigned")
      .eq("id", id)
      .maybeSingle();
    if (error) return { snapshot: null, assigned: null, error: SNAPSHOT_ERROR };
    return {
      snapshot: Array.isArray(data?.snapshot) ? data.snapshot : null,
      assigned: Array.isArray(data?.assigned) ? data.assigned : null,
      error: null,
    };
  } catch {
    return { snapshot: null, assigned: null, error: SNAPSHOT_ERROR };
  }
}

/** One run with the list's columns (to open the drawer from Follow-through). Answers { run: object | null, error }. */
export async function loadRun(supabase, id) {
  try {
    const { data, error } = await supabase.from(TABLE).select(RUN_COLUMNS).eq("id", id).maybeSingle();
    if (error) return { run: null, error: RUN_ERROR };
    if (!data) return { run: null, error: RUN_MISSING };
    return { run: data, error: null };
  } catch {
    return { run: null, error: RUN_ERROR };
  }
}

/** Deletes one run. Answers { error } (null when a row was removed). */
export async function deleteRun(supabase, id) {
  try {
    const { data, error } = await supabase.from(TABLE).delete().eq("id", id).select("id");
    if (error) return { error: DELETE_ERROR };
    // RLS turns a delete it does not allow into "0 rows", not an error.
    if (!Array.isArray(data) || data.length === 0) return { error: DELETE_NONE };
    return { error: null };
  } catch {
    return { error: DELETE_ERROR };
  }
}

/** The manual document. Answers { content: object | null, error }. */
export async function loadManual(supabase, slug = STUDIO_SLUG) {
  const res = await callRpc(supabase, "studio_ops_manual_get", { p_slug: slug });
  if (!res.data) return { content: null, error: rpcError(res.reason, MANUAL_ERROR), reason: res.reason };
  return { content: res.data.content ?? null, error: null };
}

/** A plain sentence for an assignment RPC that did not answer ok. */
function assignError(reason, fallback) {
  if (reason === "bad-assignment") return ASSIGN_BAD;
  if (reason === "bad-task") return ASSIGN_BAD_TASK;
  if (reason === "not-found") return ASSIGN_NOT_FOUND;
  if (reason === "bad-employee") return ASSIGN_BAD_EMPLOYEE;
  if (reason === "too-many") return ASSIGN_TOO_MANY;
  if (reason === "changed") return ASSIGN_CHANGED;
  if (reason === "bad-range") return ASSIGN_RANGE;
  if (reason === "badge-required") return ASSIGN_BADGE_REQUIRED;
  if (reason === "not-editor") return ASSIGN_NOT_EDITOR;
  return rpcError(reason, fallback);
}

/** A plain sentence for an iPad access RPC that did not answer ok. */
function editorsError(reason, fallback) {
  if (reason === "bad-employee") return EDITORS_BAD_EMPLOYEE;
  return rpcError(reason, fallback);
}

/**
 * Every assignment of the slug, and each date from `from` to `to` (at most 62
 * days) resolved, with who ticked each item that date, and the coordinators a
 * task can be for ([{ id, name }], sorted by name).
 * Answers { today, assignments: array, days: { date: array }, coordinators: array, error, reason? }.
 */
export async function loadAssignments(supabase, { slug = STUDIO_SLUG, from, to } = {}) {
  const res = await callRpc(supabase, "studio_ops_assign_list", { p_slug: slug, p_from: from || null, p_to: to || null });
  if (!res.data) {
    return { today: "", assignments: [], days: {}, coordinators: [], error: assignError(res.reason, ASSIGN_LOAD_ERROR), reason: res.reason };
  }
  const days = res.data.days && typeof res.data.days === "object" && !Array.isArray(res.data.days) ? res.data.days : {};
  const clean = {};
  for (const [d, list] of Object.entries(days)) clean[d] = Array.isArray(list) ? list : [];
  return {
    today: typeof res.data.today === "string" ? res.data.today : "",
    assignments: Array.isArray(res.data.assignments) ? res.data.assignments : [],
    days: clean,
    coordinators: (Array.isArray(res.data.coordinators) ? res.data.coordinators : []).filter(
      (c) => c && typeof c.id === "string" && typeof c.name === "string",
    ),
    error: null,
  };
}

/**
 * Creates (no id) or replaces (with its id) an assignment. `ifUpdatedAt` is the
 * updated_at of the row as it was loaded: when the stored row has changed since
 * (on the iPad, in another window) nothing is saved and the reason is "changed".
 * Answers { assignment: object | null, error, reason? }.
 */
export async function saveAssignment(supabase, { slug = STUDIO_SLUG, assignment, ifUpdatedAt = null } = {}) {
  const body = assignment && typeof assignment === "object" && ifUpdatedAt ? { ...assignment, if_updated_at: ifUpdatedAt } : (assignment ?? null);
  const res = await callRpc(supabase, "studio_ops_assign_save", { p_slug: slug, p_assignment: body });
  if (!res.data) return { assignment: null, error: assignError(res.reason, ASSIGN_SAVE_ERROR), reason: res.reason };
  return { assignment: res.data.assignment ?? null, error: null };
}

/** Removes an assignment (ok when it was already gone). Answers { error, reason? }. */
export async function deleteAssignment(supabase, { slug = STUDIO_SLUG, id } = {}) {
  const res = await callRpc(supabase, "studio_ops_assign_delete", { p_slug: slug, p_id: id || null });
  if (!res.data) return { error: assignError(res.reason, ASSIGN_REMOVE_ERROR), reason: res.reason };
  return { error: null };
}

/**
 * Leaves a repeating assignment out on one date (skip true) or brings that
 * date back (false). Answers { assignment: object | null, error, reason? }.
 */
export async function skipAssignment(supabase, { slug = STUDIO_SLUG, id, date, skip = true } = {}) {
  const res = await callRpc(supabase, "studio_ops_assign_skip", { p_slug: slug, p_id: id || null, p_date: date || null, p_skip: skip !== false });
  if (!res.data) return { assignment: null, error: assignError(res.reason, ASSIGN_SAVE_ERROR), reason: res.reason };
  return { assignment: res.data.assignment ?? null, error: null };
}

/** Page size of the change log on the Shift Tasks page. */
export const HISTORY_PAGE = 50;

/**
 * The log of changes to the assigned tasks, newest first. `before` is the
 * smallest entry id already shown, to read the page before it.
 * Answers { entries: array, error, reason? }.
 */
export async function loadHistory(supabase, { slug = STUDIO_SLUG, limit = HISTORY_PAGE, before = null } = {}) {
  const res = await callRpc(supabase, "studio_ops_assign_history", { p_slug: slug, p_limit: limit, p_before: before ?? null });
  if (!res.data) return { entries: [], error: assignError(res.reason, HISTORY_ERROR), reason: res.reason };
  const entries = (Array.isArray(res.data.entries) ? res.data.entries : []).filter(
    (e) => e && typeof e === "object" && !Array.isArray(e) && e.id !== null && e.id !== undefined,
  );
  return { entries, error: null };
}

/** { editors, people } from an editors answer, keeping only well-formed entries. */
function editorsFrom(data) {
  const named = (x) => x && typeof x === "object" && typeof x.id === "string" && typeof x.name === "string";
  return {
    editors: (Array.isArray(data?.editors) ? data.editors : []).filter(named),
    people: (Array.isArray(data?.people) ? data.people : []).filter(named),
  };
}

/**
 * Who may save a task change on the time clock iPad (`editors`: [{ id, name,
 * added_at, added_by_name }]), and every active time clock person who could
 * be added (`people`: [{ id, name }]). Answers { editors, people, error, reason? }.
 */
export async function loadEditors(supabase, { slug = STUDIO_SLUG } = {}) {
  const res = await callRpc(supabase, "studio_ops_editors_list", { p_slug: slug });
  if (!res.data) return { editors: [], people: [], error: editorsError(res.reason, EDITORS_ERROR), reason: res.reason };
  return { ...editorsFrom(res.data), error: null };
}

/** Gives (on true) or takes away (false) iPad access. Answers like loadEditors, with the lists after the change. */
export async function setEditor(supabase, { slug = STUDIO_SLUG, employeeId, on = true } = {}) {
  const res = await callRpc(supabase, "studio_ops_editors_set", { p_slug: slug, p_employee_id: employeeId || null, p_on: on !== false });
  if (!res.data) return { editors: [], people: [], error: editorsError(res.reason, EDITORS_SAVE_ERROR), reason: res.reason };
  return { ...editorsFrom(res.data), error: null };
}

/** Coordinator punches and runs between two dates. Answers { rows: array, error }. */
export async function loadFollowthrough(supabase, { slug = STUDIO_SLUG, from, to } = {}) {
  const res = await callRpc(supabase, "studio_ops_followthrough", { p_slug: slug, p_from: from || null, p_to: to || null });
  if (!res.data) {
    return { rows: [], error: rpcError(res.reason, res.reason === "bad-range" ? FOLLOW_RANGE : FOLLOW_ERROR), reason: res.reason };
  }
  return { rows: Array.isArray(res.data.rows) ? res.data.rows : [], error: null };
}

/* ------------------------------------------------------------------ *
 * Small readers
 * ------------------------------------------------------------------ */

export function hasText(value) {
  return typeof value === "string" && value.trim() !== "";
}

function toMs(value) {
  if (!value) return NaN;
  const ms = value instanceof Date ? value.getTime() : Date.parse(value);
  return Number.isFinite(ms) ? ms : NaN;
}

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** How many boxes a run has ticked so far. */
export function tickedCount(ticks) {
  if (!ticks || typeof ticks !== "object" || Array.isArray(ticks)) return 0;
  return Object.values(ticks).filter((v) => v !== null && v !== undefined && v !== "").length;
}

/**
 * The boxes ticked on a run, in the order they were ticked:
 * [ { key, text, at } ]. For a run that is not signed off yet, which has no
 * saved task list. `doc` is the manual and `dayItems` the resolved assigned
 * tasks of the run's date (loadAssignments' days[date]); a key found in
 * neither has text "". A tick without a readable time sorts last.
 */
export function tickedSoFar(ticks, doc = null, dayItems = []) {
  if (!ticks || typeof ticks !== "object" || Array.isArray(ticks)) return [];
  const texts = new Map();
  const sections = doc && typeof doc === "object" && Array.isArray(doc.sections) ? doc.sections : [];
  for (const s of sections) {
    for (const b of Array.isArray(s?.blocks) ? s.blocks : []) {
      if (b?.type !== "tasks" || !Array.isArray(b.items)) continue;
      for (const t of b.items) {
        if (typeof t?.id === "string" && typeof t.text === "string" && !texts.has(t.id)) texts.set(t.id, t.text);
      }
    }
  }
  for (const item of Array.isArray(dayItems) ? dayItems : []) {
    if (typeof item?.key === "string" && typeof item.text === "string") texts.set(item.key, item.text);
  }
  const when = (at) => {
    const ms = typeof at === "string" ? Date.parse(at) : NaN;
    return Number.isFinite(ms) ? ms : Infinity;
  };
  return Object.entries(ticks)
    .filter(([, v]) => v !== null && v !== undefined && v !== "")
    .map(([key, at]) => ({ key, text: texts.get(key) || "", at: typeof at === "string" ? at : null }))
    .sort((a, b) => when(a.at) - when(b.at) || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
}

/* ------------------------------------------------------------------ *
 * Chicago time
 * ------------------------------------------------------------------ */

const DATE_KEY = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const TIME = new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, hour: "numeric", minute: "2-digit" });
const WEEKDAY = new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, weekday: "short" });
// Date-only strings are read as UTC midnight and printed in UTC so the day
// never shifts.
const DAY_LABEL = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" });
const DAY_LABEL_YEAR = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
});

// Newer ICU puts a narrow no-break space before AM/PM.
const tidy = (text) => text.replace(/[  ]/g, " ");

/** "YYYY-MM-DD" in Chicago for an instant, or "" when it does not parse. */
export function chicagoDate(value) {
  const ms = toMs(value);
  if (!Number.isFinite(ms)) return "";
  return DATE_KEY.format(new Date(ms));
}

/** "9:12 AM" in Chicago, or "". */
export function formatTime(value) {
  const ms = toMs(value);
  if (!Number.isFinite(ms)) return "";
  return tidy(TIME.format(new Date(ms)));
}

/** "Tue" in Chicago, or "". */
export function formatWeekday(value) {
  const ms = toMs(value);
  if (!Number.isFinite(ms)) return "";
  return WEEKDAY.format(new Date(ms));
}

/** "Tue, Dec 1" for a "YYYY-MM-DD" date; the year is added when it is not today's year. */
export function formatDay(date, today = "") {
  const m = DATE_RE.exec(String(date || ""));
  if (!m) return "";
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  const otherYear = DATE_RE.test(today) && today.slice(0, 4) !== m[1];
  return otherYear ? DAY_LABEL_YEAR.format(d) : DAY_LABEL.format(d);
}

/** "Tue, Dec 1, 9:12 AM" in Chicago, or "". */
export function formatDateTime(value, today = "") {
  const day = chicagoDate(value);
  if (!day) return "";
  return `${formatDay(day, today)}, ${formatTime(value)}`;
}

/** Adds whole days to a "YYYY-MM-DD" date. */
export function addDays(date, n) {
  const m = DATE_RE.exec(String(date || ""));
  if (!m) return "";
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + n));
  return d.toISOString().slice(0, 10);
}

/** First Chicago date of a range of `days` days ending today. */
export function sinceDateFor(days, now = new Date()) {
  return addDays(chicagoDate(now), -(Math.max(1, days) - 1));
}

/* ------------------------------------------------------------------ *
 * Runs
 * ------------------------------------------------------------------ */

/** "Opening shift", "Closing shift" or "" for who an assigned task is for (its `when`). */
export function whenLabel(when) {
  if (when === "opening") return "Opening shift";
  if (when === "closing") return "Closing shift";
  return "";
}

/** "Opening", "Closing", "Opening and closing" or "Mid-day". */
export function shiftLabel(parts) {
  const list = Array.isArray(parts) ? parts : [];
  const opening = list.includes("opening");
  const closing = list.includes("closing");
  if (opening && closing) return "Opening and closing";
  if (opening) return "Opening";
  if (closing) return "Closing";
  return "Mid-day";
}

/** "submitted", "in-progress" (started under 20 hours ago) or "not-submitted". */
export function runStatus(run, now = new Date()) {
  if (run?.submitted_at) return "submitted";
  const started = toMs(run?.started_at);
  const nowMs = toMs(now);
  if (Number.isFinite(started) && Number.isFinite(nowMs) && nowMs - started < IN_PROGRESS_HOURS * 3600000) {
    return "in-progress";
  }
  return "not-submitted";
}

/** "Submitted 9:14 PM" (with the day when it was not the shift's day), "In progress", "Not submitted". */
export function statusText(run, now = new Date(), today = "") {
  const status = runStatus(run, now);
  if (status === "submitted") {
    const day = chicagoDate(run.submitted_at);
    if (day && run.shift_date && day !== run.shift_date) {
      return `Submitted ${formatDateTime(run.submitted_at, today)}`;
    }
    return `Submitted ${formatTime(run.submitted_at)}`.trim();
  }
  return status === "in-progress" ? "In progress" : "Not submitted";
}

/** "48 of 62" for a submitted run, "12 ticked" otherwise. */
export function doneText(run) {
  if (run?.submitted_at) {
    const done = Number.isFinite(run.done_count) ? run.done_count : 0;
    const total = Number.isFinite(run.task_count) ? run.task_count : 0;
    return `${done} of ${total}`;
  }
  return `${tickedCount(run?.ticks)} ticked`;
}

/** "Staff", "Next shift", "Both" or "". */
export function notesText(run) {
  const staff = hasText(run?.staff_note);
  const handoff = hasText(run?.handoff_note);
  if (staff && handoff) return "Both";
  if (staff) return "Staff";
  if (handoff) return "Next shift";
  return "";
}

/** Newest first: shift date, then start time. */
export function compareRunsNewestFirst(a, b) {
  const da = String(a?.shift_date || "");
  const db = String(b?.shift_date || "");
  if (da !== db) return da < db ? 1 : -1;
  const sa = toMs(a?.started_at);
  const sb = toMs(b?.started_at);
  return (Number.isFinite(sb) ? sb : 0) - (Number.isFinite(sa) ? sa : 0);
}

/** true when the run is tied to a time clock punch (or was, and kept the employee). */
export function isLinked(run) {
  return !!(run?.punch_id || run?.employee_id);
}

/** The time clock's full name for a linked run, else the name typed on the checklist. */
export function coordinatorText(run) {
  if (isLinked(run) && hasText(run?.employee_name)) return run.employee_name.trim();
  return String(run?.coordinator_name || "");
}

/** "Time clock iPad" for a kiosk sign-off, "Checklist page" otherwise. */
export function sourceText(run) {
  return run?.source === "kiosk" ? "Time clock iPad" : "Checklist page";
}

/**
 * Assigned tasks of a signed-off run: { count, done, left, note } or null when
 * nothing was assigned or the run is not signed off (the record is written at
 * sign-off).
 */
export function assignedOf(run) {
  if (!run?.submitted_at) return null;
  const count = Number.isFinite(run.assigned_count) ? run.assigned_count : 0;
  if (count <= 0) return null;
  const done = Math.min(count, Number.isFinite(run.assigned_done) ? run.assigned_done : 0);
  return { count, done, left: count - done, note: hasText(run.skip_note) };
}

/** "5 of 7", "5 of 7, 2 left, no note", "5 of 7, 2 left, with a note", or "". */
export function assignedText(run) {
  const a = assignedOf(run);
  if (!a) return "";
  const base = `${a.done} of ${a.count}`;
  if (!a.left) return base;
  return `${base}, ${a.left} left, ${a.note ? "with a note" : "no note"}`;
}

/** One table row of plain strings for DataTable. `run` keeps the source row. */
export function tableRow(run, now = new Date(), today = "") {
  return {
    id: run.id,
    date: formatDay(run.shift_date, today),
    coordinator: coordinatorText(run),
    shift: shiftLabel(run.parts),
    assigned: assignedText(run),
    done: doneText(run),
    notes: notesText(run),
    from: sourceText(run),
    status: statusText(run, now, today),
    run,
  };
}

/** Runs with a note for staff, newest first (submitted time, else last save). */
export function staffNotes(runs) {
  const when = (r) => {
    const ms = toMs(r.submitted_at || r.updated_at || r.started_at);
    return Number.isFinite(ms) ? ms : 0;
  };
  return (Array.isArray(runs) ? runs : []).filter((r) => hasText(r?.staff_note)).sort((a, b) => when(b) - when(a));
}

/** The four numbers on the stat cards. */
export function summarize(runs, { days = 30 } = {}) {
  const list = Array.isArray(runs) ? runs : [];
  const submitted = list.filter((r) => r?.submitted_at);
  const coveredDays = new Set(submitted.map((r) => r.shift_date).filter(Boolean));
  return {
    submitted: submitted.length,
    daysWithSubmitted: coveredDays.size,
    days,
    staffNotes: list.filter((r) => hasText(r?.staff_note)).length,
    notSubmitted: list.length - submitted.length,
  };
}

/* ------------------------------------------------------------------ *
 * Snapshot
 * ------------------------------------------------------------------ */

/**
 * Groups a snapshot into parts (contract order, unknown parts last) and groups
 * (snapshot order) with done counts:
 * [ { part, label, done, total, groups: [ { id, title, done, total, tasks } ] } ]
 * Each task is the entry plus `done` (it has a done_at).
 */
export function groupSnapshot(snapshot) {
  const entries = (Array.isArray(snapshot) ? snapshot : []).filter(
    (e) => e && typeof e === "object" && !Array.isArray(e),
  );
  const parts = new Map();
  for (const entry of entries) {
    const part = typeof entry.part === "string" && entry.part ? entry.part : "other";
    if (!parts.has(part)) {
      parts.set(part, { part, label: PART_LABELS[part] || "Other tasks", done: 0, total: 0, groups: new Map() });
    }
    const p = parts.get(part);
    const gid = typeof entry.group_id === "string" && entry.group_id ? entry.group_id : "_";
    if (!p.groups.has(gid)) {
      p.groups.set(gid, { id: gid, title: hasText(entry.group_title) ? entry.group_title : "Tasks", done: 0, total: 0, tasks: [] });
    }
    const g = p.groups.get(gid);
    const done = !!entry.done_at;
    g.tasks.push({ ...entry, done });
    g.total += 1;
    p.total += 1;
    if (done) {
      g.done += 1;
      p.done += 1;
    }
  }
  const rank = (part) => {
    const i = PARTS.indexOf(part);
    return i === -1 ? PARTS.length : i;
  };
  return [...parts.values()]
    .sort((a, b) => rank(a.part) - rank(b.part))
    .map((p) => ({ ...p, groups: [...p.groups.values()] }));
}

/** The same grouping with done tasks left out; empty groups and parts dropped. Counts stay whole. */
export function onlyNotDone(grouped) {
  return (Array.isArray(grouped) ? grouped : [])
    .map((p) => ({
      ...p,
      groups: p.groups
        .map((g) => ({ ...g, tasks: g.tasks.filter((t) => !t.done) }))
        .filter((g) => g.tasks.length > 0),
    }))
    .filter((p) => p.groups.length > 0);
}

/**
 * The done line for a task: "9:12 AM", "by Ana, 9:12 AM", or "Not done".
 * The weekday is added when the tick was on another day than the shift
 * ("by Ana, Mon 9:12 AM"), which happens for weekly tasks.
 */
export function doneLine(task, shiftDate = "") {
  if (!task?.done_at) return "Not done";
  const time = formatTime(task.done_at);
  const day = chicagoDate(task.done_at);
  const when = shiftDate && day && day !== shiftDate ? `${formatWeekday(task.done_at)} ${time}` : time;
  return hasText(task.done_by) ? `by ${task.done_by.trim()}, ${when}` : when;
}

/* ------------------------------------------------------------------ *
 * Assignments and follow-through
 * ------------------------------------------------------------------ */

/**
 * The tasks a chair can assign, grouped by tasks block in checklist order
 * (every part, opening and closing included):
 * [ { id, title, part, label, tasks: [ { id, text, items } ] } ]
 * Reminder tasks and guide-only tasks are left out; empty groups dropped.
 */
export function groupLibrary(doc) {
  const out = [];
  for (const part of checklistFrom(doc, PICKABLE_PARTS)) {
    for (const g of part.groups) {
      const tasks = g.tasks.filter((t) => !t.remind).map((t) => ({ id: t.id, text: t.text, items: t.items }));
      if (tasks.length) out.push({ id: g.id, title: g.title, part: part.part, label: part.label, tasks });
    }
  }
  return out;
}

/** The seven "YYYY-MM-DD" dates, Monday to Sunday, of the week holding a date. */
export function weekOf(dateStr) {
  const m = DATE_RE.exec(String(dateStr || ""));
  if (!m) return [];
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  const back = (d.getUTCDay() + 6) % 7;
  const monday = addDays(dateStr, -back);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

/**
 * Follow-through per person, from studio_ops_followthrough rows:
 * [ { key, name, shifts, signedOff, withOpen, unexplained, noSignoff } ]
 *   withOpen     signed-off shifts that left assigned tasks undone
 *   unexplained  of those, the ones without a note saying why
 *   noSignoff    shifts with no sign-off at all
 * Sorted with the most unexplained misses first, then no sign-off, then name.
 */
export function summariseFollowthrough(rows) {
  const people = new Map();
  for (const r of Array.isArray(rows) ? rows : []) {
    if (!r || typeof r !== "object") continue;
    const name = hasText(r.name) ? r.name.trim() : "Unknown";
    const key = followthroughKey(r);
    if (!people.has(key)) people.set(key, { key, name, shifts: 0, signedOff: 0, withOpen: 0, unexplained: 0, noSignoff: 0 });
    const p = people.get(key);
    p.shifts += 1;
    if (r.status === "signed-off") {
      p.signedOff += 1;
      const total = Number.isFinite(r.assigned_count) ? r.assigned_count : 0;
      const done = Number.isFinite(r.assigned_done) ? r.assigned_done : 0;
      if (done < total) {
        p.withOpen += 1;
        if (!r.has_skip_note) p.unexplained += 1;
      }
    } else {
      p.noSignoff += 1;
    }
  }
  return [...people.values()].sort(
    (a, b) => b.unexplained - a.unexplained || b.noSignoff - a.noSignoff || a.name.localeCompare(b.name),
  );
}

/** The person a follow-through row belongs to (the `key` summariseFollowthrough uses). */
export function followthroughKey(row) {
  const name = hasText(row?.name) ? row.name.trim() : "Unknown";
  return row?.employee_id ? `e:${row.employee_id}` : `n:${name.toLowerCase()}`;
}

/** One person's follow-through rows, in the order given (newest first from the RPC). */
export function shiftsFor(rows, key) {
  return (Array.isArray(rows) ? rows : []).filter((r) => r && typeof r === "object" && followthroughKey(r) === key);
}

/** "Signed off", "Started, not signed off" or "No sign-off". */
export function followStatusText(row) {
  if (row?.status === "signed-off") return "Signed off";
  if (row?.status === "in-progress") return "Started, not signed off";
  return "No sign-off";
}

/** "8:02 AM to 2:10 PM", "8:02 AM, still clocked in", or "" for a shift with no punch. */
export function clockText(row) {
  const inAt = formatTime(row?.clock_in_at);
  if (!inAt) return "";
  const outAt = formatTime(row?.clock_out_at);
  return outAt ? `${inAt} to ${outAt}` : `${inAt}, still clocked in`;
}

/** "3 of 4 done", "3 of 4 done, note given", "No assigned tasks", or "" before sign-off. */
export function followAssignedText(row) {
  if (row?.status !== "signed-off") return "";
  const count = Number.isFinite(row.assigned_count) ? row.assigned_count : 0;
  if (count <= 0) return "No assigned tasks";
  const done = Math.min(count, Number.isFinite(row.assigned_done) ? row.assigned_done : 0);
  if (done >= count) return `${done} of ${count} done`;
  return `${done} of ${count} done, ${row.has_skip_note ? "note given" : "no note"}`;
}
