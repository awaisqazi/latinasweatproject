// Class requests (Studio Spaces): a request form per schedule plan, ranked
// answers from instructors, and the helpers that assign from them.
// Server contract: supabase/migrations/20261204120000_class_requests.sql,
// 20261206120000_class_requests_no_email.sql,
// 20261207120000_class_request_term.sql and
// 20261208120000_class_request_adjust.sql (adding times while a form is live)
//
// Model
//   One request form per plan (class_request_forms.plan_id). It offers some
//   of the plan's slots (class_request_form_slots). Each person answers once
//   per form (class_requests: one per roster person, or per typed name when
//   they are not on the list; older answers may carry an email) with ranked picks
//   (class_request_picks.rank, 1 = most wanted, gaps allowed). An answer may
//   be linked to a roster person (instructor_id). A form may cover more than
//   its plan's month: runs_through is the last month the schedule runs
//   (null = the plan's month only). wanted_per_week is still stored on older
//   answers but no longer read: the manager decides how many classes.
//
// Pure helpers come first (no Supabase). They take the roster from
// scheduleBuilder.buildRoster() and plan slots as loaded by
// scheduleBuilder.loadPlanSlots(). Names always match through nameKey().
//
// Data calls never throw. Every one resolves to { data, error, code }, the
// same convention as scheduleBuilder.js. When the database has not had the
// class requests update yet, code is NOT_SET_UP so the UI can show its calm
// "not switched on yet" note instead of an error.

import {
  FORMAT_TO_DECIDE,
  WEEK_ORDER,
  addMonths,
  hhmm,
  isFormatToDecide,
  instructorLoad,
  minutesOf,
  monthLabel,
  monthStart,
  nameKey,
  recommendInstructors,
  roomWarning,
  roomsFact,
  shortDate,
  slotLabel,
  splitInstructors,
  weekdayOf,
} from "./scheduleBuilder.js";
import { CLASS_ROOMS, DOW_FULL, DOW_LABELS, ROOM_SHORT, formatTime12 } from "./spacesAdmin.js";

/** Code for "the class requests tables or RPCs are not in this database yet". */
export const NOT_SET_UP = "not_set_up";
/** Code for a public call that took longer than the timeout. */
export const TIMED_OUT = "timeout";
/** Code when the site has no Supabase settings. */
export const NOT_CONFIGURED = "not_configured";
export const PUBLIC_TIMEOUT_MS = 10000;

export const FORM_COLUMNS = "id, plan_id, status, closes_on, message, runs_through, created_by, created_at, updated_at";
/** The columns before 20261207120000_class_request_term.sql (no runs_through). */
const FORM_COLUMNS_OLD = "id, plan_id, status, closes_on, message, created_by, created_at, updated_at";
export const REQUEST_COLUMNS =
  "id, form_id, instructor_id, name, email, wanted_per_week, notes, created_at, updated_at";
/** Most answers one form holds (submit_class_request answers form_full). */
export const MAX_ANSWERS = 300;
/** Most picks one answer keeps (rank is 1 to 100). */
export const MAX_PICKS = 100;

const MISSING_CODES = new Set(["42P01", "PGRST205", "PGRST202", "42883"]);
const NOT_SET_UP_TEXT = "Class requests are not set up on this site yet. Ask whoever looks after the website to turn them on.";

/* ------------------------------------------------------------------ *
 * Small readers
 * ------------------------------------------------------------------ */

