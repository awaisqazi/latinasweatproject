// Schedule builder · logic tests.  node src/lib/dashboard/test/scheduleBuilder.test.mjs
//
// Covers the MarianaTek upload parser (substitutes, mid-range changes, a
// slot that moved rooms, a holiday gap, legacy and non-class rooms), the
// roster, grid, warning and recommendation helpers, plan readers, CSV
// export, and the data calls against a small fake client.
//
// PRIVACY: every name below is invented for this file.

import {
  WEEK_ORDER,
  readCsvText,
  addDays,
  addMonths,
  buildRoster,
  chicagoToday,
  currentPlan,
  describeChange,
  deleteFormat,
  deleteInstructor,
  deletePlan,
  deletePlanSlot,
  hhmm,
  importHistoryRows,
  instructorLoad,
  isEligible,
  loadMonthBookings,
  loadPlanSlots,
  loadPlans,
  loadRosterRows,
  loadTypeStats,
  minutesOf,
  monthEnd,
  monthLabel,
  monthStart,
  nameKey,
  nextPlanMonth,
  parseScheduleUpload,
  planSummary,
  planToCsv,
  recommendInstructors,
  refillPlan,
  roomMatrix,
  saveFormat,
  saveInstructor,
  savePlanSlot,
  setEligibility,
  setPlanStatus,
  shortDate,
  shortFormatName,
  slotLabel,
  slotWarnings,
  splitInstructors,
  startPlan,
  suggestShortName,
  syncRoster,
  uploadToPlanSlots,
  uploadToRoster,
  weekdayOf,
  SLOT_COLUMNS,
  filterInstructors,
  formatUsage,
  referencePlan,
  rosterCounts,
  checkedFormatShortNames,
  splitHistoryRows,
  unlistedFormats,
  FORMAT_TO_DECIDE,
  isFormatToDecide,
  classRoomOf,
  historyRooms,
  instructorRooms,
  loadHistoryRooms,
  roomWarning,
  roomsFact,
} from "../scheduleBuilder.js";
import { calendarLanes, roomMatchesFilter } from "../spacesAdmin.js";

/* ------------------------------------------------------------------ *
 * tiny test harness (same shape as studioOps.test.mjs)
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
 * invented upload (rows shaped like geminiUtils.parseCSV output)
 * ------------------------------------------------------------------ */

const DAY_TEXT = ["Sunday   ", "Monday   ", "Tuesday  ", "Wednesday", "Thursday ", "Friday   ", "Saturday "];
const LV = "La Villita Room";
const GP = "Gage Park Room";

function row(date, time, instructors, room, type, { sub = false, cap, checked = 10 } = {}) {
  const [m, d, y] = date.split("/").map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const capacity = cap ?? (room === GP ? 35 : 55);
  return {
    Location: "Chicago",
    "Class Date": date,
    "Class Time": time,
    "Class Day of Week": DAY_TEXT[dow],
    Instructors: instructors,
    "Has Substitute?": sub ? "true" : "false",
    Classroom: room,
    "Class Tags": "Standard",
    "Class Is Free?": "false",
    "Class Type": type,
    "Class Category": "",
    "Pending Standard Reservations": "0",
    "Pending Standby Reservations": "0",
    "Pending Waitlist Reservations": "0",
    "Checked In Reservations": String(checked),
    "Late Cancelled Reservations": "0",
    "No Showed Reservations": "1",
    "Admin Holds": "0",
    "Unavailable Holds": "0",
    "Layout Capacity": String(capacity),
    "Actual Capacity": String(capacity),
    "% Utilization": `${((checked / capacity) * 100).toFixed(2)}%`,
  };
}

const CSV_ROWS = [
  // A: steady slot with one substitute (case a).
  row("11/16/2026", "6:00 AM", "Rosa Testwell", LV, "Yoga Sculpt"),
  row("11/23/2026", "6:00 AM", "Rosa Testwell", LV, "Yoga Sculpt"),
  row("11/30/2026", "6:00 AM", "Lupe Sample", LV, "Yoga Sculpt", { sub: true }),
  row("12/7/2026", "6:00 AM", "Rosa Testwell", LV, "Yoga Sculpt"),
  // B: teacher and format change part-way (case b).
  row("11/16/2026", "7:00 AM", "Dee Example", LV, "Trap Camp: High Intensity Strength Training"),
  row("11/23/2026", "7:00 AM", "Dee Example", LV, "Trap Camp: High Intensity Strength Training"),
  row("11/30/2026", "7:00 AM", "Mara Prueba", LV, "Strength Training"),
  row("12/7/2026", "7:00 AM", "Mara Prueba", LV, "Strength Training"),
  // Teacher-only change.
  row("11/17/2026", "6:00 PM", "Ivy Ensayo", GP, "Power Yoga Flow"),
  row("11/24/2026", "6:00 PM", "Ivy Ensayo", GP, "Power Yoga Flow"),
  row("12/1/2026", "6:00 PM", "Nora Ficticia", GP, "Power Yoga Flow"),
  row("12/8/2026", "6:00 PM", "Nora Ficticia", GP, "Power Yoga Flow"),
  // Latest session is a substitute: the regular teacher still wins.
  row("11/18/2026", "7:00 PM", "Olga Inventa", GP, "Restorative Yoga"),
  row("11/25/2026", "7:00 PM", "Olga Inventa", GP, "Restorative Yoga"),
  row("12/2/2026", "7:00 PM", "Olga Inventa", GP, "Restorative Yoga"),
  row("12/9/2026", "7:00 PM", "Pia Suplente", GP, "Restorative Yoga", { sub: true }),
  // Only substitute sessions.
  row("12/11/2026", "12:00 PM", "Pia Suplente", GP, "Chair Yoga / Yoga en Silla Bilingüe", { sub: true }),
  // C: Yoga Flow stops in La Villita after 11/29 and reappears in Gage Park (case c).
  row("11/22/2026", "9:00 AM", "Tess Muestra", LV, "Mat Pilates"),
  row("11/29/2026", "9:00 AM", "Tess Muestra", LV, "Mat Pilates"),
  row("12/6/2026", "9:00 AM", "Tess Muestra", LV, "Mat Pilates"),
  row("11/22/2026", "10:30 AM", "Sol Demo", LV, "Yoga Flow"),
  row("11/29/2026", "10:30 AM", "Sol Demo", LV, "Yoga Flow"),
  row("12/6/2026", "10:30 AM", "Sol Demo", GP, "Yoga Flow"),
  // D: Thursday 11/26 holiday gap (case d). Only the 7:00 ran that day.
  row("11/19/2026", "6:00 AM", "Rosa Testwell", LV, "Yoga Sculpt"),
  row("12/3/2026", "6:00 AM", "Rosa Testwell", LV, "Yoga Sculpt"),
  row("12/10/2026", "6:00 AM", "Rosa Testwell", LV, "Yoga Sculpt"),
  row("11/19/2026", "7:00 AM", "Mara Prueba", LV, "High Intensity Interval Training (HIIT)"),
  row("11/26/2026", "7:00 AM", "Mara Prueba", LV, "High Intensity Interval Training (HIIT)"),
  row("12/10/2026", "7:00 AM", "Mara Prueba", LV, "High Intensity Interval Training (HIIT)"),
  // Shared cell, small layout on the very last session.
  row("12/5/2026", "11:30 AM", "Ana Sample, Bea Sample", GP, "Mommy & Me Yoga", { cap: 15 }),
  row("12/12/2026", "11:30 AM", "Ana Sample, Bea Sample", GP, "Mommy & Me Yoga", { cap: 15 }),
  // Legacy room name maps to La Villita.
  row("12/4/2026", "6:00 PM", "Gil Ficcion", "Little Village Room", "Zumba"),
  row("12/11/2026", "6:00 PM", "Gil Ficcion", "Little Village Room", "Zumba"),
  // Gage Park Friday morning.
  row("12/4/2026", "6:00 AM", "Uma Ejemplo", GP, "Gentle Yoga Flow"),
  row("12/11/2026", "6:00 AM", "Uma Ejemplo", GP, "Gentle Yoga Flow"),
  // Not class rooms, and an unreadable row.
  row("11/20/2026", "5:00 PM", "Cafe Host", "Cafe", "Coffee Social"),
  row("11/27/2026", "5:00 PM", "Cafe Host", "Cafe", "Coffee Social"),
  { ...row("11/20/2026", "6:00 AM", "Rosa Testwell", LV, "Yoga Sculpt"), "Class Date": "soon" },
];

const TODAY = "2026-12-02";
const parsed = parseScheduleUpload(CSV_ROWS, { today: TODAY });
const slotAt = (list, room, dow, time) => list.find((s) => s.room === room && s.day_of_week === dow && s.start_time === time);

/* ------------------------------------------------------------------ *
 * small readers and months
 * ------------------------------------------------------------------ */

describe("readers", () => {
  it("nameKey ignores case and spacing", () => {
    eq(nameKey("  Rosa   TESTWELL "), "rosa testwell");
    eq(nameKey(null), "");
  });
  it("splitInstructors", () => {
    deepEq(splitInstructors("Ana Sample, Bea Sample ,"), ["Ana Sample", "Bea Sample"]);
    deepEq(splitInstructors(null), []);
  });
  it("hhmm and minutesOf", () => {
    eq(hhmm("06:00:00"), "06:00");
    eq(hhmm("6:05"), "06:05");
    eq(hhmm("25:00"), "");
    eq(hhmm(undefined), "");
    eq(minutesOf("18:30:00"), 1110);
  });
  it("WEEK_ORDER starts Monday", () => deepEq([...WEEK_ORDER], [1, 2, 3, 4, 5, 6, 0]));
  it("weekdayOf, addDays, shortDate", () => {
    eq(weekdayOf("2026-11-16"), 1);
    eq(addDays("2026-12-31", 1), "2027-01-01");
    eq(shortDate("2026-12-03"), "Dec 3");
  });
});

