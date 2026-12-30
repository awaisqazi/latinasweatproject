// Private events planner (Studio Spaces > Private Events): who has no class
// conflict at a date and time, and who to ask first. Pure functions only.
//   Flow, emails and request reading: privateEventFlow.js
//   Data calls:                       privateEventsData.js
//   Database:                         supabase/migrations/20261230120000_private_events.sql
//   Tests:                            test/privateEvents.test.mjs
//
// What the check knows: the schedule plan for that date, accepted sub
// requests, and other private events saved here. It does NOT know anyone's
// personal plans, one-off class changes made only in MarianaTek, or holidays.
// So the words are always "No class conflict", never "available".
//
// Names: people are matched by roster id where there is one, else by their
// exact full name (nameKey). Nothing here guesses that two names are the same
// person.
//
// Minutes: every time is minutes from midnight at the start of the event's
// date, in studio time. Yesterday is negative and tomorrow is over 1440, so an
// event with travel past midnight still compares correctly.

import { CLASS_ROOMS, ROOM_SHORT, formatTime12 } from "./spacesAdmin.js";
import {
  addDays,
  chicagoParts,
  currentPlan,
  hhmm,
  minutesOf,
  monthLabel,
  monthStart,
  nameKey,
  shortDate,
  splitInstructors,
  weekdayOf,
} from "./scheduleBuilder.js";

/* ------------------------------------------------------------------ *
 * Scoring: change the balance here
 *
 * Only people who are active and checked off for the format are ranked. A
 * conflict moves someone to their own list, so it is not a number.
 *
 *   1. People who clearly teach the format: REGULAR.recent classes of it or
 *      more in the last ACTIVE_WEEKS weeks that had classes. Among them:
 *      anyone who has taught a group like this one (only when a group is
 *      ticked), then whoever has gone longest without a private event. Never
 *      comes first.
 *      In a small format, where fewer than REGULAR.enough people do, anyone
 *      who taught it in those weeks, or REGULAR.allTime times ever, counts too.
 *   2. Everyone else, by score. People in the same TIE_BAND count as equal,
 *      and again whoever has gone longest without one comes first.
 *
 * Weeks with no classes at all are skipped, so a closed studio does not make
 * everyone look like they stopped teaching. The database picks the weeks
 * (get_private_event_class_counts; the number 12 is there too).
 *
 * The score runs from 0 to 100. Class counts earn a fair share up to the cap;
 * the other two are a yes or a no:
 *   formatRecent    classes of this format in those weeks
 *   formatAllTime   classes of this format, ever
 *   groupFit        has taught a private event for a group like this
 *   experience      has taught a private event at all. It never adds up, so
 *                   doing more of them does not keep someone on top.
 *
 * Average checked in earns no points. It depends on the time slot and the room
 * size, so it only settles a tie that everything else left open. "Why" says so
 * when it did, without a number.
 *
 * When a history may be two people's combined (mixedHistory), none of those
 * classes is certain to be either person's, so they earn no points. If the
 * shared count would make them a regular, both stay with the regulars, last
 * among them. The count and a note are shown, and staff judge.
 *
 * A variant ("Gentle Yoga Flow" for Yoga Flow) is a format of its own here and
 * in MarianaTek. It is mentioned under "Why" and never counted.
 * ------------------------------------------------------------------ */
export const REGULAR = Object.freeze({ recent: 3, enough: 3, allTime: 10 });
export const WEIGHTS = Object.freeze({
  formatRecent: 45,
  formatAllTime: 25,
  groupFit: 20,
  experience: 10,
});
export const CAPS = Object.freeze({
  formatRecent: 12, // once a week
  formatAllTime: 30,
});
export const ACTIVE_WEEKS = 12;
/** A history that ends longer ago than this needs a new import. */
export const STALE_DAYS = 14;
export const TIE_BAND = 15;
/** Below this many classes an average says too little to use. */
export const MIN_CLASSES_FOR_AVERAGE = 5;

export const OFF_SITE = "Off site";
export const EVENT_SPACE = "Event space";
export const PLACES = Object.freeze([
  { value: "La Villita Room", label: "La Villita Room" },
  { value: "Gage Park Room", label: "Gage Park Room" },
  { value: EVENT_SPACE, label: "Event space at Mural Park" },
  { value: OFF_SITE, label: "Off site" },
]);
export const DEFAULT_LENGTH = 45;
export const DEFAULT_TRAVEL = 45;
// Instructor Handbook: arrive 15 minutes before and stay 15 minutes after.
export const DEFAULT_ARRIVE = 15;
export const DEFAULT_STAY = 15;
/** Who the group is. The values are fixed in the database. */
export const AUDIENCES = Object.freeze([
  { value: "beginners", label: "Beginners", phrase: "beginners" },
  { value: "kids", label: "Kids", phrase: "kids" },
  { value: "seniors", label: "Seniors", phrase: "seniors" },
  // Asked next to what to bring, not as a kind of group.
  { value: "chair", label: "The class needs chairs", phrase: "a chair-based class" },
  { value: "spanish", label: "Spanish speakers", phrase: "Spanish speakers" },
]);
export const DAY = 1440;

const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

/** "event space" etc. for a sentence. */
export function placeLabel(place) {
  return PLACES.find((p) => p.value === place)?.label || String(place || "");
}

/** Whole days from a to b ("YYYY-MM-DD"). */
export function daysBetween(a, b) {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);
}

/** True for a real calendar date from this century ("2027-02-30" is not). */
export function isDate(value) {
  return /^20\d\d-\d\d-\d\d$/.test(String(value ?? "")) && addDays(value, 0) === value;
}

/** Clock text for minutes that may fall on the day before or after. */
export function clock(minutes) {
  const m = ((Math.round(minutes) % DAY) + DAY) % DAY;
  const text = formatTime12(`${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`);
  if (minutes < 0) return `${text} the day before`;
  return minutes >= DAY ? `${text} the next day` : text;
}

