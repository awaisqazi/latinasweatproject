// Shift Tasks dashboard view (`studio_ops`): the pure logic behind
// ShiftTasksView, where a chair assigns the tasks coordinators must focus on.
// Contract: src/lib/opsManual/README.md ("Assignments").
//
// Every assigned task is one assignment with its own schedule: one day
// ("Just this day"), chosen weekdays ("Every week on") or every day, with
// optional From and Until dates, days it is skipped, a time and a note. The
// view keeps the slug's assignments and works out each shown day with
// resolveAssignments, the resolver the server runs too; the server's list only
// adds who ticked what (`done`). Every change saves at once.
//
// Text from the manual and from the chair is rendered as text, never HTML.

import {
  ASSIGN_LIMITS,
  PICKABLE_PARTS,
  appliesOn,
  assignableTasks,
  cleanDate,
  describeRepeat,
  formatTime,
  isoDow,
  resolveAssignments,
} from "../opsManual/schema.js";
import { chicagoDate, formatDay, formatTime as formatClock, formatWeekday, hasText } from "./studioOps.js";

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
export const WEEKDAY_NAMES = Object.freeze(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]);

/* ------------------------------------------------------------------ *
 * Days
 * ------------------------------------------------------------------ */

/** ISO weekday (1 = Monday ... 7 = Sunday) of a "YYYY-MM-DD" date, or 0. */
export function isoWeekdayOf(date) {
  return isoDow(date);
}

/** "Sunday" for a date, or "". */
export function weekdayName(date) {
  return WEEKDAY_NAMES[isoWeekdayOf(date) - 1] || "";
}

const SHORT_DAY = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "short" });
const MONTH_DAY = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric" });

function utc(date) {
  const m = DATE_RE.exec(String(date || ""));
  return m ? new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))) : null;
}

/** One cell of the week strip: { date, short: "Mon", day: "7", isToday }. */
export function dayCell(date, today) {
  const d = utc(date);
  if (!d) return { date, short: "", day: "", isToday: false };
  return { date, short: SHORT_DAY.format(d), day: String(d.getUTCDate()), isToday: date === today };
}

/** "Dec 7 to 13", "Nov 30 to Dec 6", or "Dec 28, 2026 to Jan 3, 2027" across years. */
export function weekLabel(dates) {
  const first = utc(dates?.[0]);
  const last = utc(dates?.[dates.length - 1]);
  if (!first || !last) return "";
  if (first.getUTCFullYear() !== last.getUTCFullYear()) {
    return `${MONTH_DAY.format(first)}, ${first.getUTCFullYear()} to ${MONTH_DAY.format(last)}, ${last.getUTCFullYear()}`;
  }
  if (first.getUTCMonth() === last.getUTCMonth()) return `${MONTH_DAY.format(first)} to ${last.getUTCDate()}`;
  return `${MONTH_DAY.format(first)} to ${MONTH_DAY.format(last)}`;
}

const LONG_DAY = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "long", month: "short", day: "numeric" });
const LONG_DAY_YEAR = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "long", month: "short", day: "numeric", year: "numeric" });

/** "Sunday, Dec 6" for the day heading; the year is added when it is not today's year. */
export function longDay(date, today = "") {
  const d = utc(date);
  if (!d) return "";
  const otherYear = DATE_RE.test(String(today || "")) && String(today).slice(0, 4) !== String(date).slice(0, 4);
  return (otherYear ? LONG_DAY_YEAR : LONG_DAY).format(d);
}

/** The one line shown on a past day instead of the editing controls. */
export const PAST_DAY_LINE = "This day has passed, so its tasks can no longer be changed.";

/* ------------------------------------------------------------------ *
 * Wording and choices
 * ------------------------------------------------------------------ */

const SHOWN_TO_ALL = "Shown to every coordinator on shift unless you set it for the opening or closing shift.";

