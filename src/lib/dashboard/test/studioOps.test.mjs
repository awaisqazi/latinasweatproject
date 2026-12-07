// Shift Checklists · logic tests.  node src/lib/dashboard/test/studioOps.test.mjs
//
// Covers the pure helpers behind the dashboard view (shift labels, run status,
// table text, stats, snapshot grouping, Chicago time) and the data calls
// against a small fake client.
//
// PRIVACY: every name, note and task below is invented for this file.

import {
  addDays,
  chicagoDate,
  compareRunsNewestFirst,
  deleteRun,
  doneLine,
  doneText,
  formatDateTime,
  formatDay,
  formatTime,
  groupSnapshot,
  loadRuns,
  loadSnapshot,
  notesText,
  onlyNotDone,
  runStatus,
  shiftLabel,
  sinceDateFor,
  staffNotes,
  statusText,
  summarize,
  tableRow,
  tickedCount,
  tickedSoFar,
  RUN_COLUMNS,
  deleteAssignment,
  groupLibrary,
  loadAssignments,
  loadFollowthrough,
  loadManual,
  saveAssignment,
  skipAssignment,
  whenLabel,
  summariseFollowthrough,
  weekOf,
  assignedOf,
  assignedText,
  clockText,
  coordinatorText,
  followAssignedText,
  followStatusText,
  followthroughKey,
  loadRun,
  shiftsFor,
  sourceText,
  HISTORY_PAGE,
  loadEditors,
  loadHistory,
  setEditor,
} from "../studioOps.js";
import { VALID } from "../../opsManual/test/fixture.mjs";

/* ------------------------------------------------------------------ *
 * tiny test harness (same shape as timeclock.test.mjs)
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
 * invented fixtures (Dec 2026 is CST, UTC-6)
 * ------------------------------------------------------------------ */

const NOW = new Date("2026-12-02T18:00:00.000Z"); // Wed Dec 2, 12:00 PM Chicago
const TODAY = "2026-12-02";

const submittedRun = {
  id: "r1",
  shift_date: "2026-12-01",
  coordinator_name: "Rosa Testwell",
  parts: ["opening", "closing"],
  ticks: { a: "2026-12-01T15:12:00.000Z" },
  handoff_note: "Mats are stacked by the door.",
  staff_note: "The back light flickers.",
  started_at: "2026-12-01T14:00:00.000Z",
  updated_at: "2026-12-02T03:14:00.000Z",
  submitted_at: "2026-12-02T03:14:00.000Z", // Tue Dec 1, 9:14 PM Chicago
  done_count: 48,
  task_count: 62,
};

const lateSubmit = { ...submittedRun, id: "r2", submitted_at: "2026-12-02T06:10:00.000Z" }; // Wed 12:10 AM

const inProgress = {
  id: "r3",
  shift_date: "2026-12-02",
  coordinator_name: "Dee Example",
  parts: [],
  ticks: { a: "2026-12-02T15:00:00.000Z", b: "2026-12-02T15:01:00.000Z", c: null },
  handoff_note: "",
  staff_note: "   ",
  started_at: "2026-12-02T14:00:00.000Z",
  updated_at: "2026-12-02T15:01:00.000Z",
  submitted_at: null,
  done_count: null,
  task_count: null,
};

const abandoned = { ...inProgress, id: "r4", shift_date: "2026-11-30", started_at: "2026-11-30T14:00:00.000Z", updated_at: "2026-11-30T15:00:00.000Z", staff_note: "Ran out of time." };

/* ------------------------------------------------------------------ *
 * tests
 * ------------------------------------------------------------------ */

describe("shiftLabel", () => {
  it("names every shift", () => {
    eq(shiftLabel(["opening"]), "Opening");
    eq(shiftLabel(["closing"]), "Closing");
    eq(shiftLabel(["opening", "closing"]), "Opening and closing");
    eq(shiftLabel(["closing", "opening"]), "Opening and closing");
    eq(shiftLabel([]), "Mid-day");
    eq(shiftLabel(null), "Mid-day");
  });
});

describe("runStatus and statusText", () => {
  it("submitted wins", () => eq(runStatus(submittedRun, NOW), "submitted"));
  it("in progress under 20 hours", () => eq(runStatus(inProgress, NOW), "in-progress"));
  it("not submitted after 20 hours", () => eq(runStatus(abandoned, NOW), "not-submitted"));
  it("exactly 20 hours is not in progress", () => {
    eq(runStatus({ started_at: "2026-12-01T22:00:00.000Z" }, NOW), "not-submitted");
    eq(runStatus({ started_at: "2026-12-01T22:00:01.000Z" }, NOW), "in-progress");
  });
  it("a missing start is not submitted", () => eq(runStatus({}, NOW), "not-submitted"));
  it("submitted time in Chicago", () => eq(statusText(submittedRun, NOW, TODAY), "Submitted 9:14 PM"));
  it("adds the day when submitted after midnight", () => eq(statusText(lateSubmit, NOW, TODAY), "Submitted Wed, Dec 2, 12:10 AM"));
  it("plain words for the other two", () => {
    eq(statusText(inProgress, NOW), "In progress");
    eq(statusText(abandoned, NOW), "Not submitted");
  });
});

