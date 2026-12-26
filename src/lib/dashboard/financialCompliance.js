// Compliance module (/admin#compliance): who may open it, the to-do list, and
// where the organization stands on its filings. Questions, transactions and
// the people who answer them are in complianceAnswers.js. Table contract:
// supabase/migrations/20261226230000_compliance_module.sql.
//
// PRIVACY: this repository is public. Every finding, amount and name lives in
// the database and reaches the browser only for people listed in
// compliance_viewers. Nothing real belongs in this file or its tests.
//
// Not related to volunteers/ComplianceView.svelte, which tracks volunteer
// paperwork.
import { addDaysToDate, chicagoToday, endOfMonthDate, formatChicagoDate, formatDateOnlyLabel } from "./timeclock.js";

// In the order of the migration's check list. Both tabs show areas this way.
export const AREAS = [
  { id: "state_charity", label: "Illinois charity filings" },
  { id: "irs", label: "IRS" },
  { id: "contractors", label: "Contractors and 1099s" },
  { id: "workers", label: "Workers and payroll" },
  { id: "books", label: "Books and audit" },
  { id: "board", label: "Board and policies" },
  { id: "related", label: "Payments to insiders" },
  { id: "licences", label: "Licenses, insurance and sales tax" },
  { id: "grants", label: "Grants and donors" },
  { id: "records", label: "Records and privacy" },
  { id: "other", label: "Other" },
];

export const ITEM_STATUSES = [
  { id: "todo", label: "To do" },
  { id: "in_progress", label: "In progress" },
  { id: "waiting", label: "Waiting" },
  { id: "done", label: "Done" },
  { id: "not_needed", label: "Not needed" },
];

export const PRIORITIES = [
  { id: 1, label: "Do first" },
  { id: 2, label: "Normal" },
  { id: 3, label: "Can wait" },
];

export const CERTAINTIES = [
  { id: "confirmed", label: "Confirmed" },
  { id: "likely", label: "Likely" },
  { id: "to_check", label: "Still to check" },
];

export const STANDING_STATUSES = [
  { id: "good", label: "In place" },
  { id: "partial", label: "Partly in place" },
  { id: "gap", label: "Missing" },
  { id: "unknown", label: "Not known yet" },
];

// "Next 30 days" on the list, today included.
export const SOON_DAYS = 30;

const ITEM_COLUMNS =
  "id,title,area,status,priority,due_date,due_note,owner,why,steps,exposure,evidence,certainty,source_label,source_url,notes,position,completed_at,created_at,updated_at";
const STANDING_COLUMNS =
  "id,area,title,status,summary,value,limit_value,limit_note,unit,as_of,position,updated_at";

const FINISHED = ["done", "not_needed"];
const AREA_ORDER = new Map(AREAS.map((area, index) => [area.id, index]));

const labelFrom = (list, id, fallback) =>
  (list.find((entry) => entry.id === id) || list.find((entry) => entry.id === fallback)).label;

export const areaLabel = (id) => labelFrom(AREAS, id, "other");
export const itemStatusLabel = (id) => labelFrom(ITEM_STATUSES, id, "todo");
export const certaintyLabel = (id) => labelFrom(CERTAINTIES, id, "to_check");
export const standingStatusLabel = (id) => labelFrom(STANDING_STATUSES, id, "unknown");

const areaId = (row) => (AREA_ORDER.has(row?.area) ? row.area : "other");
export const text = (value) => String(value ?? "").trim();
const byTitle = (a, b) => text(a.title).localeCompare(text(b.title), "en", { sensitivity: "base" });
const byPosition = (a, b) => Number(a.position || 0) - Number(b.position || 0);

// ── Dates ────────────────────────────────────────────────────
// Due dates are plain "yyyy-mm-dd" days in America/Chicago.

export function isDateKey(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ""));
  if (!match) return false;
  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return year > 1900 && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export function daysBetween(from, to) {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000);
}

// "Jan 8". The year is added once the date is more than six months away in
// another year, where the month alone stops being clear.
export function shortDate(dateKey, today = chicagoToday()) {
  if (!isDateKey(dateKey)) return "";
  const full = formatDateOnlyLabel(dateKey);
  const sameYear = dateKey.slice(0, 4) === String(today).slice(0, 4);
  return sameYear || Math.abs(daysBetween(today, dateKey)) <= 183 ? full.replace(/, \d{4}$/, "") : full;
}