/** Part headings in "Pick from the manual". */
export const LIBRARY_PART_LABELS = Object.freeze({
  opening: "Opening shift",
  shift: "During the shift",
  cleaning: "Maintenance",
  weekly: "This week",
  closing: "Closing shift",
});

/** The one line under a part heading. */
export const LIBRARY_PART_HINTS = Object.freeze({
  opening: "Only shown to the coordinator who opens.",
  closing: "Only shown to the coordinator who closes.",
  shift: SHOWN_TO_ALL,
  cleaning: SHOWN_TO_ALL,
  weekly: SHOWN_TO_ALL,
});

/** The "For" select: value "" is every shift. */
export const WHEN_OPTIONS = Object.freeze([
  Object.freeze({ value: "", label: "Every shift" }),
  Object.freeze({ value: "opening", label: "Opening shift only" }),
  Object.freeze({ value: "closing", label: "Closing shift only" }),
]);

/** The "Repeats" radios. */
export const REPEAT_CHOICES = Object.freeze([
  Object.freeze({ value: "once", label: "Just this day" }),
  Object.freeze({ value: "weekly", label: "Every week on" }),
  Object.freeze({ value: "daily", label: "Every day" }),
]);

/** The seven weekday boxes, Monday first (ISO numbers). */
export const WEEKDAY_CHOICES = Object.freeze(
  WEEKDAY_NAMES.map((long, i) => Object.freeze({ value: i + 1, short: long.slice(0, 3), long })),
);

/** "opening" or "closing" for a part that fixes who sees its tasks, else null. */
export function fixedWhen(part) {
  return PICKABLE_PARTS.includes(part) ? part : null;
}

/** Why "For" is not shown for an opening or closing task of the manual. */
export function fixedWhenLine(part) {
  if (part === "opening") return "Only the coordinator who opens sees it, because it is an opening task.";
  if (part === "closing") return "Only the coordinator who closes sees it, because it is a closing task.";
  return "";
}

/** "Opening shift", "Closing shift" or "Every shift". */
export function whoLabel(when) {
  if (when === "opening") return "Opening shift";
  if (when === "closing") return "Closing shift";
  return "Every shift";
}

/**
 * "For Ana Rivera" when the task is for one coordinator, else "". The name is
 * the row's employee_name, else the coordinators list's.
 */
export function forLabel(item, row, coordinators = []) {
  const id = String((item && "employee_id" in item ? item.employee_id : row?.employee_id) ?? "").toLowerCase();
  if (!id) return "";
  const listed = (Array.isArray(coordinators) ? coordinators : []).find((c) => String(c?.id ?? "").toLowerCase() === id);
  const name = (hasText(row?.employee_name) ? row.employee_name : listed?.name || "").trim();
  return name ? `For ${name}` : "For one coordinator";
}

/** The room of a maintenance task (its group title), else "". */
export function roomOf(item) {
  return item?.part === "cleaning" && hasText(item.group_title) ? item.group_title.trim() : "";
}

/** Task ids of the library (groupLibrary output) in checklist order. */
export function libraryIds(library) {
  const out = [];
  for (const g of Array.isArray(library) ? library : []) {
    for (const t of Array.isArray(g?.tasks) ? g.tasks : []) if (t && typeof t.id === "string") out.push(t.id);
  }
  return out;
}

/* ------------------------------------------------------------------ *
 * Done
 * ------------------------------------------------------------------ */

/** "Done, Ana R. 9:12 AM"; the weekday is added when the tick was on another day. */
export function doneByLine(entry, date) {
  if (!entry?.at) return "";
  const time = formatClock(entry.at);
  const day = chicagoDate(entry.at);
  const when = date && day && day !== date ? `${formatWeekday(entry.at)} ${time}` : time;
  return hasText(entry.name) ? `Done, ${entry.name.trim()} ${when}` : `Done ${when}`;
}

