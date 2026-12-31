// Private events · which space is open.
//   node src/lib/dashboard/test/privateEventRooms.test.mjs
// PRIVACY: every name and event below is invented for this file.

import { buildRoster } from "../scheduleBuilder.js";
import { lengthTo, readSpaceTimes, roomOptions, sameDay, untilOf } from "../privateEventRooms.js";

let passed = 0;
const failures = [];
const ok = (name, cond, extra = "") => (cond ? (passed += 1) : failures.push(`${name} ${extra}`));
const eq = (name, a, b) => ok(name, JSON.stringify(a) === JSON.stringify(b), `(got ${JSON.stringify(a)}, wanted ${JSON.stringify(b)})`);

// 2027-03-04 is a Thursday.
const DATE = "2027-03-04";
const LV = "La Villita Room";
const GP = "Gage Park Room";
const ES = "Event space";
const roster = buildRoster({ formats: [{ id: "f1", name: "Yoga Flow", room: GP }, { id: "f2", name: "Sculpt", room: LV }] });
const plans = [{ id: "p3", month: "2027-03-01", status: "final", ends_on: null }];
const slot = (id, time, room, extra = {}) => ({ id, plan_id: "p3", day_of_week: 4, start_time: time, duration_minutes: 60, class_type: "Sculpt", instructor: "Ana Prueba", room, active: true, ...extra });
const slots = [slot("a", "17:00", LV), slot("b", "18:00", LV), slot("c", "09:00", GP, { class_type: "Yoga Flow" })];
const event = (x = {}) => ({ id: "e1", event_name: "Demo Co", event_date: DATE, start_time: "18:00", duration_minutes: 45, place: "", instructors_needed: 1, format_name: "", headcount: "", ...x });
const run = (e, x = {}) => roomOptions({ event: event(e), plans, slotsByPlan: new Map([["p3", slots]]), roster, ...x });
const at = (r, place) => r.options.find((o) => o.place === place);
const other = (x = {}) => ({ id: "e2", event_name: "Otra Fiesta", status: "planning", event_date: DATE, start_time: "19:00", duration_minutes: 300, place: ES, instructors_needed: 0, ...x });

/* ---------------- the form's times ---------------- */
eq("a range", readSpaceTimes("7pm to 12am"), { start: "19:00", length: 300 });
eq("setup to cleanup", readSpaceTimes("Set up 4p. Start time 6p. Ending/clean up 11p."), { start: "16:00", length: 420 });
eq("minutes and dots", readSpaceTimes("6:30 p.m. - 9:00 p.m."), { start: "18:30", length: 150 });
for (const s of ["6 to 9pm", "6pm", "6pm or 7pm", "noon to 3pm", "9pm to 6pm", "6pm to 9pm, 60 people", "", null, "5 a.m. to 11 p.m."]) eq(`not read: ${s}`, readSpaceTimes(s), null);
eq("until", [untilOf({ start_time: "19:00", duration_minutes: 300 }), untilOf({ start_time: "19:00", duration_minutes: "" })], ["00:00", ""]);
eq("length", [lengthTo("19:00", "00:00"), lengthTo("16:00", "23:00"), lengthTo("16:00", "")], [300, 420, ""]);

/* ---------------- a class for a group ---------------- */
let r = run({});
eq("no date: nothing", run({ event_date: "" }).state, "incomplete");
eq("taken, and by what", [at(r, LV).state, at(r, LV).lines], ["taken", ["Sculpt, 6:00 to 7:00 PM"]]);
eq("when it is open", at(r, LV).openAt, "before 5:00 PM and after 7:00 PM");
eq("open", [at(r, GP).status, at(r, GP).lines], ["Open", []]);
eq("the event space is not called open", at(r, ES).status, "Nothing saved then");
eq("the open room is suggested first", [r.pick, r.options.map((o) => o.place)], [GP, [GP, ES, LV]]);
r = run({ start_time: "12:00", format_name: "Sculpt" });
eq("the format's room", [r.pick, r.why], [LV, "Sculpt is usually taught here. It has 55 class spots."]);
r = run({ start_time: "12:00", format_name: "Yoga Flow", headcount: 40 });
eq("too many for it: the bigger one", [r.pick, r.why, at(r, GP).small], [LV, "40 guests fit in its 55 class spots.", true]);
r = run({ start_time: "12:00", headcount: 80 });
eq("too many for both", [r.pick, r.why], [ES, "80 guests are more than either class room has spots for."]);
r = run({ headcount: 50 });
eq("the big room is taken", [r.pick, r.why], [ES, "No class room is open then with enough spots."]);
r = run({ start_time: "19:00" });
ok("right after a class is said", /Tight: right after Sculpt, 6:00 to 7:00 PM/.test(at(r, LV).lines[0]) && at(r, LV).state === "open", JSON.stringify(at(r, LV)));
eq("no length: the usual one", [run({ duration_minutes: "" }).assumed, at(run({ duration_minutes: "" }), LV).state], [true, "taken"]);
r = run({ start_time: "" });
eq("no time: that day", [r.timed, at(r, LV).status, at(r, LV).openAt, at(r, ES).status], [false, "Part of the day", "before 5:00 PM and after 7:00 PM", "Nothing saved that day"]);
eq("and no room is suggested yet", [r.pick, r.why], ["", "Add the time to see which room is open."]);

