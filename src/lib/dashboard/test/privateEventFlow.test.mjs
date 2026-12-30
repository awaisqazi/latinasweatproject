// Private events flow · reading the form, next steps, emails due, data calls.
//   node src/lib/dashboard/test/privateEventFlow.test.mjs
// PRIVACY: every name, client and event below is invented for this file.
// The rules for what may be emailed are also checked against the database code
// in supabase/tests/private_events.pglite.mjs.

import {
  approvalProblem, blankEvent, chicagoDay, draftProblem, emailDetails, eventFlags, eventFromRequest, eventToDraft, eventNameFor, looksLikePhone, namesPrivateClient, needsYou, nextStep, notFilledIn, nextWords, noticeState, plainMailError, planDraft,
  queue, readDate, readGuests, readStart, requestAnswers, sentLine, taughtLine, tellProblem, tellQuestion, willAskAgain,
} from "../privateEventFlow.js";
import { callNotifier, eventPayload, loadHistory, loadOpenPrivateEvents, loadPrivateEvents, loadRecheck, markTold, saveEvent, undoTold } from "../privateEventsData.js";

let passed = 0;
const failures = [];
function ok(name, cond, extra = "") {
  if (cond) passed += 1;
  else failures.push(`${name} ${extra}`);
}
const eq = (name, a, b) => ok(name, JSON.stringify(a) === JSON.stringify(b), `(got ${JSON.stringify(a)}, wanted ${JSON.stringify(b)})`);
const TODAY = "2027-01-05";
const NOW = Date.parse("2027-01-05T18:00:00Z");
const at = { today: TODAY, now: NOW };

