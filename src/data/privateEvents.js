// Private and corporate events interest form: single source of truth for the
// /privateevents page (src/pages/privateevents.astro) and its share card
// (scripts/render-privateevents-og.mjs).
//
// Requested by the LSP team for the LSP Posadas flyer (Dec 19, 2026): a QR on
// the printed flyer points at /privateevents. Questions are the team's, in
// their order, plus the contact fields needed to reply.
//
// Copy rules (owner): English, no em-dashes, never "free", no individual's
// phone number. Invent nothing: no pricing, capacity, square footage,
// amenities, what is included, response times, availability or rules (the
// space guidelines are still being written). Mural Park is a long-term
// residency: never "permanent" or anything like it. No photo captions and no
// naming of anyone or any group pictured.

export const privateEventsCopy = {
  title: "Host your event at LSP",
  intro:
    "The Latina Sweat Project has an event space at Mural Park in Pilsen, open for private and corporate events. Tell us a little about yours and our team will follow up by email.",
  formHeading: "Tell us about your event",
  submit: "Send my event details",
  pageTitle: "Private and corporate events | The Latina Sweat Project",
  // Share card lines.
  ogTitle: "Host your event at LSP",
  ogLine: "Private and corporate events · Mural Park, Pilsen",
};

export const privateEventsContactEmail = "collab@latinasweatproject.com";

export const privateEventsPlace = {
  name: "Mural Park",
  street: "924 W 19th Place, 4th floor",
  city: "Chicago, IL 60608",
  // "Mural Park · 924 W 19th Place, 4th floor · Chicago, IL 60608"
  line: "Mural Park · 924 W 19th Place, 4th floor · Chicago, IL 60608",
  mapUrl: "https://maps.google.com/?q=924+W+19th+Pl,+Chicago,+IL+60608",
};

// Built by scripts/build-privateevents-photos.mjs. Alt text describes the
// room only: no identities, no group names.
export const privateEventsPhotos = {
  wide: {
    base: "/images/privateevents/privateevents-room-wide",
    w: 2000,
    h: 1333,
    alt: "The event space at Mural Park during an evening event: round tables with white cloths and flowers, guests seated, string lights hung across timber beams and brick walls.",
  },
  long: {
    base: "/images/privateevents/privateevents-room-long",
    w: 2000,
    h: 1740,
    alt: "Looking down the length of the event space: heavy timber beams and columns, strings of warm bulbs, and guests mingling between round tables at the far end.",
  },
};

// Every Google Form question is a plain short-answer or paragraph TEXT
// question, so the page sends exactly one string per entry (multi-selects
// joined with ", "). Replace the placeholders with the live form's ids; while
// `action` still starts with "REPLACE_" the page sends nothing (see the
// submit handler).
export const privateEventsForm = {
  action: "https://docs.google.com/forms/d/e/1FAIpQLSdF7uKTCjmSPQUTgrjHfZTiYcuOHX2VMl0KIm8Ap7VB2HiUXg/formResponse",
  entries: {
    name: "entry.1901621594",
    email: "entry.1264845667",
    phone: "entry.1398745935",
    organization: "entry.596890496",
    eventType: "entry.312046209",
    eventDate: "entry.848945792",
    guestCount: "entry.893631843",
    eventTime: "entry.887792834",
    format: "entry.1410536504",
    foodAlcohol: "entry.644642369",
    notes: "entry.1438590349",
    heardFrom: "entry.204948482",
  },
};

// Sent when "I don't have a date yet" is ticked.
export const noDateValue = "No date yet";

export const formatOptions = ["Cocktail", "Seated", "A mix of both", "Not sure yet"];

// "Neither" and "Not sure yet" clear the others (and the others clear them).
export const foodOptions = ["Food", "Alcohol", "Neither", "Not sure yet"];
export const foodExclusive = ["Neither", "Not sure yet"];

// "Other" opens a short text box; sent as "Other: <text>" (or "Other").
export const heardOptions = [
  "LSP Posadas",
  "Instagram",
  "A friend or family member",
  "I take classes at LSP",
  "Other",
];
