// LSP Posadas volunteer check-in (Sat Dec 19 2026): TEMPORARY block at the
// top of /checkin (src/pages/checkin.astro), above the volunteer shift
// check-in, which stays exactly as it was.
//
// The roster lives only in Supabase (table posada_volunteer_checkins, reached
// through the posada_vol_* RPCs; migration
// supabase/migrations/20261219215422_posada_volunteer_checkin.sql). Volunteer
// names are never written into this repo: it is public. The page shows
// "First L." only. This check-in does not touch shifts or
// shift_registrations, so it counts no volunteer hours and sends no email.
//
// The block shows while `showPosadaVolunteerCheckIn` is true AND the time is
// before `posadaVolunteerCheckInEndsAt`, checked at build time and again in
// the browser, so it disappears by itself after Dec 19 without a rebuild.
//
// Admin mode (since v2): a quiet "Admin" link at the bottom of the block
// asks for a PIN; the PIN is checked only in Postgres
// (posada_vol_admin_verify / posada_vol_admin_update, migration
// 20261219221535_posada_volunteer_checkin_admin.sql) and is never stored in
// this repo. The page keeps it in sessionStorage until "Lock".
//
// To remove it for good: delete this file,
// src/components/PosadaVolunteerCheckIn.svelte, and the lines marked
// "Posada volunteer check-in" in src/pages/checkin.astro. The database side
// stops answering at 6 am Dec 20 (Chicago); teardown SQL is at the top of the
// migration file.

export const showPosadaVolunteerCheckIn = true;

// End of Saturday, December 19, 2026 in Chicago (CST, UTC-6).
export const posadaVolunteerCheckInEndsAt = "2026-12-20T00:00:00-06:00";

export const posadaCheckInNight = {
  title: "LSP Posadas volunteers",
  dateLabel: "Tonight, Saturday, December 19",
  hoursLabel: "Shifts 5 to 10 pm",
};

// One-hour shifts by start hour (24 h, Chicago): the values the database stores.
export const posadaCheckInHours = [
  { hour: 17, label: "5 to 6 pm" },
  { hour: 18, label: "6 to 7 pm" },
  { hour: 19, label: "7 to 8 pm" },
  { hour: 20, label: "8 to 9 pm" },
  { hour: 21, label: "9 to 10 pm" },
];

// Station names from the team's run of show ("Volunteer Placement" sheet),
// offered in the admin editor; "Other" allows free text. Station names are
// not private; people's names never go in this repo.
export const posadaStationLabels = [
  "Set up",
  "Greeting, 1st floor",
  "Check-in station",
  "Lotería",
  "Luchas Wall",
  "Piñata Making",
  "Tamales",
  "Drinks",
  "Merch",
  "Floater",
  "Clean up",
];

// ---------------------------------------------------------------- v3 --
// Run of show and the "Where we need help" board, from the team's
// "Posada Run of Show - 12_19.xlsx" (sheets "Run of Show" and "Volunteer
// Placement"), read Dec 19 2026. Where the sheet and /posada name the same
// thing, the wording is the site's (src/data/posadaCraftDays.js). Leads are
// staff first names as the sheet gives them. Volunteer names never go here:
// volunteers appear only through the live roster as "First L.".
// Times are 24 h "HH:MM", Saturday, December 19, Chicago. `end: null` is a
// moment rather than a span.