function hasText(value) {
  return typeof value === "string" && value.trim() !== "";
}
function isActiveSlot(slot) {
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
function slotStart(slot) {
  return minutesOf(slot?.start_time);
}
function slotEnd(slot) {
  return slotStart(slot) + (Number(slot?.duration_minutes) || 60);
}
function overlaps(a, b) {
  return (
    Number(a.day_of_week) === Number(b.day_of_week) &&
    slotStart(a) < slotEnd(b) &&
    slotStart(b) < slotEnd(a)
  );
}
function compareSlots(a, b) {
  return (
    weekIndex(a.day_of_week) - weekIndex(b.day_of_week) ||
    slotStart(a) - slotStart(b) ||
    roomIndex(a.room) - roomIndex(b.room) ||
    String(a.id).localeCompare(String(b.id))
  );
}
function byText(a, b) {
  return String(a).localeCompare(String(b));
}
function cellKeys(cell) {
  return splitInstructors(cell).map(nameKey);
}
function roomShort(room) {
  return ROOM_SHORT[room] || room || "";
}
function time12(time) {
  return formatTime12(hhmm(time));
}

/**
 * "1st", "2nd", "3rd", "4th", "11th", "22nd".
 * @param {number} n
 * @returns {string}
 */
export function ordinal(n) {
  const v = Math.abs(Math.trunc(Number(n) || 0));
  const tens = v % 100;
  if (tens >= 11 && tens <= 13) return `${v}th`;
  const last = v % 10;
  return `${v}${last === 1 ? "st" : last === 2 ? "nd" : last === 3 ? "rd" : "th"}`;
}

function plural(n, one, many = `${one}es`) {
  return `${n} ${n === 1 ? one : many}`;
}

/**
 * How many classes a week someone can be given: their roster weekly_max,
 * Infinity when it is not set. The answer's wanted_per_week (older answers)
 * is not read: the manager makes that call.
 * @param {object|null} _request the answer (kept for callers; not read)
 * @param {object|null} person
 * @returns {number}
 */
export function weeklyCap(_request, person) {
  const max = Number(person?.weekly_max);
  return Number.isFinite(max) && max > 0 ? max : Infinity;
}

/**
 * Classes a week each person held when the plan was carried over (copied or
 * uploaded): nameKey -> count of active slots whose carried_instructor
 * names them. Slots added by hand later carry nobody.
 * @param {object[]} planSlots
 * @returns {Map<string, number>}
 */
export function carriedLoad(planSlots) {
  const out = new Map();
  for (const s of planSlots || []) {
    if (!isActiveSlot(s)) continue;
    for (const k of new Set(cellKeys(s.carried_instructor))) out.set(k, (out.get(k) || 0) + 1);
  }
  return out;
}

/**
 * What the manager sees about one answer, to help decide how many classes
 * to give and which:
 *   teachesNow   classes a week they held when the plan was carried over
 *   picked       their picks still on the plan
 *   weeklyMax    roster weekly_max, or null when not set
 *   picksTaughtNow  of those picks, how many they held when the plan was
 *                carried over
 *   overlapLine  "3 of 5 picks are times they teach now" ("" when none)
 * @param {{ answer: object, planSlots?: object[] }} args answer from buildRequestIndex
 */
export function answerFacts({ answer, planSlots = [] } = {}) {
  const active = (planSlots || []).filter(isActiveSlot);
  const byId = new Map(active.map((s) => [s.id, s]));
  const key = answer?.key || nameKey(answer?.name);
  const teachesNow = key ? carriedLoad(active).get(key) || 0 : 0;
  const onPlan = (answer?.picks || []).filter((p) => byId.has(p.slot_id));
  const picksTaughtNow = key ? onPlan.filter((p) => cellKeys(byId.get(p.slot_id).carried_instructor).includes(key)).length : 0;
  const max = Number(answer?.person?.weekly_max);
  const picked = onPlan.length;
  return {
    teachesNow,
    picked,
    weeklyMax: Number.isFinite(max) && max > 0 ? max : null,
    picksTaughtNow,
    overlapLine: picksTaughtNow
      ? `${picksTaughtNow} of ${plural(picked, "pick", "picks")} ${picksTaughtNow === 1 ? "is a time" : "are times"} they teach now`
      : "",
  };
}

/* ------------------------------------------------------------------ *
 * Index
 * ------------------------------------------------------------------ */

/**
 * @typedef {object} Answer
 * @property {object} request   the class_requests row
 * @property {object|null} person roster instructor (buildRoster) or null
 * @property {string} key       nameKey of the person's roster name, else of the answer's name
 * @property {string} name      roster name when linked, else the name they typed
 * @property {Array<{slot_id: string, rank: number}>} picks by rank
 */

/**
 * Reads answers and picks into lookups.
 *   answers  every answer (Answer), by name
 *   bySlot   slotId -> [{ request, rank, person, answer }] best rank first,
 *            then name
 *   byPerson nameKey -> Answer (the roster name when linked). When two
 *            answers land on one person, the most recently updated wins.
 *   byId     request id -> Answer
 *   unlinked answers with no roster match
 * A request links by instructor_id first, else by a roster name equal to
 * the name they typed (nameKey).
 * @param {{ requests?: object[], picks?: object[], roster?: object }} args
 */
export function buildRequestIndex({ requests = [], picks = [], roster } = {}) {
  const picksBy = new Map();
  for (const p of picks || []) {
    if (!p || !p.request_id || !p.slot_id) continue;
    if (!picksBy.has(p.request_id)) picksBy.set(p.request_id, []);
    picksBy.get(p.request_id).push({ slot_id: p.slot_id, rank: Number(p.rank) || 0 });
  }

  const answers = [];
  for (const request of requests || []) {
    if (!request || !request.id) continue;
    const person =
      (request.instructor_id && roster?.instructorById?.get(request.instructor_id)) ||
      roster?.instructorByName?.get(nameKey(request.name)) ||
      null;
    const list = (picksBy.get(request.id) || []).sort(
      (a, b) => a.rank - b.rank || byText(a.slot_id, b.slot_id),
    );
    const seen = new Set();
    const uniq = list.filter((p) => (seen.has(p.slot_id) ? false : seen.add(p.slot_id)));
    answers.push({
      request,
      person,
      key: nameKey(person ? person.name : request.name),
      name: person ? person.name : String(request.name || "").trim(),
      picks: uniq,
    });
  }
  answers.sort((a, b) => byText(a.name, b.name) || byText(a.request.id, b.request.id));

  // When two answers land on one person, the one that looks most like that
  // person speaks for them: an email equal to their roster email first (only
  // older answers carry an email), then a typed name equal to their roster
  // name, then the most recent. The public form lets anyone pick a name from
  // the list, so "most recent" alone would let any later answer replace the
  // real one in the drafts.
  const trust = (a) => {
    if (!a.person) return 0;
    const rosterEmail = String(a.person.email || "").trim().toLowerCase();
    if (rosterEmail && rosterEmail === String(a.request.email || "").trim().toLowerCase()) return 2;
    return nameKey(a.request.name) === nameKey(a.person.name) ? 1 : 0;
  };
  const stamp = (a) => String(a.request.updated_at || a.request.created_at || "");
  const byPerson = new Map();
  const byId = new Map();
  for (const a of answers) {
    byId.set(a.request.id, a);
    const prev = byPerson.get(a.key);
    const better = !prev || trust(a) - trust(prev) > 0 || (trust(a) === trust(prev) && stamp(a) > stamp(prev));
    if (better) byPerson.set(a.key, a);
  }

  const bySlot = new Map();
  for (const a of answers) {
    if (byPerson.get(a.key) !== a) continue;
    for (const p of a.picks) {
      if (!bySlot.has(p.slot_id)) bySlot.set(p.slot_id, []);
      bySlot.get(p.slot_id).push({ request: a.request, rank: p.rank, person: a.person, answer: a });
    }
  }
  for (const list of bySlot.values()) {
    list.sort((x, y) => x.rank - y.rank || byText(x.answer.name, y.answer.name) || byText(x.request.id, y.request.id));
  }

  return {
    answers,
    bySlot,
    byPerson,
    byId,
    unlinked: answers.filter((a) => !a.person),
  };
}

/**
 * Score bonus for a pick's rank: 1st 40, 2nd 30, 3rd 22, 4th 16, 5th 12,
 * 6th and later 8. Anything not a positive rank is 0.
 * @param {number} rank
 * @returns {number}
 */
export function rankBonus(rank) {
  const r = Number(rank);
  if (!Number.isFinite(r) || r < 1) return 0;
  return [40, 30, 22, 16, 12][Math.trunc(r) - 1] ?? 8;
}

function emptyIndex() {
  return buildRequestIndex({});
}

function clashFor(key, slot, planSlots) {
  return (
    (planSlots || []).find(
      (o) => isActiveSlot(o) && o.id !== slot.id && o !== slot && cellKeys(o.instructor).includes(key) && overlaps(o, slot),
    ) || null
  );
}

function clashText(o) {
  return `Teaching ${o.class_type} in ${roomShort(o.room)} at ${time12(o.start_time)}`;
}

/* ------------------------------------------------------------------ *
 * Recommendations with requests
 * ------------------------------------------------------------------ */

/**
 * recommendInstructors() with the requests layered on top. Each Rec gains
 * `askedRank` (their rank for this slot or null), `answered` and
 * `teachesNow` (classes a week they held when the plan was carried over).
 *   asked this slot:            +50 + rankBonus(rank), "Asked for this, 1st choice"
 *   answered, did not ask:      -15, "Did not ask for this slot"
 *   has not answered:           no change, "Has not answered the form"
 * The groups are re-sorted (recommended and busy by score then name).
 * `asked` lists everyone who asked for the slot, any eligibility, best first
 * (eligible without a clash or a room warning, then rank, then score, then
 * name), each with { request, rank, person, name, eligible, clash, rec,
 * roomWarning }. roomWarning is "Not checked off for La Villita" when the
 * person has rooms on file and the slot's room is not one of them
 * (scheduleBuilder.roomWarning), else null. `unlinked` is the subset with
 * no roster person.
 * @param {{ slot: object, planSlots?: object[], roster: object, typeStats?: object[], index?: ReturnType<typeof buildRequestIndex> }} args
 */
export function recommendWithRequests({ slot, planSlots = [], roster, typeStats, index } = {}) {
  const idx = index || emptyIndex();
  const base = recommendInstructors({ slot, planSlots, roster, typeStats });
  const out = { recommended: [], busy: [], others: [], asked: [], unlinked: [] };
  if (!slot || !roster) return out;

  const askers = idx.bySlot.get(slot.id) || [];
  const askedBy = new Map(askers.map((a) => [a.answer.key, a]));
  const carried = carriedLoad(planSlots);

  const layer = (rec) => {
    const key = nameKey(rec.instructor.name);
    const answer = idx.byPerson.get(key) || null;
    const ask = askedBy.get(key) || null;
    const reasons = [...rec.reasons];
    let score = rec.score;
    if (ask) {
      score += 50 + rankBonus(ask.rank);
      reasons.unshift(`Asked for this, ${ordinal(ask.rank)} choice`);
    } else if (answer) {
      score -= 15;
      reasons.push("Did not ask for this slot");
    } else {
      reasons.push("Has not answered the form");
    }
    return {
      ...rec,
      score: Math.round(score * 10) / 10,
      reasons,
      askedRank: ask ? ask.rank : null,
      answered: !!answer,
      teachesNow: carried.get(key) || 0,
    };
  };

  const byName = (a, b) => byText(a.instructor.name, b.instructor.name);
  const byScore = (a, b) => b.score - a.score || byName(a, b);
  out.recommended = base.recommended.map(layer).sort(byScore);
  out.busy = base.busy.map(layer).sort(byScore);
  out.others = base.others.map(layer).sort(byName);

  const recByKey = new Map();
  for (const r of [...out.recommended, ...out.busy, ...out.others]) recByKey.set(nameKey(r.instructor.name), r);
  const format = roster.formatByName?.get(nameKey(slot.class_type)) || null;

  out.asked = askers
    .map((a) => {
      const key = a.answer.key;
      const rec = a.person ? recByKey.get(key) || null : null;
      const person = a.person;
      const eligible = !!(person && person.status === "active" && format && person.formatIds?.has(format.id));
      const clash = person ? clashFor(key, slot, planSlots) : null;
      const roomNote = person ? roomWarning(person, slot.room) : null;
      return { request: a.request, rank: a.rank, person, name: a.answer.name, eligible, clash, rec, roomWarning: roomNote };
    })
    .sort(
      (x, y) =>
        (x.eligible && !x.clash && !x.roomWarning ? 0 : 1) - (y.eligible && !y.clash && !y.roomWarning ? 0 : 1) ||
        x.rank - y.rank ||
        (y.rec?.score ?? -Infinity) - (x.rec?.score ?? -Infinity) ||
        byText(x.name, y.name),
    );
  out.unlinked = out.asked.filter((a) => !a.person);
  return out;
}

/* ------------------------------------------------------------------ *
 * Drop states (canvas highlight while a person is picked up)
 * ------------------------------------------------------------------ */

/**
 * For one person, how every active plan slot reads while they are picked
 * up: slotId -> { state, rank, reason }. States, first match wins:
 *   theirs     already assigned to them
 *   clash      they teach an overlapping class that day
 *   unchecked  not checked off for the slot's format (or the format is
 *              unknown), or the slot's room is not one they may teach in
 *              (scheduleBuilder.roomWarning: "Not checked off for La
 *              Villita"; with the format too, "Not checked off for Yoga
 *              Flow or Gage Park")
 *   top        their 1st to 3rd choice
 *   asked      their 4th choice or later
 *   fine       did not ask, checked off, no clash
 * rank is their rank for the slot (any state) or null.
 * @param {{ person: {name: string}, planSlots?: object[], roster: object, index?: ReturnType<typeof buildRequestIndex> }} args
 * @returns {Map<string, { state: string, rank: number|null, reason: string }>}
 */
export function dropStates({ person, planSlots = [], roster, index } = {}) {
  const out = new Map();
  if (!person) return out;
  const idx = index || emptyIndex();
  const key = nameKey(person.name);
  const rosterPerson = roster?.instructorByName?.get(key) || (person.formatIds ? person : null);
  const answer = idx.byPerson.get(key) || null;
  const rankOf = new Map((answer?.picks || []).map((p) => [p.slot_id, p.rank]));

  for (const slot of planSlots || []) {
    if (!isActiveSlot(slot)) continue;
    const rank = rankOf.get(slot.id) ?? null;
    const askedText = rank ? `Asked for this, ${ordinal(rank)} choice` : "";
    if (cellKeys(slot.instructor).includes(key)) {
      out.set(slot.id, { state: "theirs", rank, reason: askedText ? `Teaching this now. ${askedText}` : "Teaching this now" });
      continue;
    }
    const clash = clashFor(key, slot, planSlots);
    if (clash) {
      out.set(slot.id, { state: "clash", rank, reason: clashText(clash) });
      continue;
    }
    const format = roster?.formatByName?.get(nameKey(slot.class_type)) || null;
    // A class whose format is to decide has nothing to be checked off for:
    // it reads like any other open class until a format is picked.
    const undecided = isFormatToDecide(slot.class_type);
    if (!format && !undecided) {
      out.set(slot.id, { state: "unchecked", rank, reason: `${String(slot.class_type || "").trim()} is not in the class formats list` });
      continue;
    }
    const roomNote = roomWarning(rosterPerson, slot.room);
    if (format && !rosterPerson?.formatIds?.has(format.id)) {
      const reason = roomNote ? `Not checked off for ${format.name} or ${roomShort(slot.room)}` : `Not checked off for ${format.name}`;
      out.set(slot.id, { state: "unchecked", rank, reason });
      continue;
    }
    if (roomNote) {
      out.set(slot.id, { state: "unchecked", rank, reason: roomNote });
      continue;
    }
    if (rank) {
      out.set(slot.id, { state: rank <= 3 ? "top" : "asked", rank, reason: askedText });
      continue;
    }
    out.set(slot.id, {
      state: "fine",
      rank: null,
      reason: answer ? "Did not ask for this slot" : "Has not answered the form",
    });
  }
  return out;
}

/* ------------------------------------------------------------------ *
 * People rail
 * ------------------------------------------------------------------ */

/**
 * The People rail: one entry per answer, plus active roster people who
 * have not answered.
 * Each entry: { id, name, request, person, linked, cap, assigned,
 *   assignedSlots, teachesNow, picksTaughtNow, rooms, picks: [{ slot_id,
 *   slot, rank, label, class_type, state: "theirs"|"open"|"taken", by,
 *   roomWarning }], status: "nothing"|"some"|"done" }
 *   rooms       roomsFact() of the roster person ("La Villita", "Gage
 *               Park", "Both", "No room on file"); null when not linked
 *   roomWarning on a pick: "Not checked off for La Villita" when its room
 *               is not one they may teach in, else null
 *   cap         weeklyCap(): the roster weekly_max, null when not set
 *   assigned    classes they hold on the plan now
 *   teachesNow  classes they held when the plan was carried over
 *   status  nothing: holds no class; done: holds their weekly max;
 *           some: anything between (with no max, holding any class is some)
 * Picks whose slot is no longer on the plan are left out. Sorted nothing,
 * some, done, then by name.
 * @param {{ planSlots?: object[], roster?: object, index?: ReturnType<typeof buildRequestIndex> }} args
 * @returns {{ people: object[], notAnswered: object[] }}
 */
export function peopleBoard({ planSlots = [], roster, index } = {}) {
  const idx = index || emptyIndex();
  const active = (planSlots || []).filter(isActiveSlot);
  const slotById = new Map(active.map((s) => [s.id, s]));
  const load = instructorLoad(active);
  const order = { nothing: 0, some: 1, done: 2 };

  const people = idx.answers.map((a) => {
    const held = load.get(a.key) || [];
    const cap = weeklyCap(a.request, a.person);
    const facts = answerFacts({ answer: a, planSlots: active });
    const picks = a.picks
      .filter((p) => slotById.has(p.slot_id))
      .map((p) => {
        const slot = slotById.get(p.slot_id);
        const keys = cellKeys(slot.instructor);
        const state = keys.includes(a.key) ? "theirs" : keys.length ? "taken" : "open";
        return {
          slot_id: p.slot_id,
          slot,
          rank: p.rank,
          label: slotLabel(slot),
          class_type: slot.class_type,
          state,
          by: state === "taken" ? String(slot.instructor).trim() : null,
          roomWarning: a.person ? roomWarning(a.person, slot.room) : null,
        };
      });
    const assigned = held.length;
    const status = assigned === 0 ? "nothing" : Number.isFinite(cap) && assigned >= cap ? "done" : "some";
    return {
      id: a.request.id,
      name: a.name,
      request: a.request,
      person: a.person,
      linked: !!a.person,
      cap: Number.isFinite(cap) ? cap : null,
      assigned,
      assignedSlots: held,
      teachesNow: facts.teachesNow,
      picksTaughtNow: facts.picksTaughtNow,
      rooms: a.person ? roomsFact(a.person.rooms) : null,
      picks,
      status,
    };
  });
  people.sort((x, y) => order[x.status] - order[y.status] || byText(x.name, y.name) || byText(x.id, y.id));

  const answeredIds = new Set(idx.answers.map((a) => a.person?.id).filter(Boolean));
  const notAnswered = (roster?.instructors || [])
    .filter((p) => p.status === "active" && !answeredIds.has(p.id) && !idx.byPerson.has(nameKey(p.name)))
    .sort((x, y) => byText(x.name, y.name));

  return { people, notAnswered };
}

/* ------------------------------------------------------------------ *
 * Draft options
 * ------------------------------------------------------------------ */

const DRAFTS = [
  {
    id: "keep",
    title: "Keep current instructors",
    blurb: "Nobody already teaching a class moves. Open classes go to the people who asked for them.",
    pickIf: "Pick this if the current schedule works and you only need to fill the open classes.",
  },
  {
    id: "choices",
    title: "Top choices first",
    blurb:
      "People get their highest ranked picks where they can, but nobody who teaches now loses their last class. Classes nobody asked for stay as they are.",
    pickIf: "Pick this if you want the most people in the classes they ranked highest and are fine with some classes changing hands.",
  },
  {
    id: "spread",
    title: "Spread classes evenly",
    blurb: "People with the fewest classes pick first and nobody loses their only class, so more people get something.",
    pickIf: "Pick this if you want as many people as possible to have at least one class.",
  },
];

/**
 * Three complete drafts built from the ranked answers:
 *   keep     "Keep current instructors": only open slots change; each goes to
 *            the best asker.
 *   choices  "Top choices first": every slot someone asked for may change
 *            hands; picks are placed best rank first. Open classes left over
 *            then go to any asker who still has room (people moved off a
 *            class during the pass included).
 *   spread   "Spread classes evenly": people take turns level by level
 *            (everyone with 0 classes, then everyone with 1, ...), most
 *            constrained first, each turn their best ranked pick. A class is
 *            only taken from its teacher when they keep at least one more
 *            class than the taker will have, so nobody loses their only class.
 * Hard rules for every draft: only people who asked for the slot, linked to
 * an ACTIVE roster person, checked off for the format, with no overlapping
 * class (any room) and never above weeklyCap(). One instructor per slot. A
 * draft never empties a slot (it only replaces or fills). A class is only
 * taken from the people teaching it when each still holds another class at
 * that moment, so lostEveryClass is always 0. Ties break by the
 * schedule builder's score for that person on that slot, then by name.
 * Deterministic: the same input gives the same output.
 * Each: { id, title, blurb, pickIf, summary, assignments: [{ slot_id, instructor, from,
 *   rank, reason }], metrics: { filled, stillOpen, firstChoices, topThree,
 *   peopleWithNothing, changed, lostEveryClass }, sameAs }
 *   assignments  only the slots the draft changes (from = who holds it now,
 *                null when open), in week order; feed them to assignSlots()
 *   filled / stillOpen  active slots with / without an instructor after it
 *   firstChoices  answers whose 1st ranked pick they hold after it
 *   topThree      picks ranked 1 to 3 their askers hold after it
 *   peopleWithNothing people who answered (one per person, unlinked
 *                 included) holding no class after it
 *   changed       assignments.length
 *   lostEveryClass people teaching before the draft (answered or not) who
 *                 teach nothing after it
 * sameAs: null, or the id of an earlier draft with exactly the same
 *   assignments (the summary then says so too).
 * A shared class ("A, B") is never cut down to one name because one of the
 * two asked for it.
 * @param {{ planSlots?: object[], roster?: object, index?: ReturnType<typeof buildRequestIndex>, typeStats?: object[] }} args
 * @returns {object[]}
 */
export function draftOptions({ planSlots = [], roster, index, typeStats } = {}) {
  const idx = index || emptyIndex();
  const active = (planSlots || []).filter(isActiveSlot).sort(compareSlots);
  const drafts = DRAFTS.map((d) => buildDraft(d, { active, roster, idx, typeStats }));
  // Two drafts that come out the same say so instead of looking like a
  // second choice: sameAs is the id of the first earlier draft with exactly
  // the same assignments, else null.
  const seen = [];
  for (const d of drafts) {
    const sig = JSON.stringify(d.assignments.map((a) => [a.slot_id, a.instructor]));
    const twin = seen.find((x) => x.sig === sig);
    d.sameAs = twin ? twin.id : null;
    if (twin && d.metrics.changed) d.summary = `${d.summary} With these answers it comes out the same as ${twin.title}.`;
    seen.push({ sig, id: d.id, title: d.title });
  }
  return drafts;
}

function buildDraft(def, { active, roster, idx, typeStats }) {
  const slotById = new Map(active.map((s) => [s.id, s]));
  const slotOrder = new Map(active.map((s, i) => [s.id, i]));

  // Working state: slotId -> cell text; person key -> Set of slot ids.
  const cell = new Map(active.map((s) => [s.id, hasText(s.instructor) ? s.instructor.trim() : null]));
  const holds = new Map();
  const addHold = (key, id) => {
    if (!holds.has(key)) holds.set(key, new Set());
    holds.get(key).add(id);
  };
  for (const s of active) for (const k of new Set(cellKeys(s.instructor))) addHold(k, s.id);

  // Candidate pairs: asker x slot, only for slots on the plan.
  const pairs = [];
  for (const s of active) {
    const askers = idx.bySlot.get(s.id) || [];
    if (!askers.length) continue;
    let scores = null;
    for (const a of askers) {
      const person = a.person;
      if (!person || person.status !== "active") continue;
      const format = roster?.formatByName?.get(nameKey(s.class_type));
      if (!format || !person.formatIds?.has(format.id)) continue;
      if (!scores) {
        const rec = recommendInstructors({ slot: s, planSlots: active, roster, typeStats });
        scores = new Map([...rec.recommended, ...rec.busy, ...rec.others].map((r) => [nameKey(r.instructor.name), r.score]));
      }
      pairs.push({
        slot: s,
        key: a.answer.key,
        person,
        answer: a.answer,
        rank: a.rank,
        score: scores.get(a.answer.key) ?? 0,
        cap: weeklyCap(a.request, person),
      });
    }
  }

  const basic = (x, y) =>
    x.rank - y.rank ||
    y.score - x.score ||
    byText(x.person.name, y.person.name) ||
    slotOrder.get(x.slot.id) - slotOrder.get(y.slot.id);
  const sorted = [...pairs].sort(basic);

  const decided = new Set();
  const placed = new Map(); // slotId -> pair that placed it
  const NONE = new Set();
  const count = (key) => holds.get(key)?.size || 0;
  const holdsIt = (p) => (holds.get(p.key) || NONE).has(p.slot.id);

  // A class is only taken from the people teaching it when each of them
  // still holds at least one other class afterwards, checked at the moment
  // of taking. Counts only drop through a take, so nobody who teaches now
  // ends a draft with no class.
  const keepsOne = (p) => cellKeys(cell.get(p.slot.id)).every((k) => k === p.key || count(k) >= 2);
  const canTake = (p) => {
    if (holdsIt(p)) return true;
    if (count(p.key) + 1 > p.cap) return false;
    if (!keepsOne(p)) return false;
    for (const id of holds.get(p.key) || NONE) {
      const o = slotById.get(id);
      if (o && overlaps(o, p.slot)) return false;
    }
    return true;
  };
  const take = (p) => {
    const id = p.slot.id;
    decided.add(id);
    placed.set(id, p);
    // Already teaching it, alone or shared: nothing changes (a co-teacher is
    // never dropped because one of the two asked for the class).
    if (holdsIt(p)) return;
    for (const k of cellKeys(cell.get(id))) holds.get(k)?.delete(id);
    cell.set(id, p.person.name);
    addHold(p.key, id);
  };
  // Open classes left after the main pass go to any asker who still has room
  // (people moved off a class earlier in the pass included). Most contested
  // first is not needed: holds only grow here, so one pass in slot order is
  // complete.
  const fillOpen = (order) => {
    for (const s of active) {
      if (hasText(cell.get(s.id))) continue;
      const cands = sorted.filter((p) => p.slot.id === s.id && canTake(p));
      if (!cands.length) continue;
      take(order ? [...cands].sort(order)[0] : cands[0]);
    }
  };

  if (def.id === "keep") {
    for (const p of sorted) {
      if (hasText(p.slot.instructor) || decided.has(p.slot.id) || !canTake(p)) continue;
      take(p);
    }
  } else if (def.id === "choices") {
    for (const p of sorted) {
      if (decided.has(p.slot.id) || !canTake(p)) continue;
      take(p);
    }
    fillOpen(null);
  } else {
    // Level by level: everyone holding 0 classes gets a turn (the person with
    // the fewest usable picks first), then everyone holding 1, and so on.
    // A turn takes the person's best ranked pick they do not hold yet. A
    // class someone already teaches is only taken from them when they keep
    // at least one more class than the taker will have, so nobody is left
    // with nothing and the spread only ever evens out.
    const byKey = new Map();
    for (const p of sorted) {
      if (!byKey.has(p.key)) byKey.set(p.key, []);
      byKey.get(p.key).push(p);
    }
    const fair = (p) => cellKeys(cell.get(p.slot.id)).every((k) => k === p.key || count(k) >= count(p.key) + 2);
    const usable = (p) => !decided.has(p.slot.id) && !holdsIt(p) && canTake(p) && fair(p);
    const keys = [...byKey.keys()];
    // A later level can make an earlier person's pick fair game again, so
    // sweep until a whole sweep places nobody.
    for (let sweep = true; sweep; ) {
      sweep = false;
      for (let level = 0; keys.some((k) => count(k) >= level); level += 1) {
        for (let progress = true; progress; ) {
          progress = false;
          const turns = keys
            .filter((k) => count(k) === level)
            .map((k) => ({ k, opts: byKey.get(k).filter(usable) }))
            .filter((t) => t.opts.length)
            .sort((x, y) => x.opts.length - y.opts.length || basic(x.opts[0], y.opts[0]));
          for (const t of turns) {
            if (count(t.k) !== level) continue;
            const p = byKey.get(t.k).find(usable);
            if (!p) continue;
            take(p);
            progress = true;
            sweep = true;
          }
        }
      }
    }
    fillOpen((x, y) => count(x.key) - count(y.key) || basic(x, y));
  }

  const assignments = [];
  for (const s of active) {
    const now = cell.get(s.id);
    const was = hasText(s.instructor) ? s.instructor.trim() : null;
    if (nameKey(now) === nameKey(was)) continue;
    const p = placed.get(s.id);
    assignments.push({
      slot_id: s.id,
      instructor: now,
      from: was,
      rank: p ? p.rank : null,
      reason: p ? `Asked for this, ${ordinal(p.rank)} choice` : "",
    });
  }

  let filled = 0;
  for (const s of active) if (hasText(cell.get(s.id))) filled += 1;
  let firstChoices = 0;
  let topThree = 0;
  let peopleWithNothing = 0;
  // One count per person: two answers that land on one person (say, one
  // linked by hand) are one person, read from the answer that wins in byPerson.
  for (const [key, a] of idx.byPerson) {
    const mine = holds.get(key) || NONE;
    const onPlan = a.picks.filter((p) => slotById.has(p.slot_id));
    if (onPlan.length && mine.has(onPlan[0].slot_id)) firstChoices += 1;
    topThree += onPlan.filter((p) => p.rank <= 3 && mine.has(p.slot_id)).length;
    if (!mine.size) peopleWithNothing += 1;
  }
  // Anyone teaching before the draft (answered or not) who teaches nothing after it.
  let lostEveryClass = 0;
  const teachingBefore = new Set();
  for (const s of active) for (const k of cellKeys(s.instructor)) teachingBefore.add(k);
  for (const k of teachingBefore) if (!count(k)) lostEveryClass += 1;
  const metrics = {
    filled,
    stillOpen: active.length - filled,
    firstChoices,
    topThree,
    peopleWithNothing,
    changed: assignments.length,
    lostEveryClass,
  };
  return {
    id: def.id,
    title: def.title,
    blurb: def.blurb,
    pickIf: def.pickIf,
    summary: draftSummary(def, metrics),
    assignments,
    metrics,
    sameAs: null,
  };
}

function draftSummary(def, m) {
  const parts = [def.blurb];
  if (!m.changed) parts.push("With these answers it changes nothing.");
  else parts.push(`Changes ${plural(m.changed, "class")}, ${m.stillOpen} still open.`);
  return parts.join(" ");
}

/* ------------------------------------------------------------------ *
 * Public form helpers
 * ------------------------------------------------------------------ */

/**
 * The public link for a month's form: "{origin}/scheduleinterest/?m=2027-01".
 * Without an origin the link is relative.
 * @param {string} month any date in the month ("2027-01-01" or "2027-01")
 * @param {string} [origin] e.g. "https://www.latinasweatproject.com"
 * @returns {string}
 */
export function formShareLink(month, origin = "") {
  const start = monthStart(month);
  const base = String(origin || "").replace(/\/+$/, "");
  const path = "/scheduleinterest/";
  return start ? `${base}${path}?m=${start.slice(0, 7)}` : `${base}${path}`;
}

/**
 * "Thursday, Dec 10" for a "YYYY-MM-DD" date ("" when it does not parse).
 * With `today`, a date in another year shows its year: "Wednesday, Jan 1, 2025".
 * @param {string} dateStr
 * @param {{ today?: string|null }} [options]
 * @returns {string}
 */
export function dayAndDate(dateStr, { today = null } = {}) {
  const dow = weekdayOf(dateStr);
  if (dow < 0) return "";
  const year = String(dateStr).slice(0, 4);
  const other = today && /^\d{4}/.test(String(today)) && String(today).slice(0, 4) !== year;
  return `${DOW_FULL[dow]}, ${shortDate(dateStr)}${other ? `, ${year}` : ""}`;
}

/* ------------------------------------------------------------------ *
 * Term: how long the schedule runs
 * ------------------------------------------------------------------ */

/** Most months one form can cover (the plan month and 11 after it). */
export const MAX_TERM_MONTHS = 12;
const MONTH_WORDS = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];

