// Compliance module · pure helper tests, plus the access check against a fake
// client. No network.
// node src/lib/dashboard/test/financialCompliance.test.mjs
//
// PRIVACY: every title, name, amount and date below is invented for this file.

import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import {
  AREAS,
  areaLabel,
  certaintyLabel,
  dueText,
  formatValue,
  groupItems,
  hasValue,
  horizonDate,
  isDateKey,
  isOverdue,
  itemFacts,
  itemForm,
  itemPatch,
  itemProblems,
  loadItemsAndStanding,
  loadComplianceAccess,
  numbersToWatch,
  overLimitText,
  parseValue,
  requirementsByArea,
  saveItem,
  shortDate,
  sourceName,
  standingForm,
  standingPatch,
  standingProblems,
  standingStatusLabel,
  stepList,
  summaryLine,
} from "../financialCompliance.js";

let passed = 0;
const queue = [];
function test(name, fn) {
  queue.push([name, fn]);
}

const TODAY = "2026-12-26";
let nextId = 0;
const item = (fields) => ({ id: `item-${++nextId}`, title: "Sample task", area: "other", status: "todo", priority: 2, position: 0, ...fields });
const titles = (groups) => groups.map((group) => [group.label, group.items.map((entry) => entry.title)]);

test("areas follow the migration's check list, and unknown ones read as Other", () => {
  // Found by name, so a new timestamp on the migration does not break this.
  const folder = new URL("../../../../supabase/migrations/", import.meta.url);
  const file = readdirSync(folder).find((name) => name.endsWith("_compliance_module.sql"));
  const sql = readFileSync(new URL(file, folder), "utf8");
  const checks = [...sql.matchAll(/check \(area in \(([^)]+)\)\)/g)].map((match) =>
    [...match[1].matchAll(/'([a-z_]+)'/g)].map((entry) => entry[1]),
  );
  assert.ok(checks.length >= 2);
  for (const ids of checks) assert.deepEqual(AREAS.map((area) => area.id), ids);
  assert.equal(areaLabel("licences"), "Licenses, insurance and sales tax");
  assert.equal(areaLabel("made_up"), "Other");
});

test("labels in words", () => {
  assert.equal(certaintyLabel("to_check"), "Still to check");
  assert.equal(standingStatusLabel("gap"), "Missing");
  assert.equal(standingStatusLabel(undefined), "Not known yet");
});

test("date keys are real calendar days", () => {
  assert.equal(isDateKey("2028-02-29"), true);
  assert.equal(isDateKey("2027-02-29"), false);
  assert.equal(isDateKey("2027-2-9"), false);
  assert.equal(isDateKey(null), false);
});

test("short dates add the year only when it is needed", () => {
  assert.equal(shortDate("2026-12-31", TODAY), "Dec 31");
  assert.equal(shortDate("2027-01-08", TODAY), "Jan 8");
  assert.equal(shortDate("2027-11-15", TODAY), "Nov 15, 2027");
  assert.equal(shortDate("", TODAY), "");
});

test("due text: overdue, today, ahead, note, finished", () => {
  assert.equal(dueText(item({ due_date: "2026-12-14" }), TODAY), "Overdue by 12 days");
  assert.equal(dueText(item({ due_date: "2026-12-25" }), TODAY), "Overdue by 1 day");
  assert.equal(dueText(item({ due_date: TODAY }), TODAY), "Due today");
  assert.equal(dueText(item({ due_date: "2027-01-08", due_note: "Or sooner" }), TODAY), "Due Jan 8");
  assert.equal(dueText(item({ due_note: "After the spring meeting" }), TODAY), "After the spring meeting");
  assert.equal(dueText(item({}), TODAY), "");
  // 11:30 pm in Chicago is already the next day in UTC.
  assert.equal(dueText(item({ status: "done", due_date: "2026-01-01", completed_at: "2026-12-13T05:30:00Z" }), TODAY), "Done Dec 12");
  assert.equal(dueText(item({ status: "not_needed" }), TODAY), "Not needed");
  assert.equal(dueText(item({ status: "not_needed", completed_at: "2026-12-20T18:00:00Z" }), TODAY), "Not needed, Dec 20");
});

