// PRIVACY: every name, address and event here is invented.
import { assert, assertEquals, assertFalse } from "jsr:@std/assert@1";
import { buildEmail, type EventDetails, type NoticeState } from "./email.ts";
import { type Deps, handle, readMailer } from "./handler.ts";

const details: EventDetails = {
  event_name: "Acme Demo Day", date: "2027-01-16", start: "18:00", minutes: 45, arrive_minutes: 15, stay_minutes: 15,
  format: "Yoga Flow", place: "Off site", address: "1 Invented Plaza", in_class: false, guests: 30, audience: ["seniors"],
  bring: "Mats", note: "Use the side door", with: ["Bea Muestra"],
};
const state: NoticeState = { kind: "assign", cause: null, ask: true, name: "Ana Prueba", to: "ana@example.com", details, previous: null };
const ID = "00000000-0000-4000-8000-000000000001";
const body = (action: string) => ({ action, eventId: ID, instructorId: ID, seen: state });

function setup(over: Partial<Deps> = {}) {
  const log: string[] = [];
  const deps: Deps = {
    userId: (t) => Promise.resolve(t === "good" ? ID : null),
    prepare: () => Promise.resolve({ data: { ...state }, error: null }),
    claim: () => (log.push("claim"), Promise.resolve({ data: { ...state, notice_id: "n1" }, error: null })),
    finish: (_id, status) => (log.push(status), Promise.resolve({ data: {}, error: null })),
    mailer: (mail) => (log.push(`mail ${mail.to}`), Promise.resolve({ result: "sent" })),
    ...over,
  };
  return { deps, log };
}

Deno.test("a preview sends and records nothing", async () => {
  const { deps, log } = setup();
  const r = await handle("good", body("preview"), deps);
  assertEquals(r.body.ok, true);
  assertEquals(log, []);
});
Deno.test("a send claims, mails, then records", async () => {
  const { deps, log } = setup();
  assertEquals((await handle("good", body("send"), deps)).body.ok, true);
  assertEquals(log, ["claim", "mail ana@example.com", "sent"]);
});
Deno.test("an event with no day yet has no preview", async () => {
  const { deps, log } = setup({ prepare: () => Promise.resolve({ data: { ...state, needs: ["when"] }, error: null }) });
  assertEquals((await handle("good", body("preview"), deps)).body.code, "blocked");
  assertEquals(log, []);
});
Deno.test("no session, no access, bad ids", async () => {
  assertEquals((await handle("", body("send"), setup().deps)).status, 401);
  assertEquals((await handle("bad", body("send"), setup().deps)).status, 401);
  const { deps, log } = setup({ prepare: () => Promise.resolve({ data: null, error: { code: "42501" } }) });
  assertEquals((await handle("good", body("send"), deps)).status, 403);
  assertEquals((await handle("good", { action: "send", eventId: "x" }, setup().deps)).status, 400);
  assertEquals(log, []);
});
Deno.test("not set up: says so and claims nothing", async () => {
  const { deps, log } = setup({ mailer: null });
  assertEquals((await handle("good", body("send"), deps)).body.code, "not_set_up");
  assertEquals((await handle("good", body("preview"), deps)).body.configured, false);
  assertEquals(log, []);
});
Deno.test("a refused claim never reaches the mailer", async () => {
  const { deps, log } = setup({ claim: () => Promise.resolve({ data: null, error: { code: "PT409", message: "Already sent." } }) });
  const r = await handle("good", body("send"), deps);
  assertEquals([r.body.code, r.body.message], ["changed", "Already sent."]);
  assertEquals(log, []);
});
Deno.test("failed, silent and unrecorded sends are never called sent", async () => {
  let s = setup({ mailer: () => Promise.resolve({ result: "failed", error: "Unauthorized" }) });
  assertEquals((await handle("good", body("send"), s.deps)).body.code, "failed");
  assertEquals(s.log, ["claim", "failed"]);
  s = setup({ mailer: () => Promise.reject(new Error("timeout")) });
  assertEquals((await handle("good", body("send"), s.deps)).body.code, "unclear");
  assertEquals(s.log, ["claim", "unknown"]);
  s = setup({ finish: () => Promise.resolve({ data: null, error: {} }) });
  assertEquals((await handle("good", body("send"), s.deps)).body.code, "unclear");
});
Deno.test("reading the mailer's answer", () => {
  assertEquals(readMailer(200, '{"ok":true}').result, "sent");
  assertEquals(readMailer(200, '{"ok":false,"error":"Unauthorized"}').result, "failed");
  assertEquals(readMailer(200, "<html>Sign in</html>").result, "unknown");
  assertEquals(readMailer(200, "{}").result, "unknown");
});

