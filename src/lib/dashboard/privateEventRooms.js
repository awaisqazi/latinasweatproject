// Private events: which space to use, what is open and what is taken (Studio
// Spaces > Private Events). Pure functions only.
//   Tests: test/privateEventRooms.test.mjs
//
// What it knows: classes in the schedule plan, Space Calendar bookings and
// private events saved here. The Mural Park event space has no calendar, so
// for it only the private events count, and the screen says so. It is never
// called "free".

import { CLASS_ROOMS, ROOM_META } from "./spacesAdmin.js";
import { chicagoParts, hhmm, minutesOf, monthLabel, nameKey } from "./scheduleBuilder.js";
import { DAY, DEFAULT_LENGTH, EVENT_SPACE, classesOn, clock, daysBetween, daysNeeded, isDate, joinWords, placeLabel, spaceOnly, timeRange } from "./privateEvents.js";

/** Less room than this between two things in one space is pointed out. */
export const TIGHT = 15;
// Open times are only offered inside these hours.
const FIRST = 6 * 60;
const LAST = 23 * 60;

const overlaps = (a0, a1, b0, b1) => a0 < b1 && b0 < a1;
const text = (v) => String(v ?? "").trim();

/**
 * "until" as a clock time, for an event stored as a start and a length.
 * At or before the start means the next day ("7 PM to 12 AM").
 */
export function untilOf(draft) {
  const start = hhmm(draft?.start_time);
  const length = Number(draft?.duration_minutes);
  if (!start || !length) return "";
  const m = (minutesOf(start) + length) % DAY;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}
export function lengthTo(start, until) {
  if (!hhmm(start) || !hhmm(until)) return "";
  const m = minutesOf(until) - minutesOf(start);
  return m > 0 ? m : m + DAY;
}

/**
 * How long the space is needed, from the form's time answer, which asks for
 * setup and cleanup too: "7pm to 12am" -> 19:00 to 00:00, "Set up 4p. Start
 * time 6p. Ending/clean up 11p." -> 16:00 to 23:00. Null unless every time
 * says am or pm and they run in order.
 */
