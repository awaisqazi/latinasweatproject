// Private events planner · conflict check and ranking.
//   node src/lib/dashboard/test/privateEvents.test.mjs
// PRIVACY: every name, client and event below is invented for this file.

import { buildRoster } from "../scheduleBuilder.js";
import {
  CAPS, WEIGHTS, aroundEvent, checkEvent, confirmList, daysNeeded, eventWindow, eventsFor, gapText, formatFamily, mixedHistory, orderLine, readHistory, staleHistory,
  noEventYet, pairingNote, planForDate, recheckAssigned, recommendForEvent, scorePerson, statsIndex, timeRange, windowText, clashLine, clashNext, clashWhy, inCalendar, isBooked, spaceOnly,
} from "../privateEvents.js";

let passed = 0;
const failures = [];
function ok(name, cond, extra = "") {
  if (cond) passed += 1;
  else failures.push(`${name} ${extra}`);
}
const eq = (name, a, b) => ok(name, JSON.stringify(a) === JSON.stringify(b), `(got ${JSON.stringify(a)}, wanted ${JSON.stringify(b)})`);

// 2027-03-04 is a Thursday.
const DATE = "2027-03-04";
const TODAY = "2027-02-20";
const formats = [{ id: "f1", name: "Yoga Flow", sort_order: 1 }, { id: "f2", name: "Sculpt", sort_order: 2 }];
const names = { ana: "Ana Prueba", bea: "Bea Muestra", cam: "Cam Ficticio", dani: "Dani Ruiz", daniela: "Daniela Ruiz", eli: "Eli Pausa", fay: "Fay Otra" };
const instructors = Object.entries(names).map(([id, name]) => ({ id, name, status: id === "eli" ? "paused" : "active", email: id === "cam" ? null : `${id}@example.com` }));
const links = ["ana", "bea", "cam", "dani", "daniela", "eli"].map((instructor_id) => ({ instructor_id, format_id: "f1" }));
const roster = buildRoster({ formats, instructors, links });
const plans = [{ id: "p3", month: "2027-03-01", status: "final", ends_on: null }];
const slot = (id, time, who, extra = {}) => ({ id, plan_id: "p3", day_of_week: 4, start_time: time, duration_minutes: 60, class_type: "Yoga Flow", instructor: who, room: "La Villita Room", active: true, ...extra });
const slots = [slot("s1", "17:00", names.ana), slot("s2", "18:00", `${names.bea}, ${names.fay}`), slot("s3", "09:00", names.cam)];
const event = (extra = {}) => ({ id: "e1", event_name: "Demo Co", event_date: DATE, start_time: "18:00", duration_minutes: 45, place: "Gage Park Room", travel_minutes: 0, arrive_minutes: 15, stay_minutes: 15, format_name: "Yoga Flow", audience: [], people: [], ...extra });
const run = (e, extra = {}) => checkEvent({ event: e, plans, slotsByPlan: new Map([["p3", slots]]), roster, ...extra });
const P = (id) => roster.instructorById.get(id);
const clash = (c, id) => c.busyFor(P(id)).clashes.map((x) => x.text);

/* ---------------- the window ---------------- */
const w = eventWindow(event());
eq("15 minutes each side", [w.from, w.to], [1065, 1140]);
const off = eventWindow(event({ place: "Off site", travel_minutes: 45 }));
eq("travel goes on top", [off.from, off.to], [1020, 1185]);
eq("in studio ignores travel", eventWindow(event({ travel_minutes: 45 })).from, 1065);
eq("a regular class adds nothing", [eventWindow(event({ in_class: true })).from, eventWindow(event({ in_class: true })).to], [1080, 1125]);
eq("no date, no window", eventWindow(event({ event_date: "2027-02-30" })), null);
eq("range in one half", timeRange(1080, 1125), "6:00 to 6:45 PM");
eq("range over noon", timeRange(690, 735), "11:30 AM to 12:15 PM");
eq("window words", windowText(off), "5:00 to 7:45 PM, counting 15 minutes before and 15 after and 45 minutes of travel each way");
eq("gap words", [gapText(0), gapText(60), gapText(135)], ["No time", "1 hour", "2 hours 15 minutes"]);