/**
 * The last month a form's schedule covers, "YYYY-MM-01". runsThrough null,
 * unreadable, before the plan month or past the 12-month limit reads as the
 * plan month (the same rules save_class_request_form keeps).
 * @param {string} month the plan month (any day in it)
 * @param {string|null} [runsThrough] any day in the last month
 * @returns {string} "" when month does not parse
 */
export function termEnd(month, runsThrough = null) {
  const start = monthStart(month);
  if (!start) return "";
  const end = monthStart(runsThrough);
  if (!end || end <= start || end > addMonths(start, MAX_TERM_MONTHS - 1)) return start;
  return end;
}

/**
 * How many months the schedule runs: 1 for a one-month form, up to 12.
 * @param {string} month
 * @param {string|null} [runsThrough]
 * @returns {number} 0 when month does not parse
 */
export function termMonths(month, runsThrough = null) {
  const start = monthStart(month);
  if (!start) return 0;
  const end = termEnd(start, runsThrough);
  return (Number(end.slice(0, 4)) - Number(start.slice(0, 4))) * 12 + Number(end.slice(5, 7)) - Number(start.slice(5, 7)) + 1;
}

function monthName(m) {
  return monthLabel(m).split(" ")[0] || "";
}

/**
 * The term in words:
 *   one month    "January 2027"
 *   same year    "January to March 2027"
 *   across years "November 2026 to February 2027"
 * short: no year, for places that already use a bare month name
 * ("January", "January to March", "November to February").
 * @param {string} month
 * @param {string|null} [runsThrough]
 * @param {{ short?: boolean, joiner?: string }} [options] joiner: " to " by default
 * @returns {string}
 */
