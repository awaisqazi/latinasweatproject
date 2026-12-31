// Filters, schedule links and pace lines for the class guide
// (src/data/classGuide.js). Used at build time and in the browser.

// The MarianaTek widget on /schedule keeps its state in the `_mt` parameter
// of the page address, filters included. Opening the page with that parameter
// set shows the schedule already filtered. If MarianaTek ever drops it, the
// link still opens the full schedule.
const WIDGET_PATH = "/schedule/daily/48541";
const LOCATION_ID = "48717";

/** Path (no leading slash) of the schedule, showing only these class types. */
export function schedulePath(typeIds = []) {
  const ids = [...new Set(typeIds)].filter(Boolean).sort((a, b) => a - b);
  if (!ids.length) return "schedule#class-levels";
  const state = `${WIDGET_PATH}?classType=${ids.join(",")}&locations=${LOCATION_ID}`;
  return `schedule?_mt=${encodeURIComponent(state)}#class-levels`;
}

/** level: 0 or null = any. need: "" or null = any. */
export function filterClasses(classes, { level = 0, need = "" } = {}) {
  return classes.filter(
    (c) => (!level || c.level === level) && (!need || c.needs.includes(need)),
  );
}

/** MarianaTek ids of the classes people can book now. */
export const bookableIds = (classes) =>
  classes.filter((c) => c.onSchedule && c.typeId).map((c) => c.typeId);

// ------------------------------------------------------------ pace lines --
// Effort over one class, drawn from the words in "Pace & Focus". A picture of
// the rhythm, not a measurement. Each returns effort 0 to 1 for t 0 to 1.
const sin = (t, n) => Math.sin(t * Math.PI * 2 * n);
const PACE = {
  rest: (t) => 0.13 + 0.05 * sin(t, 2),
  slow: (t) => 0.24 + 0.1 * sin(t, 3),
  steady: (t) => 0.4 + 0.09 * sin(t, 4),
  play: (t) => 0.3 + 0.1 * sin(t, 3) + 0.06 * sin(t, 7),
  flow: (t) => 0.5 + 0.22 * sin(t, 4),
  small: (t) => 0.5 + 0.09 * sin(t, 10),
  dance: (t) => 0.54 + 0.24 * Math.abs(sin(t, 4)) - 0.08,
  climb: (t) => 0.42 + 0.34 * t + 0.16 * sin(t, 6),
};
// Lines with corners: [t, effort] points.
const lift = [[0, 0.3]];
for (let i = 0; i < 5; i++) {
  const x = 0.04 + i * 0.19;
  const top = 0.66 + i * 0.07;
  lift.push([x, 0.3], [x + 0.035, top], [x + 0.095, top], [x + 0.13, 0.3]);
}
lift.push([1, 0.3]);
const burst = [[0, 0.3]];
for (let i = 0; i < 8; i++) {
  const x = 0.02 + i * 0.122;
  burst.push([x, 0.3], [x + 0.05, i % 2 ? 0.98 : 0.88], [x + 0.09, 0.32]);
}
burst.push([1, 0.3]);
const CORNERS = { lift, burst };

export const paceLines = [...Object.keys(PACE), ...Object.keys(CORNERS)];

/** SVG path for a pace line in a w by h box, with room for the stroke. */
export function paceLine(kind, w = 200, h = 48, pad = 3) {
  const at = ([t, e]) =>
    `${(pad + t * (w - 2 * pad)).toFixed(1)} ${(h - pad - e * (h - 2 * pad)).toFixed(1)}`;
  let points = CORNERS[kind];
  if (!points) {
    const f = PACE[kind];
    if (!f) throw new Error(`unknown pace line: ${kind}`);
    const steps = 96;
    points = Array.from({ length: steps + 1 }, (_, i) => [i / steps, f(i / steps)]);
  }
  return "M" + points.map(at).join("L");
}

/**
 * One third (part 1, 2 or 3) of the long line at the top of /new-to-lsp. Side
 * by side the three join into one line, from slow waves to sharp peaks.
 */
export function levelLine(part, w = 100, h = 60) {
  const base = (x) => 0.14 + 0.13 * x; // x runs 0 to 3 across the whole line
  const y = (e) => (h - 3 - e * (h - 6)).toFixed(1);
  if (part === 3) {
    const pts = [[0, base(2)]];
    for (let i = 0; i < 4; i++) {
      const x = 0.04 + i * 0.24;
      pts.push([x, base(2)], [x + 0.09, 0.8 + i * 0.06], [x + 0.17, base(2)]);
    }
    pts.push([1, base(2)]);
    return "M" + pts.map(([t, e]) => `${(t * w).toFixed(1)} ${y(e)}`).join("L");
  }
  const [amp, waves] = part === 1 ? [0.09, 1] : [0.24, 2];
  const steps = 60;
  return "M" + Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    return `${(t * w).toFixed(1)} ${y(base(part - 1 + t) + amp * sin(t, waves))}`;
  }).join("L");
}