/* ---------------- free text ---------------- */
for (const [text, want] of [
  ["January 16, 2027", "2027-01-16"], ["Saturday, March 6, 2027", "2027-03-06"], ["1/16/2027", "2027-01-16"], ["2027-01-16", "2027-01-16"],
  ["Jan 16th 2027", "2027-01-16"], ["Friday, March 6, 2027", null], ["January 16", null], ["No date yet", null], ["February 30, 2027", null],
  ["January 16 or 23, 2027", null], ["Jan 16, 2027 or the 23rd", null], ["1/16/2027 to 1/17/2027", null], ["", null],
]) eq(`date: ${text}`, readDate(text), want);
for (const [text, want] of [["about 100", 100], ["1,200 guests", 1200], ["60", 60], ["50 to 70", null], ["not sure", null], ["100+", null]]) eq(`guests: ${text}`, readGuests(text), want);
for (const [text, want] of [
  ["Set up 4p. Start time 6p. Ending/clean up 11p.", "18:00"], ["Starts at 6:30 PM", "18:30"], ["start 12pm", "12:00"], ["4 pm to 10 pm", null],
  ["start 6 a little after dinner", null], ["start 6 p.m.", "18:00"], ["start at 9a", "09:00"], ["start 6 a.m.", "06:00"],
  ["Setup start 4p", null], ["Start 6", null], ["start 4p setup, start 6p event", null],
]) eq(`start: ${text}`, readStart(text), want);
const request = { id: "r1", status: "new", submitted_at: "2027-01-02T15:00:00Z", contact_name: "Dora Cliente", email: "dora@example.com", phone: "(312) 555-0142", organization: "Acme Demo", date_text: "January 16, 2027", guests_text: "about 100", time_text: "4 pm to 10 pm", payload: { Email: "dora@example.com", "Date of event": "January 16, 2027", "A new question": "A new answer" } };
const answers = requestAnswers(request);
ok("a question added later is shown", answers.some((a) => a.label === "A new question"));
ok("known answers are not repeated", answers.filter((a) => a.value === "January 16, 2027").length === 1 && !answers.some((a) => a.value.includes("@")));
const draft = eventFromRequest(request);
eq("only what is certain is filled in", [draft.event_date, draft.start_time, draft.headcount, draft.place, draft.duration_minutes], ["2027-01-16", "", 100, "", ""]);
eq("and it says what is missing", draftProblem(draft), "Add the start time.");
const full = { ...draft, start_time: "18:00", duration_minutes: 45, place: "Event space" };
eq("then the length", draftProblem({ ...draft, start_time: "18:00" }), "Add the length.");
eq("then the place, which is never guessed", draftProblem({ ...full, place: "" }), "Pick a place.");
eq("a full draft is fine", draftProblem(full), "");
eq("a past event: the time can be unknown, the date and place cannot", [{ start_time: "", duration_minutes: "" }, { event_date: "" }, { place: "" }].map((x) => draftProblem({ ...full, ...x }, { past: true })), ["", "Add the date.", "Pick a place."]);
eq("only the space: a name and a place", [draftProblem({ ...draft, event_date: "", instructors_needed: 0 }), draftProblem({ ...draft, event_date: "", instructors_needed: 0, place: "Event space" })], ["Pick a place.", ""]);
eq("approving only the space needs a place", [approvalProblem({ ...draft, event_date: "" }, { space: true }), approvalProblem({ ...draft, event_date: "", place: "Event space" }, { space: true })], ["Pick a place.", ""]);
eq("a company keeps its name, a person only their first", [eventNameFor(request), eventNameFor({ ...request, organization: "" }), eventNameFor({ ...request, organization: "dora cliente" }), eventNameFor({ ...request, organization: "N/A" }), eventNameFor({})], ["Acme Demo", "Private event for Dora", "Private event for Dora", "Private event for Dora", "Private event"]);
ok("a private client's full name is caught before sending", namesPrivateClient({ event_name: "Dora  Cliente's birthday" }, { ...request, organization: "" }) && !namesPrivateClient({ event_name: "Dora's birthday" }, { ...request, organization: "" }));
eq("a dash or the like is a blank company", ["-", "--", ".", "n.a.", "None", "N / A", "myself"].map((organization) => eventNameFor({ ...request, organization })), Array(7).fill("Private event for Dora"));
{
  const own = { ...request, organization: "Dora Cliente Studio" };
  ok("a full name inside a longer event name is caught, a company's too", namesPrivateClient({ event_name: eventNameFor(own) }, own) && namesPrivateClient({ event_name: "Fiesta: Dora M. Cliente, 40" }, { ...request, contact_name: "Dora M. Cliente" }) && namesPrivateClient({ event_name: "Dora Cliente party" }, { ...request, contact_name: "Dora Maria Cliente" }));
  ok("part of another name is not, and a company's note may name them", !namesPrivateClient({ event_name: "Dora Clientela" }, request) && !namesPrivateClient({ event_name: "Acme Demo", note: "Ask for Dora Cliente" }, request));
}
eq("approved without a length: planning starts at 45", [planDraft({ ...draft, status: "planning", duration_minutes: null }, TODAY).duration_minutes, planDraft({ ...draft, status: "planning", duration_minutes: 60 }, TODAY).duration_minutes], [45, 60]);
eq("but not known stays empty in the past, and for only the space", [{ event_date: "2027-01-02" }, { status: "done" }, { instructors_needed: 0 }].map((x) => planDraft({ ...draft, status: "planning", duration_minutes: null, ...x }, TODAY).duration_minutes), ["", "", ""]);
eq("approving can wait for a date", approvalProblem({ ...draft, event_date: "", start_time: "" }), "");
ok("but not once there is one nobody checked", /checked/.test(approvalProblem(draft)) && approvalProblem(draft, { checked: true }) === "");
ok("a blank travel time is caught", /Travel/.test(draftProblem({ ...full, place: "Off site", travel_minutes: "" })));

