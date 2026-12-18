// Browser side of the Por Amor A Mi Pueblo time gates: the /events featured
// section, the /links card, the homepage carousel card, and the Q&A line on
// /poramor itself. Anything carrying data-pa-until is removed once that
// instant has passed, so a build that is days old still reads right.
//
// Local testing only: on localhost or 127.0.0.1, ?now=<ISO> pretends it is
// that moment. The flag does nothing on the live site.

export function porAmorClock() {
  const local = ["localhost", "127.0.0.1"].includes(window.location.hostname);
  if (local) {
    const v = new URLSearchParams(window.location.search).get("now");
    const t = v ? Date.parse(v) : NaN;
    if (Number.isFinite(t)) return t;
  }
  return Date.now();
}

export function initPorAmorPlacements() {
  const now = porAmorClock();
  document.querySelectorAll("[data-pa-until]").forEach((el) => {
    const t = Date.parse(el.getAttribute("data-pa-until") || "");
    if (Number.isFinite(t) && now >= t) el.remove();
  });
}
