// Shift Tasks · logic tests.  node src/lib/dashboard/test/shiftTasks.test.mjs
//
// Covers the pure helpers behind the Shift Tasks view: day wording, the facts
// line, days worked out from the assignments, the editor's form, and the
// "Repeating tasks" groups.
//
// PRIVACY: every name, note and task below is invented for this file.

import {
  WEEKDAY_CHOICES,
  WEEKDAY_NAMES,
  changedElsewhere,
  countLine,
  dayCell,
  daysFrom,
  describeChange,
  doneByLine,
  doneIndexFrom,
  doneText,
  factsLine,
  fixedWhen,
  forLabel,
  fixedWhenLine,
  formFrom,
  formProblems,
  formToAssignment,
  isoWeekdayOf,
  libraryIds,
  longDay,
  newOnce,
  progressLine,
  repeatingGroups,
  roomOf,
  rowOf,
  skippedOn,
  switchRepeat,
  tickedOn,
  toggleWeekday,
  weekLabel,
  weekStripPlans,
  weekdayName,
  whoLabel,
} from "../shiftTasks.js";
import { groupLibrary, weekOf } from "../studioOps.js";
import { resolveAssignments, validateAssignment } from "../../opsManual/schema.js";
import { VALID } from "../../opsManual/test/fixture.mjs";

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

const LIB = groupLibrary(VALID);
const A = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const row = (n, fields) => ({
  id: A(n), task_id: null, text: null, shift: null, repeat: "daily", on_date: null, weekdays: null,
  starts_on: null, ends_on: null, skip_dates: [], at_time: null, note: null,
  created_at: `2026-12-01T10:00:00.${String(n).padStart(6, "0")}Z`, ...fields,
});
// 2026-12-06 is a Sunday, 2026-12-07 a Monday.
const ROWS = [
  row(1, { task_id: "unlock-door", at_time: "08:00", note: "by 8" }),
  row(2, { task_id: "wipe-mirror", repeat: "weekly", weekdays: [1, 3, 5], ends_on: "2026-12-20", skip_dates: ["2026-12-07", "2026-11-30"] }),
  row(3, { text: "Water the fern", shift: "closing", repeat: "once", on_date: "2026-12-07" }),
  row(4, { task_id: "gone-task", repeat: "weekly", weekdays: [7] }),
  row(5, { task_id: "wipe-mirror", repeat: "once", on_date: "2026-12-07", at_time: "13:00" }),
  row(6, { text: "Bins out", repeat: "weekly", weekdays: [1, 2, 3, 4, 5, 6, 7] }),
];
// Tasks for one coordinator (invented people).
const ANA = "0000a001-0000-4000-8000-000000000001";
const BETO = "0000a002-0000-4000-8000-000000000002";
const PEOPLE = [{ id: ANA, name: "Test Ana Rivera" }, { id: BETO, name: "Test Beto Mora" }];
const MINE = row(7, { text: "Fold the blankets", employee_id: ANA, employee_name: "Test Ana Rivera", at_time: "09:30" });

describe("days", () => {
  it("ISO weekdays and names", () => {
    eq(isoWeekdayOf("2026-12-07"), 1);
    eq(isoWeekdayOf("2026-12-06"), 7);
    eq(isoWeekdayOf("nope"), 0);
    eq(weekdayName("2026-12-06"), "Sunday");
    eq(weekdayName(""), "");
    eq(WEEKDAY_NAMES.length, 7);
    deepEq(WEEKDAY_CHOICES.map((d) => [d.value, d.short]), [[1, "Mon"], [2, "Tue"], [3, "Wed"], [4, "Thu"], [5, "Fri"], [6, "Sat"], [7, "Sun"]]);
  });
  it("week strip cells", () => {
    deepEq(dayCell("2026-12-06", "2026-12-06"), { date: "2026-12-06", short: "Sun", day: "6", isToday: true });
    eq(dayCell("2026-12-07", "2026-12-06").isToday, false);
  });
  it("week labels", () => {
    eq(weekLabel(weekOf("2026-12-09")), "Dec 7 to 13");
    eq(weekLabel(weekOf("2026-12-02")), "Nov 30 to Dec 6");
    eq(weekLabel(weekOf("2027-01-01")), "Dec 28, 2026 to Jan 3, 2027");
    eq(weekLabel([]), "");
  });
  it("day headings", () => {
    eq(longDay("2026-12-06", "2026-12-06"), "Sunday, Dec 6");
    eq(longDay("2027-01-03", "2026-12-06"), "Sunday, Jan 3, 2027");
    eq(longDay("x"), "");
  });
});