/* ---------------- plans ---------------- */
ok("no plan before the first month", planForDate(plans, "2027-02-10") === null);
ok("the open plan carries forward", planForDate(plans, "2027-05-10").carried);
ok("an ended plan does not", planForDate([{ ...plans[0], ends_on: "2027-03-31" }], "2027-05-10") === null);
eq("one day is enough", daysNeeded(event(), plans).map((d) => d.offset), [0]);
eq("past midnight reads the next day", daysNeeded(event({ start_time: "23:30" }), plans).map((d) => d.offset), [0, 1]);
let c = run(event({ event_date: "2027-02-11" }));
ok("no plan: could not run", c.state === "blocked" && /no schedule plan for February 2027/.test(c.reason), c.reason);
c = checkEvent({ event: event(), plans, slotsByPlan: new Map(), roster });
ok("slots not loaded: could not run", c.state === "blocked" && /did not load/.test(c.reason));
c = checkEvent({ event: event(), plans, slotsByPlan: new Map([["p3", []]]), roster });
ok("empty plan: could not run", c.state === "blocked" && /no classes in it/.test(c.reason));
ok("no time yet: not run", run(event({ start_time: "" })).state === "incomplete");
ok("carried plan is said", /There is no plan for May 2027 yet/.test(run(event({ event_date: "2027-05-06" })).notes.join()));

/* ---------------- classes ---------------- */
c = run(event());
ok("ran", c.state === "ran" && c.notes.length === 0, c.notes.join());
eq("a class that ends as they have to arrive is a clash", clash(c, "ana"), ["Teaches Yoga Flow in La Villita, 5:00 to 6:00 PM"]);
eq("two names on one class are two people", [clash(c, "bea").length, clash(c, "fay").length], [1, 1]);
eq("a morning class is not", clash(c, "cam"), []);
const around = aroundEvent(c.busyFor(P("cam")), c.window);
eq("but it is shown with the gap", around[0].text, "Teaches Yoga Flow in La Villita, 9:00 to 10:00 AM. 7 hours 45 minutes before they have to arrive.");
eq("touching is not a clash", clash(run(event({ start_time: "18:15" })), "ana"), []);
eq("a slot that has not started yet", clash(run(event(), { slotsByPlan: new Map([["p3", [slot("s", "18:00", names.ana, { effective_from: "2027-03-05" }), slots[2]]]]) }), "ana"), []);

/* ---------------- subs ---------------- */
const sub = { status: "approved", kind: "class", date: DATE, class_name: "Yoga Flow", start_time: "17:00", duration_minutes: 60, requested_by_name: names.ana, assigned_sub_name: names.cam };
c = run(event(), { subs: [sub] });
eq("the person covered is freed", clash(c, "ana"), []);
ok("and it says who covers", /covered by Cam Ficticio/.test(c.busyFor(P("ana")).freed[0]));
eq("the person covering is busy", clash(c, "cam"), ["Covering Yoga Flow in La Villita, 5:00 to 6:00 PM"]);
c = run(event(), { subs: [{ ...sub, start_time: null, duration_minutes: null }] });
eq("no time: matched to their one class", [clash(c, "ana").length, clash(c, "cam").length], [0, 1]);
c = run(event(), { subs: [{ ...sub, start_time: null, requested_by_name: "Nadie Aqui" }] });
ok("no time and no match: treated as a clash", /no time on record/.test(clash(c, "cam")[0]));
eq("a request nobody accepted changes nothing", clash(run(event(), { subs: [{ ...sub, status: "open" }] }), "ana").length, 1);
ok("subs that did not load are said", /did not load/.test(run(event(), { subs: null }).notes.join()));
ok("a name not on the list is pointed out", /Zoe Nueva is covering/.test(run(event(), { subs: [{ ...sub, assigned_sub_name: "Zoe Nueva" }] }).notes.join()));