describe("table text", () => {
  it("done counts", () => {
    eq(doneText(submittedRun), "48 of 62");
    eq(doneText(inProgress), "2 ticked");
    eq(doneText({ ticks: null }), "0 ticked");
  });
  it("tickedCount ignores empty values and non-objects", () => {
    eq(tickedCount({ a: "x", b: null, c: "" }), 1);
    eq(tickedCount([]), 0);
    eq(tickedCount("nope"), 0);
  });
  it("notes words", () => {
    eq(notesText(submittedRun), "Both");
    eq(notesText({ staff_note: "x" }), "Staff");
    eq(notesText({ handoff_note: "x", staff_note: " " }), "Next shift");
    eq(notesText(inProgress), "");
  });
  it("tableRow is plain strings", () => {
    const row = tableRow(submittedRun, NOW, TODAY);
    deepEq(
      [row.id, row.date, row.coordinator, row.shift, row.done, row.notes, row.status],
      ["r1", "Tue, Dec 1", "Rosa Testwell", "Opening and closing", "48 of 62", "Both", "Submitted 9:14 PM"],
    );
    eq(row.run, submittedRun);
  });
  it("newest first by date then start", () => {
    const sorted = [abandoned, submittedRun, inProgress, { ...inProgress, id: "r5", started_at: "2026-12-02T16:00:00.000Z" }]
      .sort(compareRunsNewestFirst)
      .map((r) => r.id);
    deepEq(sorted, ["r5", "r3", "r1", "r4"]);
  });
});

describe("summarize and staffNotes", () => {
  it("counts the four stats", () => {
    const runs = [submittedRun, { ...submittedRun, id: "r6", staff_note: null }, { ...submittedRun, id: "r7", shift_date: "2026-11-29" }, inProgress, abandoned];
    deepEq(summarize(runs, { days: 30 }), { submitted: 3, daysWithSubmitted: 2, days: 30, staffNotes: 3, notSubmitted: 2 });
  });
  it("empty is all zero", () => deepEq(summarize([], { days: 7 }), { submitted: 0, daysWithSubmitted: 0, days: 7, staffNotes: 0, notSubmitted: 0 }));
  it("staff notes newest first, blank notes left out", () => {
    deepEq(staffNotes([submittedRun, inProgress, abandoned, lateSubmit]).map((r) => r.id), ["r2", "r1", "r4"]);
  });
});

describe("Chicago time", () => {
  it("formats times and days", () => {
    eq(formatTime("2026-12-01T15:12:00.000Z"), "9:12 AM");
    eq(chicagoDate("2026-12-02T05:59:00.000Z"), "2026-12-01");
    eq(chicagoDate("2026-12-02T06:00:00.000Z"), "2026-12-02");
    eq(formatDay("2026-12-01", TODAY), "Tue, Dec 1");
    eq(formatDay("2025-12-30", TODAY), "Tue, Dec 30, 2025");
    eq(formatDateTime("2026-12-01T15:12:00.000Z", TODAY), "Tue, Dec 1, 9:12 AM");
  });
  it("summer is CDT", () => eq(formatTime("2026-07-01T14:12:00.000Z"), "9:12 AM"));
  it("bad input gives empty strings", () => {
    eq(formatTime("nope"), "");
    eq(formatDay("12/01/2026"), "");
    eq(chicagoDate(null), "");
  });
  it("adds days across months and years", () => {
    eq(addDays("2026-12-31", 1), "2027-01-01");
    eq(addDays("2026-03-01", -1), "2026-02-28");
  });
  it("range start includes today", () => {
    eq(sinceDateFor(30, NOW), "2026-11-03");
    eq(sinceDateFor(7, NOW), "2026-11-26");
    eq(sinceDateFor(1, NOW), TODAY);
  });
});

const SNAPSHOT = [
  { part: "opening", group_id: "g-open", group_title: "Front door", task_id: "t1", text: "Unlock the front", lead: false, done_at: "2026-12-01T14:05:00.000Z", done_by: null },
  { part: "opening", group_id: "g-open", group_title: "Front door", task_id: "t2", text: "Lights on", lead: true, done_at: null, done_by: null },
  { part: "weekly", group_id: "g-week", group_title: "Deep clean", task_id: "t3", text: "Wipe the mirrors", lead: false, done_at: "2026-11-30T15:12:00.000Z", done_by: "Ana Sample" },
  { part: "shift", group_id: "g-desk", group_title: "Desk", task_id: "t4", text: "Greet people", lead: false, done_at: "2026-12-01T16:00:00.000Z", done_by: null },
  { part: "cleaning", group_id: "g-room", group_title: "Room A", task_id: "t5", text: "Sweep", lead: false, done_at: "2026-12-01T15:12:00.000Z", done_by: "Ana Sample" },
  { part: "shift", group_id: "g-floor", group_title: "Floor", task_id: "t6", text: "Check the mats", lead: false, done_at: null, done_by: null },
  null,
  "junk",
];

