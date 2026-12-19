// Web photos for the "Mexican Made." merch drop teaser (/shop, the homepage
// band, the /links card and the share card). Brief:
// marketing/merch-drop-2026-12/BRIEF.md. File names and alt text live in
// src/data/merchDrop.js.
//
// 1. Flat lays (the AI-enhanced ecommerce photos, 4:5 on studio paper):
//    re-encoded from output/merch-drop-dec18/WebP/ and
//    output/merch-drop-dec18/Activewear-sets/WebP/ (already 1200x1500) under
//    the brief's file names, plus a 600x750 copy (`-600`) for thumbnails and
//    phones. Plain resizes only.
// 2. Modeled shots (the real shoot, ACS_00xx.JPG in ~/Downloads; ACS_0020 is
//    not used): a 4:5 crop at 1200x1500 (and 600x750) for the lookbook grid,
//    plus the original framing at a 2000 px long edge (`-full`) for the
//    lightbox. Each crop window was chosen by looking at the photo: subject
//    centred, head room, no cut through a face, hands or feet, the chest
//    print readable. NEVER the AI-generated images in On-model/.
//
// Crop windows are fractions of the EXIF-rotated source: `cx` is the centre
// of the window across the width, `top` and `h` are along the height; the
// width follows from 4:5. Plain crops and resizes, no color changes.
// Outputs carry no EXIF or GPS (sharp drops metadata unless asked to keep it).
//
// Output: public/images/merch/mexican-made/
// Usage:  node scripts/prepare-merch-drop-photos.mjs
import path from "node:path";
import { mkdirSync, existsSync } from "node:fs";
import os from "node:os";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sharp = createRequire(path.join(ROOT, "package.json"))("sharp");
sharp.concurrency(1);

const OUT = path.join(ROOT, "public/images/merch/mexican-made");
mkdirSync(OUT, { recursive: true });

const FLAT_DIRS = [
  path.join(ROOT, "output/merch-drop-dec18/WebP"),
  path.join(ROOT, "output/merch-drop-dec18/Activewear-sets/WebP"),
];
const FLATS = [
  "lsp-mexican-made-red-hoodie",
  "lsp-mexican-made-cream-crop-tee",
  "lsp-mexican-made-red-crop-tee",
  "lsp-latina-sweat-cream-tank",
  "lsp-durango-made-red-long-sleeve",
  "lsp-guerrero-made-red-long-sleeve",
  "lsp-michoacan-made-red-long-sleeve",
  "lsp-nuevo-leon-made-red-long-sleeve",
  "lsp-olive-long-sleeve",
  "lsp-olive-waffle-long-sleeve",
  "lsp-x-dark-waffle-long-sleeve",
  "lsp-mexican-made-olive-joggers",
  "lsp-mexican-made-olive-joggers-detail",
  "lsp-olive-strapless-top-and-leggings",
  "lsp-olive-set-x-detail",
  "lsp-espresso-strapless-top-and-leggings",
  "lsp-espresso-set-detail",
  "lsp-ivory-strapless-top-and-leggings",
  "lsp-ivory-set-detail",
];

const SHOOT = path.join(os.homedir(), "Downloads");
// slug -> source + 4:5 crop window.
const LOOKS = [
  // Crouched, arms raised: from just above the raised hands down to the
  // floor, so the feet stay whole and the face reads at hero size.
  { slug: "durango-arms-raised", file: "ACS_0022.JPG", cx: 0.528, top: 0.28, h: 0.72 },
  // Close portrait: the person sits at the left edge of the frame; the window
  // starts at that edge and leaves out the flowers.
  { slug: "guerrero-portrait", file: "ACS_0029.JPG", cx: 0.267, top: 0, h: 1 },
  // Seated on the bench: full height, from the hand on the bench to the knee.
  { slug: "michoacan-seated", file: "ACS_0025.JPG", cx: 0.54, top: 0, h: 1 },
  // Chair with the serape: from above the hair to below the chair legs.
  { slug: "latina-sweat-tank-seated", file: "ACS_0039.JPG", cx: 0.556, top: 0.1, h: 0.9 },
  { slug: "aguascalientes-seated", file: "ACS_0023.JPG", cx: 0.561, top: 0.12, h: 0.88 },
  // Low lunge: back foot to front foot with room on both sides.
  { slug: "joggers-low-lunge", file: "ACS_0027.JPG", cx: 0.44, top: 0, h: 1 },
  { slug: "x-long-sleeve-seated", file: "ACS_0040.JPG", cx: 0.556, top: 0, h: 1 },
  // From behind: the raised hand at the top, the standing foot at the bottom.
  { slug: "strapless-balance", file: "ACS_0037.JPG", cx: 0.5, top: 0, h: 1 },
  { slug: "jalisco-seated", file: "ACS_0026.JPG", cx: 0.533, top: 0.18, h: 0.82 },
  // Standing, full outfit: head room above, the shoes whole.
  { slug: "jalisco-standing", file: "ACS_0038.JPG", cx: 0.51, top: 0.13, h: 0.85 },
];

const webp = (img, q = 84) => img.webp({ quality: q, effort: 5 });

// ---------------------------------------------------------- flat lays --
for (const name of FLATS) {
  const dir = FLAT_DIRS.find((d) => existsSync(path.join(d, `${name}.webp`)));
  if (!dir) throw new Error(`missing flat lay ${name}.webp`);
  const src = path.join(dir, `${name}.webp`);
  const meta = await sharp(src).metadata();
  if (meta.width !== 1200 || meta.height !== 1500) throw new Error(`${name} is ${meta.width}x${meta.height}, expected 1200x1500`);
  await webp(sharp(src)).toFile(path.join(OUT, `${name}.webp`));
  await webp(sharp(src).resize(600, 750)).toFile(path.join(OUT, `${name}-600.webp`));
  console.log(`flat  ${name}`);
}

// ------------------------------------------------------- modeled shots --
for (const l of LOOKS) {
  const src = path.join(SHOOT, l.file);
  if (!existsSync(src)) throw new Error(`missing ${src}`);
  // metadata() reports pre-rotation dimensions: swap for orientation >= 5.
  const meta = await sharp(src).metadata();
  const swap = (meta.orientation || 1) >= 5;
  const W = swap ? meta.height : meta.width;
  const H = swap ? meta.width : meta.height;
  const ch = Math.round(H * l.h);
  const cw = Math.round(ch * 0.8);
  if (cw > W) throw new Error(`${l.slug}: window wider than the photo`);
  const left = Math.min(Math.max(Math.round(W * l.cx - cw / 2), 0), W - cw);
  const top = Math.min(Math.round(H * l.top), H - ch);
  const rotated = await sharp(src).rotate().toBuffer();
  const crop = sharp(rotated).extract({ left, top, width: cw, height: ch });
  const cropBuf = await crop.toBuffer();
  await webp(sharp(cropBuf).resize(1200, 1500)).toFile(path.join(OUT, `look-${l.slug}.webp`));
  await webp(sharp(cropBuf).resize(600, 750)).toFile(path.join(OUT, `look-${l.slug}-600.webp`));
  const full = await webp(sharp(rotated).resize({ width: 2000, height: 2000, fit: "inside" }), 82).toFile(
    path.join(OUT, `look-${l.slug}-full.webp`),
  );
  console.log(`look  ${l.slug}  window ${left},${top} ${cw}x${ch} of ${W}x${H}  full ${full.width}x${full.height}`);
}
console.log(`wrote ${path.relative(ROOT, OUT)}`);