describe("months", () => {
  it("monthStart", () => {
    eq(monthStart("2027-02-17"), "2027-02-01");
    eq(monthStart("2027-02"), "2027-02-01");
    eq(monthStart(new Date("2026-12-01T03:00:00Z")), "2026-11-01", "Nov 30 9 PM in Chicago");
    eq(monthStart("nope"), "");
  });
  it("addMonths crosses years both ways", () => {
    eq(addMonths("2026-12-01", 1), "2027-01-01");
    eq(addMonths("2027-01-15", -1), "2026-12-01");
    eq(addMonths("2026-11-01", 14), "2028-01-01");
  });
  it("monthEnd", () => {
    eq(monthEnd("2027-02-01"), "2027-02-28");
    eq(monthEnd("2028-02-10"), "2028-02-29");
  });
  it("monthLabel", () => eq(monthLabel("2027-01-01"), "January 2027"));
  it("nextPlanMonth", () => {
    eq(nextPlanMonth("2026-12-02"), "2027-01-01");
    eq(nextPlanMonth("2026-11-30"), "2026-12-01");
  });
  it("currentPlan picks the latest plan on or before this month", () => {
    const plans = [
      { id: "jan", month: "2027-01-01" },
      { id: "nov", month: "2026-11-01" },
      { id: "dec", month: "2026-12-01" },
    ];
    eq(currentPlan(plans, "2026-12-02").id, "dec");
    eq(currentPlan(plans, "2026-12-31").id, "dec");
    eq(currentPlan(plans, "2027-03-15").id, "jan");
    eq(currentPlan([{ id: "nov", month: "2026-11-01" }], "2027-02-01").id, "nov");
    eq(currentPlan(plans, "2026-10-31"), null);
    eq(currentPlan([], "2026-12-02"), null);
    eq(currentPlan(null, "2026-12-02"), null);
  });
  it("chicagoToday reads Chicago time", () => {
    eq(chicagoToday(new Date("2026-12-03T05:30:00Z")), "2026-12-02");
    ok(/^\d{4}-\d{2}-\d{2}$/.test(chicagoToday()));
  });
});

describe("format names", () => {
  it("built-in short names", () => {
    eq(suggestShortName("High Intensity Interval Training (HIIT)"), "HIIT");
    eq(suggestShortName("trap camp: high intensity strength training"), "Trap Camp");
    eq(suggestShortName("Yoga Sculpt: Sculpting for Longevity"), "Sculpting for Longevity");
    eq(suggestShortName("Chair Yoga / Yoga en Silla Bilingüe"), "Chair Yoga");
    eq(suggestShortName("Yoga Flow"), null);
  });
  it("row short_name wins, then the map, then the name", () => {
    const formats = [{ name: "Mat Pilates", short_name: "Pilates" }, { name: "High Intensity Interval Training (HIIT)", short_name: null }];
    eq(shortFormatName("mat pilates", formats), "Pilates");
    eq(shortFormatName("High Intensity Interval Training (HIIT)", formats), "HIIT");
    eq(shortFormatName("Yoga Flow", formats), "Yoga Flow");
    eq(shortFormatName("Yoga Flow"), "Yoga Flow");
    const roster = buildRoster({ formats: [{ id: "x", name: "Mat Pilates", short_name: "Pilates", room: LV }] });
    eq(shortFormatName("MAT PILATES", roster), "Pilates");
    eq(shortFormatName("Mat Pilates", roster.formatByName), "Pilates");
  });
});

/* ------------------------------------------------------------------ *
 * upload parser
 * ------------------------------------------------------------------ */

describe("parseScheduleUpload", () => {
  it("reads the file and reports skipped rooms and unreadable rows in one line each", () => {
    eq(parsed.ok, true);
    deepEq(parsed.range, { from: "2026-11-16", to: "2026-12-12" });
    eq(parsed.sessionCount, CSV_ROWS.length - 3);
    eq(parsed.errors.length, 2);
    ok(/1 row could not be read \(row 39\)/.test(parsed.errors[0]), parsed.errors[0]);
    ok(/Skipped 2 sessions outside the class rooms \(Cafe: 2\)/.test(parsed.errors[1]), parsed.errors[1]);
    for (const e of parsed.errors) ok(!e.includes("\u2014"), "no em dash");
  });
  it("slot counts: 12 current and 1 ended", () => {
    eq(parsed.slots.length, 12);
    eq(parsed.ended.length, 1);
  });
  it("(a) a substitute does not replace the regular teacher", () => {
    const s = slotAt(parsed.slots, LV, 1, "06:00");
    eq(s.instructor, "Rosa Testwell");
    eq(s.sessions, 4);
    deepEq(s.subs, ["Lupe Sample"]);
    eq(s.note, "");
    deepEq(s.previous, []);
    eq(s.last_date, "2026-12-07");
    eq(s.duration_minutes, 60);
  });
  it("(a) the latest session being a substitute still keeps the regular", () => {
    const s = slotAt(parsed.slots, GP, 3, "19:00");
    eq(s.instructor, "Olga Inventa");
    deepEq(s.subs, ["Pia Suplente"]);
  });
  it("only substitute sessions: latest session plus a note", () => {
    const s = slotAt(parsed.slots, GP, 5, "12:00");
    eq(s.instructor, "Pia Suplente");
    eq(s.note, "Only substitute sessions in the upload");
  });
  it("(b) teacher and format change: latest wins, previous and note filled", () => {
    const s = slotAt(parsed.slots, LV, 1, "07:00");
    eq(s.class_type, "Strength Training");
    eq(s.instructor, "Mara Prueba");
    deepEq(s.previous, [{ instructor: "Dee Example", class_type: "Trap Camp: High Intensity Strength Training", until: "2026-11-23" }]);
    eq(s.note, "Changed from Trap Camp: High Intensity Strength Training with Dee Example on Nov 30");
  });
  it("(b) teacher-only change names the old teacher", () => {
    const s = slotAt(parsed.slots, GP, 2, "18:00");
    eq(s.instructor, "Nora Ficticia");
    eq(s.note, "Changed from Ivy Ensayo on Dec 1");
  });
  it("(c) the La Villita Sunday Yoga Flow is ended, the Gage Park one is current", () => {
    const e = parsed.ended[0];
    deepEq([e.room, e.day_of_week, e.start_time, e.class_type, e.last_date], [LV, 0, "10:30", "Yoga Flow", "2026-11-29"]);
    ok(slotAt(parsed.slots, GP, 0, "10:30"));
    ok(!slotAt(parsed.slots, LV, 0, "10:30"));
    ok(slotAt(parsed.slots, LV, 0, "09:00"), "Mat Pilates kept running");
  });
  it("(c) Yoga Flow's home room comes from current slots, not the larger ended count", () => {
    const f = parsed.formats.find((x) => x.name === "Yoga Flow");
    eq(f.room, GP);
    deepEq(f.rooms, { [LV]: 2, [GP]: 1 });
    eq(f.sessions, 3);
  });
  it("(d) a holiday gap does not end Thursday slots", () => {
    const six = slotAt(parsed.slots, LV, 4, "06:00");
    const seven = slotAt(parsed.slots, LV, 4, "07:00");
    ok(six && seven);
    eq(six.sessions, 3);
    eq(parsed.ended.filter((s) => s.day_of_week === 4).length, 0);
  });
  it("weekday comes from the date, not the text column", () => {
    const bad = parseScheduleUpload([{ ...row("12/7/2026", "6:00 AM", "Rosa Testwell", LV, "Yoga Sculpt"), "Class Day of Week": "Friday" }], { today: TODAY });
    eq(bad.slots[0].day_of_week, 1);
  });
  it("legacy Little Village Room rows land in La Villita", () => {
    const s = slotAt(parsed.slots, LV, 5, "18:00");
    eq(s.class_type, "Zumba");
    eq(parsed.formats.find((f) => f.name === "Zumba").room, LV);
  });
  it("shared cells stay whole on the slot but credit each person", () => {
    const s = slotAt(parsed.slots, GP, 6, "11:30");
    eq(s.instructor, "Ana Sample, Bea Sample");
    const ana = parsed.instructors.find((p) => p.name === "Ana Sample");
    const bea = parsed.instructors.find((p) => p.name === "Bea Sample");
    deepEq([ana.sessions, bea.sessions], [2, 2]);
    deepEq(ana.formats, ["Mommy & Me Yoga"]);
  });
  it("instructor formats include substitute sessions", () => {
    deepEq(parsed.instructors.find((p) => p.name === "Pia Suplente").formats, ["Chair Yoga / Yoga en Silla Bilingüe", "Restorative Yoga"]);
    deepEq(parsed.instructors.find((p) => p.name === "Mara Prueba").formats, ["High Intensity Interval Training (HIIT)", "Strength Training"]);
    ok(!parsed.instructors.some((p) => p.name === "Cafe Host"), "cafe rows skipped");
  });
  it("slots sort by room, Monday-first day, time", () => {
    const keys = parsed.slots.map((s) => `${s.room === LV ? 0 : 1}|${WEEK_ORDER.indexOf(s.day_of_week)}|${s.start_time}`);
    deepEq(keys, [...keys].sort());
  });
  it("room capacity ignores one small-layout class on the last day", () => {
    deepEq(parsed.rooms, [{ name: LV, capacity: 55 }, { name: GP, capacity: 35 }]);
  });
  it("historyRows keep only sessions before today, Cafe included", () => {
    ok(parsed.historyRows.length > 0);
    ok(parsed.historyRows.every((r) => r.session_date < TODAY));
    ok(parsed.historyRows.some((r) => r.classroom === "Cafe"));
    ok(!parsed.historyRows.some((r) => r.session_date === "2026-12-02"));
  });
  it("empty, wrong file and no class rooms", () => {
    const a = parseScheduleUpload([], { today: TODAY });
    eq(a.ok, false);
    eq(a.errors.length, 1);
    const b = parseScheduleUpload([{ Name: "x", Email: "y" }], { today: TODAY });
    eq(b.ok, false);
    ok(/missing the Class Date, Class Time, Classroom, Class Type and Instructors columns/.test(b.errors[0]), b.errors[0]);
    const c = parseScheduleUpload([row("11/20/2026", "5:00 PM", "Cafe Host", "Cafe", "Coffee Social")], { today: TODAY });
    eq(c.ok, false);
    ok(c.errors.some((e) => /No La Villita or Gage Park sessions/.test(e)));
  });
});