/* ---------------- next step ---------------- */
const base = { ...blankEvent(), id: "e1", version: 1, event_name: "Acme Demo", event_date: "2027-01-16", start_time: "18:00", place: "Event space", notices: [], people: [], request: null };
const ana = { id: "p1", instructor_id: "ana", name: "Ana Prueba", position: 0, reply: "waiting", taught: null };
const bea = { ...ana, id: "p2", instructor_id: "bea", name: "Bea Muestra", position: 1 };
const sent = (e, p, kind = "assign", extra = {}) => ({ id: `n-${kind}`, instructor_id: p.instructor_id, instructor_name: p.name, kind, status: "sent", details: emailDetails(e, p), created_at: "2027-01-04T18:00:00Z", ...extra });
const step = (e) => nextStep(e, at);
eq("nobody yet", [step(base).key, step(base).label], ["assign", "Assign instructor"]);
let e = { ...base, people: [ana] };
eq("picked, not told", [step(e).key, step(e).label], ["notify", "Notify Ana"]);
e.notices = [sent(e, ana)];
eq("told, waiting, and since when", [step(e).key, step(e).line], ["reply", "Waiting for Ana since Jan 4"]);
eq("moved after the email", noticeState({ ...e, event_date: "2027-01-17" }, ana, at).changed, ["date"]);
eq("so an update is next", step({ ...e, event_date: "2027-01-17" }).label, "Send the changes");
eq("internal notes change nothing", step({ ...e, internal_notes: "x" }).key, "reply");
eq("said yes", [step({ ...e, people: [{ ...ana, reply: "accepted" }] }).key, step({ ...e, people: [{ ...ana, reply: "accepted" }] }).line], [null, "Ana Prueba said yes"]);
eq("said no: next person", step({ ...e, people: [{ ...ana, reply: "declined" }] }).label, "Pick the next person");
const no = { ...ana, reply: "declined", no_date: "2027-01-16", no_start: "18:00:00" };
const moved = { ...e, event_date: "2027-01-23", people: [no] };
eq("told, said no, then moved: pick someone, tell nobody", [step(moved).key, noticeState(moved, ana, at).due], ["assign", null]);
eq("no date yet: plan it", [step({ ...base, event_date: null, start_time: null }).key, step({ ...base, start_time: null }).line], ["plan", "Needs a start time"]);
const off = { ...e, status: "cancelled", notices: [sent(e, ana, "cancel", { status: "by_hand", details: null, created_at: "2027-01-05T10:00:00Z" }), ...e.notices] };
eq("told another way counts as told", step(off).key, null);
{
  // Told by text at first: later changes and a cancellation are still due.
  const byHand = { ...e, notices: [sent(e, ana, "assign", { status: "by_hand", sent_by_name: "Staff Ejemplo" })] };
  eq("told by text or call: waiting, then an update, then a cancellation", [byHand, { ...byHand, event_date: "2027-01-17" }, { ...byHand, status: "cancelled" }].map((x) => step(x).key), ["reply", "notify", "notify"]);
  eq("and the history says so", sentLine(byHand.notices[0], TODAY), "Told by text or call, Jan 4, by Staff Ejemplo");
  eq("about a change or a cancellation too", ["update", "cancel"].map((kind) => sentLine({ ...byHand.notices[0], kind }, TODAY)), ["Told by text or call about the changes, Jan 4, by Staff Ejemplo", "Told by text or call that they do not need to come, Jan 4, by Staff Ejemplo"]);
  const also = (x) => { const s = noticeState(x, ana, at); return [s.due, s.also]; };
  const letter = sent(e, ana, "assign", { id: "n-mail", created_at: "2027-01-03T18:00:00Z" });
  eq("told by hand: the email can still go too", also(byHand), [null, "assign"]);
  eq("emailed, then told a change by hand: the changes can go too", also({ ...byHand, notices: [...byHand.notices, { ...letter, details: { ...letter.details, start: "17:00" } }] }), [null, "update"]);
  eq("emailed after telling them: nothing left, and both are kept", [also({ ...byHand, notices: [...byHand.notices, { ...letter, created_at: "2027-01-05T09:00:00Z" }] }), noticeState({ ...byHand, notices: [...byHand.notices, { ...letter, created_at: "2027-01-05T09:00:00Z" }] }, ana, at).told.map((n) => n.status)], [[null, null], ["sent", "by_hand"]]);
  eq("undone: due again, and the event forgets it", [also({ ...byHand, notices: [{ ...byHand.notices[0], status: "undone" }] }), step({ ...base, notices: [{ ...byHand.notices[0], status: "undone" }] }).key], [["assign", null], "assign"]);
  eq("a cancellation told by hand can be emailed too", also(off), [null, "cancel"]);
  const flow = { ...e, format_name: "Yoga Flow" };
  eq("before telling them: a format, except for a cancellation", [tellProblem(flow, "assign"), tellProblem(e, "assign"), tellProblem(e, "cancel")], ["", "Pick the format first, so they know what they would teach.", ""]);
  const asks = (x, s) => tellQuestion(x, ana, { last: null, changed: [], ...s }, TODAY);
  eq("the question names what was shared", asks(flow, { due: "assign" }), { title: "Did you tell Ana the date, time and place?", facts: ["Jan 16 at 6:00 PM", "Event space at Mural Park", "Yoga Flow"] });
  eq("or what changed", asks(flow, { due: "update", changed: ["date"] }).facts[0], "Changed: date");
  eq("or that it is off", [asks({ ...flow, status: "cancelled" }, { due: "cancel" }).title, asks(flow, { due: "cancel" }).title], ["Did you tell Ana that it is cancelled?", "Did you tell Ana that they are off this event?"]);
  eq("spacing is not a change", noticeState({ ...e, event_name: "Acme  Demo", note_to_instructor: "Door B.\n\nRing", notices: [sent({ ...e, note_to_instructor: "Door B. Ring" }, ana)] }, ana, at).due, null);
  eq("after a save, what is next", [{ ...base, people: [ana] }, { ...e, event_date: "2027-01-17" }, { ...e, people: [bea] }, base].map((x) => nextWords(step(x))), ["notify Ana Prueba", "send Ana Prueba the changes", "tell Ana Prueba they are off it", "pick an instructor"]);
  const noMail = (x) => nextStep(x, { ...at, hasEmail: () => false });
  eq("no email: tell them yourself, at every step", [{ ...base, people: [ana] }, { ...e, event_date: "2027-01-17" }, { ...e, status: "cancelled" }].map((x) => noMail(x).key), ["tell", "tell", "tell"]);
}
eq("everything missing is named", step({ ...base, event_date: null, start_time: null, duration_minutes: null, place: null }).line, "Needs a date, a start time, a length and a place");
{
  const space = { ...base, instructors_needed: 0, place: "Gage Park Room" };
  const s = (x, more = {}) => nextStep({ ...space, ...x }, { ...at, ...more });
  eq("only the space: book it, then nothing", [s({}).key, s({}, { isBooked: () => true }).key, s({ event_date: null }).key, s({ event_date: "2027-01-04" }).key], ["space", null, "plan", null]);
  ok("the event space is not in Space Calendar, so say that instead", s({ place: "Event space" }).key === null && /not in Space Calendar/.test(s({ place: "Event space" }).line));
  const l = queue({ requests: [], events: [space, { ...space, id: "e9", event_date: "2027-01-04" }], ...at });
  eq("and it closes itself when the date passes", [l.coming.map((x) => x.id), l.update.length, l.closed.map((x) => x.id)], [["e1"], 0, ["e9"]]);
}
eq("cancelled, no email on file: tell them yourself", nextStep({ ...e, status: "cancelled" }, { ...at, hasEmail: () => false }).key, "tell");
eq("one of two", step({ ...base, instructors_needed: 2, people: [ana] }).label, "Assign one more");
eq("taken off after the email", step({ ...e, people: [bea] }).label, "Tell Ana");
eq("cancelled after the email", step({ ...e, status: "cancelled" }).key, "notify");
eq("told it is off", step({ ...e, status: "cancelled", notices: [sent(e, ana, "cancel", { created_at: "2027-01-05T10:00:00Z" }), ...e.notices] }).key, null);
eq("cancelled with nobody told", step({ ...base, status: "cancelled" }).key, null);
eq("the mailer never answered", step({ ...e, notices: [sent(e, ana, "assign", { status: "unknown" })] }).key, "resolve");
eq("going out now", step({ ...e, notices: [sent(e, ana, "assign", { status: "sending", created_at: new Date(NOW - 5000).toISOString() })] }).key, null);
eq("still sending after minutes", step({ ...e, notices: [sent(e, ana, "assign", { status: "sending" })] }).key, "resolve");
ok("a failed try is shown and still due", noticeState({ ...e, notices: [sent(e, ana, "assign", { status: "failed" })] }, ana, at).failed && step({ ...e, notices: [sent(e, ana, "assign", { status: "failed" })] }).key === "notify");
eq("the date passed", step({ ...e, event_date: "2027-01-04" }).key, "finish");
eq("today is not past", step({ ...e, event_date: TODAY, notices: [] }).key, "notify");
eq("taught", taughtLine({ people: [{ ...ana, taught: true }] }), "Taught by Ana Prueba");
eq("planned is not taught", taughtLine({ people: [ana] }), "Teacher not recorded. Ana Prueba was planned");
eq("nobody known", taughtLine({ people: [] }), "Teacher not recorded");
const roster = { instructorById: new Map([["ana", { name: "Ana Prueba", status: "paused", formatIds: new Set() }]]), formatByName: new Map([["yoga flow", { id: "f1", name: "Yoga Flow" }]]) };
ok("not checked off for the format is flagged", /not checked off for Yoga Flow/.test(eventFlags({ ...e, format_name: "Yoga Flow" }, { roster, today: TODAY }).join()));
ok("and not when they are", !/checked off/.test(eventFlags({ ...e, format_name: "Yoga Flow" }, { roster: { ...roster, instructorById: new Map([["ana", { name: "Ana Prueba", status: "active", formatIds: new Set(["f1"]) }]]) }, today: TODAY }).join()));
{
  const two = { ...e, instructors_needed: 1, people: [{ id: "1", instructor_id: "x", name: "Ana Prueba", reply: "waiting" }, { id: "2", instructor_id: "y", name: "Bea Muestra", reply: "waiting" }] };
  const flag = (x) => eventFlags(x, { roster: null, today: TODAY });
  eq("one too many after an undone no", flag(two), ['Ana Prueba and Bea Muestra are both picked, but this event needs 1. Take someone off with "Edit or change instructor".']);
  eq("two for two is fine, and so is one who said no", [flag({ ...two, instructors_needed: 2 }), flag({ ...two, people: [two.people[0], { ...two.people[1], reply: "declined" }] })], [[], []]);
}
ok("paused after assigning is flagged", /now paused/.test(eventFlags(e, { roster, today: TODAY })[0]));
eq("a new time takes a yes back", willAskAgain({ ...e, people: [{ ...ana, reply: "accepted" }] }, { ...e, start_time: "19:00" }), ["Ana Prueba"]);
eq("a new note does not", willAskAgain({ ...e, people: [{ ...ana, reply: "accepted" }] }, { ...e, note_to_instructor: "x" }), []);
const mail = JSON.stringify(emailDetails({ ...e, internal_notes: "SECRET", request }, ana));
ok("nothing private in the email details", !/SECRET|dora|555/i.test(mail));
ok("phone numbers are spotted", looksLikePhone("call 312.555.0142") && !looksLikePhone("Room 924, 4th floor, 60608"));
const q = queue({ requests: [request, { ...request, id: "r2", status: "approved", needs_instructor: false, decided_at: "2027-01-03T00:00:00Z" }], events: [e, { ...base, id: "e2", event_date: "2027-01-02" }, { ...base, id: "e3", status: "done", event_date: "2026-12-01" }], ...at });
eq("queue", [q.review.length, q.update.map((x) => x.id), q.coming.map((x) => x.id), q.closed.map((x) => x.id)], [1, ["e2"], ["e1"], ["r2", "e3"]]);

