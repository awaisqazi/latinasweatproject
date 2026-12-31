// LSP merch drop teaser, "Mexican Made.": single source of truth for the
// /shop teaser page (src/pages/shop.astro), the site-wide header band
// (MerchDropHeaderBand.astro), the homepage band (MerchDropHomeBand.astro),
// the /links card (MerchDropLinksCard.astro), the footer link
// (Footer.astro) and the share card (scripts/render-shop-og.mjs).
//
// Source of every word, photo and color: marketing/merch-drop-2026-12/
// BRIEF.md (Fez, Dec 18 2026: "add a merch drop teaser across the website,
// shop coming soon"). Do not add what the brief does not say: no drop date,
// no prices, no sizes, no fabric or fit words (except "waffle knit"), no
// quantities, no "limited", no sign-up, no pre-order, no countdown. "Made"
// on these garments is about people and roots: never write anything that
// says the clothes are manufactured in Mexico.
//
// Photos: the AI-enhanced ecommerce flat lays (output/merch-drop-dec18/) and
// the real modeled shoot (ACS_00xx.JPG). NEVER the AI-generated on-model
// images in output/merch-drop-dec18/On-model/. Alt text describes the
// garment and the pose only, never who is pictured.
// The web copies are built by scripts/prepare-merch-drop-photos.mjs into
// public/images/merch/mexican-made/.

// ------------------------------------------------------------- toggles --
// No end date: the homepage band and the /links card stay until these are set
// to false. The site-wide header band came off Dec 30, 2026 (owner); /shop is
// in the menu as "Merch" instead.
export const showMerchDropHeaderBand = false;
export const showMerchDropHomeBand = true;
export const showMerchDropLinksCard = true;

// When the shop opens, set this to its URL (for example a Zeffy or MarianaTek
// store link). Every status label then reads "Shop now" and links there;
// while it is null every surface reads "Shop coming soon".
export const shopUrl = null;

// In-person sales (Fez, Dec 19 2026): the Zeffy checkout used at the merch
// table. Pay there, show the confirmation, pick size and color at the table.
// latinasweatproject.com/merch (src/pages/merch.astro) redirects here. It is
// NOT the online shop: the site's surfaces do not link to it.
export const merchCheckoutUrl =
  "https://www.zeffy.com/en-US/ticketing/lsp-merch-mexican-made";

export const merchDrop = {
  pagePath: "shop",
  instagramUrl: "https://www.instagram.com/latinasweatproject/",
  photoDir: "images/merch/mexican-made",
};

// ---------------------------------------------------------------- copy --
// The brief's copy deck, verbatim. English leads; Spanish is one short
// accent (/shop) or the /links card's pairs.
export const merchDropCopy = {
  name: "Mexican Made.",
  line: "New merch from The Latina Sweat Project.",
  shortLine: "New LSP merch",
  // Fez, Dec 19 2026: "sales are in person only for now". While shopUrl is
  // null every surface says so next to the coming-soon status.
  inPerson: "In person at the studio for now.",
  inPersonLabel: "In person at the studio", // header band and /links card
  inPersonLabelEs: "En persona en el estudio",
  status: "Online shop coming soon.",
  statusLabel: "Shop coming soon", // as a label or button: no period
  spanish: "Muy pronto.",
  cta: "See the drop",
  lookHeading: "The first look",
  piecesHeading: "The pieces",
  instagramLine: "Follow @latinasweatproject on Instagram for updates.",
  instagramHandle: "@latinasweatproject",
  // Only once shopUrl is set.
  openLabel: "Shop now",
  statePrints:
    "Durango Made. · Guerrero Made. · Michoacán Made. · Nuevo León Made. · Jalisco Made. · Aguascalientes Made.",
  // /links card, Spanish side.
  shortLineEs: "Nueva merch de LSP",
  statusLabelEs: "Tienda muy pronto",
  ctaEs: "Ver la colección",
  openLabelEs: "Comprar ahora",
  pageTitle: "Mexican Made. · New LSP merch · The Latina Sweat Project",
  pageDescription:
    "Mexican Made. New merch from The Latina Sweat Project. In person at the studio for now. Online shop coming soon.",
  ogAlt:
    "Mexican Made. New LSP merch, shop coming soon, with a photo of the red Durango Made. long sleeve and green joggers.",
};

