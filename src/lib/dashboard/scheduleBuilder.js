// Schedule builder (Studio Spaces): month plans for the class schedule.
// Pure helpers for the builder UI plus its data calls.
// Server contract: supabase/migrations/20261203120000_schedule_builder.sql
//
// Model
//   A plan is one calendar month (schedule_plans.month, "YYYY-MM-01"). Its
//   slots are class_schedule_slots rows with plan_id set; the database keeps
//   each slot's effective window equal to the plan's window. A slot is one
//   weekly class: room x day_of_week x start_time -> class_type + instructor.
//   carried_instructor / carried_class_type hold what the slot held in the
//   schedule the plan started from (null for slots added by hand).
//
// Conventions
//   - Days: day_of_week 0 = Sunday .. 6 = Saturday (as in Postgres). The
//     studio's week reads Monday first: iterate WEEK_ORDER.
//   - Times are "HH:MM" 24 hour strings. Postgres answers "HH:MM:SS"; hhmm()
//     normalizes, and every helper here calls it defensively.
//   - Dates are "YYYY-MM-DD" strings in studio time (America/Chicago).
//   - Names (instructors, formats) always match case- and trim-insensitively
//     through nameKey(). An instructor cell may list several people
//     ("A, B"); splitInstructors() reads it.
//
// Data calls never throw. Every one resolves to { data, error, code }:
// data is the result (or null / [] on failure), error is a plain sentence
// for the UI or null, code is the Postgres error code or null.

import {
  CLASS_ROOMS,
  DOW_FULL,
  DOW_LABELS,
  ROOM_SHORT,
  formatTime12,
  isConflictError,
  parseHistoryCsvRows,
} from "./spacesAdmin.js";

/** Studio-week day order, Monday first (values are day_of_week numbers). */
export const WEEK_ORDER = Object.freeze([1, 2, 3, 4, 5, 6, 0]);
export const TIME_ZONE = "America/Chicago";
/** Plan sources accepted by start_schedule_plan / refill_schedule_plan. */
export const PLAN_SOURCES = Object.freeze(["upload", "copy", "blank"]);
export const PLAN_STATUSES = Object.freeze(["draft", "final"]);
export const INSTRUCTOR_STATUSES = Object.freeze(["active", "paused", "former"]);
/** Most slots one upload may send to the plan RPCs. */
export const MAX_UPLOAD_SLOTS = 400;
export const HISTORY_BATCH_SIZE = 500;

export const PLAN_COLUMNS =
  "id, month, status, source, source_note, ends_on, notes, created_by, created_at, updated_at";
export const SLOT_COLUMNS =
  "id, plan_id, day_of_week, start_time, duration_minutes, class_type, instructor, room, active, effective_from, effective_until, notes, carried_instructor, carried_class_type, created_at, updated_at";
export const FORMAT_COLUMNS =
  "id, name, short_name, room, duration_minutes, active, sort_order, created_at, updated_at";
export const INSTRUCTOR_COLUMNS =
  "id, name, email, phone, status, weekly_max, notes, created_at, updated_at";
export const BOOKING_COLUMNS = "id, title, kind, space, starts_at, ends_at, notes";

/**
 * The class type of a class whose format is not decided yet (class_type
 * cannot be null). It is never a format in the formats list: the helpers
 * here do not report it as an unknown format, and the admin shows it as
 * "Format to decide" with a neutral look until a real format is picked.
 */
export const FORMAT_TO_DECIDE = "Format to decide";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const MONTH_SHORT = MONTH_NAMES.map((m) => m.slice(0, 3));
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})/;

/* ------------------------------------------------------------------ *
 * Small readers
 * ------------------------------------------------------------------ */

function hasText(value) {
  return typeof value === "string" && value.trim() !== "";
}

/**
 * The matching key for any person or format name: trimmed, inner spaces
 * collapsed, lower-cased. "  Yoga  Flow " and "yoga flow" share a key.
 * @param {string|null|undefined} name
 * @returns {string}
 */
export function nameKey(name) {
  return String(name ?? "").trim().replace(/\s+/g, " ").toLowerCase();
}

/**
 * True for the reserved "Format to decide" class type (any case or spacing).
 * @param {string|null|undefined} name
 * @returns {boolean}
 */
export function isFormatToDecide(name) {
  return nameKey(name) === nameKey(FORMAT_TO_DECIDE);
}

/**
 * The people named in an instructor cell ("A, B" -> ["A", "B"]), trimmed,
 * blanks dropped. Null or "" -> [].
 * @param {string|null|undefined} cell
 * @returns {string[]}
 */
export function splitInstructors(cell) {
  const parts = String(cell ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  // "Dana Lopez, Jr." is one person: a name suffix joins the name before it.
  const out = [];
  for (const p of parts) {
    if (out.length && NAME_SUFFIX.test(p)) out[out.length - 1] = `${out[out.length - 1]}, ${p}`;
    else out.push(p);
  }
  return out;
}
const NAME_SUFFIX = /^(jr|sr)\.?$|^(ii|iii|iv)$/i;

/**
 * Normalizes a time to "HH:MM" 24 hour ("6:00" -> "06:00",
 * "18:30:00" -> "18:30"). Returns "" when it does not parse.
 * @param {string|null|undefined} time
 * @returns {string}
 */
export function hhmm(time) {
  const m = /^\s*(\d{1,2}):(\d{2})/.exec(String(time ?? ""));
  if (!m) return "";
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return "";
  return `${String(h).padStart(2, "0")}:${m[2]}`;
}

/**
 * Minutes since midnight for "HH:MM" or "HH:MM:SS" (0 when unreadable).
 * @param {string} time
 * @returns {number}
 */
export function minutesOf(time) {
  const t = hhmm(time);
  if (!t) return 0;
  return Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
}

/** "6:00 AM" for a "HH:MM(:SS)" time. */
function time12(time) {
  return formatTime12(hhmm(time));
}

function slotStart(slot) {
  return minutesOf(slot?.start_time);
}
function slotEnd(slot) {
  return slotStart(slot) + (Number(slot?.duration_minutes) || 60);
}
function isActive(slot) {
  return slot && slot.active !== false;
}
function weekIndex(dow) {
  const i = WEEK_ORDER.indexOf(Number(dow));
  return i === -1 ? 7 : i;
}
function roomIndex(room) {
  const i = CLASS_ROOMS.indexOf(room);
  return i === -1 ? CLASS_ROOMS.length : i;
}
function sameSlot(a, b) {
  if (a === b) return true;
  return a?.id != null && b?.id != null && a.id === b.id;
}
function roomShort(room) {
  return ROOM_SHORT[room] || room || "";
}
function listText(items) {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}
function instructorKeys(cell) {
  return splitInstructors(cell).map(nameKey);
}

/** Day/time sort for slots: studio week order, then start time, then room. */
function compareSlotsByTime(a, b) {
  return (
    weekIndex(a.day_of_week) - weekIndex(b.day_of_week) ||
    slotStart(a) - slotStart(b) ||
    roomIndex(a.room) - roomIndex(b.room)
  );
}

/* ------------------------------------------------------------------ *
 * Months and dates
 * ------------------------------------------------------------------ */

const CHICAGO_PARTS = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** { date: "YYYY-MM-DD", minutes } in Chicago for an instant, or null. */
export function chicagoParts(value) {
  const ms = value instanceof Date ? value.getTime() : Date.parse(value);
  if (!Number.isFinite(ms)) return null;
  const parts = {};
  for (const p of CHICAGO_PARTS.formatToParts(new Date(ms))) parts[p.type] = p.value;
  const hour = Number(parts.hour) % 24;
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: hour * 60 + Number(parts.minute),
  };
}

/**
 * Today's date in Chicago, "YYYY-MM-DD".
 * @param {Date} [now]
 * @returns {string}
 */
export function chicagoToday(now = new Date()) {
  return chicagoParts(now)?.date || "";
}

/**
 * The first of the month for a "YYYY-MM-DD" string (or a Date, read in
 * Chicago). Returns "" when it does not parse.
 * @param {string|Date} value
 * @returns {string}
 */
export function monthStart(value) {
  const str = value instanceof Date ? chicagoToday(value) : String(value ?? "");
  const m = DATE_RE.exec(str) || /^(\d{4})-(\d{2})$/.exec(str);
  if (!m) return "";
  return `${m[1]}-${m[2]}-01`;
}

/**
 * Adds n months to a month ("2026-12-01", 1) -> "2027-01-01". Any date in
 * the month works as input; the answer is always a first of the month.
 * @param {string} monthStr
 * @param {number} n
 * @returns {string}
 */
export function addMonths(monthStr, n) {
  const start = monthStart(monthStr);
  if (!start) return "";
  const y = Number(start.slice(0, 4));
  const m = Number(start.slice(5, 7)) - 1 + Number(n || 0);
  const year = y + Math.floor(m / 12);
  const month = ((m % 12) + 12) % 12;
  return `${year}-${String(month + 1).padStart(2, "0")}-01`;
}

/**
 * The last day of the month, "YYYY-MM-DD".
 * @param {string} monthStr
 * @returns {string}
 */
export function monthEnd(monthStr) {
  const next = addMonths(monthStr, 1);
  return next ? addDays(next, -1) : "";
}

/**
 * "January 2027" for any date in that month.
 * @param {string} monthStr
 * @returns {string}
 */
export function monthLabel(monthStr) {
  const start = monthStart(monthStr);
  if (!start) return "";
  return `${MONTH_NAMES[Number(start.slice(5, 7)) - 1]} ${start.slice(0, 4)}`;
}

/**
 * The month the next plan is for: the first of the month after today.
 * @param {string} [todayStr] "YYYY-MM-DD", defaults to chicagoToday()
 * @returns {string}
 */
export function nextPlanMonth(todayStr) {
  return addMonths(todayStr || chicagoToday(), 1);
}

/**
 * The plan in force on a date: the plan with the greatest month on or
 * before that date's month, else null. Plans may come in any order.
 * @param {Array<{month: string}>} plans
 * @param {string} [todayStr] "YYYY-MM-DD", defaults to chicagoToday()
 * @returns {object|null}
 */
