// Compliance module · questions, transactions and people. Pure helpers, plus
// saving against a small fake table. No network.
// node src/lib/dashboard/test/complianceAnswers.test.mjs
//
// PRIVACY: every question, payee, name and amount below is invented.

import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import {
  ANSWER_MAX,
  CSV_HEADERS,
  NEED_FILTERS,
  QUESTION,
  RECEIPTS,
  TRANSACTION,
  addPerson,
  answerChoices,
  answerLines,
  answeredBy,
  answersSummary,
  categoryGroups,
  changedAfterPosting,
  csvRows,
  filterTransactions,
  groupQuestions,
  linkedTransactions,
  nameLookup,
  nextOpenId,
  openQuestionsText,
  payeeName,
  postedNow,
  questionFacts,
  questionForm,
  questionPatch,
  questionProblems,
  removePerson,
  saveAnswer,
  saveRow,
  signedAmount,
  transactionForm,
} from "../complianceAnswers.js";

let passed = 0;
const queue = [];
const test = (name, fn) => queue.push([name, fn]);

const TODAY = "2026-12-26";
const question = (fields) => ({ id: "q", question: "Sample question?", area: "other", position: 0, choices: null, answer: null, answer_note: null, ...fields });
const bank = (fields) => ({ id: "t", txn_date: "2026-03-01", amount: -10, payee: "Example Shop", description: null, need: "answer", category: null, purpose: null, receipt: "unknown", item_id: null, ...fields });

test("choices and limits follow the migration's checks", () => {
  const folder = new URL("../../../../supabase/migrations/", import.meta.url);
  const file = readdirSync(folder).find((name) => name.endsWith("_compliance_module.sql"));
  const sql = readFileSync(new URL(file, folder), "utf8");
  const allowed = (column) => {
    const [, list] = sql.match(new RegExp(`check \\(${column} in \\(([^)]+)\\)\\)`));
    return [...list.matchAll(/'([a-z_]+)'/g)].map((entry) => entry[1]).sort();
  };
  assert.deepEqual(RECEIPTS.map((entry) => entry.id).sort(), allowed("receipt"));
  assert.deepEqual(NEED_FILTERS.map((entry) => entry.id).filter((id) => id !== "all").sort(), allowed("need"));
  const kinds = allowed("kind");
  assert.equal(categoryGroups(kinds.map((kind) => ({ name: kind, kind }))).length, kinds.length);
  const limits = [...sql.matchAll(/char_length\((?:answer|answer_note|purpose)\) <= (\d+)/g)].map((match) => Number(match[1]));
  assert.deepEqual([...new Set(limits)], [ANSWER_MAX]);
  assert.match(sql, /cardinality\(choices\) between 2 and 12/);
});

test("names fall back to the email, then to someone on the team", () => {
  const nameOf = nameLookup([{ id: "a", full_name: "Robin Sample" }, { id: "b", full_name: " ", email: "alex@example.org" }]);
  assert.deepEqual(["a", "b", "gone", null].map(nameOf), ["Robin Sample", "alex@example.org", "someone on the team", "someone on the team"]);
  assert.equal(answeredBy({ answered_by: "a", answered_at: "2026-01-05T03:00:00Z" }, nameOf, TODAY), "Answered by Robin Sample, Jan 4");
  assert.equal(answeredBy({ answered_by: null, answered_at: "2025-06-02T15:00:00Z" }, nameOf, TODAY), "Answered by someone on the team, Jun 2, 2025");
  assert.equal(answeredBy({ answered_by: "a", answered_at: null }, nameOf, TODAY), "");
});

test("open questions come first in their order, then the newest answers", () => {
  const groups = groupQuestions([
    question({ id: "old", answer: "Yes", answered_at: "2026-02-01T12:00:00Z" }),
    question({ id: "second", position: 2 }),
    question({ id: "new", answer: "No", answered_at: "2026-03-01T12:00:00Z" }),
    question({ id: "first", position: 1, answer: "  " }),
  ]);
  assert.deepEqual(groups.map((group) => [group.label, group.questions.map((entry) => entry.id)]), [
    ["Open", ["first", "second"]],
    ["Answered", ["new", "old"]],
  ]);
  assert.deepEqual(groupQuestions([]), []);
});