export function termLabel(month, runsThrough = null, { short = false, joiner = " to " } = {}) {
  const start = monthStart(month);
  if (!start) return "";
  const end = termEnd(start, runsThrough);
  if (end === start) return short ? monthName(start) : monthLabel(start);
  if (short) return `${monthName(start)}${joiner}${monthName(end)}`;
  if (start.slice(0, 4) === end.slice(0, 4)) return `${monthName(start)}${joiner}${monthLabel(end)}`;
  return `${monthLabel(start)}${joiner}${monthLabel(end)}`;
}

/**
 * The commitment sentence for the public form, "" for a one-month form:
 * "This schedule runs January through March 2027. Pick times you can commit
 * to for all three months."
 * @param {string} month
 * @param {string|null} [runsThrough]
 * @returns {string}
 */
export function termSentence(month, runsThrough = null) {
  const n = termMonths(month, runsThrough);
  if (n < 2) return "";
  return `This schedule runs ${termLabel(month, runsThrough, { joiner: " through " })}. Pick times you can commit to for all ${MONTH_WORDS[n] || n} months.`;
}

/**
 * The end months the admin can pick for a plan month: the plan month itself
 * ("January only"), then "Through February 2027" ... 11 months out.
 * @param {string} month
 * @returns {Array<{ value: string, label: string, months: number }>} value "YYYY-MM-01"
 */
