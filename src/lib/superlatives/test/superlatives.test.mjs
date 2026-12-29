// node src/lib/superlatives/test/superlatives.test.mjs   (offline, invented names)
import assert from "node:assert/strict";
import { superlatives } from "../../../data/superlatives.js";
import { cleanPicks, findPeople, newToken, nextOpenKey, resultsText, tally } from "../superlatives.js";

const people = [
  { id: "1", name: "Ana Peña" },
  { id: "2", name: "Bea Cruz-Luna" },
  { id: "3", name: "Anabel Cruz" },
];
const names = (list) => list.map((person) => person.name);

// The list: keys are unique and match the check in the database.
assert.equal(new Set(superlatives.map((item) => item.key)).size, superlatives.length);
assert.ok(superlatives.every((item) => /^[a-z0-9-]{2,40}$/.test(item.key)));
assert.ok(superlatives.length <= 40, "the submit function takes 40 picks at most");

// Search: accents, any word, hyphenated names, two words.
assert.deepEqual(names(findPeople(people, "pena")), ["Ana Peña"]);
assert.deepEqual(names(findPeople(people, "ana")), ["Ana Peña", "Anabel Cruz"]);
assert.deepEqual(names(findPeople(people, "luna")), ["Bea Cruz-Luna"]);
assert.deepEqual(names(findPeople(people, " an cr ")), ["Anabel Cruz"]);
assert.equal(findPeople(people, "  ").length, 3);

// Next open line: forward first, then wraps, then nothing.
const keys = ["a", "b", "c"];
assert.equal(nextOpenKey(keys, {}, null), "a");
assert.equal(nextOpenKey(keys, { a: "1" }, "a"), "b");
assert.equal(nextOpenKey(keys, { b: "1", c: "1" }, "c"), "a");
assert.equal(nextOpenKey(keys, { a: "1", b: "1" }, "c"), null);

assert.deepEqual(cleanPicks({ a: "1", b: "gone", z: "2" }, keys, people), { a: "1" });
assert.deepEqual(cleanPicks(null, keys, people), {});
assert.match(newToken(), /^[0-9a-f]{64}$/);

// Results: order, ties, and lines nobody filled in.
const items = [
  { key: "a", lead: "Who is", text: "the funniest" },
  { key: "b", lead: "Who is", text: "the bookworm" },
  { key: "c", lead: "Most likely to", text: "bring snacks" },
];
const rows = tally(items, [
  { superlative: "a", name: "Bea", count: 1 },
  { superlative: "a", name: "Ana", count: 3 },
  { superlative: "b", name: "Cruz", count: 2 },
  { superlative: "b", name: "Ana", count: 2 },
  { superlative: "retired", name: "Ana", count: 9 },
]);
assert.deepEqual(names(rows[0].leaders), ["Ana"]);
assert.deepEqual(names(rows[0].others), ["Bea"]);
assert.deepEqual(names(rows[1].leaders), ["Ana", "Cruz"]);
assert.equal(rows[2].votes, 0);
assert.equal(
  resultsText(rows),
  [
    "Who is the funniest: Ana (3 votes)",
    "Who is the bookworm: Ana and Cruz (tie, 2 votes each)",
    "Most likely to bring snacks: no votes yet",
  ].join("\n"),
);
console.log("superlatives: all checks passed");
