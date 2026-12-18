// Por Amor A Mi Pueblo, call for submissions: single source of truth for the
// /poramor page (src/pages/poramor.astro), its share card and email header
// card (scripts/render-poramor-og.mjs), the /events, /links and homepage
// carousel placements, and (by copy) the Apps Script web app that receives
// submissions. Binding brief: marketing/por-amor-a-mi-pueblo/BRIEF.md.
//
// Source of every fact: the curator's Google Form "Por Amor A Mi Pueblo -
// Submissions" (Jocelyn Vega), read Dec 17, 2026. Invent nothing: no exact
// exhibition hours, jury or selection criteria, number of artists, fees or
// any word suggesting no cost, delivery, installation or insurance details.
//
// Copy rules (owner): English first, no em-dashes, sentence case, no phone
// numbers, no weekday on December 19 or January 12.
//
// Dates changed by the owner on Dec 18, 2026: deadline January 2 to January 8,
// notification January 7 to January 12, and the January 11 readiness meeting
// is off. The Google Form may still show the old dates.
//
// Times are Central (Chicago). December to February is standard time, UTC-6.

export const porAmor = {
  name: "Por Amor A Mi Pueblo",
  kicker: "Latina artist showcase · Call for submissions",
  what: "Latina artist showcase",
  callLabel: "Call for submissions",
  pagePath: "poramor",
  pageTitle: "Por Amor A Mi Pueblo: call for submissions | The Latina Sweat Project",
  description:
    "All Latina Chicago artists are welcome to apply for Latina Sweat Project's first showcase of 2027, Por Amor A Mi Pueblo, on Saturday, February 13, 2027. Submit by January 8, 2027.",
  // The showcase itself. The time is not set yet ("to be announced").
  showcaseDateLabel: "Saturday, February 13, 2027",
  showcaseTimeLabel: "Time to be announced",
  showcaseDate: "2027-02-13",
  venue: "Latina Sweat Project",
  street: "924 W 19th Place, 4th Floor",
  city: "Chicago, IL 60608",
  mapUrl: "https://maps.google.com/?q=924+W+19th+Pl,+Chicago,+IL+60608",
  // Deadline.
  deadlineLabel: "Friday, January 8, 2027, 11:59 pm Central",
  deadlineShort: "January 8, 2027",
  deadlineDayLabel: "Friday, January 8, 2027",
  notifyLabel: "January 12, 2027",
  questionsEmail: "Jocelyn.Vega@Proton.me",
  questionsMailto: "mailto:jocelyn.vega@proton.me",
  curatorLine: "Curated by Jocelyn Vega with the Latina Sweat Project. Catalog by LOUD.",
};

// After this instant the form gives way to the closed note and every
// placement removes itself (build time and in the browser).
export const submissionsCloseAt = "2027-01-08T23:59:59-06:00";

// The one Q&A still ahead. Shown only until it ends.
export const porAmorQa = {
  dateLabel: "December 19, 4:30 to 6:30 pm",
  what: "Q&A, in person",
  place: "Latina Sweat Project, 924 W 19th Place, 4th Floor",
  endsAt: "2026-12-19T18:30:00-06:00",
};

// Key dates, in order. `qa` is dropped once porAmorQa.endsAt has passed.
export const porAmorDates = [
  { key: "qa", date: porAmorQa.dateLabel, text: `Q&A, in person at ${porAmorQa.place}.`, until: porAmorQa.endsAt },
  { key: "deadline", date: "Friday, January 8, 2027, 11:59 pm", text: "Submission deadline." },
  { key: "notify", date: "January 12, 2027", text: "If accepted, artists will be notified by email by this date." },
];
export const porAmorAcceptedHeading = "If you are accepted";
export const porAmorAcceptedDates = [
  { key: "setup", date: "End of January", text: "In-person mandatory showcase preparation set-up. The date will be announced at the end of January." },
  { key: "showcase", date: "Saturday, February 13, 2027", text: "The showcase, at Latina Sweat Project. Time to be announced." },
];
export const porAmorFurther =
  "Further instructions will be sent after the notification email about delivery, installation and the reception.";