export function termOptions(month) {
  const start = monthStart(month);
  if (!start) return [];
  const out = [{ value: start, label: `${monthName(start)} only`, months: 1 }];
  for (let i = 1; i < MAX_TERM_MONTHS; i += 1) {
    const m = addMonths(start, i);
    out.push({ value: m, label: `Through ${monthLabel(m)}`, months: i + 1 });
  }
  return out;
}

/**
 * A ready-to-paste note for the team group chat. With `today`, a last day
 * in another year shows its year. A form longer than one month says how
 * long people commit for.
 * @param {{ month: string, runsThrough?: string|null, closesOn?: string|null, link: string, today?: string|null }} args
 * @returns {string}
 */
export function formShareMessage({ month, runsThrough = null, closesOn = null, link, today = null } = {}) {
  const label = termLabel(month, runsThrough) || "Next month";
  const n = termMonths(month, runsThrough);
  const lines = [`${label} teaching schedule: the request form is open.`];
  if (n > 1) {
    lines.push(
      `This schedule runs for ${MONTH_WORDS[n] || n} months, so pick times you can commit to through ${monthName(termEnd(month, runsThrough))}.`,
    );
  }
  lines.push("Pick the times you can teach and put them in order, most wanted first.");
  const by = closesOn ? dayAndDate(closesOn, { today }) : "";
  if (by) lines.push(`Please answer by ${by}.`);
  lines.push(link || "");
  return lines.filter(Boolean).join("\n\n");
}

/**
 * Offered slots grouped for the public form: Monday first, then time, then
 * room. Optional room filter (a CLASS_ROOMS value or "all").
 * @param {object[]} slots slots from get_class_request_form
 * @param {{ room?: string }} [options]
 * @returns {Array<{ day: number, label: string, slots: object[] }>}
 */
export function groupFormSlots(slots, { room = "all" } = {}) {
  const groups = new Map();
  const list = [...(slots || [])].filter((s) => room === "all" || !room || s.room === room).sort(compareSlots);
  for (const s of list) {
    const d = Number(s.day_of_week);
    if (!groups.has(d)) groups.set(d, []);
    groups.get(d).push(s);
  }
  return WEEK_ORDER.filter((d) => groups.has(d)).map((d) => ({ day: d, label: DOW_FULL[d], slots: groups.get(d) }));
}