test("a question's second line and its choices", () => {
  assert.deepEqual(questionFacts(question({ who_knows: "Robin Sample", area: "irs" })), ["Who knows: Robin Sample", "IRS"]);
  assert.deepEqual(questionFacts(question({ who_knows: " " })), ["Other"]);
  assert.deepEqual(answerChoices(question({ choices: ["Yes", "No"], answer: "No" })), ["Yes", "No"]);
  assert.deepEqual(answerChoices(question({ choices: ["Yes", "No"], answer: "Maybe" })), ["Yes", "No", "Maybe"]);
});

test("a new question sends every field, a saved one only what changed", () => {
  const form = { ...questionForm(), question: " Who has the key? ", choices: "Robin\n\n Alex \nAlex", shared: true };
  assert.deepEqual(questionPatch(null, form), {
    question: "Who has the key?", context: null, who_knows: null, area: "other", item_id: null, choices: ["Robin", "Alex"], shared: true,
  });
  const saved = question({ choices: ["Yes", "No"], item_id: "i1" });
  assert.deepEqual(questionPatch(saved, questionForm(saved)), {});
  assert.deepEqual(questionPatch(saved, { ...questionForm(saved), choices: "", item_id: "" }), { item_id: null, choices: null });
});

test("question problems", () => {
  const form = { ...questionForm(), question: "Sample?" };
  assert.deepEqual(questionProblems(form), {});
  assert.deepEqual(Object.keys(questionProblems({ ...form, question: " ", choices: "One" })), ["question", "choices"]);
  const many = (count) => Array.from({ length: count }, (_, i) => `Choice ${i}`).join("\n");
  assert.deepEqual(questionProblems({ ...form, choices: many(12) }), {});
  assert.deepEqual(Object.keys(questionProblems({ ...form, choices: many(13) })), ["choices"]);
});

test("amounts carry a sign, and words for a screen reader", () => {
  assert.deepEqual(signedAmount(-1600), { shown: "-$1,600.00", spoken: "Paid out $1,600.00" });
  assert.deepEqual(signedAmount("250.5"), { shown: "+$250.50", spoken: "Received $250.50" });
  assert.deepEqual(signedAmount(0), { shown: "$0.00", spoken: "$0.00" });
  assert.equal(payeeName(bank({ payee: " ", description: "SAMPLE TRANSFER" })), "SAMPLE TRANSFER");
  assert.equal(payeeName(bank({ payee: null })), "No name on the bank line");
});

const rows = [
  bank({ id: "late", txn_date: "2026-05-01" }),
  bank({ id: "early", txn_date: "2026-01-01", payee: "Café Inventado", item_id: "i1" }),
  bank({ id: "done", txn_date: "2026-02-01", category: "Example rent" }),
  bank({ id: "guess", txn_date: "2026-03-01", need: "confirm", description: "SAMPLE MARKET 12", item_id: "i1" }),
  bank({ id: "fine", txn_date: "2026-04-01", need: "ready" }),
];
const shown = (filters) => filterTransactions(rows, filters).map((row) => row.id);

test("transactions: filters, search, oldest first", () => {
  assert.deepEqual(shown(), ["early", "late"]);
  assert.deepEqual(shown({ need: "answer", showAnswered: true }), ["early", "done", "late"]);
  assert.deepEqual(shown({ need: "all", showAnswered: true }), ["early", "done", "guess", "fine", "late"]);
  assert.deepEqual(shown({ need: "all", search: "CAFE inv" }), ["early"]);
  assert.deepEqual(shown({ need: "all", search: "market sample" }), ["guess"]);
  assert.deepEqual(shown({ need: "all", itemId: "i1" }), ["early", "guess"]);
  assert.deepEqual(shown({ search: "nothing like it" }), []);
});

test("after a save the next open row opens, from the top again at the end", () => {
  const list = filterTransactions(rows, { need: "all", showAnswered: true });
  assert.equal(nextOpenId(list, "early"), "guess");
  assert.equal(nextOpenId(list, "late"), "early");
  assert.equal(nextOpenId([rows[0]], "late"), "");
});

