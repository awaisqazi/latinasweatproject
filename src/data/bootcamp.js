// LSP Bootcamp, the 21 Day Self Care Challenge (Mon Jan 11 to Sun Jan 31,
// 2027): single source of
// truth for the /bootcamp page (src/pages/bootcamp.astro), its share card
// (scripts/render-bootcamp-og.mjs), the site-wide header band
// (BootcampHeaderBand.astro), the homepage band and /events section
// (BootcampHomeBand.astro), the homepage carousel card
// (BootcampCarouselCard.astro) and the /links card (BootcampLinksCard.astro).
//
// Source of every fact: the owner's schedule graphic, kept at
// marketing/bootcamp-2027/source-schedule.webp, and the owner's Canva design
// (seen by the coordinator Dec 18, 2026: display name "LSP Bootcamp" under
// the overline "21 Day Self Care Challenge"; its look, not the webp's, sets
// the identity, see bootcampTheme below), plus the owner's brief of
// Dec 18, 2026 (members can also book the classes, the buy-in is what enters
// you in the challenge). Since Dec 19, 2026 the $250 buy-in is sold on Zeffy
// (Latina Sweat Cares), not MarianaTek: each attendee gives the email on
// their LSP account at checkout and staff add the "21-Day Bootcamp" pass to
// that MarianaTek profile by hand.
//
// NOT decided yet, so never state or imply any of it: instructors, which
// room, capacity or spots left, what counts as "completing" a day, make-up
// or illness policy, when or how the refund is paid, whether the workshops
// are required. The studio address comes from craftDaysPlace
// (src/data/posadaCraftDays.js), never typed here.
//
// Copy rules (owner): English first, no em-dashes, "to" for ranges, no line
// offering classes at no cost, no drumroll copy.
//
// Times are Central (Chicago). January is standard time, UTC-6.

export const bootcamp = {
  // Display name and its overline (the Canva lockup). The MarianaTek product
  // is still "21-Day Bootcamp" (passName), added by staff after a Zeffy sale.
  name: "LSP Bootcamp",
  subtitle: "21 Day Self Care Challenge",
  pagePath: "bootcamp",
  pageTitle: "LSP Bootcamp: 21 Day Self Care Challenge, Jan 11 to 31, 2027 | The Latina Sweat Project",
  description:
    "LSP Bootcamp, the 21 Day Self Care Challenge, Monday, January 11 to Sunday, January 31, 2027 at Mural Park: bootcamp Monday to Friday at 6\u00a0AM and Saturday at 8\u00a0AM, Sunday recovery at 10:30\u00a0AM, and three Tuesday evening workshops. Buy in for $250; complete all 21 days and get your $250 back plus a 6\u2011month LSP Unlimited Membership.",
  startsAt: "2027-01-11T00:00:00-06:00", // Mon Jan 11, 12:00 am Central
  endsAt: "2027-01-31T23:59:59-06:00", // Sun Jan 31, 11:59:59 pm Central
  firstDayISO: "2027-01-11",
  lastDayISO: "2027-01-31",
  rangeLabel: "Jan 11 to 31, 2027",
  rangeLong: "Monday, January 11 to Sunday, January 31, 2027",
  dateBar: "Jan 11 to Jan 31",
  dateBarYear: "Jan 11 to Jan 31, 2027",
  startLong: "Monday, January 11",
  endLong: "Sunday, January 31",
  // The buy-in is sold on Zeffy. passName is the MarianaTek pass staff add
  // to each buyer's account afterwards; it is not shown on the page.
  passName: "21-Day Bootcamp",
  price: 250,
  priceLabel: "$250",
  buyUrl: "https://www.zeffy.com/en-US/ticketing/lsp-bootcamp-21-day-self-care-challenge",
  contactEmail: "collab@latinasweatproject.com",
};

// --------------------------------------------------------- schedule --
// One entry per weekday, Monday first. `kind` and `time` per the graphic.
const DAY_PLAN = [
  { dow: "Mon", day: "Monday", kind: "Bootcamp", time: "6\u00a0AM" },
  { dow: "Tue", day: "Tuesday", kind: "Bootcamp", time: "6\u00a0AM" },
  { dow: "Wed", day: "Wednesday", kind: "Bootcamp", time: "6\u00a0AM" },
  { dow: "Thu", day: "Thursday", kind: "Bootcamp", time: "6\u00a0AM" },
  { dow: "Fri", day: "Friday", kind: "Bootcamp", time: "6\u00a0AM" },
  { dow: "Sat", day: "Saturday", kind: "Bootcamp", time: "8\u00a0AM" },
  {
    dow: "Sun",
    day: "Sunday",
    kind: "Recovery",
    time: "10:30\u00a0AM",
    note: "Choose 45 minutes of Mobility or Yoga Flow",
    recovery: true,
  },
];