{
  const now = { ...at, hasEmail: () => true };
  const l = queue({ requests: [request], events: [{ ...base, id: "a", people: [ana] }, { ...base, id: "b" }, { ...base, id: "c", event_date: "2027-01-02" }, { ...e, id: "d" }], ...now });
  eq("the top line", needsYou(l), { total: 4, text: "4 need you: 1 request, 1 to notify, 1 needs an instructor, 1 to close" });
  eq("a clash counts once, instead of its next step", needsYou(l, new Map([["a", { state: "clash" }]])), { total: 4, text: "4 need you: 1 request, 1 clash, 1 needs an instructor, 1 to close" });
  eq("waiting for a reply does not count, unless it clashes", [needsYou({ review: [], update: [], coming: l.coming.filter((x) => x.id === "d") }).total, needsYou({ review: [], update: [], coming: l.coming.filter((x) => x.id === "d") }, new Map([["d", { state: "clash" }]])).total], [0, 1]);
  eq("nothing", needsYou({ review: [], update: [], coming: [] }).text, "Nothing needs you right now");
}
eq("blanks are listed", notFilledIn({ audience: ["chair"], guests: null, bring: "" }), ["guests", "who the group is", "what to bring"]);
for (const raw of ["Service invoked too many times for one day: email", "Busy, try again", "Unauthorized", "Invalid email address", "TypeError: x is undefined", "Checked by hand: it did not go out.", ""]) {
  const said = plainMailError(raw);
  ok(`plain words for: ${raw || "nothing"}`, /yourself|again/.test(said) && (!raw || !said.includes(raw)) && !/TypeError|Unauthorized|invoked/.test(said), said);
}