/** "6:00 to 7:00 PM", "11:30 AM to 12:15 PM". */
export function timeRange(start, end) {
  const a = clock(start);
  const b = clock(end);
  const sameHalf = start >= 0 && end < DAY && a.slice(-2) === b.slice(-2);
  return `${sameHalf ? a.slice(0, -3) : a} to ${b}`;
}

/** "Saturday, January 16, 2027" */
export function longDate(dateStr) {
  if (!isDate(dateStr)) return "";
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(
    new Date(`${dateStr}T12:00:00Z`),
  );
}

/** "Jan 16", with the year when it is not this one. */
export function dayText(dateStr, today = "") {
  const year = String(dateStr || "").slice(0, 4);
  return `${shortDate(dateStr)}${today && year !== today.slice(0, 4) ? `, ${year}` : ""}`;
}

/** "beginners and Spanish speakers", or "". */
export function audienceText(audience) {
  const list = AUDIENCES.filter((a) => (audience || []).includes(a.value)).map((a) => a.phrase);
  return joinWords(list);
}

export function joinWords(list) {
  return list.length < 3 ? list.join(" and ") : `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}`;
}

/**
 * What staff have to confirm themselves before they assign someone. None of
 * this is in the dashboard, so it is shown as a reminder, never as checked.
 * The rules are the Instructor Handbook's (August 1, 2026).
 */
export function confirmList(event) {
  const group = audienceText(event?.audience);
  return [
    "Rubric average of 3 or higher, and safety never below 3.",
    "The class is within their training and the format they are assigned.",
    event?.in_class ? "They teach that class anyway, and know a group is joining." : `They can be there ${num(event?.arrive_minutes)} minutes before and ${num(event?.stay_minutes)} minutes after.`,
    "They have been reliable and answer messages.",
    ...(group ? [`They are comfortable with ${group}.`] : []),
    "They are free. This screen does not know anyone's personal plans.",
  ];
}

/**
 * When the event runs and when the person is tied up.
 * start / end: the event. from / to: the same plus arriving early, staying
 * after, and travel each way when it is off site. A group that joined a
 * regular class adds nothing around it: it is that person's normal class.
 * Null until there is a date, a time and a length.
 */
export function eventWindow(event) {
  const time = hhmm(event?.start_time);
  if (!isDate(event?.event_date) || !time || !num(event.duration_minutes)) return null;
  const start = minutesOf(time);
  const end = start + num(event.duration_minutes);
  const travel = event.place === OFF_SITE ? Math.max(0, num(event.travel_minutes)) : 0;
  const early = event.in_class ? 0 : Math.max(0, num(event.arrive_minutes));
  const stay = event.in_class ? 0 : Math.max(0, num(event.stay_minutes));
  return { start, end, from: start - early - travel, to: end + stay + travel, travel, early, stay };
}

/** "5:45 to 7:00 PM, counting 15 minutes before and 15 after" */
export function windowText(w) {
  if (!w) return "";
  const extra = [
    w.early || w.stay ? `${w.early} minutes before and ${w.stay} after` : "",
    w.travel ? `${w.travel} minutes of travel each way` : "",
  ].filter(Boolean);
  return `${timeRange(w.from, w.to)}${extra.length ? `, counting ${extra.join(" and ")}` : ""}`;
}

const overlaps = (a0, a1, b0, b1) => a0 < b1 && b0 < a1;

/* ------------------------------------------------------------------ *
 * Schedule plans
 * ------------------------------------------------------------------ */

/**
 * The plan that covers a date, or null. The newest plan has no end date and
 * the database carries it forward, so a later month is covered by it
 * (carried: true) and the screen has to say so.
 */
export function planForDate(plans, dateStr) {
  const plan = currentPlan(plans || [], dateStr);
  if (!plan || (plan.ends_on && dateStr > plan.ends_on)) return null;
  return { plan, carried: monthStart(plan.month) !== monthStart(dateStr), draft: plan.status === "draft" };
}

/** The days a window touches, with the plan for each: [{ offset, date, cover }]. */
export function daysNeeded(event, plans) {
  const w = eventWindow(event);
  if (!w) return [];
  const out = [];
  for (const offset of [-1, 0, 1]) {
    // The day itself is always read in full, to show classes before and after.
    if (offset === 0 || overlaps(w.from, w.to, offset * DAY, (offset + 1) * DAY)) {
      const date = addDays(event.event_date, offset);
      out.push({ offset, date, cover: planForDate(plans, date) });
    }
  }
  return out;
}

/** Classes that run on a date: [{ slot, start, end }], shifted by offset days. */
export function classesOn(slots, dateStr, offset = 0) {
  const dow = weekdayOf(dateStr);
  return (slots || [])
    .filter(
      (s) =>
        s &&
        s.active !== false &&
        Number(s.day_of_week) === dow &&
        (!s.effective_from || dateStr >= s.effective_from) &&
        (!s.effective_until || dateStr <= s.effective_until),
    )
    .map((slot) => {
      const start = minutesOf(slot.start_time) + offset * DAY;
      return { slot, start, end: start + (num(slot.duration_minutes) || 60) };
    })
    .sort((a, b) => a.start - b.start);
}

/* ------------------------------------------------------------------ *
 * The conflict check
 * ------------------------------------------------------------------ */

/**
 * @typedef {object} Busy one thing a person has on
 * @property {"class"|"cover"|"shift"|"event"} kind
 * @property {number|null} start minutes, null when no time is on record
 * @property {number|null} end
 * @property {string} text "Teaches Yoga Flow in Gage Park, 6:00 to 7:00 PM"
 * @property {string} short "Yoga Flow"
 * @property {string} doing "teaches Yoga Flow in Gage Park", for "Ana ..."
 * @property {number} [coreStart] an event's own start and end, when start and end
 * @property {number} [coreEnd]   also hold its travel and early arrival
 */