/* ---------------- other private events ---------------- */
const other = { ...event(), id: "e2", event_name: "Otra Fiesta", start_time: "20:00", place: "Off site", travel_minutes: 60, status: "planning", people: [{ instructor_id: "cam", name: names.cam, reply: "waiting" }] };
ok("another event with its travel clashes", /Otra Fiesta, 8:00 to 8:45 PM. Busy with it 6:45 to 10:00 PM/.test(clash(run(event(), { events: [other] }), "cam")[0]), clash(run(event(), { events: [other] }), "cam")[0]);
eq("not when cancelled", clash(run(event(), { events: [{ ...other, status: "cancelled" }] }), "cam"), []);
eq("not when they said no", clash(run(event(), { events: [{ ...other, people: [{ ...other.people[0], reply: "declined" }] }] }), "cam"), []);
eq("not with itself", clash(run(event(), { events: [{ ...other, id: "e1" }] }), "cam"), []);

/* ---------------- a group inside a regular class ---------------- */
const joined = event({ id: "e3", place: "La Villita Room", in_class: true, duration_minutes: 60 });
c = run(joined);
eq("its own class is not a clash", clash(c, "bea"), []);
eq("nor a room clash", c.room.clashes, []);
eq("the back to back class before it is fine too", clash(c, "ana"), []);
ok("a class that is not there is said", /was not found/.test(run({ ...joined, start_time: "12:00" }).notes.join()));
const asOther = { ...joined, status: "confirmed", people: [{ instructor_id: "bea", name: names.bea, reply: "accepted" }] };
eq("seen from another event it is one thing, not two", clash(run(event(), { events: [asOther] }), "bea").length, 1);
eq("and one thing in the room", run(event({ place: "La Villita Room" }), { events: [asOther] }).room.clashes.length, 1);

/* ---------------- rooms ---------------- */
c = run(event({ place: "La Villita Room" }));
eq("room clash with a class", c.room.clashes, ["Yoga Flow with Bea Muestra, Fay Otra, 6:00 to 7:00 PM"]);
const booking = { space: "Gage Park Room", title: "Demo Co", starts_at: "2027-03-05T00:00:00Z", ends_at: "2027-03-05T01:00:00Z" };
c = run(event(), { bookings: [booking] });
ok("its own booking is not a clash", c.room.clashes.length === 0 && /booked for Demo Co/.test(c.room.own));
eq("another booking is", run(event(), { bookings: [{ ...booking, title: "Board" }] }).room.clashes, ["Booking: Board, 6:00 to 7:00 PM"]);
c = run(event({ place: "Event space" }));
ok("the event space is not claimed to be checked", c.room.clashes.length === 0 && /not in the room calendar/.test(c.room.note));
ok("off site has no room", run(event({ place: "Off site" })).room.applies === false);

/* ---------------- experience ---------------- */
const done = (id, who, extra = {}) => ({ id, event_name: id, event_date: "2027-01-10", status: "done", format_name: "Yoga Flow", audience: [], people: who.map((x) => ({ instructor_id: x, name: names[x], reply: "accepted", taught: true })), ...extra });
let mine = eventsFor(P("ana"), [done("a", ["ana"]), done("b", ["ana"], { in_class: true }), { ...done("c", ["ana"]), people: [{ instructor_id: "ana", taught: null, reply: "accepted" }] }, { ...done("d", ["ana"]), people: [{ instructor_id: "ana", taught: false, reply: "accepted" }] }], { formatName: "Yoga Flow" });
eq("taught, inside a class, and not recorded are kept apart", [mine.taught.length, mine.joined.length, mine.unsure.length, mine.sameFormat], [1, 1, 1, 1]);
eq("weights add to 100", Object.values(WEIGHTS).reduce((a, b) => a + b), 100);
eq("full marks at the caps", Math.round(scorePerson({ recent: CAPS.formatRecent, allTime: CAPS.formatAllTime, fits: true, experienced: true }).score), 100);

