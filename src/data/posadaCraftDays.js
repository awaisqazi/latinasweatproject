// Posada Craft Days: single source of truth for the /posada page
// (src/pages/posada.astro) and its share card (scripts/render-posada-og.mjs).
// The confirmation email script in marketing/posada-craft-days/ keeps its own
// copy of the days (Apps Script cannot import this file); its build checks
// that copy against this one.
//
// Facts come from two places only:
//   1. LSP's own save-the-date post (instagram.com/p/Df5crFGIVeH, Nov 19 2026):
//      "Community Grand Opening · LSP Posadas · Saturday, December 19",
//      location tag Mural Park.
//   2. Fez's brief for the volunteer form (Nov 19 2026): the five craft days,
//      the four one-hour shifts, and the Bulls ticket raffle on the first two.
//   3. Fez's event copy (Nov 23 2026; on Nov 25 Fez set the name back to
//      "LSP Posadas"): the event is "LSP Posadas",
//      the LSP Grand Opening & Community Fundraiser, Saturday December 19,
//      6 to 9 pm, Mural Park; music, food, Loteria, festive activities,
//      raffles; raising $10,000 toward a permanent home for LSP in 2027; free
//      tickets on Zeffy with a $10 suggested donation.
//   4. The team's Canva signage deck "LSP Posada Signage" and their Excel
//      tracker (Dec 18 2026): the run of show, food and drinks, installations,
//      day-of purchases and the confirmed raffle prizes (posadaRunOfShow and
//      the exports after it). Held back on purpose (owner's call): any
//      alcohol, budget or donor details, prize dollar values, unconfirmed or
//      requested prizes, tamale flavors, Mariachi.
// Do not add details that are not in one of those sources.
//
// All dates are 2026 and Central Standard Time (UTC-6).

export const posadaEvent = {
  // Fez, Nov 25 2026: "rename to LSP Posadas across all of the surfaces"
  // (Nov 23 to 25 it was "Una Posada, Un Hogar").
  name: "LSP Posadas",
  kicker: "LSP Grand Opening & Community Fundraiser",
  dateISO: "2026-12-19",
  dateLabel: "Saturday, December 19",
  timeLabel: "6 to 9 pm",
  start: "2026-12-19T18:00:00-06:00",
  end: "2026-12-19T21:00:00-06:00",
  venue: "Mural Park",
  // Free tickets, pay what you can, $10 suggested (Zeffy, Latina Sweat Cares,
  // created Nov 23 2026).
  ticketUrl: "https://www.zeffy.com/en-US/ticketing/una-posada-un-hogar",
  goal: 10000,
  instagramUrl: "https://www.instagram.com/p/Df5crFGIVeH/",
  // The team's save-the-date graphic, used whole.
  art: "images/posada/lsp-posadas-save-the-date.jpg",
  artAlt:
    "Save the date. Community Grand Opening, LSP Posadas, Saturday, December 19.",
  // Calendar file for December 19, 6 to 9 pm (public/posada/cal/). The name
  // is kept: confirmation emails already sent link to it.
  calendarFile: "posada/cal/lsp-posadas-2026-12-19.ics",
  // Address used in the calendar entries (no floor: the floor is confirmed
  // for the craft days only).
  calendarLocation: "Mural Park, 924 W 19th Place, Chicago, IL 60608",
};

// Confirmed by Fez on Nov 19 2026: craft days happen at the studio. To change
// the place, edit it here and in
// marketing/posada-craft-days/PosadaConfirm.template.gs.
export const craftDaysPlace = {
  name: "Mural Park",
  street: "924 W 19th Place",
  floor: "4th floor",
  cityLine: "Chicago, IL 60608",
  mapUrl: "https://maps.google.com/?q=924+W+19th+Pl,+Chicago,+IL+60608",
};

