// /shop link share card (og:image), 1200x630, in the "Mexican Made." drop's look
// (marketing/merch-drop-2026-12/BRIEF.md): studio paper #F3F1ED, one ink #2B2422,
// "Mexican Made." in Rubik Light Italic like the garment print, Rubik 400 for the rest.
//
// Layout: a real photo from the shoot (the crouched, arms-raised Durango Made. shot) runs
// full height on the left; "Mexican Made." and "Shop coming soon" sit on the paper inside
// the centre 630 px square so a square crop keeps every word whole; the LSP X mark
// (scripts/mark_x_only.png, whole and unaltered) stands on the right. The script measures
// the rendered type and fails if a line leaves the square or the mark runs off the frame.
//
// Words and photo come from src/data/merchDrop.js (merchDropCopy, merchDropLooks,
// merchDropStatus), so after a change just re-run. The photo window below is in pixels of the
// photo's `-full` webp (2000x1333, built by scripts/prepare-merch-drop-photos.mjs): from
// above the raised hands to the floor, both elbows whole.
//
// Rendering: an HTML template rendered by Playwright's separate chrome-headless-shell binary
// (never the Chrome app), at device scale 2, downsampled with sharp. Rubik (latin subset,
// 400 and italic 300) is fetched from Google Fonts at run time and inlined.
//
// Output: public/images/shop/og.jpg
// Usage:  node scripts/render-shop-og.mjs
import { mkdirSync, writeFileSync, readdirSync, existsSync, statSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import os from "node:os";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const sharp = require("sharp");
sharp.concurrency(1);

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const W = 1200, H = 630;
const TMP = process.env.TMP_DIR || path.join(os.tmpdir(), "lsp-shop-og");
const PROFILE = path.join(TMP, "prof");
mkdirSync(PROFILE, { recursive: true });

const { merchDropCopy: c, merchDropLooks, merchDropStatus, merchDropShareCard, merchDropPalette: pal } = await import(
  pathToFileURL(path.join(ROOT, "src/data/merchDrop.js")).href
);
const OUT = path.join(ROOT, "public", merchDropShareCard.path);
mkdirSync(path.dirname(OUT), { recursive: true });

function findHeadlessShell() {
  if (process.env.CHROME_HEADLESS_SHELL) return process.env.CHROME_HEADLESS_SHELL;
  const base = path.join(os.homedir(), "Library/Caches/ms-playwright");
  const dirs = readdirSync(base).filter((d) => d.startsWith("chromium_headless_shell-")).sort().reverse();
  for (const d of dirs) {
    const p = path.join(base, d, "chrome-headless-shell-mac-arm64/chrome-headless-shell");
    if (existsSync(p)) return p;
  }
  throw new Error("Playwright chrome-headless-shell not found; run `npx playwright install chromium-headless-shell`");
}
const SHELL = findHeadlessShell();

// ---------- fonts: Google Fonts CSS, latin subset only, woff2 inlined ----------
const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";
async function inlineFonts(query) {
  const res = await fetch(`https://fonts.googleapis.com/css2?${query}&display=block`, { headers: { "User-Agent": UA } });
  if (!res.ok) throw new Error(`Google Fonts CSS ${res.status} for ${query}`);
  const css = await res.text();
  const blocks = css.split(/(?=\/\* )/).filter((b) => b.startsWith("/* latin */"));
  if (!blocks.length) throw new Error(`no latin @font-face in Google Fonts CSS for ${query}`);
  const out = [];
  for (const block of blocks) {
    const url = block.match(/url\((https:[^)]+)\)/)?.[1];
    if (!url) throw new Error("font url missing");
    const buf = Buffer.from(await (await fetch(url)).arrayBuffer());
    out.push(block.replace(url, `data:font/woff2;base64,${buf.toString("base64")}`));
  }
  return out.join("\n");
}
const FONT_CSS = await inlineFonts("family=Rubik:ital,wght@0,400;1,300");

// ---------- the photo: a plain crop and resize ----------
const PHOTO_W = 450;
const look = merchDropLooks.durango;
const PHOTO_SRC = path.join(ROOT, "public", look.full);
const WINDOW = { left: 627, top: 133, width: 857, height: 1200 }; // of 2000x1333
const photoBuf = await sharp(PHOTO_SRC).extract(WINDOW).resize(PHOTO_W * 2, H * 2).jpeg({ quality: 92 }).toBuffer();
const PHOTO_URI = "data:image/jpeg;base64," + photoBuf.toString("base64");

// ---------- LSP X mark, embedded whole: no recolour, filter or blend ----------
const MARK_SRC = path.join(ROOT, "scripts/mark_x_only.png");
const MARK_URI = "data:image/png;base64," + readFileSync(MARK_SRC).toString("base64");
const markMeta = await sharp(MARK_SRC).metadata();
const MARK_H = 120;
const MARK_W = +(MARK_H * (markMeta.width / markMeta.height)).toFixed(2);