/* ---------------- history ---------------- */
const rows = [
  { instructor: names.ana, class_type: "Yoga Flow", sessions: "30", avg_checked_in: "12" },
  { instructor: `${names.bea}, ${names.ana}`, class_type: "Yoga Flow", sessions: "2", avg_checked_in: "20" },
  { instructor: names.bea, class_type: "Yoga Flow", sessions: "30", avg_checked_in: "30" },
  { instructor: names.daniela, class_type: "Yoga Flow", sessions: "40", avg_checked_in: "20" },
];
const index = statsIndex(rows);
eq("a row with two names credits both", [index.get("ana prueba|yoga flow").sessions, index.get("bea muestra|yoga flow").sessions], [32, 32]);
const mixed = mixedHistory(instructors);
eq("similar names are both flagged", [[...mixed.keys()].sort(), mixed.get("dani")[0].id], [["dani", "daniela"], "daniela"]);

/* ---------------- ranking ---------------- */
const history = { all: index, recent: index, through: "2027-02-01" };
const rank = (e, extra = {}) => recommendForEvent({ event: e, roster, check: run(e, extra), events: extra.events || [], history: extra.history === undefined ? history : extra.history, today: TODAY });
const evening = event({ start_time: "20:30" });
let r = rank(evening);
eq("paused people are nowhere", [...r.recommended, ...r.busy, ...r.unchecked, ...r.saidNo].some((x) => x.person.id === "eli"), false);
eq("not checked off is its own list", r.unchecked.map((x) => x.person.id), ["fay"]);
eq("equal but for turnout: turnout settles it", r.recommended.slice(0, 2).map((x) => x.person.id), ["bea", "ana"]);
const get = (list, id) => list.find((x) => x.person.id === id);
ok("turnout is named only for who it put first, and never as a number", /turnout decided the order/.test(get(r.recommended, "bea").reasons.join()) && !/turnout|checked in/.test(get(r.recommended, "ana").reasons.join()) && !r.recommended.some((x) => /checked in/.test(x.reasons.join())));
ok("mixed history: shown once on both, no points for either", ["dani", "daniela"].every((id) => { const x = get(r.recommended, id); return x.allTime === 40 && /may be combined/.test(x.reasons.join()) && x.points.formatAllTime === 0 && x.points.formatRecent === 0; }));
ok("so neither is above people with classes of their own", Math.min(...["dani", "daniela"].map((id) => r.recommended.findIndex((x) => x.person.id === id))) > 1);
{
  // Two people with the very same name, and one row of classes.
  const twins = [{ id: "t1", name: "Gia Doble", status: "active" }, { id: "t2", name: "Gia Doble", status: "active" }, { id: "t3", name: "Hana Sola", status: "active" }];
  const people = buildRoster({ formats, instructors: twins, links: twins.map((t) => ({ instructor_id: t.id, format_id: "f1" })) });
  const idx = statsIndex([{ instructor: "Gia Doble", class_type: "Yoga Flow", sessions: "20" }, { instructor: "Hana Sola", class_type: "Yoga Flow", sessions: "8" }]);
  const list = recommendForEvent({ event: evening, roster: people, check: checkEvent({ event: evening, plans, slotsByPlan: new Map([["p3", slots]]), roster: people }), events: [], history: { all: idx, recent: idx, through: "2027-02-01" }, today: TODAY }).recommended;
  eq("the same name is counted once", list.filter((x) => x.person.name === "Gia Doble").map((x) => x.allTime), [20, 20]);
  eq("and someone with certain classes comes first", list[0].person.id, "t3");
}
ok("no classes: maybe another name", /another form of the name/.test(get(r.recommended, "cam").reasons.join()));
ok("counts carry the date", /through Feb 1/.test(get(r.recommended, "ana").reasons.join()), get(r.recommended, "ana").reasons.join());
r = rank(evening, { events: [done("a", ["bea"])] });
ok("experience counts", get(r.recommended, "bea").score > get(r.recommended, "ana").score);
const sameScore = [done("a", ["bea"]), done("b", ["ana"], { event_date: "2026-06-01" })];
eq("among equals, whoever went longest ago is first", rank(evening, { events: sameScore }).recommended.slice(0, 2).map((x) => x.person.id), ["ana", "bea"]);
{
  // Both teach it regularly. More events never keeps someone on top.
  const many = [done("a", ["bea"]), done("b", ["bea"], { event_date: "2027-01-20" }), done("c", ["bea"], { event_date: "2027-01-30" })];
  eq("someone who never had one comes before a regular host", rank(evening, { events: many }).recommended.slice(0, 2).map((x) => x.person.id), ["ana", "bea"]);
  ok("both count as regulars", rank(evening).recommended.filter((x) => x.regular).length === 4 && rank(evening).small);
}
r = rank({ ...evening, audience: ["seniors"] }, { events: [done("a", ["cam"], { audience: ["seniors"] })] });
ok("a group like this one", /Has taught an event for seniors/.test(get(r.recommended, "cam").reasons.join()));
r = rank(event());
eq("a clash moves you to your own list", r.busy.map((x) => x.person.id), ["bea", "ana"]);
r = rank({ ...evening, people: [{ instructor_id: "bea", reply: "declined", no_date: "2027-02-25", no_start: "18:00:00" }] });
ok("a no for the old date can be asked again, and says so", /Said no to .*Feb 25.* at 6:00 PM/.test(get(r.recommended, "bea").reasons[0]) && r.saidNo.length === 0, get(r.recommended, "bea")?.reasons[0]);
r = rank({ ...evening, people: [{ instructor_id: "bea", reply: "declined" }] });
ok("someone who said no is not offered again", !get(r.recommended, "bea") && r.saidNo.length === 1);
r = rank(evening, { history: null });
ok("history that did not load is not zero", r.recommended[0].allTime === null && /did not load/.test(r.recommended[0].reasons.join()));
eq("no format: nobody is recommended", rank({ ...evening, format_name: "" }).recommended, []);
r = rank(evening);
ok("nobody has done one", r.recommended.every(noEventYet));
ok("pairing hint", /Pair them/.test(pairingNote([r.recommended[0]], 2)) && pairingNote([r.recommended[0]], 1) === "");
ok("the reminder names the group", confirmList({ ...evening, audience: ["kids", "spanish"] }).some((x) => /kids and Spanish speakers/.test(x)));

