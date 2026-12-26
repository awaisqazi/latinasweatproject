// Key dates and grant folders. Offline, invented names.
import assert from "node:assert/strict";
import {
  dateHeading, folderFiles, loadDates, loadGrantFolder, saveErrorMessage, sortDates, validateDate, workspaceLinks,
} from "../fundraisingDates.js";

const draft = { happens_on: "2027-03-05", label: "  Letter of inquiry ", kind: "deadline", certainty: "expected", source_url: "" };
assert.deepEqual(validateDate(draft), {
  ok: true,
  values: { happens_on: "2027-03-05", label: "Letter of inquiry", kind: "deadline", certainty: "expected", source_url: null },
});
assert.equal(validateDate({ ...draft, happens_on: "" }).ok, false);
assert.equal(validateDate({ ...draft, label: " " }).ok, false);
assert.equal(validateDate({ ...draft, source_url: "javascript:alert(1)" }).ok, false);
assert.equal(validateDate({ ...draft, kind: "nonsense" }).values.kind, "deadline");

assert.equal(dateHeading({ kind: "deadline", certainty: "expected" }), "Due (expected)");
assert.equal(dateHeading({ kind: "opens", certainty: "confirmed" }), "Opens");
assert.equal(dateHeading({ kind: "opens", done: true }), "Done");
assert.deepEqual(sortDates([{ happens_on: "2027-02-01", label: "b" }, { happens_on: "2027-01-01", label: "a" }]).map((d) => d.label), ["a", "b"]);
assert.equal(saveErrorMessage({ code: "23505" }), "That date is already on the list.");

assert.deepEqual(workspaceLinks(null), { calendarUrl: "", folderUrl: "" });
assert.equal(workspaceLinks({ folder_url: "https://evil.example/" }).folderUrl, "");
assert.match(workspaceLinks({ calendar_id: "a@group.calendar.google.com" }).calendarUrl, /cid=a%40group/);
assert.deepEqual(folderFiles({ files: [{ name: "Draft", url: "https://docs.google.com/d/1" }, { name: "Bad", url: "javascript:x" }] }).length, 1);
assert.deepEqual(folderFiles(null), []);

// Before the migration the tables are missing: nothing to show, no error.
const missing = { error: { code: "PGRST205", message: "Could not find the table" }, data: null };
const chain = new Proxy({}, { get: (_t, key) => (key === "then" ? (resolve) => resolve(missing) : () => chain) });
const supabase = { from: () => chain };
assert.deepEqual(await loadDates(supabase), { data: [], error: null, missing: true });
assert.deepEqual(await loadGrantFolder(supabase, "x"), { data: null, error: null, missing: true });

console.log("fundraisingDates tests passed");