describe("groupSnapshot", () => {
  const grouped = groupSnapshot(SNAPSHOT);
  it("parts in contract order with labels", () => {
    deepEq(grouped.map((p) => p.part), ["opening", "shift", "cleaning", "weekly"]);
    deepEq(grouped.map((p) => p.label), ["Opening", "During your shift", "Maintenance", "This week"]);
  });
  it("groups in snapshot order with counts", () => {
    const shift = grouped[1];
    deepEq(shift.groups.map((g) => [g.id, g.title, g.done, g.total]), [["g-desk", "Desk", 1, 1], ["g-floor", "Floor", 0, 1]]);
    deepEq([shift.done, shift.total], [1, 2]);
    deepEq([grouped[0].done, grouped[0].total], [1, 2]);
  });
  it("the weekly group keeps the manual's own title", () => eq(grouped[3].groups[0].title, "Deep clean"));
  it("marks tasks done", () => deepEq(grouped[0].groups[0].tasks.map((t) => t.done), [true, false]));
  it("unknown parts go last, missing titles get a plain one", () => {
    const g = groupSnapshot([{ part: "mystery", task_id: "x", text: "X" }, { part: "closing", group_id: "c", group_title: "", task_id: "y", text: "Y" }]);
    deepEq(g.map((p) => [p.part, p.label]), [["closing", "Closing"], ["mystery", "Other tasks"]]);
    eq(g[0].groups[0].title, "Tasks");
  });
  it("null or non-array is empty", () => {
    deepEq(groupSnapshot(null), []);
    deepEq(groupSnapshot({}), []);
  });
  it("onlyNotDone drops done tasks and empty groups and parts, keeps counts", () => {
    const left = onlyNotDone(grouped);
    deepEq(left.map((p) => p.part), ["opening", "shift"]);
    deepEq(left[0].groups[0].tasks.map((t) => t.task_id), ["t2"]);
    deepEq(left[1].groups.map((g) => g.id), ["g-floor"]);
    deepEq([left[0].done, left[0].total], [1, 2]);
  });
});

describe("doneLine", () => {
  it("own tick is a time", () => eq(doneLine(SNAPSHOT[0], "2026-12-01"), "8:05 AM"));
  it("someone else's tick names them", () => eq(doneLine(SNAPSHOT[4], "2026-12-01"), "by Ana Sample, 9:12 AM"));
  it("another day adds the weekday", () => eq(doneLine(SNAPSHOT[2], "2026-12-01"), "by Ana Sample, Mon 9:12 AM"));
  it("not done", () => eq(doneLine(SNAPSHOT[1], "2026-12-01"), "Not done"));
});

/* ------------------------------------------------------------------ *
 * data calls against a fake client
 * ------------------------------------------------------------------ */

function fakeClient(answer) {
  const calls = [];
  const builder = {
    select(cols) { calls.push(["select", cols]); return builder; },
    eq(col, val) { calls.push(["eq", col, val]); return builder; },
    gte(col, val) { calls.push(["gte", col, val]); return builder; },
    order(col, opts) { calls.push(["order", col, opts?.ascending]); return builder; },
    delete() { calls.push(["delete"]); return builder; },
    maybeSingle() { calls.push(["maybeSingle"]); return builder; },
    then(resolve, reject) {
      if (answer === "throw") return Promise.reject(new Error("offline")).then(resolve, reject);
      return Promise.resolve(answer).then(resolve, reject);
    },
  };
  return { calls, from(table) { calls.push(["from", table]); return builder; } };
}