/**
 * Why something counts as a clash, in full sentences. It only says "at the
 * same time" when the times really cross; otherwise what does not fit is the
 * arrival, the time after, or the travel.
 */
export function clashWhy(b, w) {
  if (!w || b.start === null) return "There is no time on record, so check by hand.";
  const thing = b.kind === "shift" ? "Shift" : b.kind === "event" ? "That event" : "Class";
  const start = b.coreStart ?? b.start;
  const end = b.coreEnd ?? b.end;
  if (overlaps(w.start, w.end, start, end)) return "It is at the same time as this event.";
  if (b.kind === "event" && (b.start !== start || b.end !== end)) {
    return `The two events are too close. Counting travel and time around it, that one takes ${timeRange(b.start, b.end)}, and this one ${timeRange(w.from, w.to)}.`;
  }
  if (end <= w.start) {
    const early = w.early ? `${w.early} minutes early` : "on time";
    return `${thing} ends ${clock(end)}. They would need to ${w.travel ? `leave by ${clock(w.from)} to arrive ${early}` : `be here by ${clock(w.from)}${w.early ? `, ${early}` : ""}`}.`;
  }
  const after = [w.stay ? `staying ${w.stay} minutes after` : "", w.travel ? `${w.travel} minutes of travel` : ""].filter(Boolean).join(" and ");
  return `${thing} starts ${clock(start)}. They would only be free at ${clock(w.to)}${after ? `, counting ${after}` : ""}.`;
}

/** "6:00 to 7:00 PM: Ana Prueba teaches Yoga Flow in Gage Park" */
export function clashLine(b, name) {
  const time = b.start === null ? "No time on record" : timeRange(b.coreStart ?? b.start, b.coreEnd ?? b.end);
  return `${time}: ${name} ${b.doing}`;
}

/** What has to happen to a clash that is kept. */
export function clashNext(b) {
  if (b.kind === "event") return "One of the two needs someone else.";
  return `That ${b.kind === "shift" ? "shift" : "class"} needs ${/^is covering/.test(b.doing || "") ? "another" : "a"} sub.`;
}

function classText(slot) {
  return `${String(slot.class_type || "a class").trim()} in ${ROOM_SHORT[slot.room] || slot.room}`;
}

/**
 * Checks everyone against one date and time.
 * @param {object} args
 *   event         the draft or saved event (id is left out of the check)
 *   plans         schedule_plans rows, or null when they did not load
 *   slotsByPlan   Map plan id -> its slots. A plan missing from it was not loaded.
 *   subs          sub_requests_public rows near the date, or null when they did not load
 *   events        private events with .people
 *   bookings      space_bookings near the date, or null when they did not load
 *   roster        buildRoster()
 * @returns {{
 *   state: "incomplete"|"blocked"|"ran",
 *   reason: string,       why it could not run
 *   window: object|null,
 *   notes: string[],      what the reader has to know about this check
 *   plan: ""|"draft"|"carried",  how settled the plan it used is
 *   busyFor: (person: object) => { clashes: Busy[], day: Busy[], freed: string[] },
 *   room: { applies: boolean, clashes: string[], own: string, note: string },
 * }}
 */
