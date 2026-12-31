// Private events: data calls (Studio Spaces > Private Events).
// Like scheduleBuilder.js, nothing here throws: every call resolves to
// { data, error, code }, with error a plain sentence for the screen.
// Tests: test/privateEventFlow.test.mjs

import { addDays, hhmm, loadPlanSlots } from "./scheduleBuilder.js";
import { plainMailError } from "./privateEventFlow.js";
import { OFF_SITE, assignedAhead, daysNeeded, inCalendar, planForDate, readHistory, spaceOnly } from "./privateEvents.js";

const REQUEST_COLUMNS =
  "id, submitted_at, contact_name, email, phone, organization, event_type, date_text, guests_text, time_text, setting_text, catering_text, notes, heard_text, payload, status, needs_instructor, decided_by_name, decided_at, decision_note";
const EVENT_COLUMNS =
  "id, request_id, event_name, event_date, start_time, duration_minutes, format_name, place, address, travel_minutes, arrive_minutes, stay_minutes, audience, in_class, instructors_needed, headcount, status, bring, note_to_instructor, internal_notes, version, created_at";
const PEOPLE_COLUMNS = "id, event_id, instructor_id, name, position, reply, reply_at, reply_by_name, no_date, no_start, taught";
const NOTICE_COLUMNS = "id, event_id, instructor_id, instructor_name, email, kind, status, details, error, sent_by_name, created_at";
// The public view: names, dates and times only. It is used because the
// sub_requests table itself needs the Subs permission, and without it the
// answer would be an empty list that looks like "nobody is covering".
const SUB_COLUMNS = "id, kind, class_name, date, start_time, end_time, duration_minutes, requested_by_name, status, assigned_sub_name";
const PAGE = 1000;

/** The tables or functions are not in the database yet. */
export const MISSING = new Set(["42P01", "PGRST205", "PGRST202", "42883"]);
/** Someone else changed it first. */
export const CONFLICT = "PT409";
const OWN_WORDS = new Set(["P0001", "P0002", "22023", CONFLICT]);
const OUT_OF_RANGE = new Set(["23514", "22P02", "22003", "22007", "22008"]);

function readable(error, fallback) {
  const code = error?.code || null;
  if (code === "42501") return "Your account does not have Studio Spaces access.";
  if (OWN_WORDS.has(code) && error?.message) return error.message;
  if (code === "23505") return "The same person is on this event twice, or someone saved it at the same moment. Load the latest version and try again.";
  if (OUT_OF_RANGE.has(code)) return "Something here is too long or out of range.";
  return fallback;
}

async function run(fallback, call) {
  try {
    const { data, error } = await call();
    if (error) return { data: null, error: readable(error, fallback), code: error.code || null };
    return { data, error: null, code: null };
  } catch {
    return { data: null, error: fallback, code: null };
  }
}

// The API answers at most 1,000 rows at a time, so read every page.
async function readAll(build) {
  const rows = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await build().range(from, from + PAGE - 1);
    if (error) return { data: null, error };
    rows.push(...(data || []));
    if (!data || data.length < PAGE) return { data: rows, error: null };
  }
}

const LOAD = "Could not load the private events. Check your connection and try again.";

/**
 * Only what the number on the tab needs, before anyone opens it: new requests,
 * and events that are not done, with their people and notices.
 */
export async function loadOpenPrivateEvents(supabase) {
  return run(LOAD, async () => {
    const [requests, events] = await Promise.all([
      readAll(() => supabase.from("private_event_requests").select("id, status, submitted_at").eq("status", "new").order("id", { ascending: true })),
      readAll(() => supabase.from("private_events").select(EVENT_COLUMNS).neq("status", "done").order("id", { ascending: true })),
    ]);
    const error = requests.error || events.error;
    if (error) return { data: null, error };
    const ids = events.data.map((e) => e.id);
    // In parts, so a long list of ids still fits in one address.
    const parts = Array.from({ length: Math.ceil(ids.length / 100) }, (_, i) => ids.slice(i * 100, i * 100 + 100));
    const read = (table, columns) => Promise.all(parts.map((part) => readAll(() => supabase.from(table).select(columns).in("event_id", part).order("id", { ascending: true }))));
    const [people, notices] = await Promise.all([read("private_event_instructors", PEOPLE_COLUMNS), read("private_event_notices", NOTICE_COLUMNS)]);
    const failed = [...people, ...notices].find((r) => r.error);
    if (failed) return { data: null, error: failed.error };
    const rows = (list) => list.flatMap((r) => r.data);
    return { data: { requests: requests.data, events: joinEvents(requests.data, events.data, rows(people), rows(notices)) }, error: null };
  });
}

