// LSP Giving Tuesday: an instructor's colour theme on the site. Same source of
// truth as the render scripts (src/data/givingThemes.json, read there by
// scripts/giving-themes.mjs). Only that person's OWN surfaces use it: their
// kit page images and frames, their memory-week templates, the match graphics
// their kit offers, and the accents of their /give/<slug> page. Campaign-wide
// surfaces never call this.
import data from "../../data/givingThemes.json";

/** { key, sun, onSun, logo, matchImages, isDefault } for a slug. */
export function givingThemeFor(slug) {
  const key = (slug && data.bySlug?.[slug]) || data.default;
  const t = data.themes[key] || data.themes[data.default];
  return { key, sun: t.sun, onSun: t.onSun, logo: t.logo || "ink", matchImages: t.matchImages || null, isDefault: key === data.default };
}

/**
 * Inline CSS custom properties for a themed wrapper: --gt-sun (the ground)
 * and --gt-on-sun (type and marks on it). "" for the default theme, so the
 * yellow pages render exactly as before.
 */
export function givingThemeStyle(slug) {
  const t = givingThemeFor(slug);
  return t.isDefault ? "" : `--gt-sun:${t.sun};--gt-on-sun:${t.onSun};`;
}

/** The match graphics a kit offers: the theme's own, or the shared ones. */
export function givingMatchImages(slug, shared) {
  const t = givingThemeFor(slug);
  return t.matchImages ? { ...shared, ...t.matchImages } : shared;
}