describe("data calls", () => {
  it("loadRuns asks for the listed columns, the slug and the range, newest first", async () => {
    const client = fakeClient({ data: [submittedRun], error: null });
    const res = await loadRuns(client, { slug: "studio", sinceDate: "2026-11-03" });
    deepEq(client.calls, [
      ["from", "studio_ops_runs"],
      ["select", RUN_COLUMNS],
      ["eq", "slug", "studio"],
      ["gte", "shift_date", "2026-11-03"],
      ["order", "shift_date", false],
      ["order", "started_at", false],
    ]);
    ok(!RUN_COLUMNS.includes("snapshot"), "the list never reads snapshots");
    ok(!RUN_COLUMNS.includes("*"), "explicit columns");
    for (const col of ["employee_id", "punch_id", "employee_name", "source", "skip_note", "assigned_count", "assigned_done"]) {
      ok(RUN_COLUMNS.split(", ").includes(col), col);
    }
    ok(!RUN_COLUMNS.split(", ").includes("assigned"), "the assigned record is read with the snapshot");
    eq(res.rows.length, 1);
    eq(res.error, null);
  });
  it("loadRuns turns errors and throws into a sentence", async () => {
    const a = await loadRuns(fakeClient({ data: null, error: { message: "JWT expired" } }), { slug: "studio" });
    eq(a.rows.length, 0);
    ok(/Could not load/.test(a.error));
    const b = await loadRuns(fakeClient("throw"), { slug: "studio" });
    ok(/Could not load/.test(b.error));
    const c = await loadRuns(null, { slug: "studio" });
    ok(/Could not load/.test(c.error));
  });
  it("loadSnapshot reads one row", async () => {
    const client = fakeClient({ data: { id: "r1", snapshot: SNAPSHOT.slice(0, 2) }, error: null });
    const res = await loadSnapshot(client, "r1");
    deepEq(client.calls.map((c) => c[0]), ["from", "select", "eq", "maybeSingle"]);
    eq(client.calls[1][1], "id, snapshot, assigned");
    eq(res.snapshot.length, 2);
    eq(res.assigned, null);
    eq((await loadSnapshot(fakeClient({ data: null, error: null }), "r1")).snapshot, null);
    ok(/Could not load/.test((await loadSnapshot(fakeClient("throw"), "r1")).error));
  });
  it("deleteRun needs a removed row", async () => {
    const client = fakeClient({ data: [{ id: "r1" }], error: null });
    eq((await deleteRun(client, "r1")).error, null);
    deepEq(client.calls, [["from", "studio_ops_runs"], ["delete"], ["eq", "id", "r1"], ["select", "id"]]);
    ok(/not deleted/.test((await deleteRun(fakeClient({ data: [], error: null }), "r1")).error));
    ok(/Could not delete/.test((await deleteRun(fakeClient({ data: null, error: { message: "x" } }), "r1")).error));
    ok(/Could not delete/.test((await deleteRun(fakeClient("throw"), "r1")).error));
  });
});

/* ------------------------------------------------------------------ *
 * plans and follow-through
 * ------------------------------------------------------------------ */

function rpcClient(answer) {
  const calls = [];
  return {
    calls,
    rpc(name, args) {
      calls.push([name, args]);
      if (answer === "throw") return Promise.reject(new Error("offline"));
      return Promise.resolve(typeof answer === "function" ? answer(name, args) : answer);
    },
  };
}