// Slot VALUES are the Google Form option labels: they must match the form
// exactly or Google drops the answer. `short` is what the page shows.
export const craftSlots = [
  { value: "4:30pm-5:30pm", short: "4:30 to 5:30", startMin: 990, endMin: 1050 },
  { value: "5:30pm-6:30pm", short: "5:30 to 6:30", startMin: 1050, endMin: 1110 },
  { value: "6:30pm-7:30pm", short: "6:30 to 7:30", startMin: 1110, endMin: 1170 },
  { value: "7:30pm-8:30pm", short: "7:30 to 8:30", startMin: 1170, endMin: 1230 },
];
export const craftHours = "4:30 to 8:30 pm";

// `label` is the Google Form question title and the response-sheet header.
// `end` is the moment the day's last shift ends: the page hides the day then.
export const craftDays = [
  {
    key: "tue1124",
    label: "Tuesday 11/24",
    long: "Tuesday, November 24",
    weekday: "Tuesday",
    monthShort: "Nov",
    dayNum: 24,
    date: "2026-11-24",
    end: "2026-11-24T20:30:00-06:00",
    raffle: true,
  },
  {
    key: "wed1125",
    label: "Wednesday 11/25",
    long: "Wednesday, November 25",
    weekday: "Wednesday",
    monthShort: "Nov",
    dayNum: 25,
    date: "2026-11-25",
    end: "2026-11-25T20:30:00-06:00",
    raffle: true,
  },
  {
    key: "thu1203",
    label: "Thursday 12/3",
    long: "Thursday, December 3",
    weekday: "Thursday",
    monthShort: "Dec",
    dayNum: 3,
    date: "2026-12-03",
    end: "2026-12-03T20:30:00-06:00",
    raffle: false,
  },
  {
    key: "thu1210",
    label: "Thursday 12/10",
    long: "Thursday, December 10",
    weekday: "Thursday",
    monthShort: "Dec",
    dayNum: 10,
    date: "2026-12-10",
    end: "2026-12-10T20:30:00-06:00",
    raffle: false,
  },
  {
    key: "thu1217",
    label: "Thursday 12/17",
    long: "Thursday, December 17",
    weekday: "Thursday",
    monthShort: "Dec",
    dayNum: 17,
    date: "2026-12-17",
    end: "2026-12-17T20:30:00-06:00",
    raffle: false,
  },
];

// The raffle (Fez, Nov 19 2026): show up to a shift on 11/24 or 11/25; at the
// end of every hour, Bulls tickets for Saturday, November 28 are raffled off.
// The note hides itself once the Wednesday shifts are over.
export const craftRaffle = {
  title: "Bulls tickets raffle",
  line: "Show up for a shift on Tuesday 11/24 or Wednesday 11/25. At the end of every hour, we raffle off Bulls tickets for Saturday, November 28.",
  endsAt: "2026-11-25T20:30:00-06:00",
};

// Hidden Google Form (Collab@ account). Entry ids are filled in once the form
// exists; a structural edit to the form (deleting or recreating a question)
// changes them and silently breaks the page.
export const craftForm = {
  actionUrl:
    "https://docs.google.com/forms/d/e/1FAIpQLSe0L3eicTEnwsb7OcsFBXts14Ly2szkmezFbyfOXyF9RAyghg/formResponse",
  entryIds: {
    fullName: "entry.910122558",
    email: "entry.29587905",
    phone: "entry.803680226",
    tue1124: "entry.1098672503",
    wed1125: "entry.1593288423",
    thu1203: "entry.471831560",
    thu1210: "entry.303897094",
    thu1217: "entry.1043285516",
    notes: "entry.307505778",
  },
};

export const craftContactEmail = "collab@latinasweatproject.com";