describe("wording", () => {
  it("who, room, fixed parts", () => {
    deepEq([whoLabel("opening"), whoLabel("closing"), whoLabel(null)], ["Opening shift", "Closing shift", "Every shift"]);
    eq(roomOf({ part: "cleaning", group_title: " Red room " }), "Red room");
    eq(roomOf({ part: "shift", group_title: "Desk" }), "");
    deepEq([fixedWhen("opening"), fixedWhen("closing"), fixedWhen("cleaning")], ["opening", "closing", null]);
    ok(/opens/.test(fixedWhenLine("opening")) && /closes/.test(fixedWhenLine("closing")));
    eq(fixedWhenLine("shift"), "");
    deepEq([countLine(0), countLine(1), countLine(4)], ["Nothing assigned yet", "1 task assigned", "4 tasks assigned"]);
    deepEq(libraryIds(LIB).slice(0, 3), ["unlock-door", "play-music", "count-mats"]);
  });
  it("facts line: time, who, repeat, note, done", () => {
    const day = daysFrom(VALID, ROWS, ["2026-12-07"])["2026-12-07"];
    const open = day.find((a) => a.key === A(1));
    eq(factsLine(open, ROWS[0], { date: "2026-12-07", today: "2026-12-07" }), "8:00 AM · Opening shift · Every day · by 8 · Not done yet");
    const fern = day.find((a) => a.key === A(3));
    eq(factsLine(fern, ROWS[2], { date: "2026-12-07", today: "2026-12-06" }), "Closing shift · This day only");
    eq(factsLine({ ...fern, done: { name: "Ana R.", at: "2026-12-07T15:12:00.000Z" } }, ROWS[2], { date: "2026-12-07", today: "2026-12-08" }), "Closing shift · This day only · Done, Ana R. 9:12 AM");
    eq(factsLine(null, ROWS[1]), "Every shift · Every Monday, Wednesday and Friday until Dec 20");
  });
  it("for one coordinator: For <name> after the shift", () => {
    eq(forLabel(null, MINE), "For Test Ana Rivera");
    eq(forLabel({ employee_id: BETO.toUpperCase() }, null, PEOPLE), "For Test Beto Mora", "from the coordinators list");
    eq(forLabel({ employee_id: BETO }, null, []), "For one coordinator");
    eq(forLabel({ employee_id: null }, MINE), "", "the day item wins");
    eq(forLabel(null, ROWS[0], PEOPLE), "");
    const item = daysFrom(VALID, [MINE], ["2026-12-07"])["2026-12-07"][0];
    eq(item.employee_id, ANA);
    eq(factsLine(item, MINE, { date: "2026-12-07", today: "2026-12-06", coordinators: PEOPLE }), "9:30 AM · Every shift · For Test Ana Rivera · Every day");
    eq(factsLine(item, { ...MINE, employee_name: undefined }, { coordinators: PEOPLE }), "9:30 AM · Every shift · For Test Ana Rivera · Every day");
  });
  it("done text and lines", () => {
    eq(doneText({ done: null }, "2026-12-05", "2026-12-06"), "Not done");
    eq(doneText({ done: null }, "2026-12-07", "2026-12-06"), "");
    eq(doneByLine({ name: "Bo", at: "2026-12-07T15:12:00.000Z" }, "2026-12-06"), "Done, Bo Mon 9:12 AM");
    eq(doneByLine(null, "2026-12-06"), "");
    const items = [{ done: { at: "x" } }, { done: null }];
    deepEq([progressLine(items, "2026-12-06", "2026-12-06"), progressLine(items, "2026-12-05", "2026-12-06"), progressLine(items, "2026-12-07", "2026-12-06"), progressLine([], "2026-12-06", "2026-12-06")],
      ["1 of 2 done so far today", "1 of 2 were done", "", ""]);
  });
});