export function currentPlan(plans, todayStr) {
  const month = monthStart(todayStr || chicagoToday());
  if (!month) return null;
  let best = null;
  for (const p of plans || []) {
    const m = monthStart(p?.month);
    if (!m || m > month) continue;
    if (!best || m > monthStart(best.month)) best = p;
  }
  return best;
}

/**
 * Adds whole days to a "YYYY-MM-DD" date.
 * @param {string} dateStr
 * @param {number} n
 * @returns {string}
 */
export function addDays(dateStr, n) {
  const m = DATE_RE.exec(String(dateStr ?? ""));
  if (!m) return "";
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + Number(n || 0)));
  return d.toISOString().slice(0, 10);
}

/**
 * Day of week (0 = Sunday) of a "YYYY-MM-DD" date, or -1.
 * @param {string} dateStr
 * @returns {number}
 */
export function weekdayOf(dateStr) {
  const m = DATE_RE.exec(String(dateStr ?? ""));
  if (!m) return -1;
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))).getUTCDay();
}

/**
 * "Dec 3" for a "YYYY-MM-DD" date.
 * @param {string} dateStr
 * @returns {string}
 */
export function shortDate(dateStr) {
  const m = DATE_RE.exec(String(dateStr ?? ""));
  if (!m) return "";
  return `${MONTH_SHORT[Number(m[2]) - 1]} ${Number(m[3])}`;
}

/* ------------------------------------------------------------------ *
 * Format names
 * ------------------------------------------------------------------ */

const SHORT_NAMES = new Map(
  [
    ["High Intensity Interval Training (HIIT)", "HIIT"],
    ["Trap Camp: High Intensity Strength Training", "Trap Camp"],
    ["Yoga Sculpt: Sculpting for Longevity", "Sculpting for Longevity"],
    ["Chair Yoga / Yoga en Silla Bilingüe", "Chair Yoga"],
  ].map(([long, short]) => [nameKey(long), short]),
);

/**
 * The built-in short name for a long MarianaTek class type, or null.
 * @param {string} name
 * @returns {string|null}
 */
export function suggestShortName(name) {
  return SHORT_NAMES.get(nameKey(name)) || null;
}

function findFormat(name, formats) {
  if (!formats) return null;
  const key = nameKey(name);
  if (formats instanceof Map) return formats.get(key) || null;
  if (formats.formatByName instanceof Map) return formats.formatByName.get(key) || null;
  if (Array.isArray(formats)) return formats.find((f) => nameKey(f?.name) === key) || null;
  return null;
}

/**
 * Display name for a class format: the format row's short_name when set,
 * else the built-in short name, else the name itself.
 * @param {string} name
 * @param {Array<object>|Map<string,object>|{formatByName: Map}} [formats]
 *   format rows, a nameKey -> row Map, or a roster from buildRoster()
 * @returns {string}
 */
export function shortFormatName(name, formats) {
  const row = findFormat(name, formats);
  if (row && hasText(row.short_name)) return row.short_name.trim();
  return suggestShortName(name) || String(name ?? "").trim();
}

/* ------------------------------------------------------------------ *
 * MarianaTek upload
 * ------------------------------------------------------------------ */

const ROOM_ALIASES = new Map([
  ["la villita room", "La Villita Room"],
  ["little village room", "La Villita Room"],
  ["gage park room", "Gage Park Room"],
]);

const REQUIRED_COLUMNS = ["Class Date", "Class Time", "Classroom", "Class Type", "Instructors"];

function readUploadRow(r) {
  const date = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(r["Class Date"] ?? "").trim());
  const time = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(String(r["Class Time"] ?? "").trim());
  const classroom = String(r["Classroom"] ?? "").trim();
  const classType = String(r["Class Type"] ?? "").trim().replace(/\s+/g, " ");
  if (!date || !time || !classroom || !classType) return null;
  // 12 hour clock only: "13:00 PM" or "0:30 AM" is not a time.
  if (Number(time[1]) < 1 || Number(time[1]) > 12 || Number(time[2]) > 59) return null;
  let hour = Number(time[1]) % 12;
  if (/pm/i.test(time[3])) hour += 12;
  const sessionDate = `${date[3]}-${date[1].padStart(2, "0")}-${date[2].padStart(2, "0")}`;
  // "2/30/2026" is not a date (Date.UTC would roll it into March).
  if (addDays(sessionDate, 0) !== sessionDate) return null;
  const dow = weekdayOf(sessionDate);
  if (dow < 0) return null;
  const capacity = parseInt(String(r["Layout Capacity"] ?? "").trim(), 10);
  // Inner spaces collapse ("Ana  Prueba" is "Ana Prueba"): the roster sync
  // matches names on trimmed lower case only, so a doubled space would add
  // the same person twice.
  const instructor = splitInstructors(r["Instructors"]).map((n) => n.replace(/\s+/g, " ")).join(", ");
  return {
    date: sessionDate,
    time: `${String(hour).padStart(2, "0")}:${time[2]}`,
    dow,
    classroom,
    classType,
    instructor,
    names: splitInstructors(instructor),
    sub: String(r["Has Substitute?"] ?? "").trim().toLowerCase() === "true",
    capacity: Number.isFinite(capacity) ? capacity : null,
  };
}

/**
 * Reads CSV text into row objects keyed by the header line. Handles a byte
 * order mark, CRLF or LF line ends, and quoted fields holding commas,
 * doubled quotes and line breaks. Blank lines are ignored. A line with the
 * wrong number of fields is not guessed at: its line number goes in
 * `skipped` (numbered as a spreadsheet shows them, header = 1).
 * @param {string} text
 * @returns {{ rows: Array<Record<string,string>>, skipped: number[] }}
 */
export function readCsvText(text) {
  const src = String(text ?? "").replace(/^﻿/, "");
  const records = [];
  let field = "";
  let record = [];
  let quoted = false;
  let line = 1;
  let startLine = 1;
  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        quoted = false;
      } else {
        if (ch === "\n") line += 1;
        field += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ",") {
      record.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i += 1;
      record.push(field);
      records.push({ fields: record, line: startLine });
      record = [];
      field = "";
      line += 1;
      startLine = line;
    } else {
      field += ch;
    }
  }
  if (field !== "" || record.length) {
    record.push(field);
    records.push({ fields: record, line: startLine });
  }
  const filled = records.filter((r) => r.fields.some((f) => f.trim() !== ""));
  if (!filled.length) return { rows: [], skipped: [] };
  const headers = filled[0].fields.map((h) => h.trim());
  const rows = [];
  const skipped = [];
  for (const r of filled.slice(1)) {
    if (r.fields.length !== headers.length) {
      skipped.push(r.line);
      continue;
    }
    const row = {};
    headers.forEach((h, i) => {
      row[h] = r.fields[i].trim();
    });
    rows.push(row);
  }
  return { rows, skipped };
}

function compareSessions(a, b) {
  return a.date.localeCompare(b.date) || a.time.localeCompare(b.time) || a.order - b.order;
}

function changeText(prev, cur) {
  const typeChanged = nameKey(prev.class_type) !== nameKey(cur.class_type);
  const instChanged = nameKey(prev.instructor) !== nameKey(cur.instructor);
  const who = prev.instructor || "no instructor";
  if (typeChanged && instChanged) return `${prev.class_type} with ${who}`;
  if (typeChanged) return prev.class_type;
  return who;
}

/**
 * @typedef {object} UploadSlot
 * @property {string} room            "La Villita Room" | "Gage Park Room"
 * @property {number} day_of_week     0 = Sunday
 * @property {string} start_time      "HH:MM"
 * @property {number} duration_minutes always 60 (the export has no length)
 * @property {string} class_type      format of the latest regular session
 * @property {string} instructor      regular teacher ("A, B" when shared)
 * @property {number} sessions        sessions in the file, subs included
 * @property {string} last_date       "YYYY-MM-DD" of the last session
 * @property {string} note            "" or a short explanation
 * @property {string[]} subs          substitutes seen in this slot
 * @property {Array<{instructor: string, class_type: string, until: string}>} previous
 *   earlier regular teacher / format runs, oldest first
 */

/**
 * Collapses a MarianaTek "Class Session Utilization Details" export (rows
 * from geminiUtils.parseCSV) into a weekly pattern.
 *
 * Slots group by (classroom, weekday of the DATE, start time). A slot's
 * regular teacher and format come from its latest non-substitute session.
 * A slot is ended (listed in `ended`, not `slots`) when a later same-weekday
 * date shows classes in that room and this slot did not run on the last
 * such date. A "Little Village Room" row counts as La Villita Room; other
 * rooms (the Cafe) are skipped with one summary line in `errors`.
 *
 * @param {Array<Record<string,string>>} csvRows
 * @param {{ today?: string }} [options] today ("YYYY-MM-DD") filters historyRows
 * @returns {{
 *   ok: boolean,
 *   errors: string[],
 *   range: { from: string, to: string } | null,
 *   sessionCount: number,
 *   slots: UploadSlot[],
 *   ended: UploadSlot[],
 *   instructors: Array<{ name: string, formats: string[], sessions: number }>,
 *   formats: Array<{ name: string, room: string, sessions: number, rooms: Record<string, number> }>,
 *   rooms: Array<{ name: string, capacity: number|null }>,
 *   historyRows: object[],
 * }}
 */