const MONTH_YEAR = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
const MONTH_DAY = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", timeZone: "UTC" });
const noonUtc = (dateKey) => new Date(`${dateKey}T12:00:00Z`);

// The day the header counts up to: the end of the month that holds the 30th
// day from now, so the sentence always covers "Next 30 days".
export function horizonDate(today = chicagoToday()) {
  return endOfMonthDate(addDaysToDate(today, SOON_DAYS));
}

// ── To do ────────────────────────────────────────────────────

export function isFinished(item) {
  return FINISHED.includes(item?.status);
}

export function isOverdue(item, today = chicagoToday()) {
  return !isFinished(item) && isDateKey(item?.due_date) && item.due_date < today;
}

function finishedOn(item) {
  return formatChicagoDate(item?.completed_at || item?.updated_at) || "";
}

// The right-hand text of a row: "Overdue by 12 days", "Due today",
// "Due Jan 8", the note when there is no date, "Done Dec 12" or "Not needed, Dec 20".
export function dueText(item, today = chicagoToday()) {
  if (isFinished(item)) {
    const label = itemStatusLabel(item.status);
    const day = shortDate(finishedOn(item), today);
    return day ? `${label}${item.status === "done" ? " " : ", "}${day}` : label;
  }
  if (!isDateKey(item?.due_date)) return text(item?.due_note);
  if (item.due_date === today) return "Due today";
  if (item.due_date < today) {
    const days = daysBetween(item.due_date, today);
    return `Overdue by ${days} ${days === 1 ? "day" : "days"}`;
  }
  return `Due ${shortDate(item.due_date, today)}`;
}

// The second line of a row: area, owner, and the status unless it is simply
// "to do" or the right-hand text already says it.
export function itemFacts(item) {
  const facts = [areaLabel(item?.area)];
  if (text(item?.owner)) facts.push(text(item.owner));
  if (!isFinished(item) && item?.status !== "todo") facts.push(itemStatusLabel(item?.status));
  return facts;
}

// The line under the header, counted from the list:
// "3 overdue. 9 due by January 31. 24 open in all."
export function summaryLine(items, today = chicagoToday()) {
  const open = (items || []).filter((item) => !isFinished(item));
  if (!open.length) return (items || []).length ? "Nothing open right now." : "Nothing on the list yet.";
  const horizon = horizonDate(today);
  const overdue = open.filter((item) => isOverdue(item, today)).length;
  const soon = open.filter(
    (item) => isDateKey(item.due_date) && item.due_date >= today && item.due_date <= horizon,
  ).length;
  return [
    `${overdue || "Nothing"} overdue.`,
    `${soon || "Nothing"} due by ${MONTH_DAY.format(noonUtc(horizon))}.`,
    `${open.length} open in all.`,
  ].join(" ");
}

function compareOpen(a, b) {
  const dueA = isDateKey(a.due_date) ? a.due_date : "9999-12-31";
  const dueB = isDateKey(b.due_date) ? b.due_date : "9999-12-31";
  return (
    dueA.localeCompare(dueB) ||
    Number(a.priority || 2) - Number(b.priority || 2) ||
    byPosition(a, b) ||
    byTitle(a, b)
  );
}

function compareFinished(a, b) {
  const at = (item) => Date.parse(item.completed_at || item.updated_at || "") || 0;
  return at(b) - at(a) || byTitle(a, b);
}

// Which group an item belongs to. Each item has exactly one.
function groupKey(item, today, soonEnd) {
  if (isFinished(item)) return "finished";
  if (Number(item.priority) === 1) return "first";
  if (!isDateKey(item.due_date)) return "none";
  if (item.due_date < today) return "overdue";
  if (item.due_date <= soonEnd) return "soon";
  return item.due_date.slice(0, 7);
}

const GROUP_LABELS = {
  first: "Do first",
  overdue: "Overdue",
  soon: `Next ${SOON_DAYS} days`,
  none: "No date",
  finished: "Finished",
};

