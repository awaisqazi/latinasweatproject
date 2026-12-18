// /bootcamp link share card (og:image), 1200 x 630, in the page's own identity (the owner's
// Canva design for LSP Bootcamp). Colours come from bootcampTheme in src/data/bootcamp.js (the
// one place they live): warm white ground, forest green, amber tape, cool grey cells, ink.
//
// Layout: the LSP X mark (scripts/mark_x_only.png, whole and unaltered) on the left; in the
// centre column the overline "21 Day Self Care Challenge" in green italic caps between two green
// rules, "LSP BOOTCAMP" in Archivo 800 italic caps on the slanted amber tape, the forest green
// date bar, the two schedule lines and the buy-in line; on the right a small three-week grid (a
// green week block, six cool grey days and an amber Sunday per row), decoration only. Every
// word sits inside the centre 630 px square so a square crop keeps it whole: the script
// measures the rendered type and fails otherwise.
//
// Words come from src/data/bootcamp.js (bootcampCard), so after a change just re-run.
//
// Rendering: an HTML template rendered by Playwright's separate chrome-headless-shell binary
// (never the Chrome app), at device scale 2, downsampled with sharp. Archivo 800 italic and
// Montserrat 600/800 (latin subset) are fetched from Google Fonts at run time and inlined; the first pass
// checks the faces loaded and every line's box.
//
// Usage: node scripts/render-bootcamp-og.mjs
import { mkdirSync, writeFileSync, readdirSync, existsSync, statSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import os from "node:os";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const sharp = require("sharp");

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const W = 1200;
const H = 630;
const OUT = path.join(ROOT, "public/images/bootcamp/bootcamp-og.jpg");
const TMP = process.env.TMP_DIR || path.join(os.tmpdir(), "lsp-bootcamp-og");
const PROFILE = path.join(TMP, "prof");
mkdirSync(path.dirname(OUT), { recursive: true });
mkdirSync(PROFILE, { recursive: true });

const { bootcampCard, bootcampTheme } = await import(pathToFileURL(path.join(ROOT, "src/data/bootcamp.js")).href);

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
const FONT_CSS = await inlineFonts("family=Archivo:ital,wght@1,800&family=Montserrat:wght@600;800");

// ---------- LSP X mark, embedded whole: no recolour, filter or blend ----------
const MARK_SRC = path.join(ROOT, "scripts/mark_x_only.png");
const MARK_URI = "data:image/png;base64," + readFileSync(MARK_SRC).toString("base64");
const markMeta = await sharp(MARK_SRC).metadata();
const MARK_H = 120;
const MARK_W = +(MARK_H * (markMeta.width / markMeta.height)).toFixed(2);

// ---------- copy and colours, from the data file ----------
const T = bootcampTheme;
const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;");

const SQ_L = (W - 630) / 2; // 285
// Decoration (right): three week rows as on the page, a green week block, six
// weekday cells and the amber Sunday.
const CELL = 22, GAP = 5, WEEK = 34;
const gridW = WEEK + GAP + 7 * CELL + 6 * GAP;
const gridH = 3 * CELL + 2 * GAP;
const gridL = SQ_L + 630 + Math.round((W - SQ_L - 630 - gridW) / 2) + 2;
const cells = [];
for (let r = 0; r < 3; r++) {
  const top = r * (CELL + GAP);
  cells.push(`<i style="left:0;top:${top}px;width:${WEEK}px;background:${T.green}"></i>`);
  for (let c = 0; c < 7; c++)
    cells.push(`<i style="left:${WEEK + GAP + c * (CELL + GAP)}px;top:${top}px;width:${CELL}px;background:${c === 6 ? T.amber : T.cell}"></i>`);
}

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
${FONT_CSS}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${W}px;height:${H}px;overflow:hidden}
body{position:relative;background:${T.white};color:${T.ink};font-family:"Montserrat"}
.mark{position:absolute;display:block;left:${(SQ_L - MARK_W) / 2 - 4}px;top:${Math.round(H / 2 - MARK_H / 2)}px;width:${MARK_W}px;height:${MARK_H}px}
.grid{position:absolute;left:${gridL}px;top:${Math.round(H / 2 - gridH / 2)}px;width:${gridW}px;height:${gridH}px}
.grid i{position:absolute;height:${CELL}px;border-radius:5px}
.col{position:absolute;left:${SQ_L}px;width:630px;top:0;height:${H}px;display:flex;flex-direction:column;justify-content:center;align-items:center}
.inner{display:flex;flex-direction:column;align-items:center;width:560px}
.over{display:flex;align-items:center;gap:14px;width:100%;color:${T.green};font-family:"Archivo";font-style:italic;font-weight:800;text-transform:uppercase;font-size:25px;letter-spacing:.02em;white-space:nowrap}
.over::before,.over::after{content:"";flex:1;height:3px;background:${T.green}}
.over span{white-space:nowrap}
.title{margin-top:10px;font-family:"Archivo";font-weight:800;font-style:italic;text-transform:uppercase;font-size:60px;line-height:1}
.title span{display:inline-block;word-spacing:.12em;white-space:nowrap;position:relative;z-index:0;padding:.08em .45em .04em .32em}
.title span::before{content:"";position:absolute;inset:0;z-index:-1;background:${T.amber};transform:skewX(-14deg)}
.bar{margin-top:24px;width:100%;text-align:center;background:${T.green};color:#fff;border-radius:12px;padding:12px 20px 11px;font-weight:800;font-size:27px;letter-spacing:.05em;text-transform:uppercase;white-space:nowrap}
.lines{margin-top:22px;font-weight:600;font-size:24px;line-height:1.38;text-align:center}
.lines p{white-space:nowrap}
.buy{margin-top:12px;font-weight:800;font-size:22px;white-space:nowrap;text-align:center}
</style></head><body>
<img class="mark" src="${MARK_URI}" width="${MARK_W}" height="${MARK_H}" alt="">
<div class="grid" aria-hidden="true">${cells.join("")}</div>
<div class="col"><div class="inner">
  <p class="over"><span>${esc(bootcampCard.subtitle)}</span></p>
  <h1 class="title"><span>${esc(bootcampCard.title)}</span></h1>
  <p class="bar">${esc(bootcampCard.dateBar)}</p>
  <div class="lines">${bootcampCard.lines.map((l) => `<p>${esc(l)}</p>`).join("")}</div>
  <p class="buy">${esc(bootcampCard.buyIn)}</p>
</div></div>
<script>
document.fonts.ready.then(() => {
  const box = (el) => { const r = el.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; };
  const ink = (el) => { const rg = document.createRange(); rg.selectNodeContents(el); return box(rg); };
  document.body.dataset.report = JSON.stringify({
    loaded: [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family + " " + f.style + " " + f.weight),
    lines: [...document.querySelectorAll(".over, .title span, .bar, .lines p, .buy")].map(box),
    words: [...document.querySelectorAll(".over span, .title span, .bar, .lines p, .buy")].map(ink),
    mark: box(document.querySelector(".mark")), grid: box(document.querySelector(".grid")),
    markNatural: [document.querySelector(".mark").naturalWidth, document.querySelector(".mark").naturalHeight],
  });
});
</script>
</body></html>`;

const htmlPath = path.join(TMP, "bootcamp-og.html");
writeFileSync(htmlPath, html);
const url = pathToFileURL(htmlPath).href;
const common = [
  "--headless", `--user-data-dir=${PROFILE}`, `--window-size=${W},${H}`, "--hide-scrollbars",
  "--virtual-time-budget=8000", "--disable-gpu", "--allow-file-access-from-files",
];

// Pass 1: fonts loaded; every line inside the centre 630 square with margin.
const dom = execFileSync(SHELL, [...common, "--dump-dom", url], { timeout: 60000, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
const raw = dom.match(/data-report="([^"]*)"/)?.[1];
if (!raw) throw new Error("render check did not run (no report in DOM)");
const report = JSON.parse(raw.replace(/&quot;/g, '"').replace(/&amp;/g, "&"));
console.log("render check", JSON.stringify(report));
for (const f of ["Montserrat normal 600", "Montserrat normal 800", "Archivo italic 800"])
  if (!report.loaded.includes(f)) throw new Error(`${f} did not load`);
const SQ = { l: SQ_L, r: SQ_L + 630, t: 0, b: H };
for (const [l, t, r, b] of [...report.lines, ...report.words]) {
  if (l < SQ.l + 20 || r > SQ.r - 20 || t < SQ.t + 24 || b > SQ.b - 24)
    throw new Error(`type is not inside the centre square with margin: ${[l, t, r, b]}`);
}
for (const key of ["mark", "grid"]) {
  const [l, t, r, b] = report[key];
  if (l < 16 || t < 16 || r > W - 16 || b > H - 16) throw new Error(`${key} runs off the frame: ${report[key]}`);
}
if (report.mark[2] > SQ.l - 12) throw new Error("mark too close to the type column");
if (report.grid[0] < SQ.r + 12) throw new Error("grid too close to the type column");
{
  const [ml, mt, mr, mb] = report.mark;
  const [nw, nh] = report.markNatural;
  if (Math.abs((mr - ml) / (mb - mt) - nw / nh) > 0.03) throw new Error("mark aspect ratio changed");
}

// Pass 2: screenshot at 2x, downsample, sRGB JPEG.
const shot = path.join(TMP, "bootcamp-og@2x.png");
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
