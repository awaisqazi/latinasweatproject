// Private events flow (Studio Spaces > Private Events): reading what a client
// wrote on the form, where each request or event stands, its one next step,
// and which email an instructor is due. Pure functions only.
//   Planner and conflict check: privateEvents.js
//   Data calls:                 privateEventsData.js
//   Tests:                      test/privateEventFlow.test.mjs
//
// The database decides what may be sent (app_private.private_event_notice_state
// in 20261230120000_private_events.sql). noticeState() here gives the same
// answer for the screen; keep the two in step.

import { hhmm, nameKey } from "./scheduleBuilder.js";
import { formatTime12 } from "./spacesAdmin.js";
import {
  DEFAULT_ARRIVE,
  DEFAULT_LENGTH,
  DEFAULT_STAY,
  DEFAULT_TRAVEL,
  EVENT_SPACE,
  OFF_SITE,
  dayText,
  inCalendar,
  isDate,
  joinWords,
  noWasForAnotherTime,
  placeLabel,
  spaceOnly,
  uncheckedNote,
} from "./privateEvents.js";

/** The last one reads "Done" once the event is over. */
export const STAGES = Object.freeze(["Request", "Review", "Assign", "Notify", "Confirmed"]);
/** An email with no answer from the mailer after this long needs a person to look. */
export const SENDING_LIMIT_MS = 3 * 60 * 1000;

const text = (v) => String(v ?? "").trim();
/** The studio's day for a timestamp: "2027-01-16". */
export const chicagoDay = (ts) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago" }).format(new Date(ts || 0));

/* ------------------------------------------------------------------ *
 * Reading the form's free text. Each reader answers only when there is one
 * possible reading; otherwise null, and staff type it in themselves.
 * ------------------------------------------------------------------ */

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const iso = (y, m, d) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

/**
 * "January 16, 2027", "Saturday, March 6, 2027", "1/16/2027" or "2027-01-16"
 * -> "2027-01-16". Null when there is no year, more than one date, a range, or
 * a weekday that does not match.
 */
export function readDate(value) {
  const s = text(value).toLowerCase().replace(/(\d)(st|nd|rd|th)\b/g, "$1");
  if (!s) return null;
  const month = MONTHS.map((m) => `${m}|${m.slice(0, 3)}`).join("|");
  const found = [];
  let rest = s;
  const take = (re, read) => {
    rest = rest.replace(re, (...m) => {
      found.push(read(m));
      return " ";
    });
  };
  take(/\b(20\d\d)-(\d{1,2})-(\d{1,2})\b/g, (m) => iso(m[1], m[2], m[3]));
  take(/\b(\d{1,2})\/(\d{1,2})\/(20\d\d)\b/g, (m) => iso(m[3], m[1], m[2]));
  take(new RegExp(`\\b(${month})\\.?\\s+(\\d{1,2})\\s*,?\\s+(20\\d\\d)\\b`, "g"), (m) =>
    iso(m[3], MONTHS.findIndex((x) => x.startsWith(m[1].slice(0, 3))) + 1, m[2]),
  );
  if (found.length !== 1 || !isDate(found[0])) return null;
  // Only a matching weekday may be left over ("or the 23rd" means a choice).
  const left = rest.replace(/[\s,.]+/g, " ").trim();
  if (!left) return found[0];
  const day = DAYS.findIndex((d) => left === d || left === d.slice(0, 3));
  return day >= 0 && day === new Date(`${found[0]}T12:00:00Z`).getUTCDay() ? found[0] : null;
}

/** "about 100", "60 guests" -> 100, 60. A range or two numbers -> null. */
export function readGuests(value) {
  const s = text(value).toLowerCase().replace(/(\d),(\d{3})\b/g, "$1$2");
  const m = /^(?:about|around|approximately|approx\.?|roughly|~)?\s*(\d{1,5})\s*(?:people|guests|persons|ppl|attendees)?\.?$/.exec(s);
  const n = m ? Number(m[1]) : 0;
  return n >= 1 && n <= 10000 ? n : null;
}