// [{ id, label, items }] in reading order, without empty groups.
export function groupItems(items, { today = chicagoToday(), area = "all", showFinished = false } = {}) {
  const soonEnd = addDaysToDate(today, SOON_DAYS);
  const groups = new Map();
  for (const item of items || []) {
    if (area !== "all" && areaId(item) !== area) continue;
    const key = groupKey(item, today, soonEnd);
    if (key === "finished" && !showFinished) continue;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  const months = [...groups.keys()].filter((key) => !GROUP_LABELS[key]).sort();
  return ["first", "overdue", "soon", ...months, "none", "finished"]
    .filter((key) => groups.has(key))
    .map((key) => ({
      id: key,
      label: GROUP_LABELS[key] || MONTH_YEAR.format(noonUtc(`${key}-01`)),
      items: groups.get(key).sort(key === "finished" ? compareFinished : compareOpen),
    }));
}

// One step per line. A bullet or number someone pasted is dropped, because the
// list draws its own.
export function stepList(value) {
  return text(value)
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:[-*•]|\d{1,2}[.)])\s+/, "").trim())
    .filter(Boolean);
}

export function isHttpsUrl(value) {
  if (!/^https:\/\/\S+$/i.test(text(value))) return false;
  try {
    return Boolean(new URL(text(value)).hostname);
  } catch {
    return false;
  }
}

// What the source link is called: its label, or the site's name.
export function sourceName(item) {
  if (text(item?.source_label)) return text(item.source_label);
  return isHttpsUrl(item?.source_url) ? new URL(item.source_url).hostname.replace(/^www\./, "") : "";
}

// ── Forms ────────────────────────────────────────────────────
// A form holds strings, as the controls do. A patch holds only the columns
// that changed, so two people editing different fields do not undo each other.

const ITEM_TEXT_FIELDS = [
  "due_note", "owner", "why", "steps", "exposure", "evidence", "source_label", "source_url", "notes",
];

export function itemForm(item = null) {
  const form = {
    title: item?.title || "",
    area: item ? areaId(item) : "other",
    status: item?.status || "todo",
    priority: Number(item?.priority) || 2,
    due_date: item?.due_date || "",
    certainty: item?.certainty || "confirmed",
    position: String(item?.position ?? 0),
  };
  for (const key of ITEM_TEXT_FIELDS) form[key] = item?.[key] || "";
  return form;
}

function itemRow(form) {
  const row = {
    title: text(form.title),
    area: form.area,
    status: form.status,
    priority: Number(form.priority),
    due_date: form.due_date || null,
    certainty: form.certainty,
    position: Number(text(form.position) || 0),
  };
  for (const key of ITEM_TEXT_FIELDS) row[key] = text(form[key]) || null;
  return row;
}

function changed(before, after) {
  return Object.fromEntries(Object.entries(after).filter(([key, value]) => value !== before[key]));
}

// Every column for a new item, only what changed for a saved one.
export function itemPatch(item, form) {
  return item ? changed(itemRow(itemForm(item)), itemRow(form)) : itemRow(form);
}

function dateProblem(value) {
  if (!value) return "";
  return isDateKey(value) && value >= "2000-01-01" && value <= "2100-12-31" ? "" : "Check the date.";
}

// { field: message } for everything that would stop a save.
export function itemProblems(form) {
  const problems = {};
  if (!text(form.title)) problems.title = "Give it a title.";
  if (dateProblem(form.due_date)) problems.due_date = dateProblem(form.due_date);
  if (text(form.source_url) && !isHttpsUrl(form.source_url)) {
    problems.source_url = "Use a full link that starts with https:// and has no spaces.";
  }
  if (!/^-?\d{1,6}$/.test(text(form.position) || "0")) problems.position = "Use a whole number.";
  return problems;
}

// ── Where we stand ───────────────────────────────────────────

const numberOrNull = (value) =>
  value === null || value === undefined || value === "" || !Number.isFinite(Number(value)) ? null : Number(value);

export function hasValue(row) {
  return numberOrNull(row?.value) !== null;
}

export function formatValue(value, unit = "usd") {
  const number = numberOrNull(value);
  if (number === null) return "";
  if (unit === "count") return new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(number);
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: Number.isInteger(number) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(number);
}

// "$12,500.50" or "12500.5" to 12500.5, "" to null, anything else to NaN.
export function parseValue(value) {
  const cleaned = text(value).replace(/[$,\s]/g, "");
  if (!cleaned) return null;
  return /^-?(\d+\.?\d*|\.\d+)$/.test(cleaned) ? Number(cleaned) : NaN;
}

// "Over the limit by $1,200." Empty when there is no limit or it is not passed.
export function overLimitText(row) {
  const limit = numberOrNull(row?.limit_value);
  if (!hasValue(row) || limit === null || Number(row.value) <= limit) return "";
  // Rounded to cents so 0.1 + 0.2 arithmetic never shows.
  const over = Math.round((Number(row.value) - limit) * 100) / 100;
  return `Over the limit by ${formatValue(over, row.unit)}.`;
}