/* ---------------- who counts as teaching it often ---------------- */
{
  // Shaped like the real history: most people teach once a week, the studio was
  // closed for six weeks, and small formats have very few classes.
  const flow = Array.from({ length: 60 }, (_, i) => ({ id: `w${i}`, name: `Persona${i} Semanal${i}`, status: "active" }));
  const extra = ["Lena Unica", "Vera Veterana", "Rita Nueva", "Nadia Nada"].map((name, i) => ({ id: `x${i}`, name, status: "active" }));
  const pair = [{ id: "m1", name: "Meli Mixta", status: "active" }, { id: "m2", name: "Melissa Mixta", status: "active" }];
  const all = [...flow, ...extra, ...pair];
  const fm = [{ id: "f1", name: "Yoga Flow", sort_order: 1 }, { id: "f3", name: "Chair Yoga", sort_order: 2 }];
  const big = buildRoster({ formats: fm, instructors: all, links: all.flatMap((p) => fm.map((f) => ({ instructor_id: p.id, format_id: f.id }))) });
  const row = (instructor, class_type, sessions, recent) => ({ instructor, class_type, sessions, recent, avg_checked_in: 10 });
  const hist = readHistory({ weeks: 12, since: "2026-10-12", through: "2027-02-14", rows: [
    ...flow.map((p) => row(p.name, "Yoga Flow", 20, 11)),
    row("Rita Nueva", "Yoga Flow", 1, 1), row("Vera Veterana", "Yoga Flow", 80, 0), row("Melissa Mixta", "Yoga Flow", 90, 12),
    row("Lena Unica", "Chair Yoga", 2, 1), row("Vera Veterana", "Chair Yoga", 14, 0), row("Rita Nueva", "Chair Yoga", 9, 0), row("Melissa Mixta", "Chair Yoga", 5, 2),
    row("Rita Nueva", "Gentle Yoga Flow", 3, 3), row("Rita Nueva", "Yoga Flow en Español", 1, 1), row("Rita Nueva", "Chair Yoga Flow", 7, 7), row("Rita Nueva", "Restorative Yoga", 5, 5),
  ] });
  const list = (format_name) => {
    const e = event({ start_time: "20:30", format_name });
    return recommendForEvent({ event: e, roster: big, check: checkEvent({ event: e, plans, slotsByPlan: new Map([["p3", slots]]), roster: big }), events: [], history: hist, today: TODAY });
  };
  let x = list("Yoga Flow");
  const ids = x.recommended.map((p) => p.person.id);
  eq("once a week is often, even with a gap: all 60, and the pair whose shared count is", [x.small, x.recommended.filter((p) => p.regular).length], [false, 62]);
  eq("the pair comes last among them, above someone with 1 class", ids.slice(60, 63), ["m1", "m2", "x1"]);
  ok("a veteran with none lately is not a regular in a big format", !get(x.recommended, "x1").regular && !get(x.recommended, "x2").regular && ids.indexOf("x2") > 61);
  ok("the pair keeps its note and says why it is there", /may be combined/.test(get(x.recommended, "m1").reasons.join()) && /last among the people who do/.test(get(x.recommended, "m1").reasons.join()));
  ok("the count is labeled by weeks of classes", get(x.recommended, "w3").reasons.includes("Taught 20 Yoga Flow classes through Feb 14, 11 of them in the last 12 weeks of classes."), get(x.recommended, "w3").reasons.join());
  eq("variants are context, never chair or restorative", get(x.recommended, "x2").reasons.filter((t) => /^Also/.test(t)), ["Also taught 3 Gentle Yoga Flow classes and 1 Yoga Flow en Español class. That does not count in the order."]);
  eq("and they earn nothing", [get(x.recommended, "x2").allTime, get(x.recommended, "x2").recent], [1, 1]);
  x = list("Chair Yoga");
  eq("a small format: taught it lately, or 10 times ever, then the pair", [x.small, x.recommended.filter((p) => p.regular).map((p) => p.person.id)], [true, ["x1", "x0", "m1", "m2"]]);
  ok("and the line above the list says so", /^Few people teach Chair Yoga often/.test(orderLine({ formatName: "Chair Yoga", small: true })) && /3 times or more in the last 12 weeks that had classes/.test(orderLine({ formatName: "Yoga Flow" })));
  eq("families", ["Yoga Flow", "Power Yoga Flow", "60 Minute Yoga Flow", "Yoga Flow (en español)", "Chair Yoga Flow", "Restorative Yoga Flow", "Gentle Yoga"].map(formatFamily), ["flow", "flow", "flow", "flow", "chair flow", "restorative flow", ""]);
  eq("old history says so, two weeks does not", [staleHistory({ through: "2027-02-05" }, TODAY), staleHistory({ through: "2027-02-06" }, TODAY), staleHistory(null, TODAY)], ["Class history stops Feb 5. Import the latest MarianaTek report for current numbers.", "", ""]);
}

