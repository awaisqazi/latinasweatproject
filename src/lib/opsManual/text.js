// Studio operations manual: inline text to safe segments.
// Contract: ./README.md ("Inline text").
//
// The manual's inline markup is `**bold**` and nothing else. Bare email
// addresses and https URLs become links. The result is a list of plain data
// segments for a Svelte template to render as text nodes; no HTML string is
// ever built, so nothing in the document can inject markup.
//
//   segments("Email **ana@example.org** now")
//   -> [ { kind: "plain", text: "Email " },
//        { kind: "link", text: "ana@example.org", href: "mailto:ana@example.org", bold: true },
//        { kind: "plain", text: " now" } ]
//
// kinds: "plain" { text } | "bold" { text } | "link" { text, href, bold, external }

// Bold text starts and ends with a non-space and holds no asterisk or newline.
const BOLD_RE = /\*\*([^\s*](?:[^*\n]*?[^\s*])?)\*\*/g;
// https URL or email, whichever comes first. The URL runs to the next space;
// trailing punctuation is trimmed off afterwards.
const LINK_RE = /(https:\/\/[^\s<>"]+)|([A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,})/g;
const TRAILING_RE = /[.,;:!?'"’”]+$/;

/** Trim sentence punctuation and an unbalanced closing bracket off a URL. */
function trimUrl(url) {
  let out = url;
  for (;;) {
    const before = out;
    out = out.replace(TRAILING_RE, "");
    if (out.endsWith(")") && count(out, "(") < count(out, ")")) out = out.slice(0, -1);
    if (out.endsWith("]") && count(out, "[") < count(out, "]")) out = out.slice(0, -1);
    if (out === before) return out;
  }
}

function count(s, ch) {
  let n = 0;
  for (const c of s) if (c === ch) n++;
  return n;
}

/** A URL is linked only when it parses as https with a host and no userinfo. */
export function safeUrl(url) {
  try {
    const u = new URL(url);
    if (u.protocol !== "https:" || !u.hostname || u.username || u.password) return null;
    return url;
  } catch {
    return null;
  }
}

function linkify(text, bold, out) {
  let last = 0;
  LINK_RE.lastIndex = 0;
  let m;
  while ((m = LINK_RE.exec(text))) {
    let raw = m[0];
    let href = null;
    let external = false;
    if (m[1]) {
      raw = trimUrl(raw);
      href = safeUrl(raw);
      external = true;
    } else {
      href = `mailto:${raw}`;
    }
    if (!href || !raw) {
      continue;
    }
    if (m.index > last) push(out, bold ? "bold" : "plain", text.slice(last, m.index));
    out.push({ kind: "link", text: raw, href, bold, external });
    last = m.index + raw.length;
    LINK_RE.lastIndex = last;
  }
  if (last < text.length) push(out, bold ? "bold" : "plain", text.slice(last));
}

function push(out, kind, text) {
  if (!text) return;
  const prev = out[out.length - 1];
  if (prev && prev.kind === kind) prev.text += text;
  else out.push({ kind, text });
}

/**
 * @param {unknown} input
 * @returns {Array<{ kind: "plain"|"bold", text: string }
 *               | { kind: "link", text: string, href: string, bold: boolean, external: boolean }>}
 */
export function segments(input) {
  if (typeof input !== "string" || input === "") return [];
  const out = [];
  let last = 0;
  BOLD_RE.lastIndex = 0;
  let m;
  while ((m = BOLD_RE.exec(input))) {
    if (m.index > last) linkify(input.slice(last, m.index), false, out);
    linkify(m[1], true, out);
    last = m.index + m[0].length;
  }
  if (last < input.length) linkify(input.slice(last), false, out);
  return out;
}

/** The text with markers removed, for search, copy and share text. */
export function plain(input) {
  return segments(input).map((s) => s.text).join("");
}
