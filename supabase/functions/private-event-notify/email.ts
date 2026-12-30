// The email an instructor gets about a private event. Pure: no network, no
// environment, so the dashboard preview, the tests and the sent email are the
// same text.
//
// It only knows the fields in EventDetails, which the database fills from one
// fixed list (app_private.private_event_email_details). The client's phone,
// email and form answers, and staff's internal notes, are not among them.
// There is no pay figure anywhere in this tool, so the email says so.
//
// It never says what staff did not fill in: an empty field has no line.
//
// Built to be answered in ten seconds on a phone: the question with the day,
// one line with what, when and arrival, then Yes and No. Everything else is
// below, with Yes and No again at the end.
//
// Layout and colors follow the dashboard invite email.

export type EventDetails = {
  event_name: string;
  date: string; // YYYY-MM-DD
  start: string; // HH:MM, Chicago time
  minutes: number;
  arrive_minutes: number;
  stay_minutes: number;
  format: string | null;
  place: string;
  address: string | null;
  in_class: boolean;
  guests: number | null;
  audience: string[];
  bring: string | null;
  note: string | null;
  with: string[];
};

export type NoticeState = {
  kind: "assign" | "update" | "cancel" | null;
  cause: "event_cancelled" | "not_needed" | null;
  ask: boolean;
  name: string;
  to: string | null;
  details: EventDetails;
  previous: EventDetails | null;
};

export const REPLY_TO = "collab@latinasweatproject.com";
/** The mailer attaches the logo under this id. */
export const LOGO_SRC = "cid:lsplogo";
const SITE = "https://latinasweatproject.com";
const STUDIO = "Mural Park, 924 W 19th Place, 4th floor, Chicago, IL 60608";
const AUDIENCE: Record<string, string> = {
  beginners: "Beginners",
  kids: "Kids",
  seniors: "Seniors",
  spanish: "Spanish speakers",
};

const C = {
  page: "#F3EEEA", card: "#FFFFFF", band: "#1E1E1E", gold: "#FFBD59",
  ink: "#1E1E1E", body: "#3A3532", muted: "#6F6760", rule: "#E4DDD6", foot: "#F7F3EF",
};
const FONT = "'Helvetica Neue', Helvetica, Arial, sans-serif";
const SERIF = "Fraunces, Georgia, 'Times New Roman', serif";

export function esc(value: unknown): string {
  return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

/** One line: no line breaks or control characters (subjects, headings, links). */
function line(value: unknown): string {
  // deno-lint-ignore no-control-regex
  return String(value ?? "").replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, " ").replace(/\s+/g, " ").trim();
}

function dateText(date: string, size: "full" | "day" | "short"): string {
  const opts: Intl.DateTimeFormatOptions = size === "short"
    ? { weekday: "short", month: "short", day: "numeric" }
    : { weekday: "long", month: "long", day: "numeric", ...(size === "full" ? { year: "numeric" } : {}) };
  return new Intl.DateTimeFormat("en-US", { ...opts, timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));
}

