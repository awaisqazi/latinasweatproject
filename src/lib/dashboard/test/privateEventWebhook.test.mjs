// The form webhook's question matching, run from the reference copy.
//   node src/lib/dashboard/test/privateEventWebhook.test.mjs
// PRIVACY: every answer below is invented.
import { readFileSync } from "node:fs";
import vm from "node:vm";

const ctx = {};
vm.createContext(ctx);
vm.runInContext(readFileSync(new URL("../../../../docs/google-apps-script/private-event-request-webhook.js", import.meta.url), "utf8"), ctx);
let passed = 0;
const failures = [];
const eq = (name, a, b) => (JSON.stringify(a) === JSON.stringify(b) ? (passed += 1) : failures.push(`${name} (got ${JSON.stringify(a)})`));
const map = (titles) => {
  const out = ctx.mapAnswers(Object.fromEntries(titles.map((t) => [t, t])));
  return Object.fromEntries(Object.keys(out).sort().map((k) => [k, out[k]]));
};

const today = {
  name: "Name", email: "Email", phone: "Phone", organization: "Company or organization",
  event_type: "What type of event are you hosting? Is it ticketed?", date: "Date of event", guests: "Guest count",
  time: "Time (including setup and cleanup)", setting: "Cocktail or seated event?", catering: "Are you catering food or alcohol?",
  notes: "Anything else we should know", heard: "How did you hear about us?",
};
const sorted = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]]));
const pillars = "Our pillars guide who we host. How does your event, company name and date fit with them?";
eq("today's form", map([...Object.values(today), "LSP's pillars: which of these does your event support?"]), sorted(today));
eq("in another order, with a long extra question first", map([pillars, ...Object.values(today).reverse()]), sorted(today));
const reworded = { name: "Your name", email: "E-mail address", phone: "Best phone", organization: "Organization name", date: "Event date", guests: "How many guests?", time: "What time is it?", setting: "Will it be seated?", catering: "Will there be alcohol?", event_type: "Type of event", notes: "Is there anything else?", heard: "Where did you hear about LSP?" };
eq("reworded", map(Object.values(reworded)), sorted(reworded));
eq("missing questions are fine", map(["Name", "Something new"]), { name: "Name" });
const item = (title, value) => ({ getItem: () => ({ getTitle: () => title }), getResponse: () => value });
eq("lists, blanks, stray spaces and repeated titles", ctx.readAnswers({ getItemResponses: () => [item(" Date  of event\n", "x"), item("Pick", ["a", "", "b"]), item("Pick", "c"), item("Empty", "")] }), { "Date of event": "x", Pick: "a, b", "Pick (2)": "c" });

// The live form's titles as the response sheet has them (read Dec 30, 2026),
// trailing spaces included. Kept apart from the script's own list on purpose:
// when the form changes, change this one from the sheet. The last question is
// longer on the form; only its beginning is here.
const LIVE = [
  ["Name", "name"], ["Email", "email"], ["Phone", "phone"], ["Company or organization", "organization"],
  ["What type of event are you hosting? Is it ticketed? ", "event_type"], ["Date of event", "date"], ["Guest count", "guests"],
  ["Time (including setup and cleanup)", "time"], ["Cocktail or seated event?", "setting"], ["Are you catering food or alcohol?", "catering"],
  ["Anything else we should know", "notes"], ["How did you hear about us?", "heard"],
  ["Latina Sweat Project Pillars include Access, Community, Connection, Service, and Liberation.", null],
];
const live = ctx.readAnswers({ getItemResponses: () => LIVE.map(([title], i) => item(title, `answer ${i}`)) });
eq("the live form: every answer is kept", Object.keys(live).length, LIVE.length);
eq("and each lands in its own field, the pillars in none", sorted(ctx.mapAnswers(live)), sorted(Object.fromEntries(LIVE.map(([, key], i) => [key, `answer ${i}`]).filter(([key]) => key !== null))));

const total = passed + failures.length;
if (failures.length) {
  console.log(`\nFAIL  ${failures.length} of ${total} checks failed\n${failures.map((f) => `  x ${f}`).join("\n")}`);
  process.exit(1);
}
console.log(`\nPASS  ${passed} of ${total} checks passed\n`);