// Tuesday workshops, 6 to 8 PM, in date order.
export const bootcampWorkshopTime = "6 to 8\u00a0PM";
export const bootcampWorkshops = [
  { iso: "2027-01-12", label: "Jan 12", title: "Building Healthy Habits" },
  { iso: "2027-01-19", label: "Jan 19", title: "Nutrition and Supplements" },
  { iso: "2027-01-26", label: "Jan 26", title: "Planning Your Workout Schedule" },
];

// The three weeks, each Monday to Sunday.
const WEEK_STARTS = [
  { n: 1, first: 11, range: "Jan 11 to 17" },
  { n: 2, first: 18, range: "Jan 18 to 24" },
  { n: 3, first: 25, range: "Jan 25 to 31" },
];

export const bootcampWeeks = WEEK_STARTS.map((w) => ({
  n: w.n,
  label: `Week ${w.n}`,
  range: w.range,
  days: DAY_PLAN.map((d, i) => {
    const date = w.first + i;
    const iso = `2027-01-${String(date).padStart(2, "0")}`;
    const workshop = bootcampWorkshops.find((x) => x.iso === iso) || null;
    return { ...d, iso, date, label: `Jan ${date}`, workshop };
  }),
}));

// "Class format" panel, in the graphic's order.
export const bootcampFormat = [
  { days: "Monday to Friday", time: "6\u00a0AM", text: "60\u2011minute session" },
  { days: "Saturday", time: "8\u00a0AM", text: "60\u2011minute session" },
  { days: "Sunday", time: "10:30\u00a0AM", text: "Recovery: choose 45 minutes of Mobility or Yoga Flow" },
];

// The buy-in, in the design's words: two parallel blocks, equal weight. The
// first carries the design's "Pay $250 to participate / buy in" line.
export const bootcampBuyIn = {
  outcomes: [
    {
      title: "Complete all 21 days",
      sub: "Pay $250 to participate /\u00a0buy\u00a0in",
      text: "Get your $250 back plus a 6\u2011month LSP Unlimited Membership.",
    },
    {
      title: "Don't complete all 21 days?",
      text: "You can still participate and be entered into a raffle for a 6\u2011month LSP membership valued at $750.",
    },
  ],
  members:
    "Anyone with an LSP membership can also book the bootcamp classes. The $250 buy\u2011in is what enters you in the challenge.",
  howTo: "At checkout we ask for the email on your LSP account, so we can add the bootcamp to your account for booking.",
};

// ------------------------------------------------------------- copy --
export const bootcampCopy = {
  lead: "A 21 day self care challenge at Mural Park, three weeks of morning bootcamp: Monday to Friday at 6\u00a0AM, Saturday at 8\u00a0AM, and Sunday recovery at 10:30\u00a0AM, with three Tuesday evening workshops.",
  promise: "Buy in for $250. Complete all 21 days and get your $250 back plus a 6\u2011month LSP Unlimited Membership.",
  cta: "Buy in for $250",
  seeSchedule: "See the schedule",
  before: "Starts Monday, January 11.",
  on: "On now through Sunday, January 31.",
  after: "LSP Bootcamp ran January 11 to 31, 2027. Thank you to everyone who showed up.",
};

// Share card lines (scripts/render-bootcamp-og.mjs).
export const bootcampCard = {
  title: "LSP Bootcamp",
  subtitle: "21 Day Self Care Challenge",
  dateBar: "Jan 11 to Jan 31, 2027",
  lines: ["Mon to Fri 6\u00a0AM · Sat 8\u00a0AM", "Sunday recovery · Tuesday workshops"],
  buyIn: "$250 buy\u2011in · Complete all 21 days, get it back",
  imageAlt:
    "LSP Bootcamp, 21 Day Self Care Challenge, January 11 to 31, 2027. Monday to Friday 6\u00a0AM, Saturday 8\u00a0AM, Sunday recovery and Tuesday workshops. $250 buy\u2011in, complete all 21 days and get it back. Near-black italic caps on a slanted amber tape and a forest green date bar, on white with the Latina Sweat Project X mark.",
};

