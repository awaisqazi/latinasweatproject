// The Google Script behind grant folders (scripts/google/grant-folders/Code.gs)
// run against small stand-ins for Google's services. Offline, invented names.
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const code = fs.readFileSync(new URL("../../../../scripts/google/grant-folders/Code.gs", import.meta.url), "utf8");
const TODAY = "2027-01-10";
const DOC = "doc", SHEET = "sheet";

function iso(value) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago" }).format(value);
}
function iterate(list) {
  let i = 0;
  return { hasNext: () => i < list.length, next: () => list[i++] };
}

// ── Stand-ins ────────────────────────────────────────────
function world({ failCopyOnce = false } = {}) {
  let ids = 0, clock = 1, failed = false;
  const files = new Map(), folders = new Map(), props = new Map(), calls = [], events = [];
  const answers = { feed: null };

  function folder(name) {
    const f = {
      id: `F${++ids}`, name, folders: [], files: [], editors: [],
      getId: () => f.id, getName: () => f.name, isTrashed: () => false,
      getUrl: () => `https://drive.google.com/drive/folders/${f.id}`,
      createFolder: (n) => { const c = folder(n); f.folders.push(c); return c; },
      getFolders: () => iterate(f.folders), getFiles: () => iterate(f.files.filter((x) => !x.trashed)),
      getFoldersByName: (n) => iterate(f.folders.filter((x) => x.name === n)),
      getFilesByName: (n) => iterate(f.files.filter((x) => x.name === n && !x.trashed)),
      getEditors: () => f.editors.map((e) => ({ getEmail: () => e })), addEditor: (e) => f.editors.push(e),
    };
    folders.set(f.id, f);
    return f;
  }
  function file(name, type, content, parent) {
    const f = {
      id: `D${++ids}`, name, type, content, trashed: false, updated: clock++,
      getId: () => f.id, getName: () => f.name, getMimeType: () => f.type, isTrashed: () => f.trashed,
      setTrashed: (v) => { f.trashed = v; }, getUrl: () => `https://docs.google.com/d/${f.id}/edit`,
      getLastUpdated: () => ({ getTime: () => f.updated }),
      makeCopy: (n, to) => {
        const c = file(n, type, structuredClone(f.content), to);
        if (failCopyOnce && !failed) { failed = true; throw new Error("Service error: Drive"); }
        return c;
      },
    };
    files.set(f.id, f);
    parent.files.push(f);
    return f;
  }
  // A document is a list of paragraphs; findText works on one paragraph.
  const documentApp = {
    GlyphType: { BULLET: "bullet" },
    openById: (id) => {
      const f = files.get(id);
      const body = {
        findText: (pattern) => {
          const re = new RegExp(pattern);
          for (const p of f.content) {
            const m = re.exec(p.text);
            if (!m) continue;
            const element = {
              asText: () => element, getParent: () => p,
              insertText: (at, v) => { p.text = p.text.slice(0, at) + v + p.text.slice(at); },
              deleteText: (a, b) => { p.text = p.text.slice(0, a) + p.text.slice(b + 1); },
            };
            return { getElement: () => element, getStartOffset: () => m.index, getEndOffsetInclusive: () => m.index + m[0].length - 1 };
          }
          return null;
        },
        getChildIndex: (p) => f.content.indexOf(p),
        insertListItem: (at, text) => { f.content.splice(at, 0, para(text, f)); return { setGlyphType: () => {} }; },
      };
      f.content.forEach((p) => { p.removeFromParent = () => f.content.splice(f.content.indexOf(p), 1); });
      return { getBody: () => body, getHeader: () => null, getFooter: () => null, saveAndClose: () => { f.updated = clock++; } };
    },
  };
  const para = (text) => ({ text });
  const spreadsheetApp = {
    flush: () => {},
    openById: (id) => {
      const f = files.get(id);
      return {
        getSheetByName: (n) => f.content[n] ? grid(f, f.content[n]) : null,
        createTextFinder: (word) => ({ replaceAllWith: (v) => {
          for (const rows of Object.values(f.content)) for (const r of rows) r.forEach((c, i) => { if (typeof c === "string") r[i] = c.split(word).join(v); });
        } }),
      };
    },
  };
  function grid(f, rows) {
    const touch = () => { f.updated = clock++; };
    return {
      getLastRow: () => rows.length,
      getRange: (r, c, h = 1, w = 1) => ({
        getValues: () => Array.from({ length: h }, (_, i) => Array.from({ length: w }, (_, j) => rows[r - 1 + i]?.[c - 1 + j] ?? "")),
        setValues: (v) => { v.forEach((line, i) => { rows[r - 1 + i] ||= []; line.forEach((x, j) => { rows[r - 1 + i][c - 1 + j] = x; }); }); touch(); },
        setValue: (x) => { rows[r - 1] ||= []; rows[r - 1][c - 1] = x; touch(); },
        insertCheckboxes: () => { for (let i = 0; i < h; i += 1) { rows[r - 1 + i] ||= []; for (let j = 0; j < w; j += 1) rows[r - 1 + i][c - 1 + j] = false; } },
        setNumberFormat: () => {},
      }),
    };
  }
  function calendarEvent(title, date, description) {
    const e = {
      title, date: iso(date), description, tags: {}, color: null,
      getTag: (k) => e.tags[k] ?? null, setTag: (k, v) => { e.tags[k] = v; return e; },
      getTitle: () => e.title, setTitle: (v) => { e.title = v; return e; }, setDescription: (v) => { e.description = v; return e; },
      setColor: (v) => { e.color = v; return e; }, isAllDayEvent: () => true,
      getAllDayStartDate: () => new Date(`${e.date}T12:00:00-06:00`), setAllDayDate: (d) => { e.date = iso(d); return e; },
      deleteEvent: () => events.splice(events.indexOf(e), 1),
    };
    events.push(e);
    return e;
  }
  const calendar = {
    getId: () => "cal@group.calendar.google.com", getEvents: () => [...events],
    createAllDayEvent: (t, d, o) => calendarEvent(t, d, o.description),
  };
  class FixedDate extends Date {
    constructor(...a) { if (a.length) super(...a); else super(`${TODAY}T15:00:00-06:00`); }
    static now() { return new FixedDate().getTime(); }
  }
  const context = vm.createContext({
    console: { log() {}, error() {} }, Date: FixedDate, Math, JSON, Object, String, Number, Boolean, Array, RegExp,
    MimeType: { GOOGLE_DOCS: DOC, GOOGLE_SHEETS: SHEET },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props.get(k) ?? null, setProperty: (k, v) => props.set(k, v) }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
    ScriptApp: { getIdentityToken: () => "a.b.c" },
    Utilities: { formatDate: (d, tz, f) => f === "yyyy-MM-dd" ? iso(d) : new Intl.DateTimeFormat("en-US", { timeZone: tz, month: "short", day: "numeric", year: "numeric" }).format(d) },
    UrlFetchApp: { fetch: (_u, o) => {
      const body = JSON.parse(o.payload);
      calls.push(body);
      const answer = body.action === "feed" ? structuredClone(answers.feed) : { ok: true };
      return { getResponseCode: () => 200, getContentText: () => JSON.stringify(answer) };
    } },
    DriveApp: {
      createFolder: (n) => folder(n),
      getRootFolder: () => folder("My Drive"),
      getFolderById: (id) => { if (!folders.has(id)) throw new Error("none"); return folders.get(id); },
      getFileById: (id) => { if (!files.has(id)) throw new Error("none"); return files.get(id); },
    },
    DocumentApp: documentApp, SpreadsheetApp: spreadsheetApp,
    CalendarApp: { getCalendarById: () => calendar, createCalendar: () => calendar },
  });
  vm.runInContext(code, context);
  context.gfCalendar_(true);
  const root = context.gfRoot_(true);
  const templates = root.createFolder("Templates");
  templates.createFolder("Attachments");
  file("1 Start here", DOC, [para("{{FUNDER}}"), para("Ask: {{ASK}} of {{TYPICAL}}"), para("{{DATES}}"), para("Why: {{FIT}}")], templates);
  file("2 Checklist and budget", SHEET, {
    Checklist: [["Checklist for {{SHORT_NAME}}"], ["note"], [""], ["Done", "Step", "Due", "Who", "Details", "Notes", "", ""]],
    Attachments: [["Attachments"], ["note"], [""], ["Document", "Status", "Needed", "In the folder", "Notes"]],
  }, templates);
  return { context, answers, calls, events, root, files, calendarEvent, props };
}