const compareStanding = (a, b) =>
  byPosition(a, b) || AREA_ORDER.get(areaId(a)) - AREA_ORDER.get(areaId(b)) || byTitle(a, b);

export function numbersToWatch(rows) {
  return (rows || []).filter(hasValue).sort(compareStanding);
}

// Requirement rows (no value) under their areas, without empty areas.
export function requirementsByArea(rows) {
  const requirements = (rows || []).filter((row) => !hasValue(row));
  return AREAS.map((area) => ({
    ...area,
    rows: requirements.filter((row) => areaId(row) === area.id).sort(compareStanding),
  })).filter((area) => area.rows.length);
}

export function standingForm(row = null) {
  return {
    status: row?.status || "unknown",
    summary: row?.summary || "",
    value: hasValue(row) ? String(row.value) : "",
    as_of: row?.as_of || "",
  };
}

const standingRow = (form) => ({
  status: form.status,
  summary: text(form.summary) || null,
  value: parseValue(form.value),
  as_of: form.as_of || null,
});

export function standingPatch(row, form) {
  return changed(standingRow(standingForm(row)), standingRow(form));
}

export function standingProblems(form) {
  const problems = {};
  if (Number.isNaN(parseValue(form.value))) problems.value = "Use a number, like 12500.";
  if (dateProblem(form.as_of)) problems.as_of = dateProblem(form.as_of);
  return problems;
}

// ── Supabase calls ───────────────────────────────────────────

// How much of the module this person may see: "full", "answers" (only the
// shared questions and transactions) or null for not at all. Being an admin or
// superuser is not enough: only a row in compliance_viewers counts. Any error,
// no row or an unknown level is a plain no. This only decides what the
// dashboard shows; row level security is what protects the data.
export async function loadComplianceAccess(supabase, profileId) {
  if (!profileId) return null;
  try {
    const { data, error } = await supabase
      .from("compliance_viewers")
      .select("profile_id,access")
      .eq("profile_id", profileId)
      .maybeSingle();
    if (error || data?.profile_id !== profileId) return null;
    return ["full", "answers"].includes(data.access) ? data.access : null;
  } catch {
    return null;
  }
}

// Browsers word a lost connection three different ways, none of them plain.
const OFFLINE = /failed to fetch|networkerror|load failed/i;
const reason = (error) => {
  const message = text(error?.message);
  return !message || OFFLINE.test(message) ? "Check your connection." : message;
};
const GONE = "The entry may have been deleted, or your access may have changed. Refresh to check.";
export const NOT_SAVED = "This did not save, but what you typed is still here.";

// Runs a query and returns { data, error } with the error as a plain sentence.
// `missed` marks a query that worked but reached no row.
export async function runQuery(query, failed) {
  try {
    const { data, error } = await query;
    if (error) return { data: null, error: `${failed} ${reason(error)}` };
    if (!data) return { data: null, error: `${failed} ${GONE}`, missed: true };
    return { data, error: "" };
  } catch (error) {
    return { data: null, error: `${failed} ${reason(error)}` };
  }
}

export const NOT_LOADED = "Could not load the compliance list.";

// Full access only. Someone who only answers must never cause these reads.
export async function loadItemsAndStanding(supabase) {
  const failed = NOT_LOADED;
  const [items, standing] = await Promise.all([
    runQuery(supabase.from("compliance_items").select(ITEM_COLUMNS), failed),
    runQuery(supabase.from("compliance_standing").select(STANDING_COLUMNS), failed),
  ]);
  return { items: items.data || [], standing: standing.data || [], error: items.error || standing.error };
}

export async function saveItem(supabase, id, fields) {
  const table = supabase.from("compliance_items");
  const query = id ? table.update(fields).eq("id", id) : table.insert(fields);
  return runQuery(query.select(ITEM_COLUMNS).maybeSingle(), NOT_SAVED);
}

// A delete that matches no row comes back without an error, so it is checked.
export async function deleteItem(supabase, id) {
  return runQuery(
    supabase.from("compliance_items").delete().eq("id", id).select("id").maybeSingle(),
    "This was not deleted.",
  );
}

export async function saveStanding(supabase, id, fields) {
  return runQuery(
    supabase.from("compliance_standing").update(fields).eq("id", id).select(STANDING_COLUMNS).maybeSingle(),
    NOT_SAVED,
  );
}