/** The done part of a row: who ticked it, else "Not done yet" today, "Not done" before, nothing ahead. */
export function doneText(item, date, today) {
  if (item?.done?.at) return doneByLine(item.done, date);
  if (!DATE_RE.test(String(date || "")) || !DATE_RE.test(String(today || "")) || date > today) return "";
  return date === today ? "Not done yet" : "Not done";
}

/** "5 of 12 done so far today", "5 of 12 were done" for a past day, "" ahead or when empty. */
export function progressLine(items, date, today) {
  const list = Array.isArray(items) ? items : [];
  if (!list.length || !DATE_RE.test(String(date || "")) || !DATE_RE.test(String(today || "")) || date > today) return "";
  const n = list.filter((a) => a?.done?.at).length;
  return date === today ? `${n} of ${list.length} done so far today` : `${n} of ${list.length} were done`;
}

/** "1 task assigned", "4 tasks assigned", "Nothing assigned yet". */
export function countLine(n) {
  if (!n) return "Nothing assigned yet";
  return n === 1 ? "1 task assigned" : `${n} tasks assigned`;
}

/**
 * A row's facts, joined with " · ": time, which shift, the person it is for
 * (forLabel), the repeat in words, the note, and the done state. `row` is the
 * stored assignment (for the repeat's days and bounds); without it the item's
 * own `repeat` is used.
 */
export function factsLine(item, row, { date = "", today = "", coordinators = [] } = {}) {
  const note = item?.note ?? row?.note;
  const bits = [
    formatTime(item?.time ?? row?.at_time),
    whoLabel(item?.when ?? row?.shift),
    forLabel(item, row, coordinators),
    describeRepeat(row || { repeat: item?.repeat }),
    hasText(note) ? note.trim() : "",
    doneText(item, date, today),
  ];
  return bits.filter(Boolean).join(" · ");
}

/* ------------------------------------------------------------------ *
 * Days from the assignments
 * ------------------------------------------------------------------ */

/** { date: Map(key -> { name, at }) } from the server's `days`. */
export function doneIndexFrom(days) {
  const out = {};
  for (const [date, list] of Object.entries(days && typeof days === "object" ? days : {})) {
    const map = new Map();
    for (const a of Array.isArray(list) ? list : []) {
      if (a && typeof a.key === "string" && a.done?.at) map.set(a.key, a.done);
    }
    out[date] = map;
  }
  return out;
}

/**
 * Each date's resolved list, worked out here from the assignments (so a
 * change shows before the server answers), with `done` from doneIndex.
 */
export function daysFrom(doc, assignments, dates, doneIndex = {}) {
  const out = {};
  for (const d of Array.isArray(dates) ? dates : []) {
    const done = doneIndex[d] || new Map();
    out[d] = resolveAssignments(doc, assignments, d).map((a) => ({ ...a, done: done.get(a.key) || null }));
  }
  return out;
}

/** What WeekStrip reads: { date: { assigned } }. */
export function weekStripPlans(days) {
  const out = {};
  for (const [d, list] of Object.entries(days || {})) out[d] = { assigned: Array.isArray(list) ? list : [] };
  return out;
}

/** Map of task id -> the day's items of that manual task (a task can be assigned twice). */
export function tickedOn(items) {
  const map = new Map();
  for (const a of Array.isArray(items) ? items : []) {
    if (!a || typeof a.task_id !== "string") continue;
    if (!map.has(a.task_id)) map.set(a.task_id, []);
    map.get(a.task_id).push(a);
  }
  return map;
}

/** The repeating assignments of a task that are skipped on a date (and would apply there otherwise). */
export function skippedOn(assignments, taskId, date) {
  return (Array.isArray(assignments) ? assignments : []).filter(
    (a) =>
      a &&
      a.task_id === taskId &&
      a.repeat !== "once" &&
      Array.isArray(a.skip_dates) &&
      a.skip_dates.includes(date) &&
      appliesOn({ ...a, skip_dates: [] }, date),
  );
}