describe("upload parser under sloppy input (stress fixes)", () => {
  const HEAD = Object.keys(row("11/16/2026", "6:00 AM", "A", LV, "Yoga Sculpt"));
  const q = (v) => `"${String(v).replace(/"/g, '""')}"`;
  const line = (r) => HEAD.map((h) => q(r[h])).join(",");
  const text = (rows, eol = "\n") => [HEAD.map(q).join(","), ...rows.map(line)].join(eol) + eol;
  const mondays = ["11/16/2026", "11/23/2026", "11/30/2026"];

  it("readCsvText: BOM, CRLF, quoted commas, doubled quotes and line breaks; a short line is reported", () => {
    const rows = [row("11/16/2026", "6:00 AM", "Ana Prueba", LV, "Yoga Sculpt")];
    rows[0]["Class Tags"] = 'Standard, "Holiday"\nLate';
    const t = "\uFEFF" + text(rows, "\r\n") + '"Chicago","11/23/2026"\r\n\r\n';
    const r = readCsvText(t);
    eq(r.rows.length, 1);
    eq(r.rows[0].Location, "Chicago", "BOM removed from the first header");
    eq(r.rows[0]["Class Tags"], 'Standard, "Holiday"\nLate');
    deepEq(r.skipped, [4], "the short line, numbered as in a spreadsheet");
    deepEq(readCsvText(""), { rows: [], skipped: [] });
  });
  it("a line break inside a quoted field on the latest session no longer ends the class", () => {
    const rows = mondays.flatMap((d) => [row(d, "6:00 AM", "Ana Prueba", LV, "Yoga Sculpt"), row(d, "7:00 AM", "Bea Prueba", LV, "Yoga Sculpt")]);
    rows[5]["Class Tags"] = "Standard\nHoliday";
    const p = parseScheduleUpload(text(rows), { today: TODAY });
    deepEq([p.slots.length, p.ended.length, p.sessionCount], [2, 0, 6]);
  });
  it("lines with the wrong number of columns are counted, not silently dropped", () => {
    const rows = mondays.map((d) => row(d, "6:00 AM", "Ana Prueba", LV, "Yoga Sculpt"));
    const p = parseScheduleUpload(text(rows) + '"Chicago","12/7/2026","6:00 AM"\n', { today: TODAY });
    eq(p.ok, true);
    ok(/1 line had the wrong number of columns and was left out \(line 5\)/.test(p.errors[0]), p.errors[0]);
  });
  it("an export that ends on a holiday week does not end every class that skipped the holiday", () => {
    const rows = [];
    for (const d of ["11/5/2026", "11/12/2026", "11/19/2026", "11/26/2026"]) {
      for (const t of d === "11/26/2026" ? ["9:00 AM"] : ["6:00 AM", "9:00 AM", "5:30 PM", "6:30 PM"]) rows.push(row(d, t, "Ana Prueba", LV, "Yoga Sculpt"));
    }
    const p = parseScheduleUpload(rows, { today: TODAY });
    deepEq([p.slots.length, p.ended.length], [4, 0]);
  });
  it("a one-off class on a short day goes to ended with a note; a class that stopped on a full day still ends", () => {
    const rows = [];
    for (const d of ["11/5/2026", "11/12/2026", "11/19/2026"]) for (const t of ["6:00 AM", "9:00 AM", "5:30 PM", "6:30 PM"]) rows.push(row(d, t, "Ana Prueba", LV, "Yoga Sculpt"));
    rows.push(row("11/26/2026", "10:00 AM", "Ana Prueba", LV, "Yoga Sculpt"));
    for (const t of ["6:00 AM", "9:00 AM", "5:30 PM"]) rows.push(row("12/3/2026", t, "Ana Prueba", LV, "Yoga Sculpt"));
    const p = parseScheduleUpload(rows, { today: TODAY });
    deepEq(p.slots.map((s) => s.start_time), ["06:00", "09:00", "17:30"]);
    deepEq(p.ended.map((s) => s.start_time).sort(), ["10:00", "18:30"]);
    eq(p.ended.find((s) => s.start_time === "10:00").note, "Only ran on Nov 26, a day with fewer classes than usual");
  });
  it("a name suffix stays with the name ('Dana Lopez, Jr.' is one person)", () => {
    deepEq(splitInstructors("Dana Lopez, Jr., Bea Prueba"), ["Dana Lopez, Jr.", "Bea Prueba"]);
    deepEq(splitInstructors("Ana Prueba, Sr, Bo Ruiz, III"), ["Ana Prueba, Sr", "Bo Ruiz, III"]);
    const p = parseScheduleUpload(mondays.map((d) => row(d, "6:00 AM", "Dana Lopez, Jr.", LV, "Yoga Sculpt")), { today: TODAY });
    deepEq(p.instructors.map((x) => x.name), ["Dana Lopez, Jr."]);
  });
  it("impossible dates and 24 hour times with AM/PM are unreadable rows, not guessed", () => {
    const p = parseScheduleUpload([row("2/30/2026", "6:00 AM", "Ana Prueba", LV, "Yoga Sculpt"), row("11/16/2026", "13:00 PM", "Ana Prueba", LV, "Yoga Sculpt"), row("11/16/2026", "0:30 AM", "Ana Prueba", LV, "Yoga Sculpt")], { today: TODAY });
    eq(p.ok, false);
    ok(/3 rows could not be read \(row 2, 3, 4\)/.test(p.errors[0]), p.errors[0]);
    eq(p.historyRows.length, 0, "no impossible date reaches class_history");
  });
  it("a zero capacity (cancelled) session does not set the room's capacity", () => {
    const rows = [row("11/16/2026", "6:00 AM", "Ana Prueba", LV, "Yoga Sculpt"), row("11/23/2026", "6:00 AM", "", LV, "Yoga Sculpt", { cap: 0 })];
    eq(parseScheduleUpload(rows, { today: TODAY }).rooms[0].capacity, null);
    rows.push(row("11/22/2026", "9:00 AM", "Ana Prueba", LV, "Yoga Sculpt"));
    eq(parseScheduleUpload(rows, { today: TODAY }).rooms[0].capacity, 55);
  });
});

describe("upload payloads", () => {
  it("uploadToPlanSlots leaves ended slots out unless asked", () => {
    const slots = uploadToPlanSlots(parsed);
    eq(slots.length, 12);
    deepEq(Object.keys(slots[0]).sort(), ["class_type", "day_of_week", "duration_minutes", "instructor", "room", "start_time"]);
    eq(uploadToPlanSlots(parsed, { includeEnded: true }).length, 13);
    deepEq(uploadToPlanSlots(null), []);
  });
  it("uploadToRoster carries rooms and short names", () => {
    const r = uploadToRoster(parsed);
    deepEq(r.formats.find((f) => f.name.startsWith("Trap")), { name: "Trap Camp: High Intensity Strength Training", room: LV, short_name: "Trap Camp" });
    deepEq(r.formats.find((f) => f.name === "Yoga Flow"), { name: "Yoga Flow", room: GP, short_name: null });
    eq(r.instructors.length, parsed.instructors.length);
  });
});

/* ------------------------------------------------------------------ *
 * roster, grid, warnings, recommendations
 * ------------------------------------------------------------------ */

const FORMATS = [
  { id: "f-sculpt", name: "Yoga Sculpt", short_name: null, room: LV, sort_order: 1 },
  { id: "f-flow", name: "Yoga Flow", short_name: null, room: GP, sort_order: 2 },
  { id: "f-power", name: "Power Yoga Flow", short_name: "Power", room: GP, sort_order: 3 },
  { id: "f-pilates", name: "Mat Pilates", short_name: "Pilates", room: LV, sort_order: 0 },
];
const INSTRUCTORS = [
  { id: "i-rosa", name: "Rosa Testwell", status: "active", weekly_max: 3 },
  { id: "i-mara", name: "Mara Prueba", status: "active", weekly_max: null },
  { id: "i-nora", name: "Nora Ficticia", status: "active", weekly_max: null },
  { id: "i-olga", name: "Olga Inventa", status: "paused", weekly_max: null },
  { id: "i-ivy", name: "Ivy Ensayo", status: "former", weekly_max: null },
  { id: "i-uma", name: "Uma Ejemplo", status: "active", weekly_max: 1 },
];
const LINKS = [
  { instructor_id: "i-rosa", format_id: "f-sculpt" },
  { instructor_id: "i-rosa", format_id: "f-pilates" },
  { instructor_id: "i-mara", format_id: "f-sculpt" },
  { instructor_id: "i-nora", format_id: "f-flow" },
  { instructor_id: "i-nora", format_id: "f-power" },
  { instructor_id: "i-olga", format_id: "f-flow" },
  { instructor_id: "i-uma", format_id: "f-flow" },
  { instructor_id: "i-uma", format_id: "f-gone" },
];
const roster = buildRoster({ formats: FORMATS, instructors: INSTRUCTORS, links: LINKS });

