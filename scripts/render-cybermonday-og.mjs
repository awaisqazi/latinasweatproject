// /cybermonday link share card (og:image), in the look of the owner's revised
// flyer (marketing/cyber-monday-2026/flyer-v2.png; the first flyer.png is kept
// but is no longer the source of the look): a flat yellow page (#FFDE59), the
// flyer's flat red "caution tape" (#C41007) printed with "MEGA SALE" in dark
// tracked caps (#2F2F2F, Poppins 600), two tapes crossing behind the LSP X
// mark at the top and two crossing at the bottom, and the deals in the
// flyer's italic voice, in ink. Nothing is copied from the flyer as a raster.
//
// Layout: every real word sits in the centre 600 x 630 column (x 300-900) with
// margin, so the card also reads as a centre square crop: the X mark at the
// top centre over the crossing tapes, "Cyber Monday / Mega Sale" (Poppins
// italic 500), "Nov 30 to Dec 4" (Roboto 500) and three deals (Poppins italic
// 300, regular price struck through). Two tapes run off the left and right
// edges above the title; at the bottom a near-flat tape runs under the last
// deal line with clear yellow between, crossed by a steep one in the bottom
// right corner. None touches copy (the render check measures it). The mark is
// scripts/mark_x_only.png, whole and unaltered; a white disc and line sit
// behind its transparent window and slit (the flyer's white), so neither the
// yellow nor the tape shows through them.
//
// Copy comes from src/data/cyberMonday.js, so after a change just re-run this
// script.
//
// Rendering: an HTML template rendered by Playwright's separate
// chrome-headless-shell binary (never the Chrome app), at device scale 2, then
// downsampled to 1200x630 JPEG with sharp. Poppins and Roboto (latin subset)
// are fetched from Google Fonts at run time and inlined as data URIs; a first
// headless pass checks that the faces loaded and that every line sits inside
// the centre column with margin, and the script fails loudly if not.
//
// Output: public/images/cybermonday/cybermonday-og.jpg (1200x630)
//
// Usage: node scripts/render-cybermonday-og.mjs
import { mkdirSync, writeFileSync, readdirSync, existsSync, statSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import os from "node:os";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const sharp = require("sharp");

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = path.join(ROOT, "public/images/cybermonday");
const OUT = path.join(OUT_DIR, "cybermonday-og.jpg");
const TMP = process.env.TMP_DIR || path.join(os.tmpdir(), "lsp-cybermonday-og");
const PROFILE = path.join(TMP, "prof");
mkdirSync(OUT_DIR, { recursive: true });
mkdirSync(PROFILE, { recursive: true });

const { cyberMonday, cyberMondayDeals } = await import(pathToFileURL(path.join(ROOT, "src/data/cyberMonday.js")).href);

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
const FONT_CSS = [
  await inlineFonts("family=Poppins:ital,wght@0,600;1,300;1,500"),
  await inlineFonts("family=Roboto:wght@500"),
].join("\n");

// ---------- LSP X mark, embedded whole: no recolour, filter or blend ----------
const MARK_SRC = path.join(ROOT, "scripts/mark_x_only.png");
const MARK_URI = "data:image/png;base64," + readFileSync(MARK_SRC).toString("base64");
const markMeta = await sharp(MARK_SRC).metadata();
const MARK_W = 196;
const MARK_H = +(MARK_W * (markMeta.height / markMeta.width)).toFixed(2);
const MARK_TOP = 20;

// ---------- copy, from the data file ----------
// Sampled from flyer-v2.png.
const PAPER = "#ffde59", INK = "#000000", TAPE = "#c41007", TAPE_INK = "#2f2f2f", WHITE = "#ffffff";
const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const byId = Object.fromEntries(cyberMondayDeals.map((d) => [d.id, d]));
const gift = byId.giftcards.lines[0];
const unlimited = byId.unlimited.lines[0];
const pack = byId.classpacks.lines[1];
const deals = [
  `${esc(gift.name)}, pay ${esc(gift.pay)}`,
  `${esc(unlimited.name)} <s>${esc(unlimited.was)}</s> ${esc(unlimited.now)}`,
  `${esc(pack.name)} <s>${esc(pack.was)}</s> ${esc(pack.now)}`,
];
const run = "MEGA SALE ".repeat(16);
// A tape: centre (cx, cy), angle in degrees, thickness th.
const tape = (cls, cx, cy, deg, th) =>
  `<div class="tape ${cls}" style="left:${cx - 900}px;top:${cy - th / 2}px;height:${th}px;transform:rotate(${deg}deg)"><span style="font-size:${(th * 0.36).toFixed(1)}px;line-height:${th}px">${run}</span></div>`;

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
${FONT_CSS}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1200px;height:630px;overflow:hidden}
body{position:relative;background:${PAPER};color:${INK};font-family:"Roboto"}
.tape{position:absolute;width:1800px;background:${TAPE};overflow:hidden;transform-origin:50% 50%}
.tape span{display:block;width:max-content;white-space:pre;font-family:"Poppins";font-weight:600;letter-spacing:.34em;word-spacing:1.7em;color:${TAPE_INK};transform:translateX(-7%)}
.mark{position:absolute;left:${600 - MARK_W / 2}px;top:${MARK_TOP}px;width:${MARK_W}px;height:${MARK_H}px}
.mark img{position:relative;display:block;width:100%;height:100%}
.mark i{position:absolute;background:${WHITE}}
.hole{left:50.2%;top:52.9%;width:26.6%;aspect-ratio:1;border-radius:50%;transform:translate(-50%,-50%)}
.slit{left:17.9%;width:64.6%;top:51.1%;height:2.4%}
.col{position:absolute;left:300px;top:${MARK_TOP + MARK_H + 44}px;width:600px;text-align:center}
h1{font-family:"Poppins";font-style:italic;font-weight:500;font-size:70px;line-height:1.0;letter-spacing:-.01em}
h1 span{display:block;white-space:nowrap}
.when{margin-top:14px;font-weight:500;font-size:30px;line-height:1.2;white-space:nowrap}
.deals{margin-top:16px;font-family:"Poppins";font-style:italic;font-weight:300;font-size:29px;line-height:1.32}
.deals p{white-space:nowrap}
s{text-decoration-thickness:2px}
</style></head><body>
${tape("ta", 600, 110, 10, 40)}
${tape("tb", 600, 160, -1.6, 40)}
${tape("td", 600, 606, -1.2, 40)}
${tape("tc", 1110, 556, -24, 40)}
<div class="mark"><i class="hole"></i><i class="slit"></i><img src="${MARK_URI}" alt=""></div>
<div class="col">
  <h1><span>Cyber Monday</span><span>Mega Sale</span></h1>
  <p class="when">${esc(cyberMonday.rangeLabel)}</p>
  <div class="deals">${deals.map((d) => `<p>${d}</p>`).join("")}</div>