// ------------------------------------------ "The dates we circled in 2026" --
// The year section of /posada (added Dec 17 2026). Source: the LSP Posadas
// invitation newsletter the owner sent on Dec 16 2026
// (marketing/posada-invite-newsletter/copy.json): names, text and links are
// that issue's words, alt text is its alt minus the leading
// "<Month> <day>, circled: <Name>. ". Never link /givingtuesday from here.
// Photos: the newsletter's exact crops (faces checked there), exported by
// scripts/build-posada-year-photos.mjs to public/images/posada/year/<key>-*;
// `w`/`h` are the size of <key>-1280.* (graduation's source is 1024 wide).
// A moment with `figure` instead of a photo shows that figure in handwriting.
export const posadaYearHeading = "The dates we circled in 2026";
export const posadaYearIntro =
  "2026 was a big year for all of us. We celebrated our teacher training graduates, held our first Sweat Fest, said goodbye to Morgan Street Studio and opened the doors at Mural Park.";
export const posadaYear2026 = [
  {
    key: "graduation",
    month: "August",
    day: 7,
    name: "Graduation",
    text: "We honored our 2025 and 2026 yoga teacher training cohorts on one candlelit Friday. That brings us to 100 certifications delivered.",
    link: "See the night",
    path: "/graduation",
    photo: { w: 1024, h: 412 },
    alt: "The 2025 and 2026 yoga teacher training cohorts pose in two rows in the studio, holding their framed certificates and smiling.",
  },
  {
    key: "sweatfest",
    month: "August",
    day: 22,
    name: "Sweat Fest",
    text: "Our first Sweat Fest: a sunrise 5K, classes all day on two stages, and the Pachanga at night, at 18th and Peoria in Pilsen.",
    link: "See the day in photos",
    path: "/sweatfest",
    photo: { w: 1280, h: 594 },
    alt: "A smiling group, most in matching grey Sweat Fest shirts, stands behind the welcome table and its Sweat Fest banner, on a sunny street in Pilsen.",
  },
  {
    key: "gala",
    month: "September",
    day: 25,
    name: "Annual Gala",
    text: "We gathered at the Museum of Contemporary Art Chicago for our Annual Gala. The same day, ABC7's Windy City Weekend featured LSP.",
    link: "See the night",
    path: "/gala",
    photo: { w: 1280, h: 624 },
    alt: "Guests seated at dinner at the Museum of Contemporary Art Chicago, facing a speaker at the MCA Chicago podium under golden lanterns.",
  },
  {
    key: "ddlm",
    month: "October",
    day: 31,
    name: "Día de los Muertos",
    text: "Two days at La Villita Park, October 31 and November 1. Thank you for remembering with us.",
    link: "See the photos",
    path: "/diadelosmuertos",
    photo: { w: 1280, h: 853 },
    alt: "Five catrinas in flower crowns and face paint stand in the tent at La Villita Park, with the ofrendas, marigolds and papel picado behind them.",
  },
  {
    key: "muralpark",
    month: "November",
    day: 15,
    name: "Mural Park",
    text: "After pop-up classes across Pilsen and Back of the Yards in October, we cut the ribbon at Mural Park on November 15. Doors opened the next morning, with two studios and classes every day. Thank you to every Move Crew volunteer who helped get the space ready.",
    link: "See the ribbon cutting",
    path: "/ribboncutting",
    photo: { w: 1280, h: 675 },
    alt: "Seven people smile behind a large LSP X sign in the timber-beamed loft at Mural Park on the night of the ribbon cutting.",
  },
  {
    key: "innovation",
    month: "November",
    day: 17,
    name: "Chicago Innovation Awards",
    text: "We won a Chicago Neighborhood Award at the 2026 Chicago Innovation Awards, for our 200 Hour Yoga Teacher Training. This win belongs to all of us.",
    link: null,
    path: null,
    photo: { w: 1280, h: 931 },
    alt: "Seven people smile on stage with the award, beside the blue Chicago Innovation Awards podium.",
  },
  {
    key: "givingtuesday",
    month: "December",
    day: 1,
    name: "LSP Giving Tuesday",
    text: "Together we raised $15,365 in 335 gifts, more than our $15,000 goal. Thank you.",
    link: null,
    path: null,
    photo: null,
    figure: "$15,365",
  },
];

