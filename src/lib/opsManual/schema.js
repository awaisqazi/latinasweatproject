// Studio operations manual: the document validator and the checklist maths.
// Contract: ./README.md ("Content document" and "Checklist rules").
//
// Dependency free, so scripts/ops-manual.mjs runs it in Node and the pages run
// it in the browser.
//
// validateManual(doc)             -> { ok, errors: string[], warnings: string[] }
// checklistFrom(doc, parts)       -> [ { part, label, scope, groups: [ { id, title, tasks } ] } ]
// progressOf(checklist, ticks, board) -> { done, total, byPart }
// taskDone(task, scope, ticks, board) -> null | { at, name, mine }
//
// Assigned tasks (README "Assigned tasks"): one record per assignment, each
// with its own schedule.
// validateAssignment(a, doc?)     -> { ok, assignment, errors, reason }
// appliesOn(assignment, date)     -> boolean
// resolveAssignments(doc, assignments, date) -> [ Resolved ] in coordinator order
// describeRepeat(assignment)      -> "Every Monday and Friday until Dec 20"
// formatTime("14:30")             -> "2:30 PM"
// assignedFor(assigned, parts, punchId?) -> the items that apply to a run with these parts (and punch)
// assignedProgress(assigned, ticks, board, punchId?) -> { done, total, open, rows }
// forPunch(item, punchId)        -> is the item for the run with this punch (a person's item or anyone's)
// forEmployee(assigned, employeeId) -> the resolved items for one employee (the server's rule for runs)
// restChecklist(checklist, assigned) -> the checklist without the assigned tasks
// snapshotTicks(ticks, assigned)  -> ticks with assigned manual tasks credited to their task id

export const VERSION = 1;
export const ID_RE = /^[a-z0-9][a-z0-9-]{1,59}$/;

/** Checklist parts, in page order. */
export const PARTS = Object.freeze(["opening", "shift", "cleaning", "weekly", "closing"]);
export const PART_LABELS = Object.freeze({
  opening: "Opening",
  shift: "During your shift",
  cleaning: "Maintenance",
  weekly: "This week",
  closing: "Closing",
});
/** run: this run's ticks only. day: anyone's tick today. week: anyone's tick this week. */
export const PART_SCOPES = Object.freeze({
  opening: "run",
  shift: "run",
  cleaning: "day",
  weekly: "week",
  closing: "run",
});
/** The parts a coordinator picks at the start ("I'm opening", "I'm closing"). */
export const PICKABLE_PARTS = Object.freeze(["opening", "closing"]);

export const BLOCK_TYPES = Object.freeze(["p", "note", "heading", "list", "letter", "tasks"]);

export const LIMITS = Object.freeze({
  sections: 40,
  blocksPerSection: 80,
  tasksPerBlock: 60,
  tasks: 400,
  text: 1000,
  letter: 4000,
  bytes: 200_000,
  itemDepth: 3,
  name: 40,
  note: 1500,
});

const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const HTML_RE = /<\/?[a-z][^>]*>/i;

const DOC_KEYS = new Set(["version", "title", "docUrl", "notice", "sections"]);
const SECTION_KEYS = new Set(["id", "title", "audience", "blocks"]);
const BLOCK_KEYS = {
  p: new Set(["type", "text"]),
  note: new Set(["type", "text"]),
  heading: new Set(["type", "text"]),
  list: new Set(["type", "ordered", "items"]),
  letter: new Set(["type", "title", "text"]),
  tasks: new Set(["type", "id", "title", "part", "order", "items"]),
};
const TASK_KEYS = new Set(["id", "text", "items", "lead", "remind", "checklist"]);
const ITEM_KEYS = new Set(["text", "items"]);

function utf8Bytes(text) {
  if (typeof TextEncoder !== "undefined") return new TextEncoder().encode(text).length;
  return unescape(encodeURIComponent(text)).length;
}

/* ------------------------------------------------------------------ *
 * validateManual
 * ------------------------------------------------------------------ */