// ------------------------------------------------------------ theme --
// The owner's Canva design, sampled by the coordinator from the design file
// (Dec 18, 2026). These are the ONLY place the colours live: every surface
// gets them as CSS custom properties through bootcampThemeStyle (set as a
// style attribute on each root), and scripts/render-bootcamp-og.mjs imports
// them. To change a colour, change it here, rebuild and re-run the og script.
// Contrast: ink on amber 10.4:1, white on green 13.9:1, ink on cell 15.2:1,
// ink on panel 15.6:1, green on ground 13.5:1 (all AA). Teal is 2.0:1 on the
// ground: fills and rules only, never text.
export const bootcampTheme = {
  white: "#FEFBFA", // page ground
  panel: "#EEE9EA", // light boxed sections
  green: "#10331D", // forest green: date bar, week blocks, workshops panel
  amber: "#FEB156", // slanted heading tapes, Sunday cells
  teal: "#6AC0C8", // secondary accent: underlines and rules, sparingly
  cell: "#E3E8E9", // weekday cells
  ink: "#121212", // type
};
export const bootcampThemeStyle = Object.entries({
  "--bc-white": bootcampTheme.white,
  "--bc-panel": bootcampTheme.panel,
  "--bc-green": bootcampTheme.green,
  "--bc-amber": bootcampTheme.amber,
  "--bc-teal": bootcampTheme.teal,
  "--bc-cell": bootcampTheme.cell,
  "--bc-ink": bootcampTheme.ink,
})
  .map(([k, v]) => `${k}:${v}`)
  .join(";");
// Fonts: Archivo 800 italic for the taped headings and the title (heavy
// italic grotesque), Montserrat 700/800 for caps labels and 500 for body.
export const bootcampFontsHref =
  "https://fonts.googleapis.com/css2?family=Archivo:ital,wght@1,800&family=Montserrat:wght@500;600;700;800&display=swap";

// ------------------------------------------------------- placements --
// Header band, homepage band, /events section, homepage carousel card and
// /links card. All step back after endsAt (end of Sun Jan 31, Central), at
// build time and in the browser (data-bc-until, src/lib/bootcampPlacement.js;
// the header band has its own inline script).
// HOW TO TURN ONE OFF BY HAND: set its flag to false.
export const showBootcampHeaderBand = true;
export const showBootcampHomeBand = true; // also the /events section
export const showBootcampCarouselCard = true;
export const showBootcampLinksCard = true;

export const bootcampPlacementCopy = {
  kicker: "Jan 11 to 31, 2027 · Mural Park",
  line: "Bootcamp Monday to Saturday mornings, Sunday recovery and three Tuesday workshops. Buy in for $250; complete all 21 days and get it back plus a 6\u2011month LSP Unlimited Membership.",
  cta: "See the bootcamp",
  // Homepage carousel card.
  dateLine: "Jan 11 to 31, 2027",
  carouselLine: "Three weeks of morning bootcamp, Sunday recovery and Tuesday workshops. $250 buy\u2011in, and you get it back when you complete all 21 days.",
  // /links (bilingual page: every visible string has an EN/ES pair).
  linksKicker: "Jan 11 to 31, 2027",
  linksKickerEs: "Del 11 al 31 de enero de 2027",
  linksLine: "Mon to Fri 6\u00a0AM, Sat 8\u00a0AM, Sunday recovery 10:30\u00a0AM, and three Tuesday workshops.",
  linksLineEs: "Lunes a viernes 6\u00a0AM, sábado 8\u00a0AM, recuperación el domingo 10:30\u00a0AM y tres talleres los martes.",
  linksBuyIn: "$250 buy\u2011in. Complete all 21 days and get it back plus 6 months of LSP Unlimited.",
  linksBuyInEs: "Inscripción de $250. Completa los 21 días y te la devolvemos, más 6 meses de LSP Unlimited.",
  ctaEs: "Ver el bootcamp",
};

// Header band wording by phase. `long` from 640 px, `short` on phones (the
// name always stays whole).
export function bootcampBandCopy(now = Date.now()) {
  const p = bootcampPhase(now);
  if (p === "before") return { long: "Jan 11 to 31 · $250 buy\u2011in", short: "Jan 11 to 31" };
  if (p === "on") return { long: "On now through Sunday, Jan 31", short: "On now" };
  return null;
}
export const bootcampBandAria = "LSP Bootcamp, 21 Day Self Care Challenge, January 11 to 31, 2027. See the schedule";

// "before" | "on" | "after".
export function bootcampPhase(now = Date.now()) {
  const t = now instanceof Date ? now.getTime() : Number(now);
  if (t < Date.parse(bootcamp.startsAt)) return "before";
  if (t <= Date.parse(bootcamp.endsAt)) return "on";
  return "after";
}

// True while placements should show (everything before the end).
export function bootcampPlacementsOn(now = Date.now()) {
  return bootcampPhase(now) !== "after";
}
