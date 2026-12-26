// Pure helpers for grants-sync: who may call, and what goes on the calendar.
// No network, no database: tested in logic_test.ts.

export type Step = { step?: string; detail?: string; done?: boolean };
export type Prospect = {
  id: string;
  name: string;
  stage: string;
  owner?: string | null;
  next_action?: string | null;
  next_action_date?: string | null;
  plan?: Step[] | null;
  folder?: { status?: string; url?: string | null } | null;
  [key: string]: unknown;
};
export type KeyDate = {
  id: string;
  prospect_id?: string | null;
  funder?: string | null;
  happens_on: string;
  label: string;
  kind: string;
  certainty: string;
  notes?: string | null;
  source_url?: string | null;
  done?: boolean;
};
export type CalendarItem = {
  key: string;
  date: string;
  title: string;
  kind: string;
  description: string;
};

const DASHBOARD_URL = "https://latinasweatproject.com/admin#fundraising";
// Work in these phases puts its open steps on the calendar.
const ACTIVE_STAGES = ["Viable", "Drafted", "Submitted", "Committed"];
const KIND_WORDS: Record<string, string> = {
  deadline: "Due",
  opens: "Opens",
  session: "Session",
  decision: "Decision",
  report: "Report due",
  event: "Event",
  team: "Team",
};
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

// Google signs the script's identity token. It is accepted only for the
// shared account, and only when it was issued to our own script.
export function checkIdentity(
  claims: Record<string, unknown>,
  config: { email?: string | null; audience?: string | null },
): { ok: true } | { ok: false; status: number; reason: string } {
  const issuer = String(claims.iss ?? "");
  if (issuer !== "https://accounts.google.com" && issuer !== "accounts.google.com") {
    return { ok: false, status: 401, reason: "bad_issuer" };
  }
  const email = String(claims.email ?? "").toLowerCase();
  const verified = claims.email_verified === true || claims.email_verified === "true";
  if (!config.email || !verified || email !== config.email.toLowerCase()) {
    return { ok: false, status: 403, reason: "wrong_account" };
  }
  if (!config.audience) return { ok: false, status: 409, reason: "not_paired" };
  if (String(claims.aud ?? "") !== config.audience) {
    return { ok: false, status: 403, reason: "wrong_script" };
  }
  return { ok: true };
}

// "Chicago Park District: Night Out in the Parks 2027" -> "Chicago Park District"
export function shortName(name: string): string {
  const first = String(name || "").split(/\s+[—–]\s+|:\s+|\s+\(/)[0].trim();
  return first.length > 48 ? `${first.slice(0, 47).trimEnd()}…` : first;
}

function isoDate(year: number, month: number, day: number): string | null {
  const date = new Date(Date.UTC(year, month, day));
  if (date.getUTCMonth() !== month || date.getUTCDate() !== day) return null;
  return date.toISOString().slice(0, 10);
}

// Checklist details start with "Due Jan 8, 2027." Anything else has no date.
export function stepDue(step: Step): string | null {
  const match = /\bDue\s+(?:by\s+|about\s+)?([A-Za-z]{3,9})\.?\s+(\d{1,2}),?\s+(\d{4})/.exec(String(step?.detail ?? ""));
  if (!match) return null;
  const month = MONTHS.indexOf(match[1].slice(0, 3).toLowerCase());
  return month < 0 ? null : isoDate(Number(match[3]), month, Number(match[2]));
}

// The detail without its leading "Due ...": the date has its own column.
export function stepText(step: Step): string {
  return String(step?.detail ?? "")
    .replace(/^\s*Due\s+(?:by\s+|about\s+)?[A-Za-z]{3,9}\.?\s+\d{1,2},?\s+\d{4}\.?\s*/, "")
    .trim();
}

// Small stable id, so an edited step becomes a new event and the old one goes.
export function hash(text: string): string {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

function lines(...parts: Array<string | null | undefined | false>): string {
  return parts.filter(Boolean).join("\n");
}

// First sentence of a next step, short enough for a calendar title.
function headline(text: string | null | undefined): string {
  const first = String(text ?? "").trim().split(/(?<=[a-z0-9)]{2}|\d)[.!?]\s/)[0].replace(/[.\s]+$/, "");
  if (!first) return "Next step";
  return first.length > 90 ? `${first.slice(0, 90).replace(/\s+\S*$/, "")}…` : first;
}

export function calendarItems(prospects: Prospect[], dates: KeyDate[]): CalendarItem[] {
  const items: CalendarItem[] = [];
  const byId = new Map(prospects.map((p) => [p.id, p]));
  const folderLine = (p?: Prospect) => (p?.folder?.status === "ready" && p.folder.url ? `Folder: ${p.folder.url}` : null);

  for (const d of dates) {
    const prospect = d.prospect_id ? byId.get(d.prospect_id) : undefined;
    const word = KIND_WORDS[d.kind] ?? "Date";
    const expected = d.certainty === "expected";
    const head = d.done ? "Done" : `${word}${expected ? " (expected)" : ""}`;
    const funder = d.funder ? shortName(d.funder) : "";
    items.push({
      key: `date:${d.id}`,
      date: d.happens_on,
      kind: expected && !d.done ? "expected" : d.kind,
      title: [head, funder, d.label].filter(Boolean).join(" · "),
      description: lines(
        d.funder,
        expected && "This date follows last year's pattern. Check the funder's page before you count on it.",
        d.notes,
        prospect?.owner && `Owner: ${prospect.owner}`,
        folderLine(prospect),
        d.source_url && `Source: ${d.source_url}`,
        `Dashboard: ${DASHBOARD_URL}`,
      ),
    });
  }

  for (const p of prospects) {
    if (!ACTIVE_STAGES.includes(p.stage)) continue;
    const stepDays = new Set<string>();
    const seen = new Set<string>();
    for (const step of p.plan ?? []) {
      const name = String(step?.step ?? "").trim();
      const due = stepDue(step);
      if (!name || !due || step.done) continue;
      const key = `step:${p.id}:${hash(name)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      stepDays.add(due);
      items.push({
        key,
        date: due,
        kind: "todo",
        title: `To do · ${shortName(p.name)} · ${name}`,
        description: lines(
          p.name,
          stepText(step),
          p.owner && `Owner: ${p.owner}`,
          folderLine(p),
          `Tick it off in the folder's checklist or in the dashboard: ${DASHBOARD_URL}`,
        ),
      });
    }
    // The next action is usually one of the steps; add it only when it is not.
    if (p.next_action_date && !stepDays.has(p.next_action_date)) {
      items.push({
        key: `next:${p.id}`,
        date: p.next_action_date,
        kind: "todo",
        title: `To do · ${shortName(p.name)} · ${headline(p.next_action)}`,
        description: lines(
          p.name,
          p.next_action,
          p.owner && `Owner: ${p.owner}`,
          folderLine(p),
          `Dashboard: ${DASHBOARD_URL}`,
        ),
      });
    }
  }

  return items.sort((a, b) => a.date.localeCompare(b.date) || a.key.localeCompare(b.key));
}