describe("assignment calls", () => {
  const A1 = "00000000-0000-4000-8000-000000000001";
  it("loadAssignments sends slug and range and keeps the lists", async () => {
    const answer = { ok: true, today: "2026-12-02", assignments: [{ id: A1 }], days: { "2026-12-02": [{ key: A1, done: null }], "2026-12-03": "junk" } };
    const client = rpcClient({ data: answer, error: null });
    const res = await loadAssignments(client, { slug: "studio", from: "2026-12-02", to: "2026-12-03" });
    deepEq(client.calls, [["studio_ops_assign_list", { p_slug: "studio", p_from: "2026-12-02", p_to: "2026-12-03" }]]);
    deepEq(res, { today: "2026-12-02", assignments: [{ id: A1 }], days: { "2026-12-02": [{ key: A1, done: null }], "2026-12-03": [] }, coordinators: [], error: null });
    deepEq(await loadAssignments(rpcClient({ data: { ok: true }, error: null })), { today: "", assignments: [], days: {}, coordinators: [], error: null });
    const people = [{ id: A1, name: "Test Ana Rivera" }, { id: 5, name: "x" }, null, { id: A1 }];
    deepEq((await loadAssignments(rpcClient({ data: { ok: true, coordinators: people }, error: null }))).coordinators, [{ id: A1, name: "Test Ana Rivera" }], "only well-formed entries");
    eq((await loadAssignments(rpcClient({ data: { ok: false, reason: "forbidden" }, error: null }))).coordinators.length, 0);
  });
  it("save, delete and skip send their arguments", async () => {
    const assignment = { id: A1, text: "Fern", repeat: "daily" };
    const client = rpcClient({ data: { ok: true, assignment }, error: null });
    deepEq(await saveAssignment(client, { slug: "studio", assignment: { text: "Fern", repeat: "daily" } }), { assignment, error: null });
    deepEq(await skipAssignment(client, { slug: "studio", id: A1, date: "2026-12-02" }), { assignment, error: null });
    await skipAssignment(client, { slug: "studio", id: A1, date: "2026-12-02", skip: false });
    deepEq(await deleteAssignment(client, { slug: "studio", id: A1 }), { error: null });
    deepEq(client.calls, [
      ["studio_ops_assign_save", { p_slug: "studio", p_assignment: { text: "Fern", repeat: "daily" } }],
      ["studio_ops_assign_skip", { p_slug: "studio", p_id: A1, p_date: "2026-12-02", p_skip: true }],
      ["studio_ops_assign_skip", { p_slug: "studio", p_id: A1, p_date: "2026-12-02", p_skip: false }],
      ["studio_ops_assign_delete", { p_slug: "studio", p_id: A1 }],
    ]);
  });
  it("a save sends the stamp of the row it loaded, and only then", async () => {
    const assignment = { id: A1, text: "Fern", repeat: "daily", updated_at: "2026-12-02T15:00:00.123456+00:00" };
    const client = rpcClient({ data: { ok: true, assignment }, error: null });
    const sent = { id: A1, text: "Fern", repeat: "daily" };
    await saveAssignment(client, { slug: "studio", assignment: sent, ifUpdatedAt: "2026-12-02T14:00:00.5+00:00" });
    await saveAssignment(client, { slug: "studio", assignment: sent, ifUpdatedAt: null });
    await saveAssignment(client, { slug: "studio", assignment: sent, ifUpdatedAt: "" });
    await saveAssignment(client, { slug: "studio", ifUpdatedAt: "2026-12-02T14:00:00.5+00:00" });
    deepEq(client.calls, [
      ["studio_ops_assign_save", { p_slug: "studio", p_assignment: { ...sent, if_updated_at: "2026-12-02T14:00:00.5+00:00" } }],
      ["studio_ops_assign_save", { p_slug: "studio", p_assignment: sent }],
      ["studio_ops_assign_save", { p_slug: "studio", p_assignment: sent }],
      ["studio_ops_assign_save", { p_slug: "studio", p_assignment: null }],
    ]);
    deepEq(Object.keys(sent), ["id", "text", "repeat"], "the caller's object is left alone");
    const changed = await saveAssignment(rpcClient({ data: { ok: false, reason: "changed", assignment }, error: null }), { assignment: sent, ifUpdatedAt: "x" });
    deepEq([changed.assignment, changed.reason, /front desk iPad or in another window/.test(changed.error)], [null, "changed", true]);
  });
  it("reasons become sentences, and the reason is kept", async () => {
    const said = async (reason, fn) => fn(rpcClient({ data: { ok: false, reason }, error: null }));
    const f = await said("forbidden", (c) => loadAssignments(c, { from: "a", to: "b" }));
    ok(/does not have access/.test(f.error));
    eq(f.reason, "forbidden");
    ok(/not set up/.test((await said("no-manual", (c) => saveAssignment(c, {}))).error));
    ok(/80 characters/.test((await said("bad-assignment", (c) => saveAssignment(c, {}))).error));
    ok(/no longer in the operations manual/.test((await said("bad-task", (c) => saveAssignment(c, {}))).error));
    ok(/removed in the meantime/.test((await said("not-found", (c) => skipAssignment(c, {}))).error));
    ok(/300 assigned tasks/.test((await said("too-many", (c) => saveAssignment(c, {}))).error));
    const be = await said("bad-employee", (c) => saveAssignment(c, {}));
    deepEq([/no longer a coordinator/.test(be.error), be.reason], [true, "bad-employee"]);
    ok(/62 days/.test((await said("bad-range", (c) => loadAssignments(c, {}))).error));
    ok(/120 days/.test((await said("bad-range", (c) => loadFollowthrough(c, { from: "a", to: "b" }))).error));
    ok(/Could not remove/.test((await said("weird", (c) => deleteAssignment(c, {}))).error));
  });
  it("network trouble never throws", async () => {
    for (const client of [rpcClient("throw"), rpcClient({ data: null, error: { message: "x" } }), rpcClient({ data: "junk", error: null }), null]) {
      const l = await loadAssignments(client, { from: "2026-12-01", to: "2026-12-02" });
      deepEq([l.assignments, l.days, l.reason], [[], {}, "network"]);
      ok(l.error);
      ok((await saveAssignment(client, { assignment: {} })).error);
      ok((await deleteAssignment(client, { id: "x" })).error);
      ok((await skipAssignment(client, { id: "x", date: "2026-12-02" })).error);
      const f = await loadFollowthrough(client, { from: "2026-12-01", to: "2026-12-02" });
      deepEq(f.rows, []);
      ok(f.error);
      const m = await loadManual(client, "studio");
      eq(m.content, null);
      ok(m.error);
    }
  });
  it("loadFollowthrough and loadManual call the right RPCs", async () => {
    const client = rpcClient((name) => ({ data: name === "studio_ops_manual_get" ? { ok: true, content: VALID } : { ok: true, rows: [{ name: "Ana" }] }, error: null }));
    deepEq((await loadFollowthrough(client, { slug: "studio", from: "2026-12-01", to: "2026-12-02" })).rows, [{ name: "Ana" }]);
    eq((await loadManual(client, "studio")).content.title, "Sample Studio Manual");
    deepEq(client.calls[0], ["studio_ops_followthrough", { p_slug: "studio", p_from: "2026-12-01", p_to: "2026-12-02" }]);
  });
  it("whenLabel", () => deepEq([whenLabel("opening"), whenLabel("closing"), whenLabel(null)], ["Opening shift", "Closing shift", ""]));
});