test("overdue never applies to finished items or to today", () => {
  assert.equal(isOverdue(item({ due_date: "2026-12-25" }), TODAY), true);
  assert.equal(isOverdue(item({ due_date: TODAY }), TODAY), false);
  assert.equal(isOverdue(item({ due_date: "2026-12-01", status: "done" }), TODAY), false);
});

test("the second line leaves out an empty owner and a plain to-do status", () => {
  assert.equal(itemFacts(item({ area: "irs" })).join(", "), "IRS");
  assert.equal(itemFacts(item({ area: "irs", owner: "Robin Sample", status: "waiting" })).join(", "), "IRS, Robin Sample, Waiting");
  assert.equal(itemFacts(item({ area: "irs", status: "done" })).join(", "), "IRS");
});

test("the header counts to the end of the month that holds day 30", () => {
  assert.equal(horizonDate("2026-12-26"), "2027-01-31");
  assert.equal(horizonDate("2027-01-01"), "2027-01-31");
  assert.equal(horizonDate("2027-01-02"), "2027-02-28");
});

test("the header sentence", () => {
  const items = [
    item({ due_date: "2026-12-01", priority: 1 }),
    item({ due_date: TODAY }),
    item({ due_date: "2027-01-31" }),
    item({ due_date: "2027-02-01" }),
    item({}),
    item({ due_date: "2026-12-01", status: "done" }),
    item({ due_date: "2026-12-28", status: "not_needed" }),
  ];
  assert.equal(summaryLine(items, TODAY), "1 overdue. 2 due by January 31. 5 open in all.");
  assert.equal(summaryLine([item({})], TODAY), "Nothing overdue. Nothing due by January 31. 1 open in all.");
  assert.equal(summaryLine([item({ status: "done" })], TODAY), "Nothing open right now.");
  assert.equal(summaryLine([], TODAY), "Nothing on the list yet.");
});

test("groups come in order, each item once, empty ones skipped", () => {
  const items = [
    item({ title: "No date" }),
    item({ title: "March", due_date: "2027-03-02" }),
    item({ title: "Feb", due_date: "2027-02-10" }),
    item({ title: "Day 30", due_date: "2027-01-25" }),
    item({ title: "Day 31", due_date: "2027-01-26" }),
    item({ title: "Late", due_date: "2026-12-20" }),
    item({ title: "First and late", due_date: "2026-12-02", priority: 1 }),
    item({ title: "Old", status: "done", priority: 1, completed_at: "2026-11-01T18:00:00Z" }),
    item({ title: "Recent", status: "not_needed", completed_at: "2026-12-20T18:00:00Z" }),
  ];
  const open = [
    ["Do first", ["First and late"]],
    ["Overdue", ["Late"]],
    ["Next 30 days", ["Day 30"]],
    ["January 2027", ["Day 31"]],
    ["February 2027", ["Feb"]],
    ["March 2027", ["March"]],
    ["No date", ["No date"]],
  ];
  assert.deepEqual(titles(groupItems(items, { today: TODAY })), open);
  assert.deepEqual(titles(groupItems(items, { today: TODAY, showFinished: true })), [
    ...open,
    ["Finished", ["Recent", "Old"]],
  ]);
  assert.deepEqual(groupItems([], { today: TODAY }), []);
});

test("inside a group: due date with none last, then priority, position, title", () => {
  const items = [
    item({ title: "none", priority: 1 }),
    item({ title: "later", priority: 1, due_date: "2027-03-01" }),
    item({ title: "sooner", priority: 1, due_date: "2026-12-01" }),
  ];
  assert.deepEqual(titles(groupItems(items, { today: TODAY })), [["Do first", ["sooner", "later", "none"]]]);
  const same = [
    item({ title: "d", due_date: "2027-01-05", priority: 3 }),
    item({ title: "c", due_date: "2027-01-05", position: 2 }),
    item({ title: "b", due_date: "2027-01-05", position: 1 }),
    item({ title: "a", due_date: "2027-01-05", position: 1 }),
  ];
  assert.deepEqual(titles(groupItems(same, { today: TODAY })), [["Next 30 days", ["a", "b", "c", "d"]]]);
});