export function checkEvent({ event, plans = [], slotsByPlan = new Map(), subs = [], events = [], bookings = [], roster = null }) {
  const window = eventWindow(event);
  const none = () => ({ clashes: [], day: [], freed: [] });
  const result = {
    state: "incomplete",
    reason: "Add the date, the start time and the length to run the class check.",
    window,
    notes: [],
    plan: "",
    busyFor: none,
    room: { applies: false, clashes: [], own: "", note: "" },
  };
  if (!window) return result;

  const days = daysNeeded(event, plans);
  const busy = new Map(); // person key -> Busy[]
  const freed = new Map(); // person key -> string[]
  const add = (map, key, value) => {
    if (!key) return;
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(value);
  };
  const unmatched = [];

  let reason = "";
  const allClasses = [];
  for (const day of days) {
    const plan = day.cover?.plan;
    if (!plans) {
      reason ||= "The schedule plans did not load, so the class check could not run.";
      continue;
    }
    if (!plan) {
      reason ||= `There is no schedule plan for ${monthLabel(day.date)}, so the class check could not run.`;
      continue;
    }
    const slots = slotsByPlan.get(plan.id);
    if (!slots) {
      reason ||= "The class schedule did not load, so the class check could not run.";
      continue;
    }
    if (!slots.some((s) => s.active !== false)) {
      reason ||= `The ${monthLabel(plan.month)} plan has no classes in it yet, so the class check could not run.`;
      continue;
    }
    if (day.offset === 0) {
      if (day.cover.carried) {
        result.plan = "carried";
        result.notes.push(
          `There is no plan for ${monthLabel(day.date)} yet. This uses the ${monthLabel(plan.month)} plan, so check again when the new plan is made.`,
        );
      } else if (day.cover.draft) {
        result.plan = "draft";
        result.notes.push(`The ${monthLabel(plan.month)} plan is still a draft, so classes may change.`);
      }
    }
    allClasses.push(...classesOn(slots, day.date, day.offset));
  }

  // The regular class this group is joining is not a conflict with it.
  const own = event.in_class ? classOfEvent(event, window, allClasses) : null;
  if (event.in_class && !reason && !own) {
    result.notes.push(`The plan has no class in the ${placeLabel(event.place)} at ${clock(window.start)} that day, so the class this group is joining was not found.`);
  }

  // Accepted sub requests on those days. A cover frees the person who asked
  // and ties up the person who said yes.
  const covered = new Set(); // class|person
  for (const sub of subs || []) {
    if (sub?.status !== "approved") continue;
    const day = days.find((d) => d.date === String(sub.date).slice(0, 10));
    if (!day) continue;
    const asker = nameKey(sub.requested_by_name);
    const helper = nameKey(sub.assigned_sub_name);
    const shift = sub.kind === "coordinator";
    let start = hhmm(sub.start_time) ? minutesOf(sub.start_time) + day.offset * DAY : null;
    let end = null;
    if (start !== null) {
      if (hhmm(sub.end_time)) end = minutesOf(sub.end_time) + day.offset * DAY;
      else end = start + (num(sub.duration_minutes) || 60);
    }
    let label = shift ? "a coordinator shift" : String(sub.class_name || "a class").trim();
    if (!shift) {
      const theirs = allClasses.filter(
        (c) =>
          Math.floor(c.start / DAY) === day.offset &&
          splitInstructors(c.slot.instructor).some((n) => nameKey(n) === asker),
      );
      const named = theirs.filter((c) => nameKey(c.slot.class_type) === nameKey(sub.class_name));
      // By time when there is one; else only when a single class fits.
      const match =
        start !== null ? theirs.find((c) => c.start === start) : named.length === 1 ? named[0] : theirs.length === 1 ? theirs[0] : null;
      if (match) {
        covered.add(`${match.slot.id ?? match.start}|${match.start}|${asker}`);
        if (!num(sub.duration_minutes) || start === null) [start, end] = [match.start, match.end];
        label = classText(match.slot);
        add(freed, asker, `${label} at ${clock(match.start)} is covered by ${String(sub.assigned_sub_name || "a sub").trim()}`);
      }
    }
    const isOwn = !!own && start === own.start && covered.has(`${own.slot.id ?? own.start}|${own.start}|${asker}`);
    const text =
      start === null
        ? `Covering ${label} that day, with no time on record`
        : `Covering ${label}, ${timeRange(start, end)}`;
    add(busy, helper, { doing: `is covering ${label}`, own: isOwn, kind: shift ? "shift" : "cover", start, end, text, short: shift ? "a coordinator shift" : label });
    if (helper && !roster?.instructorByName?.has(helper) && (start === null || overlaps(window.from, window.to, start, end))) {
      unmatched.push(`${String(sub.assigned_sub_name).trim()} is covering ${label} then`);
    }
  }

  for (const c of allClasses) {
    for (const name of splitInstructors(c.slot.instructor)) {
      const key = nameKey(name);
      if (covered.has(`${c.slot.id ?? c.start}|${c.start}|${key}`)) continue;
      add(busy, key, {
        own: c === own,
        room: c.slot.room,
        kind: "class",
        start: c.start,
        end: c.end,
        doing: `teaches ${classText(c.slot)}`,
        text: `Teaches ${classText(c.slot)}, ${timeRange(c.start, c.end)}`,
        short: String(c.slot.class_type || "a class").trim(),
      });
      if (roster && !roster.instructorByName?.has(key) && overlaps(window.from, window.to, c.start, c.end)) {
        unmatched.push(`${name} teaches ${classText(c.slot)} then`);
      }
    }
  }

  // Other private events still on. Cancelled and done ones do not tie anyone up.
  const roomEvents = [];
  const byId = new Map(); // roster id -> Busy[]
  for (const other of events || []) {
    if (!["planning", "confirmed"].includes(other?.status) || (event.id && other.id === event.id)) continue;
    const w = eventWindow(other);
    const offset = w ? daysBetween(event.event_date, other.event_date) : 9;
    if (Math.abs(offset) > 1) continue;
    const from = w.from + offset * DAY;
    const to = w.to + offset * DAY;
    const item = {
      inClass: other.in_class ? other.place : "",
      kind: "event",
      start: from,
      end: to,
      coreStart: w.start + offset * DAY,
      coreEnd: w.end + offset * DAY,
      doing: `has the private event ${other.event_name}`,
      text: `Private event: ${other.event_name}, ${timeRange(w.start + offset * DAY, w.end + offset * DAY)}. Busy with it ${timeRange(from, to)}`,
      short: other.event_name,
    };
    for (const p of other.people || []) {
      if (p.reply === "declined") continue;
      if (p.instructor_id) add(byId, p.instructor_id, item);
      else add(busy, nameKey(p.name), item);
    }
    if (other.place === event.place && other.place !== OFF_SITE && !other.in_class) {
      const start = w.start + offset * DAY;
      const end = w.end + offset * DAY;
      if (overlaps(window.start, window.end, start, end)) roomEvents.push(`Private event ${other.event_name}, ${timeRange(start, end)}`);
    }
  }

  result.busyFor = (person) => {
    const found = [...(busy.get(nameKey(person?.name)) || []), ...(byId.get(person?.id) || [])];
    // A group that joined a regular class is that class, not a second thing.
    const joined = found.filter((b) => b.inClass);
    const all = found
      .filter((b) => !b.own && !(b.kind === "class" && joined.some((j) => j.inClass === b.room && overlaps(j.start, j.end, b.start, b.end))))
      .sort((a, b) => (a.start ?? -1) - (b.start ?? -1));
    return {
      // No time on record counts as a clash: better to ask than to miss it.
      clashes: all.filter((b) => b.start === null || overlaps(window.from, window.to, b.start, b.end)),
      day: all.filter((b) => b.start !== null && b.start >= 0 && b.start < DAY),
      freed: freed.get(nameKey(person?.name)) || [],
    };
  };

  /* The room */
  if (CLASS_ROOMS.includes(event.place)) {
    const clashes = allClasses
      .filter((c) => c !== own && c.slot.room === event.place && overlaps(window.start, window.end, c.start, c.end))
      .map((c) => `${String(c.slot.class_type || "A class").trim()}${c.slot.instructor ? ` with ${c.slot.instructor}` : ""}, ${timeRange(c.start, c.end)}`);
    let booked = "";
    const mine = nameKey(event.event_name);
    for (const b of bookings || []) {
      if (b?.space !== event.place) continue;
      const s = chicagoParts(b.starts_at);
      const e = chicagoParts(b.ends_at);
      if (!s || !e) continue;
      const start = daysBetween(event.event_date, s.date) * DAY + s.minutes;
      const end = daysBetween(event.event_date, e.date) * DAY + e.minutes;
      if (!overlaps(window.start, window.end, start, end)) continue;
      const title = String(b.title || "a booking").trim();
      // This event's own booking, made in Space Calendar under the same name.
      if (mine && nameKey(title) === mine) booked = `The room is booked for ${title}, ${timeRange(start, end)}.`;
      else clashes.push(`Booking: ${title}, ${timeRange(start, end)}`);
    }
    clashes.push(...roomEvents);
    result.room = {
      applies: true,
      clashes,
      own: booked,
      note: reason ? "Classes in this room were not checked." : bookings === null ? "Room bookings did not load, so they were not checked." : "",
    };
  } else if (event.place === EVENT_SPACE) {
    result.room = {
      applies: true,
      clashes: roomEvents,
      own: "",
      note: "The event space is not in the room calendar, so nothing here checks that it is free. Only private events saved on this screen are compared.",
    };
  }

  if (subs === null) result.notes.push("Accepted sub requests did not load. Someone covering a class then may not show a conflict.");
  if (unmatched.length) {
    const list = [...new Set(unmatched)];
    result.notes.push(`${list.join(". ")}. ${list.length === 1 ? "That name is" : "Those names are"} not on the instructor list, so check by hand if it is someone below.`);
  }
  result.state = reason ? "blocked" : "ran";
  result.reason = reason;
  return result;
}