/** The stored assignment behind a resolved item. */
export function rowOf(assignments, key) {
  return (Array.isArray(assignments) ? assignments : []).find((a) => a && a.id === key) || null;
}

/* ------------------------------------------------------------------ *
 * New assignments and the editor
 * ------------------------------------------------------------------ */

/** A "Just this day", every-shift assignment of a manual task or the chair's words. */
export function newOnce({ task_id = null, text = null } = {}, date) {
  return {
    task_id: task_id || null,
    text: task_id ? null : String(text ?? "").trim(),
    shift: null,
    repeat: "once",
    on_date: date,
    weekdays: null,
    starts_on: null,
    ends_on: null,
    skip_dates: [],
    at_time: null,
    note: null,
    employee_id: null,
  };
}

/** The editor's fields from a stored assignment (strings and arrays, never null). */
export function formFrom(row) {
  return {
    id: row?.id ?? null,
    task_id: row?.task_id ?? null,
    text: row?.task_id ? "" : String(row?.text ?? ""),
    shift: row?.shift === "opening" || row?.shift === "closing" ? row.shift : "",
    repeat: ["once", "weekly", "daily"].includes(row?.repeat) ? row.repeat : "once",
    on_date: cleanDate(row?.on_date) || "",
    weekdays: Array.isArray(row?.weekdays) ? [...row.weekdays] : [],
    starts_on: cleanDate(row?.starts_on) || "",
    ends_on: cleanDate(row?.ends_on) || "",
    skip_dates: Array.isArray(row?.skip_dates) ? [...row.skip_dates] : [],
    at_time: typeof row?.at_time === "string" ? row.at_time.slice(0, 5) : "",
    note: String(row?.note ?? ""),
    employee_id: typeof row?.employee_id === "string" && row.employee_id ? row.employee_id.toLowerCase() : "",
  };
}

/**
 * The form after picking another repeat. "Just this day" keeps the day being
 * looked at (`date`); "Every week on" starts with that day's weekday when no
 * day is ticked yet.
 */
export function switchRepeat(form, repeat, date) {
  const next = { ...form, repeat };
  if (repeat === "once") next.on_date = cleanDate(date) || form.on_date;
  if (repeat === "weekly" && !(form.weekdays || []).length) {
    const dow = isoDow(date || form.on_date);
    next.weekdays = dow ? [dow] : [];
  }
  return next;
}

/** Ticks or unticks one weekday box. */
export function toggleWeekday(form, day, on) {
  const set = new Set(form.weekdays || []);
  if (on) set.add(day);
  else set.delete(day);
  return { ...form, weekdays: [...set].sort((a, b) => a - b) };
}

/** What stops the form from saving, next to the field at fault: { text?, note?, weekdays?, on_date?, ends_on? }. */
export function formProblems(form) {
  const out = {};
  if (!form?.task_id) {
    const text = String(form?.text ?? "").trim();
    if (!text) out.text = "Write the task.";
    else if (text.length > ASSIGN_LIMITS.text) out.text = `Keep the task under ${ASSIGN_LIMITS.text} characters. It has ${text.length}.`;
  }
  const note = String(form?.note ?? "").trim();
  if (note.length > ASSIGN_LIMITS.note) out.note = `Keep the note to ${ASSIGN_LIMITS.note} characters. It has ${note.length}.`;
  if (form?.repeat === "weekly" && !(form.weekdays || []).length) out.weekdays = "Tick at least one day of the week.";
  if (form?.repeat === "once" && !cleanDate(form.on_date)) out.on_date = "This task needs a day.";
  if (form?.repeat !== "once" && form?.starts_on && form?.ends_on && form.ends_on < form.starts_on) {
    out.ends_on = "Until must be on or after From.";
  }
  return out;
}