test("the area filter", () => {
  const items = [item({ title: "one", area: "irs" }), item({ title: "two", area: "board" }), item({ title: "odd", area: "gone" })];
  assert.deepEqual(titles(groupItems(items, { today: TODAY, area: "irs" })), [["No date", ["one"]]]);
  assert.deepEqual(titles(groupItems(items, { today: TODAY, area: "other" })), [["No date", ["odd"]]]);
});

test("steps are one per line, without pasted bullets or numbers", () => {
  assert.deepEqual(stepList("1. Call the office\n\n- Send the form \r\n10) Keep a copy\n2027 report goes last"), [
    "Call the office",
    "Send the form",
    "Keep a copy",
    "2027 report goes last",
  ]);
  assert.deepEqual(stepList(null), []);
});

test("source name falls back to the site", () => {
  assert.equal(sourceName({ source_label: "Filing guide", source_url: "https://example.org/a" }), "Filing guide");
  assert.equal(sourceName({ source_url: "https://www.example.org/a" }), "example.org");
  assert.equal(sourceName({ source_url: "javascript:alert(1)" }), "");
});

test("a new item sends every field, a saved one only what changed", () => {
  const form = itemForm();
  form.title = "  New task ";
  const row = itemPatch(null, form);
  assert.equal(row.title, "New task");
  assert.equal(row.due_date, null);
  assert.equal(row.priority, 2);
  assert.equal("completed_at" in row || "created_by" in row, false);

  const saved = item({ owner: "Robin Sample", due_date: "2027-01-05", notes: "Line one\n" });
  const edited = itemForm(saved);
  assert.deepEqual(itemPatch(saved, edited), {});
  edited.owner = "";
  edited.status = "done";
  assert.deepEqual(itemPatch(saved, edited), { owner: null, status: "done" });
});

test("item problems", () => {
  const form = itemForm(item({}));
  assert.deepEqual(itemProblems(form), {});
  assert.deepEqual(
    Object.keys(itemProblems({ ...form, title: " ", due_date: "0027-01-05", source_url: "http://example.org", position: "1.5" })).sort(),
    ["due_date", "position", "source_url", "title"],
  );
});

test("values: zero counts, money and counts read right", () => {
  assert.equal(hasValue({ value: 0 }), true);
  assert.equal(hasValue({ value: null }), false);
  assert.equal(formatValue(12500), "$12,500");
  assert.equal(formatValue(12500.5), "$12,500.50");
  assert.equal(formatValue(7, "count"), "7");
  assert.equal(parseValue("$12,500.50"), 12500.5);
  assert.equal(parseValue(""), null);
  assert.equal(Number.isNaN(parseValue("about 12")), true);
  assert.equal(Number.isNaN(parseValue("1.2.3")), true);
});

test("over the limit is said only when it is passed", () => {
  assert.equal(overLimitText({ value: 1200, limit_value: 1000, unit: "usd" }), "Over the limit by $200.");
  assert.equal(overLimitText({ value: 6, limit_value: 4, unit: "count" }), "Over the limit by 2.");
  assert.equal(overLimitText({ value: 1000, limit_value: 1000 }), "");
  assert.equal(overLimitText({ value: 1000, limit_value: null }), "");
  assert.equal(overLimitText({ value: 1, limit_value: 0 }), "Over the limit by $1.");
});

test("numbers and requirements never share a row", () => {
  const rows = [
    { id: "a", title: "B rule", area: "board", value: null, position: 0 },
    { id: "b", title: "Number", area: "irs", value: 0, position: 5 },
    { id: "c", title: "A rule", area: "board", value: null, position: 0 },
    { id: "d", title: "Charity rule", area: "state_charity", value: null, position: 9 },
    { id: "e", title: "First number", area: "other", value: 3, position: 1 },
  ];
  assert.deepEqual(numbersToWatch(rows).map((row) => row.id), ["e", "b"]);
  assert.deepEqual(requirementsByArea(rows).map((area) => [area.id, area.rows.map((row) => row.id)]), [
    ["state_charity", ["d"]],
    ["board", ["c", "a"]],
  ]);
});