/**
 * Checks everyone already on an upcoming event again, because plans, subs and
 * other events change after someone is picked. Same data as checkEvent.
 * @returns {Map<string, { state: "clash"|"unchecked"|"plan"|"clear", line: string, clashes: string[], notes: string[] }>}
 *   event id -> what to say on its row. Events with nobody on them are left out.
 */
export function recheckAssigned({ events, today, ...data }) {
  const out = new Map();
  for (const e of assignedAhead(events, today)) {
    const c = checkEvent({ event: e, events, ...data });
    const people = (e.people || []).filter((p) => p.reply !== "declined");
    const theirs = people.flatMap((p) => {
      const person = (p.instructor_id && data.roster?.instructorById?.get(p.instructor_id)) || { id: p.instructor_id, name: p.name };
      return c.busyFor(person).clashes.map((b) => ({ line: `${clashLine(b, person.name)}. ${clashNext(b)}`, full: `${clashLine(b, person.name)}. ${clashWhy(b, c.window)} ${clashNext(b)}` }));
    });
    const room = c.room.clashes.map((x) => ({ line: `The room is taken: ${x}.`, full: `The room is taken: ${x}. Move the event or what is in the room.` }));
    const clashes = [...theirs, ...room];
    const missing = [c.state === "ran" ? "" : c.reason, data.subs === null ? "Accepted sub requests did not load." : "", data.bookings === null && CLASS_ROOMS.includes(e.place) ? "Room bookings did not load." : ""].filter(Boolean);
    const more = clashes.length > 1 ? ` And ${clashes.length - 1} more.` : "";
    let state = "clear";
    let line = "";
    if (clashes.length) {
      state = "clash";
      line = `${clashes[0].line}${more}`;
    } else if (missing.length) {
      state = "unchecked";
      line = `Not checked for conflicts. ${missing[0]}`;
    } else if (c.plan) {
      state = "plan";
      line = c.plan === "draft" ? "No class conflict, but only checked against a draft plan." : `No class conflict, but ${monthLabel(e.event_date)} has no plan of its own yet.`;
    }
    out.set(e.id, { state, line, clashes: clashes.map((x) => x.full), notes: [...new Set([...missing, ...c.notes])] });
  }
  return out;
}

/** Only the space, no instructor. */
export const spaceOnly = (event) => Number(event?.instructors_needed ?? 1) === 0;

/** Rooms that are in Space Calendar. The Mural Park event space is not. */
export const inCalendar = (place) => CLASS_ROOMS.includes(place);

/** True when Space Calendar has a booking under this event's name, in its room, on its day. */
export function isBooked(event, bookings) {
  const name = nameKey(event.event_name);
  return (bookings || []).some((b) => b?.space === event.place && nameKey(b.title) === name && chicagoParts(b.starts_at)?.date === event.event_date);
}

/** Upcoming events with someone on them: the ones worth checking again. */
export function assignedAhead(events, today) {
  return (events || []).filter(
    (e) => ["planning", "confirmed"].includes(e.status) && isDate(e.event_date) && e.event_date >= today && (e.people || []).some((p) => p.reply !== "declined"),
  );
}

// The class a group joined: same room, same start; else the one class in that
// room at that time.
function classOfEvent(event, window, classes) {
  const inRoom = classes.filter((c) => c.slot.room === event.place && overlaps(window.start, window.end, c.start, c.end));
  return inRoom.find((c) => c.start === window.start) || (inRoom.length === 1 ? inRoom[0] : null);
}

/**
 * What the person has on that day around the event, in words with the gap:
 * [{ text, gap, before }]. The gap runs from the end of a class to when they
 * have to set off (or arrive), and from when they are free again to the next
 * class. Clashes are left out; they are shown on their own.
 */
export function aroundEvent(busy, window) {
  if (!window) return [];
  return busy.day
    .filter((b) => !busy.clashes.includes(b))
    .map((b) => {
      const before = b.end <= window.from;
      const gap = before ? window.from - b.end : b.start - window.to;
      const mark = before ? (window.travel ? "before they have to leave" : "before they have to arrive") : window.travel ? "after they are back" : "after they finish";
      return { text: `${b.text}. ${gapText(gap)} ${mark}.`, gap, before };
    });
}

/** "45 minutes", "1 hour", "2 hours 15 minutes", "No time" */
export function gapText(minutes) {
  const m = Math.max(0, Math.round(minutes));
  if (!m) return "No time";
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return [h ? count(h, "hour") : "", rest ? count(rest, "minute") : ""].filter(Boolean).join(" ");
}