export function validateManual(doc) {
  const errors = [];
  const warnings = [];
  const err = (path, msg) => errors.push(`${path}: ${msg}`);
  const seenIds = new Map(); // id -> path where first seen
  let taskTotal = 0;

  function unknownKeys(obj, allowed, path) {
    for (const k of Object.keys(obj)) {
      if (!allowed.has(k)) warnings.push(`${path}.${k}: unknown key, ignored by the pages`);
    }
  }

  // Required, non-empty string up to `max` characters.
  function text(obj, key, path, max = LIMITS.text, { optional = false } = {}) {
    const v = obj[key];
    const p = `${path}.${key}`;
    if (v === undefined || v === null) {
      if (!optional) err(p, "is required");
      return false;
    }
    if (typeof v !== "string") return err(p, "must be a string"), false;
    if (!v.trim()) return err(p, "must not be empty"), false;
    if (v.length > max) return err(p, `is ${v.length} characters, the limit is ${max}`), false;
    if (HTML_RE.test(v)) warnings.push(`${p}: looks like HTML, which is shown as plain text`);
    return true;
  }

  function id(obj, key, path) {
    const v = obj[key];
    const p = `${path}.${key}`;
    if (v === undefined || v === null) return err(p, "is required"), false;
    if (typeof v !== "string" || !ID_RE.test(v)) {
      return err(p, `must match ${ID_RE.source} (got ${JSON.stringify(v)})`), false;
    }
    if (seenIds.has(v)) return err(p, `duplicate id "${v}" (first used at ${seenIds.get(v)})`), false;
    seenIds.set(v, p);
    return true;
  }

  function optBool(obj, key, path) {
    if (obj[key] !== undefined && typeof obj[key] !== "boolean") err(`${path}.${key}`, "must be true or false");
  }

  function items(list, path, depth) {
    if (!Array.isArray(list)) return err(path, "must be an array");
    if (list.length === 0) return err(path, "must not be empty");
    list.forEach((item, i) => {
      const p = `${path}[${i}]`;
      if (typeof item === "string") {
        if (!item.trim()) err(p, "must not be empty");
        else if (item.length > LIMITS.text) err(p, `is ${item.length} characters, the limit is ${LIMITS.text}`);
        else if (HTML_RE.test(item)) warnings.push(`${p}: looks like HTML, which is shown as plain text`);
        return;
      }
      if (!isObj(item)) return err(p, "must be a string or { text, items? }");
      unknownKeys(item, ITEM_KEYS, p);
      text(item, "text", p);
      if (item.items !== undefined) {
        if (depth >= LIMITS.itemDepth) err(`${p}.items`, `nests deeper than ${LIMITS.itemDepth} levels`);
        else items(item.items, `${p}.items`, depth + 1);
      }
    });
  }

  function task(t, path) {
    if (!isObj(t)) return err(path, "must be an object");
    unknownKeys(t, TASK_KEYS, path);
    id(t, "id", path);
    text(t, "text", path);
    if (t.items !== undefined) items(t.items, `${path}.items`, 1);
    optBool(t, "lead", path);
    optBool(t, "remind", path);
    optBool(t, "checklist", path);
  }

  function block(b, path) {
    if (!isObj(b)) return err(path, "must be an object");
    if (!BLOCK_TYPES.includes(b.type)) {
      return err(`${path}.type`, `must be one of ${BLOCK_TYPES.join(", ")} (got ${JSON.stringify(b.type)})`);
    }
    unknownKeys(b, BLOCK_KEYS[b.type], path);
    switch (b.type) {
      case "p":
      case "note":
      case "heading":
        text(b, "text", path);
        break;
      case "list":
        if (b.ordered !== undefined && typeof b.ordered !== "boolean") err(`${path}.ordered`, "must be true or false");
        items(b.items, `${path}.items`, 1);
        break;
      case "letter":
        text(b, "title", path);
        text(b, "text", path, LIMITS.letter);
        break;
      case "tasks": {
        id(b, "id", path);
        text(b, "title", path);
        if (!PARTS.includes(b.part)) err(`${path}.part`, `must be one of ${PARTS.join(", ")} (got ${JSON.stringify(b.part)})`);
        if (b.order !== undefined && (typeof b.order !== "number" || !Number.isFinite(b.order))) {
          err(`${path}.order`, "must be a number");
        }
        if (!Array.isArray(b.items)) {
          err(`${path}.items`, "must be an array");
          break;
        }
        if (b.items.length === 0) err(`${path}.items`, "must not be empty");
        if (b.items.length > LIMITS.tasksPerBlock) {
          err(`${path}.items`, `has ${b.items.length} tasks, the limit is ${LIMITS.tasksPerBlock}`);
        }
        taskTotal += b.items.length;
        b.items.forEach((t, i) => task(t, `${path}.items[${i}]`));
        break;
      }
    }
  }

  if (!isObj(doc)) return { ok: false, errors: ["manual: must be a JSON object"], warnings };

  unknownKeys(doc, DOC_KEYS, "manual");
  if (doc.version !== VERSION) err("manual.version", `must be ${VERSION} (got ${JSON.stringify(doc.version)})`);
  text(doc, "title", "manual");
  if (doc.docUrl !== undefined) {
    if (typeof doc.docUrl !== "string" || !isHttpsUrl(doc.docUrl)) err("manual.docUrl", "must be an https:// link");
  }
  if (doc.notice !== undefined) text(doc, "notice", "manual");

  if (!Array.isArray(doc.sections)) {
    err("manual.sections", "must be an array");
  } else {
    if (doc.sections.length === 0) err("manual.sections", "must not be empty");
    if (doc.sections.length > LIMITS.sections) {
      err("manual.sections", `has ${doc.sections.length} sections, the limit is ${LIMITS.sections}`);
    }
    doc.sections.forEach((s, si) => {
      const p = `manual.sections[${si}]`;
      if (!isObj(s)) return err(p, "must be an object");
      unknownKeys(s, SECTION_KEYS, p);
      id(s, "id", p);
      text(s, "title", p);
      if (s.audience !== undefined) text(s, "audience", p);
      if (!Array.isArray(s.blocks)) return err(`${p}.blocks`, "must be an array");
      if (s.blocks.length > LIMITS.blocksPerSection) {
        err(`${p}.blocks`, `has ${s.blocks.length} blocks, the limit is ${LIMITS.blocksPerSection}`);
      }
      s.blocks.forEach((b, bi) => block(b, `${p}.blocks[${bi}]`));
    });
  }

  if (taskTotal > LIMITS.tasks) err("manual", `has ${taskTotal} tasks, the limit is ${LIMITS.tasks}`);

  let bytes = 0;
  try {
    bytes = utf8Bytes(JSON.stringify(doc));
  } catch {
    err("manual", "cannot be written as JSON");
  }
  if (bytes > LIMITS.bytes) err("manual", `is ${bytes} bytes, the limit is ${LIMITS.bytes}`);

  return { ok: errors.length === 0, errors, warnings };
}

