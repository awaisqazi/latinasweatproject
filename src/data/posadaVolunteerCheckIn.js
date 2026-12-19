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

export function posadaVolunteerCheckInLive(now = Date.now()) {
  return showPosadaVolunteerCheckIn && now < Date.parse(posadaVolunteerCheckInEndsAt);
}
