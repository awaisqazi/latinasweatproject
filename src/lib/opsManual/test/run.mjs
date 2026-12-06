// Studio operations manual · logic tests.  node src/lib/opsManual/test/run.mjs
//
// PRIVACY: every name and sentence below is invented for this file. The real
// manual lives in private/ and never enters the repo, not in fixtures, not in
// comments, not in output.

import {
  validateManual, checklistFrom, progressOf, taskDone,
  PARTS, PART_LABELS, PART_SCOPES, PICKABLE_PARTS, ID_RE, LIMITS,
  validateAssignment, appliesOn, resolveAssignments, describeRepeat, formatTime, joinWords, isoDow,
  assignedFor, assignedProgress, restChecklist, snapshotTicks, forPunch, forEmployee,
  ASSIGNED_PART, ASSIGN_LIMITS, ASSIGN_SHIFTS, REPEATS,
} from "../schema.js";
import { segments, plain, safeUrl } from "../text.js";
import { VALID } from "./fixture.mjs";

/* ------------------------------------------------------------------ *
 * tiny harness (same shape as src/lib/instructorPortal/test/run.mjs)
 * ------------------------------------------------------------------ */

let passed = 0;
const failures = [];
let group = "";

function describe(name, fn) { group = name; fn(); }
function it(name, fn) {
  try { fn(); passed++; }
  catch (err) { failures.push(`${group} > ${name}\n    ${err && err.message ? err.message : err}`); }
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
function hasError(result, needle) {
  if (result.errors.some((e) => e.includes(needle))) return;
  throw new Error(`no error containing ${JSON.stringify(needle)} in ${JSON.stringify(result.errors)}`);
}
const clone = (v) => JSON.parse(JSON.stringify(v));

/* ------------------------------------------------------------------ *
 * constants
 * ------------------------------------------------------------------ */

describe("constants", () => {
  it("parts, labels and scopes match the README table", () => {
    deepEq(PARTS, ["opening", "shift", "cleaning", "weekly", "closing"]);
    deepEq(PART_LABELS, { opening: "Opening", shift: "During your shift", cleaning: "Maintenance", weekly: "This week", closing: "Closing" });
    deepEq(PART_SCOPES, { opening: "run", shift: "run", cleaning: "day", weekly: "week", closing: "run" });
    deepEq(PICKABLE_PARTS, ["opening", "closing"]);
  });
  it("id pattern", () => {
    ok(ID_RE.test("ab"));
    ok(ID_RE.test("9-lives"));
    ok(ID_RE.test("a" + "b".repeat(59)));
    ok(!ID_RE.test("a"));
    ok(!ID_RE.test("-ab"));
    ok(!ID_RE.test("Ab"));
    ok(!ID_RE.test("a_b"));
    ok(!ID_RE.test("a" + "b".repeat(60)));
  });
});

/* ------------------------------------------------------------------ *
 * validateManual
 * ------------------------------------------------------------------ */

describe("validateManual", () => {
  it("accepts the fixture", () => {
    const r = validateManual(VALID);
    deepEq(r.errors, []);
    eq(r.ok, true);
    deepEq(r.warnings, []);
  });
  it("accepts a document without docUrl and notice", () => {
    const d = clone(VALID);
    delete d.docUrl;
    delete d.notice;
    eq(validateManual(d).ok, true);
  });
  it("rejects non-objects and the wrong version", () => {
    eq(validateManual(null).ok, false);
    eq(validateManual([]).ok, false);
    hasError(validateManual({ ...clone(VALID), version: 2 }), "manual.version");
    hasError(validateManual({ ...clone(VALID), version: "1" }), "manual.version");
  });
  it("docUrl must be https", () => {
    for (const bad of ["http://docs.example.org/x", "javascript:alert(1)", "https://user:pw@example.org/", "//example.org", 7]) {
      hasError(validateManual({ ...clone(VALID), docUrl: bad }), "manual.docUrl");
    }
  });
  it("ids: pattern and unique across the whole document", () => {
    const d = clone(VALID);
    d.sections[1].id = "welcome";
    d.sections[1].blocks[0].id = "Close Front";
    d.sections[1].blocks[1].items[1].id = "lock-door";
    d.sections[1].blocks[2].items[0].id = "duties-x";
    d.sections[1].blocks[3].id = "count-mats";
    const r = validateManual(d);
    hasError(r, 'manual.sections[1].id: duplicate id "welcome"');
    hasError(r, "manual.sections[1].blocks[0].id: must match");
    hasError(r, 'manual.sections[1].blocks[1].items[1].id: duplicate id "lock-door"');
    hasError(r, 'manual.sections[1].blocks[3].items[0].id: duplicate id "count-mats"');
  });
  it("block shapes", () => {
    const d = clone(VALID);
    d.sections[0].blocks = [
      { type: "div", text: "no" },
      { type: "p" },
      { type: "list", items: [] },
      { type: "letter", title: "T", text: "x".repeat(LIMITS.letter + 1) },
      { type: "tasks", id: "bad-part", title: "T", part: "lunch", items: [{ id: "eat-it", text: "Eat" }] },
      { type: "tasks", id: "bad-order", title: "T", part: "shift", order: "1", items: [{ id: "do-it", text: "Do", lead: "yes" }] },
      { type: "tasks", id: "no-items", title: "T", part: "shift", items: [] },
      { type: "heading", text: "x".repeat(LIMITS.text + 1) },
    ];
    const r = validateManual(d);
    hasError(r, "manual.sections[0].blocks[0].type");
    hasError(r, "manual.sections[0].blocks[1].text: is required");
    hasError(r, "manual.sections[0].blocks[2].items: must not be empty");
    hasError(r, "manual.sections[0].blocks[3].text: is 4001 characters");
    hasError(r, "manual.sections[0].blocks[4].part");
    hasError(r, "manual.sections[0].blocks[5].order: must be a number");
    hasError(r, "manual.sections[0].blocks[5].items[0].lead: must be true or false");
    hasError(r, "manual.sections[0].blocks[6].items: must not be empty");
    hasError(r, "manual.sections[0].blocks[7].text: is 1001 characters");
  });
  it("letters may be 4,000 characters, text 1,000", () => {
    const d = clone(VALID);
    d.sections[0].blocks[4].text = "y".repeat(LIMITS.letter);
    d.sections[0].blocks[0].text = "z".repeat(LIMITS.text);
    eq(validateManual(d).ok, true);
  });
  it("item nesting up to 3 deep", () => {
    const d = clone(VALID);
    d.sections[0].blocks[3].items[1].items[0].items = [{ text: "Too deep", items: ["Way too deep"] }];
    hasError(validateManual(d), "nests deeper than 3 levels");
    const t = clone(VALID);
    t.sections[1].blocks[1].items[0].items = [{ text: "One", items: [{ text: "Two", items: ["Three"] }] }];
    eq(validateManual(t).ok, true, "task details may nest 3 deep");
  });
  it("limits: sections, blocks, tasks per block, total tasks, bytes", () => {
    const d = clone(VALID);
    for (let i = 0; i < LIMITS.sections; i++) d.sections.push({ id: `extra-${i}`, title: "E", blocks: [] });
    hasError(validateManual(d), "the limit is 40");

    const b = clone(VALID);
    b.sections[0].blocks = Array.from({ length: 81 }, () => ({ type: "p", text: "x" }));
    hasError(validateManual(b), "has 81 blocks, the limit is 80");

    const t = clone(VALID);
    t.sections[1].blocks[0].items = Array.from({ length: 61 }, (_, i) => ({ id: `task-${i}`, text: "x" }));
    hasError(validateManual(t), "has 61 tasks, the limit is 60");

    const all = clone(VALID);
    all.sections[1].blocks = Array.from({ length: 7 }, (_, g) => ({
      type: "tasks", id: `group-${g}`, title: "G", part: "shift",
      items: Array.from({ length: 60 }, (_, i) => ({ id: `t-${g}-${i}`, text: "x" })),
    }));
    hasError(validateManual(all), "has 420 tasks, the limit is 400");

    const big = clone(VALID);
    big.sections = Array.from({ length: 30 }, (_, s) => ({
      id: `sec-${s}`, title: "S",
      blocks: Array.from({ length: 8 }, () => ({ type: "p", text: "w".repeat(1000) })),
    }));
    hasError(validateManual(big), "bytes, the limit is 200000");
  });
  it("warns on unknown keys and HTML without failing", () => {
    const d = clone(VALID);
    d.extra = 1;
    d.sections[0].blocks[0].text = "<b>Loud</b> text";
    const r = validateManual(d);
    eq(r.ok, true);
    ok(r.warnings.some((w) => w.includes("manual.extra")));
    ok(r.warnings.some((w) => w.includes("looks like HTML")));
  });
});

/* ------------------------------------------------------------------ *
 * checklistFrom
 * ------------------------------------------------------------------ */

describe("checklistFrom", () => {
  it("mid-day shift: no opening or closing", () => {
    const c = checklistFrom(VALID, []);
    deepEq(c.map((p) => p.part), ["shift", "cleaning", "weekly"]);
    deepEq(c.map((p) => p.scope), ["run", "day", "week"]);
    deepEq(c[0].groups.map((g) => g.id), ["desk-first", "desk-time"], "ordered group first, unordered last");
  });
  it("opening and closing in page order whatever the pick order", () => {
    const c = checklistFrom(VALID, ["closing", "opening", "shift", "nonsense"]);
    deepEq(c.map((p) => p.part), ["opening", "shift", "cleaning", "weekly", "closing"]);
    deepEq(c.map((p) => p.label), ["Opening", "During your shift", "Maintenance", "This week", "Closing"]);
  });
  it("drops checklist:false, keeps remind flagged, carries lead and details", () => {
    const c = checklistFrom(VALID, ["opening", "closing"]);
    const opening = c[0].groups[0].tasks;
    deepEq(opening.map((t) => [t.id, t.remind]), [["unlock-door", false], ["play-music", false], ["be-kind", true]]);
    deepEq(opening[0].items, ["Use the blue key"]);
    ok(!c[1].groups.some((g) => g.tasks.some((t) => t.id === "guide-note")));
    eq(c[4].groups[0].tasks[1].lead, true);
  });
  it("order ties fall back to document position", () => {
    const d = clone(VALID);
    d.sections[1].blocks[3].order = undefined;
    delete d.sections[1].blocks[3].order;
    deepEq(checklistFrom(d, []).find((p) => p.part === "shift").groups.map((g) => g.id), ["desk-time", "desk-first"]);
    const e = clone(VALID);
    e.sections[1].blocks[2].order = 5;
    deepEq(checklistFrom(e, []).find((p) => p.part === "shift").groups.map((g) => g.id), ["desk-time", "desk-first"]);
  });
  it("skips what it cannot read and never throws", () => {
    deepEq(checklistFrom(null, []), []);
    deepEq(checklistFrom({ sections: "x" }, null), []);
    const c = checklistFrom({ sections: [null, { blocks: [{ type: "tasks", part: "shift", items: [1, { id: "x1" }, { id: "ok-one", text: "Fine" }] }] }] }, []);
    deepEq(c[0].groups[0].tasks.map((t) => t.id), ["ok-one"]);
  });
});

/* ------------------------------------------------------------------ *
 * progressOf and taskDone
 * ------------------------------------------------------------------ */

describe("progressOf", () => {
  const checklist = checklistFrom(VALID, ["opening", "closing"]);
  it("counts every non-remind task", () => {
    const p = progressOf(checklist, {}, null);
    eq(p.total, 9);
    eq(p.done, 0);
    deepEq(p.byPart.opening, { done: 0, total: 2 });
  });
  it("own ticks count in every scope; remind ticks never count", () => {
    const p = progressOf(checklist, { "unlock-door": "2026-12-01T15:00:00.000Z", "be-kind": "2026-12-01T15:00:00.000Z", "wipe-mirror": "2026-12-01T16:00:00.000Z", "retired-one": "2026-12-01T16:00:00.000Z" }, null);
    eq(p.done, 2);
    deepEq(p.byPart.opening, { done: 1, total: 2 });
    deepEq(p.byPart.cleaning, { done: 1, total: 2 });
  });
  it("board counts for day and week scopes only", () => {
    const board = {
      day: [{ task_id: "sweep-red", name: "Ana", at: "2026-12-01T14:00:00.000Z" }, { task_id: "lock-door", name: "Ana", at: "2026-12-01T14:00:00.000Z" }],
      week: [{ task_id: "wash-towels", name: "Bo", at: "2026-11-30T14:00:00.000Z" }, { task_id: "sweep-red", name: "Ana", at: "2026-12-01T14:00:00.000Z" }],
    };
    const p = progressOf(checklist, {}, board);
    deepEq(p.byPart.cleaning, { done: 1, total: 2 });
    deepEq(p.byPart.weekly, { done: 1, total: 1 });
    deepEq(p.byPart.closing, { done: 0, total: 2 }, "run scope ignores the board");
  });
  it("taskDone says who and prefers the run's own tick", () => {
    const t = { id: "sweep-red" };
    const board = { day: [{ task_id: "sweep-red", name: "Ana", at: "2026-12-01T14:00:00.000Z" }] };
    deepEq(taskDone(t, "day", {}, board), { at: "2026-12-01T14:00:00.000Z", name: "Ana", mine: false });
    deepEq(taskDone(t, "day", { "sweep-red": "2026-12-01T15:00:00.000Z" }, board), { at: "2026-12-01T15:00:00.000Z", name: null, mine: true });
    eq(taskDone(t, "run", {}, board), null);
    eq(taskDone(t, "day", { "sweep-red": "not a time" }, null), null);
    eq(taskDone({ id: "x1", remind: true }, "run", { x1: "2026-12-01T15:00:00.000Z" }, null), null);
  });
  it("survives junk input", () => {
    deepEq(progressOf(null, null, null), { done: 0, total: 0, byPart: {} });
    eq(progressOf(checklist, "x", { day: "y" }).done, 0);
  });
});

/* ------------------------------------------------------------------ *
 * assigned tasks
 * ------------------------------------------------------------------ */

const A = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const CK = A(99);
const row = (n, fields, created = `2026-12-01T10:00:00.${String(n).padStart(6, "0")}Z`) => ({
  id: A(n), task_id: null, text: null, shift: null, repeat: "daily", on_date: null, weekdays: null,
  starts_on: null, ends_on: null, skip_dates: [], at_time: null, note: null, created_at: created, ...fields,
});

describe("validateAssignment", () => {
  it("normalises a once manual task and nulls fields foreign to it", () => {
    const r = validateAssignment({
      task_id: "greet-guests", shift: "closing", repeat: "once", on_date: "2026-12-06",
      weekdays: [1], starts_on: "junk", skip_dates: ["x"], at_time: "08:05:00", note: "  by 8 am ",
      slug: "ignored", created_at: "ignored",
    });
    deepEq(r.errors, []);
    eq(r.reason, null);
    deepEq(r.assignment, {
      task_id: "greet-guests", text: null, shift: "closing", repeat: "once", on_date: "2026-12-06", weekdays: null,
      starts_on: null, ends_on: null, skip_dates: [], at_time: "08:05", note: "by 8 am", employee_id: null,
    });
  });
  it("employee_id: null or a uuid (lower-cased); employee_name is read-only", () => {
    const id = "E1000000-0000-4000-8000-0000000000AA";
    const r = validateAssignment({ text: "Mine", repeat: "daily", employee_id: id, employee_name: "Someone" });
    deepEq([r.ok, r.assignment.employee_id], [true, id.toLowerCase()]);
    eq(validateAssignment({ text: "Mine", repeat: "daily", employee_id: null }).assignment.employee_id, null);
    for (const bad of ["nope", 5, [], {}]) {
      const b = validateAssignment({ text: "Mine", repeat: "daily", employee_id: bad });
      deepEq([b.ok, b.reason], [false, "bad-assignment"], JSON.stringify(bad));
      hasError(b, "employee_id");
    }
  });
  it("weekly and daily: weekdays sorted and unique, bounds, newest 60 skips", () => {
    const w = validateAssignment({ text: "  Fern ", repeat: "weekly", weekdays: [5, 1, 5, 3], on_date: "x", starts_on: "2026-12-01", ends_on: "2026-12-31" });
    deepEq([w.assignment.text, w.assignment.weekdays, w.assignment.on_date, w.assignment.starts_on, w.assignment.ends_on], ["Fern", [1, 3, 5], null, "2026-12-01", "2026-12-31"]);
    const days = Array.from({ length: 65 }, (_, i) => new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10));
    const d = validateAssignment({ text: "x", repeat: "daily", skip_dates: [...days, days[3]].reverse() });
    eq(d.assignment.skip_dates.length, ASSIGN_LIMITS.skips);
    deepEq([d.assignment.skip_dates[0], d.assignment.skip_dates.at(-1)], [days[5], days[64]]);
  });
  it("an id is lower-cased; an empty note is null", () => {
    const r = validateAssignment({ id: A(1).toUpperCase(), text: "x", repeat: "daily", note: "   " });
    deepEq([r.assignment.id, r.assignment.note], [A(1), null]);
  });
  it("with the manual: opening and closing tasks drop the shift; unknown tasks are bad-task", () => {
    eq(validateAssignment({ task_id: "unlock-door", shift: "closing", repeat: "daily" }, VALID).assignment.shift, null);
    eq(validateAssignment({ task_id: "lock-door", shift: "opening", repeat: "daily" }, VALID).assignment.shift, null);
    eq(validateAssignment({ task_id: "count-mats", shift: "closing", repeat: "daily" }, VALID).assignment.shift, "closing");
    for (const id of ["gone-task", "be-kind", "guide-note"]) {
      const r = validateAssignment({ task_id: id, repeat: "daily" }, VALID);
      deepEq([r.ok, r.reason, r.assignment], [false, "bad-task", null], id);
    }
    eq(validateAssignment({ task_id: "gone-task", repeat: "daily" }).ok, true, "no manual to ask");
  });
  it("refuses bad shapes", () => {
    const bad = [
      null, [], "x",
      { repeat: "daily" },
      { task_id: "unlock-door", text: "x", repeat: "daily" },
      { text: "  ", repeat: "daily" },
      { text: "y".repeat(201), repeat: "daily" },
      { text: 3, repeat: "daily" },
      { task_id: "Bad Id", repeat: "daily" },
      { text: "x", repeat: "monthly" },
      { text: "x", repeat: "once" },
      { text: "x", repeat: "once", on_date: "2026-02-30" },
      { text: "x", repeat: "weekly" },
      { text: "x", repeat: "weekly", weekdays: [0] },
      { text: "x", repeat: "weekly", weekdays: [1.5] },
      { text: "x", repeat: "daily", starts_on: "2026-12-02", ends_on: "2026-12-01" },
      { text: "x", repeat: "daily", skip_dates: "2026-12-01" },
      { text: "x", repeat: "daily", shift: "Opening" },
      { text: "x", repeat: "daily", at_time: "24:00" },
      { text: "x", repeat: "daily", note: "n".repeat(81) },
      { text: "x", repeat: "daily", extra: 1 },
      { text: "x", repeat: "daily", id: "c-0123456789ab" },
    ];
    for (const a of bad) {
      const r = validateAssignment(a);
      deepEq([r.ok, r.reason, r.assignment], [false, "bad-assignment", null], JSON.stringify(a)?.slice(0, 60));
      ok(r.errors.length > 0);
    }
  });
  it("limits: 200 text, 80 note", () => {
    eq(validateAssignment({ text: "y".repeat(200), note: "n".repeat(80), repeat: "daily" }).ok, true);
    deepEq(REPEATS, ["once", "weekly", "daily"]);
    deepEq(ASSIGN_SHIFTS, ["opening", "closing"]);
  });
});

