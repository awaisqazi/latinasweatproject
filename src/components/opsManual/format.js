// Small view helpers for /operations and /checklist. Pure functions, no
// manual content. Times are shown in America/Chicago, the zone the server
// uses to decide "today" and "this week".
import { plain } from "../../lib/opsManual/text.js";

const TZ = "America/Chicago";

/** An array, whatever the document holds there. */
export const arr = (v) => (Array.isArray(v) ? v.filter((x) => x != null) : []);
/** A non-empty trimmed string, else "". */
export const str = (v) => (typeof v === "string" ? v.trim() : "");

function fmt(options) {
  try {
    return new Intl.DateTimeFormat("en-US", { ...options, timeZone: TZ });
  } catch {
    return new Intl.DateTimeFormat("en-US", options);
  }
}
const CLOCK = fmt({ hour: "numeric", minute: "2-digit" });
const WEEKDAY = fmt({ weekday: "short" });

function asDate(value) {
  const d = value instanceof Date ? value : new Date(typeof value === "string" ? value : NaN);
  return Number.isFinite(d.getTime()) ? d : null;
}

/** "9:12 AM" */
export function clock(value) {
  const d = asDate(value);
  return d ? CLOCK.format(d) : "";
}

/** "Tue" */
export function weekdayOf(value) {
  const d = asDate(value);
  return d ? WEEKDAY.format(d) : "";
}

const DAYS_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "YYYY-MM-DD" -> "Wednesday, December 2" */
export function longDay(dateStr) {
  const m = typeof dateStr === "string" ? dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/) : null;
  if (!m) return "";
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  if (!Number.isFinite(d.getTime())) return "";
  return `${DAYS_LONG[d.getUTCDay()]}, ${MONTHS_LONG[d.getUTCMonth()]} ${d.getUTCDate()}`;
}

/**
 * The line under a task someone else did: "Ana, 9:12 AM" (day scope) or
 * "Ana, Tue" (week scope). Without a name, only the time.
 */
export function doneByLine(done, scope) {
  if (!done || done.mine) return "";
  const when = scope === "week" ? weekdayOf(done.at) : clock(done.at);
  const name = str(done.name);
  if (name && when) return `${name}, ${when}`;
  return name || when;
}

/** "Ana, Tue 6:40 PM" for a note from the last shift. */
export function handoffLine(entry) {
  const name = str(entry?.name);
  const when = [weekdayOf(entry?.submitted_at), clock(entry?.submitted_at)].filter(Boolean).join(" ");
  if (name && when) return `${name}, ${when}`;
  return name || when;
}

/** Anchor text for a heading: lowercase words joined by hyphens. */
export function slugify(text) {
  return plain(String(text ?? ""))
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
}

/** "1 task" / "3 tasks" */
export function tasksWord(n) {
  return `${n} ${n === 1 ? "task" : "tasks"}`;
}