// The status every surface shows: "Shop coming soon" until shopUrl is set,
// then "Shop now" with the link.
export function merchDropStatus() {
  return shopUrl
    ? { open: true, label: merchDropCopy.openLabel, labelEs: merchDropCopy.openLabelEs, href: shopUrl }
    : { open: false, label: merchDropCopy.statusLabel, labelEs: merchDropCopy.statusLabelEs, href: null };
}

// ------------------------------------------------------------- palette --
// Sampled from the product (brief). One ink color per surface: cream words
// on cranberry, or ink words on paper. `paper` is the flat lays' own
// studio-paper ground as sampled from the corners of the webps (they range
// #f1f0ec to #f5f1f0), so the garments float on the page with no seam.
export const merchDropPalette = {
  cranberry: "#8E161F",
  green: "#4E5244",
  cream: "#E5DCD3",
  paper: "#F3F1ED",
  ink: "#2B2422",
};

// ------------------------------------------------------ modeled shots --
// The real shoot, in lookbook order. `src` is the 4:5 grid crop (1200x1500,
// with a 600x750 copy at `-600`), `full` keeps the original framing (long
// edge 2000) for the lightbox. ACS_0020 is not used (brief). Files are named
// by what they show, never by who is in them.
const look = (slug, fullW, fullH, alt) => ({
  src: `${merchDrop.photoDir}/look-${slug}.webp`,
  src600: `${merchDrop.photoDir}/look-${slug}-600.webp`,
  full: `${merchDrop.photoDir}/look-${slug}-full.webp`,
  width: 1200,
  height: 1500,
  fullWidth: fullW,
  fullHeight: fullH,
  alt,
});

export const merchDropLooks = {
  durango: look(
    "durango-arms-raised",
    2000,
    1333,
    "Crouched with both arms raised, smiling, in the red Durango Made. long sleeve and green joggers, in front of a Mexican flag.",
  ),
  guerrero: look(
    "guerrero-portrait",
    2000,
    1333,
    "Close portrait, smiling, in the red Guerrero Made. long sleeve.",
  ),
  michoacan: look(
    "michoacan-seated",
    2000,
    1333,
    "Seated on a white bench and looking to the side, in the red Michoacán Made. long sleeve.",
  ),
  aguascalientes: look(
    "aguascalientes-seated",
    2000,
    1333,
    "Seated and smiling, in the red Aguascalientes Made. long sleeve.",
  ),
  tank: look(
    "latina-sweat-tank-seated",
    2000,
    1333,
    "Seated on a chair with a serape, in the cream Latina Sweat. tank.",
  ),
  joggers: look(
    "joggers-low-lunge",
    2000,
    1333,
    "Low lunge in profile with hands together, in the green joggers with the X on the back pocket.",
  ),
  xLongSleeve: look(
    "x-long-sleeve-seated",
    2000,
    1333,
    "Seated and looking away, in the long sleeve with the X on the chest.",
  ),
  balance: look(
    "strapless-balance",
    2000,
    1333,
    "Standing balance pose seen from behind, in a strapless one-piece look with the X at the back.",
  ),
  jaliscoSeated: look(
    "jalisco-seated",
    2000,
    1333,
    "Seated and smiling, in the red Jalisco Made. long sleeve and green joggers.",
  ),
  jaliscoStanding: look(
    "jalisco-standing",
    2000,
    1500,
    "Standing, full outfit: the red Jalisco Made. long sleeve and green joggers.",
  ),
};

// /shop: the hero photo, then "The first look" grid (the lead photo is the
// large tile). The lightbox walks all ten in this order, hero first.
export const merchDropHeroLook = merchDropLooks.durango;
export const merchDropLookbook = [
  merchDropLooks.jaliscoStanding,
  merchDropLooks.guerrero,
  merchDropLooks.michoacan,
  merchDropLooks.tank,
  merchDropLooks.aguascalientes,
  merchDropLooks.joggers,
  merchDropLooks.xLongSleeve,
  merchDropLooks.balance,
  merchDropLooks.jaliscoSeated,
];