export const posadaRunOfShowNight = [
  { start: "15:00", end: "17:30", what: "Setting up", where: "Mural Park, all hands", lead: null },
  { start: "15:30", end: null, what: "DJ arrives", where: "Main Room and Gage Park", lead: "Xochyl" },
  { start: "16:00", end: null, what: "Bar set up", where: "Main Room by the tea area", lead: null },
  { start: "16:00", end: null, what: "Tiendita set up", where: "Main Room by the merch", lead: null },
  { start: "17:00", end: null, what: "Food arrives", where: "Gage Park lounge area", lead: "Alo" },
  { start: "17:15", end: null, what: "Charcuterie table set up", where: "Main Room", lead: null },
  { start: "18:00", end: null, what: "Doors open, LSP Posadas begins", where: "Main Room", lead: null },
  { start: "18:00", end: null, what: "Check-in station opens", where: "Main Room", lead: null },
  { start: "18:00", end: "18:45", what: "DJ ALX CRTZ", where: "Main Room and Gage Park", lead: "Xochyl" },
  { start: "18:05", end: "18:10", what: "Welcome and opening remarks", where: "Main Room", lead: "Noe" },
  {
    start: "18:30",
    end: null,
    what: "Activities begin: Piñata making, Luchador mask making, Lotería",
    where: "Gage Park",
    lead: "Ari",
  },
  { start: "18:45", end: "19:15", what: "Trumpet Papi performance", where: "1st floor lobby", lead: "Xochyl" },
  {
    start: "19:15",
    end: "19:30",
    what: "LSP remarks and community ribbon cutting",
    where: "Main Room",
    lead: "Noe, Margarita, Xochyl, Yari",
  },
  { start: "19:30", end: "20:30", what: "Banda El Pueblo", where: "Main Room", lead: "Xochyl" },
  { start: "20:30", end: "21:00", what: "Raffle", where: "Main Room", lead: "Noe" },
  { start: "21:00", end: "21:10", what: "Closing remarks", where: "Main Room", lead: "Noe and Margarita" },
  { start: "21:00", end: "22:00", what: "Clean up", where: "Mural Park", lead: null },
];

// From the volunteer briefing on the sheet's "Day of list".
export const posadaGoodToKnow =
  "Good to know: each guest can have up to two alcoholic drinks. Bartenders track them by hole-punching the wristband or marking it with an X.";

// Station slots and how many people each wants (names plus NAME
// placeholders in the sheet's cell; an empty cell means 1). Station names
// match posadaStationLabels so admin edits keep matching. Floater has no
// wanted count: the board lists who is floating and never asks for more.
export const posadaStationSlots = [
  { station: "Set up", slots: [{ start: "17:00", end: "18:00", wanted: 4 }] },
  {
    station: "Greeting, 1st floor",
    slots: [
      { start: "18:00", end: "19:00", wanted: 2 },
      { start: "19:00", end: "20:00", wanted: 2 },
      { start: "20:00", end: "21:00", wanted: 2 },
    ],
  },
  {
    station: "Check-in station",
    slots: [
      { start: "18:00", end: "19:00", wanted: 2 },
      { start: "19:00", end: "20:00", wanted: 2 },
      { start: "20:00", end: "21:00", wanted: 2 },
    ],
  },
  {
    station: "Lotería",
    slots: [
      { start: "18:30", end: "19:30", wanted: 3 },
      { start: "19:30", end: "20:30", wanted: 1 },
      { start: "20:30", end: "21:00", wanted: 1 },
    ],
  },
  {
    station: "Luchas Wall",
    slots: [
      { start: "18:00", end: "19:00", wanted: 1 },
      { start: "19:00", end: "20:00", wanted: 1 },
      { start: "20:00", end: "21:00", wanted: 1 },
    ],
  },
  {
    station: "Piñata Making",
    slots: [
      { start: "18:00", end: "19:00", wanted: 1 },
      { start: "19:00", end: "20:00", wanted: 1 },
      { start: "20:00", end: "21:00", wanted: 1 },
    ],
  },
  {
    station: "Tamales",
    slots: [
      { start: "18:00", end: "19:00", wanted: 1 },
      { start: "19:00", end: "20:00", wanted: 1 },
      { start: "20:00", end: "21:00", wanted: 1 },
    ],
  },
  {
    station: "Drinks",
    slots: [
      { start: "18:00", end: "19:00", wanted: 1 },
      { start: "19:00", end: "20:00", wanted: 1 },
      { start: "20:00", end: "21:00", wanted: 1 },
    ],
  },
  {
    station: "Merch",
    slots: [
      { start: "18:00", end: "19:30", wanted: 2 },
      { start: "19:30", end: "21:00", wanted: 2 },
    ],
  },
  {
    station: "Floater",
    slots: [
      { start: "18:00", end: "19:00", wanted: null },
      { start: "19:00", end: "20:00", wanted: null },
      { start: "20:00", end: "21:00", wanted: null },
    ],
  },
  { station: "Clean up", slots: [{ start: "21:00", end: "22:00", wanted: 2 }] },
];

export function posadaVolunteerCheckInLive(now = Date.now()) {
  return showPosadaVolunteerCheckIn && now < Date.parse(posadaVolunteerCheckInEndsAt);
}