const P = (id, room, dow, time, type, instructor, extra = {}) => ({
  id, plan_id: "plan-dec", room, day_of_week: dow, start_time: time, duration_minutes: 60,
  class_type: type, instructor, active: true, carried_instructor: instructor, carried_class_type: type, notes: null, ...extra,
});
const PLAN = [
  P("p1", LV, 1, "06:00:00", "Yoga Sculpt", "Rosa Testwell"),
  P("p2", GP, 1, "06:30:00", "Yoga Flow", "Nora Ficticia"),
  P("p3", LV, 1, "07:00:00", "Yoga Sculpt", null, { carried_instructor: "Mara Prueba" }),
  P("p4", LV, 3, "06:00:00", "Yoga Sculpt", "Rosa Testwell"),
  P("p5", GP, 1, "18:00:00", "Yoga Flow", "Rosa Testwell"),
  P("p6", LV, 2, "06:00:00", "Yoga Flow", "Uma Ejemplo"),
  P("p7", GP, 4, "07:00:00", "Yoga Flow", "Olga Inventa"),
  P("p8", GP, 5, "07:00:00", "Restorative Yoga", "Kit Nadie", { carried_instructor: null, carried_class_type: null }),
  P("p9", GP, 6, "09:00:00", "Yoga Flow", "Uma Ejemplo", { active: false }),
];
const byId = (id) => PLAN.find((s) => s.id === id);

describe("buildRoster", () => {
  it("sorts and indexes formats and instructors", () => {
    deepEq(roster.formats.map((f) => f.name), ["Mat Pilates", "Yoga Sculpt", "Yoga Flow", "Power Yoga Flow"]);
    eq(roster.formatByName.get("yoga flow").id, "f-flow");
    eq(roster.formatById.get("f-power").name, "Power Yoga Flow");
    eq(roster.instructorByName.get(nameKey(" ROSA testwell ")).id, "i-rosa");
    eq(roster.instructorById.get("i-mara").name, "Mara Prueba");
    deepEq(roster.instructors.map((p) => p.name)[0], "Ivy Ensayo");
  });
  it("formatIds and formatNames, unknown format ids dropped", () => {
    const rosa = roster.instructorByName.get("rosa testwell");
    ok(rosa.formatIds instanceof Set);
    deepEq(rosa.formatNames, ["Mat Pilates", "Yoga Sculpt"]);
    deepEq([...roster.instructorByName.get("uma ejemplo").formatIds], ["f-flow"]);
    ok(isEligible(rosa, "yoga sculpt", roster));
    ok(!isEligible(rosa, "Yoga Flow", roster));
  });
  it("copes with nothing", () => {
    const r = buildRoster();
    eq(r.formats.length, 0);
    eq(r.instructorByName.size, 0);
  });
});

describe("roomMatrix", () => {
  it("active slots only, sorted times, cell lookup with either time form", () => {
    const m = roomMatrix(PLAN, GP);
    deepEq(m.times, ["06:30", "07:00", "18:00"]);
    eq(m.count, 4);
    eq(m.openCount, 0);
    eq(m.cell(1, "06:30").id, "p2");
    eq(m.cell(1, "06:30:00").id, "p2");
    eq(m.cell(6, "09:00"), undefined, "inactive slot hidden");
    deepEq([...m.days], [...WEEK_ORDER]);
    eq(roomMatrix(PLAN, LV).openCount, 1);
  });
});

describe("instructorLoad", () => {
  it("groups by person, Monday first, skips inactive", () => {
    const load = instructorLoad(PLAN);
    deepEq(load.get("rosa testwell").map((s) => s.id), ["p1", "p5", "p4"]);
    deepEq(load.get("uma ejemplo").map((s) => s.id), ["p6"]);
  });
  it("credits each person in a shared cell", () => {
    const load = instructorLoad([P("x", GP, 6, "11:30", "Yoga Flow", "Ana Sample, Bea Sample")]);
    ok(load.has("ana sample") && load.has("bea sample"));
  });
});

describe("slotWarnings", () => {
  const kinds = (w) => w.map((x) => x.kind);
  it("a clean slot has none", () => deepEq(slotWarnings(byId("p1"), { planSlots: PLAN, roster }), []));
  it("format in the wrong room", () => {
    const w = slotWarnings(byId("p6"), { planSlots: PLAN, roster });
    ok(w.some((x) => x.kind === "room_format" && x.message === "Yoga Flow is a Gage Park Room format"), JSON.stringify(w));
  });
  it("not checked off", () => {
    const w = slotWarnings(byId("p5"), { planSlots: PLAN, roster });
    deepEq(w, [{ kind: "not_eligible", message: "Not checked off for Yoga Flow" }]);
  });
  it("unknown format and unknown instructor", () => {
    deepEq(kinds(slotWarnings(byId("p8"), { planSlots: PLAN, roster })), ["unknown_format", "unknown_instructor"]);
    eq(slotWarnings(byId("p8"), { planSlots: PLAN, roster })[1].message, "Kit Nadie is not on the instructor list");
  });
  it("inactive instructor", () => {
    deepEq(slotWarnings(byId("p7"), { planSlots: PLAN, roster }), [{ kind: "instructor_inactive", message: "Olga Inventa is paused" }]);
    const former = slotWarnings({ ...byId("p7"), id: "z", instructor: "ivy ensayo" }, { planSlots: PLAN, roster });
    ok(former.some((x) => x.message === "Ivy Ensayo is a former instructor"));
  });
  it("double booked across rooms, names the other class", () => {
    const s = P("new", GP, 1, "06:30", "Yoga Flow", " rosa TESTWELL ");
    const w = slotWarnings(s, { planSlots: PLAN, roster });
    ok(w.some((x) => x.kind === "double_booked" && x.message === "Also teaching Yoga Sculpt in La Villita at 6:00 AM"), JSON.stringify(w));
  });
  it("back to back is not double booked", () => {
    const w = slotWarnings({ ...byId("p3"), instructor: "Rosa Testwell" }, { planSlots: PLAN, roster });
    ok(!w.some((x) => x.kind === "double_booked"));
  });
  it("over weekly max counts this slot once", () => {
    const w = slotWarnings({ ...byId("p3"), instructor: "Rosa Testwell" }, { planSlots: PLAN, roster });
    ok(w.some((x) => x.kind === "over_weekly_max" && x.message === "Teaches 4 a week, over their max of 3"), JSON.stringify(w));
    const own = slotWarnings(byId("p1"), { planSlots: PLAN, roster });
    ok(!own.some((x) => x.kind === "over_weekly_max"), "3 of 3 is fine");
  });
  it("open slot only gets format, room and booking warnings", () => {
    const open = { ...byId("p6"), id: "o", instructor: null };
    deepEq(kinds(slotWarnings(open, { planSlots: PLAN, roster })), ["room_format"]);
  });
  it("booking clash: right room, right weekday, overlapping time, inside the plan month", () => {
    const plan = { month: "2026-12-01" };
    const bookings = [
      // Mon Dec 7 2026, 5:30 to 7:00 AM Chicago (CST, UTC-6)
      { id: "b1", title: "Winter Workshop", space: GP, starts_at: "2026-12-07T11:30:00Z", ends_at: "2026-12-07T13:00:00Z" },
      { id: "b2", title: "Winter Workshop", space: GP, starts_at: "2026-12-14T11:30:00Z", ends_at: "2026-12-14T13:00:00Z" },
      // Tuesday, same time: wrong weekday
      { id: "b3", title: "Tuesday Talk", space: GP, starts_at: "2026-12-08T11:30:00Z", ends_at: "2026-12-08T13:00:00Z" },
      // Monday in January: outside the plan month
      { id: "b4", title: "New Year Retreat", space: GP, starts_at: "2027-01-04T11:30:00Z", ends_at: "2027-01-04T13:00:00Z" },
      // Same Monday in the other room
      { id: "b5", title: "Other Room", space: LV, starts_at: "2026-12-07T11:30:00Z", ends_at: "2026-12-07T13:00:00Z" },
      // Same Monday, ends right when class starts
      { id: "b6", title: "Early Bird", space: GP, starts_at: "2026-12-21T11:00:00Z", ends_at: "2026-12-21T12:30:00Z" },
    ];
    const w = slotWarnings(byId("p2"), { planSlots: PLAN, roster, bookings, plan }).filter((x) => x.kind === "booking_clash");
    deepEq(w.map((x) => x.message), ["Room booked for Winter Workshop on Dec 7", "Room booked for Winter Workshop on Dec 14"]);
    const tue = slotWarnings(P("t", GP, 2, "06:30", "Yoga Flow", null), { planSlots: PLAN, roster, bookings, plan });
    deepEq(tue.map((x) => x.message), ["Room booked for Tuesday Talk on Dec 8"]);
  });
  it("a booking spanning several days lists each matching date", () => {
    const bookings = [{ title: "Teacher Training", space: LV, starts_at: "2026-12-06T15:00:00Z", ends_at: "2026-12-15T02:00:00Z" }];
    const w = slotWarnings(byId("p1"), { planSlots: PLAN, roster, bookings, plan: { month: "2026-12-01" } });
    deepEq(w.map((x) => x.message), ["Room booked for Teacher Training on Dec 7 and Dec 14"]);
  });
  it("works without a roster", () => deepEq(slotWarnings(byId("p8"), { planSlots: PLAN }), []));
});