describe("appliesOn", () => {
  it("once, daily with bounds and skips, weekly by ISO weekday", () => {
    // 2026-12-07 is a Monday.
    eq(isoDow("2026-12-07"), 1);
    eq(isoDow("2026-12-06"), 7);
    eq(appliesOn(row(1, { repeat: "once", on_date: "2026-12-07" }), "2026-12-07"), true);
    eq(appliesOn(row(1, { repeat: "once", on_date: "2026-12-07" }), "2026-12-08"), false);
    const daily = row(2, { starts_on: "2026-12-07", ends_on: "2026-12-09", skip_dates: ["2026-12-08"] });
    deepEq(["2026-12-06", "2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10"].map((d) => appliesOn(daily, d)), [false, true, false, true, false]);
    const weekly = row(3, { repeat: "weekly", weekdays: [1, 7] });
    deepEq(["2026-12-06", "2026-12-07", "2026-12-08"].map((d) => appliesOn(weekly, d)), [true, true, false]);
    eq(appliesOn(null, "2026-12-07"), false);
    eq(appliesOn(daily, "nope"), false);
  });
});

describe("resolveAssignments", () => {
  const D = "2026-12-07";
  const list = [
    row(1, { text: "Fern", shift: "closing" }),
    row(2, { task_id: "wipe-mirror" }),
    row(3, { task_id: "unlock-door", shift: "closing", at_time: "08:00", note: "by 8" }),
    row(4, { task_id: "lock-door" }),
    row(5, { task_id: "wipe-mirror", repeat: "once", on_date: D, at_time: "13:00" }),
    row(6, { task_id: "gone-task" }),
    row(7, { task_id: "be-kind" }),
    row(8, { text: "Bins", at_time: "09:00" }),
    row(9, { task_id: "count-mats", shift: "opening" }),
    row(10, { task_id: "greet-guests" }),
    row(11, { text: "Not today", repeat: "once", on_date: "2026-12-08" }),
    row(12, { text: "Older custom" }, "2026-11-01T00:00:00.000000Z"),
  ];
  const r = resolveAssignments(VALID, list, D);
  it("order: opening, every shift, closing; time; document order; custom after; created", () => {
    deepEq(r.map((x) => x.key), [A(3), A(9), A(8), A(5), A(10), A(2), A(12), A(4), A(1)]);
  });
  it("manual item shape", () => {
    deepEq(r[0], {
      key: A(3), assignment_id: A(3), task_id: "unlock-door", text: "Unlock the door", note: "by 8", time: "08:00",
      when: "opening", repeat: "daily", part: "opening", scope: "day", group_id: "open-front", group_title: "Open the front",
      employee_id: null,
    });
  });
  it("custom item shape", () => {
    deepEq(r.at(-1), {
      key: A(1), assignment_id: A(1), task_id: null, text: "Fern", note: null, time: null,
      when: "closing", repeat: "daily", part: ASSIGNED_PART, scope: "day", group_id: null, group_title: null,
      employee_id: null,
    });
  });
  it("the same task twice is two items with their own keys", () => {
    deepEq(r.filter((x) => x.task_id === "wipe-mirror").map((x) => x.key), [A(5), A(2)]);
  });
  it("every item is day scope", () => ok(r.every((x) => x.scope === "day")));
  it("junk in, nothing out", () => {
    deepEq(resolveAssignments(null, list, D).map((x) => x.key), [A(8), A(12), A(1)]);
    deepEq(resolveAssignments(VALID, null, D), []);
    deepEq(resolveAssignments(VALID, [null, 3, { text: "no id", repeat: "daily" }], D), []);
  });
  it("assignedFor: opening and closing only when picked", () => {
    deepEq(assignedFor(r, []).map((x) => x.key), [A(8), A(5), A(10), A(2), A(12)]);
    deepEq(assignedFor(r, ["opening"]).map((x) => x.key), [A(3), A(9), A(8), A(5), A(10), A(2), A(12)]);
    deepEq(assignedFor(r, ["closing"]).map((x) => x.key), [A(8), A(5), A(10), A(2), A(12), A(4), A(1)]);
    eq(assignedFor(r, ["opening", "closing"]).length, r.length);
    deepEq(assignedFor(null, ["opening"]), []);
  });
  it("assignedFor: an answer without `when` falls back to the part", () => {
    const old = [{ key: "unlock-door", part: "opening" }, { key: CK, part: "assigned" }];
    deepEq(assignedFor(old, []).map((x) => x.key), [CK]);
    eq(assignedFor(old, ["opening"]).length, 2);
  });
  it("a person's task: the resolver carries employee_id, order unchanged", () => {
    const EMP = "e1000000-0000-4000-8000-0000000000aa";
    const withPerson = list.map((a) => (a.id === A(10) ? { ...a, employee_id: EMP.toUpperCase() } : a));
    const rp = resolveAssignments(VALID, withPerson, D);
    deepEq(rp.map((x) => x.key), r.map((x) => x.key));
    eq(rp.find((x) => x.key === A(10)).employee_id, EMP);
    ok(rp.filter((x) => x.key !== A(10)).every((x) => x.employee_id === null));
    deepEq(forEmployee(rp, EMP).length, rp.length);
    deepEq(forEmployee(rp, "e1000000-0000-4000-8000-0000000000bb").map((x) => x.key), r.filter((x) => x.key !== A(10)).map((x) => x.key));
    ok(!forEmployee(rp, null).some((x) => x.key === A(10)), "a typed-name run never gets it");
  });
  it("a person's task on the board: only for a run linked to their punch", () => {
    const P1 = "f1000000-0000-4000-8000-000000000001";
    const P2 = "f1000000-0000-4000-8000-000000000002";
    const board = [
      { key: "k-any", scope: "day", when: null, for_name: null, for_punches: null },
      { key: "k-gil", scope: "day", when: null, for_name: "Gil N.", for_punches: [P1, P2] },
      { key: "k-old", scope: "day", when: null },
    ];
    deepEq(assignedFor(board, [], P1).map((x) => x.key), ["k-any", "k-gil", "k-old"]);
    deepEq(assignedFor(board, [], P2.toUpperCase()).map((x) => x.key), ["k-any", "k-gil", "k-old"]);
    deepEq(assignedFor(board, [], "f1000000-0000-4000-8000-000000000009").map((x) => x.key), ["k-any", "k-old"]);
    deepEq(assignedFor(board, []).map((x) => x.key), ["k-any", "k-old"], "a typed name never sees it");
    deepEq(assignedFor(board, [], "").map((x) => x.key), ["k-any", "k-old"]);
    eq(forPunch({ key: "x", for_punches: "junk" }, P1), false);
    const ticks = { "k-gil": "2026-12-06T15:00:00.000Z" };
    deepEq([assignedProgress(board, ticks, null, P1).done, assignedProgress(board, ticks, null, P1).total], [1, 3]);
    deepEq([assignedProgress(board, ticks, null).done, assignedProgress(board, ticks, null).total], [0, 2], "not counted for anyone else");
  });
});