function isHttpsUrl(value) {
  if (!/^https:\/\/[^\s/?#@\\]+[^\s]*$/i.test(value)) return false;
  try {
    const u = new URL(value);
    return u.protocol === "https:" && !!u.hostname && !u.username && !u.password;
  } catch {
    return false;
  }
}

/* ------------------------------------------------------------------ *
 * checklistFrom
 * ------------------------------------------------------------------ */

/**
 * The checklist for a run. `parts` is what the coordinator picked (a subset of
 * PICKABLE_PARTS); shift, cleaning and weekly are always in.
 *
 * Groups sort by `order` (blocks without one go after every block that has
 * one), then by document position. `checklist: false` tasks are left out;
 * `remind` tasks stay in with `remind: true` and never count. Parts and groups
 * with no tasks left are dropped. Never throws on a malformed document: what
 * it cannot read it skips.
 *
 * Task shape: { id, text, items: Item[], lead: boolean, remind: boolean }.
 */
export function checklistFrom(doc, parts) {
  const picked = new Set(Array.isArray(parts) ? parts.filter((p) => PICKABLE_PARTS.includes(p)) : []);
  const byPart = new Map(PARTS.map((p) => [p, []]));
  let position = 0;

  const sections = isObj(doc) && Array.isArray(doc.sections) ? doc.sections : [];
  for (const s of sections) {
    if (!isObj(s) || !Array.isArray(s.blocks)) continue;
    for (const b of s.blocks) {
      position++;
      if (!isObj(b) || b.type !== "tasks" || !byPart.has(b.part) || !Array.isArray(b.items)) continue;
      if (PICKABLE_PARTS.includes(b.part) && !picked.has(b.part)) continue;
      const tasks = [];
      for (const t of b.items) {
        if (!isObj(t) || typeof t.id !== "string" || typeof t.text !== "string") continue;
        if (t.checklist === false) continue;
        tasks.push({
          id: t.id,
          text: t.text,
          items: Array.isArray(t.items) ? t.items : [],
          lead: t.lead === true,
          remind: t.remind === true,
        });
      }
      if (!tasks.length) continue;
      byPart.get(b.part).push({
        id: typeof b.id === "string" ? b.id : "",
        title: typeof b.title === "string" ? b.title : "",
        order: typeof b.order === "number" && Number.isFinite(b.order) ? b.order : Infinity,
        position,
        tasks,
      });
    }
  }

  const out = [];
  for (const part of PARTS) {
    const groups = byPart.get(part);
    if (!groups.length) continue;
    groups.sort((a, b) => (a.order === b.order ? a.position - b.position : a.order < b.order ? -1 : 1));
    out.push({
      part,
      label: PART_LABELS[part],
      scope: PART_SCOPES[part],
      groups: groups.map(({ id, title, tasks }) => ({ id, title, tasks })),
    });
  }
  return out;
}

/* ------------------------------------------------------------------ *
 * progress
 * ------------------------------------------------------------------ */

function validTime(value) {
  return typeof value === "string" && value !== "" && Number.isFinite(Date.parse(value));
}

function boardEntry(list, taskId) {
  if (!Array.isArray(list)) return null;
  for (const e of list) {
    if (isObj(e) && e.task_id === taskId && validTime(e.at)) return e;
  }
  return null;
}

/**
 * Is this task done, and by whom? Own tick first; then, for day and week
 * scopes, the board's latest tick by anyone (the board comes from
 * studio_ops_board and may include this run's own last save).
 * @returns {null | { at: string, name: string|null, mine: boolean }}
 */
export function taskDone(task, scope, ticks, board) {
  if (!task || task.remind) return null;
  const own = isObj(ticks) ? ticks[task.id] : undefined;
  if (validTime(own)) return { at: own, name: null, mine: true };
  if (scope === "day" || scope === "week") {
    const e = boardEntry(isObj(board) ? board[scope] : null, task.id);
    if (e) return { at: e.at, name: typeof e.name === "string" ? e.name : null, mine: false };
  }
  return null;
}

/**
 * @returns {{ done: number, total: number, byPart: Record<string, { done: number, total: number }> }}
 *   remind tasks never count. Parts not in the checklist are absent from byPart.
 */
export function progressOf(checklist, ticks, board) {
  let done = 0;
  let total = 0;
  const byPart = {};
  for (const part of Array.isArray(checklist) ? checklist : []) {
    const tally = { done: 0, total: 0 };
    for (const g of part.groups || []) {
      for (const t of g.tasks || []) {
        if (t.remind) continue;
        tally.total++;
        if (taskDone(t, part.scope, ticks, board)) tally.done++;
      }
    }
    byPart[part.part] = tally;
    done += tally.done;
    total += tally.total;
  }
  return { done, total, byPart };
}

/* ------------------------------------------------------------------ *
 * Assigned tasks (README "Assigned tasks")
 * ------------------------------------------------------------------ */

/** The part every custom (the chair's own) assigned task gets. */
export const ASSIGNED_PART = "assigned";
/** Who an assignment is for, when not every shift. */
export const ASSIGN_SHIFTS = Object.freeze(["opening", "closing"]);
export const REPEATS = Object.freeze(["once", "weekly", "daily"]);
export const ASSIGN_LIMITS = Object.freeze({ text: 200, note: 80, skips: 60, perSlug: 300, rangeDays: 62 });
export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/;
// Keys the server ignores on save (they come back on every row).
const ASSIGN_READ_ONLY = new Set(["slug", "created_at", "updated_at", "updated_by", "updated_by_name", "employee_name"]);
const ASSIGN_KEYS = new Set([
  "id", "task_id", "text", "shift", "repeat", "on_date", "weekdays", "starts_on", "ends_on", "skip_dates", "at_time", "note",
  "employee_id",
]);

/** "YYYY-MM-DD" when it is a real calendar date, else null. */
export function cleanDate(value) {
  if (typeof value !== "string") return null;
  const m = DATE_RE.exec(value);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const t = new Date(Date.UTC(y, mo - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d ? value : null;
}

/** ISO weekday (1 = Monday ... 7 = Sunday) of a "YYYY-MM-DD" date, or 0. */
export function isoDow(date) {
  const ok = cleanDate(date);
  if (!ok) return 0;
  const [y, m, d] = ok.split("-").map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return dow === 0 ? 7 : dow;
}

/**
 * Every task of the document a chair can assign (any part; not remind, not
 * checklist: false), by id, with its group and document position (`pos`).
 * First occurrence wins.
 */
export function assignableTasks(doc) {
  const map = new Map();
  let pos = 0;
  const sections = isObj(doc) && Array.isArray(doc.sections) ? doc.sections : [];
  for (const s of sections) {
    if (!isObj(s) || !Array.isArray(s.blocks)) continue;
    for (const b of s.blocks) {
      if (!isObj(b) || b.type !== "tasks" || !PARTS.includes(b.part) || !Array.isArray(b.items)) continue;
      for (const t of b.items) {
        if (!isObj(t) || typeof t.id !== "string" || typeof t.text !== "string") continue;
        if (t.remind === true || t.checklist === false || map.has(t.id)) continue;
        map.set(t.id, {
          text: t.text,
          part: b.part,
          group_id: typeof b.id === "string" ? b.id : "",
          group_title: typeof b.title === "string" ? b.title : "",
          pos: pos++,
        });
      }
    }
  }
  return map;
}

/**
 * Checks and normalises one assignment, with the same rules as the server
 * (app_private.studio_ops_clean_assignment). See README "Assignments".
 *   task_id XOR text; shift null | "opening" | "closing"; repeat once | weekly | daily;
 *   once: on_date; weekly: weekdays (1..7, sorted, unique); weekly and daily:
 *   optional starts_on <= ends_on and skip_dates (sorted, unique, newest 60);
 *   at_time "HH:MM" optional; note at most 80, trimmed, empty is null;
 *   employee_id null (any coordinator) or a uuid (stored lower case). Whether
 *   that employee is a coordinator only the server knows ("bad-employee").
 * Fields that do not belong to the repeat kind are nulled without being read.
 * With `doc`, a manual task must be assignable (else reason "bad-task"), and
 * its shift is nulled when its part is opening or closing.
 * @returns {{ ok: boolean, assignment: object|null, errors: string[], reason: null|"bad-assignment"|"bad-task" }}
 */
export function validateAssignment(a, doc = null) {
  const errors = [];
  let badTask = false;
  if (!isObj(a)) return { ok: false, assignment: null, errors: ["assignment: must be an object"], reason: "bad-assignment" };
  for (const k of Object.keys(a)) {
    if (!ASSIGN_KEYS.has(k) && !ASSIGN_READ_ONLY.has(k)) errors.push(`${k}: unknown key`);
  }
  const out = {
    task_id: null, text: null, shift: null, repeat: null, on_date: null, weekdays: null,
    starts_on: null, ends_on: null, skip_dates: [], at_time: null, note: null, employee_id: null,
  };
  if (a.id !== undefined && a.id !== null) {
    if (typeof a.id !== "string" || !UUID_RE.test(a.id.toLowerCase())) errors.push("id: must be a uuid");
    else out.id = a.id.toLowerCase();
  }
  const hasTask = a.task_id !== undefined && a.task_id !== null;
  const hasText = a.text !== undefined && a.text !== null;
  let part = null;
  if (hasTask === hasText) errors.push("task_id, text: give exactly one");
  else if (hasTask) {
    if (typeof a.task_id !== "string" || !ID_RE.test(a.task_id)) errors.push("task_id: must be a task id");
    else {
      out.task_id = a.task_id;
      if (doc) {
        const t = assignableTasks(doc).get(a.task_id);
        if (!t) {
          badTask = true;
          errors.push(`task_id: "${a.task_id}" is not an assignable task`);
        } else part = t.part;
      }
    }
  } else {
    const text = typeof a.text === "string" ? a.text.trim() : "";
    if (typeof a.text !== "string" || !text) errors.push("text: must not be empty");
    else if (text.length > ASSIGN_LIMITS.text) errors.push(`text: is ${text.length} characters, the limit is ${ASSIGN_LIMITS.text}`);
    else out.text = text;
  }
  if (a.shift !== undefined && a.shift !== null) {
    if (!ASSIGN_SHIFTS.includes(a.shift)) errors.push('shift: must be "opening", "closing" or null');
    else out.shift = PICKABLE_PARTS.includes(part) ? null : a.shift;
  }
  if (!REPEATS.includes(a.repeat)) errors.push("repeat: must be once, weekly or daily");
  else out.repeat = a.repeat;
  if (out.repeat === "once") {
    out.on_date = cleanDate(a.on_date);
    if (!out.on_date) errors.push("on_date: a once assignment needs a date");
  }
  if (out.repeat === "weekly") {
    const list = Array.isArray(a.weekdays) ? a.weekdays : null;
    if (!list || !list.length || list.some((d) => !Number.isInteger(d) || d < 1 || d > 7)) {
      errors.push("weekdays: a weekly assignment needs ISO weekdays 1 to 7");
    } else out.weekdays = [...new Set(list)].sort((x, y) => x - y);
  }
  if (out.repeat === "weekly" || out.repeat === "daily") {
    for (const k of ["starts_on", "ends_on"]) {
      if (a[k] === undefined || a[k] === null) continue;
      out[k] = cleanDate(a[k]);
      if (!out[k]) errors.push(`${k}: must be a date`);
    }
    if (out.starts_on && out.ends_on && out.ends_on < out.starts_on) errors.push("ends_on: must not be before starts_on");
    if (a.skip_dates !== undefined && a.skip_dates !== null) {
      const list = Array.isArray(a.skip_dates) ? a.skip_dates.map(cleanDate) : null;
      if (!list || list.some((d) => !d)) errors.push("skip_dates: must be dates");
      else out.skip_dates = [...new Set(list)].sort().slice(-ASSIGN_LIMITS.skips);
    }
  }
  if (a.at_time !== undefined && a.at_time !== null) {
    const m = typeof a.at_time === "string" ? TIME_RE.exec(a.at_time) : null;
    if (!m) errors.push("at_time: must be HH:MM");
    else out.at_time = `${m[1]}:${m[2]}`;
  }
  if (a.note !== undefined && a.note !== null) {
    if (typeof a.note !== "string") errors.push("note: must be a string");
    else {
      const note = a.note.trim();
      if (note.length > ASSIGN_LIMITS.note) errors.push(`note: is ${note.length} characters, the limit is ${ASSIGN_LIMITS.note}`);
      else out.note = note || null;
    }
  }
  if (a.employee_id !== undefined && a.employee_id !== null) {
    if (typeof a.employee_id !== "string" || !UUID_RE.test(a.employee_id.toLowerCase())) errors.push("employee_id: must be a uuid or null");
    else out.employee_id = a.employee_id.toLowerCase();
  }
  const ok = errors.length === 0;
  return { ok, assignment: ok ? out : null, errors, reason: ok ? null : badTask ? "bad-task" : "bad-assignment" };
}

/** Does a stored assignment apply on a Chicago date ("YYYY-MM-DD")? */
export function appliesOn(a, date) {
  const d = cleanDate(date);
  if (!isObj(a) || !d) return false;
  if (a.repeat === "once") return a.on_date === d;
  if (a.repeat !== "daily" && a.repeat !== "weekly") return false;
  if (typeof a.starts_on === "string" && d < a.starts_on) return false;
  if (typeof a.ends_on === "string" && d > a.ends_on) return false;
  if (Array.isArray(a.skip_dates) && a.skip_dates.includes(d)) return false;
  if (a.repeat === "weekly") return Array.isArray(a.weekdays) && a.weekdays.includes(isoDow(d));
  return true;
}

const WHEN_RANK = { opening: 0, closing: 2 };

/**
 * The resolved assigned list for a date, in the order coordinators see it
 * (same output as app_private.studio_ops_resolve_assignments):
 *   { key, assignment_id, task_id, text, note, time, when, repeat, part, scope,
 *     group_id, group_title, employee_id }
 * key = assignment id. scope is "day" for every item. employee_id is the one
 * coordinator the item is for (lower case), or null for anyone. A manual assignment
 * resolves only while its task is assignable; `when` is the part for an
 * opening or closing task, else the assignment's shift. Order: opening, then
 * every shift, then closing; then time (none last); then manual tasks in
 * document order, custom after; then created_at, then id.
 */
export function resolveAssignments(doc, assignments, date) {
  const tasks = assignableTasks(doc);
  const rows = [];
  for (const a of Array.isArray(assignments) ? assignments : []) {
    if (!isObj(a) || typeof a.id !== "string" || !appliesOn(a, date)) continue;
    const time = typeof a.at_time === "string" && TIME_RE.test(a.at_time) ? a.at_time.slice(0, 5) : null;
    const note = typeof a.note === "string" && a.note.trim() ? a.note : null;
    const shift = ASSIGN_SHIFTS.includes(a.shift) ? a.shift : null;
    const employee_id = typeof a.employee_id === "string" && UUID_RE.test(a.employee_id.toLowerCase()) ? a.employee_id.toLowerCase() : null;
    let item;
    let pos;
    if (typeof a.task_id === "string") {
      const t = tasks.get(a.task_id);
      if (!t) continue;
      pos = t.pos;
      item = {
        key: a.id, assignment_id: a.id, task_id: a.task_id, text: t.text, note, time,
        when: PICKABLE_PARTS.includes(t.part) ? t.part : shift,
        repeat: a.repeat, part: t.part, scope: "day", group_id: t.group_id, group_title: t.group_title, employee_id,
      };
    } else if (typeof a.text === "string") {
      pos = Infinity;
      item = {
        key: a.id, assignment_id: a.id, task_id: null, text: a.text, note, time, when: shift,
        repeat: a.repeat, part: ASSIGNED_PART, scope: "day", group_id: null, group_title: null, employee_id,
      };
    } else continue;
    rows.push({ item, pos, created: typeof a.created_at === "string" ? a.created_at : "" });
  }
  const cmp = (x, y) => (x < y ? -1 : x > y ? 1 : 0);
  rows.sort((x, y) => {
    const wx = WHEN_RANK[x.item.when] ?? 1;
    const wy = WHEN_RANK[y.item.when] ?? 1;
    if (wx !== wy) return wx - wy;
    if (x.item.time !== y.item.time) {
      if (x.item.time === null) return 1;
      if (y.item.time === null) return -1;
      return cmp(x.item.time, y.item.time);
    }
    if (x.pos !== y.pos) return x.pos === Infinity ? 1 : y.pos === Infinity ? -1 : x.pos - y.pos;
    return cmp(x.created, y.created) || cmp(x.item.key, y.item.key);
  });
  return rows.map((r) => r.item);
}

const LONG_WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const SHORT_DATE = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric" });

function shortDate(date) {
  const d = cleanDate(date);
  if (!d) return "";
  const [y, m, dd] = d.split("-").map(Number);
  return SHORT_DATE.format(new Date(Date.UTC(y, m - 1, dd)));
}

/** "Monday, Wednesday and Friday". */
export function joinWords(list) {
  if (list.length <= 1) return list.join("");
  return `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}`;
}

/**
 * The repeat in plain words: "This day only", "Every day", "Every weekday",
 * "Every Monday, Wednesday and Friday", plus " from Dec 8" and " until Dec 20".
 */
export function describeRepeat(a) {
  if (!isObj(a)) return "";
  if (a.repeat === "once") return "This day only";
  let base;
  if (a.repeat === "daily") base = "Every day";
  else if (a.repeat === "weekly") {
    const days = Array.isArray(a.weekdays) ? [...new Set(a.weekdays)].filter((d) => d >= 1 && d <= 7).sort((x, y) => x - y) : [];
    if (days.length === 7) base = "Every day";
    else if (days.join() === "1,2,3,4,5") base = "Every weekday";
    else base = `Every ${joinWords(days.map((d) => LONG_WEEKDAYS[d - 1]))}`;
  } else return "";
  if (cleanDate(a.starts_on)) base += ` from ${shortDate(a.starts_on)}`;
  if (cleanDate(a.ends_on)) base += ` until ${shortDate(a.ends_on)}`;
  return base;
}

/** "2:30 PM" for "14:30" (or "14:30:00"), "" for anything else. */
export function formatTime(value) {
  const m = typeof value === "string" ? TIME_RE.exec(value) : null;
  if (!m) return "";
  const h = Number(m[1]);
  return `${h % 12 === 0 ? 12 : h % 12}:${m[2]} ${h < 12 ? "AM" : "PM"}`;
}

/** Who a resolved item is for: its `when`, or (an answer without one) the opening or closing part. */
function whenOf(a) {
  if (ASSIGN_SHIFTS.includes(a.when)) return a.when;
  if (a.when === undefined && PICKABLE_PARTS.includes(a.part)) return a.part;
  return null;
}

/**
 * Is a board item for the run with this punch? An item for anyone
 * (`for_punches` null or absent) is for every run; a person's item only for a
 * run linked to one of that person's open punches. A run without a punch (a
 * typed name) never gets a person's item.
 */
export function forPunch(item, punchId) {
  if (!isObj(item)) return false;
  if (item.for_punches === null || item.for_punches === undefined) return true;
  if (!Array.isArray(item.for_punches) || typeof punchId !== "string" || !punchId) return false;
  const p = punchId.toLowerCase();
  return item.for_punches.some((x) => typeof x === "string" && x.toLowerCase() === p);
}

/**
 * The assigned items that apply to a run: an item is for every shift (`when`
 * null), or for the opening or closing shift and applies only when the run's
 * parts include it; and it is for anyone, or for the person whose punch the
 * run is linked to (forPunch).
 */
export function assignedFor(assigned, parts, punchId = null) {
  const picked = new Set(Array.isArray(parts) ? parts : []);
  return (Array.isArray(assigned) ? assigned : []).filter((a) => {
    if (!isObj(a) || !forPunch(a, punchId)) return false;
    const w = whenOf(a);
    return w === null || picked.has(w);
  });
}

/**
 * The resolved items (resolveAssignments) for one employee: every item for
 * anyone, plus that employee's own. With no employee (a typed-name run) only
 * the items for anyone. The server's rule for what a run counts
 * (app_private.studio_ops_for_employee).
 */
export function forEmployee(assigned, employeeId) {
  const id = typeof employeeId === "string" ? employeeId.toLowerCase() : null;
  return (Array.isArray(assigned) ? assigned : []).filter(
    (a) => isObj(a) && (typeof a.employee_id !== "string" || (id !== null && a.employee_id.toLowerCase() === id)),
  );
}

/**
 * Progress on the assigned items (pass them through assignedFor first; with
 * punchId, a person's item for someone else is left out here too).
 * A row is done by the run's own tick on its key, else (day and week scopes)
 * by the board's latest tick for its key.
 * @returns {{ done: number, total: number, open: object[], rows: object[] }}
 *   rows: [ { ...item, done: null | { at, name, mine } } ]
 */
export function assignedProgress(assigned, ticks, board, punchId = null) {
  const rows = [];
  const open = [];
  let done = 0;
  for (const item of Array.isArray(assigned) ? assigned : []) {
    if (!isObj(item) || typeof item.key !== "string" || !forPunch(item, punchId)) continue;
    const d = taskDone({ id: item.key }, item.scope, ticks, board);
    rows.push({ ...item, done: d });
    if (d) done++;
    else open.push(item);
  }
  return { done, total: rows.length, open, rows };
}

/**
 * The normal checklist with the assigned manual tasks taken out (they are
 * shown in their own list). Groups and parts left empty are dropped.
 */
export function restChecklist(checklist, assigned) {
  const ids = new Set(
    (Array.isArray(assigned) ? assigned : []).filter((a) => isObj(a) && typeof a.task_id === "string").map((a) => a.task_id),
  );
  return (Array.isArray(checklist) ? checklist : [])
    .map((part) => ({
      ...part,
      groups: (part.groups || [])
        .map((g) => ({ ...g, tasks: (g.tasks || []).filter((t) => !ids.has(t.id)) }))
        .filter((g) => g.tasks.length > 0),
    }))
    .filter((part) => part.groups.length > 0);
}

/**
 * The ticks the submit snapshot reads: the run's own ticks, plus, for each
 * assigned manual task ticked under its assignment key, the task id with the
 * earliest such tick (a tick the run already has under the task id wins).
 */
export function snapshotTicks(ticks, assigned) {
  const own = isObj(ticks) ? ticks : {};
  const extra = {};
  for (const a of Array.isArray(assigned) ? assigned : []) {
    if (!isObj(a) || typeof a.task_id !== "string" || typeof own[a.key] !== "string") continue;
    if (extra[a.task_id] === undefined || own[a.key] < extra[a.task_id]) extra[a.task_id] = own[a.key];
  }
  return { ...extra, ...own };
}
