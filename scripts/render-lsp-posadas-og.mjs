// /posada link share card (og:image) since the page became the LSP Posadas event page
// (Dec 17 2026). A NEW file name (lsp-posadas-og.jpg), so link previews do not show the
// cached craft-days card (posada-og.jpg, kept for old links; scripts/render-posada-og.mjs).
//
// Identity: the team's save-the-date (public/images/posada/lsp-posadas-save-the-date.jpg).
// Warm white paper, charcoal ink, one pen red. The calendar row from the post, hand-ruled in
// ink: X | the event | X. The centre cell holds every word, inside the middle 630x630 so a
// square crop keeps them all: "LSP Posadas" in Mynerve, "LSP Grand Opening & Community
// Fundraiser", "Saturday, December 19" with the 19 circled in red pen, "6 to 9 pm · Mural
// Park" in Rubik. The side cells hold the LSP X mark (scripts/mark_x_only.png), whole and
// unaltered. Along the bottom, a plain rectangular crop of the save-the-date's watercolour
// strip (pinata, house, tree) as on the Zeffy banner (marketing/una-posada/render-banner.mjs),
// its top edge masked into the paper.
//
// Words come from posadaEvent in src/data/posadaCraftDays.js; re-run after a change.
//
// Rendering: HTML rendered by Playwright's separate chrome-headless-shell binary (never the
// Chrome app), at device scale 2, downsampled to 1200x630 JPEG with sharp. Mynerve and Rubik
// (latin subset) are fetched from Google Fonts and inlined. A first --dump-dom pass checks
// the fonts loaded, every line sits inside the centre square with margin and above the
// strip, and the mark kept its aspect ratio; the script fails loudly if not.
// Proofs (300 px wide and the centre square crop) go to $TMP_DIR (or the OS temp folder).
//
// Output: public/images/posada/lsp-posadas-og.jpg (1200x630)
// Usage:  node scripts/render-lsp-posadas-og.mjs
import { mkdirSync, writeFileSync, readdirSync, existsSync, statSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import os from "node:os";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const sharp = require("sharp");

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = path.join(ROOT, "public/images/posada");
const OUT = path.join(OUT_DIR, "lsp-posadas-og.jpg");
const TMP = process.env.TMP_DIR || path.join(os.tmpdir(), "lsp-posadas-og");
const PROFILE = path.join(TMP, "prof");
mkdirSync(OUT_DIR, { recursive: true });
mkdirSync(PROFILE, { recursive: true });

const { posadaEvent } = await import(pathToFileURL(path.join(ROOT, "src/data/posadaCraftDays.js")).href);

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
const FONT_CSS = [await inlineFonts("family=Mynerve"), await inlineFonts("family=Rubik:wght@500;700;800")].join("\n");

// ---------- LSP X mark, embedded whole: no recolour, filter or blend ----------
const MARK_SRC = path.join(ROOT, "scripts/mark_x_only.png");
const MARK_URI = "data:image/png;base64," + readFileSync(MARK_SRC).toString("base64");
const markMeta = await sharp(MARK_SRC).metadata();
const MARK_H = 128;
const MARK_W = +(MARK_H * (markMeta.width / markMeta.height)).toFixed(2);

// ---------- watercolour strip: plain crop of the save-the-date (1080x1334) ----------
const ART = path.join(ROOT, "public", posadaEvent.art);
// Rows 1118 to 1278: under the handwritten "LSP Posadas" of the post, down through the roofs.
const STRIP_TOP = 1118, STRIP_SRC_H = 160;
const strip = await sharp(ART).extract({ left: 0, top: STRIP_TOP, width: 1080, height: STRIP_SRC_H }).resize(2400).jpeg({ quality: 92 }).toBuffer();
const STRIP_URI = "data:image/jpeg;base64," + strip.toString("base64");
const STRIP_H = Math.round((1200 * STRIP_SRC_H) / 1080);
const STRIP_FADE = 56;

// ---------- copy, from the data file ----------
const PAPER = "#fbf8f2", INK = "#2b2d36", RED = "#d8382e";
const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const kick = posadaEvent.kicker; // "LSP Grand Opening & Community Fundraiser"
const kickAt = kick.indexOf(" Community");
if (kickAt < 0) throw new Error(`kicker changed, split it by hand: ${kick}`);
const kick1 = kick.slice(0, kickAt), kick2 = kick.slice(kickAt + 1);
if (!/ 19$/.test(posadaEvent.dateLabel)) throw new Error(`date label does not end in 19: ${posadaEvent.dateLabel}`);
const dateWords = posadaEvent.dateLabel.replace(/ 19$/, "");
const whenLine = `${posadaEvent.timeLabel} · ${posadaEvent.venue}`;

// The cells: X | event | X. Rules run past the edges like the post's.
const COL_L = 285, COL_R = 915; // the centre square
const ROW_TOP = 30, ROW_BOT = 630 - STRIP_H + STRIP_FADE - 6;

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
${FONT_CSS}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1200px;height:630px;overflow:hidden}
body{position:relative;background:${PAPER};color:${INK};font-family:"Rubik"}
.rule{position:absolute;background:${INK};border-radius:2px}
.rule.h{height:4px}.rule.v{width:4px}
.strip{position:absolute;left:0;bottom:0;width:1200px;height:${STRIP_H}px;display:block;
  -webkit-mask-image:linear-gradient(to bottom,transparent 0,#000 ${STRIP_FADE}px);mask-image:linear-gradient(to bottom,transparent 0,#000 ${STRIP_FADE}px)}
.mark{position:absolute;display:block;width:${MARK_W}px;height:${MARK_H}px;top:${(ROW_TOP + ROW_BOT) / 2 - MARK_H / 2}px}
.col{position:absolute;left:${COL_L}px;width:${COL_R - COL_L}px;top:${ROW_TOP}px;height:${ROW_BOT - ROW_TOP}px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.title{font-family:"Mynerve";font-weight:400;font-size:100px;line-height:1.05;white-space:nowrap}
.kick{margin-top:22px;font-weight:700;font-size:32px;line-height:1.16;white-space:nowrap}
.kick span{display:block}
.date{margin-top:24px;font-weight:800;font-size:42px;line-height:1.1;white-space:nowrap;letter-spacing:-.005em}
.num{position:relative;display:inline-block;margin-left:.42em}
.ring{position:absolute;overflow:visible;pointer-events:none;left:-20px;top:-15px;width:calc(100% + 40px);height:calc(100% + 30px);transform:rotate(-4deg)}
.ring path{fill:none;stroke:${RED};stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke}
.when{margin-top:14px;font-weight:500;font-size:34px;line-height:1.2;white-space:nowrap}
</style></head><body>
<img class="strip" src="${STRIP_URI}" alt="">
<i class="rule h" style="left:-10px;right:-10px;top:${ROW_TOP}px;transform:rotate(-0.3deg)"></i>
<i class="rule v" style="top:${ROW_TOP - 14}px;height:${ROW_BOT - ROW_TOP + 10}px;left:${COL_L - 2}px;transform:rotate(0.45deg)"></i>
<i class="rule v" style="top:${ROW_TOP - 14}px;height:${ROW_BOT - ROW_TOP + 10}px;left:${COL_R - 2}px;transform:rotate(-0.4deg)"></i>
<img class="mark" style="left:${COL_L / 2 - MARK_W / 2}px" src="${MARK_URI}" width="${MARK_W}" height="${MARK_H}" alt="">
<img class="mark mark-r" style="left:${(1200 + COL_R) / 2 - MARK_W / 2}px" src="${MARK_URI}" width="${MARK_W}" height="${MARK_H}" alt="">
<div class="col">
  <h1 class="title">${esc(posadaEvent.name)}</h1>
  <p class="kick"><span>${esc(kick1)}</span><span>${esc(kick2)}</span></p>
  <p class="date">${esc(dateWords)} <span class="num">19<svg class="ring" viewBox="0 0 100 60" preserveAspectRatio="none"><path d="M78 6 C58 -1 18 2 7 20 C-3 38 18 57 52 56 C86 55 101 40 95 22 C90 9 68 3 46 5"/><path d="M84 10 C64 2 22 5 10 23 C2 40 24 54 55 53 C84 52 98 37 92 21"/></svg></span></p>
  <p class="when">${esc(whenLine)}</p>
</div>
<script>
document.fonts.ready.then(() => {
  const ink = (s) => { const rg = document.createRange(); rg.selectNodeContents(document.querySelector(s)); const r = rg.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; };
  const box = (s) => { const r = document.querySelector(s).getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; };
  const m = document.querySelector(".mark");
  document.body.dataset.report = JSON.stringify({
    mynerve: document.fonts.check('100px "Mynerve"', "Posadas"),
    loaded: [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family + " " + f.weight),
    title: ink(".title"), kick: ink(".kick"), date: ink(".date"), ring: box(".ring"), when: ink(".when"),
    mark: box(".mark"), markR: box(".mark-r"), markNatural: [m.naturalWidth, m.naturalHeight], strip: box(".strip"),
  });
});
</script>
</body></html>`;

const htmlPath = path.join(TMP, "lsp-posadas-og.html");
writeFileSync(htmlPath, html);
const url = pathToFileURL(htmlPath).href;
const common = [
  "--headless", `--user-data-dir=${PROFILE}`, "--window-size=1200,630", "--hide-scrollbars",
  "--virtual-time-budget=8000", "--disable-gpu", "--allow-file-access-from-files",
];

// Pass 1: fonts loaded; every line inside the centre square with margin and above the strip.
const dom = execFileSync(SHELL, [...common, "--dump-dom", url], { timeout: 60000, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
const raw = dom.match(/data-report="([^"]*)"/)?.[1];
if (!raw) throw new Error("render check did not run (no report in DOM)");
const report = JSON.parse(raw.replace(/&quot;/g, '"').replace(/&amp;/g, "&"));
console.log("render check", JSON.stringify(report));
if (!report.mynerve || !report.loaded.some((f) => f.startsWith("Mynerve"))) throw new Error("Mynerve did not load");
if (!report.loaded.some((f) => f.startsWith("Rubik 800"))) throw new Error("Rubik 800 did not load");
const stripTop = report.strip[1];
for (const key of ["title", "kick", "date", "ring", "when"]) {
  const [l, t, r, b] = report[key];
  if (l < COL_L + 24 || r > COL_R - 24 || t < ROW_TOP + 12) throw new Error(`${key} is not inside the centre square with margin: ${report[key]}`);
  if (b > stripTop + STRIP_FADE - 8) throw new Error(`${key} runs into the art strip: ${report[key]} vs strip top ${stripTop}`);
}
for (const key of ["mark", "markR"]) {
  const [l, t, r, b] = report[key];
  if (l < 20 || t < 20 || r > 1180 || b > 610) throw new Error(`${key} runs off the frame: ${report[key]}`);
}
{
  const [ml, mt, mr, mb] = report.mark;
  const [nw, nh] = report.markNatural;
  if (Math.abs((mr - ml) / (mb - mt) - nw / nh) > 0.03) throw new Error("mark aspect ratio changed");
}

// Pass 2: screenshot at 2x, downsample to 1200x630 sRGB JPEG.
const shot = path.join(TMP, "lsp-posadas-og@2x.png");
execFileSync(SHELL, [...common, "--force-device-scale-factor=2", `--screenshot=${shot}`, url], { timeout: 60000, stdio: "ignore" });
await sharp(shot)
  .extract({ left: 0, top: 0, width: 2400, height: 1260 })
  .resize(1200, 630, { kernel: "lanczos3" })
  .removeAlpha()
  .toColorspace("srgb")
  .jpeg({ quality: 88, mozjpeg: true, progressive: true, chromaSubsampling: "4:4:4" })
  .toFile(OUT);
const meta = await sharp(OUT).metadata();
console.log(`wrote ${path.relative(ROOT, OUT)} ${meta.width}x${meta.height} ${meta.space} channels=${meta.channels} ${(statSync(OUT).size / 1024).toFixed(0)} KB`);

// Proofs: 300 px wide and the centre square, as link previews crop it.
await sharp(OUT).resize(300).toFile(path.join(TMP, "proof-300.png"));
await sharp(OUT).extract({ left: 285, top: 0, width: 630, height: 630 }).toFile(path.join(TMP, "proof-square.png"));
console.log(`proofs in ${TMP}`);