describe("days from the assignments", () => {
  const dates = ["2026-12-06", "2026-12-07", "2026-12-09"];
  const index = doneIndexFrom({ "2026-12-07": [{ key: A(5), done: { name: "Ana R.", at: "2026-12-07T19:00:00.000Z" } }, { key: A(1), done: null }], junk: "x" });
  const days = daysFrom(VALID, ROWS, dates, index);
  it("same lists as the resolver, with done", () => {
    for (const d of dates) deepEq(days[d].map((a) => a.key), resolveAssignments(VALID, ROWS, d).map((a) => a.key), d);
    deepEq(days["2026-12-07"].map((a) => a.key), [A(1), A(5), A(6), A(3)], "skipped Monday leaves the weekly task out");
    deepEq(days["2026-12-09"].map((a) => a.key), [A(1), A(2), A(6)]);
    eq(days["2026-12-07"][1].done.name, "Ana R.");
    eq(days["2026-12-07"][0].done, null);
  });
  it("week strip and ticked tasks", () => {
    deepEq(Object.keys(weekStripPlans(days)), dates);
    eq(weekStripPlans(days)["2026-12-07"].assigned.length, 4);
    const t = tickedOn(days["2026-12-09"]);
    deepEq([...t.keys()], ["unlock-door", "wipe-mirror"]);
    eq(t.get("wipe-mirror")[0].key, A(2));
  });
  it("skipped repeating tasks of a task on a day", () => {
    deepEq(skippedOn(ROWS, "wipe-mirror", "2026-12-07").map((a) => a.id), [A(2)]);
    deepEq(skippedOn(ROWS, "wipe-mirror", "2026-12-09"), []);
    deepEq(skippedOn(ROWS, "wipe-mirror", "2026-11-30").map((a) => a.id), [A(2)], "a past skip still counts");
    eq(rowOf(ROWS, A(3)).text, "Water the fern");
    eq(rowOf(ROWS, "nope"), null);
  });
});

