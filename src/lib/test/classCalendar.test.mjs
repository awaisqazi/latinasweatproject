// Offline: node --test src/lib/test/classCalendar.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { calendarFile, googleLink, readClassLink } from "../classCalendar.js";

test("reads the words the emails fill in", () => {
    const c = readClassLink("?t=6:00 PM&d=January 6, 2027&c=Yoga Sculpt");
    assert.deepEqual([c.name, c.start, c.end, c.dateText, c.timeText],
        ["Yoga Sculpt", "20270106T180000", "20270106T184500", "Wednesday, January 6", "6:00 PM"]);
});

test("reads the same link however a mail app encodes it", () => {
    for (const q of ["?t=6%3A00%20PM&d=January%206%2C%202027&c=Yoga%20Sculpt", "?t=6:00+PM&d=January+6,+2027&c=Yoga+Sculpt", "?t=6:00%20PM&amp;d=January%206,%202027&amp;c=Yoga%20Sculpt"])
        assert.equal(readClassLink(q).start, "20270106T180000", q);
});

test("keeps the whole class name, even with & or = or accents", () => {
    assert.equal(readClassLink("?t=9:30 AM&d=March 14, 2027&c=Barre & Burn = Fun").name, "Barre & Burn = Fun");
    assert.equal(readClassLink("?t=9:30 AM&d=March 14, 2027&c=Yoga%20en%20Espa%C3%B1ol").name, "Yoga en Español");
    assert.equal(readClassLink("?t=9:30 AM&d=March 14, 2027&c=100% Core").name, "100% Core");
});

test("noon, midnight and a class that passes midnight", () => {
    assert.equal(readClassLink("?t=12:00 PM&d=May 1, 2027&c=A").start, "20270501T120000");
    assert.equal(readClassLink("?t=12:15 AM&d=May 1, 2027&c=A").start, "20270501T001500");
    assert.equal(readClassLink("?t=11:30 PM&d=December 31, 2027&c=A").end, "20280101T001500");
});

test("says no to a link that is broken or not filled in", () => {
    for (const q of ["", "?c=Yoga", "?t=6:00 PM&c=Yoga", "?t=25:00 PM&d=May 1, 2027&c=Y", "?t=6:00 PM&d=February 30, 2027&c=Y", "?t=6:00 PM&d=May 1, 2027&c=", "?t={{class_time}}&d={{class_full_date}}&c={{class_name}}", "?t=6:00 PM&d=May 1, 2027&c=<b>x"])
        assert.equal(readClassLink(q), null, q);
});

test("the Google link and the calendar file carry the Chicago time", () => {
    const c = readClassLink("?t=6:00 PM&d=July 6, 2027&c=Barre, Core & More");
    const g = new URL(googleLink(c)).searchParams;
    assert.equal(g.get("dates"), "20270706T180000/20270706T184500");
    assert.equal(g.get("ctz"), "America/Chicago");
    assert.equal(g.get("text"), "Barre, Core & More at LSP");
    const f = calendarFile(c, new Date("2027-01-01T00:00:00Z"));
    assert.match(f, /DTSTART;TZID=America\/Chicago:20270706T180000\r\n/);
    assert.match(f, /SUMMARY:Barre\\, Core & More at LSP\r\n/);
    assert.ok(f.split("\r\n").every((l) => new TextEncoder().encode(l).length <= 75));
    assert.equal(f.split("BEGIN:VEVENT").length, 2);
    assert.match(f, /TRIGGER:-PT1800M\r\n/); // 6 pm class: 30 hours back is noon the day before
});