describe("recommendInstructors", () => {
  const names = (list) => list.map((r) => r.instructor.name);
  it("ranks eligible people, carried holder first, weekly max pushes down", () => {
    const r = recommendInstructors({ slot: byId("p3"), planSlots: PLAN, roster });
    deepEq(names(r.recommended), ["Mara Prueba", "Rosa Testwell"]);
    const mara = r.recommended[0];
    eq(mara.score, 140);
    deepEq(mara.reasons, ["Held this slot last month", "Not on this plan yet"]);
    const rosa = r.recommended[1];
    eq(rosa.load, 3);
    eq(rosa.score, 100 + 10 + 6 - 9 - 60);
    deepEq(rosa.reasons, [
      "Teaches Yoga Sculpt elsewhere in this plan",
      "Back to back with 6:00 AM Yoga Sculpt",
      "Teaches 3 a week in this plan",
      "At their weekly max of 3",
    ]);
  });
  it("not eligible and clashing people drop out; others sorted by name", () => {
    const r = recommendInstructors({ slot: byId("p3"), planSlots: PLAN, roster });
    deepEq(names(r.others), ["Uma Ejemplo"]);
    ok(!names(r.others).includes("Nora Ficticia"), "Nora teaches 6:30 in Gage Park");
    ok(!names([...r.recommended, ...r.busy, ...r.others]).includes("Olga Inventa"), "paused, not assigned");
    ok(!names([...r.recommended, ...r.busy, ...r.others]).includes("Ivy Ensayo"), "former");
  });
  it("busy: eligible but teaching an overlapping class in the other room", () => {
    const plan = [...PLAN, P("px", GP, 1, "06:30", "Power Yoga Flow", "Mara Prueba")];
    const r = recommendInstructors({ slot: byId("p1"), planSlots: plan.filter((s) => s.id !== "p2"), roster });
    deepEq(names(r.busy), ["Mara Prueba"]);
    eq(r.busy[0].reasons[0], "Teaching Power Yoga Flow in Gage Park at 6:30 AM");
    eq(r.busy[0].clash.id, "px");
    const rosa = r.recommended.find((x) => x.instructor.name === "Rosa Testwell");
    ok(rosa.current && !rosa.clash, "own slot is not a clash");
    eq(rosa.load, 2);
  });
  it("same start time on other days and same day bonuses", () => {
    const slot = P("q", LV, 5, "06:00", "Yoga Sculpt", null);
    const r = recommendInstructors({ slot, planSlots: PLAN, roster });
    const rosa = r.recommended.find((x) => x.instructor.name === "Rosa Testwell");
    ok(rosa.reasons.includes("Already teaches 6:00 AM on Mon, Wed"), JSON.stringify(rosa.reasons));
    const late = recommendInstructors({ slot: P("q2", LV, 1, "12:00", "Yoga Sculpt", null), planSlots: PLAN, roster });
    ok(late.recommended.find((x) => x.instructor.name === "Rosa Testwell").reasons.includes("Already teaching on Monday"));
  });
  it("history adds a capped bonus with a reason", () => {
    const typeStats = [
      { instructor: "rosa testwell", class_type: "YOGA SCULPT", sessions: 12, avg_checked_in: 18 },
      { instructor: "Mara Prueba", class_type: "Yoga Sculpt", sessions: 200, avg_checked_in: 90 },
    ];
    const r = recommendInstructors({ slot: byId("p3"), planSlots: PLAN, roster, typeStats });
    const rosa = r.recommended.find((x) => x.instructor.name === "Rosa Testwell");
    eq(rosa.score, 47 + 9 + 1.2);
    ok(rosa.reasons.includes("Avg 18 checked in over 12 Yoga Sculpt classes"));
    eq(r.recommended[0].score, 140 + 15 + 5, "caps at 15 and 5");
  });
  it("inactive current assignee is still listed, flagged current", () => {
    const r = recommendInstructors({ slot: byId("p7"), planSlots: PLAN, roster });
    const olga = r.recommended.find((x) => x.instructor.name === "Olga Inventa");
    ok(olga && olga.current && olga.eligible);
  });
  it("case-insensitive current assignee and carried holder", () => {
    const slot = { ...byId("p1"), instructor: "  ROSA testwell", carried_instructor: "rosa  testwell" };
    const r = recommendInstructors({ slot, planSlots: PLAN, roster });
    const rosa = r.recommended[0];
    eq(rosa.instructor.name, "Rosa Testwell");
    ok(rosa.current);
    ok(rosa.reasons.includes("Held this slot last month"));
  });
  it("empty input", () => {
    deepEq(recommendInstructors({}), { recommended: [], busy: [], others: [] });
    const r = recommendInstructors({ slot: P("u", GP, 1, "09:00", "Unknown Format", null), planSlots: [], roster });
    eq(r.recommended.length, 0);
    eq(r.others.length, 4, "every active person, none eligible");
  });
});

/* ------------------------------------------------------------------ *
 * plan readers
 * ------------------------------------------------------------------ */

describe("describeChange", () => {
  it("every case", () => {
    eq(describeChange(byId("p1")), null);
    eq(describeChange(byId("p8")), "New slot");
    eq(describeChange(byId("p3")), "Was Mara Prueba");
    eq(describeChange({ ...byId("p1"), instructor: "Mara Prueba", carried_instructor: null }), "Was open");
    eq(describeChange({ ...byId("p1"), class_type: "Mat Pilates" }), "Was Yoga Sculpt");
    eq(describeChange({ ...byId("p1"), class_type: "Mat Pilates", instructor: "Mara Prueba" }), "Was Yoga Sculpt with Rosa Testwell");
    eq(describeChange({ ...byId("p1"), instructor: " rosa testwell " }), null, "case only is no change");
    eq(describeChange({ ...byId("p1"), instructor: "B Two, A One", carried_instructor: "a one, b two" }), null, "order in a shared cell");
  });
});

describe("planSummary", () => {
  it("counts", () => {
    const s = planSummary(PLAN, roster);
    eq(s.total, 8);
    eq(s.open, 1);
    deepEq(s.byRoom, { [LV]: { total: 4, open: 1 }, [GP]: { total: 4, open: 0 } });
    eq(s.instructors, 5, "Rosa, Nora, Uma, Olga, Kit");
    eq(s.changed, 2, "p3 and p8");
    eq(s.warningSlots, 4, "p5 p6 p7 p8");
    // p6 (Yoga Flow in La Villita, Uma only teaches in Gage Park) also says
    // "Not checked off for La Villita" since the room rule.
    eq(s.warnings, 6);
  });
});

describe("slotLabel and planToCsv", () => {
  it("slotLabel", () => {
    eq(slotLabel(byId("p1")), "Mon 6:00 AM · La Villita");
    eq(slotLabel(byId("p5")), "Mon 6:00 PM · Gage Park");
  });
  it("planToCsv sorts by room, Monday first, time, and quotes", () => {
    const csv = planToCsv([
      ...PLAN,
      P("s1", LV, 0, "08:00", "Yoga Sculpt", "Ana Sample, Bea Sample", { notes: 'Bring "blocks"' }),
    ]);
    const lines = csv.trim().split("\r\n");
    eq(lines[0], "Day,Time,Room,Class,Instructor,Minutes,Notes");
    eq(lines.length, 1 + 9);
    eq(lines[1], "Monday,6:00 AM,La Villita Room,Yoga Sculpt,Rosa Testwell,60,");
    eq(lines[5], 'Sunday,8:00 AM,La Villita Room,Yoga Sculpt,"Ana Sample, Bea Sample",60,"Bring ""blocks"""');
    ok(lines[4].startsWith("Wednesday,6:00 AM,La Villita Room"));
    ok(lines[6].startsWith("Monday,6:30 AM,Gage Park Room"));
    ok(!csv.includes("Saturday"), "inactive slot left out");
    ok(csv.endsWith("\r\n"));
  });
});

