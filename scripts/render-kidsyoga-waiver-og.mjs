// /kidsyoga/waiver link share card (og:image), in the page's own look: a
// sky-blue floor seen from above, small yoga mats rolled out, the title in
// Grandstander. The LSP X mark (scripts/mark_x_only.png) sits whole and
// unaltered. Words sit inside the centre 600x600, so a square crop reads.
//
// Rendered by Playwright's separate chrome-headless-shell (never the Chrome
// app) at scale 2, then downsampled with sharp. Fonts are fetched from Google
// Fonts at run time; the script fails if they did not load.
//
// Output: public/images/kidsyoga/kidsyoga-waiver-og.jpg (1200x630)
// Usage: node scripts/render-kidsyoga-waiver-og.mjs
import { mkdirSync, writeFileSync, readdirSync, existsSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import os from "node:os";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const sharp = createRequire(import.meta.url)("sharp");
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "public/images/kidsyoga/kidsyoga-waiver-og.jpg");
const TMP = process.env.TMP_DIR || path.join(os.tmpdir(), "lsp-kidsyoga-og");
mkdirSync(path.dirname(OUT), { recursive: true });
mkdirSync(path.join(TMP, "prof"), { recursive: true });

function findHeadlessShell() {
  if (process.env.CHROME_HEADLESS_SHELL) return process.env.CHROME_HEADLESS_SHELL;
  const base = path.join(os.homedir(), "Library/Caches/ms-playwright");
  for (const d of readdirSync(base).filter((n) => n.startsWith("chromium_headless_shell-")).sort().reverse()) {
    const p = path.join(base, d, "chrome-headless-shell-mac-arm64/chrome-headless-shell");
    if (existsSync(p)) return p;
  }
  throw new Error("Playwright chrome-headless-shell not found");
}
const SHELL = findHeadlessShell();

const mark = "data:image/png;base64," + readFileSync(path.join(ROOT, "scripts/mark_x_only.png")).toString("base64");
const mats = [
  [40, 420, "#e8452f", "#c2331f"],
  [168, 318, "#ffc72e", "#e2a60c"],
  [922, 350, "#f58ab0", "#dd6a94"],
  [1050, 452, "#5a43b5", "#453193"],
];
const mat = ([x, len, color, roll]) => `<rect x="${x}" y="-10" width="110" height="${len}" fill="${color}"/>
<rect x="${x - 5}" y="${len - 22}" width="120" height="32" rx="16" fill="${roll}"/>
<rect x="${x + 8}" y="${len - 15}" width="94" height="5" rx="2.5" fill="#fff" opacity=".35"/>`;
const sock = (t) => `<g transform="${t}" fill="#fff" stroke="#1c2452" stroke-width="2.6" stroke-linejoin="round">
<path d="M0 0h20v28c0 4 2 6 6 8l8 4c8 4 6 16-4 16H12C4 56 0 51 0 44Z"/><path d="M0 9h20" fill="none" stroke="#e8452f" stroke-width="5"/></g>`;

const html = `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Grandstander:wght@800&family=Rubik:wght@500&display=block">
<style>*{box-sizing:border-box;margin:0;padding:0}html,body{width:1200px;height:630px;overflow:hidden}
body{position:relative;background:#bfe4f4;color:#1c2452}
svg{position:absolute;inset:0}
.c{position:absolute;left:310px;width:580px;top:0;height:630px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
h1{font:800 124px/.95 Grandstander;letter-spacing:-.02em}
p{font:500 36px/1.3 Rubik;margin-top:26px}
img{height:92px;margin-top:36px}</style></head><body>
<svg width="1200" height="630" viewBox="0 0 1200 630">${mats.map(mat).join("")}
${sock("translate(184 372) rotate(-7) scale(1.5)")}${sock("translate(240 392) rotate(9) scale(1.5)")}</svg>
<div class="c"><h1>Kids Yoga<br>waiver</h1><p>Sign once for every class in 2027</p><img src="${mark}" alt=""></div>
<script>document.fonts.ready.then(()=>{document.body.dataset.fonts=[...document.fonts].filter(f=>f.status==="loaded").map(f=>f.family).join("|")})</script>
</body></html>`;
const file = path.join(TMP, "card.html");
writeFileSync(file, html);
const url = pathToFileURL(file).href;
const common = ["--headless", `--user-data-dir=${path.join(TMP, "prof")}`, "--window-size=1200,630", "--hide-scrollbars", "--virtual-time-budget=8000", "--disable-gpu"];
const dom = execFileSync(SHELL, [...common, "--dump-dom", url], { timeout: 60000, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
const fonts = dom.match(/data-fonts="([^"]*)"/)?.[1] || "";
if (!fonts.includes("Grandstander") || !fonts.includes("Rubik")) throw new Error(`fonts did not load: ${fonts}`);
const shot = path.join(TMP, "card@2x.png");
execFileSync(SHELL, [...common, "--force-device-scale-factor=2", `--screenshot=${shot}`, url], { timeout: 60000, stdio: "ignore" });
await sharp(shot).extract({ left: 0, top: 0, width: 2400, height: 1260 }).resize(1200, 630).removeAlpha()
  .jpeg({ quality: 88, mozjpeg: true, chromaSubsampling: "4:4:4" }).toFile(OUT);
console.log("wrote", path.relative(ROOT, OUT));
