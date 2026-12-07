// View helpers for the Schedule tab (Studio Spaces). Pure functions only;
// the scheduling rules live in src/lib/dashboard/scheduleBuilder.js.

import { CLASS_ROOMS, DOW_FULL, ROOM_SHORT } from "../../../lib/dashboard/spacesAdmin.js";
import { WEEK_ORDER, hhmm, isFormatToDecide, monthLabel, nameKey } from "../../../lib/dashboard/scheduleBuilder.js";
import { formatTime12 } from "../../../lib/dashboard/spacesAdmin.js";

// Flat pastel fills for the format key, one per format. Nothing is left
// white: the class that fills most of a room has to read as clearly as the
// rest. Each class room starts at its own place in the list (half of it
// apart), so the two rooms' main classes get different colours and
// neighbours in the list contrast. Brand-soft is kept for open slots, so no
// warm yellow here.
const TINTS = [
  { fill: "#e3f1e3", swatch: "#cbe6cc" }, // green
  { fill: "#f8e5dc", swatch: "#efd3c6" }, // clay
  { fill: "#ebe6f7", swatch: "#d9d1f0" }, // violet
  { fill: "#f2eadb", swatch: "#e6dac4" }, // sand
  { fill: "#e7eaee", swatch: "#d3d8df" }, // slate
  { fill: "#e2ecf8", swatch: "#cfe0f3" }, // blue
  { fill: "#f6e4ea", swatch: "#ecd0da" }, // rose
  { fill: "#ecf0dc", swatch: "#dbe3c0" }, // sage
  { fill: "#ddf0ec", swatch: "#c7e6e0" }, // teal
  { fill: "#f3e4f3", swatch: "#e5cde6" }, // orchid
];

// "Format to decide" is not a format: a quiet neutral, not one of the
// format colours, and it never takes a colour from the list.
export const UNDECIDED_TINT = Object.freeze({ fill: "#f4f3f0", swatch: "#e2e0da" });

// The first class room starts at green, the second at blue.
function tintStart(room) {
  const i = CLASS_ROOMS.indexOf(room);
  return i > 0 ? (i * (TINTS.length / 2)) % TINTS.length : 0;
}

/**
 * Format key for one room: [{ key, name, count, fill, swatch, undecided }],
 * most scheduled first. Every format has its own colour; classes whose
 * format is to decide come last, in UNDECIDED_TINT.
 */
export function formatKey(slots, room) {
  const counts = new Map();
  for (const s of slots || []) {
    if (s.active === false || s.room !== room) continue;
    const key = nameKey(s.class_type);
    if (!counts.has(key)) counts.set(key, { key, name: String(s.class_type || "").trim(), count: 0 });
    counts.get(key).count += 1;
  }
  const start = tintStart(room);
  const all = [...counts.values()];
  const undecided = all.filter((f) => isFormatToDecide(f.name));
  return all
    .filter((f) => !isFormatToDecide(f.name))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .map((f, i) => ({ ...f, ...TINTS[(start + i) % TINTS.length], undecided: false }))
    .concat(undecided.map((f) => ({ ...f, ...UNDECIDED_TINT, undecided: true })));
}

/** nameKey(format) -> fill colour, from formatKey(). */
export function tintMap(key) {
  const map = new Map();
  for (const f of key) map.set(f.key, f.fill);
  return map;
}

/** One quiet line saying where a plan came from. */
export function sourceLine(plan) {
  if (!plan) return "";
  const note = String(plan.source_note || "").trim();
  if (plan.source === "upload") {
    const range = note.includes(" · ") ? note.split(" · ").slice(1).join(" · ") : "";
    return range ? `Started from a MarianaTek upload, ${range}` : "Started from a MarianaTek upload";
  }
  if (plan.source === "copy") return note || "Copied from an earlier plan";
  return "Started blank";
}

/** "Monday 6:00 AM in La Villita" */
export function slotSentence(slot) {
  if (!slot) return "";
  return `${DOW_FULL[Number(slot.day_of_week)] || ""} ${formatTime12(hhmm(slot.start_time))} in ${ROOM_SHORT[slot.room] || slot.room}`;
}

export function time12(t) {
  return formatTime12(hhmm(t));
}

export function plural(n, one, many = `${one}s`) {
  return `${n} ${n === 1 ? one : many}`;
}

/** Month choices: months in order, unique. */
export function monthName(m) {
  return monthLabel(m);
}

/** Short month name ("December") without the year. */
export function monthOnly(m) {
  return monthLabel(m).split(" ")[0] || "";
}

export { WEEK_ORDER };