describe("describeRepeat and formatTime", () => {
  it("plain words", () => {
    eq(describeRepeat({ repeat: "once", on_date: "2026-12-06" }), "This day only");
    eq(describeRepeat({ repeat: "daily" }), "Every day");
    eq(describeRepeat({ repeat: "daily", ends_on: "2026-12-20" }), "Every day until Dec 20");
    eq(describeRepeat({ repeat: "weekly", weekdays: [1, 3, 5] }), "Every Monday, Wednesday and Friday");
    eq(describeRepeat({ repeat: "weekly", weekdays: [2], starts_on: "2026-12-08" }), "Every Tuesday from Dec 8");
    eq(describeRepeat({ repeat: "weekly", weekdays: [6, 7] }), "Every Saturday and Sunday");
    eq(describeRepeat({ repeat: "weekly", weekdays: [1, 2, 3, 4, 5] }), "Every weekday");
    eq(describeRepeat({ repeat: "weekly", weekdays: [1, 2, 3, 4, 5, 6, 7] }), "Every day");
    eq(describeRepeat(null), "");
    eq(joinWords(["a"]), "a");
  });
  it("12-hour times", () => {
    deepEq(["14:30", "00:05", "12:00", "09:00:00", "7:00", null].map(formatTime), ["2:30 PM", "12:05 AM", "12:00 PM", "9:00 AM", "", ""]);
  });
});