/**
 * Which offered times the public form shows a person, by the rooms they
 * may teach in (get_class_request_form people[].rooms, the rule in
 * 20261208130000_class_request_rooms.sql).
 *   rooms    the class rooms they may pick in (CLASS_ROOMS order); every
 *            class room when nothing is on file, for a typed name, or
 *            before a name is chosen (person null)
 *   limited  true when at least one class room is not theirs
 *   hidden   class rooms the form offers times in that they are not shown
 *   slots    the offered slots in their rooms, in the order given
 * @param {{ rooms?: string[] }|null} person
 * @param {object[]} slots
 * @returns {{ rooms: string[], limited: boolean, hidden: string[], slots: object[] }}
 */
export function formRoomsFor(person, slots) {
  const mine = CLASS_ROOMS.filter((r) => Array.isArray(person?.rooms) && person.rooms.includes(r));
  const limited = mine.length > 0 && mine.length < CLASS_ROOMS.length;
  const rooms = limited ? mine : [...CLASS_ROOMS];
  const list = slots || [];
  const shown = limited ? list.filter((s) => rooms.includes(s.room)) : [...list];
  const hidden = limited ? CLASS_ROOMS.filter((r) => !rooms.includes(r) && list.some((s) => s.room === r)) : [];
  return { rooms, limited, hidden, slots: shown };
}

/**
 * The quiet line on the pick step when one room is not shown: "You are
 * seeing Gage Park times. To teach in La Villita as well, message the chief
 * of staff." "" when nothing is hidden.
 * @param {ReturnType<typeof formRoomsFor>} view
 * @returns {string}
 */
export function hiddenRoomLine(view) {
  if (!view?.limited || !view.hidden?.length) return "";
  const shown = view.rooms.map(roomShort).join(" and ");
  const hidden = view.hidden.map(roomShort).join(" and ");
  return `You are seeing ${shown} times. To teach in ${hidden} as well, message the chief of staff.`;
}

/**
 * Picks kept and dropped when the form shows a person fewer rooms (a
 * restored draft or an earlier answer). Order is kept. Ids not among the
 * offered slots are left alone (the caller drops those already).
 * @param {string[]} picks slot ids
 * @param {Map<string, object>} slotById offered slots
 * @param {string[]} rooms formRoomsFor().rooms
 * @returns {{ kept: string[], dropped: object[] }} dropped: the slots
 */
export function picksInRooms(picks, slotById, rooms) {
  const kept = [];
  const dropped = [];
  for (const id of picks || []) {
    const s = slotById?.get(id);
    if (s && !(rooms || []).includes(s.room)) dropped.push(s);
    else kept.push(id);
  }
  return { kept, dropped };
}

/**
 * Says once, plainly, how many picks came off and why: "2 times you
 * picked before are in La Villita, so they came off your list." "" for
 * none.
 * @param {object[]} dropped slots (picksInRooms().dropped)
 * @returns {string}
 */
export function droppedRoomLine(dropped) {
  const list = dropped || [];
  if (!list.length) return "";
  const rooms = [...new Set(list.map((s) => s.room))];
  const where = rooms.length === 1 && roomShort(rooms[0]) ? `in ${roomShort(rooms[0])}` : "in a room this form does not show you";
  return list.length === 1
    ? `1 time you picked before is ${where}, so it came off your list.`
    : `${list.length} times you picked before are ${where}, so they came off your list.`;
}

/**
 * "6:00 to 7:00 AM" / "11:30 AM to 12:30 PM" for a slot.
 * @param {object} slot
 * @returns {string}
 */
export function slotTimeRange(slot) {
  const a = slotStart(slot);
  const b = slotEnd(slot);
  const fmt = (m) => {
    const h = Math.floor(m / 60) % 24;
    const min = m % 60;
    return { text: `${h % 12 === 0 ? 12 : h % 12}:${String(min).padStart(2, "0")}`, ampm: h >= 12 ? "PM" : "AM" };
  };
  const x = fmt(a);
  const y = fmt(b);
  return x.ampm === y.ampm ? `${x.text} to ${y.text} ${y.ampm}` : `${x.text} ${x.ampm} to ${y.text} ${y.ampm}`;
}

/**
 * The slot ids a person teaches now (their name in the instructor cell),
 * for the "For reference: when you teach now" note on the public form.
 * @param {object[]} slots
 * @param {string} name
 * @returns {string[]} in week order
 */
export function slotsTaughtBy(slots, name) {
  const key = nameKey(name);
  if (!key) return [];
  return [...(slots || [])]
    .filter((s) => cellKeys(s.instructor).includes(key))
    .sort(compareSlots)
    .map((s) => s.id);
}

/**
 * Offered classes that would read the same on the public form (same day,
 * start, length and room; it should not happen, one room holds one class
 * at a time): slotId -> { n, of } for each of them, in week order, so the
 * form can tell them apart without naming the format. Others are left out.
 * @param {object[]} slots
 * @returns {Map<string, { n: number, of: number }>}
 */
export function sameTimeListings(slots) {
  const groups = new Map();
  for (const s of [...(slots || [])].sort(compareSlots)) {
    const k = `${Number(s.day_of_week)}|${slotStart(s)}|${slotEnd(s)}|${s.room}`;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(s.id);
  }
  const out = new Map();
  for (const ids of groups.values()) {
    if (ids.length < 2) continue;
    ids.forEach((id, i) => out.set(id, { n: i + 1, of: ids.length }));
  }
  return out;
}

/* ------------------------------------------------------------------ *
 * Adding times while the form is live ("Adjust plan")
 * ------------------------------------------------------------------ */

/** Most times one "Add times" batch may create. */
export const MAX_BATCH_TIMES = 60;
/** The slot drawer's limits for a class's length, in minutes. */
export const MIN_MINUTES = 15;
export const MAX_MINUTES = 480;

/**
 * "Tue 9:15 to 10:15 AM, La Villita": a time and its studio, nothing else
 * (no format, no name). Safe for the team chat.
 * @param {object} slot
 * @returns {string}
 */
export function timeAndStudio(slot) {
  if (!slot) return "";
  return `${DOW_LABELS[Number(slot.day_of_week)] || ""} ${slotTimeRange(slot)}, ${roomShort(slot.room)}`;
}

function overlapText(other, roster) {
  const when = `${DOW_LABELS[Number(other.day_of_week)] || ""} ${slotTimeRange(other)}`;
  if (isFormatToDecide(other.class_type)) return `Overlaps a class with its format to decide, ${when}`;
  const f = roster?.formatByName?.get(nameKey(other.class_type));
  const name = (f && hasText(f.short_name) ? f.short_name.trim() : f?.name) || String(other.class_type || "").trim() || "a class";
  return `Overlaps ${name}, ${when}`;
}

/**
 * Turns the "Add times" rows into the classes they would create.
 * A row: { rooms: string[], days: number[], start: "HH:MM", minutes, format }.
 * Each room x day of a row is one class. format "" (or FORMAT_TO_DECIDE)
 * means "decide later"; with more than one room the format is always
 * decided later (a format belongs to one room).
 *
 * Rules
 *   - a row with a problem makes no classes; its problems come back in
 *     rowErrors[i] ({ rooms?, days?, start?, minutes? }, plain sentences)
 *   - exact duplicates (same day, start, minutes and room) collapse to the
 *     first; `duplicates` says how many were dropped
 *   - a class that overlaps an active plan class in the same room on the
 *     same day, or an earlier new time in the batch, is left out (the
 *     database refuses two classes in one room at once): it comes back in
 *     `overlapping` with the reason
 *   - `ready` is what would be created, in week order; over `max` sets
 *     overCap (the batch should not be sent)
 * @param {Array<{ rooms?: string[], days?: number[], start?: string, minutes?: number|string, format?: string }>} rows
 * @param {object[]} [planSlots] the plan's slots
 * @param {{ max?: number, roster?: object }} [options] roster: for short format names in reasons
 * @returns {{ ready: object[], overlapping: object[], duplicates: number, rowErrors: object[], overCap: boolean, max: number }}
 *   items: { key, day_of_week, start_time, duration_minutes, room, class_type, row, overlap? }
 */