describe("groupLibrary", () => {
  const lib = groupLibrary(VALID);
  it("every assignable group in checklist order with part labels", () => {
    deepEq(lib.map((g) => [g.id, g.part, g.label]), [
      ["open-front", "opening", "Opening"],
      ["desk-first", "shift", "During your shift"],
      ["desk-time", "shift", "During your shift"],
      ["room-red", "cleaning", "Maintenance"],
      ["weekly-wash", "weekly", "This week"],
      ["close-front", "closing", "Closing"],
    ]);
  });
  it("reminders and guide-only tasks are left out", () => {
    deepEq(lib[0].tasks.map((t) => t.id), ["unlock-door", "play-music"]);
    deepEq(lib[2].tasks.map((t) => t.id), ["greet-guests"]);
    deepEq(lib[0].tasks[0], { id: "unlock-door", text: "Unlock the door", items: ["Use the blue key"] });
  });
  it("junk is empty", () => deepEq(groupLibrary(null), []));
});

describe("weekOf", () => {
  it("Monday to Sunday", () => {
    deepEq(weekOf("2026-12-02"), ["2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06"]);
    eq(weekOf("2026-12-06")[0], "2026-11-30");
    eq(weekOf("2026-11-30")[6], "2026-12-06");
    deepEq(weekOf("2027-01-01"), ["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03"]);
    deepEq(weekOf("nope"), []);
  });
});

describe("summariseFollowthrough", () => {
  const rows = [
    { employee_id: "e1", name: "Ana Sample", status: "signed-off", assigned_count: 4, assigned_done: 4, has_skip_note: false },
    { employee_id: "e1", name: "Ana Sample", status: "signed-off", assigned_count: 4, assigned_done: 2, has_skip_note: true },
    { employee_id: "e2", name: "Bo Example", status: "signed-off", assigned_count: 3, assigned_done: 1, has_skip_note: false },
    { employee_id: "e2", name: "Bo Example", status: "none" },
    { employee_id: "e3", name: "Cy Test", status: "in-progress" },
    { employee_id: "e3", name: "Cy Test", status: "none" },
    { employee_id: null, name: "Dee Typed", status: "signed-off", assigned_count: 0, assigned_done: 0, has_skip_note: false },
    null,
  ];
  const sum = summariseFollowthrough(rows);
  it("per person counts", () => {
    deepEq(sum.find((p) => p.name === "Ana Sample"), { key: "e:e1", name: "Ana Sample", shifts: 2, signedOff: 2, withOpen: 1, unexplained: 0, noSignoff: 0 });
    deepEq(sum.find((p) => p.name === "Bo Example"), { key: "e:e2", name: "Bo Example", shifts: 2, signedOff: 1, withOpen: 1, unexplained: 1, noSignoff: 1 });
    deepEq(sum.find((p) => p.name === "Cy Test").noSignoff, 2);
  });
  it("most unexplained misses first, then no sign-off, then name", () => {
    deepEq(sum.map((p) => p.name), ["Bo Example", "Cy Test", "Ana Sample", "Dee Typed"]);
  });
  it("empty", () => deepEq(summariseFollowthrough(undefined), []));
});

describe("assigned tasks on the run list", () => {
  const linked = { ...submittedRun, punch_id: "p1", employee_id: "e1", employee_name: "Rosa Testwell Long", coordinator_name: "Rosa T.", source: "kiosk", assigned_count: 7, assigned_done: 5, skip_note: null };
  it("time clock name when linked, typed name otherwise", () => {
    eq(coordinatorText(linked), "Rosa Testwell Long");
    eq(coordinatorText({ ...linked, employee_name: " " }), "Rosa T.");
    eq(coordinatorText(submittedRun), "Rosa Testwell");
    eq(coordinatorText({ coordinator_name: "Typed", employee_name: "Not linked" }), "Typed");
  });
  it("where it came from", () => {
    eq(sourceText(linked), "Time clock iPad");
    eq(sourceText({ source: "web" }), "Checklist page");
    eq(sourceText({}), "Checklist page");
  });
  it("assigned progress and the no-note flag", () => {
    deepEq(assignedOf(linked), { count: 7, done: 5, left: 2, note: false });
    eq(assignedText(linked), "5 of 7, 2 left, no note");
    eq(assignedText({ ...linked, skip_note: "Ran out of time." }), "5 of 7, 2 left, with a note");
    eq(assignedText({ ...linked, assigned_done: 7 }), "7 of 7");
    eq(assignedText({ ...linked, assigned_count: 0 }), "");
    eq(assignedText({ ...linked, submitted_at: null }), "", "not signed off yet: no record");
  });
  it("tableRow carries the new columns", () => {
    const row = tableRow(linked, NOW, TODAY);
    deepEq([row.coordinator, row.assigned, row.from], ["Rosa Testwell Long", "5 of 7, 2 left, no note", "Time clock iPad"]);
  });
});