ok("too long is about the note, not the day", /shorten the note/i.test(plainMailError("Limit Exceeded: Email Body Size.")) && !/tomorrow/.test(plainMailError("Limit Exceeded: Email Body Size.")));
eq("the studio's day, not the UTC one", chicagoDay("2027-01-04T03:30:00Z"), "2027-01-03");
eq("and the queue uses it", q.closed[0].date, "2027-01-02");

/* ---------------- data calls ---------------- */
eq("in studio has no travel or address", (({ travel_minutes, address }) => [travel_minutes, address])(eventPayload({ ...draft, address: "x" })), [0, null]);
eq("a saved event reads back into the form", eventToDraft({ ...base, start_time: "18:00:00", headcount: null }).headcount, "");
eq("a regular class adds no minutes", (({ arrive_minutes, stay_minutes }) => [arrive_minutes, stay_minutes])(eventPayload({ ...draft, in_class: true, arrive_minutes: 15, stay_minutes: 15 })), [0, 0]);
eq("and they come back if it stops being one", (({ arrive_minutes, stay_minutes }) => [arrive_minutes, stay_minutes])(eventToDraft({ ...base, in_class: true, arrive_minutes: 0, stay_minutes: 0 })), [15, 15]);
eq("no date is sent as empty", (({ event_date, start_time }) => [event_date, start_time])(eventPayload({ ...draft, event_date: "", start_time: "" })), [null, null]);
const calls = [];
const client = (answer, invoke) => ({
  rpc: async (name, args) => (calls.push([name, args]), answer(name, args)),
  from: () => { const q = { select: () => q, order: () => q, range: async () => ({ data: null, error: { code: "PGRST205" } }) }; return q; },
  functions: { invoke: async () => invoke() },
});
let r = await loadPrivateEvents(client(() => ({})));
eq("missing tables are reported with their code", [r.data, r.code], [null, "PGRST205"]);
r = await loadHistory(client(() => ({ data: { weeks: 12, since: "2026-09-07", through: "2026-12-01", rows: [{ instructor: "Ana Prueba, Bea Muestra", class_type: "Yoga Flow", sessions: 9, recent: 3, avg_checked_in: 10 }] }, error: null })));
eq("both counts load in one call, a shared class for each of them", [r.data.all.get("bea muestra|yoga flow").sessions, r.data.recent.get("ana prueba|yoga flow").sessions, r.data.weeks, r.data.through], [9, 3, 12, "2026-12-01"]);
r = await loadHistory(client(() => ({ data: null, error: { code: "42501" } })));
ok("history that fails is an error, not zeros", r.data === null && !!r.error);
await saveEvent(client(() => ({ data: {}, error: null })), draft, [{ ...ana, taught: undefined }]);
eq("only the id and name of a person are sent", calls.at(-1)[1].p_people, [{ instructor_id: "ana", name: "Ana Prueba" }]);
r = await saveEvent(client(() => ({ data: null, error: { code: "PT409", message: "Someone else changed this." } })), draft, null);
eq("a clash of edits keeps its own words", [r.error, r.code], ["Someone else changed this.", "PT409"]);
r = await saveEvent(client(() => ({ data: null, error: { code: "23505", message: "duplicate key value violates unique constraint" } })), draft, null);
ok("picked twice, in plain words", /twice/.test(r.error) && !/constraint/.test(r.error), r.error);
eq("nobody assigned: nothing to load", await loadRecheck(client(() => ({})), { events: [base], plans: [], today: TODAY }), { slotsByPlan: new Map(), subs: [], bookings: [] });
await markTold(client(() => ({ data: { ok: true }, error: null })), { id: "e", version: 7 }, "ana");
eq("told by hand is tied to the version on screen", calls.at(-1), ["mark_private_event_told", { p_event_id: "e", p_instructor_id: "ana", p_version: 7 }]);
await undoTold(client(() => ({ data: { ok: true }, error: null })), "n1");
eq("undo names the one notice", calls.at(-1), ["undo_private_event_told", { p_notice_id: "n1" }]);
{
  // Before the tab is opened: new requests and open events, nothing else.
  const tables = { private_event_requests: [{ id: "r1", status: "new" }, { id: "r2", status: "approved" }], private_events: [{ ...base, people: undefined, notices: undefined }, { ...base, id: "old", status: "done" }], private_event_instructors: [{ ...ana, event_id: "e1" }, { ...ana, id: "p9", event_id: "old" }], private_event_notices: [] };
  const read = [];
  const from = (table) => {
    let rows = tables[table];
    read.push(table);
    const q = { select: () => q, order: () => q, eq: (k, v) => ((rows = rows.filter((x) => x[k] === v)), q), neq: (k, v) => ((rows = rows.filter((x) => x[k] !== v)), q), in: (k, v) => ((rows = rows.filter((x) => v.includes(x[k]))), q), range: async () => ({ data: rows, error: null }) };
    return q;
  };
  const res = await loadOpenPrivateEvents({ from });
  eq("only what the number needs", [res.data.requests.map((x) => x.id), res.data.events.map((x) => [x.id, x.people.length]), read.length], [["r1"], [["e1", 1]], 4]);
  const l = queue({ requests: res.data.requests, events: res.data.events, ...at });
  eq("and the number comes out right", needsYou(l).total, 2);
}
eq("a place nobody picked is sent as empty", eventPayload(draft).place, null);
const notify = async (action, invoke) => (await callNotifier(client(() => ({}), invoke), action, { eventId: "e", instructorId: "i" })).code;
eq("no function yet", await notify("send", () => ({ data: null, error: { context: { status: 404 } } })), "not_set_up");
eq("lost while sending is unclear", await notify("send", () => { throw new Error("x"); }), "unclear");
eq("lost while previewing is not", await notify("preview", () => ({ data: null, error: {} })), "failed");
ok("the mailer's raw error never reaches the screen", !/Unauthorized/.test((await callNotifier(client(() => ({}), () => ({ data: { ok: false, code: "failed", reason: "Unauthorized" }, error: null })), "send", { eventId: "e", instructorId: "i" })).error));
eq("the function's own answer", await notify("send", () => ({ data: { ok: false, code: "changed", message: "m" }, error: null })), "changed");

const total = passed + failures.length;
if (failures.length) {
  console.log(`\nFAIL  ${failures.length} of ${total} checks failed\n`);
  for (const f of failures) console.log(`  x ${f}`);
  process.exit(1);
}
console.log(`\nPASS  ${passed} of ${total} checks passed\n`);