/**
 * The start, only when they labelled exactly one: "Set up 4p. Start time 6p.
 * Ending/clean up 11p." -> "18:00". "4 pm to 10 pm" -> null, because the form
 * asks for setup and cleanup in the same box. It needs "am", "a.m." or an a or
 * p right after the number: "start 6 a little after dinner" is not 6 AM.
 */
export function readStart(value) {
  const s = text(value).toLowerCase();
  const all = [...s.matchAll(/\bstart(?:s|ing)?(?:\s+time)?\s*(?:is|at|:|-|=)?\s*(\d{1,2})(?::(\d{2}))?(?:\s*([ap])\.?m|([ap]))(?![a-z])/g)];
  if (all.length !== 1) return null;
  // "Setup start 4p" is not the event's start.
  if (/(set\s*-?\s*up|clean\s*-?\s*up|load\s*-?\s*in)\s*$/.test(s.slice(0, all[0].index))) return null;
  const h = Number(all[0][1]);
  const min = Number(all[0][2] || 0);
  if (h < 1 || h > 12 || min > 59) return null;
  return `${String((h % 12) + ((all[0][3] || all[0][4]) === "p" ? 12 : 0)).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}

/** The answers to show, in form order: [{ label, value }]. Blank ones are left out. */
export function requestAnswers(request) {
  const known = [
    ["Type of event", request?.event_type],
    ["Date", request?.date_text],
    ["Time, with setup and cleanup", request?.time_text],
    ["Guests", request?.guests_text],
    ["Cocktail or seated", request?.setting_text],
    ["Food or alcohol", request?.catering_text],
    ["Anything else", request?.notes],
    ["Heard about LSP from", request?.heard_text],
  ];
  const out = known.map(([label, value]) => ({ label, value: text(value) })).filter((a) => a.value);
  // Questions the form gained later: whatever is in the payload and not above.
  const shown = new Set(
    [request?.contact_name, request?.email, request?.phone, request?.organization, ...known.map((k) => k[1])].map(nameKey),
  );
  const payload = request?.payload && typeof request.payload === "object" ? request.payload : {};
  for (const [label, raw] of Object.entries(payload)) {
    const value = text(Array.isArray(raw) ? raw.join(", ") : raw);
    if (value && !shown.has(nameKey(value))) out.push({ label, value });
  }
  return out;
}

export function requestTitle(request) {
  return text(request?.organization) || text(request?.contact_name) || "Event request";
}

/* ------------------------------------------------------------------ *
 * Drafts (the form fields)
 * ------------------------------------------------------------------ */

export function blankEvent() {
  return {
    id: null,
    version: null,
    request_id: null,
    status: "planning",
    event_name: "",
    event_date: "",
    start_time: "",
    duration_minutes: DEFAULT_LENGTH,
    format_name: "",
    place: "",
    address: "",
    travel_minutes: DEFAULT_TRAVEL,
    arrive_minutes: DEFAULT_ARRIVE,
    stay_minutes: DEFAULT_STAY,
    audience: [],
    in_class: false,
    instructors_needed: 1,
    headcount: "",
    bring: "",
    note_to_instructor: "",
    internal_notes: "",
    people: [],
  };
}

/** Only the letters and numbers, in lower case, one space between words. */
const plainWords = (v) => text(v).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/**
 * What an event from this request is called at first. Instructors see it, so a
 * private person's full name is never the default: only their first name.
 */
export function eventNameFor(request) {
  const org = text(request?.organization);
  const contact = text(request?.contact_name);
  // "-", "n/a" and the like mean they left it blank.
  const blank = /^(n a|na|none|no|nope|nothing|self|myself|me|personal|private|individual|not applicable)?$/.test(plainWords(org));
  if (!blank && plainWords(org) !== plainWords(contact)) return org;
  return contact ? `Private event for ${contact.split(/\s+/)[0]}` : "Private event";
}

/**
 * True when the client's full name is in what instructors would see. In the
 * event name it always counts, also inside a longer name ("Dora Cliente
 * Studio"). In the note it is fine for a company: "ask for Dora Cliente".
 */
export function namesPrivateClient(details, request) {
  const contact = plainWords(request?.contact_name).split(" ");
  if (contact.length < 2) return false;
  const names = [contact.join(" "), `${contact[0]} ${contact[contact.length - 1]}`];
  const has = (v) => names.some((n) => ` ${plainWords(v)} `.includes(` ${n} `));
  if (has(details?.event_name)) return true;
  const company = nameKey(eventNameFor(request)) === nameKey(request?.organization);
  return !company && [details?.bring, details?.note].some(has);
}

/** The first draft of an event from a request. Staff check every line of it. */
export function eventFromRequest(request) {
  return {
    ...blankEvent(),
    request_id: request.id,
    event_name: eventNameFor(request),
    event_date: readDate(request.date_text) || "",
    start_time: readStart(request.time_text) || "",
    headcount: readGuests(request.guests_text) ?? "",
    // Never guessed: the form asks for setup and cleanup, not the class.
    duration_minutes: "",
  };
}

/** A saved event as form fields. */
export function eventToDraft(event) {
  const blank = blankEvent();
  const out = { ...blank };
  for (const key of Object.keys(blank)) if (event[key] !== null && event[key] !== undefined) out[key] = event[key];
  out.start_time = hhmm(event.start_time);
  // Not known is empty, never a default.
  out.duration_minutes = event.duration_minutes ?? "";
  if (event.place !== OFF_SITE) out.travel_minutes = DEFAULT_TRAVEL;
  // Stored as 0 for a regular class. The usual minutes come back if it stops being one.
  if (event.in_class) [out.arrive_minutes, out.stay_minutes] = [DEFAULT_ARRIVE, DEFAULT_STAY];
  out.audience = [...(event.audience || [])];
  out.people = [...(event.people || [])];
  return out;
}

/**
 * A saved event in the planner. One approved without a length starts at the
 * usual one, as a new event does. A past one keeps "not known" empty.
 */
export function planDraft(event, today) {
  const draft = eventToDraft(event);
  const ahead = ["planning", "confirmed"].includes(event.status) && !spaceOnly(event) && !(event.event_date && String(event.event_date) < today);
  return ahead && !text(draft.duration_minutes) ? { ...draft, duration_minutes: DEFAULT_LENGTH } : draft;
}

const between = (v, low, high) => v !== "" && v !== null && v !== undefined && Number.isInteger(Number(v)) && Number(v) >= low && Number(v) <= high;

/** What is missing before a request can be approved, or "". */
export function approvalProblem(draft, { checked = false, space = false } = {}) {
  if (!text(draft.event_name)) return "Add a name for the event.";
  if (space && !draft.place) return "Pick a place.";
  if (text(draft.event_date) && !isDate(draft.event_date)) return "Check the date.";
  if ((text(draft.event_date) || text(draft.start_time)) && !checked) return `Tick that you checked the date and ${space ? "times" : "start"}.`;
  return "";
}

/**
 * What is missing before a draft can be saved, as a sentence, or "".
 * past: an event that already happened can be saved with the time unknown. So
 * can one that is only the space.
 */
export function draftProblem(draft, { past = false } = {}) {
  const loose = past || spaceOnly(draft);
  if (!text(draft.event_name)) return "Add a name for the event.";
  if (!isDate(draft.event_date) && !(loose && !past && !text(draft.event_date))) return "Add the date.";
  if (!loose && !hhmm(draft.start_time)) return "Add the start time.";
  if (!loose && !text(draft.duration_minutes)) return "Add the length.";
  if (!draft.place) return "Pick a place.";
  if (text(draft.duration_minutes) && !between(draft.duration_minutes, 10, 720)) return "The length has to be between 10 and 720 minutes.";
  if (draft.place === OFF_SITE && !between(draft.travel_minutes, 0, 300)) return "Travel has to be between 0 and 300 minutes.";
  if (!between(draft.arrive_minutes, 0, 240)) return "Minutes before has to be between 0 and 240.";
  if (!between(draft.stay_minutes, 0, 240)) return "Minutes after has to be between 0 and 240.";
  if (text(draft.headcount) && !between(draft.headcount, 1, 10000)) return "Expected guests has to be a number.";
  return "";
}

/* ------------------------------------------------------------------ *
 * Emails to instructors
 * ------------------------------------------------------------------ */

const DETAIL_NAMES = [
  ["event_name", "name"],
  ["date", "date"],
  ["start", "start time"],
  ["minutes", "length"],
  ["arrive_minutes", "arrival time"],
  ["stay_minutes", "time after"],
  ["format", "format"],
  ["place", "place"],
  ["address", "address"],
  ["in_class", "regular class"],
  ["guests", "guests"],
  ["audience", "group"],
  ["bring", "what to bring"],
  ["note", "note"],
  ["with", "co-instructor"],
];

/** The details an email to this person would carry today (the SQL's fixed list). */
export function emailDetails(event, person) {
  const orNull = (v) => text(v) || null;
  return {
    event_name: text(event.event_name),
    date: event.event_date ? String(event.event_date).slice(0, 10) : null,
    start: hhmm(event.start_time),
    minutes: event.duration_minutes ? Number(event.duration_minutes) : null,
    arrive_minutes: Number(event.arrive_minutes),
    stay_minutes: Number(event.stay_minutes),
    format: orNull(event.format_name),
    place: event.place || null,
    address: event.place === OFF_SITE ? orNull(event.address) : null,
    in_class: !!event.in_class,
    guests: text(event.headcount) ? Number(event.headcount) : null,
    audience: [...(event.audience || [])].sort(),
    bring: orNull(event.bring),
    note: orNull(event.note_to_instructor),
    with: (event.people || [])
      .filter((p) => p.reply !== "declined" && (!p.instructor_id || p.instructor_id !== person.instructor_id))
      .sort((a, b) => a.position - b.position || String(a.name).localeCompare(String(b.name)))
      .map((p) => p.name),
  };
}

// Spacing alone is not a change (private_event_plain_details in the database).
const plain = (v) => (typeof v === "string" ? v.replace(/[ \t\n\r\f\v\u00a0]+/g, " ").replace(/^ | $/g, "") : v ?? null);

/** Which details differ from what they were told: ["date", "start time"]. */
export function changedDetails(sent, now) {
  return DETAIL_NAMES.filter(([key]) => JSON.stringify(plain(sent?.[key])) !== JSON.stringify(plain(now?.[key]))).map(([, name]) => name);
}

const time = (v) => Date.parse(v || "") || 0;

/**
 * Where one person's emails stand for one event.
 * @param {object} event with .people and .notices
 * @param {{ instructor_id: string|null, name: string }} person
 * @returns {{ due: "assign"|"update"|"cancel"|null, also: "assign"|"update"|"cancel"|null, changed: string[], last: object|null, told: object[], open: object|null, sending: boolean, failed: object|null }}
 *   also: nothing is due, because staff told them themselves, but this email can still go out too.
 *   told: the last email and the last time staff told them, newest first.
 *   last: the last one that went out, or that staff told them themselves. open: one still going out, or unclear.
 *   failed: the last try, when it failed and nothing came after it.
 */
export function noticeState(event, person, { today, now = Date.now() }) {
  const mine = (event.notices || [])
    .filter((n) => person.instructor_id && n.instructor_id === person.instructor_id && n.status !== "undone")
    .sort((a, b) => time(b.created_at) - time(a.created_at));
  const mail = mine.find((n) => n.status === "sent") || null;
  const byHand = mine.find((n) => n.status === "by_hand") || null;
  const told = [mail, byHand].filter(Boolean).sort((a, b) => mine.indexOf(a) - mine.indexOf(b));
  const last = told[0] || null;
  const open = mine.find((n) => n.status === "sending" || n.status === "unknown") || null;
  const out = {
    due: null,
    also: null,
    changed: [],
    last,
    told,
    open,
    sending: !!open && open.status === "sending" && now - time(open.created_at) < SENDING_LIMIT_MS,
    failed: mine[0]?.status === "failed" ? mine[0] : null,
  };
  if (!person.instructor_id || event.status === "done" || String(event.event_date) < today) return out;
  const row = (event.people || []).find((p) => p.instructor_id === person.instructor_id);
  const knows = last?.kind === "assign" || last?.kind === "update";
  const active = !!row && row.reply !== "declined" && ["planning", "confirmed"].includes(event.status);
  if (active && !knows) out.due = "assign";
  else if (active) {
    const details = emailDetails(event, person);
    out.changed = changedDetails(last.details, details);
    if (out.changed.length) out.due = "update";
    else if (last === byHand) out.also = !mail || mail.kind === "cancel" ? "assign" : changedDetails(mail.details, details).length ? "update" : null;
  } else if (row?.reply !== "declined") {
    if (knows) out.due = "cancel";
    else if (last && last === byHand) out.also = "cancel";
  }
  return out;
}

/** People emailed about the event who are not on it any more: [{ instructor_id, name }]. */
export function formerPeople(event) {
  const on = new Set((event.people || []).map((p) => p.instructor_id).filter(Boolean));
  const out = new Map();
  for (const n of event.notices || []) {
    if (n.instructor_id && !["failed", "undone"].includes(n.status) && !on.has(n.instructor_id)) out.set(n.instructor_id, { instructor_id: n.instructor_id, name: n.instructor_name });
  }
  return [...out.values()];
}

/** Before "I told them myself" can be pressed: what is missing, or "". */
export function tellProblem(event, due) {
  if (due === "cancel") return "";
  if (!event.event_date || !hhmm(event.start_time) || !event.duration_minutes || !event.place) return "Add the date, start time, length and place first.";
  return text(event.format_name) ? "" : "Pick the format first, so they know what they would teach.";
}

/**
 * The question to answer before it is recorded, and what they should have been
 * told: { title, facts }.
 */
export function tellQuestion(event, person, state, today) {
  const who = first(person.name);
  const old = state.due === "cancel" ? state.last?.details : null;
  const date = old ? old.date : event.event_date;
  const start = hhmm(old ? old.start : event.start_time);
  const when = `${date ? dayText(date, today) : ""}${start ? ` at ${formatTime12(start)}` : ""}`;
  if (state.due === "cancel") return { title: `Did you tell ${who} ${event.status === "cancelled" ? "that it is cancelled" : "that they are off this event"}?`, facts: [old?.event_name || event.event_name, when].filter(Boolean) };
  const facts = [when, event.place === OFF_SITE ? text(event.address) || "Off site, no address yet" : placeLabel(event.place), text(event.format_name)].filter(Boolean);
  if (state.due === "update") return { title: `Did you tell ${who} what changed?`, facts: [`Changed: ${state.changed.join(", ")}`, ...facts] };
  return { title: `Did you tell ${who} the date, time and place?`, facts };
}

/** People still on the event: everyone who has not said no. */
export function activePeople(event) {
  return (event?.people || []).filter((p) => p.reply !== "declined");
}

/** Something that looks like a phone number, for a warning before sending. */
export function looksLikePhone(value) {
  return /(?:\+?1[\s.-]*)?\(?\d{3}\)?[\s.-]*\d{3}[\s.-]*\d{4}(?!\d)/.test(String(value || ""));
}

/* ------------------------------------------------------------------ *
 * The one next step
 * ------------------------------------------------------------------ */

const first = (name) => text(name).split(/\s+/)[0] || "them";

/** Who taught a done event, in words. Planned is not the same as taught. */
export function taughtLine(event) {
  const taught = (event.people || []).filter((p) => p.taught === true).map((p) => p.name);
  if (taught.length) return `Taught by ${joinWords(taught)}${event.in_class ? ", inside a regular class" : ""}`;
  const planned = activePeople(event).filter((p) => p.taught !== false).map((p) => p.name);
  return planned.length ? `Teacher not recorded. ${joinWords(planned)} ${planned.length === 1 ? "was" : "were"} planned` : "Teacher not recorded";
}

/**
 * hasEmail(person): whether an email is on file for them.
 * isBooked(event): whether its room is in Space Calendar under its name.
 * @returns {{ stage: number, key: string|null, label: string, line: string, person: object|null }}
 *   stage  index in STAGES
 *   key    plan | assign | notify | reply | resolve | tell | space | finish, or
 *          null when there is nothing to do
 *   label  the button
 *   line   where it stands, in one short line
 *   due    with notify and tell: assign | update | cancel
 */
export function nextStep(event, { today, now = Date.now(), hasEmail = () => true, isBooked = () => false }) {
  const step = (stage, key, label, line, person = null, due = null) => ({ stage, key, label, line, person, due });
  const people = activePeople(event);
  const everyone = [...(event.people || []), ...formerPeople(event)];
  const states = everyone.map((p) => ({ p, s: noticeState(event, p, { today, now }) }));
  const upcoming = !event.event_date || String(event.event_date) >= today;

  if (upcoming && event.status !== "done") {
    const unclear = states.find((x) => x.s.open && !x.s.sending);
    if (unclear) return step(3, "resolve", "Check the last email", `We cannot tell if the email to ${unclear.p.name} went out`, unclear.p);
    const owed = states.find((x) => x.s.due === "cancel" && !x.s.sending);
    if (owed) {
      const line = event.status === "cancelled" ? `Cancelled. ${owed.p.name} has not been told` : `${owed.p.name} was replaced and has not been told`;
      return step(3, hasEmail(owed.p) ? "notify" : "tell", `Tell ${first(owed.p.name)}`, `${line}${hasEmail(owed.p) ? "" : ". No email on file"}`, owed.p, "cancel");
    }
  }
  if (event.status === "cancelled") return step(4, null, "", "Cancelled");
  if (event.status === "done") return step(4, null, "", taughtLine(event));
  if (spaceOnly(event)) {
    if (!upcoming) return step(4, null, "", "Space only. The date has passed");
    if (!event.event_date) return step(2, "plan", "Add the date", "Space only. Needs a date");
    if (!inCalendar(event.place)) {
      return step(4, null, "", event.place === EVENT_SPACE ? "Space only. The Mural Park event space is not in Space Calendar, so hold the date by hand" : "Space only");
    }
    return isBooked(event) ? step(4, null, "", "Space only. The room is booked") : step(2, "space", "Book the space", "Space only. Book the space in Space Calendar");
  }
  if (!upcoming) return step(4, "finish", "Did it happen?", "Say who taught");
  const missing = [event.event_date ? "" : "a date", hhmm(event.start_time) ? "" : "a start time", event.duration_minutes ? "" : "a length", event.place ? "" : "a place"].filter(Boolean);
  if (missing.length) return step(2, "plan", "Plan it", `Needs ${joinWords(missing)}`);

  const needed = Number(event.instructors_needed) || 1;
  if (people.length < needed) {
    const no = (event.people || []).filter((p) => p.reply === "declined" && !noWasForAnotherTime(p, event));
    const left = needed - people.length;
    return step(
      2,
      "assign",
      no.length ? "Pick the next person" : needed > 1 && people.length ? "Assign one more" : "Assign instructor",
      no.length ? `${joinWords(no.map((p) => p.name))} said no` : left < needed ? "Needs one more instructor" : left === 1 ? "Needs an instructor" : `Needs ${left} instructors`,
    );
  }
  const sending = states.find((x) => x.s.sending);
  if (sending) return step(3, null, "", `Emailing ${sending.p.name}`);
  // Someone who already said yes by text does not have to be emailed first.
  const untold = states.find((x) => x.s.due === "assign" && x.p.reply === "waiting");
  if (untold && !hasEmail(untold.p)) return step(3, "tell", `Tell ${first(untold.p.name)}`, `${untold.p.name} has no email on file. Tell them yourself`, untold.p, "assign");
  if (untold) return step(3, "notify", `Notify ${first(untold.p.name)}`, `${untold.p.name} is picked but not told yet`, untold.p, "assign");
  const changed = states.find((x) => x.s.due === "update");
  if (changed && !hasEmail(changed.p)) return step(3, "tell", `Tell ${first(changed.p.name)}`, `Details changed since ${changed.p.name} was told. No email on file`, changed.p, "update");
  if (changed) return step(3, "notify", "Send the changes", `Details changed since ${changed.p.name} was told`, changed.p, "update");
  const waiting = states.find((x) => x.p.reply === "waiting" && people.includes(x.p));
  if (waiting) {
    const since = waiting.s.last ? ` since ${dayText(chicagoDay(waiting.s.last.created_at), today)}` : "";
    return step(3, "reply", "Record the answer", `Waiting for ${first(waiting.p.name)}${since}`, waiting.p);
  }
  return step(4, null, "", `${joinWords(people.map((p) => p.name))} said yes`);
}

/** The next step after a save, to follow "Next: ". "" when there is none. */
export function nextWords(step) {
  const who = step?.person?.name;
  const due = step?.due;
  if (step?.key === "notify") return due === "update" ? `send ${who} the changes` : due === "cancel" ? `tell ${who} they are off it` : `notify ${who}`;
  if (step?.key === "tell") return `tell ${who} ${due === "update" ? "what changed" : due === "cancel" ? "they are off it" : "yourself"}, there is no email on file`;
  return { plan: "add what is missing", assign: "pick an instructor", space: "book the space in Space Calendar", reply: `record what ${who} answers` }[step?.key] || "";
}

/** Checked off for the format on the Instructors tab. */
export function isCheckedOff(person, formatName, roster) {
  const format = roster?.formatByName?.get(nameKey(formatName));
  return !!format && !!person?.formatIds?.has(format.id);
}

/** What to watch out for, beside the next step. */
export function eventFlags(event, { roster, today = "" }) {
  const out = [];
  if (!["planning", "confirmed"].includes(event.status) || String(event.event_date) < today) return out;
  // Undoing a "Said no" after someone else was picked leaves one too many.
  const on = activePeople(event).map((p) => p.name);
  const needed = Number(event.instructors_needed ?? 1);
  if (needed > 0 && on.length > needed) out.push(`${joinWords(on)} are ${on.length === 2 ? "both" : "all"} picked, but this event needs ${needed}. Take someone off with "Edit or change instructor".`);
  for (const p of activePeople(event)) {
    if (!p.instructor_id) {
      out.push(`${p.name} is not on the instructor list, so they cannot be emailed from here.`);
      continue;
    }
    const person = roster?.instructorById?.get(p.instructor_id);
    if (person && event.format_name && !isCheckedOff(person, event.format_name, roster)) out.push(uncheckedNote(person.name, event.format_name));
    if (person && person.status !== "active") out.push(`${person.name} is now ${person.status === "former" ? "a former instructor" : "paused"}. Check with them or pick someone else.`);
  }
  if (event.request && ["withdrawn", "declined"].includes(event.request.status)) out.push("The client's request is closed.");
  return out;
}

export function replyText(reply) {
  return reply === "accepted" ? "Accepted" : reply === "declined" ? "Declined" : "Waiting for reply";
}

/**
 * The work queue. Each list is sorted for reading top to bottom.
 *   review    new requests, oldest first
 *   update    events whose date passed without being closed
 *   coming    planning and confirmed, soonest first; also cancelled events
 *             with someone still to tell
 *   closed    done, cancelled, and requests closed without an event, newest first
 */
export function queue({ requests = [], events = [], today, now = Date.now(), hasEmail, isBooked }) {
  const review = requests.filter((r) => r.status === "new").sort((a, b) => time(a.submitted_at) - time(b.submitted_at));
  const update = [];
  const coming = [];
  const closed = [];
  for (const e of events) {
    const step = nextStep(e, { today, now, hasEmail, isBooked });
    // No date yet: last in the list.
    const row = { type: "event", id: e.id, event: e, step, date: e.event_date ? String(e.event_date) : "9999" };
    if (step.key === "finish") update.push(row);
    // Nobody has to say who taught an event that was only the space.
    else if (spaceOnly(e) && e.event_date && String(e.event_date) < today) closed.push(row);
    else if (["planning", "confirmed"].includes(e.status) || step.key) coming.push(row);
    else closed.push(row);
  }
  const withEvent = new Set(events.map((e) => e.request_id).filter(Boolean));
  for (const r of requests) {
    if (r.status === "new" || withEvent.has(r.id)) continue;
    const line =
      r.status === "approved"
        ? r.needs_instructor ? "Approved, then the event was deleted" : "Approved, no instructor needed"
        : r.status === "declined" ? "Declined" : "Withdrawn by the client";
    closed.push({ type: "request", id: r.id, request: r, line, date: chicagoDay(r.decided_at || r.submitted_at) });
  }
  const soonest = (a, b) => a.date.localeCompare(b.date) || hhmm(a.event?.start_time).localeCompare(hhmm(b.event?.start_time));
  update.sort(soonest);
  coming.sort(soonest);
  closed.sort((a, b) => b.date.localeCompare(a.date));
  return { review, update, coming, closed };
}

/**
 * What needs a person now, for the line at the top and the number on the tab.
 * Waiting for a reply is not on it. An event with a clash counts once, as that.
 * checks: Map from recheckAssigned().
 * @returns {{ total: number, text: string }} "5 need you: 2 requests, 1 to notify"
 */
export function needsYou(lists, checks = new Map()) {
  const n = { clash: 0, notify: 0, tell: 0, resolve: 0, assign: 0, plan: 0, space: 0 };
  for (const row of lists.coming) {
    const mine = row.event.people?.some((p) => p.id === row.step.person?.id);
    const key = checks.get(row.id)?.state === "clash" && (!row.step.key || row.step.key === "reply" || row.step.key === "assign" || (["notify", "tell"].includes(row.step.key) && mine && row.event.status !== "cancelled")) ? "clash" : row.step.key;
    if (key in n) n[key] += 1;
  }
  const say = (count, one, many = one) => (count ? `${count} ${count === 1 ? one : many}` : "");
  const parts = [
    say(lists.review.length, "request", "requests"),
    say(n.clash, "clash", "clashes"),
    say(n.resolve, "email to check", "emails to check"),
    say(n.notify + n.tell, "to notify"),
    say(n.assign, "needs an instructor", "need an instructor"),
    say(n.plan, "to plan"),
    say(n.space, "space to book", "spaces to book"),
    say(lists.update.length, "to close"),
  ].filter(Boolean);
  const total = lists.review.length + lists.update.length + Object.values(n).reduce((a, b) => a + b, 0);
  return { total, text: total ? `${total} ${total === 1 ? "needs" : "need"} you: ${parts.join(", ")}` : "Nothing needs you right now" };
}

/** Names whose yes a save takes back: the date, time, length, place or format changed. */
export function willAskAgain(before, after) {
  if (!before || !["planning", "confirmed"].includes(before.status)) return [];
  const key = (e) => JSON.stringify([String(e.event_date), hhmm(e.start_time), Number(e.duration_minutes), e.place, text(e.format_name)]);
  if (key(before) === key(after)) return [];
  return (before.people || []).filter((p) => p.reply === "accepted").map((p) => p.name);
}

/** "Emailed, Jan 4, by Staff Ejemplo", "Told by text or call, Dec 30, by Ana" */
export function sentLine(notice, today) {
  const about = notice.kind === "assign" ? "" : notice.kind === "update" ? " about the changes" : " that they do not need to come";
  const what = `${notice.status === "by_hand" ? "Told by text or call" : "Emailed"}${about}`;
  return `${what}, ${dayText(chicagoDay(notice.created_at), today)}${notice.sent_by_name ? `, by ${notice.sent_by_name}` : ""}`;
}

/** What the email leaves out because nobody filled it in: ["guests", "what to bring"]. */
export function notFilledIn(details) {
  return [details?.guests ? "" : "guests", details?.audience?.some((a) => a !== "chair") ? "" : "who the group is", details?.bring ? "" : "what to bring"].filter(Boolean);
}

/** The mail service's own error, in words staff can act on. Never shown raw. */
export function plainMailError(error) {
  const e = String(error || "");
  if (/^Checked by hand/.test(e)) return "You checked, and the last email did not go out. Send it again, or tell them yourself.";
  // "Limit Exceeded: Email Body Size" is about this email, not about the day.
  if (/body size|too (long|large|big)/i.test(e)) return "The details are too long for one email. Shorten the note, then send it again.";
  if (/too many times|quota|limit/i.test(e)) return "The email account has reached its limit for today. Try again tomorrow, or tell them yourself.";
  if (/busy|try again/i.test(e)) return "The email service is busy. Wait a minute, then send it again.";
  if (/email address|invalid.*(email|address|recipient)/i.test(e)) return "The email address on file does not work. Fix it in their profile, then send it again.";
  if (/unauthorized|permission|authoriz/i.test(e)) return "The email service did not accept the dashboard. Tell whoever looks after the website, and tell the instructor yourself for now.";
  return "The email did not go out. Try again, or tell them yourself.";
}
