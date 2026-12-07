// Class requests · logic tests.  node src/lib/dashboard/test/classRequests.test.mjs
//
// Covers the request index, rank bonus, recommendations with requests, drop
// states, the People rail, the three draft options (hard rules on a messy
// case, determinism, empty cases), the share link and message, the public
// form helpers, the term (how long the schedule runs), the facts shown to
// the manager per answer, and the data calls against a small fake client.
//
// PRIVACY: every name below is invented for this file.

import {
  NOT_CONFIGURED,
  NOT_SET_UP,
  TIMED_OUT,
  MAX_TERM_MONTHS,
  answerFacts,
  assignSlots,
  buildRequestIndex,
  carriedLoad,
  dayAndDate,
  deleteRequest,
  draftOptions,
  dropStates,
  fetchOpenForm,
  formShareLink,
  formShareMessage,
  groupFormSlots,
  isNotSetUp,
  linkRequest,
  loadRequestForm,
  loadRequestForms,
  loadRequests,
  ordinal,
  peopleBoard,
  rankBonus,
  recommendWithRequests,
  sameTimeListings,
  saveRequestForm,
  slotTimeRange,
  slotsTaughtBy,
  submitRequest,
  termEnd,
  termLabel,
  termMonths,
  termOptions,
  termSentence,
  weeklyCap,
  MAX_BATCH_TIMES,
  addRequestFormSlots,
  buildTimeBatch,
  newTimesMessage,
  timeAndStudio,
  droppedRoomLine,
  formRoomsFor,
  hiddenRoomLine,
  picksInRooms,
} from "../classRequests.js";
import { FORMAT_TO_DECIDE, buildRoster, nameKey, splitInstructors } from "../scheduleBuilder.js";
import { dropDecision } from "../../../components/admin/spaces/assignUi.js";

/* ------------------------------------------------------------------ *
 * tiny test harness (same shape as scheduleBuilder.test.mjs)
 * ------------------------------------------------------------------ */

let passed = 0;
const failures = [];
let group = "";
const pending = [];