function clock(total: number): string {
  const m = ((total % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const text = `${h % 12 || 12}:${String(m % 60).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
  return total < 0 ? `${text} the day before` : total >= 1440 ? `${text} the next day` : text;
}

function words(list: string[]): string {
  return list.length < 3 ? list.join(" and ") : `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}`;
}

type Row = { label: string; value: string };

/** Every detail, in the order someone needs it. Values are plain text. */
export function detailRows(d: EventDetails): Row[] {
  const [h, m] = d.start.split(":").map(Number);
  const start = h * 60 + m;
  const end = start + d.minutes;
  const offSite = d.place === "Off site";
  const rows: Row[] = [
    { label: "Event", value: line(d.event_name) },
    { label: "Date", value: dateText(d.date, "full") },
    // Joining a regular class adds nothing around it, here as in the check.
    ...(d.in_class ? [] : [{ label: "Please arrive by", value: clock(start - d.arrive_minutes) }]),
    { label: "You teach", value: `${clock(start)} to ${clock(end)} (${d.minutes} minutes)` },
  ];
  if (d.stay_minutes && !d.in_class) rows.push({ label: "Please stay until", value: clock(end + d.stay_minutes) });
  const joins = d.in_class ? "The group is joining a class on the regular schedule." : "";
  if (line(d.format) || joins) rows.push({ label: "Class", value: [line(d.format), joins].filter(Boolean).join(". ") });
  // Sending is blocked while an off-site event has no address.
  if (!offSite || d.address) rows.push({ label: "Where", value: offSite ? String(d.address) : `${d.place}, ${STUDIO}` });
  if (d.guests) rows.push({ label: "Expected guests", value: `About ${d.guests}` });
  const group = d.audience.filter((a) => a !== "chair");
  if (group.length) rows.push({ label: "The group", value: group.map((a) => AUDIENCE[a] ?? line(a)).join(", ") });
  if (d.with.length) rows.push({ label: "Teaching with", value: words(d.with.map(line)) });
  if (d.bring) rows.push({ label: "What to bring", value: d.bring });
  if (d.audience.includes("chair")) rows.push({ label: "Chairs", value: "The class needs chairs." });
  if (d.note) rows.push({ label: "Note from LSP", value: d.note });
  return rows;
}

const minutesOf = (hhmm: string) => Number(hhmm.split(":")[0]) * 60 + Number(hhmm.split(":")[1]);

/** "10:00 to 10:45 AM" */
function range(d: EventDetails): string {
  const [a, b] = [clock(minutesOf(d.start)), clock(minutesOf(d.start) + d.minutes)];
  return `${a.slice(-3) === b.slice(-3) ? a.slice(0, -3) : a} to ${b}`;
}

const NAMES: [string, string][] = [
  ["Event", "event name"], ["Please arrive by", "arrival time"], ["You teach", "length"], ["Please stay until", "time after class"],
  ["Class", "class"], ["Where", "place"], ["Expected guests", "guest count"], ["The group", "group"], ["Teaching with", "co-instructor"],
  ["What to bring", "what to bring"], ["Chairs", "chairs"], ["Note from LSP", "note"],
];

/** What an update is about: the new day or time first, else what changed. */
function updateHeadline(d: EventDetails, old: EventDetails, changed: string[]): { headline: string; also: string[] } {
  const moved = d.date !== old.date;
  const retimed = d.start !== old.start;
  // These follow from a new start, so they are not news of their own.
  const rest = NAMES.filter(([label]) => changed.includes(label) && !(retimed && ["Please arrive by", "You teach", "Please stay until"].includes(label))).map(([, name]) => name);
  const day = dateText(d.date, "day");
  if (moved && retimed) return { headline: `New date and time: ${day}, ${clock(minutesOf(d.start))}`, also: rest };
  if (moved) return { headline: `New date: ${day}`, also: rest };
  if (retimed) return { headline: `New time: ${clock(minutesOf(d.start))}, ${day}`, also: rest };
  // Something changed that the email does not show.
  if (!rest.length) return { headline: `Details for ${day}`, also: [] };
  if (rest.length < 3) return { headline: `New ${words(rest.map((x) => x === "what to bring" ? "list of what to bring" : x))} for ${day}`, also: [] };
  return { headline: `Several changes for ${day}`, also: rest };
}

/** Spacing alone is not a change. */
const differs = (was: string | undefined, now: string) => was === undefined || line(was) !== line(now);

export type BuiltEmail = { subject: string; html: string; text: string };

export function buildEmail(s: NoticeState): BuiltEmail {
  if (!s.kind) throw new Error("No email is due");
  const d = s.details;
  const name = line(d.event_name);
  const day = dateText(d.date, "day");
  const short = dateText(d.date, "short");
  const first = line(s.name).split(" ")[0];
  const cancel = s.kind === "cancel";
  const rows = detailRows(d);
  const before = new Map((s.kind === "update" && s.previous ? detailRows(s.previous) : []).map((r) => [r.label, r.value]));
  // Something that was in the last email and is not there any more.
  if (before.size) for (const [label] of before) if (!rows.some((r) => r.label === label)) rows.push({ label, value: "Taken out" });
  const changed = before.size ? rows.filter((r) => differs(before.get(r.label), r.value)).map((r) => r.label) : [];

  const arrive = d.in_class ? "" : ` Please arrive by ${clock(minutesOf(d.start) - d.arrive_minutes)}.`;
  let under = `${name}, ${range(d)}.${arrive}`;
  let subject: string, headline: string, lead: string;
  if (cancel) {
    const all = s.cause === "event_cancelled";
    // "Cancelled" is only for an event that does not happen.
    subject = `${all ? "LSP event cancelled" : "LSP event, you are no longer needed"}: ${name}, ${short}`;
    headline = `${all ? "Cancelled" : "You are off this event"}: ${day}`;
    under = `${name}, ${range(d)}.`;
    lead = all
      ? "This event is cancelled, so you do not need to be there. Thank you for being ready to teach it."
      : "Our plans changed and we no longer need you at this event, so you do not need to be there. Thank you for being ready to teach it.";
  } else if (s.kind === "update" && s.previous) {
    const news = updateHeadline(d, s.previous, changed);
    subject = `LSP event update: ${name}, ${short}`;
    headline = news.headline;
    lead = [
      news.also.length ? `${/^Several/.test(news.headline) ? "Changed" : "Also changed"}: ${words(news.also)}.` : "",
      s.ask ? "Can you still teach it? Please tell us yes or no." : "Here is everything as it stands now. You do not need to answer.",
    ].filter(Boolean).join(" ");
  } else {
    subject = `LSP event: ${name}, ${short}`;
    headline = s.ask ? `Can you teach ${day}?` : `You are teaching ${day}`;
    lead = s.ask ? "We would love for you to teach this event with us. Please tell us yes or no, so we can plan." : "Thank you for saying yes. Here are the details.";
  }

  const link = (yes: boolean) =>
    `mailto:${REPLY_TO}?subject=${encodeURIComponent(`${yes ? "Yes" : "No"}: ${name}, ${short}`)}&body=${encodeURIComponent(
      yes ? `Hi, yes, I can teach ${name} on ${dateText(d.date, "full")}.` : `Hi, I cannot teach ${name} on ${dateText(d.date, "full")}.`,
    )}`;
  const shown = cancel ? rows.filter((r) => ["Event", "Date", "You teach"].includes(r.label)).map((r) => (r.label === "You teach" ? { ...r, label: "Time" } : r)) : rows;
  const pay = "This email does not include pay. Ask us if you have questions about it.";
  const answer = `To say yes or no, reply to this email or write to ${REPLY_TO}.`;

  /* ---- plain text ---- */
  const t: string[] = [headline, under, "", `Hi ${first}. ${lead}`, ""];
  if (s.ask) t.push(answer, "");
  for (const r of shown) {
    const was = before.get(r.label);
    t.push(`${r.label}: ${r.value}${before.size && differs(was, r.value) ? ` (${was === undefined ? "new" : `was: ${line(was)}`})` : ""}`);
  }
  if (!cancel) t.push("", pay);
  if (s.ask) t.push("", answer);
  t.push("", `Questions? Reply to this email or write to ${REPLY_TO}.`, "", "The Latina Sweat Project");

  /* ---- HTML ---- */
  const p = (px: number, color: string, extra = "") => `margin:0;font-family:${FONT};font-size:${px}px;line-height:1.5;color:${color};${extra}`;
  const multi = (v: string) => esc(v).replace(/\r\n|\r|\n/g, "<br>");
  const button = (href: string, label: string, gold: boolean) =>
    `<td align="center" bgcolor="${gold ? C.gold : C.card}" style="background-color:${gold ? C.gold : C.card};border-radius:6px;border:1px solid ${gold ? C.gold : C.ink};"><a href="${esc(href)}" style="display:block;padding:14px 22px;font-family:${FONT};font-size:17px;font-weight:700;line-height:1.2;color:${C.ink};text-decoration:none;border-radius:6px;text-align:center;">${esc(label)}</a></td>`;
  const buttons = () =>
    `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>${button(link(true), "Yes, I can", true)}<td width="12" style="width:12px;font-size:0;line-height:0;">&nbsp;</td>${button(link(false), "No, I cannot", false)}</tr></table>`;
  const h: string[] = [];
  h.push('<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">');
  h.push('<meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only">');
  h.push(`<title>${esc(subject)}</title>`);
  h.push("<style>@media only screen and (max-width:620px){.pe-out{padding:0!important}.pe-pad{padding-left:22px!important;padding-right:22px!important}.pe-h1{font-size:27px!important}.pe-label,.pe-value{display:block!important;width:auto!important}.pe-label{padding-bottom:0!important}.pe-value{border-top:0!important;padding-top:1px!important}}</style>");
  h.push(`</head><body style="margin:0;padding:0;background-color:${C.page};">`);
  h.push(`<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${esc(under)}</div>`);
  h.push(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.page}" style="background-color:${C.page};"><tr><td class="pe-out" align="center" style="padding:24px 12px;">`);
  h.push(`<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background-color:${C.card};">`);
  h.push(`<tr><td class="pe-pad" bgcolor="${C.card}" style="padding:12px 40px;"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td><a href="${SITE}" target="_blank" style="text-decoration:none;"><img src="${LOGO_SRC}" width="44" height="44" alt="" style="display:block;width:44px;height:44px;border:0;"></a></td><td style="padding-left:12px;"><p style="${p(15, C.ink, "font-weight:700;")}">The Latina Sweat Project</p></td></tr></table></td></tr>`);
  h.push(`<tr><td class="pe-pad" bgcolor="${C.band}" style="background-color:${C.band};padding:24px 40px 26px 40px;">`);
  // "January 9" and "8:45 AM" never break over two lines.
  const tied = (v: string) => esc(v).replace(/ (?=\d{1,2}(?!\d|:))| (?=[AP]M\b)/g, "&nbsp;");
  h.push(`<h1 class="pe-h1" style="margin:0;font-family:${SERIF};font-size:32px;line-height:1.18;font-weight:400;color:#FFFFFF;">${tied(headline)}</h1>`);
  h.push(`<p style="${p(17, "#FFFFFF", "margin-top:10px;")}">${tied(under)}</p></td></tr>`);
  h.push(`<tr><td class="pe-pad" style="padding:22px 40px ${s.ask ? 0 : 4}px 40px;"><p style="${p(17, C.body)}">Hi ${esc(first)}. ${esc(lead)}</p></td></tr>`);
  if (s.ask) {
    h.push(`<tr><td class="pe-pad" style="padding:16px 40px 6px 40px;">${buttons()}`);
    h.push(`<p style="${p(14, C.muted, "margin-top:10px;")}">Each button starts an email to us. You can also just reply.</p></td></tr>`);
  }

  h.push('<tr><td class="pe-pad" style="padding:14px 40px 0 40px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">');
  shown.forEach((r, i) => {
    const top = i ? `border-top:1px solid ${C.rule};` : "";
    const was = before.get(r.label);
    h.push(`<tr><td class="pe-label" valign="top" width="140" style="padding:10px 16px 10px 0;${top}font-family:${FONT};font-size:15px;line-height:1.5;color:${C.muted};">${esc(r.label)}</td>`);
    h.push(`<td class="pe-value" valign="top" style="padding:10px 0;${top}font-family:${FONT};font-size:16px;line-height:1.5;color:${C.ink};${r.label === "Note from LSP" ? "" : "font-weight:700;"}">${multi(r.value)}`);
    if (changed.includes(r.label)) h.push(`<span style="display:block;font-size:14px;font-weight:400;color:${C.muted};">${was === undefined ? "New" : `Was: ${esc(line(was))}`}</span>`);
    h.push("</td></tr>");
  });
  h.push("</table></td></tr>");

  if (!cancel) h.push(`<tr><td class="pe-pad" style="padding:16px 40px ${s.ask ? 0 : 28}px 40px;"><p style="${p(15, C.body)}">${esc(pay)}</p></td></tr>`);
  if (s.ask) h.push(`<tr><td class="pe-pad" style="padding:18px 40px 28px 40px;">${buttons()}</td></tr>`);
  if (cancel) h.push('<tr><td style="padding:0 0 18px 0;font-size:0;line-height:0;">&nbsp;</td></tr>');

  h.push(`<tr><td class="pe-pad" bgcolor="${C.foot}" style="background-color:${C.foot};padding:18px 40px 22px 40px;">`);
  h.push(`<p style="${p(13, C.muted)}">Questions? Reply to this email or write to <a href="mailto:${REPLY_TO}" style="color:${C.muted};">${REPLY_TO}</a>.</p>`);
  h.push(`<p style="${p(13, C.muted, "margin-top:6px;")}">You are getting this because you teach with the Latina Sweat Project.</p></td></tr>`);
  h.push("</table></td></tr></table></body></html>");
  return { subject, html: h.join(""), text: t.join("\n") };
}