/* ------------------------------------------------------------------ *
 * Experience
 * ------------------------------------------------------------------ */

/** Same person: roster id when the row has one, else the exact name. */
export function isPerson(row, person) {
  if (row?.instructor_id) return row.instructor_id === person?.id;
  return !!nameKey(row?.name) && nameKey(row.name) === nameKey(person?.name);
}

/**
 * One person's private events. Only a done event they are recorded as having
 * taught is experience. Being picked for one is not: those are in `unsure`
 * when nobody said who taught. A group that joined their regular class is in
 * `joined`: that hour is already in the class history.
 * exceptId: the event being planned.
 */
export function eventsFor(person, events, { formatName = "", audience = [], exceptId = null } = {}) {
  const taught = [];
  const joined = [];
  const unsure = [];
  const coming = [];
  for (const e of events || []) {
    if (e.id === exceptId) continue;
    const row = (e.people || []).find((p) => isPerson(p, person));
    if (!row) continue;
    if (e.status === "done") {
      if (row.taught === true) (e.in_class ? joined : taught).push(e);
      else if (row.taught !== false && row.reply !== "declined") unsure.push(e);
    } else if ((e.status === "planning" || e.status === "confirmed") && row.reply !== "declined") coming.push(e);
  }
  const newest = (a, b) => String(b.event_date).localeCompare(String(a.event_date));
  taught.sort(newest);
  joined.sort(newest);
  unsure.sort(newest);
  coming.sort((a, b) => -newest(a, b));
  const key = nameKey(formatName);
  return {
    taught,
    joined,
    unsure,
    coming,
    sameFormat: key ? taught.filter((e) => nameKey(e.format_name) === key).length : 0,
    // Any past event for a group like this one counts, in a class or not.
    sameGroup: audience?.length ? [...taught, ...joined].filter((e) => (e.audience || []).some((a) => audience.includes(a))).length : 0,
    lastDate: taught[0]?.event_date || null,
    // The latest thing they did or have lined up, for sharing the work.
    latest: [...taught, ...coming].map((e) => e.event_date).sort().pop() || null,
  };
}

/** instructor|format -> { sessions, avg } from rows of { instructor, class_type, sessions, avg_checked_in }. */
export function statsIndex(rows) {
  const map = new Map();
  for (const r of rows || []) {
    // A row can still hold two names. Each of them taught it.
    for (const name of splitInstructors(r.instructor)) {
      const key = `${nameKey(name)}|${nameKey(r.class_type)}`;
      const sessions = num(r.sessions);
      const prev = map.get(key) || { sessions: 0, total: 0 };
      map.set(key, { sessions: prev.sessions + sessions, total: prev.total + sessions * num(r.avg_checked_in) });
    }
  }
  for (const v of map.values()) v.avg = v.sessions ? v.total / v.sessions : 0;
  return map;
}

/**
 * The answer of get_private_event_class_counts as lookups: { all, recent,
 * types, weeks, since, through }. types: class type names by nameKey().
 */
export function readHistory(data) {
  const rows = data?.rows || [];
  return {
    all: statsIndex(rows),
    recent: statsIndex(rows.map((r) => ({ ...r, sessions: r.recent }))),
    types: new Map(rows.map((r) => [nameKey(r.class_type), String(r.class_type).trim()])),
    weeks: num(data?.weeks),
    since: data?.since || "",
    through: data?.through || "",
  };
}

/** "Class history stops Dec 1. ..." when its newest class is too long ago, or "". */
export function staleHistory(history, today) {
  if (!history?.through || daysBetween(history.through, today) <= STALE_DAYS) return "";
  return `Class history stops ${dayText(history.through, today)}. Import the latest MarianaTek report for current numbers.`;
}

/**
 * What is left of a format's name without the words that only make it a
 * variant: "Gentle Yoga Flow", "Yoga Flow en español" and "60 Minute Yoga
 * Flow" are all "flow". Chair and restorative stay in, so "Chair Yoga Flow" is
 * never one of them. "" when nothing is left ("Gentle Yoga").
 */