describe("follow-through rows", () => {
  const rows = [
    { employee_id: "e1", name: "Ana Sample", status: "signed-off", assigned_count: 4, assigned_done: 3, has_skip_note: false, clock_in_at: "2026-12-01T14:02:00.000Z", clock_out_at: "2026-12-01T20:10:00.000Z" },
    { employee_id: null, name: "Dee Typed", status: "in-progress" },
    { employee_id: "e1", name: "Ana Sample", status: "none", clock_in_at: "2026-12-02T14:02:00.000Z", clock_out_at: null },
  ];
  it("one key per person", () => {
    eq(followthroughKey(rows[0]), "e:e1");
    eq(followthroughKey(rows[1]), "n:dee typed");
    eq(followthroughKey({}), "n:unknown");
  });
  it("a person's shifts keep their order", () => {
    deepEq(shiftsFor(rows, "e:e1"), [rows[0], rows[2]]);
    deepEq(shiftsFor(null, "e:e1"), []);
  });
  it("plain words", () => {
    eq(followStatusText(rows[0]), "Signed off");
    eq(followStatusText(rows[1]), "Started, not signed off");
    eq(followStatusText(rows[2]), "No sign-off");
    eq(clockText(rows[0]), "8:02 AM to 2:10 PM");
    eq(clockText(rows[2]), "8:02 AM, still clocked in");
    eq(clockText(rows[1]), "");
    eq(followAssignedText(rows[0]), "3 of 4 done, no note");
    eq(followAssignedText({ ...rows[0], has_skip_note: true }), "3 of 4 done, note given");
    eq(followAssignedText({ ...rows[0], assigned_done: 4 }), "4 of 4 done");
    eq(followAssignedText({ ...rows[0], assigned_count: 0 }), "No assigned tasks");
    eq(followAssignedText(rows[1]), "");
  });
});

describe("loadRun and reasons", () => {
  it("loadRun reads one row with the list's columns", async () => {
    const client = fakeClient({ data: submittedRun, error: null });
    const res = await loadRun(client, "r1");
    deepEq(client.calls, [["from", "studio_ops_runs"], ["select", RUN_COLUMNS], ["eq", "id", "r1"], ["maybeSingle"]]);
    eq(res.run, submittedRun);
    eq(res.error, null);
    ok(/no longer there/.test((await loadRun(fakeClient({ data: null, error: null }), "r1")).error));
    ok(/Could not load/.test((await loadRun(fakeClient("throw"), "r1")).error));
  });
  it("failed RPC calls carry the reason", async () => {
    const said = async (reason, fn) => (await fn(rpcClient({ data: { ok: false, reason }, error: null }))).reason;
    eq(await said("forbidden", (c) => loadAssignments(c, { from: "2026-12-01", to: "2026-12-01" })), "forbidden");
    eq(await said("no-manual", (c) => loadManual(c, "studio")), "no-manual");
    eq((await loadManual(rpcClient("throw"), "studio")).reason, "network");
  });
});

