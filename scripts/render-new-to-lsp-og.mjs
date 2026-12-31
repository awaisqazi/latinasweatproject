// /new-to-lsp link share card (og:image), in the page's own look: lavender
// ground, aubergine Gabarito headline, and the long pace line from the top of
// the page running edge to edge, slow waves to sharp peaks (levelLine in
// src/lib/classGuide.js). The LSP X mark (scripts/mark_x_only.png) sits whole
// and unaltered. Words sit inside the centre 600x600, so a square crop reads.
//
// Rendered by Playwright's separate chrome-headless-shell (never the Chrome
// app) at scale 2, then downsampled with sharp. The font is fetched from
// Google Fonts at run time; the script fails if it did not load.
//
// Output: public/images/og/new-to-lsp.png (1200x630)
// Usage: node scripts/render-new-to-lsp-og.mjs
import { mkdirSync, writeFileSync, readdirSync, existsSync, readFileSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import os from "node:os";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { levelLine } from "../src/lib/classGuide.js";

const sharp = createRequire(import.meta.url)("sharp");
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "public/images/og/new-to-lsp.png");
const TMP = process.env.TMP_DIR || path.join(os.tmpdir(), "lsp-new-to-lsp-og");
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
const LINE_H = 205;
const PART_W = 408; // three parts, running a little past both edges
const colors = ["#0c6b77", "#b84a00", "#b0124b"];
const line = colors
  .map((c, i) => `<path transform="translate(${-12 + i * PART_W} 0)" d="${levelLine(i + 1, PART_W, LINE_H)}" stroke="${c}"/>`)
  .join("");

const html = `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Gabarito:wght@800&display=block">
<style>*{box-sizing:border-box;margin:0;padding:0}html,body{width:1200px;height:630px;overflow:hidden}
body{position:relative;background:#ddd5f6;color:#2a1745}
.c{position:absolute;left:300px;width:600px;top:34px;text-align:center}
img{display:block;height:62px;margin:0 auto 14px}
h1{font:800 106px/.92 Gabarito;letter-spacing:-.025em;white-space:nowrap}
svg{position:absolute;left:0;top:414px;overflow:visible;fill:none;stroke-width:15;stroke-linejoin:round;stroke-linecap:round}
</style></head><body>
<div class="c"><img src="${mark}" alt=""><h1>New to LSP?<br>Find your<br>first class.</h1></div>
<svg width="1200" height="${LINE_H}" viewBox="0 0 1200 ${LINE_H}">${line}</svg>
<script>document.fonts.ready.then(()=>{document.body.dataset.fonts=[...document.fonts].filter(f=>f.status==="loaded").map(f=>f.family).join("|")})</script>
</body></html>`;
const file = path.join(TMP, "card.html");
writeFileSync(file, html);
const url = pathToFileURL(file).href;
const common = ["--headless", `--user-data-dir=${path.join(TMP, "prof")}`, "--window-size=1200,630", "--hide-scrollbars", "--virtual-time-budget=8000", "--disable-gpu"];
const dom = execFileSync(SHELL, [...common, "--dump-dom", url], { timeout: 60000, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
const fonts = dom.match(/data-fonts="([^"]*)"/)?.[1] || "";
if (!fonts.includes("Gabarito")) throw new Error(`font did not load: ${fonts}`);
const shot = path.join(TMP, "card@2x.png");
execFileSync(SHELL, [...common, "--force-device-scale-factor=2", `--screenshot=${shot}`, url], { timeout: 60000, stdio: "ignore" });
await sharp(shot).extract({ left: 0, top: 0, width: 2400, height: 1260 }).resize(1200, 630).removeAlpha()
  .png({ compressionLevel: 9 }).toFile(OUT);
console.log("wrote", path.relative(ROOT, OUT), statSync(OUT).size, "bytes");