export function formatFamily(name) {
  return nameKey(name)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\b\d+\s*-?\s*min(ute)?s?\b/g, " ")
    .replace(/\b(en espanol|in spanish|yoga|power|gentle)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * People whose class history may be mixed up with someone else's: another
 * person on the roster has the same last name and a first name that starts the
 * same way ("Dani Ruiz" and "Daniela Ruiz"). The upload has been seen to file
 * both under one name. They are never treated as one person: both are flagged,
 * and the count is shown as shared.
 * @returns {Map<string, object[]>} person id -> the other people
 */
export function mixedHistory(instructors) {
  const parts = (instructors || []).map((p) => {
    const words = nameKey(p.name).split(/\s+/);
    return { p, first: words[0] || "", last: words.slice(1).join(" ") };
  });
  const out = new Map();
  for (const a of parts) {
    const others = parts.filter(
      (b) => b.p !== a.p && a.last && a.last === b.last && Math.min(a.first.length, b.first.length) >= 2 && (a.first.startsWith(b.first) || b.first.startsWith(a.first)),
    );
    if (others.length) out.set(a.p.id, others.map((o) => o.p));
  }
  return out;
}

/** Points per part and the total (0 to 100). See WEIGHTS. */
export function scorePerson({ recent = 0, allTime = 0, fits = false, experienced = false }) {
  const part = (key, value) => WEIGHTS[key] * Math.min(1, Math.max(0, value) / CAPS[key]);
  const points = {
    formatRecent: part("formatRecent", recent),
    formatAllTime: part("formatAllTime", allTime),
    groupFit: fits ? WEIGHTS.groupFit : 0,
    experience: experienced ? WEIGHTS.experience : 0,
  };
  return { points, score: Object.values(points).reduce((a, b) => a + b, 0) };
}

/* ------------------------------------------------------------------ *
 * Recommendations
 * ------------------------------------------------------------------ */

/**
 * @typedef {object} Pick
 * @property {object} person      roster row
 * @property {boolean} eligible   checked off for the format
 * @property {boolean} regular    clearly teaches the format (REGULAR), or may, when
 *                                the history is combined
 * @property {boolean} declined   already said no to this event at this time
 * @property {string} saidNoBefore  "Jan 16 at 6:00 PM": a no from before it moved
 * @property {number} score       never shown on its own
 * @property {object} points
 * @property {number|null} allTime  classes of the format (null: history did not load)
 * @property {number|null} recent   of those, in the last ACTIVE_WEEKS weeks with classes
 * @property {Array<{ name: string, sessions: number }>} variants  other class types of
 *                                  the same family. Never counted.
 * @property {object[]} mixedWith   people their history may be combined with; then
 *                                  allTime and recent are the total for all of them
 * @property {boolean} brokeTie   turnout alone put them above the next person. The
 *                                  number is never shown.
 * @property {ReturnType<typeof eventsFor>} events
 * @property {object} busy        { clashes, day, freed }
 * @property {object[]} around    aroundEvent()
 * @property {boolean} hasEmail
 * @property {string[]} reasons   plain sentences
 */

/**
 * Everyone active, in four groups:
 *   recommended  checked off, no clash found, best first
 *   busy         checked off, with a clash
 *   unchecked    not checked off for the format, by name
 *   saidNo       declined this event
 * With no format picked nobody can be recommended: everyone is in `unchecked`.
 * Paused and former people are in none of them.
 *
 * history: readHistory(), or null when it did not load.
 * small is true when so few people teach the format often that the wider rule
 * for regulars was used.
 */
export function recommendForEvent({ event, roster, check, events = [], history = null, today }) {
  const out = { recommended: [], busy: [], unchecked: [], saidNo: [], small: false };
  if (!roster) return out;
  const formatName = String(event?.format_name || "").trim();
  const formatKey = nameKey(formatName);
  const format = roster.formatByName?.get(formatKey) || null;
  const audience = event?.audience || [];
  const saidNo = (event?.people || []).filter((p) => p.reply === "declined");
  const nowNo = saidNo.filter((p) => !noWasForAnotherTime(p, event));
  const mixed = mixedHistory(roster.instructors);
  const known = !!history && !!formatKey;
  const family = known ? formatFamily(formatName) : "";
  const variantKeys = family ? [...(history.types || [])].filter(([key]) => key !== formatKey && formatFamily(key) === family) : [];
  const recs = [];

  for (const person of roster.instructors || []) {
    if (person.status !== "active") continue;
    const eligible = !!(format && person.formatIds?.has(format.id));
    const mixedWith = mixed.get(person.id) || [];
    // Two people with the very same name are one key: count it once.
    const names = [...new Set([person, ...mixedWith].map((p) => nameKey(p.name)))];
    const total = (map, key = formatKey) => names.reduce((n, name) => n + (map.get(`${name}|${key}`)?.sessions || 0), 0);
    const allTime = known ? total(history.all) : null;
    const recent = known ? total(history.recent) : null;
    const average = known && allTime >= MIN_CLASSES_FOR_AVERAGE && !mixedWith.length ? history.all.get(`${names[0]}|${formatKey}`)?.avg || 0 : 0;
    const mine = eventsFor(person, events, { formatName, audience, exceptId: event?.id || null });
    const busy = check.busyFor(person);
    const variants = variantKeys
      .map(([key, name]) => ({ name, sessions: total(history.all, key) }))
      .filter((v) => v.sessions)
      .sort((a, b) => b.sessions - a.sessions || a.name.localeCompare(b.name));
    // Nobody can say whose classes a combined count is, so it earns nothing.
    const { points, score } = scorePerson({
      recent: mixedWith.length ? 0 : recent || 0,
      allTime: mixedWith.length ? 0 : allTime || 0,
      fits: mine.sameGroup > 0,
      experienced: mine.taught.length > 0,
    });
    const oldNo = saidNo.find((p) => isPerson(p, person) && !nowNo.includes(p));
    const rec = {
      person,
      eligible,
      regular: false,
      declined: nowNo.some((p) => isPerson(p, person)),
      saidNoBefore: oldNo ? `${dayText(oldNo.no_date, today)} at ${formatTime12(oldNo.no_start)}` : "",
      score,
      points,
      allTime,
      recent,
      variants,
      average,
      mixedWith,
      brokeTie: false,
      events: mine,
      busy,
      around: aroundEvent(busy, check.window),
      hasEmail: !!String(person.email || "").trim(),
      reasons: [],
    };
    recs.push(rec);
  }

  // Counted before anyone is set aside for a clash or a no, so the rule does
  // not change with the date.
  const often = (rec) => (rec.recent || 0) >= REGULAR.recent;
  out.small = known && recs.filter((rec) => rec.eligible && !rec.mixedWith.length && often(rec)).length < REGULAR.enough;
  for (const rec of recs) {
    rec.regular = often(rec) || (out.small && (rec.recent > 0 || rec.allTime >= REGULAR.allTime));
    rec.reasons = reasonsFor(rec, { formatName, audience, history, today });
    if (rec.declined) out.saidNo.push(rec);
    else if (!rec.eligible) out.unchecked.push(rec);
    else if (rec.busy.clashes.length) out.busy.push(rec);
    else out.recommended.push(rec);
  }

  const byName = (a, b) => String(a.person.name).localeCompare(String(b.person.name));
  out.recommended.sort(compareRecs);
  out.recommended.forEach((rec, i) => {
    const next = out.recommended[i + 1];
    if (!next || rec.average <= next.average || compareRecs(rec, { ...next, average: rec.average, person: rec.person }) !== 0) return;
    rec.brokeTie = true;
    rec.reasons.push("Even with someone else on everything above. Class turnout decided the order.");
  });
  out.busy.sort(compareRecs);
  out.unchecked.sort(byName);
  out.saidNo.sort(byName);
  return out;
}

/**
 * A no counts for the date and time it was given for. False when that is not
 * on record, so nobody is asked twice by mistake.
 */
export function noWasForAnotherTime(person, event) {
  if (person?.reply !== "declined" || !person.no_date || !hhmm(person.no_start)) return false;
  return person.no_date !== event?.event_date || hhmm(person.no_start) !== hhmm(event?.start_time);
}

/** The order explained at the top: regulars, then score bands; the longest wait first in each. */
export function compareRecs(a, b) {
  const group = a.regular && b.regular
    ? Number(a.mixedWith.length > 0) - Number(b.mixedWith.length > 0) || Number(b.points.groupFit > 0) - Number(a.points.groupFit > 0)
    : Number(b.regular) - Number(a.regular) || Math.floor(b.score / TIE_BAND) - Math.floor(a.score / TIE_BAND);
  return (
    group ||
    String(a.events.latest || "").localeCompare(String(b.events.latest || "")) ||
    b.score - a.score ||
    b.average - a.average ||
    String(a.person.name).localeCompare(String(b.person.name))
  );
}

/** The order in words, above the list. */
export function orderLine({ formatName, audience = [], small = false, weeks = ACTIVE_WEEKS }) {
  const who = small
    ? `Few people teach ${formatName} often, so anyone who taught it in the last ${weeks} weeks that had classes, or ${REGULAR.allTime} times or more ever, comes first.`
    : `People who taught ${formatName} ${REGULAR.recent} times or more in the last ${weeks} weeks that had classes come first.`;
  return `${who} Among them, ${audience.length ? "anyone who has taught a group like this, then " : ""}whoever has gone longest without a private event.`;
}

function reasonsFor(rec, { formatName, audience, history, today }) {
  const through = history?.through || "";
  const weeks = `in the last ${history?.weeks || ACTIVE_WEEKS} weeks of classes`;
  const out = [];
  if (rec.saidNoBefore) out.push(`Said no to ${rec.saidNoBefore}. The event has moved since, so you can ask again.`);
  if (formatName) out.push(rec.eligible ? `Checked off for ${formatName}.` : `Not checked off for ${formatName}.`);
  const upTo = through ? ` through ${dayText(through, today)}` : "";
  if (rec.allTime === null) {
    if (formatName) out.push("Class history did not load, so classes taught are not counted.");
  } else {
    const classes = count(rec.allTime, `${formatName} class`, `${formatName} classes`);
    if (rec.mixedWith.length) {
      out.push(
        `History may be combined with ${joinWords(rec.mixedWith.map((p) => p.name))}: ${classes} between them${upTo}, ${rec.recent || "none"} of them ${weeks}. ${rec.regular ? "Together that counts as teaching it often, so they come last among the people who do." : "These classes do not count in the order."} Check MarianaTek for who taught which.`,
      );
    } else if (!rec.allTime) {
      out.push(`No ${formatName} classes under this name in the history${upTo}. MarianaTek may use another form of the name.`);
    } else {
      out.push(`Taught ${classes}${upTo}, ${rec.recent || "none"} of them ${weeks}.`);
    }
    if (rec.variants.length) {
      const list = joinWords(rec.variants.slice(0, 3).map((v) => count(v.sessions, `${v.name} class`, `${v.name} classes`)));
      out.push(`Also taught ${list}${rec.mixedWith.length ? " between them" : ""}. That does not count in the order.`);
    }
  }
  const { taught, joined, unsure, sameFormat, sameGroup, lastDate, coming } = rec.events;
  if (!taught.length) {
    out.push(coming.length ? "No private event taught yet." : "No private event yet, so this would share the work.");
  } else {
    const same = formatName && sameFormat ? `, ${sameFormat === taught.length ? (taught.length === 1 ? "in this format" : "all in this format") : `${sameFormat} in this format`}` : "";
    out.push(`Taught ${count(taught.length, "private event")}${same}. The last was ${dayText(lastDate, today)}.`);
  }
  if (audience.length && sameGroup) out.push(`Has taught an event for ${audienceText(audience.filter((a) => [...taught, ...joined].some((e) => (e.audience || []).includes(a))))}.`);
  if (joined.length) out.push(`Also taught ${count(joined.length, "private group")} inside a regular class, which is counted as a class.`);
  if (unsure.length) out.push(`Was planned for ${joinWords(unsure.map((e) => `${e.event_name}, ${dayText(e.event_date, today)}`))}, but nobody recorded who taught.`);
  if (coming.length) {
    out.push(`Has ${coming.length === 1 ? "another private event" : `${coming.length} other private events`} coming up: ${coming.map((e) => `${e.event_name}, ${dayText(e.event_date, today)}`).join("; ")}.`);
  }
  return out;
}

/** "No private event yet" filter: nothing taught and nothing coming up. */
export function noEventYet(rec) {
  return !rec.events.taught.length && !rec.events.coming.length;
}

/** What to know before assigning someone who is not checked off, or "". */
export function uncheckedNote(name, formatName) {
  return `${name} is not checked off for ${formatName}. Confirm they are trained for it first.`;
}

/** The short text for a row's "Private events" column. */
export function eventsShort(rec, today) {
  const { taught, coming, lastDate } = rec.events;
  if (taught.length) return `${taught.length}, last ${dayText(lastDate, today)}`;
  return coming.length ? `Planned ${dayText(coming[0].event_date, today)}` : "None yet";
}

/** For two instructors: a word when nobody picked has taught a private event. */
export function pairingNote(picks, needed) {
  if (needed < 2 || !picks.length || picks.some((r) => r.events.taught.length)) return "";
  return picks.length < needed
    ? `${picks[0].person.name} has not taught a private event yet. Pair them with someone who has.`
    : "Nobody picked has taught a private event yet. Consider pairing one of them with someone who has.";
}