describe("format to decide", () => {
  const U = (id, room, dow, time, instructor = null, extra = {}) =>
    P(id, room, dow, time, FORMAT_TO_DECIDE, instructor, { carried_instructor: null, carried_class_type: null, ...extra });
  const withNew = [...PLAN, U("u1", LV, 2, "09:15"), U("u2", GP, 6, "16:00", "Rosa Testwell"), U("u3", GP, 0, "16:00", null, { class_type: "  format TO decide " })];
  it("the constant and its test", () => {
    eq(FORMAT_TO_DECIDE, "Format to decide");
    ok(isFormatToDecide("Format to decide"));
    ok(isFormatToDecide("  format  to DECIDE "));
    ok(!isFormatToDecide("Yoga Flow"));
    ok(!isFormatToDecide(""));
    ok(!isFormatToDecide(null));
  });
  it("slotWarnings: not an unknown format, no room or check-off warning", () => {
    deepEq(slotWarnings(withNew.find((s) => s.id === "u1"), { planSlots: withNew, roster }), []);
    const w = slotWarnings(withNew.find((s) => s.id === "u2"), { planSlots: withNew, roster });
    ok(!w.some((x) => ["unknown_format", "room_format", "not_eligible"].includes(x.kind)), JSON.stringify(w));
    deepEq(slotWarnings(withNew.find((s) => s.id === "u3"), { planSlots: withNew, roster }), []);
  });
  it("slotWarnings: a person on it still gets their own checks", () => {
    const busy = [...withNew, U("u4", LV, 1, "06:00", "Kit Nadie")];
    deepEq(slotWarnings(busy.find((s) => s.id === "u4"), { planSlots: busy, roster }).map((x) => x.kind), ["unknown_instructor"]);
  });
  it("unlistedFormats never lists it", () => {
    const list = unlistedFormats(withNew, roster);
    ok(!list.some((u) => isFormatToDecide(u.name)), JSON.stringify(list));
    deepEq(list, unlistedFormats(PLAN, roster), "same as without the new classes");
  });
  it("planSummary counts them as undecided, not as warnings", () => {
    const open = withNew.filter((s) => s.id !== "u2");
    const before = planSummary(PLAN, roster);
    const after = planSummary(open, roster);
    eq(before.undecided, 0);
    eq(after.undecided, 2);
    eq(planSummary(withNew, roster).undecided, 3);
    eq(after.total, before.total + 2);
    eq(after.open, before.open + 2);
    eq(after.warnings, before.warnings);
    eq(after.warningSlots, before.warningSlots);
    eq(after.changed, before.changed + 2, "new slots read as changes since the start");
  });
  it("formatUsage ignores it", () => {
    const a = formatUsage(roster, PLAN);
    const b = formatUsage(roster, withNew);
    deepEq([...b.entries()], [...a.entries()]);
  });
  it("planToCsv: empty Class cell, Notes say so", () => {
    const csv = planToCsv([U("u1", LV, 2, "09:15"), U("u5", GP, 2, "09:15", null, { notes: "Try a new class" })]);
    const lines = csv.trim().split("\r\n");
    eq(lines[1], "Tuesday,9:15 AM,La Villita Room,,,60,Format to decide");
    eq(lines[2], "Tuesday,9:15 AM,Gage Park Room,,,60,Format to decide. Try a new class");
  });
  it("saveFormat refuses the reserved name", async () => {
    const c = fakeClient();
    const r = await saveFormat(c, { name: " format to decide ", room: LV });
    ok(/kept for classes whose format is not picked yet/.test(r.error), r.error);
    eq(c.calls.length, 0, "nothing sent");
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
    for (const m of ["select", "eq", "gte", "lt", "gt", "order", "insert", "update", "delete", "upsert", "single", "maybeSingle", "in"]) {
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
      return Promise.resolve(a);
    },
  };
}

describe("data calls: plans", () => {
  it("loadPlans orders by month and turns failures into a sentence", async () => {
    const c = fakeClient({ schedule_plans: { data: [{ id: "a" }], error: null } });
    const r = await loadPlans(c);
    deepEq(c.calls.map((x) => x[0]), ["from", "select", "order"]);
    deepEq(c.calls[2], ["order", "month", { ascending: true }]);
    deepEq(r, { data: [{ id: "a" }], error: null, code: null });
    const bad = await loadPlans(fakeClient({ schedule_plans: "throw" }));
    ok(/Could not load the schedule plans/.test(bad.error));
    const denied = await loadPlans(fakeClient({ schedule_plans: { data: null, error: { code: "42501", message: "x" } } }));
    deepEq(denied, { data: [], error: "Your account does not have Studio Spaces access.", code: "42501" });
    ok(/Could not load/.test((await loadPlans(null)).error));
  });
  it("loadPlanSlots filters by plan and normalizes times", async () => {
    const c = fakeClient({ class_schedule_slots: { data: [{ id: "s", start_time: "06:00:00" }], error: null } });
    const r = await loadPlanSlots(c, "plan-1");
    deepEq(c.calls[1], ["select", SLOT_COLUMNS]);
    deepEq(c.calls[2], ["eq", "plan_id", "plan-1"]);
    eq(r.data[0].start_time, "06:00");
  });
  it("startPlan sends the RPC arguments and passes readable errors through", async () => {
    const c = fakeClient({ "rpc:start_schedule_plan": { data: { plan_id: "p", month: "2027-01-01", slots: 2, skipped: [] }, error: null } });
    const r = await startPlan(c, { month: "2027-01-19", source: "upload", sourceNote: "  file.csv ", slots: [{ room: LV }] });
    deepEq(c.calls[0], ["rpc", "start_schedule_plan", { p_month: "2027-01-01", p_source: "upload", p_source_note: "file.csv", p_slots: [{ room: LV }], p_copy_from: null }]);
    eq(r.data.slots, 2);
    const copy = fakeClient();
    await startPlan(copy, { month: "2027-01-01", source: "copy", slots: [{ room: LV }], copyFrom: "p0" });
    eq(copy.calls[0][2].p_slots, null, "slots only for uploads");
    eq(copy.calls[0][2].p_copy_from, "p0");
    const dup = await startPlan(fakeClient({ "rpc:start_schedule_plan": { data: null, error: { code: "23505", message: "A plan for Jan 2027 already exists." } } }), { month: "2027-01-01", source: "blank" });
    deepEq(dup, { data: null, error: "A plan for Jan 2027 already exists.", code: "23505" });
    const none = await startPlan(fakeClient({ "rpc:start_schedule_plan": { data: null, error: { code: "P0002", message: "There is no earlier plan to copy." } } }), { month: "2027-01-01", source: "copy" });
    eq(none.error, "There is no earlier plan to copy.");
    const odd = await startPlan(fakeClient({ "rpc:start_schedule_plan": { data: null, error: { code: "XX000", message: "internal stack" } } }), { month: "2027-01-01", source: "blank" });
    ok(/Could not start the plan/.test(odd.error), "internal errors are not shown");
  });
  it("refillPlan, deletePlan", async () => {
    const c = fakeClient({ "rpc:refill_schedule_plan": { data: { slots: 0, skipped: [] }, error: null }, "rpc:delete_schedule_plan": { data: { deleted: true, slots: 3 }, error: null } });
    await refillPlan(c, { planId: "p", source: "blank" });
    deepEq(c.calls[0], ["rpc", "refill_schedule_plan", { p_plan_id: "p", p_source: "blank", p_source_note: null, p_slots: null, p_copy_from: null }]);
    deepEq((await deletePlan(c, "p")).data, { deleted: true, slots: 3 });
    deepEq(c.calls[1], ["rpc", "delete_schedule_plan", { p_plan_id: "p" }]);
    ok(/Could not delete the plan/.test((await deletePlan(fakeClient({ "rpc:delete_schedule_plan": "throw" }), "p")).error));
  });
  it("setPlanStatus validates and needs a row back", async () => {
    eq((await setPlanStatus(fakeClient(), "p", "live")).error, "Pick draft or final.");
    const c = fakeClient({ schedule_plans: { data: { id: "p", status: "final" }, error: null } });
    eq((await setPlanStatus(c, "p", "final")).data.status, "final");
    deepEq(c.calls.slice(1, 3), [["update", { status: "final" }], ["eq", "id", "p"]]);
    ok(/not updated/.test((await setPlanStatus(fakeClient({ schedule_plans: { data: null, error: null } }), "p", "final")).error));
  });
});

describe("data calls: slots", () => {
  const draft = { day_of_week: 1, start_time: "6:00", class_type: " Yoga Sculpt ", instructor: " ", room: LV, notes: "" };
  it("savePlanSlot inserts with plan_id when there is no id", async () => {
    const c = fakeClient({ class_schedule_slots: { data: { id: "n", start_time: "06:00:00" }, error: null } });
    const r = await savePlanSlot(c, "plan-1", draft);
    deepEq(c.calls[1], ["insert", { day_of_week: 1, start_time: "06:00", duration_minutes: 60, class_type: "Yoga Sculpt", instructor: null, room: LV, notes: null, active: true, plan_id: "plan-1" }]);
    eq(c.calls[c.calls.length - 1][0], "single");
    eq(r.data.start_time, "06:00");
  });
  it("savePlanSlot updates by id", async () => {
    const c = fakeClient({ class_schedule_slots: { data: { id: "s1", start_time: "07:00:00" }, error: null } });
    await savePlanSlot(c, "plan-1", { ...draft, id: "s1", start_time: "07:00:00", instructor: "Mara Prueba" });
    eq(c.calls[1][0], "update");
    eq(c.calls[1][1].instructor, "Mara Prueba");
    ok(!("plan_id" in c.calls[1][1]));
    deepEq(c.calls[2], ["eq", "id", "s1"]);
  });
  it("savePlanSlot maps an overlap to a readable sentence", async () => {
    const c = fakeClient({ class_schedule_slots: { data: null, error: { code: "23P01", message: "La Villita Room already holds Yoga Sculpt at 06:00 AM for 60 minutes on that day" } } });
    const r = await savePlanSlot(c, "plan-1", draft);
    deepEq(r, { data: null, error: "La Villita Room already holds Yoga Sculpt at 6:00 AM for 60 minutes on that day.", code: "23P01" });
  });
  it("savePlanSlot validates before calling", async () => {
    const c = fakeClient();
    eq((await savePlanSlot(c, "p", { ...draft, start_time: "" })).error, "Pick a day and a start time.");
    eq((await savePlanSlot(c, "p", { ...draft, day_of_week: 7 })).error, "Pick a day and a start time.");
    eq((await savePlanSlot(c, "p", { ...draft, class_type: "" })).error, "Pick a class format.");
    eq((await savePlanSlot(c, "p", { ...draft, room: "Cafe" })).error, "Pick La Villita or Gage Park.");
    eq(c.calls.length, 0);
  });
  it("deletePlanSlot needs a removed row", async () => {
    const c = fakeClient({ class_schedule_slots: { data: [{ id: "s" }], error: null } });
    eq((await deletePlanSlot(c, "s")).error, null);
    deepEq(c.calls, [["from", "class_schedule_slots"], ["delete"], ["eq", "id", "s"], ["select", "id"]]);
    ok(/not removed/.test((await deletePlanSlot(fakeClient({ class_schedule_slots: { data: [], error: null } }), "s")).error));
  });
});

describe("data calls: roster", () => {
  it("loadRosterRows loads three tables", async () => {
    const c = fakeClient({ class_formats: { data: FORMATS, error: null }, studio_instructors: { data: INSTRUCTORS, error: null }, instructor_formats: { data: LINKS, error: null } });
    const r = await loadRosterRows(c);
    eq(r.error, null);
    eq(r.data.formats.length, 4);
    eq(r.data.links.length, LINKS.length);
    deepEq(c.calls.filter((x) => x[0] === "from").map((x) => x[1]), ["class_formats", "studio_instructors", "instructor_formats"]);
    const bad = await loadRosterRows(fakeClient({ class_formats: { data: null, error: { message: "x" } }, "*": { data: [], error: null } }));
    eq(bad.data, null);
    ok(/Could not load the instructors/.test(bad.error));
  });
  it("loadTypeStats returns instructor_types and never fails", async () => {
    const c = fakeClient({ "rpc:get_class_history_stats": { data: { instructor_types: [{ instructor: "a" }] }, error: null } });
    deepEq((await loadTypeStats(c, { since: "2026-11-16" })).data, [{ instructor: "a" }]);
    deepEq(c.calls[0], ["rpc", "get_class_history_stats", { p_since: "2026-11-16" }]);
    deepEq(await loadTypeStats(fakeClient({ "rpc:get_class_history_stats": { data: null, error: { code: "42501" } } })), { data: [], error: null, code: null });
    deepEq(await loadTypeStats(fakeClient({ "rpc:get_class_history_stats": "throw" })), { data: [], error: null, code: null });
  });
  it("loadMonthBookings pads the query and keeps only bookings in the Chicago month", async () => {
    const rows = [
      { id: "in", starts_at: "2026-12-07T11:30:00Z", ends_at: "2026-12-07T13:00:00Z" },
      { id: "nov30", starts_at: "2026-12-01T03:00:00Z", ends_at: "2026-12-01T05:00:00Z" }, // Nov 30 evening in Chicago
      { id: "jan1", starts_at: "2027-01-01T03:00:00Z", ends_at: "2027-01-01T04:00:00Z" }, // Dec 31 evening in Chicago
      { id: "jan2", starts_at: "2027-01-01T07:00:00Z", ends_at: "2027-01-01T08:00:00Z" }, // Jan 1 in Chicago
    ];
    const c = fakeClient({ space_bookings: { data: rows, error: null } });
    const r = await loadMonthBookings(c, "2026-12-01");
    deepEq(r.data.map((b) => b.id), ["in", "jan1"]);
    deepEq(c.calls.find((x) => x[0] === "lt"), ["lt", "starts_at", "2027-01-02T00:00:00Z"]);
    deepEq(c.calls.find((x) => x[0] === "gt"), ["gt", "ends_at", "2026-11-30T00:00:00Z"]);
  });
  it("syncRoster sends both lists", async () => {
    const c = fakeClient({ "rpc:sync_schedule_roster": { data: { formats_added: 1, instructors_added: 2, checks_added: 3 }, error: null } });
    const roster2 = uploadToRoster(parsed);
    eq((await syncRoster(c, roster2)).data.checks_added, 3);
    deepEq(c.calls[0][2], { p_formats: roster2.formats, p_instructors: roster2.instructors });
  });
  it("setEligibility upserts on and deletes off", async () => {
    const c = fakeClient({ instructor_formats: { data: null, error: null } });
    deepEq((await setEligibility(c, "i", "f", true)).data, { on: true });
    deepEq(c.calls[1], ["upsert", { instructor_id: "i", format_id: "f", source: "manual" }, { onConflict: "instructor_id,format_id", ignoreDuplicates: true }]);
    const d = fakeClient({ instructor_formats: { data: null, error: null } });
    await setEligibility(d, "i", "f", false);
    deepEq(d.calls.slice(1), [["delete"], ["eq", "instructor_id", "i"], ["eq", "format_id", "f"]]);
  });
  it("saveInstructor cleans the payload and names duplicates", async () => {
    const c = fakeClient({ studio_instructors: { data: { id: "i" }, error: null } });
    await saveInstructor(c, { name: "  Rosa   Testwell ", email: " ", status: "bogus", weekly_max: "4", notes: " Mornings " });
    deepEq(c.calls[1], ["insert", { name: "Rosa Testwell", email: null, phone: null, status: "active", weekly_max: 4, notes: "Mornings" }]);
    const dup = await saveInstructor(fakeClient({ studio_instructors: { data: null, error: { code: "23505", message: "duplicate key" } } }), { name: "Rosa" });
    eq(dup.error, "There is already an instructor with that name.");
    eq((await saveInstructor(fakeClient(), { name: " " })).error, "Add the instructor's name.");
    const upd = fakeClient({ studio_instructors: { data: { id: "i" }, error: null } });
    await saveInstructor(upd, { id: "i", name: "Rosa", weekly_max: "" });
    eq(upd.calls[1][0], "update");
    eq(upd.calls[1][1].weekly_max, null);
  });
  it("saveFormat validates the room and names duplicates", async () => {
    eq((await saveFormat(fakeClient(), { name: "Yoga Flow", room: "Cafe" })).error, "Pick La Villita or Gage Park.");
    const c = fakeClient({ class_formats: { data: { id: "f" }, error: null } });
    await saveFormat(c, { name: "Yoga Flow", room: GP, short_name: "", sort_order: "2" });
    deepEq(c.calls[1], ["insert", { name: "Yoga Flow", short_name: null, room: GP, duration_minutes: 60, active: true, sort_order: 2 }]);
    const dup = await saveFormat(fakeClient({ class_formats: { data: null, error: { code: "23505" } } }), { name: "Yoga Flow", room: GP });
    eq(dup.error, "There is already a class format with that name.");
  });
  it("deleteInstructor and deleteFormat need a removed row", async () => {
    eq((await deleteInstructor(fakeClient({ studio_instructors: { data: [{ id: "i" }], error: null } }), "i")).error, null);
    ok(/not removed/.test((await deleteFormat(fakeClient({ class_formats: { data: [], error: null } }), "f")).error));
    ok(/Could not remove this class format/.test((await deleteFormat(fakeClient({ class_formats: "throw" }), "f")).error));
  });
});

describe("importHistoryRows", () => {
  it("upserts in batches of 500 with the dedupe key", async () => {
    const rows = Array.from({ length: 1203 }, (_, i) => ({ i }));
    const c = fakeClient({ class_history: { data: null, error: null } });
    const r = await importHistoryRows(c, rows);
    deepEq(r, { data: { sent: 1203, batches: 3 }, error: null, code: null });
    const ups = c.calls.filter((x) => x[0] === "upsert");
    deepEq(ups.map((x) => x[1].length), [500, 500, 203]);
    deepEq(ups[0][2], { onConflict: "session_date,start_time,classroom,class_type,instructors", ignoreDuplicates: true });
  });
  it("stops at the first failed batch and says how far it got", async () => {
    let n = 0;
    const c = fakeClient({ class_history: () => (++n === 2 ? { data: null, error: { code: "42501" } } : { data: null, error: null }) });
    const r = await importHistoryRows(c, Array.from({ length: 1100 }, () => ({})));
    deepEq(r, { data: { sent: 500, batches: 1 }, error: "Your account does not have Studio Spaces access.", code: "42501" });
    deepEq(await importHistoryRows(fakeClient(), []), { data: { sent: 0, batches: 0 }, error: null, code: null });
  });
  it("works on parsed.historyRows", async () => {
    const c = fakeClient({ class_history: { data: null, error: null } });
    eq((await importHistoryRows(c, parsed.historyRows)).data.sent, parsed.historyRows.length);
  });
});


/* ------------------------------------------------------------------ *
 * roster views and calendar lanes (stage 3)
 * ------------------------------------------------------------------ */

describe("roster views", () => {
  const load = instructorLoad(PLAN);
  const names = (list) => list.map((p) => p.name);
  it("referencePlan picks the plan in force, else the latest", () => {
    const plans = [{ id: "a", month: "2026-12-01" }, { id: "b", month: "2027-01-01" }];
    eq(referencePlan(plans, "2026-12-02").id, "a");
    eq(referencePlan(plans, "2027-02-10").id, "b");
    eq(referencePlan(plans, "2026-11-02").id, "b");
    eq(referencePlan([], "2026-12-02"), null);
  });
  it("filterInstructors defaults to active people", () => {
    deepEq(names(filterInstructors(roster)), ["Mara Prueba", "Nora Ficticia", "Rosa Testwell", "Uma Ejemplo"]);
    deepEq(names(filterInstructors(roster, { status: "former" })), ["Ivy Ensayo"]);
    eq(filterInstructors(roster, { status: "all" }).length, 6);
  });
  it("filterInstructors by name, format and plan", () => {
    deepEq(names(filterInstructors(roster, { query: "  RO " })), ["Rosa Testwell"]);
    deepEq(names(filterInstructors(roster, { formatId: "f-sculpt" })), ["Mara Prueba", "Rosa Testwell"]);
    deepEq(names(filterInstructors(roster, { notOnPlan: true, load })), ["Mara Prueba"]);
    deepEq(names(filterInstructors(roster, { formatId: "f-flow", status: "paused" })), ["Olga Inventa"]);
  });
  it("nothing checked off counts active formats only", () => {
    eq(filterInstructors(roster, { nothingChecked: true }).length, 0);
    const archived = buildRoster({ formats: FORMATS.map((f) => (f.id === "f-flow" ? { ...f, active: false } : f)), instructors: INSTRUCTORS, links: LINKS });
    deepEq(names(filterInstructors(archived, { nothingChecked: true })), ["Uma Ejemplo"]);
  });
  it("rosterCounts leaves former people out", () => {
    deepEq(rosterCounts(roster, load), { total: 5, onPlan: 4, nothingChecked: 0, former: 1 });
    deepEq(rosterCounts(buildRoster()), { total: 0, onPlan: 0, nothingChecked: 0, former: 0 });
  });
  it("checkedFormatShortNames lists active checked formats, short names, in roster order", () => {
    deepEq(checkedFormatShortNames(roster.instructorById.get("i-rosa"), roster), ["Pilates", "Yoga Sculpt"]);
    deepEq(checkedFormatShortNames(roster.instructorById.get("i-nora"), roster), ["Yoga Flow", "Power"]);
    deepEq(checkedFormatShortNames(roster.instructorById.get("i-ivy"), roster), []);
    deepEq(checkedFormatShortNames(roster.instructorById.get("i-uma"), roster), ["Yoga Flow"], "a link to a deleted format is left out");
    const archived = buildRoster({ formats: FORMATS.map((f) => (f.id === "f-flow" ? { ...f, active: false } : f)), instructors: INSTRUCTORS, links: LINKS });
    deepEq(checkedFormatShortNames(archived.instructorById.get("i-nora"), archived), ["Power"], "archived formats are left out");
    deepEq(checkedFormatShortNames(null, roster), []);
    deepEq(checkedFormatShortNames({ formatIds: new Set(["f-sculpt"]) }, null), []);
  });
  it("formatUsage counts check marks and active plan slots", () => {
    const u = formatUsage(roster, PLAN);
    deepEq(u.get("f-sculpt"), { instructors: 2, weekly: 3 });
    deepEq(u.get("f-flow"), { instructors: 3, weekly: 4 });
    deepEq(u.get("f-power"), { instructors: 1, weekly: 0 });
    eq(u.has("f-gone"), false);
  });
  it("unlistedFormats names classes missing from the list, with their main room", () => {
    deepEq(unlistedFormats(PLAN, roster), [{ name: "Restorative Yoga", room: GP, count: 1 }]);
    const more = [
      ...PLAN,
      P("z1", LV, 2, "18:00:00", "Zumba", "Rosa Testwell"),
      P("z2", LV, 4, "18:00:00", " zumba ", "Rosa Testwell"),
      P("z3", GP, 4, "18:00:00", "Zumba", "Rosa Testwell"),
      P("z4", GP, 6, "18:00:00", "Salsa", null, { active: false }),
    ];
    deepEq(unlistedFormats(more, roster), [
      { name: "Zumba", room: LV, count: 3 },
      { name: "Restorative Yoga", room: GP, count: 1 },
    ]);
    deepEq(unlistedFormats([], roster), []);
  });
  it("splitHistoryRows keeps only sessions before today as past", () => {
    const r = splitHistoryRows([{ session_date: "2026-12-01" }, { session_date: "2026-12-02" }, { session_date: "2026-12-09" }, {}], "2026-12-02");
    deepEq(r.past.map((x) => x.session_date), ["2026-12-01", undefined]);
    deepEq(r.future.map((x) => x.session_date), ["2026-12-02", "2026-12-09"]);
  });
});

describe("calendar lanes", () => {
  it("room filter: La Villita also matches the old Little Village room", () => {
    ok(roomMatchesFilter("all", "Cafe"));
    ok(roomMatchesFilter("La Villita Room", "Little Village Room"));
    ok(!roomMatchesFilter("Gage Park Room", "Little Village Room"));
    ok(!roomMatchesFilter("Little Village Room", "La Villita Room"));
  });
  it("Mural Park weeks: La Villita and Gage Park, extras only with content", () => {
    deepEq(calendarLanes({ weekStartStr: "2026-11-15" }), [LV, GP]);
    deepEq(calendarLanes({ weekStartStr: "2026-11-22", contentRooms: ["Cafe", LV] }), [LV, GP, "Cafe"]);
    deepEq(calendarLanes({ weekStartStr: "2026-11-15", contentRooms: ["Little Village Room"] }), [LV, GP, "Little Village Room"]);
  });
  it("Morgan Street weeks: Little Village and Gage Park", () => {
    deepEq(calendarLanes({ weekStartStr: "2026-11-08" }), ["Little Village Room", GP]);
    deepEq(calendarLanes({ weekStartStr: "2026-11-08", contentRooms: ["Cafe"] }), ["Little Village Room", GP, "Cafe"]);
    deepEq(calendarLanes({ weekStartStr: "2026-11-08", contentRooms: [LV] }), ["Little Village Room", GP, LV]);
  });
  it("a room filter shows one lane", () => {
    deepEq(calendarLanes({ weekStartStr: "2026-11-22", filter: GP }), [GP]);
    deepEq(calendarLanes({ weekStartStr: "2026-11-22", filter: LV }), [LV]);
    deepEq(calendarLanes({ weekStartStr: "2026-11-08", filter: LV }), ["Little Village Room"]);
  });
});

/* ------------------------------------------------------------------ *
 * rooms a person may teach in (same rule as
 * app_private.class_request_rooms in 20261208130000_class_request_rooms.sql)
 * ------------------------------------------------------------------ */

describe("room eligibility", () => {
  const HIST = [
    // Mara: sculpt checks only; history in the old Little Village Room
    { instructor: "Mara Prueba", class_type: "Yoga Sculpt", classroom: "Little Village Room", sessions: 3 },
    // Ivy (nothing checked): an unknown class type, old strength room, odd spacing
    { instructor: "  ivy   ENSAYO ", class_type: "Old Bootcamp", classroom: " little village room ", sessions: 1 },
    // Kit is not on the roster: ignored
    { instructor: "Kit Nadie", class_type: "Yoga Flow", classroom: "Gage Park Room", sessions: 4 },
    // Rosa (LV checks): a known flow format in an unknown room counts for Gage Park
    { instructor: "Rosa Testwell", class_type: "yoga  flow", classroom: "Studio B", sessions: 1 },
    // The Cafe and blanks count for nothing
    { instructor: "Olga Inventa", class_type: "Community Talk", classroom: "Cafe", sessions: 1 },
    { instructor: "", class_type: "Yoga Sculpt", classroom: "La Villita Room", sessions: 1 },
  ];
  const withHist = buildRoster({ formats: FORMATS, instructors: INSTRUCTORS, links: LINKS, history: HIST });
  const rooms = (r, name) => r.instructorByName.get(nameKey(name)).rooms;

  it("classRoomOf maps old and new room names, else null", () => {
    eq(classRoomOf("Little Village Room"), LV);
    eq(classRoomOf(" la villita "), LV);
    eq(classRoomOf("GAGE PARK ROOM"), GP);
    eq(classRoomOf("Cafe"), null);
    eq(classRoomOf(null), null);
  });
  it("historyRooms reads format home rooms and recorded rooms", () => {
    const m = historyRooms(HIST, withHist.formatByName);
    deepEq([...m.get("ivy ensayo")], [LV]);
    deepEq([...m.get("rosa testwell")], [GP]);
    ok(!m.has("olga inventa") && !m.has(""));
    deepEq([...m.get("kit nadie")].sort(), [GP]);
    eq(historyRooms(null).size, 0);
  });
  it("check marks alone without history", () => {
    deepEq(rooms(roster, "Rosa Testwell"), [LV]);
    deepEq(rooms(roster, "Nora Ficticia"), [GP]);
    deepEq(rooms(roster, "Ivy Ensayo"), []);
    eq(roster.historyLoaded, false);
  });
  it("check marks plus history, in studio order", () => {
    eq(withHist.historyLoaded, true);
    deepEq(rooms(withHist, "Rosa Testwell"), [LV, GP]);
    deepEq(rooms(withHist, "Mara Prueba"), [LV]);
    deepEq(rooms(withHist, "Ivy Ensayo"), [LV]);
    deepEq(rooms(withHist, "Olga Inventa"), [GP]);
    deepEq(rooms(withHist, "Uma Ejemplo"), [GP], "f-gone is not a format");
  });
  it("instructorRooms on its own", () => {
    const formatById = new Map(FORMATS.map((f) => [f.id, f]));
    deepEq(instructorRooms({ name: "X", formatIds: new Set(["f-power"]), formatById }), [GP]);
    deepEq(instructorRooms({ name: "x", taught: new Map([["x", new Set([GP, LV])]]) }), [LV, GP]);
    deepEq(instructorRooms(), []);
  });
  it("roomsFact", () => {
    eq(roomsFact([LV]), "La Villita");
    eq(roomsFact([GP]), "Gage Park");
    eq(roomsFact([GP, LV]), "Both");
    eq(roomsFact([]), "No room on file");
    eq(roomsFact(null), "No room on file");
  });
  it("roomWarning only when rooms are on file and the room is not one", () => {
    eq(roomWarning({ rooms: [GP] }, LV), "Not checked off for La Villita");
    eq(roomWarning({ rooms: [LV] }, GP), "Not checked off for Gage Park");
    eq(roomWarning({ rooms: [LV] }, LV), null);
    eq(roomWarning({ rooms: [] }, LV), null, "nothing on file");
    eq(roomWarning(null, LV), null);
    eq(roomWarning({ rooms: [GP] }, "Cafe"), null);
  });
  it("slotWarnings: room warning for a format in the wrong room, not on top of the format one", () => {
    deepEq(slotWarnings(byId("p6"), { planSlots: PLAN, roster }).map((w) => w.kind), ["room_format", "room_not_eligible"]);
    eq(slotWarnings(byId("p6"), { planSlots: PLAN, roster }).find((w) => w.kind === "room_not_eligible").message, "Not checked off for La Villita");
    // p5: Rosa on Yoga Flow (not checked off): the format warning only
    ok(!slotWarnings(byId("p5"), { planSlots: PLAN, roster }).some((w) => w.kind === "room_not_eligible"));
    // with history Rosa may teach in Gage Park: still the format warning only
    const undecided = { ...byId("p5"), id: "u", class_type: FORMAT_TO_DECIDE, instructor: "Mara Prueba, Nora Ficticia" };
    deepEq(slotWarnings(undecided, { planSlots: PLAN, roster: withHist }).map((w) => w.message), ["Mara Prueba is not checked off for Gage Park"]);
  });
  it("recommendInstructors: a room warning as a reason, scores unchanged", () => {
    const slot = { ...byId("p6"), instructor: null };
    const a = recommendInstructors({ slot, planSlots: PLAN, roster });
    const uma = [...a.recommended, ...a.busy, ...a.others].find((r) => r.instructor.id === "i-uma");
    eq(uma.roomWarning, "Not checked off for La Villita");
    eq(uma.reasons[0], "Not checked off for La Villita");
    const rosa = [...a.recommended, ...a.busy, ...a.others].find((r) => r.instructor.id === "i-rosa");
    eq(rosa.roomWarning, null);
    const ivy = [...a.recommended, ...a.busy, ...a.others].find((r) => r.instructor.id === "i-ivy");
    eq(ivy, undefined, "former, not a candidate");
  });
  it("loadHistoryRooms answers rows, or null without failing", async () => {
    const c = fakeClient({ "rpc:get_instructor_history_rooms": { data: [{ instructor: "a" }], error: null } });
    deepEq((await loadHistoryRooms(c)).data, [{ instructor: "a" }]);
    deepEq(c.calls[0], ["rpc", "get_instructor_history_rooms", undefined]);
    deepEq(await loadHistoryRooms(fakeClient({ "rpc:get_instructor_history_rooms": { data: null, error: { code: "PGRST202" } } })), { data: null, error: null, code: "PGRST202" });
    deepEq(await loadHistoryRooms(fakeClient({ "rpc:get_instructor_history_rooms": "throw" })), { data: null, error: null, code: null });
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