export function buildTimeBatch(rows, planSlots = [], { max = MAX_BATCH_TIMES, roster = null } = {}) {
  const rowErrors = [];
  const made = [];
  (rows || []).forEach((r, i) => {
    const errs = {};
    const rooms = CLASS_ROOMS.filter((room) => (r?.rooms || []).includes(room));
    const days = WEEK_ORDER.filter((d) => (r?.days || []).map(Number).includes(d));
    const start = hhmm(r?.start);
    const minutes = Number(r?.minutes);
    if (!rooms.length) errs.rooms = "Pick a room.";
    if (!days.length) errs.days = "Pick at least one day.";
    if (!start) errs.start = "Pick a start time.";
    if (!Number.isInteger(minutes) || minutes < MIN_MINUTES || minutes > MAX_MINUTES) {
      errs.minutes = `Use ${MIN_MINUTES} to ${MAX_MINUTES} minutes.`;
    }
    rowErrors.push(errs);
    if (Object.keys(errs).length) return;
    const format = rooms.length === 1 && hasText(r.format) && !isFormatToDecide(r.format) ? r.format.trim() : FORMAT_TO_DECIDE;
    for (const room of rooms) {
      for (const d of days) {
        made.push({
          key: `${d}|${start}|${minutes}|${room}`,
          day_of_week: d,
          start_time: start,
          duration_minutes: minutes,
          room,
          class_type: format,
          row: i,
        });
      }
    }
  });

  const seen = new Set();
  let duplicates = 0;
  const unique = [];
  for (const item of made) {
    if (seen.has(item.key)) {
      duplicates += 1;
      continue;
    }
    seen.add(item.key);
    unique.push(item);
  }
  unique.sort((a, b) => compareSlots({ ...a, id: a.key }, { ...b, id: b.key }));

  const existing = (planSlots || []).filter(isActiveSlot);
  const ready = [];
  const overlapping = [];
  for (const item of unique) {
    const hit = existing.find((s) => s.room === item.room && overlaps(s, item));
    if (hit) {
      overlapping.push({ ...item, overlap: { kind: "plan", slot: hit, text: overlapText(hit, roster) } });
      continue;
    }
    const mate = ready.find((s) => s.room === item.room && overlaps(s, item));
    if (mate) {
      const when = `${DOW_LABELS[mate.day_of_week]} ${slotTimeRange(mate)}`;
      overlapping.push({ ...item, overlap: { kind: "batch", slot: mate, text: `Overlaps another new time, ${when}` } });
      continue;
    }
    ready.push(item);
  }
  return { ready, overlapping, duplicates, rowErrors, overCap: ready.length > max, max };
}

/**
 * The note for the team chat after adding times: the times and studios
 * only (never a format, never a name), week order.
 * @param {{ month: string, runsThrough?: string|null, slots: object[], link: string }} args
 * @returns {string} "" when there are no times
 */
export function newTimesMessage({ month, runsThrough = null, slots = [], link = "" } = {}) {
  const list = [...(slots || [])].sort(compareSlots);
  if (!list.length) return "";
  const label = termLabel(month, runsThrough);
  const one = list.length === 1;
  const lines = [
    `${one ? "New time" : "New times"} on the ${label ? `${label} ` : ""}form:`,
    list.map(timeAndStudio).join("\n"),
    `If you already sent your answers, open the link again to add ${one ? "it" : "these"}. Sending again replaces your earlier answers.`,
  ];
  if (link) lines.push(link);
  return lines.join("\n\n");
}

/* ------------------------------------------------------------------ *
 * Data calls
 * ------------------------------------------------------------------ */

const ACCESS_ERROR = "Your account does not have Studio Spaces access.";
const PASS_THROUGH = new Set(["P0001", "P0002", "22023", "23505", "55000"]);

function sentence(text) {
  const t = String(text || "").trim();
  if (!t) return "";
  const s = t[0].toUpperCase() + t.slice(1);
  return /[.!?]$/.test(s) ? s : `${s}.`;
}

function fail(error, fallback) {
  const code = error?.code || null;
  if (MISSING_CODES.has(code)) return { data: null, error: NOT_SET_UP_TEXT, code: NOT_SET_UP };
  if (code === "42501") return { data: null, error: ACCESS_ERROR, code };
  if (PASS_THROUGH.has(code) && hasText(error?.message)) return { data: null, error: sentence(error.message), code };
  if (code === "23514") return { data: null, error: "Something here is too long or out of range.", code };
  return { data: null, error: fallback, code };
}

async function guard(fallback, fn) {
  try {
    return await fn();
  } catch {
    return { data: null, error: fallback, code: null };
  }
}

/** True when a code from these calls means "not switched on yet". */
export function isNotSetUp(code) {
  return code === NOT_SET_UP || MISSING_CODES.has(code);
}

/**
 * A plan's request form and the slot ids it offers. data is null when the
 * plan has no form.
 * @param {object} supabase
 * @param {string} planId
 * @returns {Promise<{data: {form: object, slotIds: string[]}|null, error: string|null, code: string|null}>}
 */
export async function loadRequestForm(supabase, planId) {
  const msg = "Could not load the request form. Check your connection and try again.";
  return guard(msg, async () => {
    const read = (cols) => supabase.from("class_request_forms").select(cols).eq("plan_id", planId).maybeSingle();
    let { data: form, error } = await read(FORM_COLUMNS);
    // Before the term update the column is not there yet: read without it.
    if (error?.code === "42703") ({ data: form, error } = await read(FORM_COLUMNS_OLD));
    if (error) return fail(error, msg);
    if (!form) return { data: null, error: null, code: null };
    const { data: rows, error: e2 } = await supabase
      .from("class_request_form_slots")
      .select("slot_id")
      .eq("form_id", form.id);
    if (e2) return fail(e2, msg);
    return { data: { form, slotIds: (rows || []).map((r) => r.slot_id) }, error: null, code: null };
  });
}

/**
 * Every request form (for the Class Requests month picker), with its plan
 * month: [{ ...form, month }], newest month first.
 * @param {object} supabase
 */
export async function loadRequestForms(supabase) {
  const msg = "Could not load the request forms. Check your connection and try again.";
  return guard(msg, async () => {
    let [f, p] = await Promise.all([
      supabase.from("class_request_forms").select(FORM_COLUMNS),
      supabase.from("schedule_plans").select("id, month, status"),
    ]);
    // Before the term update the column is not there yet: read without it.
    if (f.error?.code === "42703") f = await supabase.from("class_request_forms").select(FORM_COLUMNS_OLD);
    const error = f.error || p.error;
    if (error) return { ...fail(error, msg), data: [] };
    const plans = new Map((p.data || []).map((x) => [x.id, x]));
    const list = (f.data || [])
      .map((form) => ({ ...form, month: plans.get(form.plan_id)?.month || null, plan_status: plans.get(form.plan_id)?.status || null }))
      .filter((x) => x.month)
      .sort((a, b) => byText(b.month, a.month));
    return { data: list, error: null, code: null };
  });
}

/**
 * A form's answers and their picks.
 * @param {object} supabase
 * @param {string} formId
 * @returns {Promise<{data: {requests: object[], picks: object[]}|null, error: string|null, code: string|null}>}
 */
export async function loadRequests(supabase, formId) {
  const msg = "Could not load the answers. Check your connection and try again.";
  return guard(msg, async () => {
    const { data: requests, error } = await supabase
      .from("class_requests")
      .select(REQUEST_COLUMNS)
      .eq("form_id", formId)
      .order("created_at", { ascending: true });
    if (error) return fail(error, msg);
    const list = Array.isArray(requests) ? requests : [];
    const ids = list.map((r) => r.id);
    const picks = [];
    // Batches keep each request URL short.
    const batches = [];
    for (let i = 0; i < ids.length; i += 100) batches.push(ids.slice(i, i + 100));
    const answers = await Promise.all(
      batches.map((b) => supabase.from("class_request_picks").select("request_id, slot_id, rank").in("request_id", b)),
    );
    for (const a of answers) {
      if (a.error) return fail(a.error, msg);
      picks.push(...(a.data || []));
    }
    picks.sort((x, y) => byText(x.request_id, y.request_id) || x.rank - y.rank);
    return { data: { requests: list, picks }, error: null, code: null };
  });
}

/**
 * Creates or updates a plan's form (save_class_request_form). closes_on,
 * message and runs_through are replaced on every call, so pass the current
 * values when only the status changes. slotIds null keeps the offer as it
 * is. runsThrough: the last month the schedule covers ("YYYY-MM-01"); null
 * or the plan month means the plan month only. It is only sent when set,
 * so a database without the term update still saves one-month forms.
 * @param {object} supabase
 * @param {{ planId: string, slotIds?: string[]|null, closesOn?: string|null, message?: string|null, status?: "open"|"closed"|null, runsThrough?: string|null }} args
 * @returns {Promise<{data: object|null, error: string|null, code: string|null}>} data: the form row + slot_count + answer_count
 */