describe("change log and iPad access calls", () => {
  const E1 = "0000b001-0000-4000-8000-000000000001";
  const E2 = "0000b002-0000-4000-8000-000000000002";
  it("loadHistory sends slug, page size and the page start, and keeps entries", async () => {
    const entries = [{ id: 9, action: "added" }, null, "junk", { action: "no id" }, { id: 7, action: "removed" }];
    const client = rpcClient({ data: { ok: true, entries }, error: null });
    deepEq(await loadHistory(client, { slug: "studio" }), { entries: [{ id: 9, action: "added" }, { id: 7, action: "removed" }], error: null });
    await loadHistory(client, { slug: "studio", limit: 20, before: 7 });
    await loadHistory(client);
    deepEq(client.calls, [
      ["studio_ops_assign_history", { p_slug: "studio", p_limit: 50, p_before: null }],
      ["studio_ops_assign_history", { p_slug: "studio", p_limit: 20, p_before: 7 }],
      ["studio_ops_assign_history", { p_slug: "studio", p_limit: HISTORY_PAGE, p_before: null }],
    ]);
    deepEq(await loadHistory(rpcClient({ data: { ok: true }, error: null })), { entries: [], error: null });
  });
  it("loadEditors and setEditor send their arguments and keep well-formed people", async () => {
    const answer = {
      ok: true,
      editors: [{ id: E1, name: "Test Ana Rivera", added_at: "2026-12-07T15:00:00Z", added_by_name: null }, { id: 3 }],
      people: [{ id: E1, name: "Test Ana Rivera" }, { id: E2, name: "Test Beto Mora" }, null],
    };
    const client = rpcClient({ data: answer, error: null });
    const l = await loadEditors(client, { slug: "studio" });
    deepEq([l.editors.length, l.people.map((p) => p.name), l.error], [1, ["Test Ana Rivera", "Test Beto Mora"], null]);
    eq(l.editors[0].added_by_name, null);
    deepEq((await setEditor(client, { slug: "studio", employeeId: E2, on: true })).people.length, 2);
    await setEditor(client, { slug: "studio", employeeId: E1, on: false });
    await setEditor(client, { slug: "studio", employeeId: E1 });
    deepEq(client.calls, [
      ["studio_ops_editors_list", { p_slug: "studio" }],
      ["studio_ops_editors_set", { p_slug: "studio", p_employee_id: E2, p_on: true }],
      ["studio_ops_editors_set", { p_slug: "studio", p_employee_id: E1, p_on: false }],
      ["studio_ops_editors_set", { p_slug: "studio", p_employee_id: E1, p_on: true }],
    ]);
  });
  it("reasons become sentences, and the reason is kept", async () => {
    const said = async (reason, fn) => fn(rpcClient({ data: { ok: false, reason }, error: null }));
    const be = await said("bad-employee", (c) => setEditor(c, { employeeId: E1 }));
    deepEq([be.error, be.reason, be.editors, be.people], ["That person is no longer on the time clock, so they cannot be given access.", "bad-employee", [], []]);
    for (const fn of [(c) => loadHistory(c), (c) => loadEditors(c), (c) => setEditor(c, { employeeId: E1 })]) {
      const f = await said("forbidden", fn);
      deepEq([/does not have access/.test(f.error), f.reason], [true, "forbidden"]);
      ok(/not set up/.test((await said("no-manual", fn)).error));
    }
    ok(/Could not load the changes/.test((await said("weird", (c) => loadHistory(c))).error));
    ok(/Could not load who has iPad access/.test((await said("weird", (c) => loadEditors(c))).error));
    ok(/Could not save this change to iPad access/.test((await said("weird", (c) => setEditor(c, {}))).error));
    ok(/badge scan/.test((await said("badge-required", (c) => saveAssignment(c, {}))).error));
    ok(/not on the iPad access list/.test((await said("not-editor", (c) => deleteAssignment(c, {}))).error));
  });
  it("network trouble never throws", async () => {
    for (const client of [rpcClient("throw"), rpcClient({ data: null, error: { message: "x" } }), rpcClient({ data: "junk", error: null }), null]) {
      const h = await loadHistory(client);
      deepEq([h.entries, h.reason], [[], "network"]);
      ok(h.error);
      const l = await loadEditors(client);
      deepEq([l.editors, l.people, l.reason], [[], [], "network"]);
      ok((await setEditor(client, { employeeId: E1 })).error);
    }
  });
});

/* ------------------------------------------------------------------ *
 * summary
 * ------------------------------------------------------------------ */

await Promise.all(pending);
describe("tickedSoFar", () => {
  const doc = { sections: [{ blocks: [{ type: "p", text: "x" }, { type: "tasks", part: "opening", items: [{ id: "unlock", text: "Unlock the door" }, { id: "lamps", text: "Turn on the lamps" }, { id: 5 }] }] }, null] };
  const day = [{ key: "a-1", text: "Water the plants" }, { key: "lamps", text: "Lamps, as assigned" }, null];
  it("names each tick and lists them oldest first", () => {
    const ticks = { lamps: "2026-12-07T15:30:00.000Z", unlock: "2026-12-07T14:05:00.000Z", "a-1": "2026-12-07T16:00:00.000Z", gone: "2026-12-07T15:00:00.000Z" };
    deepEq(tickedSoFar(ticks, doc, day), [
      { key: "unlock", text: "Unlock the door", at: "2026-12-07T14:05:00.000Z" },
      { key: "gone", text: "", at: "2026-12-07T15:00:00.000Z" },
      { key: "lamps", text: "Lamps, as assigned", at: "2026-12-07T15:30:00.000Z" },
      { key: "a-1", text: "Water the plants", at: "2026-12-07T16:00:00.000Z" },
    ]);
  });
  it("empty ticks are left out; a tick without a readable time sorts last", () => {
    deepEq(tickedSoFar({ b: true, a: "junk", unlock: "2026-12-07T14:05:00.000Z", x: "", y: null }, doc).map((t) => [t.key, t.at]), [["unlock", "2026-12-07T14:05:00.000Z"], ["a", "junk"], ["b", null]]);
    eq(tickedSoFar({ b: true, x: "" }).length, tickedCount({ b: true, x: "" }), "the same boxes tickedCount counts");
  });
  it("junk in is nothing out", () => {
    deepEq(tickedSoFar(null), []);
    deepEq(tickedSoFar([1], doc, day), []);
    deepEq(tickedSoFar({ unlock: "2026-12-07T14:05:00.000Z" }, "junk", "junk"), [{ key: "unlock", text: "", at: "2026-12-07T14:05:00.000Z" }]);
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
