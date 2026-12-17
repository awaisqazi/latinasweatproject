// Photos for "The dates we circled in 2026" on /posada (src/pages/posada.astro,
// data: posadaYear2026 in src/data/posadaCraftDays.js).
//
// The crops are the EXACT crops of the LSP Posadas invitation newsletter
// (PHOTOS in marketing/posada-invite-newsletter/render.mjs, sources in
// marketing/posada-invite-newsletter/sources/). Every face in them was checked
// for that newsletter: do not change a crop here without re-checking faces.
// Giving Tuesday has no photo (the page shows the figure in handwriting).
//
// Output, per moment key: public/images/posada/year/<key>-1280.jpg,
// <key>-1280.webp and <key>-640.webp (sRGB, metadata stripped). Prints each
// file's size and the aspect ratio the page uses for width/height.
//
// Usage (from the repo root): node scripts/build-posada-year-photos.mjs
import { mkdirSync, statSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const sharp = require("sharp");

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCES = path.join(ROOT, "marketing/posada-invite-newsletter/sources");
const OUT_DIR = path.join(ROOT, "public/images/posada/year");
mkdirSync(OUT_DIR, { recursive: true });

// Copied unchanged from marketing/posada-invite-newsletter/render.mjs (PHOTOS).
const PHOTOS = {
  graduation: { file: "graduation-hero.jpg", crop: { left: 0, top: 226, width: 1024, height: 412 } },
  sweatfest: { file: "sweatfest-55482913069_fed3017d2b_h.jpg", crop: { left: 120, top: 352, width: 1400, height: 650 } },
  gala: { file: "gala-55552320156_e2e57032fe_h.jpg", crop: { left: 0, top: 250, width: 1600, height: 780 } },
  ddlm: { file: "ddlm-hero-2400.jpg", crop: { left: 0, top: 139, width: 2400, height: 1600 } },
  muralpark: { file: "DSC09774-3000.jpg", crop: { left: 60, top: 170, width: 2880, height: 1518 } },
  innovation: { file: "T_PG9968.jpg", crop: { left: 760, top: 380, width: 2680, height: 1950 } },
};

const kb = (f) => `${(statSync(f).size / 1024).toFixed(0)} KB`;

for (const [key, { file, crop }] of Object.entries(PHOTOS)) {
  // .rotate() applies EXIF orientation before the crop, as the newsletter does.
  const base = () => sharp(path.join(SOURCES, file)).rotate().extract(crop).toColorspace("srgb");
  const out = {};
  for (const w of [1280, 640]) {
    // Never upscale: the graduation source is 1024 wide.
    const resize = { width: Math.min(w, crop.width), withoutEnlargement: true, kernel: "lanczos3" };
    const webp = path.join(OUT_DIR, `${key}-${w}.webp`);
    await base().resize(resize).webp({ quality: 80, effort: 6 }).toFile(webp);
    out[`${w}.webp`] = webp;
    if (w === 1280) {
      const jpg = path.join(OUT_DIR, `${key}-1280.jpg`);
      await base().resize(resize).jpeg({ quality: 80, mozjpeg: true, progressive: true }).toFile(jpg);
      out["1280.jpg"] = jpg;
    }
  }
  const m = await sharp(out["1280.jpg"]).metadata();
  console.log(
    `${key}: ${m.width}x${m.height} (${m.space}) ` +
      Object.entries(out).map(([k, f]) => `${k} ${kb(f)}`).join(", "),
  );
}