// ----------------------------------------------- the night itself (Dec 18) --
// Source: the team's signage deck "LSP Posada Signage" and their tracker,
// read Dec 18 2026. Shown on /posada after #evening (#program, #onthenight),
// hidden after posadaEvent.end. In time order.
export const posadaRunOfShow = [
  { from: "6:00", to: "6:45 pm", what: "DJ ALX CRTZ" },
  { from: "6:45", to: "7:15 pm", what: "Trumpet Papi performance" },
  { from: "7:15", to: "7:30 pm", what: "LSP remarks and community ribbon cutting" },
  { from: "7:30", to: "8:30 pm", what: "Banda El Pueblo" },
  { from: "8:30", to: "9:00 pm", what: "DJ ALX CRTZ" },
];

export const posadaFood = [
  "Charcuterie",
  "Fruit",
  "Tacos La Guaracha",
  "Tamales",
  "Ponche",
  "Hot chocolate",
  "Coffee",
];

export const posadaInstallations = [
  "Piñata making",
  "Luchador mask making",
  "Lotería",
  "360 photo booth",
  "Mexican Made new collection shopping",
  "Bears game projection",
];

// Paid on the night, each on its own Zeffy page; guests show their
// confirmation to a volunteer. A link shows only when `url` is set; the
// prices show either way. TO ADD A LINK: paste the Zeffy URL into that
// item's `url` (one line each).
export const posadaDayOf = {
  food: {
    title: "Food and drink tickets",
    price: "$2 a ticket",
    items: [
      { name: "Tamales", tickets: 1 },
      { name: "Water", tickets: 1 },
      { name: "Soda", tickets: 1 },
      { name: "Ponche", tickets: 3 },
    ],
    cta: "Buy food and drink tickets",
    url: "https://www.zeffy.com/en-US/ticketing/lsp-posadas-food-and-drinks",
  },
  tacos: {
    title: "Tacos La Guaracha special",
    price: "$12",
    line: "3 tacos and a drink",
    instagram: { handle: "@tacoslaguaracha", url: "https://www.instagram.com/tacoslaguaracha/" },
    cta: "Buy the taco special",
    url: "https://www.zeffy.com/en-US/ticketing/lsp-posadas-taco-special",
  },
  raffle: {
    title: "Raffle",
    cta: "Buy raffle tickets",
    url: "https://www.zeffy.com/en-US/ticketing/lsp-posadas-raffle",
    // No prize values on purpose (the two sources disagree).
    tiers: [
      {
        name: "Everyday Favorites",
        color: "Blue tickets",
        prices: ["1 for $5", "3 for $10", "7 for $20", "12 for $30"],
        prizes: [
          "For the Coffee Lover: gift cards to La Malinche, Back of the Yards Coffee and The Stockyard Coffeehouse",
          "A Lotería Deluxe set",
          "A floral arrangement from L'amour Flowerss",
          "A Shuffleboard Club Chicago gift card",
          "An LSP private class: a private sculpt or mat Pilates class at Mural Park, to claim by March 2027",
        ],
      },
      {
        name: "Chicago Experience",
        color: "Yellow tickets",
        prices: ["1 for $10", "3 for $25", "7 for $45", "12 for $55"],
        prizes: [
          "A Costco gift card",
          "Skydeck Chicago admission",
          "A private atole-making class with Chef Obdulia of Casa Lara Alimentos, for you and up to 10 friends, hosted at LSP",
          "An LSP 6-month membership",
        ],
      },
    ],
  },
  activations: {
    title: "Activations",
    line: "Piñata making, luchador mask making and Lotería, by donation.",
    cta: "Give for an activation",
    url: "https://www.zeffy.com/en-US/donation-form/lsp-posadas-activations",
  },
};