describe("snapshotTicks", () => {
  it("credits an assigned manual task ticked under its key, earliest wins, own task tick wins", () => {
    const assigned = [
      { key: A(1), task_id: "wipe-mirror" },
      { key: A(2), task_id: "wipe-mirror" },
      { key: A(3), task_id: "unlock-door" },
      { key: A(4), task_id: null },
    ];
    const ticks = { [A(1)]: "2026-12-07T15:00:00.000Z", [A(2)]: "2026-12-07T14:00:00.000Z", [A(3)]: "2026-12-07T16:00:00.000Z", "unlock-door": "2026-12-07T13:00:00.000Z", [A(4)]: "2026-12-07T13:00:00.000Z" };
    const s = snapshotTicks(ticks, assigned);
    eq(s["wipe-mirror"], "2026-12-07T14:00:00.000Z");
    eq(s["unlock-door"], "2026-12-07T13:00:00.000Z");
    eq(s[A(1)], ticks[A(1)]);
    deepEq(snapshotTicks(null, assigned), {});
  });
});

describe("assignedProgress and restChecklist", () => {
  const a = assignedFor(resolveAssignments(VALID, [
    row(1, { task_id: "unlock-door" }), row(2, { text: "Water the fern" }), row(3, { task_id: "wipe-mirror" }), row(4, { task_id: "wash-towels" }),
  ], "2026-12-01"), ["opening"]);
  it("own ticks and the board's day list, by assignment key", () => {
    const board = {
      day: [{ task_id: A(2), name: "Ana", at: "2026-12-01T14:00:00.000Z" }, { task_id: A(4), name: "Bo", at: "2026-12-01T14:00:00.000Z" }],
      week: [],
    };
    const p = assignedProgress(a, { [A(3)]: "2026-12-01T15:00:00.000Z" }, board);
    deepEq(a.map((x) => x.key), [A(1), A(3), A(4), A(2)]);
    deepEq([p.done, p.total], [3, 4]);
    deepEq(p.open.map((x) => x.key), [A(1)]);
    deepEq(p.rows[3].done, { at: "2026-12-01T14:00:00.000Z", name: "Ana", mine: false });
    deepEq(p.rows[1].done, { at: "2026-12-01T15:00:00.000Z", name: null, mine: true });
  });
  it("empty and junk", () => {
    deepEq(assignedProgress(null, null, null), { done: 0, total: 0, open: [], rows: [] });
  });
  it("restChecklist takes assigned tasks out and drops empty groups", () => {
    const c = checklistFrom(VALID, ["opening"]);
    const list = [row(1, { task_id: "unlock-door" }), row(2, { task_id: "play-music" }), row(3, { task_id: "count-mats" }), row(4, { text: "x" })];
    const rest = restChecklist(c, resolveAssignments(VALID, list, "2026-12-01"));
    deepEq(rest[0].groups[0].tasks.map((t) => t.id), ["be-kind"], "the reminder stays");
    ok(!rest.some((p) => p.groups.some((g) => g.id === "desk-first")), "group emptied and dropped");
    deepEq(rest.map((p) => p.part), ["opening", "shift", "cleaning", "weekly"]);
    deepEq(JSON.stringify(restChecklist(c, [])), JSON.stringify(c));
  });
});