/* ---------------- why it is a clash ---------------- */
{
  const w = eventWindow(event({ start_time: "11:45", place: "Off site", travel_minutes: 40 }));
  const c = (start, end, extra = {}) => ({ kind: "class", start, end, doing: "teaches Yoga Flow", ...extra });
  eq("the same time is called that", clashWhy(c(700, 720), w), "It is at the same time as this event.");
  eq("a class before says when they would have to leave", clashWhy(c(630, 690), w), "Class ends 11:30 AM. They would need to leave by 10:50 AM to arrive 15 minutes early.");
  eq("a class after says when they are free", clashWhy(c(765, 825), w), "Class starts 12:45 PM. They would only be free at 1:25 PM, counting staying 15 minutes after and 40 minutes of travel.");
  ok("here, nobody has to leave", /^Class ends 5:50 PM\. They would need to be here by 5:45 PM, 15 minutes early\.$/.test(clashWhy(c(1010, 1070), eventWindow(event()))), clashWhy(c(1010, 1070), eventWindow(event())));
  ok("a travel overlap is not called the same time", /too close/.test(clashWhy({ kind: "event", start: 600, end: 700, coreStart: 640, coreEnd: 660, doing: "" }, w)));
  eq("time comes first", clashLine(c(630, 690), "Ana"), "10:30 to 11:30 AM: Ana teaches Yoga Flow");
  eq("and what to do", ["class", "shift", "event"].map((kind) => clashNext({ kind })), ["That class needs a sub.", "That shift needs a sub.", "One of the two needs someone else."]);
}

