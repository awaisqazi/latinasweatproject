// Offline: node --test src/lib/test/classGuide.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { classGuide, levels, needs } from "../../data/classGuide.js";
import { bookableIds, filterClasses, levelLine, paceLine, paceLines, schedulePath } from "../classGuide.js";

test("every class is complete and uses known levels, needs and lines", () => {
  const levelIds = levels.map((l) => l.id);
  const needIds = needs.map((n) => n.id);
  for (const c of classGuide) {
    for (const k of ["slug", "name", "short", "pace", "best"]) assert.ok(c[k], `${c.slug} ${k}`);
    assert.ok(c.expect.length, c.slug);
    assert.ok(levelIds.includes(c.level), c.slug);
    assert.ok(c.needs.length && c.needs.every((n) => needIds.includes(n)), c.slug);
    assert.ok(paceLines.includes(c.line), c.slug);
    if (c.onSchedule) assert.ok(c.typeId, `${c.slug} needs a MarianaTek type`);
  }
  assert.equal(new Set(classGuide.map((c) => c.slug)).size, classGuide.length);
});

test("copy rules: no em dashes, nothing called free", () => {
  const text = JSON.stringify({ classGuide, levels, needs });
  assert.ok(!text.includes("\u2014"));
  assert.ok(!/\bfree (class|yoga)/i.test(text));
});

test("every level and every need leads to a class people can book", () => {
  for (const l of levels) assert.ok(bookableIds(filterClasses(classGuide, { level: l.id })).length, l.name);
  for (const n of needs) assert.ok(bookableIds(filterClasses(classGuide, { need: n.id })).length, n.id);
});

test("filters combine", () => {
  assert.equal(filterClasses(classGuide).length, classGuide.length);
  const both = filterClasses(classGuide, { level: 1, need: "strength" });
  assert.deepEqual(both.map((c) => c.slug), ["sculpting-for-longevity"]);
});

test("classes off the schedule are never in a schedule link", () => {
  const ids = bookableIds(classGuide);
  assert.ok(!ids.includes(5924) && !ids.includes(6485) && !ids.includes(null));
});

test("schedule link carries the filter the widget reads", () => {
  assert.equal(schedulePath([]), "schedule#class-levels");
  const path = schedulePath([5955, 5890, 5955]);
  const mt = new URL(path, "https://example.com/").searchParams.get("_mt");
  assert.equal(mt, "/schedule/daily/48541?classType=5890,5955&locations=48717");
});

test("pace lines stay inside their box", () => {
  for (const kind of paceLines) {
    for (const p of paceLine(kind, 200, 48).slice(1).split("L")) {
      const [x, y] = p.split(" ").map(Number);
      assert.ok(x >= 0 && x <= 200 && y >= 0 && y <= 48, `${kind} ${p}`);
    }
  }
  assert.throws(() => paceLine("nope"));
});

test("the three parts of the long line join up", () => {
  const ends = [1, 2, 3].map((n) => {
    const pts = levelLine(n).slice(1).split("L").map((p) => Number(p.split(" ")[1]));
    return [pts[0], pts.at(-1)];
  });
  assert.equal(ends[0][1], ends[1][0]);
  assert.equal(ends[1][1], ends[2][0]);
});
