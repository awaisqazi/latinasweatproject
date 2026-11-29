// Cyber Monday Mega Sale: single source of truth for the /cybermonday page
// (src/pages/cybermonday.astro), the site-wide header band
// (src/components/CyberMondayHeaderBand.astro) and the share card
// (scripts/render-cybermonday-og.mjs).
//
// Source of every fact: the owner's flyer (marketing/cyber-monday-2026/
// flyer.png) as corrected by the owner on Nov 29, 2026. Its typos are fixed,
// its "6 month effective Jan 01, 2027" fine print is replaced by "starts at
// your first check-in", and the gift cards are shown as "pay $170", never as a
// percentage. Do not add perks, hours or claims that are not here. Never
// write a line that offers classes at no cost (owner rule).
//
// The sale runs Monday, Nov 30 to Friday, Dec 4, 2026, midnight to 11:59 pm
// Central (CST, UTC-6).

export const cyberMonday = {
  name: "Cyber Monday Mega Sale",
  pagePath: "cybermonday",
  startsAt: "2026-11-30T06:00:00Z", // Mon Nov 30, 12:00 am Central
  endsAt: "2026-12-05T05:59:59Z", // Fri Dec 4, 11:59:59 pm Central
  lastDayISO: "2026-12-04", // the Chicago calendar date of the last day
  startLabel: "Monday, Nov 30",
  startLong: "Monday, November 30",
  endLabel: "Friday, Dec 4",
  endLong: "Friday, December 4",
  rangeLabel: "Nov 30 to Dec 4",
  buyUrl: "https://latinasweatproject.marianatools.com/?_mt=/buy/48717",
  contactEmail: "collab@latinasweatproject.com",
};

// The deals, in the flyer's order. Each group renders as one block on the
// page; each line leads with the deal's name, then the regular price struck
// through (`was`), then the sale price (`now`). Gift card lines have no
// struck price: the card's value leads and the line reads "pay $75"; merch
// reads "25% off". A group with a `title` lists its lines under it; a group
// without one is a single deal whose line is its heading. `{email}` in a note
// becomes the contact email link.
export const cyberMondayDeals = [
  {
    id: "merch",
    lines: [{ name: "All LSP merch", off: "25% off" }],
    notes: ["In studio only."],
  },
  {
    id: "giftcards",
    title: "Gift cards",
    sub: "Sent by email.",
    lines: [
      { name: "$100 gift card", pay: "$75" },
      { name: "$250 gift card", pay: "$170" },
      { name: "$500 gift card", pay: "$250" },
    ],
    // How they work, stated plainly next to them (owner, Nov 29 2026).
    notes: [
      "The emailed gift card arrives with the amount paid on it. The rest of the balance is added to the recipient's account within 24 to 48 hours.",
      "If the balance does not appear within 48 hours of receiving the gift card, email {email}.",
      "Gift cards do not expire.",
    ],
  },
  {
    id: "classpacks",
    title: "Class packs",
    sub: "For yourself, or as an email gift for a friend.",
    lines: [
      { name: "5 classes", was: "$90", now: "$75" },
      { name: "10 classes", was: "$160", now: "$125" },
      { name: "15 classes", was: "$300", now: "$200" },
    ],
    notes: ["Classes must be used within 6 months of purchase."],
  },
  {
    id: "unlimited",
    lines: [{ name: "1 Month Unlimited", was: "$125", now: "$75" }],
    notes: [
      "Limit one per student.",
      "Starts at your first check-in and runs one month.",
      "Does not renew.",
      "Includes 5 guest passes.",
    ],
  },
  {
    id: "commitment",
    lines: [{ name: "6 Month Commitment", was: "$600", now: "$400" }],
    notes: [
      "Limit one per student.",
      "Starts at your first check-in and runs six months.",
      "Does not renew.",
      "Includes 30 guest passes.",
    ],
  },
];

// ------------------------------------------------------- header band --
// CyberMondayHeaderBand.astro, first thing in Header.astro's fixed
// #header-wrapper (above the Giving Tuesday band) until endsAt, at build time
// AND in the browser (a stale build removes it before paint).
// HOW TO TURN IT OFF BY HAND: set showCyberMondayHeaderBand to false.
export const showCyberMondayHeaderBand = true;

// "before" | "on" | "after".
export function cyberMondayPhase(now = Date.now()) {
  const t = now instanceof Date ? now.getTime() : Number(now);
  if (t < Date.parse(cyberMonday.startsAt)) return "before";
  if (t <= Date.parse(cyberMonday.endsAt)) return "on";
  return "after";
}

// The America/Chicago calendar date ("YYYY-MM-DD") of an instant.
function chicagoDate(t) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Chicago",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(t));
}

// While the sale is on: "5 days left" (today counts), ... "2 days left",
// then "Ends tonight" on Friday, Dec 4 (Chicago). null outside the sale.
export function cyberMondayCountdown(now = Date.now()) {
  const t = now instanceof Date ? now.getTime() : Number(now);
  if (cyberMondayPhase(t) !== "on") return null;
  const a = Date.parse(`${chicagoDate(t)}T00:00:00Z`);
  const b = Date.parse(`${cyberMonday.lastDayISO}T00:00:00Z`);
  const n = Math.round((b - a) / 86400000);
  if (n <= 0) return "Ends tonight";
  return `${n + 1} days left`;
}

// Header band wording by phase. `long` from 640 px, `short` on phones (the
// sale name always stays whole).
export function cyberMondayBandCopy(now = Date.now()) {
  const phase = cyberMondayPhase(now);
  if (phase === "before") return { long: `Starts ${cyberMonday.startLabel}`, short: "Starts Nov 30" };
  if (phase === "on") {
    if (cyberMondayCountdown(now) === "Ends tonight") return { long: "Ends tonight", short: "Ends tonight" };
    return { long: `On now through ${cyberMonday.endLabel}`, short: "On now" };
  }
  return null;
}