/** Requests and events, each event with its people, notices and request. */
export async function loadPrivateEvents(supabase) {
  return run(LOAD, async () => {
    const [requests, events, people, notices] = await Promise.all([
      readAll(() => supabase.from("private_event_requests").select(REQUEST_COLUMNS).order("submitted_at", { ascending: true }).order("id", { ascending: true })),
      readAll(() => supabase.from("private_events").select(EVENT_COLUMNS).order("event_date", { ascending: true }).order("id", { ascending: true })),
      readAll(() => supabase.from("private_event_instructors").select(PEOPLE_COLUMNS).order("position", { ascending: true }).order("id", { ascending: true })),
      readAll(() => supabase.from("private_event_notices").select(NOTICE_COLUMNS).order("created_at", { ascending: false }).order("id", { ascending: true })),
    ]);
    const error = requests.error || events.error || people.error || notices.error;
    if (error) return { data: null, error };
    return { data: { requests: requests.data, events: joinEvents(requests.data, events.data, people.data, notices.data) }, error: null };
  });
}

export function joinEvents(requests, events, people, notices) {
  const group = (rows) => {
    const map = new Map();
    for (const r of rows || []) {
      if (!map.has(r.event_id)) map.set(r.event_id, []);
      map.get(r.event_id).push(r);
    }
    return map;
  };
  const peopleBy = group(people);
  const noticesBy = group(notices);
  const requestById = new Map((requests || []).map((r) => [r.id, r]));
  return (events || []).map((e) => ({
    ...e,
    start_time: hhmm(e.start_time),
    audience: e.audience || [],
    people: peopleBy.get(e.id) || [],
    notices: noticesBy.get(e.id) || [],
    request: requestById.get(e.request_id) || null,
  }));
}

/**
 * Class history per instructor and format, see readHistory(). The history is
 * uploaded by hand and can stop weeks ago, so the screen shows its last date.
 */
export function loadHistory(supabase) {
  return run("Class history did not load.", async () => {
    const { data, error } = await supabase.rpc("get_private_event_class_counts", {});
    if (error || !data) return { data: null, error: error || { code: null } };
    return { data: readHistory(data), error: null };
  });
}

/** Accepted sub requests from the day before to the day after (or after `until`). */
export async function loadSubsNear(supabase, dateStr, until = dateStr) {
  return run("Accepted sub requests did not load.", () =>
    readAll(() =>
      supabase
        .from("sub_requests_public")
        .select(SUB_COLUMNS)
        .eq("status", "approved")
        .gte("date", addDays(dateStr, -1))
        .lte("date", addDays(until, 1))
        .order("id", { ascending: true }),
    ),
  );
}

/** Room bookings that touch the days around the date (or up to `until`). */
export async function loadBookingsNear(supabase, dateStr, until = dateStr) {
  return run("Room bookings did not load.", () =>
    readAll(() =>
      supabase
        .from("space_bookings")
        .select("id, title, space, starts_at, ends_at")
        .lt("starts_at", `${addDays(until, 3)}T00:00:00Z`)
        .gt("ends_at", `${addDays(dateStr, -1)}T00:00:00Z`)
        .order("id", { ascending: true }),
    ),
  );
}

/** Classes and bookings on a date and the day after, for roomOptions(). */
export async function loadRoomDay(supabase, dateStr, plans) {
  const ids = [...new Set([0, 1].map((d) => planForDate(plans, addDays(dateStr, d))?.plan.id).filter(Boolean))];
  const [bookings, ...slots] = await Promise.all([loadBookingsNear(supabase, dateStr), ...ids.map((id) => loadPlanSlots(supabase, id))]);
  return { bookings: bookings.data, slotsByPlan: new Map(ids.map((id, i) => [id, slots[i]]).filter(([, r]) => !r.error).map(([id, r]) => [id, r.data])) };
}

/**
 * What recheckAssigned() needs for everyone already on an upcoming event.
 * Anything that did not load is null or missing, and the row then says so.
 * plans: null when they did not load.
 */
export async function loadRecheck(supabase, { events, plans, today }) {
  const ahead = assignedAhead(events, today);
  // An event that is only the space needs the bookings, to see if it has one.
  const spaces = (events || []).filter((e) => spaceOnly(e) && ["planning", "confirmed"].includes(e.status) && inCalendar(e.place) && e.event_date >= today);
  if (!ahead.length && !spaces.length) return { slotsByPlan: new Map(), subs: [], bookings: [] };
  const dates = [...ahead, ...spaces].map((e) => e.event_date).sort();
  const ids = [...new Set(ahead.flatMap((e) => daysNeeded(e, plans).map((d) => d.cover?.plan.id)).filter(Boolean))];
  const [subs, bookings, ...slots] = await Promise.all([
    loadSubsNear(supabase, dates[0], dates[dates.length - 1]),
    loadBookingsNear(supabase, dates[0], dates[dates.length - 1]),
    ...ids.map((id) => loadPlanSlots(supabase, id)),
  ]);
  return {
    slotsByPlan: new Map(ids.map((id, i) => [id, slots[i]]).filter(([, r]) => !r.error).map(([id, r]) => [id, r.data])),
    subs: subs.data,
    bookings: bookings.data,
  };
}

const orNull = (v) => (String(v ?? "").trim() === "" ? null : v);
const whole = (v) => (orNull(v) === null ? null : Number(v));

