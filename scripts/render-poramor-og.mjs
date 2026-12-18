// /poramor link share card (og:image) and the auto-reply's header card, in the page's own
// identity: a gallery wall and its wall label. Warm gallery white #f5f2ed, one deep red ink
// #9a1b1f, Rubik 600 / 400 and Rubik italic 400.
//
// Layout: the LSP X mark (scripts/mark_x_only.png, whole and unaltered) hangs on the left; the
// title "Por Amor / A Mi Pueblo" is set like wall vinyl in the centre, with a white wall label
// under it ("Latina artist showcase", "Call for submissions", "Submit by January 2, 2027"),
// the block centred on the card with open wall to the right. Every word sits inside the centre 630 px square so
// a square crop keeps it whole: the script measures the rendered type and fails otherwise.
//
// `--email` writes the auto-reply's header card instead
// (marketing/por-amor-a-mi-pueblo/email-card.jpg, 1200 x 400: the X mark and the title alone,
// large enough to read when a phone shows the card about 335 px wide): the same wall, no label
// and no call to action. The email body carries the details.
//
// Words come from src/data/porAmor.js (porAmorCard, porAmor), so after a change just re-run.
//
// Rendering: an HTML template rendered by Playwright's separate chrome-headless-shell binary
// (never the Chrome app), at device scale 2, downsampled with sharp. Rubik (latin subset,
// 400, 600, italic 400) is fetched from Google Fonts at run time and inlined; the first pass
// checks the faces loaded and every line's box.
//
// Usage: node scripts/render-poramor-og.mjs [--email]
import { mkdirSync, writeFileSync, readdirSync, existsSync, statSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import os from "node:os";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const sharp = require("sharp");

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const EMAIL = process.argv.includes("--email");
const W = 1200;
const H = EMAIL ? 400 : 630;
const OUT = EMAIL
  ? path.join(ROOT, "marketing/por-amor-a-mi-pueblo/email-card.jpg")
  : path.join(ROOT, "public/images/poramor/poramor-og.jpg");
const TMP = process.env.TMP_DIR || path.join(os.tmpdir(), "lsp-poramor-og");
const PROFILE = path.join(TMP, "prof");
mkdirSync(path.dirname(OUT), { recursive: true });
mkdirSync(PROFILE, { recursive: true });

const { porAmor, porAmorCard } = await import(pathToFileURL(path.join(ROOT, "src/data/porAmor.js")).href);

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
const FONT_CSS = await inlineFonts("family=Rubik:ital,wght@0,400;0,600;1,400");

// ---------- LSP X mark, embedded whole: no recolour, filter or blend ----------
const MARK_SRC = path.join(ROOT, "scripts/mark_x_only.png");
const MARK_URI = "data:image/png;base64," + readFileSync(MARK_SRC).toString("base64");
const markMeta = await sharp(MARK_SRC).metadata();
const MARK_H = EMAIL ? 156 : 128;
const MARK_W = +(MARK_H * (markMeta.width / markMeta.height)).toFixed(2);

// ---------- copy, from the data file ----------
const WALL = "#f5f2ed", INK = "#9a1b1f";
const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const title = porAmorCard.title; // "Por Amor A Mi Pueblo"
const cut = title.indexOf(" A ");
const titleLines = cut > 0 ? [title.slice(0, cut), title.slice(cut + 1)] : [title];
const [callLabel, submitLine] = porAmorCard.line.split(" · ");
const labelLines = EMAIL
  ? [porAmorCard.what, callLabel, `Showcase on ${porAmor.showcaseDateLabel}`]
  : [porAmorCard.what, callLabel, submitLine];

const SQ_L = (W - 630) / 2; // 285
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
${FONT_CSS}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${W}px;height:${H}px;overflow:hidden}
body{position:relative;background:${WALL};color:${INK};font-family:"Rubik"}
.mark{position:absolute;display:block;left:${EMAIL ? 96 : (SQ_L - MARK_W) / 2 - 4}px;top:${Math.round(H / 2 - MARK_H / 2)}px;width:${MARK_W}px;height:${MARK_H}px}
.col{position:absolute;left:${EMAIL ? 96 + MARK_W + 64 : SQ_L}px;width:${EMAIL ? W - (96 + MARK_W + 64) - 48 : 630}px;top:0;height:${H}px;display:flex;flex-direction:column;justify-content:center;align-items:${EMAIL ? "flex-start" : "center"}}
.col>*{align-self:${EMAIL ? "flex-start" : "center"}}
.inner{display:flex;flex-direction:column;align-items:flex-start}
.title{font-weight:600;font-size:${EMAIL ? 124 : 92}px;line-height:.98;letter-spacing:-.035em;white-space:nowrap}
.title span{display:block}
.label{margin-top:${EMAIL ? 34 : 40}px;background:#fff;padding:20px 26px 22px;width:max-content;font-size:24px;line-height:1.38}
.label p{white-space:nowrap}
.label .a{font-weight:600}
</style></head><body>
<img class="mark" src="${MARK_URI}" width="${MARK_W}" height="${MARK_H}" alt="">
<div class="col"><div class="inner">
  <h1 class="title">${titleLines.map((l) => `<span>${esc(l)}</span>`).join("")}</h1>
  ${EMAIL ? "<!--" : ""}<div class="label">${labelLines.map((l, i) => `<p class="${i === 0 ? "a" : ""}">${esc(l)}</p>`).join("")}</div>${EMAIL ? "-->" : ""}
</div></div>
<script>
document.fonts.ready.then(() => {
  const ink = (s) => { const out = []; document.querySelectorAll(s).forEach((el) => { const rg = document.createRange(); rg.selectNodeContents(el); const r = rg.getBoundingClientRect(); out.push([Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]); }); return out; };
  const box = (s) => { const r = document.querySelector(s).getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; };
  document.body.dataset.report = JSON.stringify({
    r600: document.fonts.check('600 84px "Rubik"', "Pueblo"),
    ri: document.fonts.check('italic 400 24px "Rubik"', "Call"),
    loaded: [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family + " " + f.style + " " + f.weight),
    lines: ink(".title span, .label p"), label: document.querySelector(".label") ? box(".label") : null, mark: box(".mark"),
    markNatural: [document.querySelector(".mark").naturalWidth, document.querySelector(".mark").naturalHeight],
  });
});
</script>
</body></html>`;

const htmlPath = path.join(TMP, EMAIL ? "poramor-email.html" : "poramor-og.html");
writeFileSync(htmlPath, html);
const url = pathToFileURL(htmlPath).href;
const common = [
  "--headless", `--user-data-dir=${PROFILE}`, `--window-size=${W},${H}`, "--hide-scrollbars",
  "--virtual-time-budget=8000", "--disable-gpu", "--allow-file-access-from-files",
];

// Pass 1: fonts loaded; every line and the label inside the centre 630 square with margin.
const dom = execFileSync(SHELL, [...common, "--dump-dom", url], { timeout: 60000, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
const raw = dom.match(/data-report="([^"]*)"/)?.[1];
if (!raw) throw new Error("render check did not run (no report in DOM)");
const report = JSON.parse(raw.replace(/&quot;/g, '"').replace(/&amp;/g, "&"));
console.log("render check", JSON.stringify(report));
if (!report.loaded.some((f) => f === "Rubik normal 600")) throw new Error("Rubik 600 did not load");
if (!EMAIL && !report.loaded.some((f) => f === "Rubik normal 400")) throw new Error("Rubik 400 did not load");
const SQ = { l: SQ_L, r: SQ_L + 630, t: Math.max(0, (H - 630) / 2), b: Math.min(H, (H + 630) / 2) };
// The email header card is never cropped to a square: its type only has to
// stay inside the frame. It carries the mark and the title alone, large, so
// both stay readable when a phone shows the card about 335 px wide.
for (const [l, t, r, b] of EMAIL ? [] : [...report.lines, report.label]) {
  if (l < SQ.l + 24 || r > SQ.r - 24 || t < SQ.t + 24 || b > SQ.b - 24)
    throw new Error(`type is not inside the centre square with margin: ${[l, t, r, b]}`);
}
if (EMAIL) for (const [l, t, r, b] of report.lines) {
  if (l < 48 || t < 32 || r > W - 48 || b > H - 32) throw new Error(`email card type runs too close to the frame: ${[l, t, r, b]}`);
}
for (const key of ["mark"]) {
  const [l, t, r, b] = report[key];
  if (l < 16 || t < 16 || r > W - 16 || b > H - 16) throw new Error(`${key} runs off the frame: ${report[key]}`);
  if (key === "mark" && !EMAIL && r > SQ.l - 16) throw new Error("mark too close to the type column");
}
{
  const [ml, mt, mr, mb] = report.mark;
  const [nw, nh] = report.markNatural;
  if (Math.abs((mr - ml) / (mb - mt) - nw / nh) > 0.03) throw new Error("mark aspect ratio changed");
}

// Pass 2: screenshot at 2x, downsample, sRGB JPEG.
const shot = path.join(TMP, EMAIL ? "poramor-email@2x.png" : "poramor-og@2x.png");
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