// ------------------------------------------- homepage + /links placements --
// Added Nov 19 2026. The homepage band (PosadaHomeBand.astro, right after the
// Giving Tuesday band) and the /links card + story bubble
// (PosadaLinksCard.astro, second card) switch by themselves, at build time
// AND in the browser:
//   until the last craft day ends (Thu 12/17, 8:30 pm)  "volunteer": Posada
//       Craft Days, the next craft day, Pick your hours -> /posada#signup
//       (the raffle note shows until craftRaffle.endsAt)
//   from then to the end of Sat 12/19 (Chicago)         "save-the-date": the
//       event and its ticket button only
// Both phases lead with the event (LSP Posadas) and its free-ticket
// button (posadaEvent.ticketUrl); the craft days sit under it while open.
//   after that                                          nothing
// HOW TO TURN THEM OFF BY HAND: set showPosadaHomeBand (homepage) and/or
// showPosadaLinksCard (/links card and its bubble) to false. To end them on
// another day, change posadaPlacementsUntil.
export const showPosadaHomeBand = true;
export const showPosadaLinksCard = true;
export const posadaPlacementsUntil = "2026-12-20T00:00:00-06:00";

// "volunteer" | "save-the-date" | "off" (the toggles are applied by the components).
export function posadaPlacementPhase(now = Date.now()) {
  const t = now instanceof Date ? now.getTime() : Number(now);
  if (t >= Date.parse(posadaPlacementsUntil)) return "off";
  const last = craftDays[craftDays.length - 1];
  return t < Date.parse(last.end) ? "volunteer" : "save-the-date";
}

// The first craft day whose last shift has not ended yet, or null.
export function nextCraftDay(now = Date.now()) {
  const t = now instanceof Date ? now.getTime() : Number(now);
  return craftDays.find((d) => t < Date.parse(d.end)) ?? null;
}

// ------------------------------------- site-wide band, /events, carousel --
// Added Dec 17 2026 (the owner asked for the event on every surface):
//   - PosadaHeaderBand.astro: the site-wide band above the nav (Header.astro
//     skips it on /posada, tool pages and while the outage banner is on).
//     On until posadaEvent.end (Dec 19, 9 pm), "Tonight" on the day itself.
//     Toggle: showPosadaHeaderBand.
//   - /events: PosadaHomeBand.astro as the top featured section
//     (#lsp-posadas), and PosadaCarouselCard.astro as the first card of the
//     homepage "Events at LSP" carousel. Both share showPosadaHomeBand and
//     posadaPlacementsUntil with the homepage band.
export const showPosadaHeaderBand = true;

// "Saturday, December 19" -> its pieces, so no date is typed twice.
const [posadaWeekday, posadaMonthDay] = posadaEvent.dateLabel.split(", ");
const [posadaMonth, posadaDay] = posadaMonthDay.split(" ");

// "Sat, Dec 19"
export const posadaDateShort = `${posadaWeekday.slice(0, 3)}, ${posadaMonth.slice(0, 3)} ${posadaDay}`;

export const posadaHeaderBandCopy = {
  name: posadaEvent.name,
  kicker: posadaEvent.kicker,
  dateLong: `${posadaWeekday}, ${posadaMonth}`, // then the circled day
  dateShort: `${posadaWeekday.slice(0, 3)}, ${posadaMonth.slice(0, 3)}`,
  day: posadaDay,
  tonight: "Tonight",
  time: posadaEvent.timeLabel,
  place: `at ${posadaEvent.venue}`,
  go: "About the evening",
  ariaLabel: `${posadaEvent.name}, ${posadaWeekday} ${posadaMonth} ${posadaDay}, ${posadaEvent.timeLabel} at ${posadaEvent.venue}. About the evening`,
};