// Page copy (the curator's words, lightly cleaned).
export const porAmorCopy = {
  start: "Start your submission",
  call: [
    "All Latina Chicago artists are welcome to apply for Latina Sweat Project's first showcase of 2027, Por Amor A Mi Pueblo, on Saturday, February 13, 2027. Emerging artists are especially encouraged to apply.",
    "Honoring love and community, this showcase invites Latina artists to share their vision, hopes and memories por amor a mi pueblo. It is open to all art forms told from our hearts, families, communities, ancestral roots, and everything between nuestros corazones. All artists and art mediums are encouraged to apply and tell their story desde el corazón.",
    "This is a one-day showcase, open to the whole community and families, to celebrate amor a mi pueblo during Valentine's Day weekend.",
  ],
  whoHeading: "Who can apply",
  who: [
    "We encourage all Latina artists who were born in Chicago, attend school in Chicago, or live in surrounding communities such as Chicago Ridge, Cicero, Joliet and beyond to apply. If this is your first artist showcase, we are rooting for you to apply and take that step into the journey.",
  ],
  datesHeading: "Key dates",
  submitHeading: "What to submit",
  submit: [
    "Artwork in any medium, existing or newly created, that aligns with the exhibition theme. For example: paint, drawing, stone or wood, sculpture, printmaking, photography, textile, ceramics, mixed media and more.",
    "Work must be original and created by you. No AI-generated images.",
    "Up to two images of artwork (JPEG or PNG, high resolution). A submission can be made up of two pieces at most (for example: photos of a set of ceramics, or a whole display).",
    "For each piece: title, year, medium, dimensions (inches, H x W x D), and a sale price or Not For Sale (NFS). Artists keep 100% of sales.",
    "An artist statement (100 to 250 words) that includes how your submission connects to the exhibition theme.",
    "An artist bio (75 to 100 words).",
    "One headshot, for marketing.",
    "Your name as you would like it to appear, pronouns, email and phone.",
  ],
  catalogHeading: "The catalog",
  // {link} is replaced by the publication link.
  catalog:
    "Selected artists can have their art archived in a printed and online catalog, thanks to the team at Latinos Organizing for Understanding and Development (LOUD). It is completely optional, and you can opt out. Take your time with your artist bio, artist statement and titles: they are what gets printed. See the most recent publication, {link}.",
  catalogExampleTitle: "Las Curanderas: From Ashes, We Rise",
  catalogExampleUrl: "https://issuu.com/karengutfreund/docs/las_curanderas_from_ashes_we_rise",
  curatorsHeading: "The curators",
  curators: [
    {
      name: "Jocelyn Vega",
      text: "is a future ancestor moving towards possibilities to make her temporary time on Earth meaningful with communities today and future generations tomorrow.",
    },
    {
      name: "Latinos Organizing for Understanding and Development (LOUD)",
      text: "is a statewide initiative focused on promoting collaboration between Latino arts and service organizations, artists, and the communities in which they operate.",
      link: { label: "loudwisconsin.org", url: "https://www.loudwisconsin.org/" },
    },
  ],
  formHeading: "Your submission",
  formIntro: "One page, four parts. Everything is required unless it says optional.",
  draftNote:
    "Your written answers are saved on this device as you go. Images are not, so if you come back later you will need to pick them again.",
  sendLabel: "Send my submission",
  keepOpen: "Please keep this page open until it's done. Large images on a phone connection can take a minute.",
  fallback: "Having trouble uploading? You can also submit with the Google Form version.",
  fallbackLink: "Google Form version",
  questionsLine: "Questions? Email {email}.",
  closedNote:
    "Submissions closed on January 8, 2027. If accepted, artists will be notified by email by January 12, 2027.",
  // Thank-you screen. {first} and {email} are filled in by the page.
  thanks: "Thank you for your submission, {first}.",
  thanksNotify: "If accepted, artists will be notified by email by January 12, 2027.",
  thanksFurther: porAmorFurther,
  thanksConfirmation: "We sent a confirmation to {email}.",
};

// Share card and email header card lines (scripts/render-poramor-og.mjs).
export const porAmorCard = {
  title: "Por Amor A Mi Pueblo",
  what: "Latina artist showcase",
  line: "Call for submissions · Submit by January 8, 2027",
  imageAlt:
    "Por Amor A Mi Pueblo, Latina artist showcase. Call for submissions, submit by January 8, 2027. Set as a gallery wall label in deep red on warm white, with the Latina Sweat Project X mark.",
};

