// Assign from requests · view helper tests.  node src/lib/dashboard/test/assignUi.test.mjs
//
// Covers the form state and status line, the drop decision, edge scrolling
// while dragging, draft previews and comparison, the undo stack, applying
// assignments locally, and the offer helpers of the request form drawer.
//
// PRIVACY: every name below is invented for this file.

import {
  applyAssignments,
  askCounts,
  bestDrafts,
  dropDecision,
  edgeScrollStep,
  firstName,
  formState,
  formStatusLine,
  groupForOffer,
  offerChoiceFor,
  offerIds,
  picksLost,
  previewMap,
  pushUndo,
  teaches,
  termHint,
  addedSinceForm,
  formCoverage,
  removeAddedMessage,
} from "../../../components/admin/spaces/assignUi.js";
import { UNDECIDED_TINT, formatKey } from "../../../components/admin/spaces/scheduleUi.js";
import { FORMAT_TO_DECIDE, buildRoster } from "../scheduleBuilder.js";
import { buildRequestIndex } from "../classRequests.js";

/* tiny test harness (same shape as scheduleBuilder.test.mjs) */

let passed = 0;
const failures = [];
let group = "";
function describe(name, fn) { group = name; fn(); }
function it(name, fn) {
  const label = `${group} > ${name}`;
  try { fn(); passed++; } catch (err) { failures.push(`${label}\n    ${err && err.message ? err.message : err}`); }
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

/* invented roster and plan */

const LV = "La Villita Room";
const GP = "Gage Park Room";
const roster = buildRoster({
  formats: [
    { id: "f-sculpt", name: "Yoga Sculpt", room: LV },
    { id: "f-flow", name: "Yoga Flow", room: GP },
  ],
  instructors: [
    { id: "p-ana", name: "Ana Prado", status: "active" },
    { id: "p-bea", name: "Bea Lumen", status: "active" },
  ],
  links: [{ instructor_id: "p-ana", format_id: "f-sculpt" }],
});
function slot(id, day, time, room, type, instructor = null, extra = {}) {
  return { id, day_of_week: day, start_time: time, duration_minutes: 60, room, class_type: type, instructor, active: true, ...extra };
}
const SLOTS = [
  slot("s3", 2, "06:00", LV, "Yoga Sculpt"),
  slot("s1", 1, "06:00", LV, "Yoga Sculpt", "Bea Lumen"),
  slot("s2", 1, "07:00", GP, "Yoga Flow"),
  slot("s4", 0, "09:00", GP, "Yoga Flow", "Ana Prado, Bea Lumen"),
  slot("s5", 1, "08:00", GP, "Yoga Flow", null, { active: false }),
];

describe("formState", () => {
  it("none without a form", () => eq(formState(null, "2026-12-02"), "none"));
  it("open with no end date", () => eq(formState({ status: "open", closes_on: null }, "2026-12-02"), "open"));
  it("open on the last day", () => eq(formState({ status: "open", closes_on: "2026-12-02" }, "2026-12-02"), "open"));
  it("ended the day after", () => eq(formState({ status: "open", closes_on: "2026-12-01" }, "2026-12-02"), "ended"));
  it("closed wins over the date", () => eq(formState({ status: "closed", closes_on: "2026-12-20" }, "2026-12-02"), "closed"));
});

describe("formStatusLine", () => {
  it("open with a date, answers and people left", () =>
    eq(formStatusLine({ form: { status: "open", closes_on: "2026-12-10" }, answers: 12, notAnswered: 6, today: "2026-12-02" }), "Open until Dec 10 · 12 answers · 6 have not answered"));
  it("no end date and no answers", () =>
    eq(formStatusLine({ form: { status: "open" }, answers: 0, notAnswered: 1, today: "2026-12-02" }), "Open, no end date · no answers yet · 1 has not answered"));
  it("closed leaves out who has not answered", () =>
    eq(formStatusLine({ form: { status: "closed" }, answers: 1, notAnswered: 4, today: "2026-12-02" }), "Closed · 1 answer"));
  it("ended names the day", () =>
    eq(formStatusLine({ form: { status: "open", closes_on: "2026-11-30" }, answers: 3, today: "2026-12-02" }), "Closed on Nov 30 · 3 answers"));
  it("says when the form offers nothing", () =>
    eq(formStatusLine({ form: { status: "open" }, answers: 2, offered: 0, today: "2026-12-02" }), "Open, no end date · offers no classes · 2 answers"));
  it("empty without a form", () => eq(formStatusLine({ form: null, today: "2026-12-02" }), ""));
  it("a form longer than its month leads with the term", () => {
    const form = { status: "open", closes_on: "2026-12-12", runs_through: "2027-03-01" };
    eq(formStatusLine({ form, month: "2027-01-01", answers: 1, today: "2026-12-07" }), "Runs January to March · Open until Dec 12 · 1 answer");
    eq(formStatusLine({ form: { ...form, month: "2027-01-01" }, answers: 1, today: "2026-12-07" }), "Runs January to March · Open until Dec 12 · 1 answer", "month read from the form row");
    eq(formStatusLine({ form: { ...form, runs_through: null }, month: "2027-01-01", answers: 1, today: "2026-12-07" }), "Open until Dec 12 · 1 answer", "one month: no term");
    eq(formStatusLine({ form, answers: 1, today: "2026-12-07" }), "Open until Dec 12 · 1 answer", "no month known: no term");
  });
});

describe("termHint", () => {
  it("names the months to commit for, or says it is one month", () => {
    eq(termHint(3), "Instructors are asked to commit for all 3 months.");
    eq(termHint(1), "One month. Pick a later month to ask instructors to commit for longer.");
    eq(termHint(undefined), "One month. Pick a later month to ask instructors to commit for longer.");
  });
});

describe("dropDecision", () => {
  const ana = roster.instructorByName.get("ana prado");
  it("open slot assigns", () => eq(dropDecision({ slot: SLOTS[0], person: ana, drop: { state: "top" }, roster }).kind, "assign"));
  it("filled slot asks to replace and names who is there", () => {
    const d = dropDecision({ slot: SLOTS[1], person: ana, drop: { state: "fine" }, roster });
    eq(d.kind, "replace");
    eq(d.from, "Bea Lumen");
  });
  it("clash refuses with the reason", () => {
    const d = dropDecision({ slot: SLOTS[0], person: ana, drop: { state: "clash", reason: "Teaching Yoga Flow in Gage Park at 6:00 AM" }, roster });
    eq(d.kind, "clash");
    ok(d.reason.startsWith("Teaching"));
  });
  it("theirs does nothing", () => eq(dropDecision({ slot: SLOTS[3], person: ana, drop: { state: "theirs" }, roster }).kind, "theirs"));
  it("unchecked can check off a roster person for a known format", () => {
    const d = dropDecision({ slot: SLOTS[2], person: ana, drop: { state: "unchecked", reason: "Not checked off for Yoga Flow" }, roster });
    eq(d.kind, "unchecked");
    eq(d.canCheckOff, true);
    eq(d.replacing, false);
    eq(d.format.id, "f-flow");
  });
  it("unchecked cannot check off someone not on the roster", () => {
    const d = dropDecision({ slot: SLOTS[2], person: null, drop: { state: "unchecked" }, roster });
    eq(d.canCheckOff, false);
  });
  it("unchecked cannot check off an unknown format", () => {
    const d = dropDecision({ slot: slot("x", 1, "10:00", LV, "Mystery Class", "Bea Lumen"), person: ana, drop: { state: "unchecked" }, roster });
    eq(d.canCheckOff, false);
    eq(d.replacing, true);
  });
  it("no drop state reads as fine", () => eq(dropDecision({ slot: SLOTS[0], person: ana, drop: null, roster }).kind, "assign"));
});

describe("edgeScrollStep", () => {
  it("0 in the middle", () => eq(edgeScrollStep(400, 900), 0));
  it("scrolls up near the top, faster at the edge", () => {
    const a = edgeScrollStep(60, 900);
    const b = edgeScrollStep(2, 900);
    ok(a < 0 && b < a, `${a} ${b}`);
    eq(edgeScrollStep(0, 900), -24);
  });
  it("scrolls down near the bottom", () => {
    ok(edgeScrollStep(880, 900) > 0);
    eq(edgeScrollStep(900, 900), 24);
  });
  it("counts sticky chrome at the top", () => {
    eq(edgeScrollStep(150, 900, { top: 100 }), -Math.round(24 * (22 / 72)));
    eq(edgeScrollStep(200, 900, { top: 100 }), 0);
  });
  it("0 for nonsense", () => {
    eq(edgeScrollStep(NaN, 900), 0);
    eq(edgeScrollStep(10, 0), 0);
  });
});

describe("previewMap and askCounts", () => {
  it("maps a draft's assignments", () => {
    const m = previewMap({ assignments: [{ slot_id: "s3", instructor: "Ana Prado", from: null, rank: 1 }] });
    deepEq(m.get("s3"), { instructor: "Ana Prado", from: null, rank: 1 });
    eq(m.size, 1);
  });
  it("empty for no draft", () => eq(previewMap(null).size, 0));
  it("counts askers per slot", () => {
    const index = buildRequestIndex({
      requests: [
        { id: "r1", name: "Ana Prado", instructor_id: "p-ana" },
        { id: "r2", name: "Bea Lumen", instructor_id: "p-bea" },
      ],
      picks: [
        { request_id: "r1", slot_id: "s3", rank: 1 },
        { request_id: "r2", slot_id: "s3", rank: 2 },
        { request_id: "r2", slot_id: "s1", rank: 1 },
      ],
      roster,
    });
    const c = askCounts(index);
    eq(c.get("s3"), 2);
    eq(c.get("s1"), 1);
    eq(c.has("s2"), false);
  });
});

describe("formStatusLine years", () => {
  it("a last day in another year shows its year", () => {
    ok(formStatusLine({ form: { status: "open", closes_on: "2025-01-01" }, today: "2026-12-02" }).startsWith("Closed on Jan 1, 2025"));
    ok(formStatusLine({ form: { status: "open", closes_on: "2027-01-05" }, today: "2026-12-02" }).startsWith("Open until Jan 5, 2027"));
    ok(formStatusLine({ form: { status: "open", closes_on: "2026-12-10" }, today: "2026-12-02" }).startsWith("Open until Dec 10 "));
  });
});

describe("bestDrafts", () => {
  const drafts = [
    { id: "keep", metrics: { filled: 10, firstChoices: 2, topThree: 5, peopleWithNothing: 3, stillOpen: 2 } },
    { id: "choices", metrics: { filled: 11, firstChoices: 4, topThree: 5, peopleWithNothing: 3, stillOpen: 1 } },
    { id: "spread", metrics: { filled: 11, firstChoices: 3, topThree: 4, peopleWithNothing: 1, stillOpen: 1 } },
  ];
  const best = bestDrafts(drafts);
  it("a tie for the best value marks nothing", () => eq(best.filled.size, 0));
  it("fewest still open: a tie marks nothing", () => eq(best.stillOpen.size, 0));
  it("highest first choices", () => deepEq([...best.firstChoices], ["choices"]));
  it("fewest people with nothing", () => deepEq([...best.peopleWithNothing], ["spread"]));
  it("a draft that is the same as another is left out, and never shares a mark", () => {
    const twins = bestDrafts([
      drafts[0],
      { ...drafts[0], id: "choices", sameAs: "keep" },
      drafts[2],
    ]);
    deepEq([...twins.topThree], ["keep"], "keep beats spread once its twin is set aside");
    deepEq([...twins.peopleWithNothing], ["spread"]);
    eq(twins.filled.size, 1);
  });
  it("all three the same: no marks at all", () => {
    const all = bestDrafts([drafts[0], { ...drafts[0], id: "choices", sameAs: "keep" }, { ...drafts[0], id: "spread", sameAs: "keep" }]);
    for (const k of Object.keys(all)) eq(all[k].size, 0, k);
  });
  it("nothing stands out when every draft ties", () => {
    const same = bestDrafts(drafts.map((d) => ({ ...d, metrics: { ...d.metrics, topThree: 5 } })));
    eq(same.topThree.size, 0);
  });
});

describe("pushUndo and applyAssignments", () => {
  it("keeps the newest entries", () => {
    let s = [];
    for (let i = 0; i < 5; i += 1) s = pushUndo(s, { label: String(i) }, 3);
    deepEq(s.map((e) => e.label), ["2", "3", "4"]);
  });
  it("changes only the named slots", () => {
    const next = applyAssignments(SLOTS, [{ slot_id: "s3", instructor: " Ana Prado " }, { slot_id: "s1", instructor: "" }]);
    eq(next.find((s) => s.id === "s3").instructor, "Ana Prado");
    eq(next.find((s) => s.id === "s1").instructor, null);
    eq(next.find((s) => s.id === "s2"), SLOTS.find((s) => s.id === "s2"));
  });
  it("returns the same list for no changes", () => eq(applyAssignments(SLOTS, []), SLOTS));
});

describe("offer helpers", () => {
  it("groups by room, then day Monday first, skipping inactive", () => {
    const g = groupForOffer(SLOTS);
    deepEq(g.map((r) => r.room), [LV, GP]);
    deepEq(g[0].days.map((d) => d.label), ["Monday", "Tuesday"]);
    deepEq(g[1].days.map((d) => d.label), ["Monday", "Sunday"]);
    eq(g[1].days[0].slots.length, 1);
  });
  it("all, open and pick in week order", () => {
    deepEq(offerIds("all", SLOTS), ["s1", "s2", "s3", "s4"]);
    deepEq(offerIds("open", SLOTS), ["s2", "s3"]);
    deepEq(offerIds("pick", SLOTS, ["s4", "s5", "nope", "s1"]), ["s1", "s4"]);
  });
  it("recognises a saved offer", () => {
    eq(offerChoiceFor(["s4", "s3", "s2", "s1"], SLOTS), "all");
    eq(offerChoiceFor(["s3", "s2"], SLOTS), "open");
    eq(offerChoiceFor(["s3"], SLOTS), "pick");
    eq(offerChoiceFor([], SLOTS), "pick");
  });
  it("counts picks lost by taking classes off", () => {
    const index = buildRequestIndex({
      requests: [
        { id: "r1", name: "Ana Prado", instructor_id: "p-ana" },
        { id: "r2", name: "Bea Lumen", instructor_id: "p-bea" },
      ],
      picks: [
        { request_id: "r1", slot_id: "s3", rank: 1 },
        { request_id: "r2", slot_id: "s3", rank: 2 },
        { request_id: "r2", slot_id: "s1", rank: 1 },
      ],
      roster,
    });
    deepEq(picksLost(["s1", "s2", "s3"], ["s2"], index), { classes: 2, people: 2 });
    deepEq(picksLost(["s1", "s2", "s3"], ["s1", "s3"], index), { classes: 0, people: 0 });
  });
});

describe("names", () => {
  it("first name", () => {
    eq(firstName("  Ana  Prado "), "Ana");
    eq(firstName(""), "");
  });
  it("teaches reads shared cells", () => {
    eq(teaches(SLOTS[3], "bea lumen"), true);
    eq(teaches(SLOTS[0], "Bea Lumen"), false);
    eq(teaches(SLOTS[3], ""), false);
  });
});

describe("adjust plan", () => {
  const form = { id: "f", created_at: "2026-12-05T15:00:00.000Z" };
  const S = (id, room, dow, time, created_at, extra = {}) => ({
    id, room, day_of_week: dow, start_time: time, duration_minutes: 60, class_type: FORMAT_TO_DECIDE, instructor: null, active: true, created_at, ...extra,
  });
  const slots = [
    S("old1", LV, 1, "06:00", "2026-12-01T10:00:00Z", { class_type: "Yoga Sculpt" }),
    S("old2", GP, 1, "06:00", "2026-12-05T15:00:00.000Z", { class_type: "Yoga Flow" }),
    S("n1", LV, 2, "09:15", "2026-12-06T10:00:00Z"),
    S("n2", LV, 4, "09:15", "2026-12-06T10:00:00Z"),
    S("n3", GP, 6, "16:00", "2026-12-07T09:00:00Z"),
    S("off", GP, 0, "16:00", "2026-12-07T10:00:00Z", { active: false }),
  ];
  const index = { bySlot: new Map([["n1", [{ request: { id: "r1" } }, { request: { id: "r2" } }]], ["old1", [{ request: { id: "r1" } }]]]) };

  it("addedSinceForm: active classes made after the form, newest first", () => {
    const list = addedSinceForm(slots, form, ["old1", "old2", "n1", "n3"], index);
    deepEq(list.map((x) => [x.slot.id, x.onForm, x.picks]), [["n3", true, 0], ["n1", true, 2], ["n2", false, 0]]);
    deepEq(addedSinceForm(slots, null, []), []);
    const batch = addedSinceForm([S("b2", GP, 4, "09:15", "2026-12-07T09:00:30.100Z"), S("b1", LV, 2, "09:15", "2026-12-07T09:00:30.500Z")], form, []);
    deepEq(batch.map((x) => x.slot.id), ["b1", "b2"], "one batch reads in week order");
    deepEq(addedSinceForm([{ id: "z", active: true }], form, []), [], "no created_at: not listed");
  });

  it("formCoverage: offered by room and what is not on the form", () => {
    const c = formCoverage(slots, ["old1", "n1", "n3", "off", "gone"]);
    eq(c.offered, 3);
    eq(c.total, 5);
    deepEq(c.byRoom, { [LV]: 2, [GP]: 1 });
    deepEq(c.notOnForm.map((s) => s.id), ["old2", "n2"]);
    deepEq(formCoverage([], []), { offered: 0, byRoom: { [LV]: 0, [GP]: 0 }, total: 0, notOnForm: [] });
  });

  it("removeAddedMessage says how many answers lose a pick", () => {
    eq(removeAddedMessage({ label: "Tue 9:15 AM · La Villita", picks: 0 }), "Tue 9:15 AM · La Villita comes off the plan and off the request form. No one has picked it yet.");
    eq(removeAddedMessage({ label: "Tue 9:15 AM · La Villita", picks: 1 }), "Tue 9:15 AM · La Villita comes off the plan and off the request form. 1 answer loses a pick. The rest of that answer stays as sent.");
    ok(removeAddedMessage({ label: "X", picks: 3 }).includes("3 answers lose a pick. The rest of those answers stay as sent."));
    eq(removeAddedMessage({ label: "Sat 4:00 PM · Gage Park", onForm: false }), "Sat 4:00 PM · Gage Park comes off the plan. No one has picked it yet.");
    ok(!/\u2014/.test(removeAddedMessage({ label: "X", picks: 3 })));
  });

  it("formatKey: format to decide is neutral, last, and takes no colour", () => {
    const withU = [...slots, S("y1", LV, 3, "07:00", "2026-12-01T10:00:00Z", { class_type: "Yoga Sculpt" })];
    const key = formatKey(withU, LV);
    deepEq(key.map((f) => [f.name, f.count, f.undecided]), [["Yoga Sculpt", 2, false], [FORMAT_TO_DECIDE, 2, true]]);
    eq(key[1].fill, UNDECIDED_TINT.fill);
    eq(key[0].fill, formatKey(slots.filter((s) => s.class_type !== FORMAT_TO_DECIDE), LV)[0].fill, "the real format keeps its colour");
    const many = formatKey([S("a", GP, 1, "06:00", "x"), S("c", GP, 3, "06:00", "x"), S("b", GP, 2, "06:00", "x", { class_type: "Yoga Flow" })], GP);
    eq(many[0].name, "Yoga Flow", "a real format leads even when the undecided ones are more");
  });
});

const total = passed + failures.length;
if (failures.length) {
  console.log(`\nFAIL  ${failures.length} of ${total} checks failed\n`);
  for (const f of failures) console.log(`  x ${f}\n`);
  process.exit(1);
} else {
  console.log(`\nPASS  ${passed} of ${total} checks passed\n`);
}