test("a guess is filled in to confirm, never when nobody knows", () => {
  const suggested_category = "Sample supplies";
  assert.equal(transactionForm(bank({ suggested_category })).category, "");
  assert.equal(transactionForm(bank({ suggested_category, need: "confirm" })).category, suggested_category);
  assert.equal(transactionForm(bank({ suggested_category, need: "ready" })).category, suggested_category);
  assert.equal(transactionForm(bank({ suggested_category, need: "ready", category: "Example rent" })).category, "Example rent");
});

test("categories sit under their kind, and a removed one still shows", () => {
  const categories = [
    { name: "Sample sales", kind: "income", position: 0 },
    { name: "Sample supplies", kind: "spending", position: 2 },
    { name: "Example rent", kind: "spending", position: 1 },
  ];
  const groups = (keep) => categoryGroups(categories, keep).map((group) => [group.label, group.names]);
  assert.deepEqual(groups([null, "Example rent"]), [["Spending", ["Example rent", "Sample supplies"]], ["Income", ["Sample sales"]]]);
  assert.deepEqual(groups(["Old one", "Old one"]).at(-1), ["Not on the list now", ["Old one"]]);
});

test("an answer changed after posting is noticed, a slow clock is not", () => {
  const answered_at = "2026-12-20T12:00:05Z";
  assert.equal(changedAfterPosting({ answered_at, posted_at: "2026-12-20T12:00:00Z" }), true);
  assert.equal(changedAfterPosting({ answered_at, posted_at: null }), false);
  const posted_at = postedNow({ answered_at }, Date.parse("2026-12-20T12:00:00Z"));
  assert.equal(changedAfterPosting({ answered_at, posted_at }), false);
});

test("the CSV has one value per heading and never a formula", () => {
  const nameOf = nameLookup([{ id: "a", full_name: "Robin Sample" }]);
  const [row] = csvRows([bank({ payee: "=SUM(A1)", amount: -12.5, category: "Example rent", purpose: "+1 table", receipt: "yes", answered_by: "a", answered_at: "2026-12-20T18:00:00Z", shared: true })], nameOf);
  assert.equal(row.length, CSV_HEADERS.length);
  assert.deepEqual(row, ["2026-03-01", "'=SUM(A1)", "-12.50", "", "", "Example rent", "'+1 table", "Yes", "Robin Sample", "2026-12-20 12:00", "Yes", ""]);
});

test("sentences", () => {
  assert.equal(answersSummary([question()], [rows[0]]), "1 question and 1 transaction need an answer.");
  assert.equal(answersSummary([question()], []), "1 question needs an answer.");
  assert.equal(answersSummary([], rows), "2 transactions need an answer. 1 transaction to confirm.");
  assert.equal(answersSummary([], []), "Nothing needs an answer right now.");
  assert.equal(openQuestionsText([question(), question({ answer: "Yes" })]), "1 question open.");
  assert.equal(openQuestionsText([]), "");
});

test("a to-do's transactions in one line", () => {
  assert.deepEqual(linkedTransactions(rows, "i1"), { need: "answer", text: "1 of 2 transactions still needs an answer" });
  assert.deepEqual(linkedTransactions([rows[3]], "i1"), { need: "confirm", text: "1 of 1 transaction still to confirm" });
  assert.deepEqual(linkedTransactions([bank({ item_id: "i1", category: "Example rent" })], "i1"), { need: "all", text: "Nothing left to answer on 1 transaction" });
  assert.equal(linkedTransactions(rows, "other"), null);
  assert.equal(linkedTransactions(rows, null), null);
});

// ── Saving ───────────────────────────────────────────────────

// One row in a table that changes updated_at on every write, as the database does.
function fakeTable(row, { beforeUpdate = () => {} } = {}) {
  const store = { row: { ...row }, writes: [] };
  let version = 0;
  store.change = (fields) => (store.row = { ...store.row, ...fields, updated_at: `v${++version}` });
  store.from = () => {
    let fields = null;
    const filters = [];
    const query = {
      select: () => query,
      update: (value) => ((fields = value), query),
      eq: (key, value) => (filters.push([key, value]), query),
      maybeSingle: async () => {
        if (fields) beforeUpdate(store);
        if (!store.row || !filters.every(([key, value]) => store.row[key] === value)) return { data: null, error: null };
        if (fields) {
          store.writes.push(fields);
          store.change(fields);
        }
        return { data: { ...store.row }, error: null };
      },
    };
    return query;
  };
  return store;
}
const answer = (value, note = null) => ({ answer: value, answer_note: note });