// ---------- copy, from the data file ----------
const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const [name1, ...nameRest] = c.name.split(" "); // "Mexican" / "Made."
const status = merchDropStatus().label; // "Shop coming soon" (or "Shop now")

const SQ_L = (W - 630) / 2; // 285
const TX = PHOTO_W + 44; // the type column starts right of the photo
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
${FONT_CSS}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${W}px;height:${H}px;overflow:hidden}
body{position:relative;background:${pal.paper};color:${pal.ink};font-family:"Rubik"}
.photo{position:absolute;left:0;top:0;width:${PHOTO_W}px;height:${H}px;display:block}
.mark{position:absolute;display:block;right:64px;top:${Math.round(H / 2 - MARK_H / 2)}px;width:${MARK_W}px;height:${MARK_H}px}
.col{position:absolute;left:${TX}px;top:0;height:${H}px;display:flex;flex-direction:column;justify-content:center}
.name{font-weight:300;font-style:italic;font-size:104px;line-height:1;letter-spacing:-.01em;white-space:nowrap}
.name span{display:block}
.status{margin-top:34px;font-weight:400;font-size:44px;line-height:1.1;white-space:nowrap}
</style></head><body>
<img class="photo" src="${PHOTO_URI}" width="${PHOTO_W}" height="${H}" alt="">
<img class="mark" src="${MARK_URI}" width="${MARK_W}" height="${MARK_H}" alt="">
<div class="col">
  <h1 class="name"><span>${esc(name1)}</span><span>${esc(nameRest.join(" "))}</span></h1>
  <p class="status">${esc(status)}</p>
</div>
<script>
document.fonts.ready.then(() => {
  const ink = (s) => { const out = []; document.querySelectorAll(s).forEach((el) => { const rg = document.createRange(); rg.selectNodeContents(el); const r = rg.getBoundingClientRect(); out.push([Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]); }); return out; };
  const box = (s) => { const r = document.querySelector(s).getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; };
  document.body.dataset.report = JSON.stringify({
    loaded: [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family + " " + f.style + " " + f.weight),
    lines: ink(".name span, .status"), mark: box(".mark"),
    markNatural: [document.querySelector(".mark").naturalWidth, document.querySelector(".mark").naturalHeight],
  });
});
</script>
</body></html>`;

const htmlPath = path.join(TMP, "shop-og.html");
writeFileSync(htmlPath, html);
const url = pathToFileURL(htmlPath).href;
const common = [
  "--headless", `--user-data-dir=${PROFILE}`, `--window-size=${W},${H}`, "--hide-scrollbars",
  "--virtual-time-budget=8000", "--disable-gpu", "--allow-file-access-from-files",
];

// Pass 1: fonts loaded; every line inside the centre 630 square with margin; the mark whole.
const dom = execFileSync(SHELL, [...common, "--dump-dom", url], { timeout: 60000, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
const raw = dom.match(/data-report="([^"]*)"/)?.[1];
if (!raw) throw new Error("render check did not run (no report in DOM)");
const report = JSON.parse(raw.replace(/&quot;/g, '"').replace(/&amp;/g, "&"));
console.log("render check", JSON.stringify(report));
if (!report.loaded.includes("Rubik italic 300")) throw new Error("Rubik Light Italic did not load");
if (!report.loaded.includes("Rubik normal 400")) throw new Error("Rubik 400 did not load");
for (const [l, t, r, b] of report.lines) {
  if (l < SQ_L + 16 || r > SQ_L + 630 - 16 || t < 24 || b > H - 24)
    throw new Error(`type is not inside the centre square with margin: ${[l, t, r, b]}`);
  if (l < PHOTO_W + 24) throw new Error("type too close to the photo");
}
{
  const [l, t, r, b] = report.mark;
  if (l < 16 || t < 16 || r > W - 16 || b > H - 16) throw new Error(`mark runs off the frame: ${report.mark}`);
  const typeRight = Math.max(...report.lines.map((x) => x[2]));
  if (l < typeRight + 24) throw new Error("mark too close to the type");
  const [nw, nh] = report.markNatural;
  if (Math.abs((r - l) / (b - t) - nw / nh) > 0.03) throw new Error("mark aspect ratio changed");
}

// Pass 2: screenshot at 2x, downsample, sRGB JPEG.
const shot = path.join(TMP, "shop-og@2x.png");
execFileSync(SHELL, [...common, "--force-device-scale-factor=2", `--screenshot=${shot}`, url], { timeout: 60000, stdio: "ignore" });
await sharp(shot)
  .extract({ left: 0, top: 0, width: W * 2, height: H * 2 })
  .resize(W, H, { kernel: "lanczos3" })
  .removeAlpha()
  .toColorspace("srgb")
  .jpeg({ quality: 88, mozjpeg: true, progressive: true, chromaSubsampling: "4:4:4" })
  .toFile(OUT);
const meta = await sharp(OUT).metadata();
const kb = (statSync(OUT).size / 1024).toFixed(0);
console.log(`wrote ${path.relative(ROOT, OUT)} ${meta.width}x${meta.height} ${meta.space} ${kb} KB`);
