// LSP Giving Tuesday: an instructor's colour theme for the render scripts
// (render-giving-instructor-og.mjs, render-giving-instructor-kit.mjs and the
// untracked match graphics script). One source of truth shared with the site:
// src/data/givingThemes.json (the site reads it through
// src/lib/givingTuesday/theme.js).
//
// themeFor(slug) -> { key, sun, onSun, logo, isDefault }. The default theme is
// the yellow look, unchanged.
// themedLogo(trimmedLogoPng, theme) -> the logo PNG to draw on that theme:
// the same buffer for "ink"; for "white", every dark pixel (the black X and
// the wordmark) turned white with its own alpha kept, the orange sun as it is.
import { readFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const sharp = require("sharp");

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const THEMES_FILE = path.join(ROOT, "src/data/givingThemes.json");
const data = JSON.parse(readFileSync(THEMES_FILE, "utf8"));
if (!data.themes?.[data.default]) throw new Error(`givingThemes.json: default theme "${data.default}" missing`);
for (const [slug, key] of Object.entries(data.bySlug || {})) {
  if (!data.themes[key]) throw new Error(`givingThemes.json: ${slug} uses unknown theme "${key}"`);
}

export function themeFor(slug) {
  const key = data.bySlug?.[slug] || data.default;
  const t = data.themes[key];
  return { key, sun: t.sun, onSun: t.onSun, logo: t.logo || "ink", matchImages: t.matchImages || null, isDefault: key === data.default };
}

// The palette as a stable string, for the renderers' input hashes.
export const themeHashPart = (t) => JSON.stringify({ key: t.key, sun: t.sun, onSun: t.onSun, logo: t.logo });

export async function themedLogo(pngBuf, theme) {
  if (theme.logo !== "white") return pngBuf;
  const { data: px, info } = await sharp(pngBuf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < px.length; i += 4) {
    if (Math.max(px[i], px[i + 1], px[i + 2]) < 128) px[i] = px[i + 1] = px[i + 2] = 255;
  }
  return sharp(px, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
}
