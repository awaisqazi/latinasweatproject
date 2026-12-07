// View helpers for the request form and "Assign from requests" (Schedule
// tab, Studio Spaces). Pure functions only: no Svelte, no Supabase, no DOM.
// The ranking rules live in src/lib/dashboard/classRequests.js.
// Tests: src/lib/dashboard/test/assignUi.test.mjs

import { CLASS_ROOMS, DOW_FULL } from "../../../lib/dashboard/spacesAdmin.js";
import { WEEK_ORDER, minutesOf, nameKey, shortDate, splitInstructors } from "../../../lib/dashboard/scheduleBuilder.js";
import { termLabel, termMonths } from "../../../lib/dashboard/classRequests.js";

function hasText(v) {
  return typeof v === "string" && v.trim() !== "";
}
function count(n, one, many = `${one}s`) {
  return `${n} ${n === 1 ? one : many}`;
}
function byWeek(a, b) {
  return (
    WEEK_ORDER.indexOf(Number(a.day_of_week)) - WEEK_ORDER.indexOf(Number(b.day_of_week)) ||
    minutesOf(a.start_time) - minutesOf(b.start_time) ||
    CLASS_ROOMS.indexOf(a.room) - CLASS_ROOMS.indexOf(b.room)
  );
}

/**
 * Where a request form stands today.
 *   open    taking answers
 *   ended   status open, but the last day to answer has passed
 *   closed  closed by the manager
 *   none    no form
 * @param {object|null} form
 * @param {string} today "YYYY-MM-DD" (America/Chicago)
 * @returns {"open"|"ended"|"closed"|"none"}
 */
export function formState(form, today) {
  if (!form) return "none";
  if (form.status === "closed") return "closed";
  if (form.closes_on && today && String(today) > String(form.closes_on)) return "ended";
  return "open";
}

/**
 * The one line that says where the request form stands, for the canvas
 * header and the drawer: "Open until Dec 10 · 12 answers · 6 have not answered".
 * With the plan `month` and a form that runs longer than that month, the
 * term leads: "Runs January to March · Open until Dec 12 · 1 answer".
 * @param {{ form: object|null, month?: string|null, answers?: number, notAnswered?: number, today: string, offered?: number|null }} args
 * @returns {string}
 */
export function formStatusLine({ form, month = null, answers = 0, notAnswered = 0, today, offered = null }) {
  const state = formState(form, today);
  if (state === "none") return "";
  const parts = [];
  const m = month || form.month || null;
  if (m && termMonths(m, form.runs_through) > 1) parts.push(`Runs ${termLabel(m, form.runs_through, { short: true })}`);
  // A last day in another year than today shows its year.
  const day = (d) => `${shortDate(d)}${today && String(d).slice(0, 4) !== String(today).slice(0, 4) ? `, ${String(d).slice(0, 4)}` : ""}`;
  if (state === "open") parts.push(form.closes_on ? `Open until ${day(form.closes_on)}` : "Open, no end date");
  else if (state === "ended") parts.push(`Closed on ${day(form.closes_on)}`);
  else parts.push("Closed");
  if (offered === 0) parts.push("offers no classes");
  parts.push(answers ? count(answers, "answer") : "no answers yet");
  if (notAnswered > 0 && state === "open") parts.push(`${notAnswered} ${notAnswered === 1 ? "has" : "have"} not answered`);
  return parts.join(" · ");
}

/**
 * The quiet line under the drawer's "Schedule runs" select.
 * @param {number} months termMonths() of the choice
 * @returns {string}
 */
export function termHint(months) {
  const n = Number(months) || 1;
  return n > 1
    ? `Instructors are asked to commit for all ${n} months.`
    : "One month. Pick a later month to ask instructors to commit for longer.";
}

/**
 * What happens when a person is dropped on a slot (or a slot is picked for
 * the selected person).
 *   assign     open slot: assign straight away
 *   replace    someone else teaches it: ask first, naming both
 *   unchecked  not checked off for the format, or for the slot's room: ask
 *              (check off and assign, assign only, cancel); `replacing`
 *              says whether someone is there now, `canCheckOff` whether
 *              checking off is possible (a roster person and a known
 *              format they are not checked off for yet)
 *   clash      they teach an overlapping class: refuse with the reason
 *   theirs     they already teach it: nothing to do
 * @param {{ slot: object, person: object|null, drop: { state: string, reason: string }|null, roster?: object }} args
 *   person is the roster person (null for someone not on the roster)
 */
export function dropDecision({ slot, person, drop, roster }) {
  const from = hasText(slot?.instructor) ? slot.instructor.trim() : null;
  const state = drop?.state || "fine";
  const reason = drop?.reason || "";
  if (state === "theirs") return { kind: "theirs", from, reason };
  if (state === "clash") return { kind: "clash", from, reason };
  if (state === "unchecked") {
    const format = roster?.formatByName?.get(nameKey(slot?.class_type)) || null;
    // Already checked off for the format (the room is what is missing):
    // checking off again would change nothing.
    const canCheckOff = !!(person?.id && format && !person.formatIds?.has(format.id));
    return { kind: "unchecked", from, reason, replacing: !!from, canCheckOff, format };
  }
  return { kind: from ? "replace" : "assign", from, reason };
}