// ------------------------------------------------------------- pieces --
// Names are plain descriptions, not official product names (brief). Each
// shot is a flat lay on studio paper (1200x1500, with a 600x750 copy at
// `-600`), keyed by the brief's file name. Every photographed shot is a
// selectable swatch with its label. The X long sleeve gets no color name
// (the flat lay and the modeled shot disagree on its color).
const flat = (file, label, alt) => ({
  src: `${merchDrop.photoDir}/${file}.webp`,
  src600: `${merchDrop.photoDir}/${file}-600.webp`,
  width: 1200,
  height: 1500,
  label,
  alt,
});

export const merchDropPieces = [
  {
    name: "Mexican Made. hoodie",
    shots: [
      flat("lsp-mexican-made-red-hoodie", "Red", "Red hoodie with Mexican Made. and The Latina Sweat Project printed on the chest."),
    ],
  },
  {
    name: "Mexican Made. cropped tee",
    shots: [
      flat("lsp-mexican-made-cream-crop-tee", "Cream", "Cream cropped tee with Mexican Made. and The Latina Sweat Project printed on the chest."),
      flat("lsp-mexican-made-red-crop-tee", "Red", "Red cropped tee with Mexican Made. printed on the chest."),
    ],
  },
  {
    name: "Latina Sweat. tank",
    shots: [
      flat("lsp-latina-sweat-cream-tank", "Cream", "Cream tank with Latina Sweat. printed on the chest."),
    ],
  },
  {
    name: "State long sleeve",
    shots: [
      flat("lsp-durango-made-red-long-sleeve", "Durango Made.", "Red long sleeve with Durango Made. on the chest and the X on the sleeve."),
      flat("lsp-guerrero-made-red-long-sleeve", "Guerrero Made.", "Red long sleeve with Guerrero Made. on the chest and the X on the sleeve."),
      flat("lsp-michoacan-made-red-long-sleeve", "Michoacán Made.", "Red long sleeve with Michoacán Made. on the chest and the X on the sleeve."),
      flat("lsp-nuevo-leon-made-red-long-sleeve", "Nuevo León Made.", "Red long sleeve with Nuevo León Made. on the chest and the X on the sleeve."),
    ],
  },
  {
    name: "The Latina Sweat Project long sleeve",
    shots: [
      flat("lsp-olive-long-sleeve", "Olive", "Olive long sleeve with The Latina Sweat Project printed on the chest."),
      flat("lsp-olive-waffle-long-sleeve", "Olive, waffle knit", "Olive waffle knit long sleeve with The Latina Sweat Project printed on the chest."),
    ],
  },
  {
    name: "X long sleeve",
    shots: [
      flat("lsp-x-dark-waffle-long-sleeve", "X on the chest", "Long sleeve with the LSP X on the chest."),
    ],
  },
  {
    name: "Mexican Made. joggers",
    shots: [
      flat("lsp-mexican-made-olive-joggers", "Green", "Green joggers with the X on the back pocket and Mexican Made. down the leg."),
      flat("lsp-mexican-made-olive-joggers-detail", "Green, pocket detail", "Close detail of the green joggers: the X on the back pocket and Mexican Made. along the side pocket."),
    ],
  },
  {
    name: "Strapless top and leggings set",
    shots: [
      flat("lsp-olive-strapless-top-and-leggings", "Olive", "Olive strapless top and leggings set."),
      flat("lsp-olive-set-x-detail", "Olive, X detail", "Close detail of the olive strapless top and leggings, with the X on the top."),
      flat("lsp-espresso-strapless-top-and-leggings", "Espresso", "Espresso strapless top and leggings set."),
      flat("lsp-espresso-set-detail", "Espresso, detail", "Close detail of the espresso strapless top and leggings."),
      flat("lsp-ivory-strapless-top-and-leggings", "Ivory", "Ivory strapless top and leggings set."),
      flat("lsp-ivory-set-detail", "Ivory, detail", "Close detail of the ivory strapless top and leggings."),
    ],
  },
];

// The homepage band's three photos (large first) and the /links card's one.
export const merchDropHomePhotos = [
  merchDropLooks.durango,
  merchDropLooks.guerrero,
  merchDropLooks.jaliscoStanding,
];
export const merchDropLinksPhoto = merchDropLooks.durango;

// Share card (scripts/render-shop-og.mjs), 1200x630.
export const merchDropShareCard = {
  path: "images/shop/og.jpg",
  width: 1200,
  height: 630,
};
