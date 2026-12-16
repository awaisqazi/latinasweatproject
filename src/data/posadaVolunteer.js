// LSP Posadas volunteers: single source of truth for the /posada/volunteer
// page (src/pages/posada/volunteer.astro) and its share card
// (scripts/render-posada-volunteer-og.mjs).
//
// Source: the team's Google Form "LSP Posada Volunteer Form"
// (edit id 19KfV69PH4ysrHDN5ieBuVVbXCiHAaXJrEiBeB-hzAgk), read Dec 16 2026.
// Do not add details that are not in the form. The event itself (name,
// kicker, date, address) comes from posadaEvent in posadaCraftDays.js.
//
// All times are Saturday, December 19, 2026, Central Standard Time (UTC-6).

import { posadaEvent } from "./posadaCraftDays.js";

export { posadaEvent };

export const volunteerTitle = "LSP Posadas volunteers";

// The night, as the form lists it.
export const volunteerNight = {
  dateLabel: posadaEvent.dateLabel, // "Saturday, December 19"
  setUp: "5 to 6 pm",
  event: posadaEvent.timeLabel, // "6 to 9 pm"
  cleanUp: "9 to 10 pm",
  shiftsSpan: "5 to 10 pm",
  // No floor: the form says "Latina Sweat Project, Mural Park".
  place: posadaEvent.calendarLocation, // "Mural Park, 924 W 19th Place, Chicago, IL 60608"
  mapUrl: "https://maps.google.com/?q=924+W+19th+Pl,+Chicago,+IL+60608",
};

// Shift VALUES are the Google Form option labels, character for character
// (the last one really is "9:00pm-10pm"); Google drops any answer that does
// not match. `label` and `kind` are what the page shows.
export const volunteerShifts = [
  {
    value: "5:00pm-6:00pm",
    label: "5 to 6 pm",
    kind: "Set up",
    start: "2026-12-19T17:00:00-06:00",
    end: "2026-12-19T18:00:00-06:00",
  },
  {
    value: "6:00pm-7:00pm",
    label: "6 to 7 pm",
    kind: "Event",
    start: "2026-12-19T18:00:00-06:00",
    end: "2026-12-19T19:00:00-06:00",
  },
  {
    value: "7:00pm-8:00pm",
    label: "7 to 8 pm",
    kind: "Event",
    start: "2026-12-19T19:00:00-06:00",
    end: "2026-12-19T20:00:00-06:00",
  },
  {
    value: "8:00pm-9:00pm",
    label: "8 to 9 pm",
    kind: "Event",
    start: "2026-12-19T20:00:00-06:00",
    end: "2026-12-19T21:00:00-06:00",
  },
  {
    value: "9:00pm-10pm",
    label: "9 to 10 pm",
    kind: "Clean up",
    start: "2026-12-19T21:00:00-06:00",
    end: "2026-12-19T22:00:00-06:00",
  },
];

export const volunteerRequirements = [
  "Be in good standing with the Latina Sweat Project.",
  "Review the volunteer instructions.",
];

export const volunteerResponsibilitiesIntro =
  "Responsibilities vary by shift. You'll get specific instructions by email. They can include:";
export const volunteerResponsibilities = [
  "Pre-event set up (check-in area and activities)",
  "Checking in guests",
  "Supporting activities like Lotería",
  "Handing out food or drinks to our guests",
  "Answering any questions from guests",
  "Cleaning up after the event",
  "Cleaning up the check-in area",
];

// The instructions email: the sentence switches at `switchAt` (Chicago).
export const volunteerInstructionsEmail = {
  dateLabel: "Thursday, December 17",
  switchAt: "2026-12-18T00:00:00-06:00",
  before: "The volunteer instructions email goes out Thursday, December 17.",
  after: "The volunteer instructions email went out Thursday, December 17.",
};
export function instructionsEmailLine(now = Date.now()) {
  const t = now instanceof Date ? now.getTime() : Number(now);
  return t >= Date.parse(volunteerInstructionsEmail.switchAt)
    ? volunteerInstructionsEmail.after
    : volunteerInstructionsEmail.before;
}

// Fez, Dec 16 2026: Luz's cell number is NOT on the page (it is linked from
// the homepage and /links). The form's "or by text at ..." line lives only
// in the confirmation email, which goes to people who signed up. Do not add
// a phone number here, to the share card or to the hosted calendar files.
export const volunteerContact = {
  name: "Luz",
  via: "Discord",
};

// The confirmation email (shift, Google and Apple calendar links, .ics
// attached) is sent by the Apps Script in marketing/posada-volunteers/ when
// the form gets a response. Set this to false if that script is ever turned
// off, so the page stops promising an email.
export const volunteerConfirmationEmail = true;

// The two agreements. `value` is the form's checkbox option label and must
// match exactly; `statement` is the question text, verbatim.
export const volunteerAgreements = [
  {
    key: "instructions",
    value: "I understand and agree",
    statement:
      "I understand that I am responsible for reading the volunteer instructions email sent on December 17th.",
  },
  {
    key: "shiftOnly",
    value: "I understand and I agree",
    statement:
      "As a volunteer, I agree that I will exclusively work during my shift. I understand I cannot actively participate in or join the event activities while on my volunteer shift.",
  },
];

// After this moment (the end of the last shift) the form gives way to a
// closed note, at build time and in the browser.
export const volunteerClosesAt = "2026-12-19T22:00:00-06:00";

// Hidden Google Form "LSP Posada Volunteer Form" (team account). Every
// question is required on the Google side: the page must send all of them
// or Google silently drops the response. Deleting or recreating a question
// in the form changes its entry id and silently breaks the page.
export const volunteerForm = {
  actionUrl:
    "https://docs.google.com/forms/d/e/1FAIpQLSct78A4858b5lJJ3KFxahv9NAIe7vq3efjh1KKWx6UyG-26Uw/formResponse",
  editId: "19KfV69PH4ysrHDN5ieBuVVbXCiHAaXJrEiBeB-hzAgk",
  entryIds: {
    fullName: "entry.1193628063",
    email: "entry.1655404296",
    phone: "entry.917371231",
    spanish: "entry.154102748", // "Yes" | "No"
    loteria: "entry.292980945", // "Yes" | "No"
    shifts: "entry.202683842", // one param per picked shift (volunteerShifts[].value)
    emergencyName: "entry.1349612911",
    emergencyPhone: "entry.129218631",
    instructions: "entry.1908613689", // volunteerAgreements[0].value
    shiftOnly: "entry.91609746", // volunteerAgreements[1].value
  },
};