/* ---------------- only the space ---------------- */
const only = { instructors_needed: 0, start_time: "18:00", duration_minutes: 300 };
r = run(only);
eq("the event space", [r.pick, r.why], [ES, "It is the space we offer for private events."]);
r = run(only, { events: [other()] });
eq("taken by a private event", [at(r, ES).lines, r.pick], [["Otra Fiesta, 7:00 PM to 12:00 AM the next day"], ""]);
eq("a class room is only mentioned", r.why, "The event space is taken. Gage Park Room is open, if a class room suits the event.");
eq("not by itself, a cancelled one or another day", ["e1", "x", "y"].map((id, i) => at(run(only, { events: [other({ id, ...(i === 1 ? { status: "cancelled" } : i === 2 ? { event_date: "2027-03-06" } : {}) })] }), ES).state), ["open", "open", "open"]);
r = run(only, { events: [other({ start_time: "" })] });
eq("no time saved: not sure", [at(r, ES).state, at(r, ES).lines, r.pick], ["unknown", ["Otra Fiesta is there that day, with no start time saved."], ""]);
r = run({ ...only, duration_minutes: "" });
eq("a rental's length is never guessed", [r.timed, r.pick], [false, ES]);
r = run({ ...only, start_time: "20:00" }, { events: [other({ event_date: "2027-03-05", start_time: "00:30" })] });
eq("past midnight reaches the next day", at(r, ES).state, "taken");
eq("a group inside a class is that class", at(run({ start_time: "18:00" }, { events: [other({ place: LV, in_class: true, start_time: "18:00", duration_minutes: 60 })] }), LV).lines, ["Sculpt, 6:00 to 7:00 PM"]);

/* ---------------- bookings and what did not load ---------------- */
const booking = { space: GP, title: "Teacher training", starts_at: "2027-03-05T00:00:00Z", ends_at: "2027-03-05T02:00:00Z" };
r = run({}, { bookings: [booking] });
eq("a booking", at(r, GP).lines, ["Booked for Teacher training, 6:00 to 8:00 PM"]);
eq("both rooms taken: the event space", [r.pick, r.why], [ES, "Both class rooms are taken then."]);
eq("its own booking does not count", at(run({ event_name: "Teacher Training" }, { bookings: [booking] }), GP).state, "open");
r = run({}, { bookings: null });
eq("bookings missing: not sure, and no suggestion", [at(r, GP).state, r.pick], ["unknown", ""]);
r = run({}, { slotsByPlan: new Map() });
ok("classes missing", at(r, LV).state === "unknown" && /did not load/.test(at(r, LV).lines[0]) && r.pick === "");
ok("no plan", /no schedule plan for February 2027/.test(at(run({ event_date: "2027-02-11" }), LV).lines[0]));
ok("plans missing", /did not load/.test(at(run({}, { plans: null }), LV).lines[0]));
ok("a carried plan is said", /no plan for May 2027 yet/.test(run({ event_date: "2027-05-06" }).notes[0]));
r = run({}, { bookings: [booking], events: [other({ start_time: "17:00" })] });
eq("nothing open", [r.pick, r.why], ["", "Nothing is open then. The closest start that works is 5:15 PM, in the Gage Park Room."]);
eq("a rental: the event space's next opening", run({ instructors_needed: 0, start_time: "18:00", duration_minutes: 120 }, { events: [other({ duration_minutes: 60 })] }).why, "The event space is taken. Gage Park Room is open, if a class room suits the event. The closest start that works is 5:00 PM, in the event space at Mural Park.");

/* ---------------- two requests, one day ---------------- */
const same = sameDay([{ id: "a", status: "new", date_text: "x" }, { id: "b", status: "new", date_text: "x" }, { id: "c", status: "declined", date_text: "x" }], { id: "a" }, DATE, { readDate: () => DATE, title: (q) => q.id });
eq("the other new one", same, ["b"]);

if (failures.length) {
  console.error(`FAIL  ${failures.length} of ${passed + failures.length}\n  - ${failures.join("\n  - ")}`);
  process.exit(1);
}
console.log(`PASS  ${passed} of ${passed} checks passed`);