export function parseScheduleUpload(csvRows, { today } = {}) {
  // Text is read here (readCsvText) so lines that do not parse are counted
  // instead of silently disappearing; rows from another reader still work.
  const read = typeof csvRows === "string" ? readCsvText(csvRows) : null;
  const rows = read ? read.rows : Array.isArray(csvRows) ? csvRows : [];
  const todayStr = today || chicagoToday();
  const empty = {
    ok: false,
    errors: [],
    range: null,
    sessionCount: 0,
    slots: [],
    ended: [],
    instructors: [],
    formats: [],
    rooms: [],
    historyRows: [],
  };

  const badLines = read?.skipped || [];
  const badLineText = badLines.length
    ? `${badLines.length} line${badLines.length === 1 ? "" : "s"} had the wrong number of columns and ${badLines.length === 1 ? "was" : "were"} left out (line ${badLines.slice(0, 8).join(", ")}${badLines.length > 8 ? ` and ${badLines.length - 8} more` : ""}). Export the file again before using it.`
    : "";
  if (!rows.length) {
    empty.errors.push("This file has no class sessions in it.");
    if (badLineText) empty.errors.push(badLineText);
    return empty;
  }
  const missing = REQUIRED_COLUMNS.filter((c) => !rows.some((r) => r && c in r));
  if (missing.length) {
    empty.errors.push(
      `This file is missing the ${listText(missing)} column${missing.length === 1 ? "" : "s"}. Export Class Session Utilization Details from MarianaTek and try again.`,
    );
    return empty;
  }

  const errors = badLineText ? [badLineText] : [];
  const unreadable = [];
  const otherRooms = new Map();
  const sessions = [];

  rows.forEach((r, i) => {
    const s = r && readUploadRow(r);
    if (!s) {
      unreadable.push(i + 2);
      return;
    }
    const room = ROOM_ALIASES.get(nameKey(s.classroom));
    if (!room) {
      otherRooms.set(s.classroom, (otherRooms.get(s.classroom) || 0) + 1);
      return;
    }
    sessions.push({ ...s, room, order: i });
  });
  sessions.sort(compareSessions);

  if (unreadable.length) {
    const shown = unreadable.slice(0, 8).join(", ");
    const more = unreadable.length > 8 ? ` and ${unreadable.length - 8} more` : "";
    errors.push(
      `${unreadable.length} row${unreadable.length === 1 ? "" : "s"} could not be read (row ${shown}${more}).`,
    );
  }
  if (otherRooms.size) {
    const total = [...otherRooms.values()].reduce((a, b) => a + b, 0);
    const named = [...otherRooms.entries()].map(([room, n]) => `${room}: ${n}`).join(", ");
    errors.push(`Skipped ${total} session${total === 1 ? "" : "s"} outside the class rooms (${named}).`);
  }
  if (!sessions.length) {
    errors.push("No La Villita or Gage Park sessions were found in this file.");
    return { ...empty, errors };
  }

  // Room x weekday -> date -> how many classes ran there that day.
  const roomDayDates = new Map();
  const groups = new Map();
  for (const s of sessions) {
    const rd = `${s.room}|${s.dow}`;
    if (!roomDayDates.has(rd)) roomDayDates.set(rd, new Map());
    const perDate = roomDayDates.get(rd);
    perDate.set(s.date, (perDate.get(s.date) || 0) + 1);
    const key = `${s.room}|${s.dow}|${s.time}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(s);
  }
  // A short day (under half the usual number of classes for that room and
  // weekday, such as Thanksgiving) does not decide which classes ended: the
  // reference is the room's last full day for that weekday. Without this, an
  // export ending on a holiday week drops every class that skipped the
  // holiday.
  const lastRoomDay = new Map();
  const shortDays = new Map();
  for (const [rd, perDate] of roomDayDates) {
    const dates = [...perDate.keys()].sort();
    const counts = [...perDate.values()].sort((a, b) => a - b);
    const usual = counts[Math.floor(counts.length / 2)];
    const full = dates.filter((d) => perDate.get(d) * 2 >= usual);
    shortDays.set(rd, new Set(dates.filter((d) => perDate.get(d) * 2 < usual)));
    lastRoomDay.set(rd, full.length ? full[full.length - 1] : dates[dates.length - 1]);
  }

  const slots = [];
  const ended = [];
  const endedSessions = new Set();

  for (const list of groups.values()) {
    const first = list[0];
    const regular = list.filter((s) => !s.sub);
    const pick = regular.length ? regular[regular.length - 1] : list[list.length - 1];

    // Runs of the same regular teacher + format, oldest first.
    const runs = [];
    for (const s of regular) {
      const last = runs[runs.length - 1];
      if (last && nameKey(last.instructor) === nameKey(s.instructor) && nameKey(last.class_type) === nameKey(s.classType)) {
        last.until = s.date;
      } else {
        runs.push({ instructor: s.instructor, class_type: s.classType, from: s.date, until: s.date });
      }
    }
    const previous = runs.slice(0, -1).map(({ instructor, class_type, until }) => ({ instructor, class_type, until }));

    let note = "";
    if (!regular.length) {
      note = "Only substitute sessions in the upload";
    } else if (previous.length) {
      const cur = runs[runs.length - 1];
      note = `Changed from ${changeText(previous[previous.length - 1], cur)} on ${shortDate(cur.from)}`;
    }

    const subs = [];
    const seenSubs = new Set();
    for (const s of list) {
      if (!s.sub) continue;
      for (const n of s.names) {
        if (!seenSubs.has(nameKey(n))) {
          seenSubs.add(nameKey(n));
          subs.push(n);
        }
      }
    }

    const lastDate = list[list.length - 1].date;
    const slot = {
      room: first.room,
      day_of_week: first.dow,
      start_time: first.time,
      duration_minutes: 60,
      class_type: pick.classType,
      instructor: pick.instructor,
      sessions: list.length,
      last_date: lastDate,
      note,
      subs,
      previous,
    };

    const rd = `${first.room}|${first.dow}`;
    const roomLast = lastRoomDay.get(rd);
    const short = shortDays.get(rd);
    const onlyShortDays = short.size > 0 && list.every((s) => short.has(s.date));
    if (onlyShortDays) {
      // A one-off on a short day (a holiday special) is not a weekly class.
      const dates = [...new Set(list.map((s) => s.date))].map(shortDate);
      slot.note = `Only ran on ${listText(dates)}, a day with fewer classes than usual`;
      ended.push(slot);
      for (const s of list) endedSessions.add(s);
    } else if (roomLast && lastDate < roomLast) {
      ended.push(slot);
      for (const s of list) endedSessions.add(s);
    } else {
      slots.push(slot);
    }
  }

  const bySlot = (a, b) => roomIndex(a.room) - roomIndex(b.room) || compareSlotsByTime(a, b);
  slots.sort(bySlot);
  ended.sort(bySlot);

  // Formats and their home room.
  const formats = new Map();
  for (const s of sessions) {
    const key = nameKey(s.classType);
    if (!formats.has(key)) {
      formats.set(key, { name: s.classType, sessions: 0, rooms: {}, current: {}, lastByRoom: {} });
    }
    const f = formats.get(key);
    f.sessions += 1;
    f.rooms[s.room] = (f.rooms[s.room] || 0) + 1;
    if (!endedSessions.has(s)) f.current[s.room] = (f.current[s.room] || 0) + 1;
    const stamp = `${s.date} ${s.time}`;
    if (!f.lastByRoom[s.room] || f.lastByRoom[s.room] < stamp) f.lastByRoom[s.room] = stamp;
  }
  const formatList = [...formats.values()]
    .map((f) => {
      const counts = Object.keys(f.current).length ? f.current : f.rooms;
      const room = Object.keys(counts).sort(
        (a, b) =>
          counts[b] - counts[a] ||
          String(f.lastByRoom[b]).localeCompare(String(f.lastByRoom[a])) ||
          roomIndex(a) - roomIndex(b),
      )[0];
      return { name: f.name, room, sessions: f.sessions, rooms: { ...f.rooms } };
    })
    .sort((a, b) => roomIndex(a.room) - roomIndex(b.room) || a.name.localeCompare(b.name));

  // Instructors: everyone who taught, subs included, credited per person.
  const people = new Map();
  for (const s of sessions) {
    for (const n of s.names) {
      const key = nameKey(n);
      if (!people.has(key)) people.set(key, { name: n, formats: new Map(), sessions: 0 });
      const p = people.get(key);
      p.sessions += 1;
      if (!p.formats.has(nameKey(s.classType))) p.formats.set(nameKey(s.classType), s.classType);
    }
  }
  const instructors = [...people.values()]
    .map((p) => ({ name: p.name, formats: [...p.formats.values()].sort(), sessions: p.sessions }))
    .sort((a, b) => a.name.localeCompare(b.name));

  // Room capacity: the most common Layout Capacity over the room's last
  // seven days of sessions (ties go to the larger). One small-layout class
  // (a 15 spot kids class) on the last day must not set the room's number.
  const latestInRoom = new Map();
  for (const s of sessions) latestInRoom.set(s.room, s.date);
  const rooms = CLASS_ROOMS.filter((r) => latestInRoom.has(r)).map((r) => {
    const floor = addDays(latestInRoom.get(r), -6);
    const counts = new Map();
    for (const s of sessions) {
      if (s.room !== r || s.date < floor || !(s.capacity > 0)) continue;
      counts.set(s.capacity, (counts.get(s.capacity) || 0) + 1);
    }
    const best = [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0];
    return { name: r, capacity: best ? best[0] : null };
  });

  const historyRows = parseHistoryCsvRows(rows).rows.filter(
    (r) => r.session_date < todayStr && addDays(r.session_date, 0) === r.session_date,
  );

  return {
    ok: slots.length > 0,
    errors,
    range: { from: sessions[0].date, to: sessions[sessions.length - 1].date },
    sessionCount: sessions.length,
    slots,
    ended,
    instructors,
    formats: formatList,
    rooms,
    historyRows,
  };
}

/**
 * The p_slots payload for start_schedule_plan / refill_schedule_plan.
 * Upload notes are not carried into the plan (they describe the upload).
 * @param {ReturnType<typeof parseScheduleUpload>} parsed
 * @param {{ includeEnded?: boolean }} [options]
 * @returns {Array<{room: string, day_of_week: number, start_time: string, duration_minutes: number, class_type: string, instructor: string|null}>}
 */
export function uploadToPlanSlots(parsed, { includeEnded = false } = {}) {
  const list = [...(parsed?.slots || []), ...(includeEnded ? parsed?.ended || [] : [])];
  return list.map((s) => ({
    room: s.room,
    day_of_week: s.day_of_week,
    start_time: hhmm(s.start_time),
    duration_minutes: s.duration_minutes || 60,
    class_type: s.class_type,
    instructor: hasText(s.instructor) ? s.instructor.trim() : null,
  }));
}

/**
 * The payload for sync_schedule_roster: every format with its home room and
 * suggested short name, and every instructor with the formats they taught.
 * @param {ReturnType<typeof parseScheduleUpload>} parsed
 * @returns {{ formats: Array<{name: string, room: string, short_name: string|null}>, instructors: Array<{name: string, formats: string[]}> }}
 */
export function uploadToRoster(parsed) {
  return {
    formats: (parsed?.formats || []).map((f) => ({
      name: f.name,
      room: f.room,
      short_name: suggestShortName(f.name),
    })),
    instructors: (parsed?.instructors || []).map((p) => ({ name: p.name, formats: [...p.formats] })),
  };
}

/* ------------------------------------------------------------------ *
 * Roster
 * ------------------------------------------------------------------ */

/**
 * Joins the roster tables into lookups.
 * @param {{ formats?: object[], instructors?: object[], links?: Array<{instructor_id: string, format_id: string}>, history?: Array<{instructor: string, class_type: string, classroom: string}>|null }} rows
 *   history: the rows of get_instructor_history_rooms (loadHistoryRooms), or
 *   null / left out when they are not loaded.
 * @returns {{
 *   formats: object[],
 *   formatByName: Map<string, object>,
 *   formatById: Map<string, object>,
 *   instructors: Array<object & { formatIds: Set<string>, formatNames: string[], rooms: string[] }>,
 *   instructorByName: Map<string, object>,
 *   instructorById: Map<string, object>,
 *   historyLoaded: boolean,
 * }}
 *   formats sorted by sort_order then name; instructors by name. Map keys
 *   are nameKey() values. Each instructor's rooms are the class rooms they
 *   may teach in (instructorRooms()); without history only the check marks
 *   count, and historyLoaded is false.
 */
export function buildRoster({ formats = [], instructors = [], links = [], history = null } = {}) {
  const fmts = [...(formats || [])].sort(
    (a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0) || String(a.name).localeCompare(String(b.name)),
  );
  const formatByName = new Map();
  const formatById = new Map();
  for (const f of fmts) {
    formatByName.set(nameKey(f.name), f);
    formatById.set(f.id, f);
  }
  const taught = historyRooms(history, formatByName);
  const idsFor = new Map();
  for (const l of links || []) {
    if (!idsFor.has(l.instructor_id)) idsFor.set(l.instructor_id, new Set());
    idsFor.get(l.instructor_id).add(l.format_id);
  }
  const list = [...(instructors || [])]
    .map((row) => {
      const formatIds = new Set([...(idsFor.get(row.id) || [])].filter((id) => formatById.has(id)));
      const formatNames = fmts.filter((f) => formatIds.has(f.id)).map((f) => f.name);
      const rooms = instructorRooms({ name: row.name, formatIds, formatById, taught });
      return { ...row, formatIds, formatNames, rooms };
    })
    .sort((a, b) => String(a.name).localeCompare(String(b.name)));
  const instructorByName = new Map();
  const instructorById = new Map();
  for (const p of list) {
    instructorByName.set(nameKey(p.name), p);
    instructorById.set(p.id, p);
  }
  return {
    formats: fmts,
    formatByName,
    formatById,
    instructors: list,
    instructorByName,
    instructorById,
    historyLoaded: Array.isArray(history),
  };
}

/* ------------------------------------------------------------------ *
 * Rooms a person may teach in
 *
 * The same rule as app_private.class_request_rooms in
 * supabase/migrations/20261208130000_class_request_rooms.sql. A person may
 * teach in a class room when EITHER
 *   1. they are checked off for at least one format whose home room is
 *      that room, OR
 *   2. history shows a session they taught whose class type is a known
 *      format with that home room, or whose recorded room is that room
 *      (the old building's Little Village Room is La Villita).
 * Names, class types and rooms match through nameKey(). No room at all
 * means nothing is on file: the public form then offers both rooms.
 * ------------------------------------------------------------------ */

const HISTORY_ROOM_ALIASES = new Map([
  ["la villita room", "La Villita Room"],
  ["la villita", "La Villita Room"],
  ["little village room", "La Villita Room"],
  ["little village", "La Villita Room"],
  ["gage park room", "Gage Park Room"],
  ["gage park", "Gage Park Room"],
]);

/**
 * The class room a recorded classroom stands for ("Little Village Room" ->
 * "La Villita Room"), or null for anything else (the Cafe, a typo).
 * @param {string|null|undefined} classroom
 * @returns {string|null}
 */
export function classRoomOf(classroom) {
  return HISTORY_ROOM_ALIASES.get(nameKey(classroom)) || null;
}

/**
 * Rooms each person has taught in, by nameKey of their name, read from
 * history rows ({ instructor, class_type, classroom }; one name per row, as
 * get_instructor_history_rooms answers). A row counts for its format's home
 * room (when the class type is a known format) and for its recorded room.
 * @param {Array<{instructor: string, class_type: string, classroom: string}>|null|undefined} history
 * @param {Map<string, object>} formatByName nameKey -> format (buildRoster)
 * @returns {Map<string, Set<string>>}
 */
export function historyRooms(history, formatByName = new Map()) {
  const out = new Map();
  for (const row of history || []) {
    const key = nameKey(row?.instructor);
    if (!key) continue;
    const found = [formatByName.get(nameKey(row.class_type))?.room, classRoomOf(row.classroom)].filter((r) => CLASS_ROOMS.includes(r));
    if (!found.length) continue;
    if (!out.has(key)) out.set(key, new Set());
    for (const r of found) out.get(key).add(r);
  }
  return out;
}

/**
 * The class rooms one person may teach in, in CLASS_ROOMS order ([] when
 * nothing is on file).
 * @param {{ name: string, formatIds?: Set<string>, formatById?: Map<string, object>, taught?: Map<string, Set<string>> }} args
 *   taught: historyRooms()
 * @returns {string[]}
 */
export function instructorRooms({ name, formatIds = new Set(), formatById = new Map(), taught = new Map() } = {}) {
  const have = new Set(taught.get(nameKey(name)) || []);
  for (const id of formatIds || []) {
    const room = formatById.get(id)?.room;
    if (room) have.add(room);
  }
  return CLASS_ROOMS.filter((r) => have.has(r));
}

/**
 * The plain "Rooms" fact for the manager: "La Villita", "Gage Park",
 * "Both", or "No room on file" (check their profile).
 * @param {string[]|null|undefined} rooms
 * @returns {string}
 */
export function roomsFact(rooms) {
  const list = CLASS_ROOMS.filter((r) => (rooms || []).includes(r));
  if (!list.length) return "No room on file";
  if (list.length === CLASS_ROOMS.length) return "Both";
  return ROOM_SHORT[list[0]];
}

/**
 * "Not checked off for La Villita" when the person has rooms on file and
 * the class room is not one of them, else null. Nothing on file, a person
 * not on the roster, or a room that is not a class room: null.
 * @param {{ rooms?: string[] }|null|undefined} person a roster person (buildRoster)
 * @param {string} room
 * @returns {string|null}
 */
export function roomWarning(person, room) {
  const rooms = Array.isArray(person?.rooms) ? person.rooms : [];
  if (!rooms.length || !CLASS_ROOMS.includes(room) || rooms.includes(room)) return null;
  return `Not checked off for ${ROOM_SHORT[room]}`;
}

/**
 * True when the instructor is checked off for the format (by name).
 * @param {object} instructor a roster instructor (from buildRoster)
 * @param {string} formatName
 * @param {ReturnType<typeof buildRoster>} roster
 * @returns {boolean}
 */
export function isEligible(instructor, formatName, roster) {
  const format = roster?.formatByName?.get(nameKey(formatName));
  return !!(format && instructor?.formatIds?.has(format.id));
}

/* ------------------------------------------------------------------ *
 * Grid
 * ------------------------------------------------------------------ */

/**
 * One room's weekly grid over ACTIVE slots.
 * @param {object[]} slots plan slots
 * @param {string} room
 * @returns {{ room: string, times: string[], days: readonly number[], cell: (dow: number, time: string) => object|undefined, count: number, openCount: number }}
 *   times are sorted "HH:MM"; cell() takes "HH:MM" or "HH:MM:SS".
 */
export function roomMatrix(slots, room) {
  const inRoom = (slots || []).filter((s) => isActive(s) && s.room === room);
  const cells = new Map();
  for (const s of [...inRoom].sort(compareSlotsByTime)) {
    const key = `${Number(s.day_of_week)}|${hhmm(s.start_time)}`;
    if (!cells.has(key)) cells.set(key, s);
  }
  const times = [...new Set(inRoom.map((s) => hhmm(s.start_time)))].sort();
  return {
    room,
    times,
    days: WEEK_ORDER,
    cell: (dow, time) => cells.get(`${Number(dow)}|${hhmm(time)}`),
    count: inRoom.length,
    openCount: inRoom.filter((s) => !hasText(s.instructor)).length,
  };
}

/**
 * Each instructor's active slots in the plan, by nameKey, sorted by day
 * (Monday first) and time. A shared slot ("A, B") is listed under both.
 * @param {object[]} planSlots
 * @returns {Map<string, object[]>}
 */
export function instructorLoad(planSlots) {
  const map = new Map();
  for (const s of planSlots || []) {
    if (!isActive(s)) continue;
    for (const key of new Set(instructorKeys(s.instructor))) {
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(s);
    }
  }
  for (const list of map.values()) list.sort(compareSlotsByTime);
  return map;
}

/* ------------------------------------------------------------------ *
 * Warnings
 * ------------------------------------------------------------------ */

function bookingDatesFor(slot, booking, plan) {
  const start = chicagoParts(booking.starts_at);
  const end = chicagoParts(booking.ends_at);
  if (!start || !end) return [];
  const from = plan?.month ? monthStart(plan.month) : "";
  const to = plan?.month ? monthEnd(plan.month) : "";
  const s0 = slotStart(slot);
  const s1 = slotEnd(slot);
  const dates = [];
  for (let d = start.date, guard = 0; d <= end.date && guard < 400; d = addDays(d, 1), guard += 1) {
    if (weekdayOf(d) !== Number(slot.day_of_week)) continue;
    if (from && (d < from || d > to)) continue;
    const b0 = d === start.date ? start.minutes : 0;
    const b1 = d === end.date ? end.minutes : 24 * 60;
    if (b0 < s1 && s0 < b1) dates.push(d);
  }
  return dates;
}

/**
 * Problems with one slot. Kinds:
 *   room_format        the format belongs to the other room
 *   unknown_format     the class type is not in class_formats
 *   unknown_instructor a name not on the instructor list
 *   not_eligible       not checked off for this format
 *   room_not_eligible  the room is not one they may teach in (they have
 *                      rooms on file and this is not one: roomWarning()),
 *                      when not_eligible does not already say so
 *   instructor_inactive paused or former
 *   double_booked      the same person teaches an overlapping class that day
 *   over_weekly_max    more slots in the plan than their weekly_max
 *   booking_clash      a space booking in the plan's month takes this room
 *                      on this weekday at an overlapping time
 * A class whose format is to decide (FORMAT_TO_DECIDE) gets no format
 * warning: it is not an unknown format.
 * An open slot (no instructor) only gets format, room and booking warnings.
 * @param {object} slot
 * @param {{ planSlots?: object[], roster?: ReturnType<typeof buildRoster>, bookings?: object[], plan?: {month: string} }} context
 * @returns {Array<{ kind: string, message: string }>}
 */
export function slotWarnings(slot, { planSlots = [], roster, bookings = [], plan } = {}) {
  const out = [];
  if (!slot) return out;

  const format = roster?.formatByName?.get(nameKey(slot.class_type)) || null;
  if (roster && hasText(slot.class_type) && !isFormatToDecide(slot.class_type)) {
    if (!format) {
      out.push({ kind: "unknown_format", message: `${slot.class_type.trim()} is not in the class formats list` });
    } else if (format.room !== slot.room) {
      out.push({ kind: "room_format", message: `${format.name} is a ${format.room} format` });
    }
  }

  const names = splitInstructors(slot.instructor);
  const several = names.length > 1;
  const others = (planSlots || []).filter((s) => isActive(s) && !sameSlot(s, slot));

  for (const name of names) {
    const key = nameKey(name);
    const person = roster?.instructorByName?.get(key) || null;
    if (roster && !person) {
      out.push({ kind: "unknown_instructor", message: `${name} is not on the instructor list` });
    }
    if (person && person.status !== "active") {
      out.push({
        kind: "instructor_inactive",
        message: person.status === "former" ? `${person.name} is a former instructor` : `${person.name} is paused`,
      });
    }
    const formatMissing = !!(person && format && !person.formatIds?.has(format.id));
    if (formatMissing) {
      out.push({
        kind: "not_eligible",
        message: several ? `${person.name} is not checked off for ${format.name}` : `Not checked off for ${format.name}`,
      });
    }
    // The room only gets its own warning when the format one is not there
    // already (a format in the wrong room, an unknown or undecided format).
    const roomNote = person && !formatMissing ? roomWarning(person, slot.room) : null;
    if (roomNote) {
      out.push({
        kind: "room_not_eligible",
        message: several ? `${person.name} is not checked off for ${roomShort(slot.room)}` : roomNote,
      });
    }

    const theirs = others.filter((s) => instructorKeys(s.instructor).includes(key));
    for (const o of theirs) {
      if (Number(o.day_of_week) !== Number(slot.day_of_week)) continue;
      if (slotStart(o) < slotEnd(slot) && slotStart(slot) < slotEnd(o)) {
        const text = `teaching ${o.class_type} in ${roomShort(o.room)} at ${time12(o.start_time)}`;
        out.push({ kind: "double_booked", message: several ? `${name} is also ${text}` : `Also ${text}` });
      }
    }

    const max = Number(person?.weekly_max);
    if (person && Number.isFinite(max) && max > 0) {
      // theirs never includes this slot, so this slot counts once.
      const total = theirs.length + 1;
      if (total > max) {
        out.push({
          kind: "over_weekly_max",
          message: `${several ? `${person.name} teaches` : "Teaches"} ${total} a week, over their max of ${max}`,
        });
      }
    }
  }

  const clashes = [];
  for (const b of bookings || []) {
    if (b?.space !== slot.room) continue;
    const dates = bookingDatesFor(slot, b, plan);
    if (dates.length) clashes.push({ b, dates });
  }
  for (const { b, dates } of clashes) {
    out.push({
      kind: "booking_clash",
      message: `Room booked for ${String(b.title || "a booking").trim()} on ${listText(dates.map(shortDate))}`,
    });
  }

  return out;
}

/* ------------------------------------------------------------------ *
 * Recommendations
 * ------------------------------------------------------------------ */

/**
 * @typedef {object} Rec
 * @property {object} instructor  roster instructor row (buildRoster)
 * @property {number} score
 * @property {boolean} eligible   checked off for the slot's format
 * @property {object|null} clash  the overlapping plan slot, if any
 * @property {string|null} roomWarning "Not checked off for La Villita" when
 *   the slot's room is not one they may teach in (roomWarning()), else null.
 *   It is also the first reason after a clash. Scores do not change.
 * @property {number} load        their other active slots in the plan
 * @property {boolean} current    already assigned to this slot
 * @property {string[]} reasons
 */

/**
 * Who should take a slot. Candidates are active roster instructors plus the
 * slot's current assignee(s) whatever their status.
 *   recommended: eligible, no clash, by score then name
 *   busy:        eligible but teaching an overlapping class that day
 *   others:      not eligible, no clash, by name
 * @param {{ slot: object, planSlots?: object[], roster: ReturnType<typeof buildRoster>, typeStats?: Array<{instructor: string, class_type: string, sessions: number, avg_checked_in: number}> }} args
 * @returns {{ recommended: Rec[], busy: Rec[], others: Rec[] }}
 */
export function recommendInstructors({ slot, planSlots = [], roster, typeStats } = {}) {
  const result = { recommended: [], busy: [], others: [] };
  if (!slot || !roster) return result;

  const currentKeys = new Set(instructorKeys(slot.instructor));
  const carriedKeys = new Set(instructorKeys(slot.carried_instructor));
  const typeKey = nameKey(slot.class_type);
  const format = roster.formatByName?.get(typeKey) || null;
  const typeLabel = format?.name || String(slot.class_type || "").trim();
  const others = (planSlots || []).filter((s) => isActive(s) && !sameSlot(s, slot));
  const load = instructorLoad(others);
  const stats = new Map();
  for (const row of typeStats || []) {
    stats.set(`${nameKey(row.instructor)}|${nameKey(row.class_type)}`, row);
  }
  const s0 = slotStart(slot);
  const s1 = slotEnd(slot);
  const dow = Number(slot.day_of_week);

  const candidates = (roster.instructors || []).filter(
    (p) => p.status === "active" || currentKeys.has(nameKey(p.name)),
  );

  for (const person of candidates) {
    const key = nameKey(person.name);
    const theirs = load.get(key) || [];
    const eligible = !!(format && person.formatIds?.has(format.id));
    const reasons = [];
    let score = 0;

    const clash =
      theirs.find((o) => Number(o.day_of_week) === dow && slotStart(o) < s1 && s0 < slotEnd(o)) || null;

    if (eligible) score += 100;
    if (carriedKeys.has(key)) {
      score += 40;
      reasons.push("Held this slot last month");
    }
    if (theirs.some((o) => nameKey(o.class_type) === typeKey)) {
      score += 10;
      reasons.push(`Teaches ${typeLabel} elsewhere in this plan`);
    }
    const sameTime = theirs.filter(
      (o) => Number(o.day_of_week) !== dow && hhmm(o.start_time) === hhmm(slot.start_time),
    );
    if (sameTime.length) {
      score += 8;
      const days = [...new Set(sameTime.map((o) => Number(o.day_of_week)))].sort((a, b) => weekIndex(a) - weekIndex(b));
      reasons.push(`Already teaches ${time12(slot.start_time)} on ${days.map((d) => DOW_LABELS[d]).join(", ")}`);
    }
    const sameDay = theirs.filter((o) => Number(o.day_of_week) === dow && o !== clash);
    const adjacent = sameDay.find((o) => slotEnd(o) === s0 || s1 === slotStart(o));
    if (adjacent) {
      score += 6;
      reasons.push(`Back to back with ${time12(adjacent.start_time)} ${adjacent.class_type}`);
    } else if (sameDay.length) {
      score += 3;
      reasons.push(`Already teaching on ${DOW_FULL[dow]}`);
    }

    const hist = stats.get(`${key}|${typeKey}`);
    if (hist) {
      const avg = Number(hist.avg_checked_in) || 0;
      const n = Number(hist.sessions) || 0;
      score += Math.min(15, avg / 2) + Math.min(5, n / 10);
      if (n > 0) {
        reasons.push(`Avg ${Math.round(avg)} checked in over ${n} ${typeLabel} class${n === 1 ? "" : "es"}`);
      }
    }

    const count = theirs.length;
    score -= 3 * count;
    reasons.push(count === 0 ? "Not on this plan yet" : `Teaches ${count} a week in this plan`);
    const max = Number(person.weekly_max);
    if (Number.isFinite(max) && max > 0 && count >= max) {
      score -= 60;
      reasons.push(`At their weekly max of ${max}`);
    }

    const roomNote = roomWarning(person, slot.room);
    if (roomNote) reasons.unshift(roomNote);
    if (clash) {
      reasons.unshift(`Teaching ${clash.class_type} in ${roomShort(clash.room)} at ${time12(clash.start_time)}`);
    }

    const rec = {
      instructor: person,
      score: Math.round(score * 10) / 10,
      eligible,
      clash,
      roomWarning: roomNote,
      load: count,
      current: currentKeys.has(key),
      reasons,
    };
    if (eligible && !clash) result.recommended.push(rec);
    else if (eligible) result.busy.push(rec);
    else if (!clash) result.others.push(rec);
  }

  const byName = (a, b) => String(a.instructor.name).localeCompare(String(b.instructor.name));
  const byScore = (a, b) => b.score - a.score || byName(a, b);
  result.recommended.sort(byScore);
  result.busy.sort(byScore);
  result.others.sort(byName);
  return result;
}

/* ------------------------------------------------------------------ *
 * Plan readers
 * ------------------------------------------------------------------ */

/**
 * What changed against the schedule the plan started from:
 * null (unchanged), "New slot", "Was Dana Reyes", "Was open",
 * "Was Yoga Flow", or "Was Yoga Flow with Dana Reyes".
 * @param {object} slot
 * @returns {string|null}
 */
export function describeChange(slot) {
  if (!slot) return null;
  if (!hasText(slot.carried_class_type) && !hasText(slot.carried_instructor)) return "New slot";
  const typeChanged = hasText(slot.carried_class_type) && nameKey(slot.carried_class_type) !== nameKey(slot.class_type);
  const a = instructorKeys(slot.instructor).sort().join("|");
  const b = instructorKeys(slot.carried_instructor).sort().join("|");
  const instChanged = a !== b;
  const was = hasText(slot.carried_instructor) ? slot.carried_instructor.trim() : "";
  if (typeChanged && instChanged) return `Was ${slot.carried_class_type.trim()} with ${was || "no instructor"}`;
  if (typeChanged) return `Was ${slot.carried_class_type.trim()}`;
  if (instChanged) return was ? `Was ${was}` : "Was open";
  return null;
}

/**
 * Counts for a plan's header.
 * @param {object[]} planSlots
 * @param {ReturnType<typeof buildRoster>} [roster]
 * @returns {{ total: number, open: number, byRoom: Record<string, {total: number, open: number}>, warnings: number, warningSlots: number, instructors: number, changed: number, undecided: number }}
 *   warnings counts slotWarnings() over every active slot (no bookings);
 *   undecided counts classes whose format is to decide.
 */
export function planSummary(planSlots, roster) {
  const active = (planSlots || []).filter(isActive);
  const byRoom = {};
  for (const r of CLASS_ROOMS) byRoom[r] = { total: 0, open: 0 };
  let open = 0;
  let warnings = 0;
  let warningSlots = 0;
  let changed = 0;
  let undecided = 0;
  const people = new Set();
  for (const s of active) {
    if (isFormatToDecide(s.class_type)) undecided += 1;
    if (!byRoom[s.room]) byRoom[s.room] = { total: 0, open: 0 };
    byRoom[s.room].total += 1;
    if (!hasText(s.instructor)) {
      open += 1;
      byRoom[s.room].open += 1;
    }
    for (const k of instructorKeys(s.instructor)) people.add(k);
    const w = slotWarnings(s, { planSlots: active, roster }).length;
    warnings += w;
    if (w) warningSlots += 1;
    if (describeChange(s)) changed += 1;
  }
  return { total: active.length, open, byRoom, warnings, warningSlots, instructors: people.size, changed, undecided };
}

/**
 * "Mon 6:00 AM · La Villita"
 * @param {object} slot
 * @returns {string}
 */
export function slotLabel(slot) {
  if (!slot) return "";
  return `${DOW_LABELS[Number(slot.day_of_week)] || ""} ${time12(slot.start_time)} · ${roomShort(slot.room)}`;
}

function csvCell(value) {
  const s = value == null ? "" : String(value);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/**
 * The plan's active slots as CSV (Day,Time,Room,Class,Instructor,Minutes,Notes),
 * sorted by room, studio week order and time. A class whose format is to
 * decide has an empty Class cell (so it is never typed in as a class type)
 * and its Notes start with "Format to decide".
 * @param {object[]} planSlots
 * @returns {string}
 */
export function planToCsv(planSlots) {
  const rows = (planSlots || [])
    .filter(isActive)
    .sort((a, b) => roomIndex(a.room) - roomIndex(b.room) || String(a.room).localeCompare(String(b.room)) || compareSlotsByTime(a, b));
  const lines = [["Day", "Time", "Room", "Class", "Instructor", "Minutes", "Notes"].join(",")];
  for (const s of rows) {
    lines.push(
      [
        DOW_FULL[Number(s.day_of_week)] || "",
        time12(s.start_time),
        s.room,
        isFormatToDecide(s.class_type) ? "" : s.class_type,
        s.instructor || "",
        s.duration_minutes || 60,
        isFormatToDecide(s.class_type) ? [FORMAT_TO_DECIDE, s.notes].filter(hasText).join(". ") : s.notes || "",
      ]
        .map(csvCell)
        .join(","),
    );
  }
  return `${lines.join("\r\n")}\r\n`;
}

/* ------------------------------------------------------------------ *
 * Roster views (Instructors and Rooms & Formats tabs)
 * ------------------------------------------------------------------ */

/**
 * The plan the roster screens measure load against: the plan in force
 * today, else the latest plan, else null.
 * @param {Array<{month: string}>} plans
 * @param {string} [todayStr]
 * @returns {object|null}
 */
export function referencePlan(plans, todayStr) {
  const now = currentPlan(plans, todayStr);
  if (now) return now;
  let latest = null;
  for (const p of plans || []) if (!latest || monthStart(p.month) > monthStart(latest.month)) latest = p;
  return latest;
}

/**
 * Filters roster instructors for the Instructors tab.
 * @param {ReturnType<typeof buildRoster>} roster
 * @param {{ query?: string, formatId?: string|null, status?: "active"|"paused"|"former"|"all", nothingChecked?: boolean, notOnPlan?: boolean, load?: Map<string, object[]> }} [filters]
 *   status defaults to "active"; nothingChecked counts ACTIVE formats only;
 *   load is instructorLoad() of the reference plan.
 * @returns {object[]} roster instructors, in roster order
 */
export function filterInstructors(roster, { query = "", formatId = null, status = "active", nothingChecked = false, notOnPlan = false, load = new Map() } = {}) {
  const q = nameKey(query);
  const activeIds = new Set((roster?.formats || []).filter((f) => f.active !== false).map((f) => f.id));
  return (roster?.instructors || []).filter((p) => {
    const st = INSTRUCTOR_STATUSES.includes(p.status) ? p.status : "active";
    if (status !== "all" && st !== status) return false;
    if (q && !nameKey(p.name).includes(q)) return false;
    if (formatId && !p.formatIds?.has(formatId)) return false;
    if (nothingChecked && [...(p.formatIds || [])].some((id) => activeIds.has(id))) return false;
    if (notOnPlan && (load.get(nameKey(p.name)) || []).length > 0) return false;
    return true;
  });
}

/**
 * Head counts for the Instructors summary line, over everyone who is not
 * former: { total, onPlan, nothingChecked, former }.
 * @param {ReturnType<typeof buildRoster>} roster
 * @param {Map<string, object[]>} [load] instructorLoad() of the reference plan
 */
export function rosterCounts(roster, load = new Map()) {
  const activeIds = new Set((roster?.formats || []).filter((f) => f.active !== false).map((f) => f.id));
  let total = 0;
  let onPlan = 0;
  let nothingChecked = 0;
  let former = 0;
  for (const p of roster?.instructors || []) {
    if (p.status === "former") {
      former += 1;
      continue;
    }
    total += 1;
    if ((load.get(nameKey(p.name)) || []).length) onPlan += 1;
    if (![...(p.formatIds || [])].some((id) => activeIds.has(id))) nothingChecked += 1;
  }
  return { total, onPlan, nothingChecked, former };
}

/**
 * Short names of the ACTIVE formats an instructor is checked off for, in
 * roster.formats order ("Flow, Sculpt, Pilates" once joined).
 * @param {object} person a roster instructor (from buildRoster)
 * @param {ReturnType<typeof buildRoster>} roster
 * @returns {string[]}
 */
export function checkedFormatShortNames(person, roster) {
  const ids = person?.formatIds;
  if (!ids || !ids.size) return [];
  return (roster?.formats || [])
    .filter((f) => f.active !== false && ids.has(f.id))
    .map((f) => shortFormatName(f.name, roster));
}

/**
 * Per format id: how many instructors are checked off for it and how many
 * active plan slots use it. { instructors, weekly }.
 * @param {ReturnType<typeof buildRoster>} roster
 * @param {object[]} planSlots
 * @returns {Map<string, {instructors: number, weekly: number}>}
 */
export function formatUsage(roster, planSlots) {
  const out = new Map();
  for (const f of roster?.formats || []) out.set(f.id, { instructors: 0, weekly: 0 });
  for (const p of roster?.instructors || []) {
    for (const id of p.formatIds || []) if (out.has(id)) out.get(id).instructors += 1;
  }
  for (const s of planSlots || []) {
    if (!isActive(s)) continue;
    const f = roster?.formatByName?.get(nameKey(s.class_type));
    if (f && out.has(f.id)) out.get(f.id).weekly += 1;
  }
  return out;
}

/**
 * Class names on the plan that are not in the formats list at all (active
 * or archived), each with the room most of its slots use. "Format to
 * decide" is not a format, so it is never listed here.
 * [{ name, room, count }], by room order then most used.
 * @param {object[]} planSlots
 * @param {ReturnType<typeof buildRoster>} roster
 */
export function unlistedFormats(planSlots, roster) {
  const groups = new Map();
  for (const s of planSlots || []) {
    if (!isActive(s) || !hasText(s.class_type) || isFormatToDecide(s.class_type)) continue;
    const key = nameKey(s.class_type);
    if (roster?.formatByName?.has(key)) continue;
    if (!groups.has(key)) groups.set(key, { name: s.class_type.trim().replace(/\s+/g, " "), rooms: new Map(), count: 0 });
    const g = groups.get(key);
    g.count += 1;
    g.rooms.set(s.room, (g.rooms.get(s.room) || 0) + 1);
  }
  return [...groups.values()]
    .map((g) => {
      const room = [...g.rooms.entries()].sort((a, b) => b[1] - a[1] || roomIndex(a[0]) - roomIndex(b[0]))[0][0];
      return { name: g.name, room, count: g.count };
    })
    .sort((a, b) => roomIndex(a.room) - roomIndex(b.room) || b.count - a.count || a.name.localeCompare(b.name));
}

/**
 * Splits class_history rows into sessions before a date (safe to import:
 * their attendance is final) and the rest (left for a later upload).
 * @param {object[]} rows rows with session_date "YYYY-MM-DD"
 * @param {string} todayStr
 * @returns {{ past: object[], future: object[] }}
 */
export function splitHistoryRows(rows, todayStr) {
  const past = [];
  const future = [];
  for (const r of rows || []) (String(r?.session_date || "") < todayStr ? past : future).push(r);
  return { past, future };
}

/* ------------------------------------------------------------------ *
 * Data calls: { data, error, code }, never throw
 * ------------------------------------------------------------------ */

const ACCESS_ERROR = "Your account does not have Studio Spaces access.";
const PASS_THROUGH = new Set(["P0001", "P0002", "22023", "23505"]);

function sentence(text) {
  const t = String(text || "").trim().replace(/\b0(\d:\d\d [AP]M)/g, "$1");
  if (!t) return "";
  const s = t[0].toUpperCase() + t.slice(1);
  return /[.!?]$/.test(s) ? s : `${s}.`;
}

/** Plain sentence for a Supabase error. */
function readable(error, fallback, uniqueText) {
  const code = error?.code || null;
  if (code === "42501") return ACCESS_ERROR;
  if (isConflictError(error)) return sentence(error.message) || "That time overlaps another class in this room.";
  if (code === "23505" && uniqueText) return uniqueText;
  if (PASS_THROUGH.has(code) && hasText(error?.message)) return sentence(error.message);
  if (code === "23514") return "Something here is too long or out of range.";
  return fallback;
}

function fail(error, fallback, uniqueText) {
  return { data: null, error: readable(error, fallback, uniqueText), code: error?.code || null };
}

async function guard(fallback, fn) {
  try {
    return await fn();
  } catch {
    return { data: null, error: fallback, code: null };
  }
}

function cleanSlot(row) {
  return row ? { ...row, start_time: hhmm(row.start_time) } : row;
}

function textOrNull(value) {
  return hasText(value) ? value.trim() : null;
}

/**
 * Every plan, oldest month first.
 * @param {object} supabase
 * @returns {Promise<{data: object[], error: string|null, code: string|null}>}
 */
export async function loadPlans(supabase) {
  const msg = "Could not load the schedule plans. Check your connection and try again.";
  return guard(msg, async () => {
    const { data, error } = await supabase.from("schedule_plans").select(PLAN_COLUMNS).order("month", { ascending: true });
    if (error) return { ...fail(error, msg), data: [] };
    return { data: Array.isArray(data) ? data : [], error: null, code: null };
  });
}

/**
 * A plan's slots (start_time as "HH:MM"), by day then time.
 * @param {object} supabase
 * @param {string} planId
 * @returns {Promise<{data: object[], error: string|null, code: string|null}>}
 */
export async function loadPlanSlots(supabase, planId) {
  const msg = "Could not load this plan's classes. Check your connection and try again.";
  return guard(msg, async () => {
    const { data, error } = await supabase
      .from("class_schedule_slots")
      .select(SLOT_COLUMNS)
      .eq("plan_id", planId)
      .order("day_of_week", { ascending: true })
      .order("start_time", { ascending: true });
    if (error) return { ...fail(error, msg), data: [] };
    return { data: (Array.isArray(data) ? data : []).map(cleanSlot), error: null, code: null };
  });
}

/**
 * Formats, instructors and eligibility links, loaded in parallel. Feed the
 * result to buildRoster().
 * @param {object} supabase
 * @returns {Promise<{data: {formats: object[], instructors: object[], links: object[]}|null, error: string|null, code: string|null}>}
 */
export async function loadRosterRows(supabase) {
  const msg = "Could not load the instructors and class formats. Check your connection and try again.";
  return guard(msg, async () => {
    const [f, i, l] = await Promise.all([
      supabase.from("class_formats").select(FORMAT_COLUMNS).order("sort_order", { ascending: true }).order("name", { ascending: true }),
      supabase.from("studio_instructors").select(INSTRUCTOR_COLUMNS).order("name", { ascending: true }),
      supabase.from("instructor_formats").select("instructor_id, format_id, source"),
    ]);
    const error = f.error || i.error || l.error;
    if (error) return fail(error, msg);
    return {
      data: {
        formats: Array.isArray(f.data) ? f.data : [],
        instructors: Array.isArray(i.data) ? i.data : [],
        links: Array.isArray(l.data) ? l.data : [],
      },
      error: null,
      code: null,
    };
  });
}

/**
 * Per instructor x class type history (get_class_history_stats ->
 * instructor_types). Never fails: answers [] when history is unavailable.
 * @param {object} supabase
 * @param {{ since?: string|null }} [options] only sessions on or after this date
 * @returns {Promise<{data: object[], error: null, code: null}>}
 */
export async function loadTypeStats(supabase, { since = null } = {}) {
  try {
    const { data, error } = await supabase.rpc("get_class_history_stats", { p_since: since });
    if (error || !data) return { data: [], error: null, code: null };
    return { data: Array.isArray(data.instructor_types) ? data.instructor_types : [], error: null, code: null };
  } catch {
    return { data: [], error: null, code: null };
  }
}

/**
 * What the room rule reads from history (get_instructor_history_rooms):
 * [{ instructor, class_type, classroom, sessions }], all time. Never fails:
 * answers data null when history is unavailable (no access, or the
 * database has not had 20261208130000_class_request_rooms.sql yet), so
 * buildRoster() falls back to the check marks alone.
 * @param {object} supabase
 * @returns {Promise<{data: object[]|null, error: null, code: string|null}>}
 */
export async function loadHistoryRooms(supabase) {
  try {
    const { data, error } = await supabase.rpc("get_instructor_history_rooms");
    if (error || !Array.isArray(data)) return { data: null, error: null, code: error?.code || null };
    return { data, error: null, code: null };
  } catch {
    return { data: null, error: null, code: null };
  }
}

/**
 * Space bookings that touch the calendar month (studio time), any space.
 * @param {object} supabase
 * @param {string} monthStr any date in the month
 * @returns {Promise<{data: object[], error: string|null, code: string|null}>}
 */
export async function loadMonthBookings(supabase, monthStr) {
  const msg = "Could not load this month's room bookings. Check your connection and try again.";
  return guard(msg, async () => {
    const from = monthStart(monthStr);
    const to = monthEnd(monthStr);
    if (!from) return { data: [], error: "Pick a month.", code: null };
    // A day of padding on each side covers the Chicago offset; the exact
    // studio-time filter runs below.
    const { data, error } = await supabase
      .from("space_bookings")
      .select(BOOKING_COLUMNS)
      .lt("starts_at", `${addDays(to, 2)}T00:00:00Z`)
      .gt("ends_at", `${addDays(from, -1)}T00:00:00Z`)
      .order("starts_at", { ascending: true });
    if (error) return { ...fail(error, msg), data: [] };
    const rows = (Array.isArray(data) ? data : []).filter((b) => {
      const s = chicagoParts(b.starts_at);
      const e = chicagoParts(b.ends_at);
      return s && e && s.date <= to && e.date >= from;
    });
    return { data: rows, error: null, code: null };
  });
}

/**
 * Starts the plan for a month (start_schedule_plan).
 * @param {object} supabase
 * @param {{ month: string, source: "upload"|"copy"|"blank", sourceNote?: string, slots?: object[], copyFrom?: string }} args
 *   slots: uploadToPlanSlots() output, for source "upload"
 * @returns {Promise<{data: {plan_id: string, month: string, slots: number, skipped: Array<{room: string, day_of_week: number, start_time: string, class_type: string, reason: string}>}|null, error: string|null, code: string|null}>}
 */
export async function startPlan(supabase, { month, source, sourceNote = null, slots = null, copyFrom = null } = {}) {
  const msg = "Could not start the plan. Check your connection and try again.";
  return guard(msg, async () => {
    const { data, error } = await supabase.rpc("start_schedule_plan", {
      p_month: monthStart(month),
      p_source: source,
      p_source_note: textOrNull(sourceNote),
      p_slots: source === "upload" ? slots || [] : null,
      p_copy_from: copyFrom || null,
    });
    if (error) return fail(error, msg);
    return { data, error: null, code: null };
  });
}

/**
 * Empties a plan and fills it again (refill_schedule_plan). Same answer
 * shape as startPlan.
 * @param {object} supabase
 * @param {{ planId: string, source: "upload"|"copy"|"blank", sourceNote?: string, slots?: object[], copyFrom?: string }} args
 */
export async function refillPlan(supabase, { planId, source, sourceNote = null, slots = null, copyFrom = null } = {}) {
  const msg = "Could not refill the plan. Check your connection and try again.";
  return guard(msg, async () => {
    const { data, error } = await supabase.rpc("refill_schedule_plan", {
      p_plan_id: planId,
      p_source: source,
      p_source_note: textOrNull(sourceNote),
      p_slots: source === "upload" ? slots || [] : null,
      p_copy_from: copyFrom || null,
    });
    if (error) return fail(error, msg);
    return { data, error: null, code: null };
  });
}

/**
 * Deletes a plan and its slots; the previous plan stretches back over the
 * gap (delete_schedule_plan).
 * @param {object} supabase
 * @param {string} planId
 * @returns {Promise<{data: {deleted: boolean, slots: number}|null, error: string|null, code: string|null}>}
 */
export async function deletePlan(supabase, planId) {
  const msg = "Could not delete the plan. Check your connection and try again.";
  return guard(msg, async () => {
    const { data, error } = await supabase.rpc("delete_schedule_plan", { p_plan_id: planId });
    if (error) return fail(error, msg);
    return { data, error: null, code: null };
  });
}

/**
 * Marks a plan draft or final. Answers the updated plan row.
 * @param {object} supabase
 * @param {string} planId
 * @param {"draft"|"final"} status
 */
export async function setPlanStatus(supabase, planId, status) {
  const msg = "Could not update the plan. Check your connection and try again.";
  if (!PLAN_STATUSES.includes(status)) return { data: null, error: "Pick draft or final.", code: null };
  return guard(msg, async () => {
    const { data, error } = await supabase
      .from("schedule_plans")
      .update({ status })
      .eq("id", planId)
      .select(PLAN_COLUMNS)
      .maybeSingle();
    if (error) return fail(error, msg);
    if (!data) return { data: null, error: "This plan was not updated. It may have been deleted.", code: null };
    return { data, error: null, code: null };
  });
}

/**
 * Inserts a plan slot (no id) or updates one (with id). The database sets
 * the effective window from the plan. Overlaps in the same room come back
 * as a readable sentence with code "23P01".
 * @param {object} supabase
 * @param {string} planId
 * @param {{ id?: string, day_of_week: number, start_time: string, duration_minutes?: number, class_type: string, instructor?: string|null, room: string, notes?: string|null, active?: boolean }} slot
 * @returns {Promise<{data: object|null, error: string|null, code: string|null}>} data is the saved row
 */
export async function savePlanSlot(supabase, planId, slot) {
  const msg = "Could not save this class. Check your connection and try again.";
  const time = hhmm(slot?.start_time);
  const day = Number(slot?.day_of_week);
  if (!slot || !time || !Number.isInteger(day) || day < 0 || day > 6) {
    return { data: null, error: "Pick a day and a start time.", code: null };
  }
  if (!hasText(slot.class_type)) return { data: null, error: "Pick a class format.", code: null };
  if (!CLASS_ROOMS.includes(slot.room)) return { data: null, error: "Pick La Villita or Gage Park.", code: null };
  const payload = {
    day_of_week: day,
    start_time: time,
    duration_minutes: Number(slot.duration_minutes) || 60,
    class_type: slot.class_type.trim(),
    instructor: textOrNull(slot.instructor),
    room: slot.room,
    notes: textOrNull(slot.notes),
    active: slot.active !== false,
  };
  return guard(msg, async () => {
    const query = slot.id
      ? supabase.from("class_schedule_slots").update(payload).eq("id", slot.id).select(SLOT_COLUMNS).maybeSingle()
      : supabase.from("class_schedule_slots").insert({ ...payload, plan_id: planId }).select(SLOT_COLUMNS).single();
    const { data, error } = await query;
    if (error) return fail(error, msg);
    if (!data) return { data: null, error: "This class was not saved. It may have been deleted.", code: null };
    return { data: cleanSlot(data), error: null, code: null };
  });
}

async function deleteById(supabase, table, id, msg, none) {
  return guard(msg, async () => {
    const { data, error } = await supabase.from(table).delete().eq("id", id).select("id");
    if (error) return fail(error, msg);
    // RLS turns a delete it does not allow into "0 rows", not an error.
    if (!Array.isArray(data) || data.length === 0) return { data: null, error: none, code: null };
    return { data: { id }, error: null, code: null };
  });
}

/**
 * Deletes one plan slot.
 * @param {object} supabase
 * @param {string} id
 */
export async function deletePlanSlot(supabase, id) {
  return deleteById(
    supabase,
    "class_schedule_slots",
    id,
    "Could not remove this class. Check your connection and try again.",
    "This class was not removed. It may already be gone.",
  );
}

/**
 * Adds the upload's formats, instructors and format checks
 * (sync_schedule_roster). Add-only.
 * @param {object} supabase
 * @param {ReturnType<typeof uploadToRoster>} roster
 * @returns {Promise<{data: {formats_added: number, instructors_added: number, checks_added: number}|null, error: string|null, code: string|null}>}
 */
export async function syncRoster(supabase, roster) {
  const msg = "Could not add the instructors and formats from the upload. Check your connection and try again.";
  return guard(msg, async () => {
    const { data, error } = await supabase.rpc("sync_schedule_roster", {
      p_formats: roster?.formats || [],
      p_instructors: roster?.instructors || [],
    });
    if (error) return fail(error, msg);
    return { data, error: null, code: null };
  });
}

/**
 * Checks (on = true) or unchecks an instructor for a format.
 * @param {object} supabase
 * @param {string} instructorId
 * @param {string} formatId
 * @param {boolean} on
 * @returns {Promise<{data: {on: boolean}|null, error: string|null, code: string|null}>}
 */
export async function setEligibility(supabase, instructorId, formatId, on) {
  const msg = "Could not save this check. Check your connection and try again.";
  return guard(msg, async () => {
    const table = supabase.from("instructor_formats");
    const { error } = on
      ? await table.upsert(
          { instructor_id: instructorId, format_id: formatId, source: "manual" },
          { onConflict: "instructor_id,format_id", ignoreDuplicates: true },
        )
      : await table.delete().eq("instructor_id", instructorId).eq("format_id", formatId);
    if (error) return fail(error, msg);
    return { data: { on: !!on }, error: null, code: null };
  });
}

/**
 * Inserts (no id) or updates an instructor. Answers the saved row.
 * @param {object} supabase
 * @param {{ id?: string, name: string, email?: string|null, phone?: string|null, status?: string, weekly_max?: number|null, notes?: string|null }} row
 */
export async function saveInstructor(supabase, row) {
  const msg = "Could not save this instructor. Check your connection and try again.";
  if (!hasText(row?.name)) return { data: null, error: "Add the instructor's name.", code: null };
  const status = INSTRUCTOR_STATUSES.includes(row.status) ? row.status : "active";
  const max = row.weekly_max === "" || row.weekly_max == null ? null : Number(row.weekly_max);
  const payload = {
    name: row.name.trim().replace(/\s+/g, " "),
    email: textOrNull(row.email),
    phone: textOrNull(row.phone),
    status,
    weekly_max: Number.isFinite(max) ? max : null,
    notes: textOrNull(row.notes),
  };
  return guard(msg, async () => {
    const query = row.id
      ? supabase.from("studio_instructors").update(payload).eq("id", row.id).select(INSTRUCTOR_COLUMNS).maybeSingle()
      : supabase.from("studio_instructors").insert(payload).select(INSTRUCTOR_COLUMNS).single();
    const { data, error } = await query;
    if (error) return fail(error, msg, "There is already an instructor with that name.");
    if (!data) return { data: null, error: "This instructor was not saved. They may have been removed.", code: null };
    return { data, error: null, code: null };
  });
}

/**
 * Deletes an instructor (their format checks go with them; plan slots keep
 * the name as text).
 * @param {object} supabase
 * @param {string} id
 */
export async function deleteInstructor(supabase, id) {
  return deleteById(
    supabase,
    "studio_instructors",
    id,
    "Could not remove this instructor. Check your connection and try again.",
    "This instructor was not removed. They may already be gone.",
  );
}

/**
 * Inserts (no id) or updates a class format. Answers the saved row.
 * Renaming a format renames it in every plan slot.
 * @param {object} supabase
 * @param {{ id?: string, name: string, short_name?: string|null, room: string, duration_minutes?: number, active?: boolean, sort_order?: number }} row
 */
export async function saveFormat(supabase, row) {
  const msg = "Could not save this class format. Check your connection and try again.";
  if (!hasText(row?.name)) return { data: null, error: "Add the format's name.", code: null };
  if (isFormatToDecide(row.name)) {
    return { data: null, error: `“${FORMAT_TO_DECIDE}” is kept for classes whose format is not picked yet. Use another name.`, code: null };
  }
  if (!CLASS_ROOMS.includes(row.room)) return { data: null, error: "Pick La Villita or Gage Park.", code: null };
  const payload = {
    name: row.name.trim().replace(/\s+/g, " "),
    short_name: textOrNull(row.short_name),
    room: row.room,
    duration_minutes: Number(row.duration_minutes) || 60,
    active: row.active !== false,
    sort_order: Number(row.sort_order) || 0,
  };
  return guard(msg, async () => {
    const query = row.id
      ? supabase.from("class_formats").update(payload).eq("id", row.id).select(FORMAT_COLUMNS).maybeSingle()
      : supabase.from("class_formats").insert(payload).select(FORMAT_COLUMNS).single();
    const { data, error } = await query;
    if (error) return fail(error, msg, "There is already a class format with that name.");
    if (!data) return { data: null, error: "This format was not saved. It may have been removed.", code: null };
    return { data, error: null, code: null };
  });
}

/**
 * Deletes a class format (its checks go with it; plan slots keep the name).
 * @param {object} supabase
 * @param {string} id
 */
export async function deleteFormat(supabase, id) {
  return deleteById(
    supabase,
    "class_formats",
    id,
    "Could not remove this class format. Check your connection and try again.",
    "This class format was not removed. It may already be gone.",
  );
}

/**
 * Appends sessions to class_history in batches of 500. Rows already there
 * are skipped by the dedupe index (ignoreDuplicates), so re-uploading an
 * overlapping export is safe. Stops at the first failed batch.
 * @param {object} supabase
 * @param {object[]} rows parseScheduleUpload(...).historyRows
 * @returns {Promise<{data: {sent: number, batches: number}, error: string|null, code: string|null}>}
 */
export async function importHistoryRows(supabase, rows) {
  const msg = "Could not save the class history. Check your connection and try again.";
  const list = Array.isArray(rows) ? rows : [];
  let sent = 0;
  let batches = 0;
  try {
    for (let i = 0; i < list.length; i += HISTORY_BATCH_SIZE) {
      const batch = list.slice(i, i + HISTORY_BATCH_SIZE);
      const { error } = await supabase.from("class_history").upsert(batch, {
        onConflict: "session_date,start_time,classroom,class_type,instructors",
        ignoreDuplicates: true,
      });
      if (error) return { data: { sent, batches }, error: readable(error, msg), code: error.code || null };
      sent += batch.length;
      batches += 1;
    }
  } catch {
    return { data: { sent, batches }, error: msg, code: null };
  }
  return { data: { sent, batches }, error: null, code: null };
}