// The homepage "Events at LSP" carousel card.
export const posadaCarouselCopy = {
  dateLine: `${posadaDateShort} · ${posadaEvent.timeLabel}`,
  line: `${posadaEvent.kicker} at ${posadaEvent.venue}: live music, tamales and tacos, piñata making, Lotería and raffles.`,
  ticket: "Get your ticket",
  imageAlt: `${posadaEvent.name}, LSP Grand Opening and Community Fundraiser, ${posadaEvent.dateLabel}, ${posadaEvent.timeLabel} at ${posadaEvent.venue}`,
  image: "images/posada/lsp-posadas-og.jpg",
};

// Spanish for the /links toggle (keyed like craftDays). Proper names stay:
// LSP Posadas, Posada Craft Days, Community Grand Opening, Mural Park.
export const craftDaysEs = {
  tue1124: { short: "Mar", long: "martes 24 de noviembre" },
  wed1125: { short: "Mié", long: "miércoles 25 de noviembre" },
  thu1203: { short: "Jue", long: "jueves 3 de diciembre" },
  thu1210: { short: "Jue", long: "jueves 10 de diciembre" },
  thu1217: { short: "Jue", long: "jueves 17 de diciembre" },
};
export const posadaPlacementCopy = {
  event:
    "LSP Grand Opening & Community Fundraiser. Saturday, December 19, 6 to 9 pm at Mural Park: live music, tamales and tacos, piñata making, Lotería and raffles.",
  eventEs:
    "LSP Grand Opening & Community Fundraiser. Sábado 19 de diciembre, de 6 a 9 pm, en Mural Park: música en vivo, tamales y tacos, taller de piñatas, Lotería y rifas.",
  goal: "We're raising $10,000 toward a permanent home for Latina Sweat Project in 2027. Free tickets, $10 suggested donation.",
  goalEs:
    "Estamos recaudando $10,000 para un hogar permanente para Latina Sweat Project en 2027. Boletos gratis, donación sugerida de $10.",
  ticket: "Get your free ticket",
  ticketEs: "Reserva tu boleto gratis",
  craftTitle: "Posada Craft Days",
  intro: "Help us get ready. Come craft with us: pick a day, pick an hour.",
  introEs: "Ayúdanos a prepararnos. Ven a hacer manualidades con nosotros: elige un día y una hora.",
  next: "Next craft day:",
  nextEs: "Próximo día:",
  today: "Craft day today:",
  todayEs: "Hoy hay manualidades:",
  hoursEs: "de 4:30 a 8:30 pm",
  shifts: "One-hour shifts at Mural Park, 924 W 19th Place, 4th floor.",
  shiftsEs: "Turnos de una hora en Mural Park, 924 W 19th Place, 4.º piso.",
  raffleTitleEs: "Rifa de boletos de los Bulls",
  raffleLineEs:
    "Ven a un turno el martes 24 o el miércoles 25 de noviembre. Al final de cada hora rifamos boletos de los Bulls para el sábado 28 de noviembre.",
  cta: "Pick your hours",
  ctaEs: "Elige tus horas",
  calendar: "Add December 19 to your calendar",
  calendarEs: "Agenda el 19 de diciembre",
  // Text link to the /posada event page, beside the calendar link (Dec 17 2026).
  about: "About the evening",
  aboutEs: "Sobre la noche",
  dayEs: "Sáb",
  november: "November",
  novemberEs: "noviembre",
  december: "December",
  decemberEs: "diciembre",
  bubble: "Posadas",
  // Volunteers for the night itself (/posada/volunteer; added Dec 16 2026).
  // Facts from src/data/posadaVolunteer.js (the team's volunteer form).
  // Shown in both phases until volunteerClosesAt (Dec 19, 10 pm).
  volunteerTitle: "Volunteer on the night",
  volunteerTitleEs: "Voluntariado esa noche",
  volunteerLine:
    "One-hour shifts from 5 to 10 pm on Saturday, December 19: set up, the event, clean up.",
  volunteerLineEs:
    "Turnos de una hora de 5 a 10 pm el sábado 19 de diciembre: montaje, el evento y limpieza.",
  volunteerCta: "Sign up for a shift",
  volunteerCtaEs: "Elige tu turno",
};