test("saving an answer: nothing in the way", async () => {
  const row = question({ updated_at: "v0" });
  const table = fakeTable(row);
  const res = await saveAnswer(table, QUESTION, { row, base: row, fields: answer("Yes") });
  assert.equal(res.data.answer, "Yes");
  assert.deepEqual(table.writes, [answer("Yes")]);
});

test("someone else's answer is shown, never written over", async () => {
  const row = question({ updated_at: "v0" });
  const table = fakeTable(row);
  table.change(answer("Theirs"));
  const res = await saveAnswer(table, QUESTION, { row, base: row, fields: answer("Mine") });
  assert.equal(res.conflict.answer, "Theirs");
  assert.deepEqual(table.writes, []);
  // Choosing "Use mine" saves on top of the answer that was shown.
  const again = await saveAnswer(table, QUESTION, { row: res.conflict, base: res.conflict, fields: answer("Mine") });
  assert.equal(again.data.answer, "Mine");
});

test("the same answer from two people is no conflict", async () => {
  const row = question({ updated_at: "v0" });
  const table = fakeTable(row);
  table.change(answer("Yes"));
  const res = await saveAnswer(table, QUESTION, { row, base: row, fields: answer("Yes") });
  assert.equal(res.data.answer, "Yes");
  assert.deepEqual(table.writes, []);
});

test("a page that reloaded while someone typed still notices the other answer", async () => {
  const base = question({ updated_at: "v0" });
  const row = question({ updated_at: "v1", answer: "Theirs" });
  const res = await saveAnswer(fakeTable(row), QUESTION, { row, base, fields: answer("Mine") });
  assert.equal(res.conflict.answer, "Theirs");
});

test("a change to anything but the answer does not get in the way", async () => {
  const row = bank({ updated_at: "v0", shared: false });
  const table = fakeTable(row);
  table.change({ shared: true });
  const fields = { category: "Example rent", purpose: null, receipt: "yes" };
  const res = await saveAnswer(table, TRANSACTION, { row, base: row, fields });
  assert.deepEqual([res.data.category, res.data.shared], ["Example rent", true]);
});

test("a deleted row and one that never stops changing end in a plain error", async () => {
  const row = question({ updated_at: "v0" });
  const gone = fakeTable(row);
  gone.row = null;
  assert.match((await saveAnswer(gone, QUESTION, { row, base: row, fields: answer("Yes") })).error, /may have been deleted/);
  const busy = fakeTable(row, { beforeUpdate: (store) => store.change({ position: 1 }) });
  assert.match((await saveAnswer(busy, QUESTION, { row, base: row, fields: answer("Yes") })).error, /Try again in a moment/);
});

test("the other answer in words", () => {
  assert.deepEqual(answerLines(QUESTION, answer("No", "Ask again in spring.")), ["No", "Ask again in spring."]);
  assert.deepEqual(answerLines(TRANSACTION, bank({ category: "Example rent", receipt: "no" })), ["Example rent", "Receipt: No"]);
  assert.deepEqual(answerLines(TRANSACTION, bank()), []);
});

test("people are only ever added and removed as answer-only", async () => {
  const calls = [];
  const query = new Proxy({}, {
    get: (_, key) =>
      key === "maybeSingle"
        ? async () => ({ data: { profile_id: "p" }, error: null })
        : (...args) => (calls.push([key, ...args]), query),
  });
  await addPerson(query, "p");
  assert.deepEqual(calls.find(([key]) => key === "insert"), ["insert", { profile_id: "p", access: "answers" }]);
  calls.length = 0;
  await removePerson(query, "p");
  assert.deepEqual(calls.filter(([key]) => key === "eq"), [["eq", "profile_id", "p"], ["eq", "access", "answers"]]);
});

test("a switch that fails says so in its own words", async () => {
  const table = fakeTable(question());
  table.row = null;
  assert.match((await saveRow(table, QUESTION, "q", { shared: true }, "This did not change.")).error, /^This did not change\. The entry/);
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
