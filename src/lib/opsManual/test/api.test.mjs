// Studio operations manual · RPC client and local driver tests.
//   node src/lib/opsManual/test/api.test.mjs
//
// No network and no database. Part one: a fake client stands in for Supabase
// and checks how each answer (or the lack of one) becomes a result, and what is
// stored. Part two: the ?local=1 driver answers the same cases the migration
// answers (the migration itself is proved in PGlite, see the README).
//
// PRIVACY: every name and sentence below is invented for this file.

import { createOpsApi, runKey, NAME_KEY, punchRunsKey, meKey, ME_MAX_AGE_MS } from "../api.js";
import { createLocalDriver, chicagoDate, weekStartOf, normalizeTick, shortName, fullName, isoWeekday, LOCAL_PUNCHES, seedAssignmentId, PRACTICE_PERSONAL } from "../localDriver.js";
import { assignedFor, assignedProgress } from "../schema.js";
import { VALID } from "./fixture.mjs";

/* ------------------------------------------------------------------ *
 * tiny harness (async, same shape as instructorPortal/test/adminRemote.test.mjs)
 * ------------------------------------------------------------------ */

let passed = 0;
const failures = [];
const queue = [];
let group = "";

function describe(name, fn) { group = name; fn(); }
function it(name, fn) { queue.push([`${group} > ${name}`, fn]); }
function ok(value, message) { if (!value) throw new Error(message || `expected truthy, got ${JSON.stringify(value)}`); }
function eq(actual, expected, message) {
  if (actual !== expected) throw new Error(`${message || "not equal"}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}
function deepEq(actual, expected, message) {
  const a = JSON.stringify(actual);
  const b = JSON.stringify(expected);
  if (a !== b) throw new Error(`${message || "not deep equal"}:\n    expected ${b}\n    got      ${a}`);
}

function memoryStorage() {
  const m = new Map();
  return {
    map: m,
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
}
const throwingStorage = {
  getItem() { throw new Error("blocked"); },
  setItem() { throw new Error("blocked"); },
  removeItem() { throw new Error("blocked"); },
};

function fakeClient(answer) {
  const calls = [];
  return {
    calls,
    rpc(name, args) {
      calls.push({ name, args });
      return {
        abortSignal() {
          const a = typeof answer === "function" ? answer(name, args) : answer;
          if (a instanceof Error) return Promise.reject(a);
          return Promise.resolve(a);
        },
      };
    },
  };
}

const RUN_ID = "0b7e2c9a-1d2f-4a6b-9c8d-123456789abc";
const TOKEN = "ab".repeat(32);

/* ------------------------------------------------------------------ *
 * part one: api.js with a fake client
 * ------------------------------------------------------------------ */

describe("api: failures never throw", () => {
  it("no client is config", async () => {
    const api = createOpsApi({ db: null, slug: "studio" });
    deepEq(await api.fetchManual(), { ok: false, reason: "config" });
    deepEq(await api.startRun({ name: "Ana" }), { ok: false, reason: "config" });
  });
  it("a thrown fetch, an error, or junk is network", async () => {
    for (const answer of [new Error("offline"), { data: null, error: { message: "x" } }, { data: "nope", error: null }, { data: null, error: null }]) {
      const api = createOpsApi({ db: fakeClient(answer), slug: "studio" });
      eq((await api.fetchBoard()).reason, "network");
    }
    const api = createOpsApi({ db: fakeClient({ data: null, error: { code: "PGRST202" } }), slug: "studio" });
    deepEq(await api.fetchManual(), { ok: false, reason: "network", error: "PGRST202" });
  });
  it("a reason the contract does not list for that RPC becomes network", async () => {
    const api = createOpsApi({ db: fakeClient({ data: { ok: false, reason: "busy" }, error: null }), slug: "studio" });
    eq((await api.fetchManual()).reason, "network");
    eq((await api.startRun({ name: "Ana" })).reason, "busy");
  });
  it("a hung call times out as network", async () => {
    const hung = { rpc: () => ({ abortSignal: (signal) => new Promise((_, reject) => signal.addEventListener("abort", () => reject(new Error("aborted")))) }) };
    const api = createOpsApi({ db: hung, slug: "studio", timeoutMs: 20 });
    deepEq(await api.fetchManual(), { ok: false, reason: "network" });
  });
});

describe("api: calls and storage", () => {
  it("fetchManual passes the answer through and sends the slug", async () => {
    const db = fakeClient({ data: { ok: true, content: VALID, content_updated_at: "2026-12-01T10:00:00.123456+00:00" }, error: null });
    const r = await createOpsApi({ db, slug: "studio-dev" }).fetchManual();
    eq(r.content_updated_at, "2026-12-01T10:00:00.123456+00:00");
    deepEq(db.calls, [{ name: "studio_ops_manual_get", args: { p_slug: "studio-dev" } }]);
  });
  it("startRun stores run and name under the contract keys", async () => {
    const storage = memoryStorage();
    const db = fakeClient({ data: { ok: true, run_id: RUN_ID, token: TOKEN, shift_date: "2026-12-01", started_at: "2026-12-01T15:00:00Z" }, error: null });
    const api = createOpsApi({ db, slug: "studio", storage });
    const r = await api.startRun({ name: " Ana Example ", parts: ["opening"] });
    eq(r.ok, true);
    deepEq(db.calls[0].args, { p_slug: "studio", p_name: " Ana Example ", p_parts: ["opening"] });
    eq(runKey("studio"), "lsp.opsManual.studio.run");
    eq(NAME_KEY, "lsp.opsManual.name");
    deepEq(JSON.parse(storage.getItem("lsp.opsManual.studio.run")), { run_id: RUN_ID, token: TOKEN, shift_date: "2026-12-01", started_at: "2026-12-01T15:00:00Z", punch_id: null });
    eq(storage.getItem("lsp.opsManual.name"), "Ana Example");
    eq(api.savedName(), "Ana Example");
  });
  it("startRun refuses an ok answer without a usable token", async () => {
    const storage = memoryStorage();
    const api = createOpsApi({ db: fakeClient({ data: { ok: true, run_id: RUN_ID, token: "short" }, error: null }), slug: "studio", storage });
    eq((await api.startRun({ name: "Ana" })).reason, "network");
    eq(api.storedRun(), null);
  });
  it("save, resume and submit use the stored run and send the body", async () => {
    const storage = memoryStorage();
    storage.setItem("lsp.opsManual.studio.run", JSON.stringify({ run_id: RUN_ID, token: TOKEN }));
    const db = fakeClient((name) => ({ data: name === "studio_ops_run_resume" ? { ok: true, run: { run_id: RUN_ID } } : { ok: true, saved_at: "t" }, error: null }));
    const api = createOpsApi({ db, slug: "studio", storage });
    await api.saveRun({ ticks: { "count-mats": "2026-12-01T15:00:00Z" }, parts: ["closing"], handoffNote: "Hi", staffNote: "Psst" });
    deepEq(db.calls[0], { name: "studio_ops_run_save", args: { p_run_id: RUN_ID, p_token: TOKEN, p_ticks: { "count-mats": "2026-12-01T15:00:00Z" }, p_parts: ["closing"], p_handoff_note: "Hi", p_staff_note: "Psst", p_skip_note: null } });
    eq((await api.resumeRun()).ok, true);
    deepEq(db.calls[1], { name: "studio_ops_run_resume", args: { p_run_id: RUN_ID, p_token: TOKEN } });
    await api.submitRun({});
    deepEq(db.calls[2].args, { p_run_id: RUN_ID, p_token: TOKEN, p_ticks: {}, p_parts: [], p_handoff_note: null, p_staff_note: null, p_skip_note: null });
    eq(api.storedRun(), null, "submit ok forgets the run");
  });
  it("startRun with a punch sends it and keeps the token in the punch map; a bad punch id never calls", async () => {
    const storage = memoryStorage();
    const startedAt = new Date().toISOString();
    const db = fakeClient({ data: { ok: true, run_id: RUN_ID, token: TOKEN, shift_date: "2026-12-01", started_at: startedAt }, error: null });
    const api = createOpsApi({ db, slug: "studio", storage });
    const r = await api.startRun({ name: "", parts: ["closing"], punchId: LOCAL_PUNCHES[0].id });
    eq(r.ok, true);
    deepEq(db.calls[0].args, { p_slug: "studio", p_name: "", p_parts: ["closing"], p_punch_id: LOCAL_PUNCHES[0].id });
    eq(api.storedRun().run_id, RUN_ID);
    eq(api.savedName(), "", "an empty name is not stored");
    eq(punchRunsKey("studio"), "lsp.opsManual.studio.punchRuns");
    deepEq(JSON.parse(storage.getItem("lsp.opsManual.studio.punchRuns")), { [LOCAL_PUNCHES[0].id]: { run_id: RUN_ID, token: TOKEN, started_at: startedAt } });
    deepEq(api.punchRun(LOCAL_PUNCHES[0].id.toUpperCase()), { run_id: RUN_ID, token: TOKEN, started_at: startedAt });
    deepEq(await api.startRun({ name: "Ana", punchId: "nope" }), { ok: false, reason: "bad-punch" });
    eq(db.calls.length, 1);
  });
  it("a typed start never writes the punch map", async () => {
    const storage = memoryStorage();
    const api = createOpsApi({ db: fakeClient({ data: { ok: true, run_id: RUN_ID, token: TOKEN, started_at: new Date().toISOString() }, error: null }), slug: "studio", storage });
    await api.startRun({ name: "Ana" });
    eq(storage.getItem("lsp.opsManual.studio.punchRuns"), null);
  });
  it("start reasons in-use, bad-punch and signed-off pass through and store nothing", async () => {
    for (const reason of ["in-use", "bad-punch", "signed-off"]) {
      const storage = memoryStorage();
      const api = createOpsApi({ db: fakeClient({ data: { ok: false, reason }, error: null }), slug: "studio", storage });
      deepEq(await api.startRun({ punchId: LOCAL_PUNCHES[1].id }), { ok: false, reason });
      deepEq([api.storedRun(), api.punchRun(LOCAL_PUNCHES[1].id)], [null, null]);
    }
  });
  it("punch map: pruned after 36 hours, at most 10, clearRun keeps it", async () => {
    let now = Date.parse("2026-12-02T16:00:00.000Z");
    const storage = memoryStorage();
    const punch = (n) => `0000a0${String(n).padStart(2, "0")}-0000-4000-8000-000000000001`;
    const runId = (n) => `0b7e2c9a-1d2f-4a6b-9c8d-1234567890${String(n).padStart(2, "0")}`;
    let n = 0;
    const db = fakeClient(() => {
      n++;
      return { data: { ok: true, run_id: runId(n), token: TOKEN, started_at: new Date(now).toISOString() }, error: null };
    });
    const api = createOpsApi({ db, slug: "studio", storage, now: () => now });
    for (let i = 1; i <= 12; i++) {
      await api.startRun({ punchId: punch(i) });
      now += 60000;
    }
    const map = JSON.parse(storage.getItem("lsp.opsManual.studio.punchRuns"));
    eq(Object.keys(map).length, 10, "at most 10");
    ok(!map[punch(1)] && !map[punch(2)] && map[punch(12)], "the oldest go first");
    api.clearRun();
    ok(api.punchRun(punch(12)), "clearRun (Start over) keeps the map");
    now += 36 * 3600000 - 5 * 60000;
    ok(api.punchRun(punch(12)) && !api.punchRun(punch(3)), "older than 36 hours is pruned");
  });
  it("resumeLinked uses the stored token and makes the run current", async () => {
    const storage = memoryStorage();
    storage.setItem("lsp.opsManual.studio.punchRuns", JSON.stringify({ [LOCAL_PUNCHES[0].id]: { run_id: RUN_ID, token: TOKEN, started_at: new Date().toISOString() } }));
    const db = fakeClient({ data: { ok: true, run: { run_id: RUN_ID, shift_date: "2026-12-01", started_at: "s" } }, error: null });
    const api = createOpsApi({ db, slug: "studio", storage });
    eq(api.storedRun(), null);
    eq((await api.resumeLinked(LOCAL_PUNCHES[0].id)).ok, true);
    deepEq(db.calls[0], { name: "studio_ops_run_resume", args: { p_run_id: RUN_ID, p_token: TOKEN } });
    deepEq(api.storedRun(), { run_id: RUN_ID, token: TOKEN, shift_date: "2026-12-01", started_at: "s", punch_id: LOCAL_PUNCHES[0].id });
    deepEq(await api.resumeLinked(LOCAL_PUNCHES[1].id), { ok: false, reason: "no-run" });
    eq(db.calls.length, 1);
  });
  it("a dead linked run leaves the punch map; a network failure keeps it; another stored run is left alone", async () => {
    for (const [reason, forgets] of [["not-found", true], ["submitted", true], ["stale", true], ["network", false]]) {
      const storage = memoryStorage();
      const other = { run_id: "0b7e2c9a-1d2f-4a6b-9c8d-000000000000", token: "cd".repeat(32) };
      storage.setItem("lsp.opsManual.studio.run", JSON.stringify(other));
      storage.setItem("lsp.opsManual.studio.punchRuns", JSON.stringify({ [LOCAL_PUNCHES[0].id]: { run_id: RUN_ID, token: TOKEN, started_at: new Date().toISOString() } }));
      const db = fakeClient(reason === "network" ? new Error("offline") : { data: { ok: false, reason }, error: null });
      const api = createOpsApi({ db, slug: "studio", storage });
      eq((await api.resumeLinked(LOCAL_PUNCHES[0].id)).reason, reason);
      eq(api.punchRun(LOCAL_PUNCHES[0].id) === null, forgets, `${reason} forgets the punch`);
      eq(api.storedRun().run_id, other.run_id, `${reason} keeps the other run`);
    }
  });
  it("submit and dead saves of a linked run clear its punch entry", async () => {
    for (const [fn, answer] of [["submitRun", { ok: true, submitted_at: "t" }], ["saveRun", { ok: false, reason: "stale" }], ["submitRun", { ok: false, reason: "stale" }], ["saveRun", { ok: false, reason: "submitted" }]]) {
      const storage = memoryStorage();
      storage.setItem("lsp.opsManual.studio.run", JSON.stringify({ run_id: RUN_ID, token: TOKEN }));
      storage.setItem("lsp.opsManual.studio.punchRuns", JSON.stringify({ [LOCAL_PUNCHES[0].id]: { run_id: RUN_ID, token: TOKEN, started_at: new Date().toISOString() } }));
      const api = createOpsApi({ db: fakeClient({ data: answer, error: null }), slug: "studio", storage });
      await api[fn]({});
      deepEq([api.storedRun(), api.punchRun(LOCAL_PUNCHES[0].id)], [null, null], `${fn} ${answer.reason || "ok"}`);
    }
  });
  it("startRun with parts: null sends null", async () => {
    const db = fakeClient({ data: { ok: true, run_id: RUN_ID, token: TOKEN, shift_date: "2026-12-01", started_at: "t" }, error: null });
    const api = createOpsApi({ db, slug: "studio", storage: memoryStorage() });
    await api.startRun({ name: "", parts: null, punchId: LOCAL_PUNCHES[0].id });
    eq(db.calls[0].args.p_parts, null);
    await api.startRun({ name: "Ana" });
    deepEq(db.calls[1].args.p_parts, [], "parts left out is still an empty list");
  });
  it("skipNote is sent on save and submit", async () => {
    const storage = memoryStorage();
    storage.setItem("lsp.opsManual.studio.run", JSON.stringify({ run_id: RUN_ID, token: TOKEN }));
    const db = fakeClient({ data: { ok: true, saved_at: "t" }, error: null });
    const api = createOpsApi({ db, slug: "studio", storage });
    await api.saveRun({ skipNote: "No towels left" });
    eq(db.calls[0].args.p_skip_note, "No towels left");
    await api.submitRun({ skipNote: "Still none" });
    eq(db.calls[1].args.p_skip_note, "Still none");
  });
  it("no run is no-run, without a call", async () => {
    const db = fakeClient({ data: { ok: true }, error: null });
    const api = createOpsApi({ db, slug: "studio", storage: memoryStorage() });
    for (const f of ["saveRun", "resumeRun", "submitRun"]) eq((await api[f]()).reason, "no-run", f);
    eq(db.calls.length, 0);
  });
  it("dead runs are forgotten; network failures keep the run", async () => {
    for (const [fn, reason, forgets] of [
      ["resumeRun", "stale", true], ["resumeRun", "not-found", true], ["resumeRun", "submitted", true],
      ["saveRun", "not-found", true], ["saveRun", "stale", true], ["saveRun", "bad-ticks", false], ["submitRun", "submitted", true],
      ["submitRun", "stale", true], ["submitRun", "bad-parts", false],
    ]) {
      const storage = memoryStorage();
      storage.setItem("lsp.opsManual.studio.run", JSON.stringify({ run_id: RUN_ID, token: TOKEN }));
      const api = createOpsApi({ db: fakeClient({ data: { ok: false, reason }, error: null }), slug: "studio", storage });
      eq((await api[fn]()).reason, reason, `${fn} ${reason}`);
      eq(api.storedRun() === null, forgets, `${fn} ${reason} forgets`);
    }
    const storage = memoryStorage();
    storage.setItem("lsp.opsManual.studio.run", JSON.stringify({ run_id: RUN_ID, token: TOKEN }));
    const api = createOpsApi({ db: fakeClient(new Error("offline")), slug: "studio", storage });
    eq((await api.submitRun()).reason, "network");
    ok(api.storedRun(), "kept after network failure");
  });
  it("blocked storage never throws", async () => {
    const db = fakeClient({ data: { ok: true, run_id: RUN_ID, token: TOKEN }, error: null });
    const api = createOpsApi({ db, slug: "studio", storage: throwingStorage });
    eq((await api.startRun({ name: "Ana" })).ok, true);
    eq(api.storedRun(), null);
    eq(api.savedName(), "");
    api.clearRun();
  });
  it("a corrupt stored run reads as none", () => {
    const storage = memoryStorage();
    storage.setItem("lsp.opsManual.studio.run", "{oops");
    eq(createOpsApi({ db: null, slug: "studio", storage }).storedRun(), null);
    storage.setItem("lsp.opsManual.studio.run", JSON.stringify({ run_id: "x", token: TOKEN }));
    eq(createOpsApi({ db: null, slug: "studio", storage }).storedRun(), null);
  });
});

/* ------------------------------------------------------------------ *
 * part two: the local driver
 * ------------------------------------------------------------------ */

// Wednesday 2026-12-02, 10:00 in Chicago (16:00 UTC).
const NOW = Date.parse("2026-12-02T16:00:00.000Z");

function localApi({ now = () => NOW, content = VALID, storage = memoryStorage(), slug = "studio-dev" } = {}) {
  const driverStorage = memoryStorage();
  const driver = createLocalDriver({ loadContent: async (s) => (s === "studio-dev" || s === "other-dev" ? content : null), storage: driverStorage, now });
  return { api: createOpsApi({ db: driver, slug, storage, now }), driver, driverStorage };
}

describe("local driver: calendar helpers", () => {
  it("Chicago date and Monday week start", () => {
    eq(chicagoDate(Date.parse("2026-12-02T05:30:00Z")), "2026-12-01");
    eq(chicagoDate(Date.parse("2026-12-02T06:30:00Z")), "2026-12-02");
    eq(weekStartOf("2026-12-02"), "2026-11-30");
    eq(weekStartOf("2026-11-30"), "2026-11-30");
    eq(weekStartOf("2026-12-06"), "2026-11-30");
    eq(weekStartOf("2027-01-01"), "2026-12-28");
  });
  it("tick values: ISO kept, future and junk become now", () => {
    const now = new Date(NOW).toISOString();
    eq(normalizeTick("2026-12-01T09:01:30.5-06:00", NOW), "2026-12-01T15:01:30.500Z");
    eq(normalizeTick("2099-01-01T00:00:00Z", NOW), now);
    eq(normalizeTick(new Date(NOW + 4 * 60000).toISOString(), NOW), new Date(NOW + 4 * 60000).toISOString());
    for (const bad of ["now", "infinity", "2026-13-45T99:00:00Z", 12, null, "2026-12-01"]) eq(normalizeTick(bad, NOW), now, String(bad));
  });
});

describe("local driver: same answers as the RPCs", () => {
  it("manual get and no-manual", async () => {
    const { api } = localApi();
    const r = await api.fetchManual();
    eq(r.ok, true);
    eq(r.content.title, "Sample Studio Manual");
    deepEq(await localApi({ slug: "studio" }).api.fetchManual(), { ok: false, reason: "no-manual" });
    deepEq(await localApi({ slug: "studio" }).api.fetchBoard(), { ok: false, reason: "no-manual" });
  });
  it("start: name and parts checks", async () => {
    const { api } = localApi();
    eq((await api.startRun({ name: "   " })).reason, "bad-name");
    eq((await api.startRun({ name: "x".repeat(41) })).reason, "bad-name");
    eq((await api.startRun({ name: "Ana", parts: ["shift"] })).reason, "bad-parts");
    const r = await api.startRun({ name: `  ${"y".repeat(40)}  `, parts: ["closing", "opening", "opening"] });
    eq(r.ok, true);
    eq(r.shift_date, "2026-12-02");
    ok(/^[0-9a-f]{64}$/.test(r.token));
    const resumed = await api.resumeRun();
    deepEq(resumed.run.parts, ["opening", "closing"]);
    eq(resumed.run.name, "y".repeat(40));
  });
  it("happy path: save, resume, submit with snapshot counts", async () => {
    const { api, driverStorage } = localApi();
    const s = await api.startRun({ name: " Rosa ", parts: ["opening", "closing"] });
    const ticks = { "unlock-door": "2026-12-02T15:00:00Z", "play-music": "2026-12-02T09:01:30.5-06:00" };
    const sv = await api.saveRun({ ticks, parts: ["opening", "closing"], handoffNote: "  hand  ", staffNote: " staff " });
    eq(sv.ok, true);
    const rs = await api.resumeRun();
    deepEq(rs.run.ticks, { "unlock-door": "2026-12-02T15:00:00.000Z", "play-music": "2026-12-02T15:01:30.500Z" });
    eq(rs.run.handoff_note, "hand");
    eq(rs.run.staff_note, "staff");
    deepEq(Object.keys(rs.run).sort(), ["handoff_note", "linked", "name", "parts", "run_id", "shift_date", "skip_note", "staff_note", "started_at", "ticks"]);
    eq(rs.run.linked, false);

    const all = { ...ticks, "lamps-off": "2026-12-02T15:30:00Z", "greet-guests": "2026-12-02T15:00:00Z", "retired-task": "2026-12-02T15:00:00Z", "be-kind": "2026-12-02T15:00:00Z", "guide-note": "2026-12-02T15:00:00Z" };
    const sb = await api.submitRun({ ticks: all, parts: ["opening", "closing"], handoffNote: "x".repeat(2000), staffNote: "" });
    deepEq([sb.ok, sb.task_count, sb.done_count], [true, 9, 4]);
    eq(api.storedRun(), null);
    const run = JSON.parse(driverStorage.getItem("lsp.opsManual.local.runs")).find((r) => r.id === s.run_id);
    eq(run.handoff_note.length, 1500);
    eq(run.staff_note, null);
    ok(run.ticks["retired-task"], "unknown id kept");
    deepEq(run.snapshot.map((x) => x.task_id), ["unlock-door", "play-music", "count-mats", "greet-guests", "wipe-mirror", "sweep-red", "wash-towels", "lock-door", "lamps-off"]);
    deepEq(run.snapshot[8], { part: "closing", group_id: "close-front", group_title: "Close the front", task_id: "lamps-off", text: "Lamps off", lead: true, done_at: "2026-12-02T15:30:00.000Z", done_by: null });
  });
  it("double submit, and writes after submit", async () => {
    const { api } = localApi();
    const s = await api.startRun({ name: "Ana" });
    const id = { runId: s.run_id, token: s.token };
    eq((await api.submitRun(id)).ok, true);
    eq((await api.submitRun(id)).reason, "submitted");
    eq((await api.saveRun(id)).reason, "submitted");
    eq((await api.resumeRun(id)).reason, "submitted");
  });
  it("wrong token and missing run are not-found", async () => {
    const { api } = localApi();
    const s = await api.startRun({ name: "Ben" });
    eq((await api.resumeRun({ runId: s.run_id, token: "0".repeat(64) })).reason, "not-found");
    eq((await api.saveRun({ runId: s.run_id, token: "nothex" })).reason, "not-found");
    eq((await api.resumeRun({ runId: RUN_ID, token: s.token })).reason, "not-found");
  });
  it("bad ticks and bad parts", async () => {
    const { api } = localApi();
    const s = await api.startRun({ name: "Cy" });
    const id = { runId: s.run_id, token: s.token };
    const many = {};
    for (let i = 0; i < 401; i++) many[`t-${i}`] = "2026-12-01T00:00:00Z";
    eq((await api.saveRun({ ...id, ticks: many })).reason, "bad-ticks");
    delete many["t-400"];
    eq((await api.saveRun({ ...id, ticks: many })).ok, true);
    eq((await api.saveRun({ ...id, ticks: { "Bad Key": "2026-12-01T00:00:00Z" } })).reason, "bad-ticks");
    eq((await api.saveRun({ ...id, parts: ["shift"] })).reason, "bad-parts");
  });
  it("stale after 20 hours", async () => {
    let now = NOW;
    const { api } = localApi({ now: () => now });
    await api.startRun({ name: "Eve" });
    now = NOW + 19 * 3600000;
    eq((await api.resumeRun()).ok, true);
    now = NOW + 21 * 3600000;
    eq((await api.resumeRun()).reason, "stale");
    eq(api.storedRun(), null);
  });
  it("save and submit are stale 36 hours after the start, and change nothing", async () => {
    let now = NOW;
    const { api, driverStorage } = localApi({ now: () => now });
    const s = await api.startRun({ name: "Eve" });
    await api.saveRun({ ticks: { "greet-guests": "2026-12-02T15:00:00Z" }, handoffNote: "hand" });
    const id = { runId: s.run_id, token: s.token };
    now = NOW + 35 * 3600000;
    eq((await api.saveRun({ ...id, ticks: { "greet-guests": "2026-12-02T15:00:00Z" }, handoffNote: "hand" })).ok, true);
    const before = driverStorage.getItem("lsp.opsManual.local.runs");
    now = NOW + 37 * 3600000;
    eq((await api.saveRun({ ...id })).reason, "stale");
    eq((await api.submitRun({ ...id })).reason, "stale");
    eq(driverStorage.getItem("lsp.opsManual.local.runs"), before, "nothing written");
  });
  it("busy after 150 unlinked starts on one Chicago day, per slug; linked starts exempt", async () => {
    let now = NOW;
    const { driver } = planDriver({ now: () => now });
    const a = createOpsApi({ db: driver, slug: "studio-dev" });
    now = NOW - 86400000;
    for (let i = 0; i < 160; i++) await a.startRun({ name: "Old" });
    now = NOW;
    eq((await a.startRun({ punchId: PA.id })).ok, true, "a linked start");
    for (let i = 0; i < 150; i++) eq((await a.startRun({ name: "Fil" })).ok, true);
    eq((await a.startRun({ name: "Gus" })).reason, "busy");
    eq((await a.startRun({ punchId: PB.id })).ok, true, "linked starts are never busy");
    eq((await driver.rpc("studio_ops_kiosk_signoff", { p_slug: "studio-dev", p_punch_id: PA.id, p_done: [] })).data.ok, true, "nor is the kiosk");
  });
  it("board: day vs week, latest per task, handoff, credits on submit", async () => {
    let now = NOW;
    const { driver } = localApi({ now: () => now });
    const mk = async (name, ticks) => {
      const api = createOpsApi({ db: driver, slug: "studio-dev", storage: memoryStorage() });
      const s = await api.startRun({ name });
      await api.saveRun({ ticks });
      return { api, s };
    };
    // Chicago: today Wed Dec 2 starts 06:00 UTC; the week starts Mon Nov 30 06:00 UTC.
    await mk("Hana", { "wipe-mirror": "2026-12-02T06:01:00Z", "wash-towels": "2026-11-30T06:01:00Z" });
    await mk("Ivo", { "wipe-mirror": "2026-12-02T06:02:00Z", "sweep-red": "2026-11-30T05:59:00Z", "wash-towels": "2026-11-30T05:59:00Z" });
    const board = await createOpsApi({ db: driver, slug: "studio-dev" }).fetchBoard();
    eq(board.today, "2026-12-02");
    eq(board.week_start, "2026-11-30");
    deepEq(board.day.find((e) => e.task_id === "wipe-mirror"), { task_id: "wipe-mirror", name: "Ivo", at: "2026-12-02T06:02:00.000Z" });
    ok(!board.day.some((e) => e.task_id === "sweep-red"));
    ok(!board.week.some((e) => e.task_id === "sweep-red"));
    deepEq(board.week.find((e) => e.task_id === "wash-towels"), { task_id: "wash-towels", name: "Hana", at: "2026-11-30T06:01:00.000Z" });
    ok(!board.day.some((e) => e.task_id === "wash-towels"));
    deepEq(board.handoff, []);

    const jo = await mk("Jo", {});
    const sb = await jo.api.submitRun({ handoffNote: "Mats are low", staffNote: "private thing" });
    deepEq([sb.task_count, sb.done_count], [5, 2]);

    for (const [name, minutesAgo] of [["K1", 180], ["K2", 120], ["K3", 60]]) {
      now = NOW - minutesAgo * 60000;
      const k = await mk(name, {});
      await k.api.submitRun({ handoffNote: `note ${name}` });
    }
    now = NOW - 5 * 86400000;
    const old = await mk("Old", {});
    await old.api.submitRun({ handoffNote: "too old" });
    now = NOW;
    const b2 = await createOpsApi({ db: driver, slug: "studio-dev" }).fetchBoard();
    deepEq(b2.handoff.map((h) => h.name), ["Jo", "K3", "K2"]);
    ok(!JSON.stringify(b2).includes("private thing"));
    deepEq(Object.keys(b2.handoff[0]).sort(), ["name", "note", "submitted_at"]);
  });
});

/* ------------------------------------------------------------------ *
 * part three: assigned tasks and the time clock, in the local driver
 * ------------------------------------------------------------------ */

// NOW is Wednesday 2026-12-02 in Chicago: ISO weekday 3.
const SEED = [
  { task_id: "unlock-door", repeat: "daily", note: "by 8 am" },
  { task_id: "sweep-red", repeat: "weekly", weekdays: [3] },
  { task_id: "wash-towels", repeat: "weekly", weekdays: [3] },
  { task_id: "lock-door", repeat: "weekly", weekdays: [3] },
  { task_id: "be-kind", repeat: "daily" },
  { text: "Water the fern", repeat: "weekly", weekdays: [3] },
  { task_id: "greet-guests", repeat: "weekly", weekdays: [4] },
];
const S = seedAssignmentId;
const [PA, PB] = LOCAL_PUNCHES;
const WED = [S(1), S(2), S(3), S(6), S(4)];

function planDriver({ now = () => NOW, modules, punches, employees, seed = SEED } = {}) {
  const driverStorage = memoryStorage();
  const driver = createLocalDriver({
    loadContent: async (s) => (s === "studio-dev" ? VALID : null),
    loadAssignments: async () => seed,
    storage: driverStorage,
    now,
    ...(modules ? { modules } : {}),
    ...(punches ? { punches } : {}),
    ...(employees ? { employees } : {}),
  });
  const rpc = async (name, args) => (await driver.rpc(name, args)).data;
  const api = (storage = memoryStorage()) => createOpsApi({ db: driver, slug: "studio-dev", storage, now });
  return { driver, driverStorage, rpc, api };
}
const saveA = (rpc, a, slug = "studio-dev") => rpc("studio_ops_assign_save", { p_slug: slug, p_assignment: a });
const listA = (rpc, from, to = from) => rpc("studio_ops_assign_list", { p_slug: "studio-dev", p_from: from, p_to: to });

describe("local driver: names and calendar", () => {
  it("short and full names", () => {
    eq(shortName("Ana", "rivera"), "Ana R.");
    eq(shortName("  Bo ", ""), "Bo");
    eq(shortName("", ""), "Coordinator");
    eq(fullName(" Ana ", " Rivera "), "Ana Rivera");
    eq(fullName("", " "), null);
    eq(isoWeekday("2026-12-02"), 3);
    eq(isoWeekday("2026-12-06"), 7);
  });
  it("the fake coordinators are clearly invented", () => {
    deepEq(LOCAL_PUNCHES.map((p) => shortName(p.first_name, p.last_name)), ["Test Ana R.", "Test Beto M."]);
  });
});

describe("local driver: board, assigned and on_shift", () => {
  it("board carries today's resolved assignments and who is on shift", async () => {
    const { api } = planDriver();
    const b = await api().fetchBoard();
    deepEq(b.assigned.map((a) => a.key), WED, "the reminder is left out, the Thursday task too");
    deepEq([b.assigned[0].when, b.assigned[0].note, b.assigned[0].scope, b.assigned.at(-1).when], ["opening", "by 8 am", "day", "closing"]);
    deepEq(b.on_shift, [{ punch_id: PA.id, name: "Test Ana R." }, { punch_id: PB.id, name: "Test Beto M." }]);
  });
  it("closed, deleted, instructor and stale punches are not on shift", async () => {
    const punches = [
      { ...PA, clock_out_at: "2026-12-02T15:00:00.000Z" },
      { ...PB, deleted: true },
      { id: "0000a003-0000-4000-8000-000000000003", employee_id: "e3", first_name: "Ines", last_name: "Teach", shift_role: "instructor", hoursAgo: 1 },
      { id: "0000a004-0000-4000-8000-000000000004", employee_id: "e4", first_name: "Old", last_name: "Shift", hoursAgo: 19 },
      { id: "0000a005-0000-4000-8000-000000000005", employee_id: "e5", first_name: "Cara", last_name: "Diaz", hoursAgo: 1 },
    ];
    const { api } = planDriver({ punches });
    deepEq((await api().fetchBoard()).on_shift.map((s) => s.name), ["Cara D."]);
  });
});

describe("local driver: punch-linked runs", () => {
  it("start, a second start is in-use with no token, the first device gets back in, signed-off after submit", async () => {
    const { api, driverStorage } = planDriver();
    const phone = memoryStorage();
    const a1 = api(phone);
    const s1 = await a1.startRun({ name: "ignored", parts: ["opening"], punchId: PA.id });
    deepEq([s1.ok, "resumed" in s1, s1.shift_date], [true, false, "2026-12-02"]);
    await a1.saveRun({ ticks: { [S(1)]: "2026-12-02T15:00:00Z" }, parts: ["opening"], staffNote: "only staff" });
    const a2 = api();
    const s2 = await a2.startRun({ parts: ["closing"], punchId: PA.id });
    deepEq(s2, { ok: false, reason: "in-use" });
    ok(!JSON.stringify(s2).includes("only staff"));
    deepEq([a2.storedRun(), a2.punchRun(PA.id)], [null, null], "the other phone holds nothing");
    eq((await a1.resumeRun()).ok, true, "the first token still works");
    a1.clearRun(); // Start over keeps the punch map
    const back = await a1.resumeLinked(PA.id);
    deepEq([back.ok, back.run.run_id, back.run.name, back.run.linked, back.run.parts], [true, s1.run_id, "Test Ana R.", true, ["opening"]]);
    eq(a1.storedRun().run_id, s1.run_id);
    const run = JSON.parse(driverStorage.getItem("lsp.opsManual.local.runs")).find((r) => r.id === s1.run_id);
    deepEq([run.employee_name, run.employee_id, run.punch_id, run.source, run.parts], ["Test Ana Rivera", PA.employee_id, PA.id, "web", ["opening"]]);
    eq((await api().startRun({ punchId: "0000a009-0000-4000-8000-000000000009" })).reason, "bad-punch");
    await a1.submitRun({ ticks: {}, parts: ["opening"] });
    eq(a1.punchRun(PA.id), null, "submitted: the punch entry goes");
    eq((await api().startRun({ punchId: PA.id })).reason, "signed-off");
    deepEq((await api().fetchBoard()).on_shift.map((s) => s.name), ["Test Beto M."]);
  });
  it("a shift that started before midnight is filed on the clock-in date, with that day's lists", async () => {
    // Thursday 2026-12-03 00:30 in Chicago; the punch clocked in Wednesday 23:00.
    const now = Date.parse("2026-12-03T06:30:00.000Z");
    const punches = [{ ...PA, hoursAgo: undefined, clock_in_at: "2026-12-03T05:00:00.000Z" }, { ...PB, hoursAgo: undefined, clock_in_at: "2026-12-03T05:10:00.000Z" }];
    const { api, driverStorage, rpc } = planDriver({ now: () => now, punches });
    const x = api();
    await x.startRun({ name: "Xena" });
    // Wednesday evening someone wiped the mirror and did the fern; Thursday they swept.
    await x.saveRun({ ticks: { "wipe-mirror": "2026-12-03T04:00:00.000Z", [S(6)]: "2026-12-03T04:10:00.000Z", "sweep-red": "2026-12-03T06:20:00.000Z" } });
    const a = api();
    const s = await a.startRun({ parts: [], punchId: PA.id });
    eq(s.shift_date, "2026-12-02");
    await a.submitRun({ ticks: {}, parts: [] });
    const runs = JSON.parse(driverStorage.getItem("lsp.opsManual.local.runs"));
    const run = runs.find((r) => r.id === s.run_id);
    deepEq(run.assigned.map((e) => e.key), [S(2), S(3), S(6)], "Wednesday's list, not Thursday's");
    deepEq(run.assigned.find((e) => e.key === S(6)).done_by, "Xena");
    deepEq([run.snapshot.find((t) => t.task_id === "wipe-mirror").done_by, run.snapshot.find((t) => t.task_id === "sweep-red").done_at], ["Xena", null]);
    const k = await rpc("studio_ops_kiosk_signoff", { p_slug: "studio-dev", p_punch_id: PB.id, p_done: [] });
    const krun = JSON.parse(driverStorage.getItem("lsp.opsManual.local.runs")).find((r) => r.id === k.run_id);
    deepEq([krun.shift_date, krun.assigned.map((e) => e.key)], ["2026-12-02", [S(2), S(3), S(6)]]);
  });
  it("submit writes the assigned record by assignment key, and credits the snapshot", async () => {
    const { api, driverStorage } = planDriver();
    const cleo = api();
    await cleo.startRun({ name: "Cleo" });
    await cleo.saveRun({ ticks: { [S(2)]: "2026-12-02T15:00:00Z", [S(6)]: "2026-12-02T15:01:00Z" } });
    const board = await api().fetchBoard();
    ok(board.day.some((d) => d.task_id === S(6) && d.name === "Cleo"), "assignment key in the day list");
    const ana = api();
    const s = await ana.startRun({ parts: ["opening"], punchId: PA.id });
    const sb = await ana.submitRun({ ticks: { [S(1)]: "2026-12-02T14:00:00Z" }, parts: ["opening"], skipNote: "  Towels were out  " });
    deepEq([sb.assigned_count, sb.assigned_done], [4, 3]);
    const run = JSON.parse(driverStorage.getItem("lsp.opsManual.local.runs")).find((r) => r.id === s.run_id);
    eq(run.skip_note, "Towels were out");
    deepEq(run.assigned.map((a) => [a.key, a.done_by]), [[S(1), null], [S(2), "Cleo"], [S(3), null], [S(6), "Cleo"]]);
    deepEq(Object.keys(run.assigned[0]).sort(), ["assignment_id", "done_at", "done_by", "employee_id", "key", "note", "part", "task_id", "text", "time", "when"]);
    ok(run.assigned.every((a) => a.employee_id === null));
    deepEq(run.assigned.map((a) => a.when), ["opening", null, null, null]);
    eq(run.assigned[2].done_at, null);
    eq(run.snapshot.find((t) => t.task_id === "unlock-door").done_at, "2026-12-02T14:00:00.000Z", "the assigned tick counts for the task");
    eq(run.ticks["unlock-door"], undefined, "the stored ticks are left as sent");
  });
});

describe("local driver: assignments (dashboard)", () => {
  it("list: seed rows with fixed ids, days resolved, done by key", async () => {
    const { rpc, api } = planDriver();
    const cleo = api();
    await cleo.startRun({ name: "Cleo" });
    await cleo.saveRun({ ticks: { [S(2)]: "2026-12-02T15:00:00Z" } });
    const l = await listA(rpc, "2026-12-02", "2026-12-03");
    deepEq([l.ok, l.today, l.assignments.length, Object.keys(l.days)], [true, "2026-12-02", 6, ["2026-12-02", "2026-12-03"]]);
    deepEq(l.assignments.map((a) => a.id), [S(1), S(2), S(3), S(4), S(6), S(7)], "the bad seed row is left out, ids stay put");
    deepEq(l.days["2026-12-02"].map((a) => a.key), WED);
    deepEq(l.days["2026-12-03"].map((a) => a.key), [S(1), S(7)]);
    deepEq(l.days["2026-12-02"][1].done, { name: "Cleo", at: "2026-12-02T15:00:00.000Z" });
    eq(l.days["2026-12-02"][0].done, null);
  });
  it("bad-range, forbidden, no-manual", async () => {
    const { rpc } = planDriver();
    eq((await listA(rpc, "2026-12-03", "2026-12-02")).reason, "bad-range");
    eq((await listA(rpc, "2026-12-01", "2027-02-01")).reason, "bad-range");
    eq((await listA(rpc, "2026-12-01", "2027-01-31")).ok, true, "62 days");
    eq((await listA(rpc, null, "2026-12-01")).reason, "bad-range");
    eq((await rpc("studio_ops_assign_list", { p_slug: "nope-slug", p_from: "2026-12-01", p_to: "2026-12-01" })).reason, "no-manual");
    const kioskOnly = planDriver({ modules: ["time_clock"] });
    for (const [name, args] of [
      ["studio_ops_assign_list", { p_slug: "studio-dev", p_from: "2026-12-01", p_to: "2026-12-01" }],
      ["studio_ops_assign_save", { p_slug: "studio-dev", p_assignment: { text: "x", repeat: "daily" } }],
      ["studio_ops_assign_delete", { p_slug: "studio-dev", p_id: S(1) }],
      ["studio_ops_assign_skip", { p_slug: "studio-dev", p_id: S(1), p_date: "2026-12-02", p_skip: true }],
      ["studio_ops_followthrough", { p_slug: "studio-dev", p_from: "2026-12-01", p_to: "2026-12-02" }],
    ]) {
      eq((await kioskOnly.rpc(name, args)).reason, "forbidden", name);
    }
    const dashOnly = planDriver({ modules: ["studio_ops"] });
    eq((await dashOnly.rpc("studio_ops_kiosk_plan", { p_slug: "studio-dev" })).reason, "forbidden");
  });
  it("save inserts and normalises; the seed is kept around it", async () => {
    const { rpc } = planDriver();
    const sv = await saveA(rpc, { task_id: "lock-door", shift: "opening", repeat: "once", on_date: "2026-12-02", weekdays: [1], at_time: "21:00:00", note: "  last ", slug: "x" });
    ok(sv.ok, JSON.stringify(sv));
    deepEq(
      [sv.assignment.shift, sv.assignment.weekdays, sv.assignment.at_time, sv.assignment.note, sv.assignment.updated_by_name],
      [null, null, "21:00", "last", "Local preview"],
    );
    ok(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/.test(sv.assignment.created_at), sv.assignment.created_at);
    const l = await listA(rpc, "2026-12-02");
    eq(l.assignments.length, 7);
    deepEq(l.days["2026-12-02"].map((a) => a.key), [S(1), S(2), S(3), S(6), sv.assignment.id, S(4)], "timed closing task first in the closing group");
  });
  it("update by id keeps created_at; unknown id is not-found; bad and bad-task", async () => {
    const { rpc } = planDriver();
    const l = await listA(rpc, "2026-12-02");
    const fern = l.assignments.find((a) => a.id === S(6));
    const up = await saveA(rpc, { ...fern, text: "Water the ferns", repeat: "daily" });
    deepEq([up.ok, up.assignment.id, up.assignment.created_at, up.assignment.text, up.assignment.weekdays], [true, S(6), fern.created_at, "Water the ferns", null]);
    eq((await saveA(rpc, { ...fern, id: "00000000-0000-4000-8000-0000000000ff" })).reason, "not-found");
    eq((await saveA(rpc, { text: "x" })).reason, "bad-assignment");
    eq((await saveA(rpc, { task_id: "be-kind", repeat: "daily" })).reason, "bad-task");
    eq((await saveA(rpc, { text: "x", repeat: "daily" }, "nope-slug")).reason, "no-manual");
  });
  it("too-many at 300", async () => {
    const seed = Array.from({ length: 300 }, (_, i) => ({ text: `Filler ${i}`, repeat: "once", on_date: "2026-12-01" }));
    const { rpc } = planDriver({ seed });
    eq((await saveA(rpc, { text: "One more", repeat: "daily" })).reason, "too-many");
    eq((await saveA(rpc, { id: S(1), text: "Edited", repeat: "daily" })).ok, true, "an update is fine at the cap");
  });
  it("if_updated_at: a save over a row changed since is refused with the current row", async () => {
    const { rpc } = planDriver();
    const made = (await saveA(rpc, { text: "Stamp", repeat: "daily" })).assignment;
    const edit = (extra) => ({ id: made.id, text: "Stamp", repeat: "daily", ...extra });
    const one = await saveA(rpc, edit({ note: "one", if_updated_at: made.updated_at }));
    deepEq([one.ok, one.assignment.note, "if_updated_at" in one.assignment], [true, "one", false]);
    ok(Date.parse(one.assignment.updated_at) - Date.parse(made.updated_at) >= 2, "each change moves the stamp on");
    const stale = await saveA(rpc, edit({ note: "two", if_updated_at: made.updated_at }));
    deepEq([stale.ok, stale.reason, stale.assignment], [false, "changed", one.assignment]);
    eq((await listA(rpc, "2026-12-02")).assignments.find((a) => a.id === made.id).note, "one", "nothing written");
    eq((await saveA(rpc, edit({ note: "three" }))).assignment.note, "three", "no stamp: last write wins");
    eq((await saveA(rpc, edit({ note: "four", if_updated_at: null }))).assignment.note, "four", "null is no stamp");
    for (const bad of ["soon", "", 5, true, {}]) eq((await saveA(rpc, edit({ if_updated_at: bad }))).reason, "bad-assignment", JSON.stringify(bad));
    eq((await saveA(rpc, { text: "New", repeat: "daily", if_updated_at: "2020-01-01T00:00:00Z" })).ok, true, "ignored on a new row");
    eq((await saveA(rpc, edit({ if_updated_at: made.updated_at, extra: 1 }))).reason, "bad-assignment", "other unknown keys still refuse");
    eq((await saveA(rpc, { id: "00000000-0000-4000-8000-0000000000ff", text: "x", repeat: "daily", if_updated_at: made.updated_at })).reason, "not-found");
    const now = (await listA(rpc, "2026-12-02")).assignments.find((a) => a.id === made.id);
    const sk = await rpc("studio_ops_assign_skip", { p_slug: "studio-dev", p_id: made.id, p_date: "2026-12-03", p_skip: true });
    eq((await saveA(rpc, edit({ note: "late", if_updated_at: now.updated_at }))).reason, "changed", "a skip moves the stamp too");
    eq((await saveA(rpc, edit({ note: "ok", skip_dates: sk.assignment.skip_dates, if_updated_at: sk.assignment.updated_at }))).ok, true);
  });
  it("skip and un-skip a repeating one; once refuses; delete is idempotent", async () => {
    const { rpc } = planDriver();
    const sk = await rpc("studio_ops_assign_skip", { p_slug: "studio-dev", p_id: S(1), p_date: "2026-12-02", p_skip: true });
    deepEq([sk.ok, sk.assignment.skip_dates], [true, ["2026-12-02"]]);
    ok(!(await listA(rpc, "2026-12-02")).days["2026-12-02"].some((a) => a.key === S(1)));
    const un = await rpc("studio_ops_assign_skip", { p_slug: "studio-dev", p_id: S(1), p_date: "2026-12-02", p_skip: false });
    deepEq(un.assignment.skip_dates, []);
    const once = await saveA(rpc, { text: "Once", repeat: "once", on_date: "2026-12-02" });
    eq((await rpc("studio_ops_assign_skip", { p_slug: "studio-dev", p_id: once.assignment.id, p_date: "2026-12-02", p_skip: true })).reason, "bad-assignment");
    eq((await rpc("studio_ops_assign_skip", { p_slug: "studio-dev", p_id: "00000000-0000-4000-8000-0000000000ff", p_date: "2026-12-02", p_skip: true })).reason, "not-found");
    deepEq(await rpc("studio_ops_assign_delete", { p_slug: "studio-dev", p_id: S(6) }), { ok: true });
    deepEq(await rpc("studio_ops_assign_delete", { p_slug: "studio-dev", p_id: S(6) }), { ok: true });
    ok(!(await listA(rpc, "2026-12-02")).assignments.some((a) => a.id === S(6)));
  });
  it("the same task twice in a day is ticked separately", async () => {
    const { rpc, api } = planDriver();
    const extra = await saveA(rpc, { task_id: "sweep-red", repeat: "once", on_date: "2026-12-02", at_time: "13:00" });
    const a = api();
    await a.startRun({ name: "Dee" });
    await a.saveRun({ ticks: { [extra.assignment.id]: "2026-12-02T15:00:00Z" } });
    const day = (await listA(rpc, "2026-12-02")).days["2026-12-02"].filter((x) => x.task_id === "sweep-red");
    deepEq(day.map((x) => [x.key, x.done?.name ?? null]), [[extra.assignment.id, "Dee"], [S(2), null]]);
  });
  it("reset forgets the local edits and brings the seed back", async () => {
    const { rpc, driver } = planDriver();
    await rpc("studio_ops_assign_delete", { p_slug: "studio-dev", p_id: S(1) });
    eq((await listA(rpc, "2026-12-02")).assignments.length, 5);
    driver.reset("studio-dev");
    eq((await listA(rpc, "2026-12-02")).assignments.length, 6);
  });
  it("the driver can be awaited directly, like a Supabase call", async () => {
    const { driver } = planDriver();
    const { data, error } = await driver.rpc("studio_ops_assign_list", { p_slug: "studio-dev", p_from: "2026-12-02", p_to: "2026-12-02" });
    deepEq([data.ok, error], [true, null]);
  });
});

describe("local driver: kiosk", () => {
  it("kiosk plan, sign-off creates a run, second call is idempotent", async () => {
    const { rpc, driverStorage } = planDriver();
    const kp = await rpc("studio_ops_kiosk_plan", { p_slug: "studio-dev" });
    deepEq([kp.ok, kp.today, kp.assigned.length, kp.day.length, kp.runs.length], [true, "2026-12-02", 5, 0, 0]);
    const args = { p_slug: "studio-dev", p_punch_id: PB.id, p_opened: false, p_closing: true, p_done: [S(4)], p_skip_note: " ", p_at: "2026-12-02T15:30:00Z" };
    const k1 = await rpc("studio_ops_kiosk_signoff", args);
    deepEq([k1.ok, k1.already, k1.assigned_count, k1.assigned_done], [true, false, 4, 1]);
    const runs = () => JSON.parse(driverStorage.getItem("lsp.opsManual.local.runs"));
    const r1 = runs().find((r) => r.punch_id === PB.id);
    deepEq([r1.source, r1.coordinator_name, r1.parts, r1.ticks[S(4)], r1.skip_note], ["kiosk", "Test Beto M.", ["closing"], "2026-12-02T15:30:00.000Z", null]);
    eq(r1.snapshot.find((t) => t.task_id === "lock-door").done_at, "2026-12-02T15:30:00.000Z");
    const k2 = await rpc("studio_ops_kiosk_signoff", args);
    deepEq([k2.already, k2.run_id, k2.assigned_done], [true, k1.run_id, 1]);
    eq(runs().find((r) => r.punch_id === PB.id).updated_at, r1.updated_at, "nothing rewritten");
    const k3 = await rpc("studio_ops_kiosk_signoff", { ...args, p_done: [S(2)], p_skip_note: "No mop" });
    deepEq([k3.already, k3.assigned_done], [true, 2]);
    eq(runs().find((r) => r.punch_id === PB.id).skip_note, "No mop");
    eq(runs().filter((r) => r.punch_id === PB.id).length, 1);
    const kp2 = await rpc("studio_ops_kiosk_plan", { p_slug: "studio-dev" });
    deepEq(kp2.runs.map((r) => [r.punch_id, r.ticked]), [[PB.id, [S(2), S(4)].sort()]]);
    ok(kp2.day.some((d) => d.key === S(4) && d.name === "Test Beto M."));
  });
  it("sign-off merges into the web run for the punch", async () => {
    const { rpc, api, driverStorage } = planDriver();
    const a = api();
    const s = await a.startRun({ parts: [], punchId: PA.id });
    await a.saveRun({ ticks: { [S(2)]: "2026-12-02T15:00:00Z" } });
    const k = await rpc("studio_ops_kiosk_signoff", { p_slug: "studio-dev", p_punch_id: PA.id, p_opened: true, p_closing: false, p_done: [S(1)], p_skip_note: null, p_at: null });
    deepEq([k.run_id, k.already], [s.run_id, false]);
    const run = JSON.parse(driverStorage.getItem("lsp.opsManual.local.runs")).find((r) => r.id === s.run_id);
    deepEq([run.source, run.parts, Object.keys(run.ticks).sort()], ["web", ["opening"], [S(1), S(2)].sort()]);
    eq((await a.saveRun({})).reason, "submitted");
  });
  it("bad punch, bad done, future time clamped", async () => {
    const { rpc, driverStorage } = planDriver();
    eq((await rpc("studio_ops_kiosk_signoff", { p_slug: "studio-dev", p_punch_id: "0000a009-0000-4000-8000-000000000009" })).reason, "bad-punch");
    eq((await rpc("studio_ops_kiosk_signoff", { p_slug: "studio-dev", p_punch_id: PA.id, p_done: ["Bad Key"] })).reason, "bad-done");
    eq(driverStorage.getItem("lsp.opsManual.local.runs"), null, "a refused call makes no run");
    await rpc("studio_ops_kiosk_signoff", { p_slug: "studio-dev", p_punch_id: PA.id, p_done: ["greet-guests"], p_at: "2099-01-01T00:00:00Z" });
    const run = JSON.parse(driverStorage.getItem("lsp.opsManual.local.runs"))[0];
    deepEq([run.shift_date, run.ticks["greet-guests"]], ["2026-12-02", new Date(NOW).toISOString()]);
  });
});

describe("local driver: opening-only and closing-only tasks", () => {
  async function setup() {
    const d = planDriver({ seed: [] });
    const ids = {};
    for (const [k, a] of Object.entries({
      CO: { text: "Open the blinds", shift: "opening", repeat: "daily" },
      CC: { text: "Close the blinds", shift: "closing", repeat: "daily" },
      MATS: { task_id: "count-mats", shift: "closing", repeat: "weekly", weekdays: [3] },
      WIPE: { task_id: "wipe-mirror", repeat: "once", on_date: "2026-12-02" },
    })) ids[k] = (await saveA(d.rpc, a)).assignment.id;
    return { ...d, ids };
  }
  it("submit records only what applies, with when", async () => {
    const { api, driverStorage, ids } = await setup();
    const mid = api();
    const s1 = await mid.startRun({ name: "Mid" });
    const sb1 = await mid.submitRun({ ticks: { [ids.WIPE]: "2026-12-02T15:00:00Z" } });
    deepEq([sb1.assigned_count, sb1.assigned_done], [1, 1]);
    const close = api();
    const s2 = await close.startRun({ name: "Close", parts: ["closing"] });
    const sb2 = await close.submitRun({ ticks: { [ids.CC]: "2026-12-02T15:00:00Z" }, parts: ["closing"] });
    deepEq([sb2.assigned_count, sb2.assigned_done], [3, 2], "the closing custom task, the closing shift task, and the shared maintenance task");
    const runs = JSON.parse(driverStorage.getItem("lsp.opsManual.local.runs"));
    deepEq(runs.find((r) => r.id === s1.run_id).assigned.map((a) => a.key), [ids.WIPE]);
    deepEq(runs.find((r) => r.id === s2.run_id).assigned.map((a) => [a.key, a.when, a.done_by]), [[ids.WIPE, null, "Mid"], [ids.MATS, "closing", null], [ids.CC, "closing", null]]);
  });
  it("kiosk sign-off and followthrough count by the shift", async () => {
    const { rpc, ids } = await setup();
    const k1 = await rpc("studio_ops_kiosk_signoff", { p_slug: "studio-dev", p_punch_id: PA.id, p_opened: true, p_closing: false, p_done: [ids.CO], p_skip_note: null, p_at: null });
    deepEq([k1.assigned_count, k1.assigned_done], [2, 1]);
    const k2 = await rpc("studio_ops_kiosk_signoff", { p_slug: "studio-dev", p_punch_id: PB.id, p_opened: false, p_closing: false, p_done: [], p_skip_note: null, p_at: null });
    deepEq([k2.assigned_count, k2.assigned_done], [1, 0]);
    const ft = await rpc("studio_ops_followthrough", { p_slug: "studio-dev", p_from: "2026-12-02", p_to: "2026-12-02" });
    deepEq(ft.rows.filter((r) => r.punch_id).map((r) => [r.punch_id, r.assigned_count, r.assigned_done]).sort(), [[PA.id, 2, 1], [PB.id, 1, 0]].sort());
  });
});

describe("local driver: followthrough", () => {
  it("signed-off, in-progress, none and typed-name rows", async () => {
    const punches = [...LOCAL_PUNCHES, { id: "0000a005-0000-4000-8000-000000000005", employee_id: "0000b005-0000-4000-8000-000000000005", first_name: "Cara", last_name: "Diaz", hoursAgo: 1 }];
    const { rpc, api } = planDriver({ punches });
    await rpc("studio_ops_kiosk_signoff", { p_slug: "studio-dev", p_punch_id: PA.id, p_closing: true, p_done: [], p_skip_note: "Short staffed" });
    await api().startRun({ parts: [], punchId: PB.id });
    await api().startRun({ name: "Typed Tess" });
    const ft = await rpc("studio_ops_followthrough", { p_slug: "studio-dev", p_from: "2026-12-01", p_to: "2026-12-02" });
    const by = Object.fromEntries(ft.rows.map((r) => [r.name, r]));
    deepEq([by["Test Ana Rivera"].status, by["Test Ana Rivera"].has_skip_note, by["Test Ana Rivera"].source], ["signed-off", true, "kiosk"]);
    eq(by["Test Beto Mora"].status, "in-progress");
    deepEq([by["Cara Diaz"].status, by["Cara Diaz"].run_id, by["Cara Diaz"].source], ["none", null, null]);
    deepEq([by["Typed Tess"].status, by["Typed Tess"].punch_id], ["in-progress", null]);
    deepEq(Object.keys(ft.rows[0]).sort(), ["assigned_count", "assigned_done", "clock_in_at", "clock_out_at", "employee_id", "has_skip_note", "name", "punch_id", "run_id", "shift_date", "source", "status"]);
    eq((await rpc("studio_ops_followthrough", { p_slug: "studio-dev", p_from: "2026-12-02", p_to: "2026-12-01" })).reason, "bad-range");
    eq((await rpc("studio_ops_followthrough", { p_slug: "studio-dev", p_from: "2026-01-01", p_to: "2026-05-01" })).reason, "bad-range");
  });
});

describe("api: who this phone remembers", () => {
  it("remembers the last name, forgets after 120 days, ignores junk", () => {
    let now = NOW;
    const storage = memoryStorage();
    const api = createOpsApi({ db: null, slug: "studio", storage, now: () => now });
    eq(meKey("studio"), "lsp.opsManual.studio.me");
    eq(api.rememberedMe(), "");
    api.rememberMe("  Ana R.  ");
    deepEq(JSON.parse(storage.getItem("lsp.opsManual.studio.me")), { name: "Ana R.", at: new Date(NOW).toISOString() });
    eq(api.rememberedMe(), "Ana R.");
    api.rememberMe("   ");
    eq(api.rememberedMe(), "Ana R.", "an empty name changes nothing");
    api.rememberMe("Beto M.");
    eq(api.rememberedMe(), "Beto M.", "another name replaces it");
    now = NOW + ME_MAX_AGE_MS - 1000;
    eq(api.rememberedMe(), "Beto M.");
    now = NOW + ME_MAX_AGE_MS + 1000;
    eq(api.rememberedMe(), "");
    eq(storage.getItem("lsp.opsManual.studio.me"), null, "an old entry is removed");
    for (const junk of ["{oops", JSON.stringify({ name: 5, at: new Date(NOW).toISOString() }), JSON.stringify({ name: "Ana", at: "never" })]) {
      storage.setItem("lsp.opsManual.studio.me", junk);
      eq(api.rememberedMe(), "", junk);
    }
  });
  it("clearRun (Start over) keeps it; each slug has its own", () => {
    const storage = memoryStorage();
    const api = createOpsApi({ db: null, slug: "studio", storage, now: () => NOW });
    api.rememberMe("Ana R.");
    api.clearRun();
    eq(api.rememberedMe(), "Ana R.");
    eq(createOpsApi({ db: null, slug: "studio-dev", storage, now: () => NOW }).rememberedMe(), "");
  });
  it("a linked start stores the punch id on the run", async () => {
    const storage = memoryStorage();
    const db = fakeClient({ data: { ok: true, run_id: RUN_ID, token: TOKEN, shift_date: "2026-12-01", started_at: "2026-12-01T15:00:00Z" }, error: null });
    const api = createOpsApi({ db, slug: "studio", storage });
    eq((await api.startRun({ name: "", parts: [], punchId: LOCAL_PUNCHES[1].id.toUpperCase() })).ok, true);
    eq(api.storedRun().punch_id, LOCAL_PUNCHES[1].id);
  });
});

describe("local driver: a task for one coordinator", () => {
  const BETO = PB.employee_id;
  async function setup(opts = {}) {
    const d = planDriver({ seed: [{ text: "Everyone's", repeat: "daily" }], ...opts });
    const mine = await saveA(d.rpc, { task_id: "count-mats", repeat: "daily", employee_id: BETO.toUpperCase(), note: "Just Beto" });
    return { ...d, mine, K: mine.assignment.id, A: S(1) };
  }
  it("save: bad-employee for someone who is not a coordinator; the name comes back", async () => {
    const employees = [
      { id: PA.employee_id, first_name: "Test Ana", last_name: "Rivera", profile_role: "coordinator" },
      { id: BETO, first_name: "Test Beto", last_name: "Mora", profile_role: "both" },
      { id: "0000b003-0000-4000-8000-000000000003", first_name: "Test Ines", last_name: "Teach", profile_role: "instructor" },
      { id: "0000b004-0000-4000-8000-000000000004", first_name: "Test Gone", last_name: "Person", profile_role: "coordinator", deleted: true },
      { id: "0000b005-0000-4000-8000-000000000005", first_name: "Test Idle", last_name: "Coord", profile_role: "coordinator", is_active: false },
    ];
    const { rpc } = planDriver({ employees, seed: [] });
    for (const id of ["0000b003-0000-4000-8000-000000000003", "0000b004-0000-4000-8000-000000000004", "0000b009-0000-4000-8000-000000000009"]) {
      deepEq(await saveA(rpc, { text: "x", repeat: "daily", employee_id: id }), { ok: false, reason: "bad-employee" }, id);
    }
    eq((await saveA(rpc, { text: "x", repeat: "daily", employee_id: "nope" })).reason, "bad-assignment");
    eq((await saveA(rpc, { task_id: "be-kind", repeat: "daily", employee_id: "0000b009-0000-4000-8000-000000000009" })).reason, "bad-task");
    const ok1 = await saveA(rpc, { text: "Beto's", repeat: "daily", employee_id: BETO });
    deepEq([ok1.ok, ok1.assignment.employee_id, ok1.assignment.employee_name], [true, BETO, "Test Beto Mora"]);
    eq((await saveA(rpc, { text: "Idle's", repeat: "daily", employee_id: "0000b005-0000-4000-8000-000000000005" })).ok, true, "inactive but a coordinator");
    const l = await listA(rpc, "2026-12-02");
    deepEq(l.coordinators, [
      { id: PA.employee_id, name: "Test Ana Rivera" },
      { id: BETO, name: "Test Beto Mora" },
    ]);
    // Both rows were made in the same millisecond, so their order is not fixed.
    deepEq(l.assignments.map((a) => a.employee_name).sort(), ["Test Beto Mora", "Test Idle Coord"]);
    ok(l.days["2026-12-02"].some((d) => d.employee_id === BETO), "the day list carries the employee id");
    const plain = await saveA(rpc, { ...ok1.assignment, employee_id: undefined });
    deepEq([plain.assignment.employee_id, plain.assignment.employee_name], [null, null], "a save without employee_id is for anyone");
  });
  it("board: the item shows only while the person is clocked in, without the employee id", async () => {
    const { api, K, A } = await setup();
    const b = await api().fetchBoard();
    const item = b.assigned.find((a) => a.key === K);
    deepEq([item.for_name, item.for_punches], ["Test Beto M.", [PB.id]]);
    ok(!("employee_id" in item));
    deepEq([b.assigned.find((a) => a.key === A).for_name, b.assigned.find((a) => a.key === A).for_punches], [null, null]);
    ok(!/employee|0000b0/.test(JSON.stringify(b)), "no employee data");
    deepEq(assignedFor(b.assigned, [], PB.id).map((a) => a.key), [K, A]);
    deepEq(assignedFor(b.assigned, [], PA.id).map((a) => a.key), [A]);
    const away = await setup({ punches: [LOCAL_PUNCHES[0], { ...PB, clock_out_at: "2026-12-02T15:00:00.000Z" }] });
    ok(!(await away.api().fetchBoard()).assigned.some((a) => a.key === away.K), "clocked out: gone");
  });
  it("runs: counted for the person only; other people's ticks are dropped and never credit it", async () => {
    const { api, rpc, driverStorage, K, A } = await setup();
    const runs = () => JSON.parse(driverStorage.getItem("lsp.opsManual.local.runs"));
    const ana = api();
    const sa = await ana.startRun({ parts: [], punchId: PA.id });
    eq((await ana.saveRun({ ticks: { [K]: "2026-12-02T15:00:00Z", [A]: "2026-12-02T15:00:00Z" } })).ok, true, "the save does not fail");
    deepEq(Object.keys(runs().find((r) => r.id === sa.run_id).ticks), [A]);
    const tess = api();
    const st = await tess.startRun({ name: "Tess" });
    await tess.saveRun({ ticks: { [K]: "2026-12-02T15:00:00Z" } });
    deepEq(runs().find((r) => r.id === st.run_id).ticks, {});
    // A tick stored before the task was Beto's.
    const all = runs();
    all.find((r) => r.id === st.run_id).ticks = { [K]: "2026-12-02T15:00:00.000Z" };
    driverStorage.setItem("lsp.opsManual.local.runs", JSON.stringify(all));
    const b = await api().fetchBoard();
    ok(!b.day.some((d) => d.task_id === K), "never done for the day");
    eq((await listA(rpc, "2026-12-02")).days["2026-12-02"].find((a) => a.key === K).done, null);
    const sbA = await ana.submitRun({ ticks: { [K]: "2026-12-02T15:00:00Z", [A]: "2026-12-02T15:00:00Z" } });
    deepEq([sbA.assigned_count, sbA.assigned_done], [1, 1]);
    eq(runs().find((r) => r.id === sa.run_id).snapshot.find((t) => t.task_id === "count-mats").done_at, null);
    const sbT = await tess.submitRun({ ticks: { [K]: "2026-12-02T15:00:00Z" } });
    deepEq([sbT.assigned_count, sbT.assigned_done], [1, 1]);
    const beto = api();
    const sb = await beto.startRun({ parts: [], punchId: PB.id });
    const sbB = await beto.submitRun({ ticks: { [K]: "2026-12-02T15:30:00Z" } });
    deepEq([sbB.assigned_count, sbB.assigned_done], [2, 2]);
    const brun = runs().find((r) => r.id === sb.run_id);
    deepEq(brun.assigned.map((a) => [a.key, a.employee_id, a.done_by]), [[K, BETO, null], [A, null, "Test Ana R."]]);
    eq(brun.snapshot.find((t) => t.task_id === "count-mats").done_at, "2026-12-02T15:30:00.000Z");
    const ft = await rpc("studio_ops_followthrough", { p_slug: "studio-dev", p_from: "2026-12-02", p_to: "2026-12-02" });
    deepEq(ft.rows.filter((r) => r.punch_id).map((r) => [r.punch_id, r.assigned_count]).sort(), [[PA.id, 1], [PB.id, 2]].sort());
  });
  it("kiosk: plan carries employee_id; sign-off ignores another person's key", async () => {
    const { rpc, driverStorage, K, A } = await setup({ punches: [LOCAL_PUNCHES[0], { ...PB, clock_out_at: "2026-12-02T15:00:00.000Z" }] });
    const kp = await rpc("studio_ops_kiosk_plan", { p_slug: "studio-dev" });
    deepEq(kp.assigned.map((a) => [a.key, a.employee_id]), [[K, BETO], [A, null]], "listed though Beto is clocked out");
    const k = await rpc("studio_ops_kiosk_signoff", { p_slug: "studio-dev", p_punch_id: PA.id, p_done: [K, A, "x-free"] });
    deepEq([k.ok, k.assigned_count, k.assigned_done], [true, 1, 1]);
    const run = JSON.parse(driverStorage.getItem("lsp.opsManual.local.runs")).find((r) => r.id === k.run_id);
    deepEq(Object.keys(run.ticks).sort(), [A, "x-free"].sort());
    eq((await rpc("studio_ops_kiosk_signoff", { p_slug: "studio-dev", p_punch_id: PA.id, p_done: ["Bad Key"] })).reason, "bad-done");
    const kb = await rpc("studio_ops_kiosk_signoff", { p_slug: "studio-dev", p_punch_id: PB.id, p_done: [K] });
    deepEq([kb.assigned_count, kb.assigned_done], [2, 2]);
  });
  it("practice preview: one invented task for Test Beto M. only", async () => {
    const d = planDriver({ seed: [] });
    eq((await listA(d.rpc, "2026-12-02")).assignments.length, 0, "off unless asked");
    const driver = createLocalDriver({ loadContent: async () => VALID, loadAssignments: async () => [], storage: memoryStorage(), now: () => NOW, practice: true });
    const b = (await driver.rpc("studio_ops_board", { p_slug: "studio-dev" })).data;
    const item = b.assigned.find((a) => a.key === PRACTICE_PERSONAL.id);
    deepEq([item.text, item.for_name, item.for_punches], [PRACTICE_PERSONAL.text, "Test Beto M.", [PB.id]]);
  });
});

describe("local driver: change log", () => {
  const hist = (rpc, args = {}) => rpc("studio_ops_assign_history", { p_slug: "studio-dev", ...args });
  it("every write is filed, newest first, with the right action", async () => {
    const { rpc } = planDriver();
    eq((await hist(rpc)).entries.length, 0, "the seed is not a change");
    const made = (await saveA(rpc, { text: "Fold the towels", repeat: "daily", at_time: "08:00" })).assignment;
    await saveA(rpc, { ...made, at_time: "09:30", note: "both shelves" });
    await saveA(rpc, { ...made, at_time: "09:30", note: "both shelves" }); // nothing changed: not filed
    await rpc("studio_ops_assign_skip", { p_slug: "studio-dev", p_id: made.id, p_date: "2026-12-03", p_skip: true });
    await rpc("studio_ops_assign_skip", { p_slug: "studio-dev", p_id: made.id, p_date: "2026-12-03", p_skip: false });
    await rpc("studio_ops_assign_delete", { p_slug: "studio-dev", p_id: made.id });
    await rpc("studio_ops_assign_delete", { p_slug: "studio-dev", p_id: made.id }); // already gone: not filed
    await rpc("studio_ops_assign_skip", { p_slug: "studio-dev", p_id: S(2), p_date: "2026-12-09", p_skip: true });
    const h = await hist(rpc);
    eq(h.ok, true);
    deepEq(h.entries.map((e) => e.action), ["skipped", "removed", "unskipped", "skipped", "changed", "added"]);
    ok(h.entries.every((e, i, all) => i === 0 || all[i - 1].id > e.id), "newest first");
    deepEq([h.entries[0].title, h.entries[0].dates], ["Sweep", ["2026-12-09"]], "a manual task is titled from the manual");
    deepEq([h.entries[1].title, h.entries[1].after, h.entries[1].before.at_time], ["Fold the towels", null, "09:30"]);
    deepEq([h.entries[5].before, h.entries[5].after.at_time], [null, "08:00"]);
    deepEq([h.entries[3].dates, h.entries[2].dates, h.entries[4].dates], [["2026-12-03"], ["2026-12-03"], []]);
    const keys = Object.keys(h.entries[4].before);
    ok(!keys.includes("updated_at") && !keys.includes("updated_by_name") && keys.includes("employee_name"), keys.join());
    deepEq([h.entries[4].by, h.entries[4].via], ["Local preview", "web"]);
  });
  it("paging, limits, forbidden and no-manual", async () => {
    const { rpc } = planDriver();
    for (let i = 0; i < 5; i++) await saveA(rpc, { text: `Task ${i}`, repeat: "daily" });
    const first = await hist(rpc, { p_limit: 2 });
    deepEq(first.entries.map((e) => e.title), ["Task 4", "Task 3"]);
    const next = await hist(rpc, { p_limit: 2, p_before: first.entries[1].id });
    deepEq(next.entries.map((e) => e.title), ["Task 2", "Task 1"]);
    eq((await hist(rpc, { p_limit: 0 })).entries.length, 1, "clamped to 1");
    eq((await hist(rpc, { p_limit: null })).entries.length, 5);
    eq((await hist(rpc, { p_slug: "nope-slug" })).reason, "no-manual");
    eq((await planDriver({ modules: [] }).rpc("studio_ops_assign_history", { p_slug: "studio-dev" })).reason, "forbidden");
    eq((await planDriver({ modules: ["time_clock"] }).rpc("studio_ops_assign_history", { p_slug: "studio-dev" })).ok, true, "the iPad reads it too");
  });
});

describe("local driver: iPad editors and badges", () => {
  const ANA_ID = PA.employee_id;
  const BETO_ID = PB.employee_id;
  const employees = [
    { id: ANA_ID, first_name: "Test Ana", last_name: "Rivera", profile_role: "coordinator", rfid_tag: "TAG-ANA" },
    { id: BETO_ID, first_name: "Test Beto", last_name: "Mora", profile_role: "instructor", rfid_tag: "TAG-BETO" },
    { id: "0000b003-0000-4000-8000-000000000003", first_name: "Test Idle", last_name: "Person", is_active: false, rfid_tag: "TAG-IDLE" },
    { id: "0000b004-0000-4000-8000-000000000004", first_name: "Test Twin", last_name: "One", rfid_tag: "TAG-TWIN" },
    { id: "0000b005-0000-4000-8000-000000000005", first_name: "Test Twin", last_name: "Two", rfid_tag: "TAG-TWIN" },
  ];
  it("list, add, remove; bad-employee; any role", async () => {
    const { rpc } = planDriver({ employees });
    const l = await rpc("studio_ops_editors_list", { p_slug: "studio-dev" });
    deepEq([l.ok, l.editors, l.people.map((p) => p.name)], [true, [], ["Test Ana Rivera", "Test Beto Mora", "Test Twin One", "Test Twin Two"]]);
    const set = (id, on) => rpc("studio_ops_editors_set", { p_slug: "studio-dev", p_employee_id: id, p_on: on });
    const a = await set(BETO_ID, true);
    deepEq([a.editors.map((e) => e.name), a.editors[0].added_by_name, typeof a.editors[0].added_at], [["Test Beto Mora"], "Local preview", "string"]);
    eq((await set(BETO_ID, true)).editors.length, 1, "adding twice is fine");
    eq((await set(ANA_ID, null)).editors.length, 2, "null adds");
    deepEq((await set("0000b003-0000-4000-8000-000000000003", true)), { ok: false, reason: "bad-employee" }, "inactive");
    eq((await set("0000b009-0000-4000-8000-000000000009", true)).reason, "bad-employee");
    deepEq((await set(BETO_ID, false)).editors.map((e) => e.name), ["Test Ana Rivera"]);
    eq((await set(BETO_ID, false)).ok, true, "removing one who is not there is fine");
    eq((await rpc("studio_ops_editors_list", { p_slug: "nope-slug" })).reason, "no-manual");
    const kiosk = planDriver({ modules: ["time_clock"], employees });
    eq((await kiosk.rpc("studio_ops_editors_list", { p_slug: "studio-dev" })).reason, "forbidden");
    eq((await kiosk.rpc("studio_ops_editors_set", { p_slug: "studio-dev", p_employee_id: ANA_ID, p_on: true })).reason, "forbidden");
  });
  it("a badge: checked, stamped and filed under the editor", async () => {
    const { rpc } = planDriver({ employees });
    await rpc("studio_ops_editors_set", { p_slug: "studio-dev", p_employee_id: ANA_ID, p_on: true });
    await rpc("studio_ops_editors_set", { p_slug: "studio-dev", p_employee_id: "0000b004-0000-4000-8000-000000000004", p_on: true });
    const check = (badge) => rpc("studio_ops_editor_check", { p_slug: "studio-dev", p_badge: badge });
    deepEq(await check(" TAG-ANA "), { ok: true, id: ANA_ID, name: "Test Ana Rivera" });
    for (const badge of ["TAG-BETO", "TAG-TWIN", "nobody", "", null]) eq((await check(badge)).reason, "not-editor", String(badge));
    const sv = await rpc("studio_ops_assign_save", { p_slug: "studio-dev", p_assignment: { text: "Badge task", repeat: "daily" }, p_badge: "TAG-ANA" });
    deepEq([sv.ok, sv.assignment.updated_by_name], [true, "Test Ana Rivera"]);
    for (const [name, args] of [
      ["studio_ops_assign_save", { p_assignment: { text: "x", repeat: "daily" } }],
      ["studio_ops_assign_delete", { p_id: sv.assignment.id }],
      ["studio_ops_assign_skip", { p_id: sv.assignment.id, p_date: "2026-12-03", p_skip: true }],
    ]) {
      eq((await rpc(name, { p_slug: "studio-dev", ...args, p_badge: "TAG-BETO" })).reason, "not-editor", name);
      eq((await rpc(name, { p_slug: "nope-slug", ...args, p_badge: "TAG-ANA" })).reason, "no-manual", `${name} with a badge checks the manual`);
    }
    await rpc("studio_ops_assign_skip", { p_slug: "studio-dev", p_id: sv.assignment.id, p_date: "2026-12-03", p_skip: true, p_badge: "TAG-ANA" });
    await rpc("studio_ops_assign_delete", { p_slug: "studio-dev", p_id: sv.assignment.id, p_badge: "  " });
    const h = (await rpc("studio_ops_assign_history", { p_slug: "studio-dev" })).entries;
    deepEq(h.map((e) => [e.action, e.by, e.via]), [["removed", "Local preview", "web"], ["skipped", "Test Ana Rivera", "kiosk"], ["added", "Test Ana Rivera", "kiosk"]]);
    eq((await planDriver({ modules: [] }).rpc("studio_ops_editor_check", { p_slug: "studio-dev", p_badge: "TAG-ANA" })).reason, "forbidden");
  });
});

describe("local driver: mid-shift saves from the iPad", () => {
  const tick = (rpc, args) => rpc("studio_ops_kiosk_tick", { p_slug: "studio-dev", p_punch_id: PA.id, ...args });
  const runsOf = (s) => JSON.parse(s.getItem("lsp.opsManual.local.runs") || "[]");
  it("nothing to tick makes no run; a tick makes one without parts, and is idempotent", async () => {
    const { rpc, driverStorage } = planDriver();
    deepEq(await tick(rpc, { p_done: [] }), { ok: true, run_id: null, submitted: false, ticks: {}, kiosk_ticked: [] });
    deepEq(await tick(rpc, { p_done: null, p_undone: [S(1)] }), { ok: true, run_id: null, submitted: false, ticks: {}, kiosk_ticked: [] });
    eq(runsOf(driverStorage).length, 0);
    const t1 = await tick(rpc, { p_done: [S(1)], p_at: "2026-12-02T15:00:00Z", p_done_at: { [S(1)]: "2026-12-02T14:30:00Z" } });
    deepEq([t1.ok, t1.submitted, t1.ticks, t1.kiosk_ticked], [true, false, { [S(1)]: "2026-12-02T14:30:00.000Z" }, [S(1)]]);
    const run = runsOf(driverStorage)[0];
    deepEq([run.source, run.parts, run.submitted_at, run.token], ["kiosk", [], null, null]);
    const t2 = await tick(rpc, { p_done: [S(1)], p_at: "2026-12-02T15:00:00Z", p_done_at: { [S(1)]: "2026-12-02T14:30:00Z" } });
    deepEq([t2.run_id, runsOf(driverStorage)[0].updated_at], [t1.run_id, run.updated_at], "sent again: nothing changes");
  });
  it("p_done_at outside the shift or after p_at falls back to p_at; bad input is bad-done", async () => {
    const { rpc } = planDriver();
    const t = await tick(rpc, {
      p_done: [S(1), S(2), S(3)],
      p_at: "2026-12-02T15:00:00Z",
      p_done_at: { [S(1)]: "2026-12-02T16:00:00Z", [S(2)]: "2026-12-01T10:00:00Z", [S(3)]: "soon" },
    });
    deepEq(Object.values(t.ticks), ["2026-12-02T15:00:00.000Z", "2026-12-02T15:00:00.000Z", "2026-12-02T15:00:00.000Z"]);
    for (const bad of [{ p_done: ["Bad Key"] }, { p_done: [], p_undone: ["Bad Key"] }, { p_done: [S(1)], p_done_at: "x" }, { p_done: [S(1)], p_done_at: [1] }]) {
      eq((await tick(rpc, bad)).reason, "bad-done", JSON.stringify(bad));
    }
    eq((await tick(rpc, { p_punch_id: "0000a009-0000-4000-8000-000000000009", p_done: [S(1)] })).reason, "bad-punch");
    eq((await planDriver({ modules: ["studio_ops"] }).rpc("studio_ops_kiosk_tick", { p_slug: "studio-dev", p_punch_id: PA.id, p_done: [] })).reason, "forbidden");
  });
  it("the iPad unticks only its own ticks, and only before sign-off; a key in both lists ends ticked", async () => {
    const { rpc, api } = planDriver();
    await tick(rpc, { p_done: [S(1), S(2)] });
    const phone = api();
    const s = await phone.startRun({ parts: ["opening"], punchId: PA.id });
    deepEq([s.ok, s.shift_date], [true, "2026-12-02"], "the phone takes over the iPad's run");
    eq((await phone.saveRun({ ticks: { [S(3)]: "2026-12-02T15:10:00Z" }, parts: ["opening"] })).ok, true);
    const u = await tick(rpc, { p_done: [S(6)], p_undone: [S(1), S(3), S(6)] });
    deepEq([Object.keys(u.ticks).sort(), u.kiosk_ticked], [[S(2), S(3), S(6)].sort(), [S(2), S(6)].sort()], "the phone's tick stays; S(6) ticked and unticked ends ticked");
    const plan = await rpc("studio_ops_kiosk_plan", { p_slug: "studio-dev" });
    deepEq([plan.runs[0].kiosk_ticked, Object.keys(plan.runs[0].ticks).sort()], [[S(2), S(6)].sort(), [S(2), S(3), S(6)].sort()]);
    eq((await api().startRun({ parts: [], punchId: PA.id })).reason, "in-use", "a run a phone holds is not taken again");
    await phone.submitRun({ ticks: {}, parts: ["opening"] });
    const late = await tick(rpc, { p_done: [S(4)], p_undone: [S(2)] });
    deepEq([late.submitted, S(2) in late.ticks, S(4) in late.ticks], [true, true, true], "after sign-off: added, never removed");
  });
  it("a phone save that has not seen the iPad's ticks keeps them; the sign-off adds to them", async () => {
    const { rpc, api, driverStorage } = planDriver();
    const phone = api();
    await phone.startRun({ parts: [], punchId: PB.id });
    await rpc("studio_ops_kiosk_tick", { p_slug: "studio-dev", p_punch_id: PB.id, p_done: [S(2)] });
    await phone.saveRun({ ticks: { [S(3)]: "2026-12-02T15:10:00Z" }, parts: [] });
    const run = runsOf(driverStorage).find((r) => r.punch_id === PB.id);
    deepEq(Object.keys(run.ticks).sort(), [S(2), S(3)].sort());
    await rpc("studio_ops_kiosk_signoff", { p_slug: "studio-dev", p_punch_id: PB.id, p_closing: true, p_done: [S(4)] });
    const plan = await rpc("studio_ops_kiosk_plan", { p_slug: "studio-dev" });
    deepEq(plan.runs.find((r) => r.punch_id === PB.id).kiosk_ticked, [S(2), S(4)].sort());
  });
});

/* ------------------------------------------------------------------ *
 * run and summary
 * ------------------------------------------------------------------ */

for (const [label, fn] of queue) {
  try { await fn(); passed++; }
  catch (err) { failures.push(`${label}\n    ${err && err.message ? err.message : err}`); }
}

const total = passed + failures.length;
if (failures.length) {
  console.log(`\nFAIL  ${failures.length} of ${total} checks failed\n`);
  for (const f of failures) console.log(`  x ${f}\n`);
  process.exit(1);
} else {
  console.log(`\nPASS  ${passed} of ${total} checks passed\n`);
}