function describe(name, fn) { group = name; fn(); }
function it(name, fn) {
  const label = `${group} > ${name}`;
  try {
    const out = fn();
    if (out && typeof out.then === "function") {
      pending.push(out.then(() => { passed++; }, (err) => { failures.push(`${label}\n    ${err && err.message ? err.message : err}`); }));
      return;
    }
    passed++;
  } catch (err) { failures.push(`${label}\n    ${err && err.message ? err.message : err}`); }
}
function ok(value, message) { if (!value) throw new Error(message || `expected truthy, got ${JSON.stringify(value)}`); }
function eq(actual, expected, message) {
  if (actual !== expected) throw new Error(`${message || "not equal"}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}
function deepEq(actual, expected, message) {
  const a = JSON.stringify(actual);
  const b = JSON.stringify(expected);
  if (a !== b) throw new Error(`${message || "not deep equal"}:\n    expected ${b}\n    got      ${a}`);
}

/* ------------------------------------------------------------------ *
 * invented roster, plan and answers (the messy case)
 * ------------------------------------------------------------------ */

const LV = "La Villita Room";
const GP = "Gage Park Room";

const FORMATS = [
  { id: "f-sculpt", name: "Yoga Sculpt", room: LV, sort_order: 0 },
  { id: "f-pilates", name: "Mat Pilates", room: LV, sort_order: 1 },
  { id: "f-flow", name: "Yoga Flow", room: GP, sort_order: 2 },
];
// Weekly max lives on the roster only (the form no longer asks for a number).
const INSTRUCTORS = [
  { id: "p-ana", name: "Ana Prado", status: "active", weekly_max: 2 },
  { id: "p-bea", name: "Bea Lumen", status: "active", weekly_max: 1 },
  { id: "p-cora", name: "Cora Vidal", status: "active", weekly_max: 1 },
  { id: "p-dina", name: "Dina Faro", status: "active", weekly_max: 1 },
  { id: "p-eva", name: "Eva Soto", status: "paused", weekly_max: 2 },
  { id: "p-fia", name: "Fia Ramos", status: "active", weekly_max: 3 },
  { id: "p-gil", name: "Gil Torres", status: "active", weekly_max: null },
];
const LINKS = [
  ["p-ana", "f-sculpt"], ["p-ana", "f-flow"],
  ["p-bea", "f-sculpt"],
  ["p-cora", "f-flow"],
  ["p-dina", "f-pilates"], ["p-dina", "f-sculpt"],
  ["p-eva", "f-flow"],
  ["p-fia", "f-sculpt"], ["p-fia", "f-flow"],
  ["p-gil", "f-flow"],
].map(([instructor_id, format_id]) => ({ instructor_id, format_id }));
const roster = buildRoster({ formats: FORMATS, instructors: INSTRUCTORS, links: LINKS });
const ROSTER = roster;

function slot(id, day, time, room, type, instructor = null, extra = {}) {
  return { id, plan_id: "plan-1", day_of_week: day, start_time: time, duration_minutes: 60, room, class_type: type, instructor, active: true, carried_instructor: null, ...extra };
}
const SLOTS = [
  slot("s1", 1, "06:00", LV, "Yoga Sculpt"),                    // open, two people rank it 1st
  slot("s3", 1, "06:30", GP, "Yoga Flow"),                      // open, overlaps s1 (other room)
  slot("s2", 1, "07:45", GP, "Yoga Flow", "Cora Vidal"),        // Cora holds and asked for it
  slot("s4", 2, "09:00", LV, "Mat Pilates", "Dina Faro"),       // Dina holds; her weekly max is 1
  slot("s5", 2, "09:00", GP, "Yoga Flow"),                      // open; Bea asks but is not checked off
  slot("s6", 3, "18:00", LV, "Yoga Sculpt", "Bea Lumen"),
  slot("s7", 4, "12:00", LV, "Yoga Sculpt"),                    // open, nobody asks
  slot("s8", 6, "08:00", GP, "Yoga Flow", "Gil Torres"),        // held by someone who did not answer
  slot("s9", 0, "10:00", LV, "Yoga Sculpt"),                    // open, an unlinked person asks first
  slot("s10", 5, "17:00", GP, "Yoga Flow", null, { active: false }),
];

function req(id, name, email, wanted, instructor_id = null, at = "2026-12-01T10:00:00Z") {
  return { id, form_id: "form-1", instructor_id, name, email, wanted_per_week: wanted, notes: null, created_at: at, updated_at: at };
}
const REQUESTS = [
  req("r-ana", "Ana Prado", "ana@example.com", 2, "p-ana"),
  req("r-fia", "fia  ramos", "fia@example.com", 3, null),          // links by name
  req("r-cora", "Cora Vidal", "cora@example.com", 1, "p-cora"),
  req("r-dina", "Dina Faro", "dina@example.com", 3, "p-dina"),      // an older answer said 3; roster max 1 is what counts
  req("r-hal", "Hal Inventado", "hal@example.com", 2, null),        // no roster match
  req("r-bea", "Bea Lumen", "bea@example.com", 1, "p-bea"),
  req("r-eva", "Eva Soto", "eva@example.com", 2, "p-eva"),          // paused
];
function picks(request_id, ...slots) {
  return slots.map(([slot_id, rank]) => ({ request_id, slot_id, rank }));
}
const PICKS = [
  ...picks("r-ana", ["s1", 1], ["s3", 2], ["s5", 3], ["s9", 4], ["s7", 5]),   // more than her 2, s1 and s3 overlap
  ...picks("r-fia", ["s1", 1], ["s9", 2], ["s5", 3], ["s8", 5]),              // same 1st choice as Ana; gap at 4
  ...picks("r-cora", ["s2", 1], ["s3", 2]),
  ...picks("r-dina", ["s4", 1], ["s1", 2], ["s6", 3]),
  ...picks("r-hal", ["s9", 1]),
  ...picks("r-bea", ["s5", 1]),
  ...picks("r-eva", ["s8", 1]),
];
const index = buildRequestIndex({ requests: REQUESTS, picks: PICKS, roster });

function shuffled(list, seed) {
  const out = [...list];
  let x = seed;
  for (let i = out.length - 1; i > 0; i -= 1) {
    x = (x * 1103515245 + 12345) % 2147483648;
    const j = x % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Applies a draft to the slots and checks every hard rule. */
function checkHardRules(draft, slots, idx, roster = ROSTER) {
  const after = slots.map((s) => {
    const a = draft.assignments.find((x) => x.slot_id === s.id);
    return a ? { ...s, instructor: a.instructor } : s;
  });
  for (const a of draft.assignments) {
    const s = slots.find((x) => x.id === a.slot_id);
    ok(s && s.active !== false, `${a.slot_id} is an active plan slot`);
    ok(a.instructor && a.instructor.trim(), `${draft.id} never empties ${a.slot_id}`);
    eq(splitInstructors(a.instructor).length, 1, `${draft.id}: one instructor on ${a.slot_id}`);
    const person = roster.instructorByName.get(nameKey(a.instructor));
    ok(person, `${a.instructor} is on the roster`);
    eq(person.status, "active", `${a.instructor} is active`);
    const format = roster.formatByName.get(nameKey(s.class_type));
    ok(person.formatIds.has(format.id), `${a.instructor} is checked off for ${s.class_type}`);
    const answer = idx.byPerson.get(nameKey(a.instructor));
    ok(answer && answer.picks.some((p) => p.slot_id === s.id), `${a.instructor} asked for ${s.id}`);
    const theirs = after.filter((x) => x.active !== false && splitInstructors(x.instructor).map(nameKey).includes(nameKey(a.instructor)));
    const cap = weeklyCap(answer.request, person);
    ok(theirs.length <= cap, `${draft.id}: ${a.instructor} holds ${theirs.length}, cap ${cap}`);
    for (const o of theirs) {
      if (o.id === s.id || o.day_of_week !== s.day_of_week) continue;
      const m = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
      const clash = m(o.start_time) < m(s.start_time) + 60 && m(s.start_time) < m(o.start_time) + 60;
      ok(!clash, `${draft.id}: ${a.instructor} has overlapping ${o.id} and ${s.id}`);
    }
  }
  return after;
}

/* ------------------------------------------------------------------ *
 * small helpers
 * ------------------------------------------------------------------ */

describe("ordinal and rankBonus", () => {
  it("ordinals read naturally", () => {
    deepEq([1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 101].map(ordinal), ["1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "22nd", "23rd", "101st"]);
  });
  it("rankBonus follows the table", () => {
    deepEq([1, 2, 3, 4, 5, 6, 9, 100].map(rankBonus), [40, 30, 22, 16, 12, 8, 8, 8]);
    deepEq([0, -1, null, "x"].map(rankBonus), [0, 0, 0, 0]);
  });
  it("weeklyCap is the roster weekly_max only; a stored wanted_per_week is ignored", () => {
    eq(weeklyCap({ wanted_per_week: 3 }, { weekly_max: 1 }), 1);
    eq(weeklyCap({ wanted_per_week: 2 }, { weekly_max: null }), Infinity);
    eq(weeklyCap({ wanted_per_week: 1 }, { weekly_max: 4 }), 4);
    eq(weeklyCap({ wanted_per_week: null }, null), Infinity);
    eq(weeklyCap(null, { weekly_max: 0 }), Infinity, "0 is not a max");
  });
});

/* ------------------------------------------------------------------ *
 * index
 * ------------------------------------------------------------------ */

describe("buildRequestIndex", () => {
  it("links by id, else by roster name; the rest are unlinked", () => {
    eq(index.byId.get("r-fia").person.id, "p-fia", "fia  ramos matches Fia Ramos");
    eq(index.byId.get("r-fia").name, "Fia Ramos", "shows the roster name");
    deepEq(index.unlinked.map((a) => a.name), ["Hal Inventado"]);
    eq(index.byPerson.get("hal inventado").person, null);
  });
  it("bySlot lists askers best rank first, then name", () => {
    deepEq(index.bySlot.get("s1").map((a) => [a.answer.name, a.rank]), [["Ana Prado", 1], ["Fia Ramos", 1], ["Dina Faro", 2]]);
    deepEq(index.bySlot.get("s9").map((a) => [a.answer.name, a.rank]), [["Hal Inventado", 1], ["Fia Ramos", 2], ["Ana Prado", 4]]);
    ok(!index.bySlot.has("s7") || index.bySlot.get("s7").length === 1);
  });
  it("picks are ordered by rank and keep gaps; duplicate slot picks keep the best rank", () => {
    deepEq(index.byId.get("r-fia").picks.map((p) => p.rank), [1, 2, 3, 5]);
    const idx = buildRequestIndex({ requests: [req("r1", "Ana Prado", "a@example.com", 1, "p-ana")], picks: [{ request_id: "r1", slot_id: "s1", rank: 3 }, { request_id: "r1", slot_id: "s1", rank: 1 }], roster });
    deepEq(idx.byId.get("r1").picks, [{ slot_id: "s1", rank: 1 }]);
  });
  it("two answers for one person: the newer one wins in byPerson and bySlot", () => {
    const idx = buildRequestIndex({
      requests: [req("old", "Ana Prado", "ana.old@example.com", 1, "p-ana", "2026-12-01T09:00:00Z"), req("new", "ana prado", "ana@example.com", 2, null, "2026-12-02T09:00:00Z")],
      picks: [...picks("old", ["s1", 1]), ...picks("new", ["s9", 1])],
      roster,
    });
    eq(idx.byPerson.get("ana prado").request.id, "new");
    ok(!idx.bySlot.has("s1"), "the older answer's picks are not counted");
    eq(idx.answers.length, 2, "both still listed");
  });
  it("empty input is fine", () => {
    const idx = buildRequestIndex({});
    eq(idx.answers.length, 0);
    eq(idx.bySlot.size, 0);
  });
});

/* ------------------------------------------------------------------ *
 * recommendations
 * ------------------------------------------------------------------ */

describe("recommendWithRequests", () => {
  const r = recommendWithRequests({ slot: SLOTS[0], planSlots: SLOTS, roster, index });
  const find = (name) => [...r.recommended, ...r.busy, ...r.others].find((x) => x.instructor.name === name);
  it("asked: +50 plus the rank bonus, with the choice as the first reason", () => {
    const ana = find("Ana Prado");
    eq(ana.askedRank, 1);
    eq(ana.reasons[0], "Asked for this, 1st choice");
    const dina = find("Dina Faro");
    eq(dina.reasons[0], "Asked for this, 2nd choice");
  });
  it("scores move by exactly the documented amounts", () => {
    const plain = recommendWithRequests({ slot: SLOTS[0], planSlots: SLOTS, roster, index: buildRequestIndex({}) });
    const base = (name) => [...plain.recommended, ...plain.busy, ...plain.others].find((x) => x.instructor.name === name).score;
    eq(find("Ana Prado").score, base("Ana Prado") + 90);
    eq(find("Bea Lumen").score, base("Bea Lumen") - 15, "answered, did not ask: -15, nothing for an asked-for number");
    eq(find("Gil Torres").score, base("Gil Torres"), "has not answered: no change");
    ok(find("Gil Torres").reasons.includes("Has not answered the form"));
    ok(find("Bea Lumen").reasons.includes("Did not ask for this slot"));
    const s6 = recommendWithRequests({ slot: SLOTS[5], planSlots: SLOTS, roster, index });
    const s6plain = recommendWithRequests({ slot: SLOTS[5], planSlots: SLOTS, roster, index: buildRequestIndex({}) });
    const fia = (g) => [...g.recommended, ...g.busy, ...g.others].find((x) => x.instructor.name === "Fia Ramos");
    eq(fia(s6).score, fia(s6plain).score - 15, "answered, did not ask, room to spare: -15 only");
  });
  it("no reason or score ever comes from an asked-for number", () => {
    const rr = recommendWithRequests({ slot: SLOTS[4], planSlots: SLOTS, roster, index });
    const cora = [...rr.recommended, ...rr.busy, ...rr.others].find((x) => x.instructor.name === "Cora Vidal");
    ok(!cora.reasons.some((x) => /asked for$|they asked for|wants? /i.test(x)), cora.reasons.join(" | "));
    ok(!("wanted" in cora), "no wanted field");
    const plain = recommendWithRequests({ slot: SLOTS[4], planSlots: SLOTS, roster, index: buildRequestIndex({}) });
    const base = [...plain.recommended, ...plain.busy, ...plain.others].find((x) => x.instructor.name === "Cora Vidal").score;
    eq(cora.score, base - 15);
  });
  it("teachesNow counts the classes they held when the plan was carried over", () => {
    const carried = SLOTS.map((s) => ({ ...s, carried_instructor: s.instructor }));
    const moved = carried.map((s) => (s.id === "s2" ? { ...s, instructor: null } : s));
    const rr = recommendWithRequests({ slot: moved[0], planSlots: moved, roster, index });
    const cora = [...rr.recommended, ...rr.busy, ...rr.others].find((x) => x.instructor.name === "Cora Vidal");
    deepEq([cora.load, cora.teachesNow], [0, 1], "assigned now 0, taught 1 when carried over");
    eq(find("Ana Prado").teachesNow, 0);
  });
  it("asked lists every asker, eligible without a clash first, then rank; unlinked ones are flagged", () => {
    const s9 = recommendWithRequests({ slot: SLOTS[8], planSlots: SLOTS, roster, index });
    deepEq(s9.asked.map((a) => [a.name, a.rank, a.eligible]), [["Fia Ramos", 2, true], ["Ana Prado", 4, true], ["Hal Inventado", 1, false]]);
    deepEq(s9.unlinked.map((a) => a.name), ["Hal Inventado"]);
    const s5 = recommendWithRequests({ slot: SLOTS[4], planSlots: SLOTS, roster, index });
    const bea = s5.asked.find((a) => a.name === "Bea Lumen");
    eq(bea.eligible, false, "not checked off for Yoga Flow");
  });
  it("a clash shows on the asker", () => {
    const planned = SLOTS.map((s) => (s.id === "s1" ? { ...s, instructor: "Ana Prado" } : s));
    const s3 = recommendWithRequests({ slot: planned[1], planSlots: planned, roster, index });
    const ana = s3.asked.find((a) => a.name === "Ana Prado");
    eq(ana.clash.id, "s1");
    ok(s3.busy.some((x) => x.instructor.name === "Ana Prado"));
  });
  it("no slot or roster gives empty groups", () => {
    deepEq(recommendWithRequests({}), { recommended: [], busy: [], others: [], asked: [], unlinked: [] });
  });
});

/* ------------------------------------------------------------------ *
 * drop states
 * ------------------------------------------------------------------ */

describe("dropStates", () => {
  const planned = SLOTS.map((s) => (s.id === "s1" ? { ...s, instructor: "Ana Prado" } : s));
  const states = dropStates({ person: roster.instructorByName.get("ana prado"), planSlots: planned, roster, index });
  it("a class with its format to decide is not an unknown format", () => {
    const u = { id: "u1", room: LV, day_of_week: 5, start_time: "21:00", duration_minutes: 60, class_type: FORMAT_TO_DECIDE, instructor: null, active: true };
    const st = dropStates({ person: roster.instructorByName.get("bea lumen"), planSlots: [...planned, u], roster, index }).get("u1");
    eq(st.state, "fine");
    ok(!/formats list|checked off/.test(st.reason), st.reason);
  });
  it("covers every active slot only", () => {
    eq(states.size, 9);
    ok(!states.has("s10"));
  });
  it("theirs, clash, unchecked, top, asked, fine", () => {
    eq(states.get("s1").state, "theirs");
    eq(states.get("s1").rank, 1);
    eq(states.get("s3").state, "clash");
    eq(states.get("s3").reason, "Teaching Yoga Sculpt in La Villita at 6:00 AM");
    eq(states.get("s3").rank, 2, "rank kept on a clash");
    eq(states.get("s4").state, "unchecked");
    eq(states.get("s4").reason, "Not checked off for Mat Pilates");
    eq(states.get("s5").state, "top");
    eq(states.get("s5").reason, "Asked for this, 3rd choice");
    eq(states.get("s9").state, "asked");
    eq(states.get("s6").state, "fine");
    eq(states.get("s6").reason, "Did not ask for this slot");
  });
  it("someone who has not answered reads fine with that reason", () => {
    const gil = dropStates({ person: roster.instructorByName.get("gil torres"), planSlots: SLOTS, roster, index });
    eq(gil.get("s5").state, "fine");
    eq(gil.get("s5").reason, "Has not answered the form");
    eq(gil.get("s8").state, "theirs");
    eq(gil.get("s1").state, "unchecked");
  });
  it("no person gives an empty map", () => {
    eq(dropStates({ planSlots: SLOTS, roster, index }).size, 0);
  });
});

/* ------------------------------------------------------------------ *
 * People rail
 * ------------------------------------------------------------------ */

describe("peopleBoard", () => {
  const board = peopleBoard({ planSlots: SLOTS, roster, index });
  it("one entry per answer, sorted nothing, some, done, then by name", () => {
    deepEq(board.people.map((p) => [p.name, p.status]), [
      ["Ana Prado", "nothing"],
      ["Eva Soto", "nothing"],
      ["Fia Ramos", "nothing"],
      ["Hal Inventado", "nothing"],
      ["Bea Lumen", "done"],
      ["Cora Vidal", "done"],
      ["Dina Faro", "done"],
    ]);
  });
  it("cap (roster weekly max), assigned, teachesNow and linked; no wanted", () => {
    const dina = board.people.find((p) => p.name === "Dina Faro");
    deepEq([dina.cap, dina.assigned, dina.teachesNow, dina.linked], [1, 1, 0, true]);
    ok(!("wanted" in dina));
    const carried = peopleBoard({ planSlots: SLOTS.map((s) => ({ ...s, carried_instructor: s.instructor })), roster, index });
    const d2 = carried.people.find((p) => p.name === "Dina Faro");
    deepEq([d2.teachesNow, d2.picksTaughtNow], [1, 1]);
    const fia = carried.people.find((p) => p.name === "Fia Ramos");
    deepEq([fia.cap, fia.assigned, fia.teachesNow, fia.picksTaughtNow], [3, 0, 0, 0]);
    const hal = board.people.find((p) => p.name === "Hal Inventado");
    deepEq([hal.linked, hal.person], [false, null]);
  });
  it("picks in order with label and theirs / open / taken by whom", () => {
    const fia = board.people.find((p) => p.name === "Fia Ramos");
    deepEq(fia.picks.map((p) => [p.slot_id, p.rank, p.state, p.by]), [["s1", 1, "open", null], ["s9", 2, "open", null], ["s5", 3, "open", null], ["s8", 5, "taken", "Gil Torres"]]);
    eq(fia.picks[0].label, "Mon 6:00 AM · La Villita");
    const cora = board.people.find((p) => p.name === "Cora Vidal");
    eq(cora.picks[0].state, "theirs");
  });
  it("some: holds a class but fewer than the cap", () => {
    const planned = SLOTS.map((s) => (s.id === "s1" ? { ...s, instructor: "Ana Prado" } : s));
    const b = peopleBoard({ planSlots: planned, roster, index });
    eq(b.people.find((p) => p.name === "Ana Prado").status, "some");
    eq(b.people[0].name, "Eva Soto");
  });
  it("notAnswered: active roster people with no answer", () => {
    deepEq(board.notAnswered.map((p) => p.name), ["Gil Torres"]);
  });
  it("picks for slots no longer on the plan are left out", () => {
    const b = peopleBoard({ planSlots: SLOTS.filter((s) => s.id !== "s1"), roster, index });
    deepEq(b.people.find((p) => p.name === "Ana Prado").picks.map((p) => p.slot_id), ["s3", "s5", "s9", "s7"]);
  });
});

/* ------------------------------------------------------------------ *
 * draft options
 * ------------------------------------------------------------------ */

describe("rooms a person may teach in", () => {
  // Bea and Dina are La Villita only, Cora and Gil Gage Park only, Ana and
  // Fia both. Hal is not on the roster.
  const wrongRoom = slot("w1", 4, "18:00", LV, "Yoga Flow");
  const undecided = slot("u2", 5, "21:00", GP, FORMAT_TO_DECIDE);
  const planned = [...SLOTS, wrongRoom, undecided];
  const st = (name, id) => dropStates({ person: roster.instructorByName.get(nameKey(name)) || { name }, planSlots: planned, roster, index }).get(id);
  it("dropStates: a format in a room they do not teach in", () => {
    deepEq({ ...st("Cora Vidal", "w1") }, { state: "unchecked", rank: null, reason: "Not checked off for La Villita" });
    eq(st("Ana Prado", "w1").state, "fine");
  });
  it("dropStates: a class with its format to decide, by room", () => {
    eq(st("Bea Lumen", "u2").reason, "Not checked off for Gage Park");
    eq(st("Bea Lumen", "u2").state, "unchecked");
    eq(st("Gil Torres", "u2").state, "fine");
    eq(st("Hal Inventado", "u2").state, "fine", "not on the roster: nothing on file");
  });
  it("dropStates: format and room both missing say both", () => {
    eq(st("Bea Lumen", "s5").reason, "Not checked off for Yoga Flow or Gage Park");
    eq(st("Bea Lumen", "s5").rank, 1);
  });
  it("dropStates: nothing on file means no room warning", () => {
    const blank = buildRoster({ formats: FORMATS, instructors: [...INSTRUCTORS, { id: "p-ivo", name: "Ivo Nuevo", status: "active" }], links: LINKS });
    const s = dropStates({ person: blank.instructorByName.get("ivo nuevo"), planSlots: planned, roster: blank, index }).get("u2");
    eq(s.state, "fine");
  });
  it("dropDecision cannot check off a format they already have", () => {
    const cora = roster.instructorByName.get("cora vidal");
    const d = dropDecision({ slot: wrongRoom, person: cora, drop: st("Cora Vidal", "w1"), roster });
    eq(d.kind, "unchecked");
    eq(d.canCheckOff, false);
    eq(d.reason, "Not checked off for La Villita");
  });
  it("recommendWithRequests: askers carry the room warning and sort after those who fit", () => {
    const r = recommendWithRequests({ slot: SLOTS.find((x) => x.id === "s5"), planSlots: SLOTS, roster, index });
    const bea = r.asked.find((a) => a.name === "Bea Lumen");
    eq(bea.roomWarning, "Not checked off for Gage Park");
    eq(r.asked[r.asked.length - 1].name, "Bea Lumen");
    eq(r.asked.find((a) => a.name === "Ana Prado").roomWarning, null);
  });
  it("peopleBoard: rooms fact and pick warnings", () => {
    const b = peopleBoard({ planSlots: SLOTS, roster, index });
    const by = (n) => b.people.find((p) => p.name === n);
    eq(by("Bea Lumen").rooms, "La Villita");
    eq(by("Cora Vidal").rooms, "Gage Park");
    eq(by("Ana Prado").rooms, "Both");
    eq(by("Hal Inventado").rooms, null);
    eq(by("Bea Lumen").picks.find((x) => x.slot_id === "s5").roomWarning, "Not checked off for Gage Park");
    eq(by("Cora Vidal").picks.find((x) => x.slot_id === "s2").roomWarning, null);
    eq(by("Hal Inventado").picks[0].roomWarning, null);
  });
});

describe("draftOptions on the messy case", () => {
  const drafts = draftOptions({ planSlots: SLOTS, roster, index });
  const byId = Object.fromEntries(drafts.map((d) => [d.id, d]));
  const map = (d) => Object.fromEntries(d.assignments.map((a) => [a.slot_id, a.instructor]));

  it("three drafts with titles, summaries and every metric", () => {
    deepEq(drafts.map((d) => [d.id, d.title]), [["keep", "Keep current instructors"], ["choices", "Top choices first"], ["spread", "Spread classes evenly"]]);
    for (const d of drafts) {
      deepEq(Object.keys(d.metrics), ["filled", "stillOpen", "firstChoices", "topThree", "peopleWithNothing", "changed", "lostEveryClass"]);
      ok(d.summary && !/\u2014|\u2013/.test(d.summary), "summary without dashes");
      eq(d.metrics.changed, d.assignments.length);
      eq(d.metrics.filled + d.metrics.stillOpen, 9);
    }
  });
  it("every draft keeps every hard rule", () => {
    for (const d of drafts) checkHardRules(d, SLOTS, index);
  });
  it("two people ranking the same slot first: one gets it, the other gets their next choice", () => {
    for (const d of [byId.keep, byId.choices]) {
      const m = map(d);
      eq(m.s1, "Ana Prado", `${d.id}: tie on rank 1 and on score breaks by name`);
      eq(m.s9, "Fia Ramos", `${d.id}: Fia gets her 2nd choice`);
    }
    // spread: Fia has fewer usable picks (s8 is Gil's only class), so she
    // picks first and gets s1; Ana gets her 2nd choice.
    eq(map(byId.spread).s1, "Fia Ramos");
    eq(map(byId.spread).s3, "Ana Prado");
  });
  it("overlapping asks in both rooms: never both", () => {
    for (const d of drafts) ok(!(map(d).s1 === "Ana Prado" && map(d).s3 === "Ana Prado"), `${d.id}: Ana cannot hold s1 and s3`);
  });
  it("never above the roster weekly max: Ana's max is 2, she picked 5", () => {
    for (const d of drafts) {
      const ana = Object.values({ ...Object.fromEntries(SLOTS.map((s) => [s.id, s.instructor])), ...map(d) }).filter((n) => n === "Ana Prado").length;
      ok(ana <= 2, `${d.id}: Ana holds ${ana}`);
    }
    eq(map(byId.keep).s5, "Ana Prado", "her 3rd choice fills her second class");
    ok(!Object.values(map(byId.keep)).includes(undefined));
  });
  it("roster weekly_max is the cap, whatever an older answer asked for: Dina keeps one class", () => {
    for (const d of drafts) ok(!Object.values(map(d)).includes("Dina Faro"), `${d.id}`);
  });
  it("not checked off, paused and unlinked people are never placed", () => {
    for (const d of drafts) {
      const names = Object.values(map(d));
      ok(!names.includes("Bea Lumen"), `${d.id}: Bea is not checked off for Yoga Flow`);
      ok(!names.includes("Eva Soto"), `${d.id}: Eva is paused`);
      ok(!names.includes("Hal Inventado"), `${d.id}: Hal is not on the roster`);
    }
  });
  it("keep moves nobody; no draft takes Gil's only class, even though he did not answer", () => {
    for (const a of byId.keep.assignments) eq(a.from, null, `keep only fills open slots (${a.slot_id})`);
    for (const d of drafts) ok(!d.assignments.some((a) => a.slot_id === "s8"), `${d.id} leaves s8 with Gil`);
  });
  it("a slot nobody asked for stays as it is; nothing is emptied", () => {
    for (const d of drafts) {
      ok(!d.assignments.some((a) => a.slot_id === "s7" && !a.instructor));
      ok(!d.assignments.some((a) => ["s4", "s6"].includes(a.slot_id)), `${d.id} leaves held slots nobody else can take`);
    }
  });
  it("assignments come in week order with from, rank and reason", () => {
    deepEq(byId.keep.assignments, [
      { slot_id: "s1", instructor: "Ana Prado", from: null, rank: 1, reason: "Asked for this, 1st choice" },
      { slot_id: "s5", instructor: "Ana Prado", from: null, rank: 3, reason: "Asked for this, 3rd choice" },
      { slot_id: "s9", instructor: "Fia Ramos", from: null, rank: 2, reason: "Asked for this, 2nd choice" },
    ]);
  });
  it("metrics for keep", () => {
    deepEq(byId.keep.metrics, { filled: 7, stillOpen: 2, firstChoices: 3, topThree: 5, peopleWithNothing: 2, changed: 3, lostEveryClass: 0 });
  });
  it("no draft leaves a current teacher with no class", () => {
    for (const d of drafts) eq(d.metrics.lostEveryClass, 0, d.id);
  });
  it("each draft says when to pick it, with no dashes", () => {
    for (const d of drafts) ok(/^Pick this if /.test(d.pickIf) && !/\u2014|\u2013/.test(d.pickIf), `${d.id}: ${d.pickIf}`);
    ok(/nobody who teaches now loses their last class/.test(byId.choices.summary), byId.choices.summary);
  });
  it("identical across repeated runs and shuffled input order", () => {
    const first = JSON.stringify(drafts);
    for (let i = 0; i < 5; i += 1) eq(JSON.stringify(draftOptions({ planSlots: SLOTS, roster, index })), first, `run ${i}`);
    for (const seed of [7, 99, 2027]) {
      const idx = buildRequestIndex({ requests: shuffled(REQUESTS, seed), picks: shuffled(PICKS, seed + 1), roster });
      eq(JSON.stringify(draftOptions({ planSlots: shuffled(SLOTS, seed + 2), roster, index: idx })), first, `seed ${seed}`);
    }
  });
});

describe("draftOptions: spread versus choices", () => {
  const slots = [slot("a", 1, "09:00", GP, "Yoga Flow"), slot("b", 3, "09:00", GP, "Yoga Flow")];
  const idx = buildRequestIndex({
    requests: [req("r-ana", "Ana Prado", "ana@example.com", 2, "p-ana"), req("r-fia", "Fia Ramos", "fia@example.com", 2, "p-fia")],
    picks: [...picks("r-ana", ["a", 1], ["b", 2]), ...picks("r-fia", ["a", 2], ["b", 3])],
    roster,
  });
  const [, choices, spread] = draftOptions({ planSlots: slots, roster, index: idx });
  it("choices gives Ana both of her top picks", () => {
    deepEq(choices.assignments.map((a) => [a.slot_id, a.instructor]), [["a", "Ana Prado"], ["b", "Ana Prado"]]);
    eq(choices.metrics.peopleWithNothing, 1);
  });
  it("spread gives the second class to the person with none", () => {
    deepEq(spread.assignments.map((a) => [a.slot_id, a.instructor]), [["a", "Ana Prado"], ["b", "Fia Ramos"]]);
    eq(spread.metrics.peopleWithNothing, 0);
    checkHardRules(spread, slots, idx);
  });
});

describe("draftOptions: stress fixes", () => {
  it("a shared class is never cut down to the one co-teacher who asked for it", () => {
    const slots = [slot("c", 1, "09:00", GP, "Yoga Flow", "Cora Vidal, Gil Torres"), slot("d", 2, "09:00", GP, "Yoga Flow")];
    const roomy = buildRoster({ formats: FORMATS, instructors: INSTRUCTORS.map((p) => (p.id === "p-cora" ? { ...p, weekly_max: 3 } : p)), links: LINKS });
    const idx = buildRequestIndex({ requests: [req("r-cora", "Cora Vidal", "cora@example.com", 3, "p-cora")], picks: picks("r-cora", ["c", 1], ["d", 2]), roster: roomy });
    for (const d of draftOptions({ planSlots: slots, roster: roomy, index: idx })) {
      ok(!d.assignments.some((a) => a.slot_id === "c"), `${d.id} keeps both names on c`);
      eq(d.assignments.find((a) => a.slot_id === "d")?.instructor, "Cora Vidal", `${d.id} fills d`);
    }
  });
  it("choices fills an open class with someone it just moved off another class", () => {
    // Cora teaches x and y, so x may be taken from her: she keeps y.
    const slots = [
      slot("x", 1, "09:00", GP, "Yoga Flow", "Cora Vidal"),
      slot("o", 2, "09:00", GP, "Yoga Flow"),
      slot("m", 3, "09:00", LV, "Mat Pilates", "Dina Faro"),
      slot("y", 4, "09:00", GP, "Yoga Flow", "Cora Vidal"),
    ];
    // Cora's weekly max is 2 here, so she has room for o once x is taken.
    const roomy = buildRoster({ formats: FORMATS, instructors: INSTRUCTORS.map((p) => (p.id === "p-cora" ? { ...p, weekly_max: 2 } : p)), links: LINKS });
    const idx = buildRequestIndex({
      requests: [req("r-cora", "Cora Vidal", "cora@example.com", 2, "p-cora"), req("r-ana", "Ana Prado", "ana@example.com", 1, "p-ana")],
      picks: [...picks("r-cora", ["o", 1]), ...picks("r-ana", ["m", 1], ["x", 2])],
      roster: roomy,
    });
    const [, choices] = draftOptions({ planSlots: slots, roster: roomy, index: idx });
    deepEq(choices.assignments.map((a) => [a.slot_id, a.instructor, a.from]), [["x", "Ana Prado", "Cora Vidal"], ["o", "Cora Vidal", null]]);
    eq(choices.metrics.stillOpen, 0);
    checkHardRules(choices, slots, idx, roomy);
  });
  it("identical drafts say so through sameAs and the summary", () => {
    const slots = [slot("o", 2, "09:00", GP, "Yoga Flow")];
    const idx = buildRequestIndex({ requests: [req("r-cora", "Cora Vidal", "cora@example.com", 1, "p-cora")], picks: picks("r-cora", ["o", 1]), roster });
    const [keep, choices, spread] = draftOptions({ planSlots: slots, roster, index: idx });
    deepEq([keep.sameAs, choices.sameAs, spread.sameAs], [null, "keep", "keep"]);
    ok(/same as Keep current instructors\.$/.test(spread.summary), spread.summary);
    ok(!/\u2014|\u2013/.test(spread.summary));
    const [k2, c2, s2] = draftOptions({ planSlots: SLOTS, roster, index });
    deepEq([k2.sameAs, c2.sameAs, s2.sameAs], [null, "keep", null], "the messy case: choices cannot take Gil's only class, so it matches keep");
    ok(/same as Keep current instructors\.$/.test(c2.summary), c2.summary);
  });
  it("choices never takes the only class of a teacher, answered or not, alone or shared", () => {
    const slots = [
      slot("a", 1, "09:00", GP, "Yoga Flow", "Gil Torres"),
      slot("b", 2, "09:00", GP, "Yoga Flow", "Cora Vidal, Gil Torres"),
      slot("c", 3, "09:00", GP, "Yoga Flow", "Cora Vidal"),
    ];
    const idx = buildRequestIndex({
      requests: [req("r-ana", "Ana Prado", "ana@example.com", 3, "p-ana")],
      picks: picks("r-ana", ["a", 1], ["b", 2], ["c", 3]),
      roster,
    });
    const [, choices] = draftOptions({ planSlots: slots, roster, index: idx });
    // Gil teaches a and b, Cora teaches b and c. Taking a leaves Gil with b,
    // so b (shared) cannot be taken after that; c can, because Cora keeps b.
    deepEq(choices.assignments.map((a) => [a.slot_id, a.instructor]), [["a", "Ana Prado"], ["c", "Ana Prado"]]);
    eq(choices.metrics.lostEveryClass, 0);
    checkHardRules(choices, slots, idx);
  });
  it("two answers from one person (two emails, or none) count once in peopleWithNothing", () => {
    const slots = [slot("a", 1, "09:00", GP, "Yoga Flow", "Gil Torres")];
    const idx = buildRequestIndex({
      requests: [req("r-1", "Fia Ramos", "fia@example.com", 1, "p-fia"), req("r-2", "Fia Ramos", "fia.r@example.com", 1, "p-fia", "2026-12-02T10:00:00Z")],
      roster,
    });
    for (const d of draftOptions({ planSlots: slots, roster, index: idx })) eq(d.metrics.peopleWithNothing, 1, d.id);
    const noEmail = buildRequestIndex({
      requests: [req("r-1", "Fia Ramos", null, 1, "p-fia"), req("r-2", "Fia Ramos", null, 1, "p-fia", "2026-12-02T10:00:00Z")],
      roster,
    });
    for (const d of draftOptions({ planSlots: slots, roster, index: noEmail })) eq(d.metrics.peopleWithNothing, 1, d.id);
  });
});

describe("buildRequestIndex: who speaks for a person (stress fix)", () => {
  const people = buildRoster({ formats: FORMATS, instructors: [{ id: "p-ana", name: "Ana Prado", email: "ana@example.com", status: "active" }], links: LINKS });
  const real = req("r-real", "Ana Prado", "ANA@example.com", 2, "p-ana", "2026-12-01T10:00:00Z");
  const later = req("r-later", "Not Ana", "someone@example.com", 5, "p-ana", "2026-12-02T10:00:00Z");
  const named = req("r-named", "ana prado", "ana.other@example.com", 3, "p-ana", "2026-12-03T10:00:00Z");
  it("a later answer that claims the person with another email does not replace the one with their roster email", () => {
    eq(buildRequestIndex({ requests: [real, later], roster: people }).byPerson.get("ana prado").request.id, "r-real");
    eq(buildRequestIndex({ requests: [later, real, named], roster: people }).byPerson.get("ana prado").request.id, "r-real");
  });
  it("without a roster email, the answer with their name beats a later one without it; equal trust keeps the newest", () => {
    const noEmail = buildRoster({ formats: FORMATS, instructors: [{ id: "p-ana", name: "Ana Prado", status: "active" }], links: LINKS });
    eq(buildRequestIndex({ requests: [named, later], roster: noEmail }).byPerson.get("ana prado").request.id, "r-named");
    const again = req("r-again", "Ana Prado", "ana3@example.com", 1, "p-ana", "2026-12-04T10:00:00Z");
    eq(buildRequestIndex({ requests: [named, again], roster: noEmail }).byPerson.get("ana prado").request.id, "r-again");
  });
  it("answers sent without an email (the current form): their name beats another name, equal trust keeps the newest", () => {
    const a = req("r-a", "Ana Prado", null, 2, "p-ana", "2026-12-01T10:00:00Z");
    const b = req("r-b", "Not Ana", null, 4, "p-ana", "2026-12-02T10:00:00Z");
    const c = req("r-c", "ana  prado", null, 1, "p-ana", "2026-12-03T10:00:00Z");
    eq(buildRequestIndex({ requests: [a, b], roster: people }).byPerson.get("ana prado").request.id, "r-a");
    eq(buildRequestIndex({ requests: [b, a, c], roster: people }).byPerson.get("ana prado").request.id, "r-c");
    const idx = buildRequestIndex({ requests: [real, b], roster: people });
    eq(idx.byPerson.get("ana prado").request.id, "r-real", "an older answer with their roster email still wins");
  });
  it("an unlinked answer with no email reads by its typed name", () => {
    const idx = buildRequestIndex({ requests: [req("r-x", "  Zoe   Inventada ", null, 1, null)], roster: people });
    const a = idx.byPerson.get("zoe inventada");
    ok(a && a.person === null && a.name === "Zoe   Inventada".trim(), "unlinked answer keyed by name");
  });
});

describe("draftOptions: empty cases", () => {
  it("a plan with no open slots: keep changes nothing", () => {
    const full = SLOTS.map((s) => (s.instructor ? s : { ...s, instructor: "Gil Torres" }));
    const [keep] = draftOptions({ planSlots: full, roster, index });
    eq(keep.assignments.length, 0);
    eq(keep.metrics.stillOpen, 0);
    ok(/changes nothing/.test(keep.summary));
  });
  it("a form with zero answers: three empty drafts", () => {
    const drafts = draftOptions({ planSlots: SLOTS, roster, index: buildRequestIndex({ roster }) });
    eq(drafts.length, 3);
    for (const d of drafts) {
      eq(d.assignments.length, 0);
      deepEq(d.metrics, { filled: 4, stillOpen: 5, firstChoices: 0, topThree: 0, peopleWithNothing: 0, changed: 0, lostEveryClass: 0 });
    }
  });
  it("no input at all", () => {
    const drafts = draftOptions();
    eq(drafts.length, 3);
    eq(drafts[0].metrics.filled, 0);
  });
});

/* ------------------------------------------------------------------ *
 * share link and message, public form helpers
 * ------------------------------------------------------------------ */

describe("share link and message", () => {
  it("formShareLink", () => {
    eq(formShareLink("2027-01-01", "https://www.example.org/"), "https://www.example.org/scheduleinterest/?m=2027-01");
    eq(formShareLink("2027-01"), "/scheduleinterest/?m=2027-01");
    eq(formShareLink("", "https://x.org"), "https://x.org/scheduleinterest/");
  });
  it("dayAndDate", () => {
    eq(dayAndDate("2026-12-10"), "Thursday, Dec 10");
    eq(dayAndDate("nope"), "");
    eq(dayAndDate("2026-12-10", { today: "2026-12-02" }), "Thursday, Dec 10", "same year: no year");
    eq(dayAndDate("2025-01-01", { today: "2026-12-02" }), "Wednesday, Jan 1, 2025", "another year shows it");
    ok(formShareMessage({ month: "2027-01-01", closesOn: "2027-01-05", link: "x", today: "2026-12-02" }).includes("Tuesday, Jan 5, 2027"));
  });
  it("formShareMessage for a one-month form: no term paragraph, no already-picked line", () => {
    const m = formShareMessage({ month: "2027-01-01", closesOn: "2026-12-10", link: "https://x.org/scheduleinterest/?m=2027-01" });
    eq(m, [
      "January 2027 teaching schedule: the request form is open.",
      "Pick the times you can teach and put them in order, most wanted first.",
      "Please answer by Thursday, Dec 10.",
      "https://x.org/scheduleinterest/?m=2027-01",
    ].join("\n\n"));
    ok(!/already picked|teach now|free class/i.test(m));
    ok(!formShareMessage({ month: "2027-01-01", link: "x" }).includes("answer by"));
    eq(formShareMessage({ month: "2027-01-01", runsThrough: "2027-01-01", link: "x" }), formShareMessage({ month: "2027-01-01", link: "x" }), "end month = plan month is one month");
  });
  it("formShareMessage for a three-month form, word for word", () => {
    const m = formShareMessage({ month: "2027-01-01", runsThrough: "2027-03-01", closesOn: "2026-12-12", link: "<link>", today: "2026-12-07" });
    eq(m, [
      "January to March 2027 teaching schedule: the request form is open.",
      "This schedule runs for three months, so pick times you can commit to through March.",
      "Pick the times you can teach and put them in order, most wanted first.",
      "Please answer by Saturday, Dec 12.",
      "<link>",
    ].join("\n\n"));
    ok(!/\u2014|\u2013/.test(m));
  });
  it("formShareMessage across years", () => {
    const m = formShareMessage({ month: "2026-11-01", runsThrough: "2027-02-15", link: "x" });
    ok(m.startsWith("November 2026 to February 2027 teaching schedule: the request form is open."), m);
    ok(m.includes("This schedule runs for four months, so pick times you can commit to through February."), m);
  });
});

describe("term", () => {
  it("termEnd keeps the end inside the plan month to 11 months after it", () => {
    eq(termEnd("2027-01-01"), "2027-01-01");
    eq(termEnd("2027-01-15", "2027-03-20"), "2027-03-01", "any day in the month");
    eq(termEnd("2027-01-01", "2026-12-01"), "2027-01-01", "before the plan month reads as one month");
    eq(termEnd("2027-01-01", "2027-12-01"), "2027-12-01", "11 months after is the limit");
    eq(termEnd("2027-01-01", "2028-01-01"), "2027-01-01", "past the limit reads as one month");
    eq(termEnd("2027-01-01", "garbage"), "2027-01-01");
    eq(termEnd("nope", "2027-03-01"), "");
  });
  it("termMonths", () => {
    eq(termMonths("2027-01-01", null), 1);
    eq(termMonths("2027-01-01", "2027-03-01"), 3);
    eq(termMonths("2026-11-01", "2027-02-01"), 4);
    eq(termMonths("2027-01-01", "2027-12-01"), MAX_TERM_MONTHS);
    eq(termMonths("", "2027-03-01"), 0);
  });
  it("termLabel: one month, same year, across years, short", () => {
    eq(termLabel("2027-01-01"), "January 2027");
    eq(termLabel("2027-01-01", "2027-03-01"), "January to March 2027");
    eq(termLabel("2026-11-01", "2027-02-01"), "November 2026 to February 2027");
    eq(termLabel("2027-01-01", null, { short: true }), "January");
    eq(termLabel("2027-01-01", "2027-03-01", { short: true }), "January to March");
    eq(termLabel("2026-11-01", "2027-02-01", { short: true }), "November to February");
    eq(termLabel(""), "");
  });
  it("termSentence: the public commitment line, empty for one month", () => {
    eq(termSentence("2027-01-01", "2027-03-01"), "This schedule runs January through March 2027. Pick times you can commit to for all three months.");
    eq(termSentence("2026-11-01", "2027-02-01"), "This schedule runs November 2026 through February 2027. Pick times you can commit to for all four months.");
    eq(termSentence("2027-01-01", null), "");
    eq(termSentence("2027-01-01", "2027-01-01"), "");
  });
  it("termOptions: the plan month only, then through each later month, 12 in all", () => {
    const o = termOptions("2027-01-01");
    eq(o.length, 12);
    deepEq(o[0], { value: "2027-01-01", label: "January only", months: 1 });
    deepEq(o[2], { value: "2027-03-01", label: "Through March 2027", months: 3 });
    deepEq(o[11], { value: "2027-12-01", label: "Through December 2027", months: 12 });
    eq(termOptions("2026-11-01")[3].label, "Through February 2027");
    deepEq(termOptions(""), []);
  });
});

describe("facts for the manager", () => {
  const carried = SLOTS.map((s) => ({ ...s, carried_instructor: s.instructor }));
  it("carriedLoad counts active slots by carried_instructor, shared cells included", () => {
    const load = carriedLoad([...carried, slot("sh", 6, "10:00", GP, "Yoga Flow", null, { carried_instructor: "Cora Vidal, Gil Torres" })]);
    deepEq([load.get("cora vidal"), load.get("gil torres"), load.get("ana prado")], [2, 2, undefined]);
    eq(carriedLoad(SLOTS).size, 0, "nothing carried");
  });
  it("answerFacts: teaches now, picked, weekly max, picks that are times they teach now", () => {
    const picksOn = carried.map((s) => (s.id === "s1" ? { ...s, carried_instructor: "Ana Prado" } : s));
    const idx = buildRequestIndex({ requests: REQUESTS, picks: PICKS, roster });
    const ana = answerFacts({ answer: idx.byId.get("r-ana"), planSlots: picksOn });
    deepEq([ana.teachesNow, ana.picked, ana.weeklyMax, ana.picksTaughtNow], [1, 5, 2, 1]);
    eq(ana.overlapLine, "1 of 5 picks is a time they teach now");
    const cora = answerFacts({ answer: idx.byId.get("r-cora"), planSlots: picksOn });
    eq(cora.overlapLine, "1 of 2 picks is a time they teach now");
    const many = answerFacts({ answer: { key: "ana prado", picks: [{ slot_id: "a", rank: 1 }, { slot_id: "b", rank: 2 }, { slot_id: "c", rank: 3 }] }, planSlots: ["a", "b", "c"].map((id, i) => slot(id, 1, `0${6 + i}:00`, LV, "Yoga Sculpt", null, { carried_instructor: i < 2 ? "Ana Prado" : null })) });
    eq(many.overlapLine, "2 of 3 picks are times they teach now");
    eq(many.weeklyMax, null, "no person, no max");
    const hal = answerFacts({ answer: idx.byId.get("r-hal"), planSlots: picksOn });
    deepEq([hal.teachesNow, hal.picked, hal.picksTaughtNow, hal.overlapLine], [0, 1, 0, ""]);
    deepEq(answerFacts({}), { teachesNow: 0, picked: 0, weeklyMax: null, picksTaughtNow: 0, overlapLine: "" });
  });
  it("answerFacts leaves out picks no longer on the plan", () => {
    const idx = buildRequestIndex({ requests: REQUESTS, picks: PICKS, roster });
    eq(answerFacts({ answer: idx.byId.get("r-ana"), planSlots: carried.filter((s) => s.id !== "s1") }).picked, 4);
  });
});

describe("public form helpers", () => {
  it("groupFormSlots: Monday first, then time, then room; room filter", () => {
    const g = groupFormSlots(SLOTS.filter((s) => s.active));
    deepEq(g.map((x) => x.label), ["Monday", "Tuesday", "Wednesday", "Thursday", "Saturday", "Sunday"]);
    deepEq(g[0].slots.map((s) => s.id), ["s1", "s3", "s2"]);
    deepEq(g[1].slots.map((s) => s.id), ["s4", "s5"], "same time: La Villita before Gage Park");
    const lv = groupFormSlots(SLOTS, { room: LV });
    ok(lv.every((x) => x.slots.every((s) => s.room === LV)));
    deepEq(groupFormSlots([]), []);
  });
  it("slotTimeRange", () => {
    eq(slotTimeRange({ start_time: "06:00", duration_minutes: 60 }), "6:00 to 7:00 AM");
    eq(slotTimeRange({ start_time: "11:30", duration_minutes: 60 }), "11:30 AM to 12:30 PM");
    eq(slotTimeRange({ start_time: "19:00:00", duration_minutes: 75 }), "7:00 to 8:15 PM");
  });
  it("sameTimeListings numbers classes that would read the same, and only those", () => {
    const twins = [slot("b", 1, "06:00", LV, "Mat Pilates"), slot("a", 1, "06:00", LV, "Yoga Sculpt"), slot("c", 1, "06:00", GP, "Yoga Flow"), slot("d", 2, "06:00", LV, "Yoga Sculpt")];
    const m = sameTimeListings(twins);
    deepEq([...m.entries()], [["a", { n: 1, of: 2 }], ["b", { n: 2, of: 2 }]]);
    eq(sameTimeListings(SLOTS).size, 0);
    eq(sameTimeListings(null).size, 0);
  });
  it("slotsTaughtBy finds a name inside shared cells", () => {
    const s = [slot("x", 2, "06:00", LV, "Yoga Sculpt", "Bea Lumen, ana prado"), slot("y", 1, "06:00", LV, "Yoga Sculpt", "Ana Prado"), slot("z", 1, "07:00", LV, "Yoga Sculpt", "Bea Lumen")];
    deepEq(slotsTaughtBy(s, " Ana  Prado"), ["y", "x"]);
    deepEq(slotsTaughtBy(s, ""), []);
  });
});

describe("public form: rooms a person is shown", () => {
  const offered = [
    { id: "a", room: LV, day_of_week: 1, start_time: "06:00" },
    { id: "b", room: GP, day_of_week: 1, start_time: "07:00" },
    { id: "c", room: LV, day_of_week: 2, start_time: "06:00" },
  ];
  const byId = new Map(offered.map((x) => [x.id, x]));
  it("one room on file: only that room, the other is hidden", () => {
    const v = formRoomsFor({ rooms: [GP] }, offered);
    deepEq(v.rooms, [GP]);
    eq(v.limited, true);
    deepEq(v.hidden, [LV]);
    deepEq(v.slots.map((x) => x.id), ["b"]);
    eq(hiddenRoomLine(v), "You are seeing Gage Park times. To teach in La Villita as well, message the chief of staff.");
  });
  it("both rooms, nothing on file, a typed name, no name yet: everything", () => {
    for (const person of [{ rooms: [GP, LV] }, { rooms: [] }, { id: "x" }, null, { rooms: ["Cafe"] }]) {
      const v = formRoomsFor(person, offered);
      eq(v.limited, false);
      eq(v.slots.length, 3);
      deepEq(v.hidden, []);
      eq(hiddenRoomLine(v), "");
    }
  });
  it("one room on file and the form offers nothing in the other: nothing to say", () => {
    const v = formRoomsFor({ rooms: [LV] }, offered.filter((x) => x.room === LV));
    eq(v.limited, true);
    deepEq(v.hidden, []);
    eq(hiddenRoomLine(v), "");
  });
  it("picksInRooms keeps the order and drops the other room", () => {
    const r = picksInRooms(["c", "b", "a", "gone"], byId, [LV]);
    deepEq(r.kept, ["c", "a", "gone"]);
    deepEq(r.dropped.map((x) => x.id), ["b"]);
    deepEq(picksInRooms(["a", "b"], byId, [LV, GP]).dropped, []);
  });
  it("droppedRoomLine says how many and why", () => {
    eq(droppedRoomLine([]), "");
    eq(droppedRoomLine([offered[1]]), "1 time you picked before is in Gage Park, so it came off your list.");
    eq(droppedRoomLine([offered[0], offered[2]]), "2 times you picked before are in La Villita, so they came off your list.");
    eq(droppedRoomLine([offered[0], offered[1]]), "2 times you picked before are in a room this form does not show you, so they came off your list.");
  });
  it("public copy: no em-dashes, no class formats, no names", () => {
    const lines = [hiddenRoomLine(formRoomsFor({ rooms: [LV] }, offered)), droppedRoomLine([offered[1]]), droppedRoomLine([offered[0], offered[2]])];
    for (const l of lines) {
      ok(!/\u2014|\u2013/.test(l), l);
      ok(!/free class|studio manager|Yoga|Sculpt|Flow/i.test(l), l);
    }
  });
});

describe("adding times while the form is live", () => {
  const plan = [
    { id: "x1", room: LV, day_of_week: 1, start_time: "06:00", duration_minutes: 60, class_type: "Yoga Sculpt", instructor: "Ana Prado", active: true },
    { id: "x2", room: GP, day_of_week: 2, start_time: "09:00", duration_minutes: 60, class_type: FORMAT_TO_DECIDE, instructor: null, active: true },
    { id: "x3", room: LV, day_of_week: 4, start_time: "09:00", duration_minutes: 60, class_type: "Mat Pilates", instructor: null, active: false },
  ];
  const row = (extra = {}) => ({ rooms: [LV], days: [2, 4], start: "09:15", minutes: 60, format: "", ...extra });

  it("timeAndStudio: time and studio only", () => {
    eq(timeAndStudio({ day_of_week: 2, start_time: "09:15", duration_minutes: 60, room: LV, class_type: "Yoga Sculpt", instructor: "Ana Prado" }), "Tue 9:15 to 10:15 AM, La Villita");
    eq(timeAndStudio({ day_of_week: 6, start_time: "11:30:00", duration_minutes: 75, room: GP }), "Sat 11:30 AM to 12:45 PM, Gage Park");
    eq(timeAndStudio(null), "");
  });

  it("rows to classes: each room x day, week order, decide later by default", () => {
    const b = buildTimeBatch([row({ rooms: [GP, LV], days: [4, 2] }), row({ rooms: [GP], days: [6], start: "16:00" })], []);
    deepEq(b.ready.map((x) => `${x.day_of_week} ${x.start_time} ${x.room}`), [
      `2 09:15 ${LV}`, `2 09:15 ${GP}`, `4 09:15 ${LV}`, `4 09:15 ${GP}`, `6 16:00 ${GP}`,
    ]);
    ok(b.ready.every((x) => x.class_type === FORMAT_TO_DECIDE && x.duration_minutes === 60));
    eq(b.ready[4].row, 1);
    eq(b.overlapping.length, 0);
    eq(b.duplicates, 0);
    ok(!b.overCap);
  });

  it("a format only with one room", () => {
    eq(buildTimeBatch([row({ format: "Yoga Sculpt" })]).ready[0].class_type, "Yoga Sculpt");
    ok(buildTimeBatch([row({ rooms: [LV, GP], format: "Yoga Sculpt" })]).ready.every((x) => x.class_type === FORMAT_TO_DECIDE));
    eq(buildTimeBatch([row({ format: "  " })]).ready[0].class_type, FORMAT_TO_DECIDE);
  });

  it("row problems make no classes and say what to fix", () => {
    const b = buildTimeBatch([row({ rooms: [] }), row({ days: [] }), row({ start: "" }), row({ minutes: 10 }), row({ minutes: "481" }), row({ minutes: 45.5 }), row({ rooms: ["Cafe"] }), row()]);
    deepEq(b.rowErrors.slice(0, 7), [
      { rooms: "Pick a room." },
      { days: "Pick at least one day." },
      { start: "Pick a start time." },
      { minutes: "Use 15 to 480 minutes." },
      { minutes: "Use 15 to 480 minutes." },
      { minutes: "Use 15 to 480 minutes." },
      { rooms: "Pick a room." },
    ]);
    deepEq(b.rowErrors[7], {});
    eq(b.ready.length, 2);
    ok(b.ready.every((x) => x.row === 7));
  });

  it("exact duplicates collapse to the first", () => {
    const b = buildTimeBatch([row({ format: "Yoga Sculpt" }), row({ days: [2] }), row({ days: [2], minutes: 60, start: "9:15" })]);
    eq(b.ready.length, 2);
    eq(b.duplicates, 2);
    eq(b.ready[0].class_type, "Yoga Sculpt", "first wins");
  });

  it("overlaps with the plan are left out with the reason; switched-off classes do not count", () => {
    const b = buildTimeBatch([row({ rooms: [LV, GP], days: [1, 2, 4], start: "06:30", minutes: 45 }), row({ rooms: [GP], days: [2], start: "09:30" })], plan, { roster });
    deepEq(b.overlapping.map((x) => [x.key, x.overlap.text]), [
      [`1|06:30|45|${LV}`, "Overlaps Yoga Sculpt, Mon 6:00 to 7:00 AM"],
      [`2|09:30|60|${GP}`, "Overlaps a class with its format to decide, Tue 9:00 to 10:00 AM"],
    ]);
    eq(b.overlapping[0].overlap.kind, "plan");
    eq(b.overlapping[0].overlap.slot.id, "x1");
    eq(b.ready.length, 5, "Mon GP, Tue LV, Tue GP 6:30, Thu LV (x3 is off), Thu GP");
    ok(b.ready.some((x) => x.day_of_week === 4 && x.room === LV));
  });

  it("back to back is not an overlap", () => {
    const b = buildTimeBatch([row({ days: [1], start: "07:00" }), row({ days: [1], start: "05:00" })], plan);
    eq(b.ready.length, 2);
    eq(b.overlapping.length, 0);
  });

  it("new times that overlap each other: the later one is left out", () => {
    const b = buildTimeBatch([row({ days: [3], start: "18:00", minutes: 60 }), row({ days: [3], start: "18:30", minutes: 45 })], []);
    eq(b.ready.length, 1);
    eq(b.ready[0].start_time, "18:00");
    eq(b.overlapping[0].overlap.kind, "batch");
    eq(b.overlapping[0].overlap.text, "Overlaps another new time, Wed 6:00 to 7:00 PM");
  });

  it("the cap", () => {
    eq(MAX_BATCH_TIMES, 60);
    const days = [0, 1, 2, 3, 4, 5, 6];
    const rows = [];
    for (let h = 6; h < 11; h += 1) rows.push(row({ rooms: [LV, GP], days, start: `${String(h).padStart(2, "0")}:00` }));
    const b = buildTimeBatch(rows, []);
    eq(b.ready.length, 70);
    ok(b.overCap);
    ok(!buildTimeBatch(rows.slice(0, 4), []).overCap, "56 is fine");
    ok(buildTimeBatch(rows.slice(0, 1), [], { max: 13 }).overCap, "custom max");
  });

  it("the chat message: times and studios only, week order", () => {
    const slots = [
      { day_of_week: 4, start_time: "09:15", duration_minutes: 60, room: LV, class_type: "Yoga Sculpt", instructor: "Ana Prado" },
      { day_of_week: 2, start_time: "09:15", duration_minutes: 60, room: LV, class_type: FORMAT_TO_DECIDE, instructor: null },
    ];
    const m = newTimesMessage({ month: "2027-01-01", runsThrough: "2027-03-01", slots, link: "https://x.test/scheduleinterest/?m=2027-01" });
    eq(m, "New times on the January to March 2027 form:\n\nTue 9:15 to 10:15 AM, La Villita\nThu 9:15 to 10:15 AM, La Villita\n\nIf you already sent your answers, open the link again to add these. Sending again replaces your earlier answers.\n\nhttps://x.test/scheduleinterest/?m=2027-01");
    ok(!/Yoga|Format|Ana/.test(m), "no format, no name");
    ok(!/\u2014|\u2013/.test(m), "no dashes");
    const one = newTimesMessage({ month: "2027-01-01", slots: slots.slice(0, 1), link: "L" });
    ok(one.startsWith("New time on the January 2027 form:\n\nThu 9:15"), one);
    ok(one.includes("open the link again to add it."), one);
    eq(newTimesMessage({ month: "2027-01-01", slots: [], link: "L" }), "");
  });
});

/* ------------------------------------------------------------------ *
 * data calls against a fake client
 * ------------------------------------------------------------------ */

function fakeClient(answers = {}) {
  const calls = [];
  const pick = (key) => {
    const a = answers[key] ?? answers["*"] ?? { data: null, error: null };
    return typeof a === "function" ? a(calls) : a;
  };
  function builder(table) {
    const b = {};
    for (const m of ["select", "eq", "order", "delete", "maybeSingle", "in"]) {
      b[m] = (...args) => { calls.push([m, ...args]); return b; };
    }
    b.then = (resolve, reject) => {
      const a = pick(table);
      if (a === "throw") return Promise.reject(new Error("offline")).then(resolve, reject);
      return Promise.resolve(a).then(resolve, reject);
    };
    return b;
  }
  return {
    calls,
    from(table) { calls.push(["from", table]); return builder(table); },
    rpc(name, args) {
      calls.push(["rpc", name, args]);
      const a = pick(`rpc:${name}`);
      if (a === "throw") return Promise.reject(new Error("offline"));
      if (a === "hang") return new Promise(() => {});
      return Promise.resolve(a);
    },
  };
}
const missing = (code) => ({ data: null, error: { code, message: "missing" } });

describe("data calls: admin", () => {
  it("loadRequestForm returns the form and offered ids, or null when there is none", async () => {
    const c = fakeClient({ class_request_forms: { data: { id: "f1", plan_id: "p" }, error: null }, class_request_form_slots: { data: [{ slot_id: "a" }, { slot_id: "b" }], error: null } });
    const r = await loadRequestForm(c, "p");
    deepEq(r, { data: { form: { id: "f1", plan_id: "p" }, slotIds: ["a", "b"] }, error: null, code: null });
    const none = await loadRequestForm(fakeClient({ class_request_forms: { data: null, error: null } }), "p");
    deepEq(none, { data: null, error: null, code: null });
  });
  it("missing tables and RPCs come back as NOT_SET_UP", async () => {
    for (const code of ["42P01", "PGRST205"]) {
      const r = await loadRequestForm(fakeClient({ class_request_forms: missing(code) }), "p");
      eq(r.code, NOT_SET_UP);
      ok(/not set up on this site yet/.test(r.error) && !/database/i.test(r.error));
    }
    for (const code of ["PGRST202", "42883"]) {
      eq((await saveRequestForm(fakeClient({ "rpc:save_class_request_form": missing(code) }), { planId: "p" })).code, NOT_SET_UP);
    }
    ok(isNotSetUp(NOT_SET_UP) && isNotSetUp("PGRST205") && !isNotSetUp("42501"));
  });
  it("loadRequestForms joins plan months, newest first", async () => {
    const c = fakeClient({
      class_request_forms: { data: [{ id: "f1", plan_id: "p1" }, { id: "f2", plan_id: "p2" }, { id: "f3", plan_id: "gone" }], error: null },
      schedule_plans: { data: [{ id: "p1", month: "2026-12-01", status: "final" }, { id: "p2", month: "2027-01-01", status: "draft" }], error: null },
    });
    const r = await loadRequestForms(c);
    deepEq(r.data.map((f) => [f.id, f.month, f.plan_status]), [["f2", "2027-01-01", "draft"], ["f1", "2026-12-01", "final"]]);
  });
  it("loadRequests reads picks in batches of 100", async () => {
    const reqs = Array.from({ length: 230 }, (_, i) => ({ id: `r${String(i).padStart(3, "0")}` }));
    const c = fakeClient({ class_requests: { data: reqs, error: null }, class_request_picks: { data: [{ request_id: "r001", slot_id: "a", rank: 2 }, { request_id: "r001", slot_id: "b", rank: 1 }], error: null } });
    const r = await loadRequests(c, "f1");
    eq(c.calls.filter((x) => x[0] === "in").length, 3);
    eq(c.calls.filter((x) => x[0] === "in")[2][2].length, 30);
    eq(r.data.requests.length, 230);
    deepEq(r.data.picks.slice(0, 2).map((p) => p.rank), [1, 1], "sorted by request then rank");
  });
  it("saveRequestForm sends every argument; a long note is refused before the call", async () => {
    const c = fakeClient({ "rpc:save_class_request_form": { data: { id: "f1", slot_count: 2 }, error: null } });
    const r = await saveRequestForm(c, { planId: "p", slotIds: ["a", "b"], closesOn: "2026-12-10", message: "  Hi  ", status: "open" });
    eq(r.data.slot_count, 2);
    deepEq(c.calls[0], ["rpc", "save_class_request_form", { p_plan_id: "p", p_slot_ids: ["a", "b"], p_closes_on: "2026-12-10", p_message: "Hi", p_status: "open" }], "no term: p_runs_through left out");
    const long = await saveRequestForm(fakeClient(), { planId: "p", message: "x".repeat(601) });
    ok(/600/.test(long.error));
    const keep = fakeClient({ "rpc:save_class_request_form": { data: {}, error: null } });
    await saveRequestForm(keep, { planId: "p", status: "closed" });
    eq(keep.calls[0][2].p_slot_ids, null, "null keeps the offer");
  });
  it("saveRequestForm sends the term as the first of its month, only when set", async () => {
    const c = fakeClient({ "rpc:save_class_request_form": { data: { id: "f1", runs_through: "2027-03-01" }, error: null } });
    await saveRequestForm(c, { planId: "p", runsThrough: "2027-03-15" });
    eq(c.calls[0][2].p_runs_through, "2027-03-01");
    const none = fakeClient({ "rpc:save_class_request_form": { data: {}, error: null } });
    await saveRequestForm(none, { planId: "p", runsThrough: null });
    ok(!("p_runs_through" in none.calls[0][2]));
    const bad = await saveRequestForm(fakeClient({ "rpc:save_class_request_form": { data: null, error: { code: "22023", message: "Pick an end month from the plan's month to 11 months after it." } } }), { planId: "p", runsThrough: "2029-01-01" });
    eq(bad.error, "Pick an end month from the plan's month to 11 months after it.");
  });
  it("loadRequestForm and loadRequestForms read runs_through, and still work before the term update", async () => {
    let n = 0;
    const old = fakeClient({
      class_request_forms: () => (n++ === 0 ? { data: null, error: { code: "42703", message: "column runs_through does not exist" } } : { data: { id: "f1", plan_id: "p" }, error: null }),
      class_request_form_slots: { data: [], error: null },
    });
    const r = await loadRequestForm(old, "p");
    deepEq(r.data.form, { id: "f1", plan_id: "p" });
    ok(old.calls.some((x) => x[0] === "select" && /runs_through/.test(x[1])), "asks for runs_through first");
    let m = 0;
    const old2 = fakeClient({
      class_request_forms: () => (m++ === 0 ? { data: null, error: { code: "42703", message: "x" } } : { data: [{ id: "f1", plan_id: "p1" }], error: null }),
      schedule_plans: { data: [{ id: "p1", month: "2027-01-01", status: "draft" }], error: null },
    });
    deepEq((await loadRequestForms(old2)).data.map((f) => f.id), ["f1"]);
  });
  it("deleteRequest says so when nothing was removed", async () => {
    eq((await deleteRequest(fakeClient({ class_requests: { data: [{ id: "r" }], error: null } }), "r")).data.id, "r");
    ok(/already be gone/.test((await deleteRequest(fakeClient({ class_requests: { data: [], error: null } }), "r")).error));
  });
  it("linkRequest passes null to clear", async () => {
    const c = fakeClient({ "rpc:link_class_request": { data: { id: "r", instructor_id: null }, error: null } });
    await linkRequest(c, "r", "");
    deepEq(c.calls[0][2], { p_request_id: "r", p_instructor_id: null });
  });
  it("assignSlots trims names, sends nothing for an empty list, passes the final-plan message through", async () => {
    const c = fakeClient({ "rpc:assign_plan_slots": { data: [{ slot_id: "a", instructor: null }], error: null } });
    const r = await assignSlots(c, "p", [{ slot_id: "a", instructor: " Ana Prado " }, { slot_id: "b", instructor: "" }]);
    deepEq(c.calls[0][2].p_assignments, [{ slot_id: "a", instructor: "Ana Prado" }, { slot_id: "b", instructor: null }]);
    deepEq(r.data, [{ slot_id: "a", instructor: null }]);
    const none = fakeClient();
    deepEq(await assignSlots(none, "p", []), { data: [], error: null, code: null });
    eq(none.calls.length, 0);
    const final = await assignSlots(fakeClient({ "rpc:assign_plan_slots": { data: null, error: { code: "55000", message: "This plan is final. Move it back to draft to change who teaches." } } }), "p", [{ slot_id: "a", instructor: "x" }]);
    deepEq([final.code, final.error], ["55000", "This plan is final. Move it back to draft to change who teaches."]);
    const denied = await assignSlots(fakeClient({ "rpc:assign_plan_slots": { data: null, error: { code: "42501", message: "x" } } }), "p", [{ slot_id: "a" }]);
    eq(denied.error, "Your account does not have Studio Spaces access.");
    const offline = await assignSlots(fakeClient({ "rpc:assign_plan_slots": "throw" }), "p", [{ slot_id: "a" }]);
    ok(/Check your connection/.test(offline.error));
  });
});

describe("data calls: adding to the form", () => {
  it("addRequestFormSlots sends the plan and unique ids", async () => {
    const c = fakeClient({ "rpc:add_class_request_form_slots": { data: { ok: true, added: 2, slot_count: 9 }, error: null } });
    const r = await addRequestFormSlots(c, "p", ["a", "b", "a", null]);
    deepEq(r, { data: { ok: true, added: 2, slot_count: 9 }, error: null, code: null });
    deepEq(c.calls[0], ["rpc", "add_class_request_form_slots", { p_plan_id: "p", p_slot_ids: ["a", "b"] }]);
  });
  it("nothing to add sends nothing", async () => {
    const c = fakeClient();
    const r = await addRequestFormSlots(c, "p", []);
    eq(r.error, null);
    eq(r.data.added, 0);
    eq(c.calls.length, 0);
  });
  it("errors read plainly; a database without the update reads as not set up", async () => {
    const none = await addRequestFormSlots(fakeClient({ "rpc:add_class_request_form_slots": { data: null, error: { code: "P0002", message: "This plan has no request form yet. Create the form first." } } }), "p", ["a"]);
    eq(none.error, "This plan has no request form yet. Create the form first.");
    const denied = await addRequestFormSlots(fakeClient({ "rpc:add_class_request_form_slots": { data: null, error: { code: "42501", message: "x" } } }), "p", ["a"]);
    eq(denied.error, "Your account does not have Studio Spaces access.");
    const old = await addRequestFormSlots(fakeClient({ "rpc:add_class_request_form_slots": missing("PGRST202") }), "p", ["a"]);
    ok(isNotSetUp(old.code));
    const off = await addRequestFormSlots(fakeClient({ "rpc:add_class_request_form_slots": "throw" }), "p", ["a"]);
    eq(off.error, "Could not put these classes on the form. Check your connection and try again.");
  });
});

describe("data calls: public", () => {
  it("fetchOpenForm passes the month as YYYY-MM (or null) and returns the answer as is", async () => {
    const c = fakeClient({ "rpc:get_class_request_form": { data: { ok: false, reason: "closed", month: "2027-01-01" }, error: null } });
    const r = await fetchOpenForm(c, "2027-01-15");
    deepEq(c.calls[0][2], { p_month: "2027-01" });
    deepEq(r, { data: { ok: false, reason: "closed", month: "2027-01-01" }, error: null, code: null });
    const c2 = fakeClient({ "rpc:get_class_request_form": { data: { ok: true }, error: null } });
    await fetchOpenForm(c2, "garbage");
    eq(c2.calls[0][2].p_month, null);
  });
  it("timeouts, a missing RPC and no Supabase are each recognizable", async () => {
    eq((await fetchOpenForm(fakeClient({ "rpc:get_class_request_form": "hang" }), null, { timeoutMs: 20 })).code, TIMED_OUT);
    eq((await fetchOpenForm(fakeClient({ "rpc:get_class_request_form": missing("PGRST202") }), null)).code, NOT_SET_UP);
    eq((await fetchOpenForm(null)).code, NOT_CONFIGURED);
    eq((await submitRequest(null, {})).code, NOT_CONFIGURED);
    eq((await submitRequest(fakeClient({ "rpc:submit_class_request": "hang" }), { formId: "f" }, { timeoutMs: 20 })).code, TIMED_OUT);
    ok(/Check your connection/.test((await fetchOpenForm(fakeClient({ "rpc:get_class_request_form": "throw" }))).error));
  });
  it("submitRequest sends a clean payload with no email", async () => {
    const c = fakeClient({ "rpc:submit_class_request": { data: { ok: true, id: "r", result: "inserted", accepted: 2, dropped: 0 }, error: null } });
    const r = await submitRequest(c, { formId: "f", name: " Ana Prado ", slotIds: ["a", "b"], wantedPerWeek: 2, notes: "  ", instructorId: "p-ana" });
    deepEq(c.calls[0][2], { p_form_id: "f", p_name: "Ana Prado", p_email: null, p_slot_ids: ["a", "b"], p_wanted_per_week: null, p_notes: null, p_instructor_id: "p-ana" }, "no wanted number, even if a caller passes one");
    deepEq([r.error, r.code, r.data.result], [null, null, "inserted"]);
  });
  it("submitRequest never sends an email, even when a caller passes one", async () => {
    const c = fakeClient({ "rpc:submit_class_request": { data: { ok: true, id: "r", result: "updated", accepted: 1, dropped: 0 }, error: null } });
    await submitRequest(c, { formId: "f", name: "Zoe Inventada", email: "zoe@example.com", slotIds: ["a"] });
    deepEq(c.calls[0][2], { p_form_id: "f", p_name: "Zoe Inventada", p_email: null, p_slot_ids: ["a"], p_wanted_per_week: null, p_notes: null, p_instructor_id: null });
  });
  it("submitRequest sends at most 100 distinct picks in order, so a long list is not refused outright", async () => {
    const c = fakeClient({ "rpc:submit_class_request": { data: { ok: true, id: "r", result: "inserted", accepted: 100, dropped: 0 }, error: null } });
    const ids = Array.from({ length: 130 }, (_, i) => `s${i}`);
    await submitRequest(c, { formId: "f", name: "Ana Prado", slotIds: ["s5", "s5", null, ...ids] });
    const sent = c.calls[0][2].p_slot_ids;
    eq(sent.length, 100);
    deepEq(sent.slice(0, 3), ["s5", "s0", "s1"]);
  });
  it("ok:false answers carry a sentence and the reason as code", async () => {
    for (const reason of ["closed", "slots_unavailable", "invalid_input", "form_full", "none_open"]) {
      const r = await submitRequest(fakeClient({ "rpc:submit_class_request": { data: { ok: false, reason }, error: null } }), { formId: "f" });
      eq(r.code, reason);
      ok(r.error && !/\u2014/.test(r.error), reason);
    }
  });
  it("invalid_input no longer mentions an email", async () => {
    const r = await submitRequest(fakeClient({ "rpc:submit_class_request": { data: { ok: false, reason: "invalid_input" }, error: null } }), { formId: "f" });
    eq(r.error, "Something in the form looks off. Check your name and picks, then try again.");
    ok(!/email/i.test(r.error));
  });
});

/* ------------------------------------------------------------------ *
 * summary
 * ------------------------------------------------------------------ */

await Promise.all(pending);
const total = passed + failures.length;
if (failures.length) {
  console.log(`\nFAIL  ${failures.length} of ${total} checks failed\n`);
  for (const f of failures) console.log(`  x ${f}\n`);
  process.exit(1);
} else {
  console.log(`\nPASS  ${passed} of ${total} checks passed\n`);
}