describe("the editor", () => {
  it("newOnce is valid for the server", () => {
    const m = newOnce({ task_id: "wipe-mirror" }, "2026-12-07");
    ok(validateAssignment(m, VALID).ok);
    const c = newOnce({ text: "  Fern  " }, "2026-12-07");
    deepEq([c.text, c.repeat, c.on_date, c.shift], ["Fern", "once", "2026-12-07", null]);
    ok(validateAssignment(c).ok);
  });
  it("form round trip keeps the assignment", () => {
    for (const r of ROWS) {
      const back = formToAssignment(formFrom(r));
      const v = validateAssignment(back);
      ok(v.ok, JSON.stringify(v.errors));
      const { created_at, ...stored } = r;
      deepEq(v.assignment, validateAssignment(stored).assignment, r.id);
    }
  });
  it("the person goes through the form, and Any coordinator is null", () => {
    const f = formFrom({ ...MINE, employee_id: ANA.toUpperCase() });
    eq(f.employee_id, ANA);
    const back = formToAssignment(f);
    eq(back.employee_id, ANA);
    ok(validateAssignment(back).ok);
    eq(formToAssignment({ ...f, employee_id: "" }).employee_id, null);
    eq(formFrom(ROWS[0]).employee_id, "");
    eq(formToAssignment(formFrom(ROWS[0])).employee_id, null);
    eq(newOnce({ text: "x" }, "2026-12-07").employee_id, null);
  });
  it("switching repeat keeps the day in view", () => {
    let f = formFrom(ROWS[2]);
    f = switchRepeat(f, "weekly", "2026-12-09");
    deepEq(f.weekdays, [3]);
    f = toggleWeekday(toggleWeekday(f, 1, true), 3, false);
    deepEq(f.weekdays, [1]);
    const weekly = formToAssignment(f);
    deepEq([weekly.repeat, weekly.on_date, weekly.weekdays], ["weekly", null, [1]]);
    f = switchRepeat(f, "once", "2026-12-10");
    deepEq([f.on_date, formToAssignment(f).weekdays, formToAssignment(f).skip_dates], ["2026-12-10", null, []]);
    f = switchRepeat(formFrom(ROWS[1]), "weekly", "2026-12-10");
    deepEq(f.weekdays, [1, 3, 5], "ticked days are kept");
    const daily = formToAssignment(switchRepeat(formFrom(ROWS[1]), "daily", "2026-12-10"));
    deepEq([daily.weekdays, daily.ends_on, daily.skip_dates], [null, "2026-12-20", ["2026-12-07", "2026-11-30"]]);
  });
  it("problems in plain words", () => {
    deepEq(formProblems(formFrom(ROWS[0])), {});
    const f = { ...formFrom(row(9, { text: "x" })), text: " ", note: "n".repeat(81), repeat: "weekly", weekdays: [], starts_on: "2026-12-09", ends_on: "2026-12-08" };
    deepEq(Object.keys(formProblems(f)).sort(), ["ends_on", "note", "text", "weekdays"]);
    ok(/Write the task/.test(formProblems(f).text));
    ok(/80 characters/.test(formProblems(f).note));
    eq(formProblems({ ...formFrom(ROWS[2]), on_date: "" }).on_date, "This task needs a day.");
    eq(formProblems({ ...formFrom(ROWS[2]), text: "y".repeat(201) }).text, "Keep the task under 200 characters. It has 201.");
  });
});

describe("repeating tasks", () => {
  const groups = repeatingGroups(ROWS, VALID, "2026-12-01");
  it("every day first, then weekly patterns in weekday order", () => {
    deepEq(groups.map((g) => g.label), ["Every day", "Every Monday, Wednesday and Friday", "Every Sunday"]);
    deepEq(groups[0].items.map((i) => i.row.id), [A(1), A(6)], "seven weekdays count as every day");
  });
  it("items carry title, room, facts, future skips and gone", () => {
    const wipe = groups[1].items[0];
    deepEq([wipe.title, wipe.room, wipe.when, wipe.skips, wipe.gone], ["Wipe the mirror", "Red room", null, ["2026-12-07"], false]);
    eq(wipe.facts, "Every shift · Every Monday, Wednesday and Friday until Dec 20");
    const open = groups[0].items[0];
    deepEq([open.when, open.facts], ["opening", "8:00 AM · Opening shift · Every day · by 8"]);
    deepEq([groups[2].items[0].gone, groups[2].items[0].title], [true, ""]);
    deepEq([groups[0].items[1].title, groups[0].items[1].part], ["Bins out", "assigned"]);
  });
  it("nothing repeating is no groups", () => deepEq(repeatingGroups([ROWS[2]], VALID), []));
  it("a task for one coordinator says so", () => {
    eq(repeatingGroups([MINE], VALID, "2026-12-01", PEOPLE)[0].items[0].facts, "9:30 AM · Every shift · For Test Ana Rivera · Every day");
  });
});