// Steps as the shared checklist shows them.
export function checklistRows(plan: Step[] | null | undefined) {
  const seen = new Set<string>();
  const rows: Array<{ step: string; due: string | null; detail: string; done: boolean }> = [];
  for (const step of plan ?? []) {
    const name = String(step?.step ?? "").trim();
    if (!name || seen.has(name)) continue;
    seen.add(name);
    rows.push({ step: name, due: stepDue(step), detail: stepText(step), done: Boolean(step.done) });
  }
  return rows;
}

export function buildFeed(raw: { prospects?: Prospect[]; dates?: KeyDate[]; documents?: unknown[] }) {
  const prospects = raw.prospects ?? [];
  const dates = raw.dates ?? [];
  const datesFor = (id: string) =>
    dates
      .filter((d) => d.prospect_id === id && !d.done)
      .map((d) => ({ date: d.happens_on, label: d.label, kind: KIND_WORDS[d.kind] ?? "Date", expected: d.certainty === "expected" }));
  return {
    ok: true,
    grants: prospects
      .filter((p) => p.folder)
      .map((p) => {
        const { plan, ...rest } = p;
        return { ...rest, short_name: shortName(p.name), steps: checklistRows(plan), dates: datesFor(p.id) };
      }),
    calendar: calendarItems(prospects, dates),
    documents: raw.documents ?? [],
  };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FOLDER_URL = /^https:\/\/drive\.google\.com\/[^\s]+$/;
const FILE_URL = /^https:\/\/(docs|drive)\.google\.com\/[^\s]+$/;

// What the script may write back. Anything malformed is refused whole.
export function parseWrite(body: Record<string, unknown>) {
  const id = String(body.prospect_id ?? "");
  if (body.action === "folder") {
    if (!UUID.test(id)) return null;
    if (body.ok !== true) {
      return { action: "folder" as const, id, ok: false, url: null, files: [], error: String(body.error ?? "Unknown error").slice(0, 500) };
    }
    const url = String(body.folder_url ?? "");
    const list = Array.isArray(body.files) ? body.files.slice(0, 20) : [];
    const files = list
      .map((f: { name?: unknown; url?: unknown }) => ({ name: String(f?.name ?? "").slice(0, 200), url: String(f?.url ?? "") }))
      .filter((f: { name: string; url: string }) => f.name && FILE_URL.test(f.url));
    if (!FOLDER_URL.test(url)) return null;
    return { action: "folder" as const, id, ok: true, url, files, error: null };
  }
  if (body.action === "tick") {
    const step = String(body.step ?? "");
    if (!UUID.test(id) || !step || step.length > 1000 || typeof body.done !== "boolean") return null;
    return { action: "tick" as const, id, step, done: body.done };
  }
  if (body.action === "links") {
    const calendar = body.calendar_id ? String(body.calendar_id) : null;
    const folder = body.folder_url ? String(body.folder_url) : null;
    if (calendar && !/^[^\s@]+@[^\s@]+$/.test(calendar)) return null;
    if (folder && !FOLDER_URL.test(folder)) return null;
    return { action: "links" as const, calendar, folder };
  }
  return null;
}
