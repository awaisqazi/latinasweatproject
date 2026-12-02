// View helpers for the Schedule tab (Studio Spaces). Pure functions only;
// the scheduling rules live in src/lib/dashboard/scheduleBuilder.js.

import { DOW_FULL, ROOM_SHORT } from "../../../lib/dashboard/spacesAdmin.js";
import { WEEK_ORDER, hhmm, monthLabel, nameKey } from "../../../lib/dashboard/scheduleBuilder.js";
import { formatTime12 } from "../../../lib/dashboard/spacesAdmin.js";

// Flat pastel fills for the format key. The room's most scheduled format
// stays white; the rest take these in order. Brand-soft is kept for open
// slots, so no warm yellow here.
const TINTS = [
  { fill: "#e2ecf8", swatch: "#cfe0f3" }, // blue
  { fill: "#e3f1e3", swatch: "#cbe6cc" }, // green
  { fill: "#f6e4ea", swatch: "#ecd0da" }, // rose
  { fill: "#ebe6f7", swatch: "#d9d1f0" }, // violet
  { fill: "#ddf0ec", swatch: "#c7e6e0" }, // teal
  { fill: "#f2eadb", swatch: "#e6dac4" }, // sand
  { fill: "#e7eaee", swatch: "#d3d8df" }, // slate
  { fill: "#f8e5dc", swatch: "#efd3c6" }, // clay
];
const WHITE = { fill: "#ffffff", swatch: "#ffffff" };

/**
 * Format key for one room: [{ key, name, count, fill, swatch }], most
 * scheduled first. The first entry is white.
 */
export function formatKey(slots, room) {
  const counts = new Map();
  for (const s of slots || []) {
    if (s.active === false || s.room !== room) continue;
    const key = nameKey(s.class_type);
    if (!counts.has(key)) counts.set(key, { key, name: String(s.class_type || "").trim(), count: 0 });
    counts.get(key).count += 1;
  }
  return [...counts.values()]
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .map((f, i) => ({ ...f, ...(i === 0 ? WHITE : TINTS[(i - 1) % TINTS.length]) }));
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