export function readSpaceTimes(value) {
  const s = text(value).toLowerCase();
  const found = [];
  const rest = s.replace(/\b(\d{1,2})(?::(\d{2}))?\s*(?:([ap])\.?\s?m\b\.?|([ap])(?![a-z]))/g, (_, h, m, a, b) => {
    const min = Number(m || 0);
    if (Number(h) < 1 || Number(h) > 12 || min > 59) return "9";
    found.push((Number(h) % 12) * 60 + min + ((a || b) === "p" ? 720 : 0));
    return " ";
  });
  // A number left over is a time or a choice we did not read.
  if (found.length < 2 || /\d|\bor\b|noon|midnight/.test(rest)) return null;
  const last = found.length - 1;
  for (let i = 1; i <= last; i += 1) {
    if (found[i] > found[i - 1]) continue;
    // Only the end may be past midnight.
    if (i !== last || found[i] > 4 * 60) return null;
    found[i] += DAY;
  }
  const length = found[last] - found[0];
  if (length < 10 || length > 720) return null;
  const at = (m) => `${String(Math.floor((m % DAY) / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  return { start: at(found[0]), length };
}

/**
 * @typedef {object} RoomOption
 * @property {string} place
 * @property {string} label
 * @property {"open"|"taken"|"day"|"unknown"} state  day: no time yet, so only that day's use
 * @property {string} status  "Open", "Taken", "Nothing saved then", ...
 * @property {string[]} lines what is in it, or what to know
 * @property {string} openAt  when it is open that day, or ""
 * @property {boolean} small  more guests than it has class spots
 */

/**
 * The three spaces at Mural Park for one event.
 * @param {object} args
 *   event, plans, slotsByPlan, events, bookings: as in checkEvent()
 *   roster  for the room a format is taught in
 * @returns {{ state: "incomplete"|"ran", timed: boolean, assumed: boolean, options: RoomOption[],
 *   pick: string, why: string, notes: string[] }}
 *   pick: the place to use, or "" when there is none
 */
export function roomOptions({ event, plans = [], slotsByPlan = new Map(), events = [], bookings = [], roster = null }) {
  const out = { state: "incomplete", timed: false, assumed: false, options: [], pick: "", why: "", notes: [] };
  if (!isDate(event?.event_date)) return out;
  out.state = "ran";
  const space = spaceOnly(event);
  const at = hhmm(event.start_time);
  // An event with a teacher starts at the usual length; a rental is never guessed.
  const length = Number(event.duration_minutes) || (space ? 0 : DEFAULT_LENGTH);
  out.timed = !!at && !!length;
  out.assumed = out.timed && !Number(event.duration_minutes);
  const start = out.timed ? minutesOf(at) : null;
  const end = out.timed ? start + length : null;
  const guests = Number(event.headcount) || 0;

  /* What is in each space that day: { start, end, text }. start null: no time saved. */
  const used = new Map([EVENT_SPACE, ...CLASS_ROOMS].map((p) => [p, []]));
  const missing = new Map(CLASS_ROOMS.map((p) => [p, []]));
  const allRooms = (why) => CLASS_ROOMS.forEach((p) => missing.get(p).push(why));

  // The days the check needs: the day itself, and the next when it runs past midnight.
  const span = { ...event, place: "", in_class: true, start_time: at || "12:00", duration_minutes: length || 60 };
  const days = daysNeeded(span, plans || []);
  for (const day of days) {
    const plan = day.cover?.plan;
    const slots = plan && slotsByPlan.get(plan.id);
    if (!plans || !plan) {
      allRooms(plans ? `There is no schedule plan for ${monthLabel(day.date)}, so classes were not checked.` : "The class schedule did not load, so classes were not checked.");
      continue;
    }
    if (!slots) {
      allRooms("The class schedule did not load, so classes were not checked.");
      continue;
    }
    if (!slots.some((s) => s.active !== false)) {
      allRooms(`The ${monthLabel(plan.month)} plan has no classes in it yet, so classes were not checked.`);
      continue;
    }
    if (day.offset === 0 && day.cover.carried) out.notes.push(`There is no plan for ${monthLabel(day.date)} yet, so class times come from the ${monthLabel(plan.month)} plan. Check again when the new plan is made.`);
    else if (day.offset === 0 && day.cover.draft) out.notes.push(`The ${monthLabel(plan.month)} plan is still a draft, so classes may change.`);
    for (const c of classesOn(slots, day.date, day.offset)) {
      used.get(c.slot.room)?.push({ start: c.start, end: c.end, text: `${text(c.slot.class_type) || "A class"}, ${timeRange(c.start, c.end)}`, kind: "class" });
    }
  }

  if (bookings === null) allRooms("Room bookings did not load, so they were not checked.");
  const mine = nameKey(event.event_name);
  for (const b of bookings || []) {
    const s = chicagoParts(b?.starts_at);
    const e = chicagoParts(b?.ends_at);
    if (!s || !e || !used.has(b.space)) continue;
    const title = text(b.title) || "A booking";
    if (mine && nameKey(title) === mine) continue; // this event's own booking
    const from = daysBetween(event.event_date, s.date) * DAY + s.minutes;
    const to = daysBetween(event.event_date, e.date) * DAY + e.minutes;
    used.get(b.space).push({ start: from, end: to, text: `Booked for ${title}, ${timeRange(from, to)}`, kind: "booking" });
  }

  for (const other of events || []) {
    // A group inside a regular class is that class.
    if (!["planning", "confirmed"].includes(other?.status) || other.in_class || !used.has(other.place) || (event.id && other.id === event.id) || !isDate(other.event_date)) continue;
    const offset = daysBetween(event.event_date, other.event_date);
    if (Math.abs(offset) > 1) continue;
    const t = hhmm(other.start_time);
    if (!t || !Number(other.duration_minutes)) {
      if (offset === 0) used.get(other.place).push({ start: null, end: null, text: `${other.event_name} is there that day, with no ${t ? "end" : "start"} time saved`, kind: "event" });
      continue;
    }
    const from = minutesOf(t) + offset * DAY;
    const to = from + Number(other.duration_minutes);
    used.get(other.place).push({ start: from, end: to, text: `${other.event_name}, ${timeRange(from, to)}`, kind: "event" });
  }

  for (const [place, all] of used) {
    const items = all.filter((x) => x.start === null || overlaps(0, DAY, x.start, x.end) || (out.timed && overlaps(start, end, x.start, x.end))).sort((a, b) => (a.start ?? -1) - (b.start ?? -1));
    const vague = items.filter((x) => x.start === null);
    const hits = out.timed ? items.filter((x) => x.start !== null && overlaps(start, end, x.start, x.end)) : [];
    const gone = missing.get(place) || [];
    const option = { place, label: placeLabel(place), state: "open", status: "Open", lines: [], openAt: "", small: !!ROOM_META[place] && guests > ROOM_META[place].capacity };
    if (hits.length) {
      option.state = "taken";
      option.status = "Taken";
      option.lines = [hits.slice(0, 3).map((x) => x.text).join(". ") + (hits.length > 3 ? `. And ${hits.length - 3} more` : "")];
      if (!gone.length) option.openAt = openTimes(items, length);
    } else if (gone.length || vague.length) {
      option.state = "unknown";
      option.status = "Not sure";
      option.lines = [...new Set(gone), ...vague.map((x) => `${x.text}.`)];
    } else if (!out.timed) {
      option.state = "day";
      option.status = items.length ? "Part of the day" : place === EVENT_SPACE ? "Nothing saved that day" : "Open all day";
      if (items.length) option.openAt = openTimes(items, length || 60);
    } else {
      if (place === EVENT_SPACE) option.status = "Nothing saved then";
      const before = items.filter((x) => x.end <= start && start - x.end < TIGHT).pop();
      const after = items.find((x) => x.start >= end && x.start - end < TIGHT);
      const near = [before && (before.end === start ? `right after ${before.text}` : `${start - before.end} minutes after ${before.text}`), after && (after.start === end ? `right before ${after.text}` : `${after.start - end} minutes before ${after.text}`)].filter(Boolean);
      if (near.length) option.lines.push(`Tight: ${joinWords(near)}.`);
    }
    out.options.push(option);
  }

  suggest(out, { event, space, guests, roster });
  if (!out.pick && out.timed) {
    const places = (space ? [EVENT_SPACE] : [...CLASS_ROOMS.filter((p) => !missing.get(p).length && !out.options.find((o) => o.place === p).small), EVENT_SPACE]).filter((p) => out.options.find((o) => o.place === p).state === "taken");
    const near = closest(places, used, start, length);
    if (near) out.why = `${out.why.replace(" Try another time.", "")} The closest start that works is ${clock(near.start)}, in the ${placeLabel(near.place).replace(/^E/, "e")}.`.trim();
  }
  // The suggestion, then what can be used, then what is taken.
  const rank = { open: 0, day: 1, unknown: 2, taken: 3 };
  out.options.sort((a, b) => (b.place === out.pick) - (a.place === out.pick) || rank[a.state] - rank[b.state] || a.small - b.small);
  return out;
}

function suggest(out, { event, space, guests, roster }) {
  const by = new Map(out.options.map((o) => [o.place, o]));
  const usable = (place) => ["open", "day"].includes(by.get(place).state);
  // Without a time a room that has classes that day may not suit.
  const clear = (place) => by.get(place).state === "open" || (by.get(place).state === "day" && !by.get(place).openAt);
  if (space) {
    if (usable(EVENT_SPACE)) {
      out.pick = EVENT_SPACE;
      out.why = "It is the space we offer for private events.";
    } else if (by.get(EVENT_SPACE).state === "taken") {
      const rooms = CLASS_ROOMS.filter(clear).map((p) => placeLabel(p));
      out.why = rooms.length ? `The event space is taken. ${joinWords(rooms)} ${rooms.length > 1 ? "are" : "is"} open, if a class room suits the event.` : "Nothing is open then. Try another time.";
    }
    return;
  }
  const home = roster?.formatByName?.get(nameKey(event.format_name))?.room || "";
  const spots = (p) => ROOM_META[p].capacity;
  // The format's own room first, then the smaller one that fits.
  const rooms = CLASS_ROOMS.filter((p) => usable(p) && !by.get(p).small).sort((a, b) => clear(b) - clear(a) || (b === home) - (a === home) || spots(a) - spots(b));
  const best = rooms[0];
  if (best && (clear(best) || !usable(EVENT_SPACE))) {
    out.pick = best;
    const fits = guests ? `${guests} guests fit in its ${spots(best)} class spots.` : `It has ${spots(best)} class spots.`;
    out.why = best === home ? `${event.format_name} is usually taught here. ${fits}` : fits;
  } else if (best) {
    out.why = "Add the time to see which room is open.";
  } else if (usable(EVENT_SPACE)) {
    out.pick = EVENT_SPACE;
    const big = CLASS_ROOMS.every((p) => by.get(p).small);
    out.why = big ? `${guests} guests are more than either class room has spots for.` : CLASS_ROOMS.some((p) => by.get(p).state === "unknown") ? "" : guests ? "No class room is open then with enough spots." : "Both class rooms are taken then.";
    // Do not steer away from rooms nobody could check.
    if (!out.why) out.pick = "";
  } else if (out.options.every((o) => o.state === "taken" || o.small)) {
    out.why = "Nothing is open then. Try another time.";
  }
}

/** The nearest start within 3 hours, in steps of 15 minutes, when one of the places has room. */
function closest(places, used, start, length) {
  for (let step = TIGHT; step <= 180; step += TIGHT) {
    for (const from of [start - step, start + step]) {
      if (from < FIRST || from + length > LAST) continue;
      const place = places.find((p) => used.get(p).every((x) => x.start !== null && !overlaps(from, from + length, x.start, x.end)));
      if (place) return { place, start: from };
    }
  }
  return null;
}

/** "before 5:30 PM, 1:00 to 4:00 PM and after 7:45 PM", for gaps that fit the event. */
function openTimes(items, length) {
  const busy = [];
  for (const x of items.filter((i) => i.start !== null)) {
    const last = busy[busy.length - 1];
    if (last && x.start - last[1] < length) last[1] = Math.max(last[1], x.end);
    else busy.push([x.start, x.end]);
  }
  if (!busy.length) return "";
  const gaps = [];
  if (busy[0][0] - FIRST >= length) gaps.push(`before ${clock(busy[0][0])}`);
  for (let i = 1; i < busy.length; i += 1) gaps.push(timeRange(busy[i - 1][1], busy[i][0]));
  if (LAST - busy[busy.length - 1][1] >= length) gaps.push(`after ${clock(busy[busy.length - 1][1])}`);
  return joinWords(gaps);
}

/** Other new requests for the same day: ["Muestra Tech"]. */
export function sameDay(requests, request, dateStr, { readDate, title }) {
  if (!isDate(dateStr)) return [];
  return (requests || []).filter((r) => r.id !== request?.id && r.status === "new" && readDate(r.date_text) === dateStr).map(title);
}