test("standing edits", () => {
  const row = { status: "partial", summary: "Half done", value: 1200.5, as_of: "2026-12-01" };
  const form = standingForm(row);
  assert.deepEqual(standingPatch(row, form), {});
  assert.deepEqual(standingPatch(row, { ...form, value: "$1,300", summary: " " }), { value: 1300, summary: null });
  assert.deepEqual(standingPatch(row, { ...form, value: "" }), { value: null });
  assert.deepEqual(standingProblems(form), {});
  assert.deepEqual(Object.keys(standingProblems({ ...form, value: "lots", as_of: "0001-01-01" })), ["value", "as_of"]);
});

// ── Access and calls ─────────────────────────────────────────

const accessClient = (result) => {
  const calls = [];
  const query = {
    select: (columns) => (calls.push(["select", columns]), query),
    eq: (column, value) => (calls.push(["eq", column, value]), query),
    maybeSingle: async () => {
      if (result instanceof Error) throw result;
      return result;
    },
  };
  return { calls, from: (table) => (calls.push(["from", table]), query) };
};

const viewer = (access, profile_id = "me") => ({ data: { profile_id, access }, error: null });

test("access: the level on this person's own row", async () => {
  const client = accessClient(viewer("full"));
  assert.equal(await loadComplianceAccess(client, "me"), "full");
  assert.deepEqual(client.calls, [["from", "compliance_viewers"], ["select", "profile_id,access"], ["eq", "profile_id", "me"]]);
  assert.equal(await loadComplianceAccess(accessClient(viewer("answers")), "me"), "answers");
  assert.equal(await loadComplianceAccess(accessClient(viewer("full", "someone else")), "me"), null);
  assert.equal(await loadComplianceAccess(accessClient(viewer("owner")), "me"), null);
});

test("access: no row, an error, a thrown error or no person means no", async () => {
  assert.equal(await loadComplianceAccess(accessClient({ data: null, error: null }), "me"), null);
  assert.equal(await loadComplianceAccess(accessClient({ ...viewer("full"), error: { message: "no" } }), "me"), null);
  assert.equal(await loadComplianceAccess(accessClient(new Error("offline")), "me"), null);
  assert.equal(await loadComplianceAccess(accessClient(viewer("full")), undefined), null);
});

test("a save that reaches no row is reported, not taken as saved", async () => {
  const answer = (result) => {
    const query = { insert: () => query, update: () => query, eq: () => query, select: () => query, maybeSingle: async () => result };
    return { from: () => query };
  };
  const gone = await saveItem(answer({ data: null, error: null }), "x", { status: "done" });
  assert.match(gone.error, /^This did not save, .* The entry may have been deleted/);
  const failed = await saveItem(answer({ data: null, error: { message: "Request timed out." } }), "x", {});
  assert.equal(failed.error, "This did not save, but what you typed is still here. Request timed out.");
  const offline = await saveItem(answer({ data: null, error: { message: "TypeError: Failed to fetch" } }), "x", {});
  assert.equal(offline.error, "This did not save, but what you typed is still here. Check your connection.");
  const saved = await saveItem(answer({ data: { id: "x" }, error: null }), "x", {});
  assert.deepEqual(saved, { data: { id: "x" }, error: "" });
});

test("loading reports a failure from either table", async () => {
  const client = (bad) => ({
    from: (table) => ({
      select: async () => (table === bad ? { data: null, error: { message: "Offline." } } : { data: [{ id: table }], error: null }),
    }),
  });
  assert.equal((await loadItemsAndStanding(client(""))).error, "");
  assert.match((await loadItemsAndStanding(client("compliance_standing"))).error, /^Could not load the compliance list\. Offline\./);
});

for (const [name, fn] of queue) {
  try {
    await fn();
    passed += 1;
    console.log(`ok - ${name}`);
  } catch (error) {
    console.error(`not ok - ${name}`);
    console.error(error);
    process.exitCode = 1;
  }
}
console.log(`${passed}/${queue.length} passed`);