const grant = (over = {}) => ({
  id: "g1", name: "Lake Trust: City Grants", short_name: "Lake Trust", stage: "Viable", owner: "Ana",
  suggested_ask: "$10,000 to $15,000 (50% of costs)", typical_grant_range: "$5,000", fit_rationale: "Costs $1 and a \\ sign",
  dates: [{ date: "2027-03-05", label: "Application", kind: "Due", expected: true }],
  steps: [
    { step: "Read the guide", due: "2027-01-20", detail: "All of it", done: false },
    { step: "Call them", due: null, detail: "", done: true },
  ],
  folder: { status: "requested", attempts: 0 }, ...over,
});
const item = { key: "date:1", date: "2027-03-05", title: "Due · Lake Trust · Application", kind: "deadline", description: "x" };
const feed = (g, calendar = [item]) => ({ ok: true, grants: g, calendar, documents: [{ title: "IRS letter", status: "current" }, { title: "Budget", status: "needs_review" }] });

// ── A grant turns Viable ─────────────────────────────────
{
  const w = world();
  w.answers.feed = feed([grant()]);
  w.context.grantFoldersRun();
  const made = w.root.folders.find((f) => f.name === "Lake Trust: City Grants");
  assert.ok(made, "the grant has a folder");
  assert.deepEqual(made.folders.map((f) => f.name), ["Attachments"], "template subfolders are copied");
  assert.deepEqual(made.files.map((f) => f.name), ["1 Start here - Lake Trust", "2 Checklist and budget - Lake Trust"]);
  assert.deepEqual(made.files[0].content.map((p) => p.text), [
    "Lake Trust: City Grants",
    "Ask: $10,000 to $15,000 (50% of costs) of $5,000",
    "Mar 5, 2027: Due, Application (expected, check the funder's page)",
    "Why: Costs $1 and a \\ sign",
  ], "words are filled in, dollar signs and backslashes intact");
  const sheet = made.files[1].content;
  assert.equal(sheet.Checklist[0][0], "Checklist for Lake Trust");
  assert.equal(sheet.Checklist[4][0], false);
  assert.equal(sheet.Checklist[5][0], true, "a finished step arrives ticked");
  assert.deepEqual(sheet.Attachments.slice(4).map((r) => r.slice(0, 4)), [["IRS letter", "Ready", false, false], ["Budget", "Check before sending", false, false]]);
  const report = w.calls.find((c) => c.action === "folder");
  assert.equal(report.ok, true);
  assert.equal(report.files.length, 2);
  assert.match(report.folder_url, /^https:\/\/drive\.google\.com\//);

  // Nothing changed: the next run writes nothing.
  w.answers.feed = feed([grant({ folder: { status: "ready" } })]);
  w.calls.length = 0;
  w.context.grantFoldersRun();
  w.context.grantFoldersRun();
  assert.deepEqual(w.calls.map((c) => c.action), ["feed", "feed"]);
  assert.equal(w.root.folders.length, 2, "no second folder");

  // Ticked in the sheet: goes to the dashboard once.
  sheet.Checklist[4][0] = true;
  made.files[1].updated += 100;
  w.calls.length = 0;
  w.context.grantFoldersRun();
  assert.deepEqual(w.calls.filter((c) => c.action === "tick"), [{ action: "tick", prospect_id: "g1", step: "Read the guide", done: true }]);
  const ticked = grant({ folder: { status: "ready" } });
  ticked.steps[0].done = true;
  w.answers.feed = feed([ticked]);
  w.calls.length = 0;
  w.context.grantFoldersRun();
  w.context.grantFoldersRun();
  assert.equal(w.calls.filter((c) => c.action === "tick").length, 0, "no echo");
  assert.equal(sheet.Checklist[4][0], true);

  // Reopened in the dashboard, with a new date and a new step: goes to the sheet.
  const reopened = grant({ folder: { status: "ready" } });
  reopened.steps[0].due = "2027-01-25";
  reopened.steps.push({ step: "New step", due: null, detail: "", done: false });
  w.answers.feed = feed([reopened]);
  w.context.grantFoldersRun();
  assert.equal(sheet.Checklist[4][0], false);
  assert.equal(iso(sheet.Checklist[4][2]), "2027-01-25");
  assert.equal(sheet.Checklist[6][1], "New step");
  assert.equal(w.calls.filter((c) => c.action === "tick").length, 0);
}

// ── A run that breaks halfway carries on ─────────────────
{
  const w = world({ failCopyOnce: true });
  w.answers.feed = feed([grant()]);
  w.context.grantFoldersRun();
  assert.equal(w.calls.find((c) => c.action === "folder").ok, false);
  w.answers.feed = feed([grant({ folder: { status: "error", attempts: 1 } })]);
  w.context.grantFoldersRun();
  assert.equal(w.root.folders.filter((f) => f.name.startsWith("Lake")).length, 1, "the same folder is used");
  const left = w.root.folders[1].files.filter((f) => !f.trashed).map((f) => f.name);
  assert.deepEqual(left, ["1 Start here - Lake Trust", "2 Checklist and budget - Lake Trust"], "no leftover copy");
  const before = w.calls.length;
  w.answers.feed = feed([grant({ id: "g2", folder: { status: "error", attempts: 5 } })]);
  w.context.grantFoldersRun();
  assert.equal(w.calls.slice(before).filter((c) => c.action === "folder").length, 0, "it stops after five tries");
}

// ── Calendar ─────────────────────────────────────────────
{
  const w = world();
  const mine = w.calendarEvent("Team lunch", new Date("2027-02-01T12:00:00-06:00"), "");
  const old = { ...item, key: "date:2", date: "2026-10-01" };
  const late = { ...item, key: "step:3", kind: "todo", date: "2026-12-20" };
  w.answers.feed = feed([], [item, old, late]);
  w.context.grantFoldersRun();
  assert.deepEqual(w.events.map((e) => [e.title, e.date]), [["Team lunch", "2027-02-01"], ["Due · Lake Trust · Application", "2027-03-05"]], "old dates and late to-dos are not added");
  assert.equal(w.events[1].color, "11");

  w.answers.feed = feed([], [{ ...item, date: "2027-03-12" }]);
  w.context.grantFoldersRun();
  assert.equal(w.events.length, 2);
  assert.equal(w.events[1].date, "2027-03-12", "a moved deadline moves");

  w.events[1].date = "2027-04-01";
  w.answers.feed = feed([], [{ ...item, date: "2027-03-12", description: "y" }]);
  w.context.grantFoldersRun();
  assert.equal(w.events[1].date, "2027-03-12", "a dragged event goes back to the dashboard's date");

  w.answers.feed = feed([], []);
  w.context.grantFoldersRun();
  assert.deepEqual(w.events, [mine], "only its own events are removed");
}

console.log("grantFolders tests passed");