describe("changedElsewhere", () => {
  const row = (id, at) => ({ id, updated_at: at });
  const before = [row("a", "2026-12-02T15:00:00.1+00:00"), row("b", "2026-12-02T15:00:00.2+00:00"), row("c", "2026-12-02T15:00:00.3+00:00"), row("tmp-1", null)];
  it("nothing moved is nothing", () => deepEq([...changedElsewhere(before, before.slice(0, 3).concat(row("tmp-1", null)))], []));
  it("a new stamp or a missing row counts; a row still saving and a new row do not", () => {
    const after = [row("a", "2026-12-02T15:00:00.1+00:00"), row("b", "2026-12-02T15:00:09.9+00:00"), row("d", "2026-12-02T15:00:10+00:00")];
    deepEq([...changedElsewhere(before, after)].sort(), ["b", "c"]);
  });
  it("junk in is nothing out", () => {
    deepEq([...changedElsewhere(null, undefined)], []);
    deepEq([...changedElsewhere([null, {}, row("a", "x")], "junk")], ["a"]);
  });
});

describe("describeChange", () => {
  const T = "2026-12-07";
  const base = {
    id: A(1), task_id: null, text: "Fold the towels", shift: null, repeat: "daily", on_date: null, weekdays: null,
    starts_on: null, ends_on: null, skip_dates: [], at_time: "08:00", note: null, employee_id: null, employee_name: null,
    created_at: "2026-12-01T10:00:00.000001Z",
  };
  const entry = (fields) => ({ id: 5, at: "2026-12-07T15:12:00.000Z", by: "Test Ana Rivera", via: "web", action: "changed", title: "Fold the towels", dates: [], before: base, after: base, ...fields });
  const lines = (after, opts = {}) => describeChange(entry({ after: { ...base, ...after } }), { today: T, ...opts }).details;
  it("who, where and when", () => {
    const d = describeChange(entry({}), { today: T });
    deepEq([d.who, d.verb, d.title, d.when, d.where], ["Test Ana Rivera", "changed", "Fold the towels", "Mon, Dec 7, 9:12 AM", "on the website"]);
    deepEq([describeChange(entry({ by: null, via: "system" })).who, describeChange(entry({ by: null, via: "system" })).where], ["An automatic update", "by a script"]);
    deepEq([describeChange(entry({ by: "  ", via: "kiosk" })).who, describeChange(entry({ via: "kiosk" })).where], ["Someone", "on the iPad"]);
    eq(describeChange(entry({ via: "other" })).where, "");
    eq(describeChange(entry({ at: "2027-01-02T15:00:00.000Z" }), { today: T }).when, "Sat, Jan 2, 2027, 9:00 AM");
  });
  it("added and removed give one facts line", () => {
    const add = describeChange(entry({ action: "added", before: null, after: { ...base, note: "both shelves", employee_id: ANA, employee_name: "Test Ana Rivera" } }), { today: T });
    deepEq([add.sentence, add.details], ["Test Ana Rivera added Fold the towels", ["8:00 AM · Every shift · For Test Ana Rivera · Every day · both shelves"]]);
    const once = describeChange(entry({ action: "added", before: null, after: { ...base, task_id: "unlock-door", text: null, repeat: "once", on_date: "2026-12-08", at_time: null } }), { today: T, doc: VALID });
    deepEq(once.details, ["Tue, Dec 8 · Opening shift"], "the day, and the shift the manual fixes");
    const gone = describeChange(entry({ action: "removed", before: { ...base, repeat: "weekly", weekdays: [1, 5] }, after: null }), { today: T });
    deepEq([gone.verb, gone.details], ["removed", ["8:00 AM · Every shift · Every Monday and Friday"]]);
  });
  it("skipped and unskipped name the dates", () => {
    const s = describeChange(entry({ action: "skipped", dates: ["2026-12-08", "2026-12-07"] }), { today: T });
    deepEq([s.verb, s.rest, s.sentence, s.details], ["took", "off for Tue, Dec 8 and Mon, Dec 7", "Test Ana Rivera took Fold the towels off for Tue, Dec 8 and Mon, Dec 7", []]);
    eq(describeChange(entry({ action: "unskipped", dates: ["2026-12-09"] }), { today: T }).sentence, "Test Ana Rivera put Fold the towels back for Wed, Dec 9");
    eq(describeChange(entry({ action: "skipped", dates: "junk" })).rest, "off for a day");
  });
  it("changed: one line per field, in words", () => {
    deepEq(lines({ at_time: "09:30" }), ["Time: 8:00 AM, now 9:30 AM"]);
    deepEq(lines({ at_time: null }), ["Time: 8:00 AM, now no time"]);
    deepEq(lines({ employee_id: ANA, employee_name: "Test Ana Rivera" }), ["For: anyone on shift, now Test Ana Rivera"]);
    deepEq(lines({ employee_id: BETO }, { coordinators: PEOPLE }), ["For: anyone on shift, now Test Beto Mora"], "the name from the coordinators list");
    deepEq(lines({ employee_id: BETO }), ["For: anyone on shift, now one coordinator"]);
    deepEq(lines({ note: "both shelves" }), ["Note: added"]);
    deepEq(describeChange(entry({ before: { ...base, note: "a" }, after: { ...base, note: "b" } })).details, ["Note: changed"]);
    deepEq(describeChange(entry({ before: { ...base, note: "a" }, after: base })).details, ["Note: removed"]);
    deepEq(lines({ repeat: "weekly", weekdays: [1, 5] }), ["Repeats: every day, now every Monday and Friday"]);
    deepEq(lines({ ends_on: "2026-12-20" }), ["Repeats: every day, now every day until Dec 20"]);
    deepEq(lines({ repeat: "once", on_date: "2026-12-08" }), ["Repeats: every day, now only on Tue, Dec 8"]);
    deepEq(describeChange(entry({ before: { ...base, repeat: "once", on_date: "2026-12-08" }, after: { ...base, repeat: "once", on_date: "2026-12-09" } }), { today: T }).details, ["Day: Tue, Dec 8, now Wed, Dec 9"]);
    deepEq(lines({ shift: "opening" }), ["Shift: every shift, now opening"]);
    deepEq(lines({ text: "Fold all the towels" }), ["Task: Fold the towels, now Fold all the towels"]);
    deepEq(lines({ text: null, task_id: "unlock-door" }, { doc: VALID }), ["Task: Fold the towels, now Unlock the door"]);
    deepEq(lines({ text: null, task_id: "unlock-door" }), ["Task: Fold the towels, now a task from the manual"]);
    deepEq(lines({ skip_dates: ["2026-12-08"], at_time: "09:00" }), ["Time: 8:00 AM, now 9:00 AM", "Taken off: Tue, Dec 8"]);
    const many = lines({ shift: "closing", at_time: "21:00", note: "n", repeat: "weekly", weekdays: [3] });
    deepEq(many, ["Shift: every shift, now closing", "Repeats: every day, now every Wednesday", "Time: 8:00 AM, now 9:00 PM", "Note: added"]);
  });
  it("never prints ids, field names or raw values", () => {
    const d = describeChange(entry({ after: { ...base, at_time: "09:30", employee_id: ANA, employee_name: "Test Ana Rivera", note: "secret words" } }), { today: T });
    const text = JSON.stringify(d);
    ok(!/at_time|employee_id|0000a001|secret words|\{/.test(d.details.join(" ")), text);
  });
  it("malformed input does not throw", () => {
    for (const bad of [null, undefined, "x", 5, [], {}, { action: "exploded" }, { action: "changed", before: "x", after: [1] }, { action: "added", after: null }, { action: "removed", before: 5 }]) {
      const d = describeChange(bad, { today: T, coordinators: "junk", doc: "junk" });
      ok(typeof d.sentence === "string" && Array.isArray(d.details), JSON.stringify(bad));
    }
    const d = describeChange({}, {});
    deepEq([d.who, d.verb, d.title, d.details, d.when, d.where], ["Someone", "changed", "a task", [], "", ""]);
    eq(describeChange({ action: "changed", title: "", before: { text: "Old" }, after: { text: "**New** one" } }).title, "New one", "title from the row, as plain text");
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