/**
 * Pixels to scroll this tick while dragging near the top or bottom of the
 * viewport: 0 in the middle, up to `max` at the very edge. Negative scrolls up.
 * @param {number} y pointer clientY
 * @param {number} height viewport height
 * @param {{ edge?: number, max?: number, top?: number }} [options] top: height of sticky chrome at the top
 * @returns {number}
 */
export function edgeScrollStep(y, height, { edge = 72, max = 24, top = 0 } = {}) {
  if (!Number.isFinite(y) || !Number.isFinite(height) || height <= 0) return 0;
  const upper = top + edge;
  if (y < upper) {
    const depth = Math.min(1, (upper - Math.max(y, top)) / edge);
    return -Math.max(1, Math.round(max * depth));
  }
  if (y > height - edge) {
    const depth = Math.min(1, (y - (height - edge)) / edge);
    return Math.max(1, Math.round(max * depth));
  }
  return 0;
}

/**
 * Proposed names for a draft preview: slotId -> { instructor, from, rank }.
 * @param {{ assignments?: object[] }|null} draft
 * @returns {Map<string, { instructor: string|null, from: string|null, rank: number|null }>}
 */
export function previewMap(draft) {
  const map = new Map();
  for (const a of draft?.assignments || []) {
    map.set(a.slot_id, { instructor: a.instructor ?? null, from: a.from ?? null, rank: a.rank ?? null });
  }
  return map;
}

/**
 * How many people asked for each slot: slotId -> count.
 * @param {{ bySlot?: Map<string, object[]> }|null} index from buildRequestIndex
 */
export function askCounts(index) {
  const map = new Map();
  for (const [id, list] of index?.bySlot || []) if (list.length) map.set(id, list.length);
  return map;
}

// Which way is better for each draft number.
const METRIC_BETTER = {
  filled: "high",
  firstChoices: "high",
  topThree: "high",
  peopleWithNothing: "low",
  stillOpen: "low",
};

/**
 * For each comparable metric, the id of the one draft that is strictly
 * better than every other distinct draft. A draft that comes out the same as
 * an earlier one (sameAs) is left out of the comparison, so it never shares
 * or steals a mark. A tie for best marks nothing, so nothing stands out for
 * no reason. `changed` is not ranked: fewer is not better.
 * @param {object[]} drafts from draftOptions()
 * @returns {Record<string, Set<string>>}
 */
export function bestDrafts(drafts) {
  const out = {};
  const distinct = (drafts || []).filter((d) => !d.sameAs);
  for (const [key, way] of Object.entries(METRIC_BETTER)) {
    const values = distinct.map((d) => Number(d.metrics?.[key]) || 0);
    const best = way === "high" ? Math.max(...values) : Math.min(...values);
    const winners = distinct.filter((d, i) => values[i] === best).map((d) => d.id);
    out[key] = distinct.length > 1 && winners.length === 1 ? new Set(winners) : new Set();
  }
  return out;
}

/**
 * Pushes an undo entry (newest last), keeping at most `max`.
 * @param {object[]} stack
 * @param {object} entry { label, previous: [{slot_id, instructor}] }
 * @param {number} [max]
 */
export function pushUndo(stack, entry, max = 20) {
  const next = [...(stack || []), entry];
  return next.length > max ? next.slice(next.length - max) : next;
}

/**
 * Applies [{ slot_id, instructor }] to a list of slots (new objects only for
 * the slots that change).
 * @param {object[]} slots
 * @param {Array<{ slot_id: string, instructor: string|null }>} changes
 * @returns {object[]}
 */
export function applyAssignments(slots, changes) {
  const next = new Map((changes || []).map((c) => [c.slot_id, hasText(c.instructor) ? c.instructor.trim() : null]));
  if (!next.size) return slots;
  return (slots || []).map((s) => (next.has(s.id) ? { ...s, instructor: next.get(s.id) } : s));
}

/**
 * Plan slots for the "Let me choose" list, grouped by room, then by day
 * (Monday first), then time: [{ room, days: [{ day, label, slots }] }].
 * @param {object[]} slots active plan slots
 */
export function groupForOffer(slots) {
  const rooms = [];
  for (const room of CLASS_ROOMS) {
    const inRoom = (slots || []).filter((s) => s.room === room && s.active !== false).sort(byWeek);
    if (!inRoom.length) continue;
    const days = [];
    for (const d of WEEK_ORDER) {
      const list = inRoom.filter((s) => Number(s.day_of_week) === d);
      if (list.length) days.push({ day: d, label: DOW_FULL[d], slots: list });
    }
    rooms.push({ room, days });
  }
  return rooms;
}

/**
 * The slot ids offered for an offer choice.
 *   all   every active slot on the plan
 *   open  active slots with no instructor
 *   pick  the ids in `picked` that are active on the plan
 * @param {"all"|"open"|"pick"} choice
 * @param {object[]} slots
 * @param {Iterable<string>} [picked]
 * @returns {string[]} in week order
 */
