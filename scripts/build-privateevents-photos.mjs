// /privateevents photos: web sizes of the two Mural Park event-space photos.
//
// Sources (7728x5152 Fujifilm JPEGs, never modified or moved):
//   DSCF0434.JPG  landscape: guests at round tables under string lights, timber beams, brick.
//                 -> privateevents-room-wide-{2000,1100}.{jpg,webp}, uncropped (3:2).
//   DSCF0430.JPG  portrait once its EXIF rotation is applied: the long view down the space.
//                 The bottom of the frame is a dark reflection in glass of award plaques that
//                 carry people's names (mirrored). The crop keeps only the top 58 percent (the
//                 room: beams, lights, tables) and drops the plaques and the bouquet in front of
//                 them entirely. Never loosen KEEP_TOP without re-checking that no plaque text
//                 survives.
//                 -> privateevents-room-long-{2000,1100}.{jpg,webp}
//
// No grading: .rotate() honours EXIF, colour is converted to sRGB, metadata is stripped.
//
// Usage: node scripts/build-privateevents-photos.mjs [sourceDir]   (default ~/Downloads)
import { mkdirSync } from "node:fs";
import path from "node:path";
import os from "node:os";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sharp = createRequire(path.join(ROOT, "package.json"))("sharp");
sharp.concurrency(1);

const SRC = process.argv[2] || path.join(os.homedir(), "Downloads");
const OUT = path.join(ROOT, "public/images/privateevents");
mkdirSync(OUT, { recursive: true });

const KEEP_TOP = 0.58;
const WIDTHS = [2000, 1100];

const PHOTOS = [
  { src: "DSCF0434.JPG", out: "privateevents-room-wide", crop: null },
  { src: "DSCF0430.JPG", out: "privateevents-room-long", crop: "top" },
];

for (const p of PHOTOS) {
  const rotated = await sharp(path.join(SRC, p.src)).rotate().toBuffer();
  const meta = await sharp(rotated).metadata();
  let base = sharp(rotated);
  let w = meta.width, h = meta.height;
  if (p.crop === "top") {
    h = Math.round(meta.height * KEEP_TOP);
    base = sharp(rotated).extract({ left: 0, top: 0, width: w, height: h });
  }
  const cropped = await base.toBuffer();
  for (const width of WIDTHS) {
    const img = () => sharp(cropped).resize({ width }).toColorspace("srgb");
    await img().jpeg({ quality: 80, mozjpeg: true, progressive: true }).toFile(path.join(OUT, `${p.out}-${width}.jpg`));
    await img().webp({ quality: 78 }).toFile(path.join(OUT, `${p.out}-${width}.webp`));
    console.log(`${p.out}-${width}  ${width}x${Math.round((h * width) / w)}`);
  }
}