</div>
<script>
document.fonts.ready.then(() => {
  const ink = (el) => { const rg = document.createRange(); rg.selectNodeContents(el); const r = rg.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; };
  const lines = [...document.querySelectorAll("h1 span, .when, .deals p")].map(ink);
  // Lowest point of the top tapes inside the copy column, and the corner tape's
  // leftmost-top point (from their transformed corners).
  const corners = (el) => { const r = el.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; };
  document.body.dataset.report = JSON.stringify({
    loaded: [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family + " " + f.style + " " + f.weight),
    lines,
    mark: corners(document.querySelector(".mark img")),
    markNatural: [document.querySelector(".mark img").naturalWidth, document.querySelector(".mark img").naturalHeight],
  });
});
</script>
</body></html>`;

const htmlPath = path.join(TMP, "cybermonday-og.html");
writeFileSync(htmlPath, html);
const url = pathToFileURL(htmlPath).href;
const common = [
  "--headless", `--user-data-dir=${PROFILE}`, "--window-size=1200,630", "--hide-scrollbars",
  "--virtual-time-budget=8000", "--disable-gpu", "--allow-file-access-from-files",
];

// Pass 1: fonts really loaded; every line inside the centre column with margin.
const dom = execFileSync(SHELL, [...common, "--dump-dom", url], { timeout: 60000, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
const raw = dom.match(/data-report="([^"]*)"/)?.[1];
if (!raw) throw new Error("render check did not run (no report in DOM)");
const report = JSON.parse(raw.replace(/&quot;/g, '"').replace(/&amp;/g, "&"));
console.log("render check", JSON.stringify(report));
for (const f of ["Poppins italic 500", "Poppins italic 300", "Poppins normal 600", "Roboto normal 500"]) {
  if (!report.loaded.some((x) => x.startsWith(f))) throw new Error(`${f} did not load`);
}
report.lines.forEach(([l, t, r, b], i) => {
  if (l < 330 || r > 870 || t < 210 || b > 562) throw new Error(`line ${i} is outside the centre column with margin: ${[l, t, r, b]}`);
});
{
  const [l, t, r, b] = report.mark;
  const [nw, nh] = report.markNatural;
  if (Math.abs((r - l) / (b - t) - nw / nh) > 0.03) throw new Error("mark aspect ratio changed");
  if (t < 8 || l < 330 || r > 870) throw new Error(`mark is not inside the centre with margin: ${report.mark}`);
}

// Pass 2: screenshot at 2x, downsample to 1200x630 sRGB JPEG.
const shot = path.join(TMP, "cybermonday-og@2x.png");
execFileSync(SHELL, [...common, "--force-device-scale-factor=2", `--screenshot=${shot}`, url], { timeout: 60000, stdio: "ignore" });
await sharp(shot)
  .extract({ left: 0, top: 0, width: 2400, height: 1260 })
  .resize(1200, 630, { kernel: "lanczos3" })
  .removeAlpha()
  .toColorspace("srgb")
  .jpeg({ quality: 88, mozjpeg: true, progressive: true, chromaSubsampling: "4:4:4" })
  .toFile(OUT);
const meta = await sharp(OUT).metadata();
const kb = (statSync(OUT).size / 1024).toFixed(0);
console.log(`wrote ${path.relative(ROOT, OUT)} ${meta.width}x${meta.height} ${meta.space} channels=${meta.channels} ${kb} KB`);