// The form. Labels mirror the curator's Google Form question for question.
export const maxImageBytes = 20 * 1024 * 1024; // 20 MB per image
export const maxImageLabel = "20 MB";
export const imageTypes = ["image/jpeg", "image/png"];
export const wordRanges = {
  bio: { min: 75, max: 100 },
  statement: { min: 100, max: 250 },
};

export const porAmorFields = {
  parts: {
    you: "About you",
    words: "Your words",
    work: "Your work",
    send: "Before you send",
  },
  name: "Name as you would like it to appear for the showcase",
  pronouns: "Pronouns",
  email: "Email",
  phone: "Phone",
  bio: "Artist bio (75 to 100 words)",
  statement: "Artist statement (100 to 250 words)",
  statementHint: "Include how your submission connects to the exhibition theme.",
  headshot: "Headshot (one image, for marketing)",
  piece: {
    title: "Title",
    titleHint: "Artwork may be existing or newly created, but must align with the exhibition theme.",
    year: "Year",
    medium: "Medium",
    dimensions: "Dimensions (inches, H x W x D)",
    price: "Sale price or Not for Sale (NFS)",
    image: "image (JPEG or PNG, high resolution)",
  },
  addSecond: "Add a second piece",
  removeSecond: "Remove second piece",
  catalog: "Would you like to be included in the showcase catalog?",
  catalogExample: "See an example",
  catalogOptions: ["Yes", "No"],
  confirmOriginal:
    "I confirm that these images were created by me and not created with the use of Artificial Intelligence software.",
  confirmPermission:
    "By submitting, I understand that I am granting permission for images of work to be used for exhibition promotion with full credit.",
};

// Site to Apps Script web app. While `endpoint` starts with "REPLACE_" the
// page sends NOTHING: it logs the payload (file data left out) and plays the
// whole flow with short fake delays so the UI can be reviewed. Protocol:
// BRIEF.md, "Protocol"; a local test server is
// marketing/por-amor-a-mi-pueblo/mock-endpoint.mjs.
export const porAmorForm = {
  endpoint: "https://script.google.com/macros/s/AKfycbx2QyY6VO2sgbM_1nXZQeof5r2XFv7ZgWkrOAPKmOEZy0I1nDXKx18CdQ0_6ZrN6PL9Zw/exec",
  protocolVersion: 1,
  // localStorage keys
  draftKey: "lsp_poramor_draft",
  endpointOverrideKey: "lsp_poramor_endpoint", // localhost / 127.0.0.1 only
  // The curator's Google Form, the fallback for anyone who has trouble
  // uploading. Never edit it or send test data to it.
  googleFormUrl:
    "https://docs.google.com/forms/d/e/1FAIpQLSf9_yPM397tRivaPwYXlDxTzVflv8IUfGXBvagV_Hf35s6GrQ/viewform",
  googleFormEditId: "1XD1AarO9rhU7qOLMLz3PyuQMQEruDL_aBBg5j9VJbT4",
  minSubmitMs: 3000,
};

// While the Apps Script sends the themed auto-reply, the thank-you screen
// says "We sent a confirmation to {email}." Set to false if the script's
// email is ever turned off.
export const confirmationEmail = true;

// Placements (/events featured section, /links card, homepage carousel
// card). Each removes itself at submissionsCloseAt. Toggles by hand:
export const showPorAmorEvents = true;
export const showPorAmorLinksCard = true;
export const showPorAmorCarouselCard = true;

export const porAmorPlacementCopy = {
  kicker: "Latina artist showcase · Call for submissions",
  kickerEs: "Exhibición de artistas latinas · Convocatoria",
  line: "All Latina Chicago artists are welcome to apply. Emerging artists are especially encouraged.",
  lineEs: "Todas las artistas latinas de Chicago están invitadas a participar. Animamos en especial a las artistas emergentes.",
  deadline: "Submit by January 8, 2027",
  deadlineEs: "Envía tu obra antes del 8 de enero de 2027",
  showcase: "Showcase Saturday, February 13, 2027",
  showcaseEs: "Exhibición el sábado 13 de febrero de 2027",
  cta: "Start your submission",
  ctaEs: "Empieza tu solicitud",
  // Homepage carousel card.
  dateLine: "Submit by Jan 8, 2027",
  carouselLine: "Latina artist showcase on Saturday, February 13, 2027. Call for submissions.",
};

// True while submissions are open at `now` (ms).
export function porAmorOpen(now = Date.now()) {
  return now < Date.parse(submissionsCloseAt);
}