/* ---------------- only the space ---------------- */
{
  const e = event({ instructors_needed: 0, place: "Gage Park Room" });
  const b = { title: " acme demo ", space: "Gage Park Room", starts_at: "2027-01-17T00:00:00Z" };
  ok("zero is only the space, nothing set is one", spaceOnly(e) && !spaceOnly({}) && !spaceOnly({ instructors_needed: null }));
  ok("the event space is not in Space Calendar", inCalendar("Gage Park Room") && !inCalendar("Event space") && !inCalendar("Off site"));
  const named = { ...e, event_name: "Acme Demo", event_date: "2027-01-16" };
  ok("booked: same name, room and Chicago day", isBooked(named, [b]) && !isBooked(named, [{ ...b, space: "La Villita Room" }]) && !isBooked({ ...named, event_date: "2027-01-17" }, [b]) && !isBooked(named, null));
}

/* ---------------- people already on an event ---------------- */
{
  const on = (id, extra = {}) => event({ status: "confirmed", people: [{ instructor_id: id, name: names[id], reply: "accepted" }], ...extra });
  const again = (e, extra = {}) => recheckAssigned({ events: [e], today: TODAY, plans, slotsByPlan: new Map([["p3", slots]]), roster, subs: [], bookings: [], ...extra }).get("e1");
  let x = again(on("ana"));
  ok("a class added later is a clash on the row, with what to do", x.state === "clash" && x.line === "5:00 to 6:00 PM: Ana Prueba teaches Yoga Flow in La Villita. That class needs a sub.", x.line);
  eq("nothing in the way: nothing to say", [again(on("cam")).state, again(on("cam")).line], ["clear", ""]);
  ok("a sub picked up later", again(on("cam"), { subs: [sub] }).state === "clash");
  ok("another event added later", recheckAssigned({ events: [on("cam"), other], today: TODAY, plans, slotsByPlan: new Map([["p3", slots]]), roster, subs: [], bookings: [] }).get("e1").state === "clash");
  ok("the room was taken", /^The room is taken: Yoga Flow with/.test(again(on("cam", { place: "La Villita Room" })).line));
  ok("a draft plan is said", /draft plan/.test(again(on("cam"), { plans: [{ ...plans[0], status: "draft" }] }).line));
  for (const [what, extra] of [["plans", { plans: null }], ["classes", { slotsByPlan: new Map() }], ["subs", { subs: null }], ["bookings", { bookings: null }]]) {
    const y = again(on("cam"), extra);
    ok(`${what} did not load: not checked`, y.state === "unchecked" && /^Not checked/.test(y.line), `${y.state} ${y.line}`);
  }
  eq("nobody on it, or in the past: left out", [again(event({ status: "planning" })), again(on("ana", { event_date: "2027-02-11" }))], [undefined, undefined]);
}

const total = passed + failures.length;
if (failures.length) {
  console.log(`\nFAIL  ${failures.length} of ${total} checks failed\n`);
  for (const f of failures) console.log(`  x ${f}`);
  process.exit(1);
}
console.log(`\nPASS  ${passed} of ${total} checks passed\n`);