/** The assignment to save from the editor's fields (only the fields its repeat uses). */
export function formToAssignment(form) {
  const repeating = form.repeat !== "once";
  const out = {
    task_id: form.task_id || null,
    text: form.task_id ? null : String(form.text ?? "").trim(),
    shift: form.shift || null,
    repeat: form.repeat,
    on_date: form.repeat === "once" ? form.on_date || null : null,
    weekdays: form.repeat === "weekly" ? [...(form.weekdays || [])] : null,
    starts_on: repeating ? form.starts_on || null : null,
    ends_on: repeating ? form.ends_on || null : null,
    skip_dates: repeating ? [...(form.skip_dates || [])] : [],
    at_time: form.at_time || null,
    note: String(form.note ?? "").trim() || null,
    employee_id: form.employee_id || null,
  };
  if (form.id) out.id = form.id;
  return out;
}

/**
 * Ids of the assignments someone else changed between two reads of the list
 * (the iPad, another window): rows of `before` whose updated_at is different
 * in `after`, or that are gone from it. Rows still being saved for the first
 * time (no stamp yet) are left out. Only meaningful while no change of this
 * page is on its way.
 */
export function changedElsewhere(before, after) {
  const next = new Map((Array.isArray(after) ? after : []).map((a) => [a?.id, a]));
  const ids = new Set();
  for (const a of Array.isArray(before) ? before : []) {
    if (!a || !a.updated_at) continue;
    const b = next.get(a.id);
    if (!b || b.updated_at !== a.updated_at) ids.add(a.id);
  }
  return ids;
}

/* ------------------------------------------------------------------ *
 * The "Repeating tasks" tab
 * ------------------------------------------------------------------ */

/**
 * The repeating assignments grouped by pattern: "Every day" first, then each
 * weekly pattern in weekday order ("Every Monday and Friday").
 * [ { label, items: [ { row, title, room, part, when, facts, skips, gone } ] } ]
 * skips: the skipped dates from `today` on. gone: its manual task is no longer
 * in the manual (it shows nowhere until removed).
 */
export function repeatingGroups(assignments, doc, today = "", coordinators = []) {
  const tasks = assignableTasks(doc);
  const groups = new Map();
  const rows = (Array.isArray(assignments) ? assignments : []).filter((a) => a && (a.repeat === "daily" || a.repeat === "weekly"));
  for (const row of rows) {
    const days = row.repeat === "weekly" && Array.isArray(row.weekdays) ? [...new Set(row.weekdays)].sort((x, y) => x - y) : [];
    const everyDay = row.repeat === "daily" || days.length === 7;
    const label = everyDay ? "Every day" : describeRepeat({ repeat: "weekly", weekdays: days });
    const rank = everyDay ? "0" : `1-${days.join("")}`;
    const t = row.task_id ? tasks.get(row.task_id) : null;
    const when = t && fixedWhen(t.part) ? t.part : row.shift || null;
    const item = {
      row,
      title: t ? t.text : row.task_id ? "" : String(row.text ?? ""),
      room: t && t.part === "cleaning" ? String(t.group_title || "") : "",
      part: t ? t.part : row.task_id ? null : "assigned",
      when,
      facts: [formatTime(row.at_time), whoLabel(when), forLabel(null, row, coordinators), describeRepeat(row), hasText(row.note) ? row.note.trim() : ""]
        .filter(Boolean)
        .join(" · "),
      skips: (Array.isArray(row.skip_dates) ? row.skip_dates : []).filter((d) => !today || d >= today).sort(),
      gone: !!row.task_id && !t,
    };
    if (!groups.has(rank)) groups.set(rank, { rank, label, items: [] });
    groups.get(rank).items.push(item);
  }
  return [...groups.values()]
    .sort((a, b) => (a.rank < b.rank ? -1 : a.rank > b.rank ? 1 : 0))
    .map(({ label, items }) => ({ label, items }));
}

/** "Mon, Dec 7" for a skipped date. */
export function skipLabel(date, today = "") {
  return formatDay(date, today);
}