Deno.test("the email asks the question first and holds every detail", () => {
  const { subject, html: raw, text } = buildEmail(state);
  const html = raw.replaceAll("&nbsp;", " ");
  assertEquals(subject, "LSP event: Acme Demo Day, Sat, Jan 16");
  for (const part of ["Can you teach Saturday, January 16?", "Acme Demo Day, 6:00 to 6:45 PM. Please arrive by 5:45 PM.", "Saturday, January 16, 2027", "6:00 PM to 6:45 PM (45 minutes)", "7:00 PM", "Yoga Flow", "1 Invented Plaza", "About 30", "Seniors", "Bea Muestra", "Mats", "Use the side door", "This email does not include pay. Ask us if you have questions about it."]) {
    assert(html.includes(part), `html: ${part}`);
    assert(text.includes(part), `text: ${part}`);
  }
  // Yes and No come before the details, and again at the end.
  const yes = "mailto:collab@latinasweatproject.com?subject=Yes%3A%20Acme";
  assertEquals(html.split(yes).length - 1, 2);
  assert(html.indexOf(yes) < html.indexOf("Expected guests") && html.lastIndexOf(yes) > html.indexOf("Use the side door"));
  assertFalse(/\$\d|\u2014/.test(html + text));
});
Deno.test("typed text cannot become markup or a second subject line", () => {
  const evil = '<img src=x onerror=alert(1)>"\'\r\nBcc: x@example.com';
  const { subject, html } = buildEmail({ ...state, name: "<b>Ana</b>", details: { ...details, event_name: evil, note: evil, address: evil, bring: evil, format: evil, with: [evil] } });
  assertFalse(/[\r\n]/.test(subject));
  assertFalse(html.includes("<img src=x"));
  assertFalse(html.includes("<b>"));
  assertEquals(html.match(/<img /g)?.length, 1);
});
Deno.test("an update names what changed, shows what it was, and asks only when an answer is needed", () => {
  const update = (now: Partial<EventDetails>, ask = false) => buildEmail({ ...state, kind: "update", ask, details: { ...details, ...now }, previous: details });
  const html = update({ start: "19:00" }).html.replaceAll("&nbsp;", " ");
  assert(html.includes("New time: 7:00 PM, Saturday, January 16"));
  assert(html.includes("Was: 6:00 PM to 6:45 PM (45 minutes)"));
  assertFalse(html.includes("Was: Saturday"));
  assertFalse(html.includes("Yes, I can"));
  const moved = update({ date: "2027-01-23", guests: 50 }, true);
  assert(moved.text.startsWith("New date: Saturday, January 23\n"));
  assert(moved.text.includes("Also changed: guest count. Can you still teach it?"));
  assert(update({ date: "2027-01-23", start: "19:00" }).text.startsWith("New date and time: Saturday, January 23, 7:00 PM\n"));
  assert(update({ address: "2 Invented Plaza" }).text.startsWith("New place for Saturday, January 16\n"));
  assert(update({ bring: null }).text.includes("What to bring: Taken out (was: Mats)"));
});
Deno.test("joining a regular class: no arrival or stay lines, as in the conflict check", () => {
  const { html, text } = buildEmail({ ...state, details: { ...details, in_class: true, place: "Gage Park Room", address: null } });
  assertFalse(/arrive by|5:45 PM|7:00 PM/i.test(html + text));
});
Deno.test("only an event that is off is called cancelled; both ask nothing and give only what and when", () => {
  const cancel = (cause: "event_cancelled" | "not_needed") => buildEmail({ ...state, kind: "cancel", cause, ask: false });
  const off = cancel("event_cancelled");
  assertEquals(off.subject, "LSP event cancelled: Acme Demo Day, Sat, Jan 16");
  assert(off.text.startsWith("Cancelled: Saturday, January 16\n") && off.text.includes("is cancelled, so you do not need to be there"));
  const removed = cancel("not_needed");
  assertEquals(removed.subject, "LSP event, you are no longer needed: Acme Demo Day, Sat, Jan 16");
  assert(removed.text.startsWith("You are off this event: Saturday, January 16\n") && removed.text.includes("so you do not need to be there"));
  assertFalse(/cancel/i.test(removed.subject + removed.html + removed.text));
  for (const { html, text } of [off, removed]) assertFalse(/side door|Mats|Invented Plaza|include pay/.test(html + text));
});
Deno.test("an update with nothing new to show, or only new spacing, never has a hole in its headline", () => {
  const update = (now: Partial<EventDetails>) => buildEmail({ ...state, kind: "update", ask: false, details: { ...details, ...now }, previous: details });
  const same = update({ note: "Use  the\nside door" });
  assert(same.text.startsWith("Details for Saturday, January 16\n"), same.text.slice(0, 60));
  assertFalse(/Was:|was:/.test(same.html + same.text));
  const guests = update({ note: "Use the side  door", guests: 50 });
  assert(guests.text.startsWith("New guest count for Saturday, January 16\n"));
  assertEquals(guests.html.split("Was:").length - 1, 1);
});
Deno.test("what nobody filled in is left out, never guessed", () => {
  const { html, text } = buildEmail({ ...state, details: { ...details, guests: null, bring: null, audience: [], note: null, with: [] } });
  assertFalse(/guests|bring|the group|to be confirmed|nothing special|teaching with/i.test(html + text));
});
Deno.test("needing chairs is not a kind of group", () => {
  const { text } = buildEmail({ ...state, details: { ...details, audience: ["chair"] } });
  assert(text.includes("Chairs: The class needs chairs.") && !text.includes("The group:"));
});
