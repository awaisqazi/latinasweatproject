// /privateevents link share card (og:image), 1200x630, in the page's own look: Natural Sand
// ground, one ink, Rubik, the room photo doing the work. No gradients, no text on the photo.
//
// Layout: the wide room photo (public/images/privateevents/privateevents-room-wide-2000.jpg,
// built by build-privateevents-photos.mjs) runs full width across the top, cropped to the
// beams, string lights and the room; the sand band under it holds the LSP X mark
// (scripts/mark_x_only.png, whole and unaltered) on the left and the two lines of type. The type
// block sits inside the centre 630x630 square so a square crop keeps every word whole; the script
// measures the rendered type and fails if it is not.
//
// Words come from src/data/privateEvents.js (ogTitle, ogLine).
//
// Rendering: sharp draws the SVG text through the system font stack, so Rubik 600 and 500 must
// be installed in ~/Library/Fonts (they are on this Mac); fontconfig env vars do nothing here.
//
// Output: public/images/privateevents/privateevents-og.jpg
// Usage:  node scripts/render-privateevents-og.mjs
import path from "node:path";
import { readFileSync, existsSync } from "node:fs";
import os from "node:os";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sharp = createRequire(path.join(ROOT, "package.json"))("sharp");
sharp.concurrency(1);

for (const f of ["Rubik-600.ttf", "Rubik-500.ttf"]) {
  if (!existsSync(path.join(os.homedir(), "Library/Fonts", f))) throw new Error(`install ${f} in ~/Library/Fonts first`);
}

const { privateEventsCopy, privateEventsPhotos } = await import(
  pathToFileURL(path.join(ROOT, "src/data/privateEvents.js")).href
);

const W = 1200, H = 630;
const GROUND = "#f5ede3", INK = "#1e1e1e", MUTED = "rgba(30,30,30,0.72)";
const OUT = path.join(ROOT, "public/images/privateevents/privateevents-og.jpg");
const PHOTO = path.join(ROOT, "public", `${privateEventsPhotos.wide.base}-2000.jpg`);

// ---------- the photo band ----------
const BAND_H = 278;
// The photo at 1200 wide is 800 tall; this window keeps the beams, the string lights and the
// brick, and ends above every head in the room (a lower edge sliced faces), so no one is cut.
const BAND_TOP = 0;
const band = await sharp(PHOTO).resize({ width: W }).extract({ left: 0, top: BAND_TOP, width: W, height: BAND_H }).toBuffer();

// ---------- the mark, whole ----------
const MARK_SRC = path.join(ROOT, "scripts/mark_x_only.png");
const markMeta = await sharp(MARK_SRC).metadata();
const MARK_H = 132;
const MARK_W = Math.round(MARK_H * (markMeta.width / markMeta.height));
const mark = await sharp(MARK_SRC).resize({ height: MARK_H }).toBuffer();
const GROUND_MID = BAND_H + (H - BAND_H) / 2;
const MARK_X = 92, MARK_Y = Math.round(GROUND_MID - MARK_H / 2);

// ---------- type ----------
const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const FONT = "Rubik";
const TX = 318;
// "Host your event at LSP" on two lines, broken before "at".
const title = privateEventsCopy.ogTitle;
const cut = title.lastIndexOf(" at ");
const lines = cut > 0 ? [title.slice(0, cut), title.slice(cut + 1)] : [title];
const T_SIZE = 66, T_LH = 70;
const T_Y0 = BAND_H + 108;
const L_SIZE = 24;
const L_Y = T_Y0 + T_LH * (lines.length - 1) + 60;
const typeSvg = (only) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  ${only ? "" : `<rect width="${W}" height="${H}" fill="none"/>`}
  ${lines.map((l, i) => `<text x="${TX}" y="${T_Y0 + i * T_LH}" font-family="${FONT}" font-weight="600" font-size="${T_SIZE}" letter-spacing="-1.2" fill="${INK}">${esc(l)}</text>`).join("\n  ")}
  <text x="${TX}" y="${L_Y}" font-family="${FONT}" font-weight="500" font-size="${L_SIZE}" fill="${only ? INK : MUTED}">${esc(privateEventsCopy.ogLine)}</text>
</svg>`;

// Measure the type: render it alone on transparent and trim.
const typeOnly = await sharp(Buffer.from(typeSvg(true))).png().toBuffer();
const { info } = await sharp(typeOnly).trim({ threshold: 1 }).toBuffer({ resolveWithObject: true });
const box = { l: -info.trimOffsetLeft, t: -info.trimOffsetTop, r: -info.trimOffsetLeft + info.width, b: -info.trimOffsetTop + info.height };
console.log("type box", box);
const SQ = { l: (W - H) / 2, r: (W + H) / 2 };
if (box.l < SQ.l + 16 || box.r > SQ.r - 16) throw new Error(`type is not inside the centre square with margin: ${JSON.stringify(box)}`);
if (box.t < BAND_H + 24 || box.b > H - 24) throw new Error(`type is not inside the sand band with margin: ${JSON.stringify(box)}`);
if (MARK_X + MARK_W > box.l - 40) throw new Error("mark too close to the type");

await sharp({ create: { width: W, height: H, channels: 3, background: GROUND } })
  .composite([
    { input: band, left: 0, top: 0 },
    { input: mark, left: MARK_X, top: MARK_Y },
    { input: Buffer.from(typeSvg(false)), left: 0, top: 0 },
  ])
  .toColorspace("srgb")
  .jpeg({ quality: 88, mozjpeg: true, progressive: true, chromaSubsampling: "4:4:4" })
  .toFile(OUT);
const meta = await sharp(OUT).metadata();
console.log(`wrote ${path.relative(ROOT, OUT)} ${meta.width}x${meta.height}`);
