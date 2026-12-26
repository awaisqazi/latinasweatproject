// deno test supabase/functions/grants-sync   (invented names only)
import { assertEquals } from "jsr:@std/assert@1";
import { buildFeed, calendarItems, checkIdentity, parseWrite, shortName, stepDue, stepText } from "./logic.ts";

const config = { email: "shared@example.org", audience: "script-1" };
const good = { iss: "https://accounts.google.com", email: "Shared@example.org", email_verified: true, aud: "script-1" };
const ID = "11111111-1111-4111-8111-111111111111";

Deno.test("identity: only the shared account, only our script", () => {
  const reason = (over: Record<string, unknown>, c = config as { email: string; audience: string | null }) => {
    const r = checkIdentity({ ...good, ...over }, c);
    return r.ok ? "ok" : `${r.status}:${r.reason}`;
  };
  assertEquals(reason({}), "ok");
  assertEquals(reason({ iss: "https://evil.example" }), "401:bad_issuer");
  assertEquals(reason({ email: "other@example.org" }), "403:wrong_account");
  assertEquals(reason({ email_verified: false }), "403:wrong_account");
  assertEquals(reason({ aud: "another-app" }), "403:wrong_script");
  assertEquals(reason({}, { ...config, audience: null }), "409:not_paired");
  assertEquals(checkIdentity(good, {}).ok, false);
});

Deno.test("step dates and text", () => {
  assertEquals(stepDue({ detail: "Due Jan 8, 2027. Read the guide." }), "2027-01-08");
  assertEquals(stepDue({ detail: "Due about September 16, 2027. Apply." }), "2027-09-16");
  assertEquals(stepDue({ detail: "Due Feb 31, 2027." }), null);
  assertEquals(stepDue({ detail: "When the page opens." }), null);
  assertEquals(stepText({ detail: "Due Jan 8, 2027. Read the guide." }), "Read the guide.");
});

Deno.test("short names", () => {
  assertEquals(shortName("Lake Trust: Neighborhood Grants 2027"), "Lake Trust");
  assertEquals(shortName("Lake Trust — City Grants"), "Lake Trust");
  assertEquals(shortName("Lake Trust (invitation only)"), "Lake Trust");
});

const prospect = {
  id: ID, name: "Lake Trust: Neighborhood Grants", stage: "Viable", owner: "Ana",
  next_action: "Call them", next_action_date: "2027-01-08",
  plan: [
    { step: "Read the guide", detail: "Due Jan 8, 2027. All of it.", done: false },
    { step: "Send the letter", detail: "Due Feb 1, 2027.", done: true },
    { step: "Someday", detail: "No date", done: false },
  ],
  folder: { status: "ready", url: "https://drive.google.com/drive/folders/abc" },
};
const date = {
  id: "d1", prospect_id: ID, funder: prospect.name, happens_on: "2027-03-05",
  label: "Letter of inquiry", kind: "deadline", certainty: "expected", done: false,
};

Deno.test("calendar: open dated steps, key dates, no duplicates", () => {
  const items = calendarItems([prospect], [date]);
  assertEquals(items.map((i) => i.title), [
    "To do · Lake Trust · Read the guide",
    "Due (expected) · Lake Trust · Letter of inquiry",
  ]);
  assertEquals(items[1].kind, "expected");
  assertEquals(items[0].description.includes("Folder: https://drive.google.com"), true);
  // A next action on its own day is added.
  const next = (text: string) => calendarItems([{ ...prospect, plan: [], next_action: text }], [])[0].title;
  assertEquals(calendarItems([{ ...prospect, next_action_date: "2027-01-20" }], []).length, 2);
  assertEquals(next("Call them by 5 p.m. Then write."), "To do · Lake Trust · Call them by 5 p.m. Then write");
  assertEquals(next("Send the form. It is short."), "To do · Lake Trust · Send the form");
  assertEquals(next("Reply to the note from December 4. If not, call."), "To do · Lake Trust · Reply to the note from December 4");
  assertEquals(next(""), "To do · Lake Trust · Next step");
  // Prospecting keeps its key dates but adds no to-dos.
  assertEquals(calendarItems([{ ...prospect, stage: "Prospecting" }], [date]).length, 1);
  assertEquals(calendarItems([], [{ ...date, prospect_id: null, funder: null, kind: "team", certainty: "confirmed", label: "Board meeting" }])[0].title, "Team · Board meeting");
  assertEquals(calendarItems([], [{ ...date, done: true }])[0].title, "Done · Lake Trust · Letter of inquiry");
});

Deno.test("feed: only grants with a folder row are sent as grants", () => {
  const feed = buildFeed({ prospects: [prospect, { ...prospect, id: "x", folder: null }], dates: [date], documents: [] });
  assertEquals(feed.grants.length, 1);
  assertEquals(feed.grants[0].steps.length, 3);
  assertEquals(feed.grants[0].dates.length, 1);
  assertEquals("plan" in feed.grants[0], false);
});

Deno.test("writes: malformed input is refused", () => {
  const folder = { action: "folder", prospect_id: ID, ok: true, folder_url: "https://drive.google.com/drive/folders/abc", files: [{ name: "Draft", url: "https://docs.google.com/document/d/1/edit" }, { name: "Bad", url: "javascript:alert(1)" }] };
  assertEquals(parseWrite(folder)?.files?.length, 1);
  assertEquals(parseWrite({ ...folder, folder_url: "https://evil.example/x" }), null);
  assertEquals(parseWrite({ ...folder, prospect_id: "1 or 1=1" }), null);
  assertEquals(parseWrite({ action: "folder", prospect_id: ID, ok: false, error: "x".repeat(900) })?.error?.length, 500);
  assertEquals(parseWrite({ action: "tick", prospect_id: ID, step: "a", done: "yes" }), null);
  assertEquals(parseWrite({ action: "tick", prospect_id: ID, step: "a", done: true })?.action, "tick");
  assertEquals(parseWrite({ action: "links", calendar_id: "not an id" }), null);
  assertEquals(parseWrite({ action: "drop" }), null);
});
