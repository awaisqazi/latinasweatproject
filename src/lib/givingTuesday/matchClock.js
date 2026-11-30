// Browser side of the LSP Giving Tuesday donor match (Nov 30 to Dec 1, 2026)
// for the Svelte pages (/givingtuesday, /give, the kit). Their .astro pages
// pass the build-time answer as the `matchOn` prop (so the server HTML and
// hydration agree); on mount and on each clock tick the component asks this
// instead, so a stale build drops the match once Dec 1 ends in Chicago.
// Dev only (stripped from production by import.meta.env.DEV): ?now=YYYY-MM-DD
// (noon in Chicago that day) or an ISO instant.
import { givingMatchShowing, parseDevNow } from "../../data/givingTuesday.js";

export function matchClock() {
  if (import.meta.env.DEV) {
    const t = parseDevNow(new URLSearchParams(window.location.search).get("now"));
    if (t != null) return t;
  }
  return Date.now();
}

export function matchOnNow() {
  return givingMatchShowing(matchClock());
}