/** The event fields the database takes. */
export function eventPayload(draft) {
  return {
    event_name: String(draft.event_name || "").trim(),
    event_date: orNull(draft.event_date),
    start_time: orNull(hhmm(draft.start_time)),
    duration_minutes: whole(draft.duration_minutes),
    format_name: orNull(draft.format_name),
    place: draft.place || null,
    address: draft.place === OFF_SITE ? orNull(draft.address) : null,
    travel_minutes: draft.place === OFF_SITE ? whole(draft.travel_minutes) : 0,
    // They come and go as they always do for a regular class.
    arrive_minutes: draft.in_class ? 0 : whole(draft.arrive_minutes),
    stay_minutes: draft.in_class ? 0 : whole(draft.stay_minutes),
    audience: [...(draft.audience || [])],
    in_class: !!draft.in_class,
    instructors_needed: whole(draft.instructors_needed),
    headcount: whole(draft.headcount),
    bring: orNull(draft.bring),
    note_to_instructor: orNull(draft.note_to_instructor),
    internal_notes: orNull(draft.internal_notes),
  };
}

const SAVE = "Could not save. Check your connection and try again.";

/**
 * people: rows with instructor_id, name and (for a done event) taught, or null
 * to leave them alone.
 */
export function saveEvent(supabase, draft, people, { done = false } = {}) {
  return run(SAVE, () =>
    supabase.rpc("save_private_event", {
      p_event: eventPayload(draft),
      p_people: people
        ? people.map((p) => ({ instructor_id: p.instructor_id || null, name: p.name, ...(p.taught === undefined ? {} : { taught: p.taught }) }))
        : null,
      p_id: draft.id || null,
      p_version: draft.id ? draft.version : null,
      p_done: done,
    }),
  );
}

export function decideRequest(supabase, id, action, { note = "", needsInstructor = null, draft = null, eventVersion = null } = {}) {
  return run(SAVE, () =>
    supabase.rpc("decide_private_event_request", {
      p_id: id,
      p_action: action,
      p_note: orNull(note),
      p_needs_instructor: needsInstructor,
      p_event: draft ? eventPayload(draft) : null,
      p_event_version: eventVersion,
    }),
  );
}

/** taught, with "done": ids of the people rows who taught, or null when nobody knows. */
export function setEventStatus(supabase, event, status, taught = null) {
  return run(SAVE, () =>
    supabase.rpc("set_private_event_status", { p_id: event.id, p_status: status, p_version: event.version, p_taught: taught }),
  );
}

export function setReply(supabase, event, personRowId, reply) {
  return run(SAVE, () =>
    supabase.rpc("set_private_event_reply", { p_event_id: event.id, p_person_id: personRowId, p_reply: reply, p_version: event.version }),
  );
}

export function deleteEvent(supabase, event) {
  return run("Could not delete. Check your connection and try again.", () =>
    supabase.rpc("delete_private_event", { p_id: event.id, p_version: event.version }),
  );
}

export function resolveNotice(supabase, noticeId, sent) {
  return run(SAVE, () => supabase.rpc("resolve_private_event_notice", { p_notice_id: noticeId, p_sent: sent }));
}

/** "I told them myself": recorded like an email. */
export function markTold(supabase, event, instructorId) {
  return run(SAVE, () => supabase.rpc("mark_private_event_told", { p_event_id: event.id, p_instructor_id: instructorId, p_version: event.version }));
}

/** Takes back an "I told them myself" that was a mistake. The record stays. */
export function undoTold(supabase, noticeId) {
  return run(SAVE, () => supabase.rpc("undo_private_event_told", { p_notice_id: noticeId }));
}

const NOT_SET_UP = "The email sender is not set up yet. Nothing was sent.";
// Until private-event-notify is deployed the browser cannot read the answer (the
// preflight is refused), so this also covers "not set up yet".
const NO_PREVIEW = "The preview did not load, or email is not set up yet. Nothing was sent.";
const UNCLEAR = "We could not reach the email sender, so we cannot tell if anything went out. Load the latest version before you try again.";

/**
 * The email function: action "preview" (builds the email, sends nothing) or
 * "send" (sends what was previewed). The browser never passes an address or
 * any HTML; `seen` is only compared with what the database says now.
 * @returns {Promise<{ data: object|null, error: string|null, code: string|null }>}
 *   code: not_set_up | access | blocked | changed | failed | unclear
 */
export async function callNotifier(supabase, action, { eventId, instructorId, seen = null }) {
  const lost =
    action === "send" ? { data: null, error: UNCLEAR, code: "unclear" } : { data: null, error: NO_PREVIEW, code: "failed" };
  try {
    const { data, error } = await supabase.functions.invoke("private-event-notify", {
      body: { action, eventId, instructorId, seen },
    });
    if (error) {
      const status = error.context?.status;
      if (status === 404) return { data: null, error: NOT_SET_UP, code: "not_set_up" };
      if (status === 401 || status === 403) return { data: null, error: "Your account cannot send this. Nothing was sent.", code: "access" };
      return lost;
    }
    if (data?.code === "failed" && data.reason) return { data: null, error: plainMailError(data.reason), code: "failed" };
    if (!data?.ok) return { data: null, error: data?.message || "Nothing was sent.", code: data?.code || "failed" };
    return { data, error: null, code: null };
  } catch {
    return lost;
  }
}