export function offerIds(choice, slots, picked = []) {
  const active = (slots || []).filter((s) => s.active !== false).sort(byWeek);
  if (choice === "open") return active.filter((s) => !hasText(s.instructor)).map((s) => s.id);
  if (choice === "pick") {
    const want = new Set(picked);
    return active.filter((s) => want.has(s.id)).map((s) => s.id);
  }
  return active.map((s) => s.id);
}

/**
 * Which offer choice matches a saved offer: "all", "open", or "pick".
 * @param {string[]} slotIds offered now
 * @param {object[]} slots active plan slots
 */
export function offerChoiceFor(slotIds, slots) {
  const have = new Set(slotIds || []);
  const same = (ids) => ids.length === have.size && ids.every((id) => have.has(id));
  if (same(offerIds("all", slots))) return "all";
  if (same(offerIds("open", slots)) && have.size) return "open";
  return "pick";
}

/**
 * Picks that would be lost by taking slots off the offer: how many classes
 * that people picked are being removed, and how many answers lose a pick.
 * @param {string[]} before offered ids now
 * @param {string[]} after offered ids after saving
 * @param {{ bySlot?: Map<string, object[]> }|null} index
 * @returns {{ classes: number, people: number }}
 */
export function picksLost(before, after, index) {
  const keep = new Set(after || []);
  const people = new Set();
  let classes = 0;
  for (const id of before || []) {
    if (keep.has(id)) continue;
    const askers = index?.bySlot?.get(id) || [];
    if (!askers.length) continue;
    classes += 1;
    for (const a of askers) people.add(a.request?.id);
  }
  return { classes, people: people.size };
}

/**
 * The person's first name for short labels ("Ana" from "Ana Prado").
 * @param {string} name
 */
export function firstName(name) {
  return String(name || "").trim().split(/\s+/)[0] || "";
}

/**
 * True when a slot's instructor cell names this person.
 * @param {object} slot
 * @param {string} name
 */
export function teaches(slot, name) {
  const key = nameKey(name);
  return !!key && splitInstructors(slot?.instructor).some((n) => nameKey(n) === key);
}

/**
 * Classes added to the plan while its request form was up: active slots
 * created after the form, newest first (by the minute; within a minute in
 * week order), each with whether the form offers
 * it and how many answers picked it so far.
 * @param {object[]} slots plan slots (with created_at)
 * @param {object|null} form the plan's form (with created_at)
 * @param {Iterable<string>} offeredIds slot ids the form offers
 * @param {{ bySlot?: Map<string, object[]> }|null} [index] buildRequestIndex()
 * @returns {Array<{ slot: object, onForm: boolean, picks: number }>}
 */
export function addedSinceForm(slots, form, offeredIds = [], index = null) {
  const since = String(form?.created_at || "");
  if (!since) return [];
  const on = new Set(offeredIds || []);
  const t0 = Date.parse(since);
  return (slots || [])
    .filter((s) => s.active !== false && s.created_at && Date.parse(s.created_at) > t0)
    // Newest first by the minute, so a batch added in one go reads in week order.
    .sort((a, b) => Math.floor(Date.parse(b.created_at) / 60000) - Math.floor(Date.parse(a.created_at) / 60000) || byWeek(a, b))
    .map((slot) => ({ slot, onForm: on.has(slot.id), picks: (index?.bySlot?.get(slot.id) || []).length }));
}

/**
 * What the form offers against the plan: how many active classes it
 * offers (in all and per class room) and the active classes it does not
 * offer, in week order.
 * @param {object[]} slots plan slots
 * @param {Iterable<string>} offeredIds
 * @returns {{ offered: number, byRoom: Record<string, number>, total: number, notOnForm: object[] }}
 */
export function formCoverage(slots, offeredIds = []) {
  const on = new Set(offeredIds || []);
  const active = (slots || []).filter((s) => s.active !== false).sort(byWeek);
  const byRoom = {};
  for (const r of CLASS_ROOMS) byRoom[r] = 0;
  let offered = 0;
  const notOnForm = [];
  for (const s of active) {
    if (on.has(s.id)) {
      offered += 1;
      byRoom[s.room] = (byRoom[s.room] || 0) + 1;
    } else {
      notOnForm.push(s);
    }
  }
  return { offered, byRoom, total: active.length, notOnForm };
}

/**
 * The confirm text for removing a class added while the form was up.
 * @param {{ label: string, picks?: number, onForm?: boolean }} args label: "Tue 9:15 AM · La Villita"
 * @returns {string}
 */
export function removeAddedMessage({ label, picks = 0, onForm = true }) {
  const base = `${label} comes off the plan${onForm ? " and off the request form" : ""}.`;
  if (!picks) return `${base} No one has picked it yet.`;
  return `${base} ${picks === 1 ? "1 answer loses" : `${picks} answers lose`} a pick. The rest of ${picks === 1 ? "that answer stays" : "those answers stay"} as sent.`;
}