export async function saveRequestForm(supabase, { planId, slotIds = null, closesOn = null, message = null, status = null, runsThrough = null } = {}) {
  const msg = "Could not save the request form. Check your connection and try again.";
  if (message != null && String(message).trim().length > 600) {
    return { data: null, error: "Keep the note to 600 characters or fewer.", code: null };
  }
  return guard(msg, async () => {
    const args = {
      p_plan_id: planId,
      p_slot_ids: Array.isArray(slotIds) ? slotIds : null,
      p_closes_on: closesOn || null,
      p_message: hasText(message) ? message.trim() : null,
      p_status: status || null,
    };
    const through = monthStart(runsThrough);
    if (through) args.p_runs_through = through;
    const { data, error } = await supabase.rpc("save_class_request_form", args);
    if (error) return fail(error, msg);
    return { data, error: null, code: null };
  });
}

/**
 * Removes one answer (and its picks).
 * @param {object} supabase
 * @param {string} id
 */
export async function deleteRequest(supabase, id) {
  const msg = "Could not remove this answer. Check your connection and try again.";
  return guard(msg, async () => {
    const { data, error } = await supabase.from("class_requests").delete().eq("id", id).select("id");
    if (error) return fail(error, msg);
    if (!Array.isArray(data) || data.length === 0) {
      return { data: null, error: "This answer was not removed. It may already be gone.", code: null };
    }
    return { data: { id }, error: null, code: null };
  });
}

/**
 * Links an answer to a roster person, or clears the link (null).
 * @param {object} supabase
 * @param {string} requestId
 * @param {string|null} instructorId
 * @returns {Promise<{data: object|null, error: string|null, code: string|null}>} data: the answer row
 */
export async function linkRequest(supabase, requestId, instructorId) {
  const msg = "Could not link this answer. Check your connection and try again.";
  return guard(msg, async () => {
    const { data, error } = await supabase.rpc("link_class_request", {
      p_request_id: requestId,
      p_instructor_id: instructorId || null,
    });
    if (error) return fail(error, msg);
    return { data, error: null, code: null };
  });
}

/**
 * Sets who teaches several plan slots in one call (assign_plan_slots).
 * All or nothing. data is the PREVIOUS values ([{ slot_id, instructor }]):
 * pass them back to undo.
 * @param {object} supabase
 * @param {string} planId
 * @param {Array<{ slot_id: string, instructor: string|null }>} assignments
 * @returns {Promise<{data: Array<{slot_id: string, instructor: string|null}>|null, error: string|null, code: string|null}>}
 */
export async function assignSlots(supabase, planId, assignments) {
  const msg = "Could not save these assignments. Check your connection and try again.";
  const list = (assignments || []).map((a) => ({
    slot_id: a.slot_id,
    instructor: hasText(a.instructor) ? a.instructor.trim() : null,
  }));
  if (!list.length) return { data: [], error: null, code: null };
  return guard(msg, async () => {
    const { data, error } = await supabase.rpc("assign_plan_slots", { p_plan_id: planId, p_assignments: list });
    if (error) return fail(error, msg);
    return { data: Array.isArray(data) ? data : [], error: null, code: null };
  });
}

/**
 * Puts classes on a plan's request form without touching the rest of the
 * offer (add_class_request_form_slots). Only active classes of the plan
 * count. data: { ok, added, slot_count }. A plan without a form answers a
 * readable error; a database without the update answers code NOT_SET_UP.
 * @param {object} supabase
 * @param {string} planId
 * @param {string[]} slotIds
 * @returns {Promise<{data: {ok: boolean, added: number, slot_count: number}|null, error: string|null, code: string|null}>}
 */
export async function addRequestFormSlots(supabase, planId, slotIds) {
  const msg = "Could not put these classes on the form. Check your connection and try again.";
  const ids = [...new Set((slotIds || []).filter(Boolean))];
  if (!ids.length) return { data: { ok: true, added: 0, slot_count: null }, error: null, code: null };
  return guard(msg, async () => {
    const { data, error } = await supabase.rpc("add_class_request_form_slots", { p_plan_id: planId, p_slot_ids: ids });
    if (error) return fail(error, msg);
    return { data, error: null, code: null };
  });
}

function withTimeout(promise, ms) {
  let timer;
  return Promise.race([
    Promise.resolve(promise).finally(() => clearTimeout(timer)),
    new Promise((resolve) => {
      timer = setTimeout(() => resolve({ __timedOut: true }), ms);
    }),
  ]);
}

const PUBLIC_REASONS = {
  closed: "This form is closed.",
  none_open: "There is no class request form open right now.",
  slots_unavailable: "The classes you picked are no longer on the form. Pick again from what is listed now.",
  invalid_input: "Something in the form looks off. Check your name and picks, then try again.",
  form_full: "This form is not taking more answers. Please message the studio team directly.",
};

/**
 * Public: the open form (get_class_request_form), 10 second timeout.
 * data is the RPC answer as is ({ ok: true, form, slots, people } or
 * { ok: false, reason, month? }). Timeouts come back with code TIMED_OUT,
 * a missing database update with NOT_SET_UP, no Supabase settings with
 * NOT_CONFIGURED.
 * @param {object|null} supabase
 * @param {string|null} [month] "YYYY-MM" or null for the latest open form
 * @param {{ timeoutMs?: number }} [options]
 */
export async function fetchOpenForm(supabase, month = null, { timeoutMs = PUBLIC_TIMEOUT_MS } = {}) {
  const msg = "The class list did not load. Check your connection and try again.";
  if (!supabase) return { data: null, error: "This page is not connected to the studio database.", code: NOT_CONFIGURED };
  const m = /^(\d{4})-(\d{2})/.exec(String(month || ""));
  return guard(msg, async () => {
    const res = await withTimeout(supabase.rpc("get_class_request_form", { p_month: m ? `${m[1]}-${m[2]}` : null }), timeoutMs);
    if (res?.__timedOut) return { data: null, error: "The class list is taking too long to load. Check your connection and try again.", code: TIMED_OUT };
    if (res?.error) return fail(res.error, msg);
    const data = res?.data;
    if (!data || typeof data !== "object") return { data: null, error: msg, code: null };
    return { data, error: null, code: null };
  });
}

/**
 * Public: sends an answer (submit_class_request), 10 second timeout.
 * data is the RPC answer as is. When it says ok:false, error is a plain
 * sentence and code is the reason (closed, slots_unavailable, ...).
 * The form does not collect an email: p_email is always null. The person is
 * known by instructorId (their roster pick) or, when they are not on the
 * list, by name. Sending again as the same person replaces their answer.
 * The form no longer asks how many classes a week: p_wanted_per_week is
 * always null.
 * @param {object|null} supabase
 * @param {{ formId: string, name: string, slotIds: string[], notes?: string|null, instructorId?: string|null }} payload
 * @param {{ timeoutMs?: number }} [options]
 */
export async function submitRequest(supabase, payload = {}, { timeoutMs = PUBLIC_TIMEOUT_MS } = {}) {
  const msg = "Your answers did not send. Check your connection and try again.";
  if (!supabase) return { data: null, error: "This page is not connected to the studio database.", code: NOT_CONFIGURED };
  return guard(msg, async () => {
    const res = await withTimeout(
      supabase.rpc("submit_class_request", {
        p_form_id: payload.formId,
        p_name: String(payload.name ?? "").trim(),
        p_email: null,
        // The database refuses an answer with more than MAX_PICKS classes
        // outright; send the first MAX_PICKS distinct ones instead.
        p_slot_ids: Array.isArray(payload.slotIds) ? [...new Set(payload.slotIds.filter(Boolean))].slice(0, MAX_PICKS) : [],
        p_wanted_per_week: null,
        p_notes: hasText(payload.notes) ? payload.notes.trim() : null,
        p_instructor_id: payload.instructorId || null,
      }),
      timeoutMs,
    );
    if (res?.__timedOut) return { data: null, error: "That took too long to send. Check your connection and try again.", code: TIMED_OUT };
    if (res?.error) return fail(res.error, msg);
    const data = res?.data;
    if (!data || typeof data !== "object") return { data: null, error: msg, code: null };
    if (!data.ok) return { data, error: PUBLIC_REASONS[data.reason] || PUBLIC_REASONS.invalid_input, code: data.reason || "invalid_input" };
    return { data, error: null, code: null };
  });
}
