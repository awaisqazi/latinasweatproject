// Browser side of the LSP Bootcamp time gates: the homepage band and
// /events section (BootcampHomeBand.astro), the homepage carousel card
// (BootcampCarouselCard.astro), the /links card (BootcampLinksCard.astro) and
// the phase lines on /bootcamp itself.
//
//   - removes anything with data-bc-until once that instant has passed (the
//     end of Sun Jan 31, 2027, Central), so a build that is days old still
//     reads right;
//   - sets data-bc-phase ("before" | "on" | "after") on every [data-bc-phase]
//     root, which the page's CSS uses to show the right line and hide the
//     buy buttons after the end.
//
// Local testing only: on localhost or 127.0.0.1, ?now=<ISO> pretends it is
// that moment. The flag does nothing on the live site.
import { bootcampPhase } from "../data/bootcamp.js";

export function bootcampClock() {
  const local = ["localhost", "127.0.0.1"].includes(window.location.hostname);
  if (local) {
    const v = new URLSearchParams(window.location.search).get("now");
    const t = v ? Date.parse(v) : NaN;
    if (Number.isFinite(t)) return t;
  }
  return Date.now();
}

export function initBootcampPlacements() {
  const now = bootcampClock();
  document.querySelectorAll("[data-bc-until]").forEach((el) => {
    const t = Date.parse(el.getAttribute("data-bc-until") || "");
    if (Number.isFinite(t) && now >= t) el.remove();
  });
  const phase = bootcampPhase(now);
  document.querySelectorAll("[data-bc-phase]").forEach((el) => {
    el.setAttribute("data-bc-phase", phase);
  });
}