/* ------------------------------------------------------------------ *
 * text segments
 * ------------------------------------------------------------------ */

describe("segments", () => {
  it("plain text is one plain segment; empty gives none", () => {
    deepEq(segments("Just words."), [{ kind: "plain", text: "Just words." }]);
    deepEq(segments(""), []);
    deepEq(segments(null), []);
    deepEq(segments(42), []);
  });
  it("bold", () => {
    deepEq(segments("Do **this** now"), [
      { kind: "plain", text: "Do " }, { kind: "bold", text: "this" }, { kind: "plain", text: " now" },
    ]);
  });
  it("bare emails and https URLs become links, trailing punctuation stays text", () => {
    deepEq(segments("Mail desk@example.org, or see https://example.org/a?b=1."), [
      { kind: "plain", text: "Mail " },
      { kind: "link", text: "desk@example.org", href: "mailto:desk@example.org", bold: false, external: false },
      { kind: "plain", text: ", or see " },
      { kind: "link", text: "https://example.org/a?b=1", href: "https://example.org/a?b=1", bold: false, external: true },
      { kind: "plain", text: "." },
    ]);
  });
  it("a URL in brackets keeps its own brackets only", () => {
    deepEq(segments("(see https://example.org/wiki/A_(b))").map((s) => s.text), ["(see ", "https://example.org/wiki/A_(b)", ")"]);
    deepEq(segments("(https://example.org/x)").map((s) => s.text), ["(", "https://example.org/x", ")"]);
  });
  it("links inside bold are bold links", () => {
    deepEq(segments("**Email desk@example.org**"), [
      { kind: "bold", text: "Email " },
      { kind: "link", text: "desk@example.org", href: "mailto:desk@example.org", bold: true, external: false },
    ]);
  });
  it("http, javascript and data are never links; HTML stays text", () => {
    deepEq(segments("http://example.org javascript:alert(1) <a href=x>hi</a>"), [
      { kind: "plain", text: "http://example.org javascript:alert(1) <a href=x>hi</a>" },
    ]);
    eq(safeUrl("https://user:pw@example.org/"), null);
    eq(safeUrl("https://"), null);
  });
  it("unmatched markers stay literal", () => {
    deepEq(segments("2 ** 3 and ****"), [{ kind: "plain", text: "2 ** 3 and ****" }]);
  });
  it("plain() drops markers", () => {
    eq(plain("Call **Ana** at desk@example.org."), "Call Ana at desk@example.org.");
  });
});

/* ------------------------------------------------------------------ *
 * summary
 * ------------------------------------------------------------------ */

const total = passed + failures.length;
if (failures.length) {
  console.log(`\nFAIL  ${failures.length} of ${total} checks failed\n`);
  for (const f of failures) console.log(`  x ${f}\n`);
  process.exit(1);
} else {
  console.log(`\nPASS  ${passed} of ${total} checks passed\n`);
}
