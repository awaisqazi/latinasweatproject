<!--
  /checklist: the shift checklist. Screens: Start, Running (with a Sign off
  review step), Signed off.

  Contract: src/lib/opsManual/README.md ("Checklist rules", "Assigned tasks",
  "Server contract", "Client API"). The page ships empty; the manual, the
  board and the run come from remote.js at runtime.

  Start: the coordinators clocked in on the Time Clock (board.on_shift) are
  big name buttons; tapping one starts a run linked to that punch. "I'm not on
  this list" reveals the typed name. The server hands a linked run's token out
  once, so this device keeps it in the punch map (api.js, punchRun): tapping a
  name whose punch is in the map carries that run on with resumeLinked instead
  of starting, and an opening or closing choice made on the way goes through
  the next save. Start over keeps the map. A punch whose run was started on
  another phone answers in-use: one calm line says so and the list stays
  usable for anyone else. ?punch=<uuid> (from the Time Clock) preselects that
  person when they are on shift; nothing else is read from the URL.

  Remembered name: starting a run by tapping a name, or with a typed name,
  stores it (rememberMe, lsp.opsManual.<slug>.me, forgotten after 120 days;
  Start over keeps it). When exactly one name on shift matches it, "Who are
  you?" becomes "Welcome back, <name>" with that button first and "Not you?
  Pick your name." above the rest. Nothing starts on its own. "I'm not on
  this list" fills the typed name with it.

  A task for one coordinator (board item with for_punches) shows in "Your
  tasks today" only on a run linked to one of those punches, with "Just for
  you" first in its quiet line. Typed-name runs never see it.

  Running: "Your tasks today" (assignedFor + assignedProgress) first, then
  "The rest of the checklist" (restChecklist), optional, so no task shows
  twice. Sign off opens a review: open assigned tasks stay tickable, one
  "What got in the way?" note covers them (skipNote), and sign-off is never
  blocked.

  Saving: about 800 ms after any change, and at once when the page is hidden
  or closed. Ticks, parts and the three notes are mirrored in localStorage
  (lsp.opsManual.<slug>.draft) with the last assigned list, so a reload with
  no signal loses nothing; on load the run is resumed from the server and the
  local copy wins only when it holds changes the server never confirmed. A
  failed save retries with backoff while the page is open. The last manual
  that loaded is kept too (lsp.opsManual.<slug>.manual).

  Day and week tasks count anyone's tick (taskDone, the same maths the server
  uses on submit). When this person unticks a task their own last save is
  still on the board until the next save lands, so those exact tick times are
  left out of the board here ("retracted") until a board fetched after that
  save arrives.
-->
<script>
  import { onMount, tick } from "svelte";
  import "./ops.css";
  import Text from "./Text.svelte";
  import Items from "./Items.svelte";
  import TaskRow from "./TaskRow.svelte";
  import PartsPicker from "./PartsPicker.svelte";
  import {
    checklistFrom,
    progressOf,
    taskDone,
    assignedFor,
    assignedProgress,
    restChecklist,
    formatTime,
    PICKABLE_PARTS,
    LIMITS,
  } from "../../lib/opsManual/schema.js";
  import {
    fetchManual,
    fetchBoard,
    startRun,
    saveRun,
    resumeRun,
    submitRun,
    resumeLinked,
    storedRun,
    clearRun,
    punchRun,
    savedName,
    rememberedMe,
    rememberMe,
    opsSlug,
  } from "../../lib/opsManual/remote.js";
  import { arr, str, clock, longDay, doneByLine, handoffLine, tasksWord } from "./format.js";

  const SAVE_DELAY = 800;
  const BOARD_EVERY = 60000;
  const OPEN_BY_DEFAULT = new Set(["opening", "shift", "closing"]);
  const NOTE_MAX = LIMITS.note;
  const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  // With a known person (?punch=), the shift choice is the start button.
  const SHIFT_CHOICES = [
    { id: "opening", label: "I'm opening", parts: ["opening"] },
    { id: "closing", label: "I'm closing", parts: ["closing"] },
    { id: "both", label: "I'm opening and closing", parts: ["opening", "closing"] },
    { id: "mid", label: "Mid-day shift", parts: [] },
  ];

  const LEFT = {
    submitted: "That checklist was already signed off, so it's closed. Start a new one below.",
    stale: "That checklist was from an earlier shift, so it has closed. Start a new one below.",
    "not-found": "Your last checklist couldn't be found on the studio log. Start a new one below.",
    "no-run": "Your last checklist couldn't be found on this device. Start a new one below.",
  };

  /* ---------------- local copies ---------------- */

  const slug = opsSlug();
  const DRAFT_KEY = `lsp.opsManual.${slug}.draft`;
  const MANUAL_KEY = `lsp.opsManual.${slug}.manual`;

  function readJson(key) {
    try {
      const v = JSON.parse(window.localStorage.getItem(key) || "null");
      return v && typeof v === "object" && !Array.isArray(v) ? v : null;
    } catch {
      return null;
    }
  }
  function writeJson(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* not stored: this tab still works */
    }
  }
  function removeKey(key) {
    try {
      window.localStorage.removeItem(key);
    } catch {
      /* nothing to do */
    }
  }

  function cleanTicks(v) {
    const out = {};
    if (v && typeof v === "object" && !Array.isArray(v)) {
      for (const [k, t] of Object.entries(v)) if (typeof t === "string" && t) out[k] = t;
    }
    return out;
  }
  function cleanParts(v) {
    const set = new Set(arr(v));
    return PICKABLE_PARTS.filter((p) => set.has(p));
  }
  function cleanRetracted(v) {
    const out = {};
    if (v && typeof v === "object" && !Array.isArray(v)) {
      for (const [k, list] of Object.entries(v)) {
        const ms = arr(list).filter((n) => typeof n === "number" && Number.isFinite(n));
        if (ms.length) out[k] = ms;
      }
    }
    return out;
  }
  function cleanPunch(v) {
    return typeof v === "string" && UUID_RE.test(v) ? v.toLowerCase() : "";
  }
  function cleanAssignedCache(v) {
    if (!v || typeof v !== "object" || typeof v.date !== "string" || !Array.isArray(v.list)) return null;
    return { date: v.date, list: v.list.filter((a) => a && typeof a === "object" && typeof a.key === "string") };
  }
  function readPunchParam() {
    try {
      return cleanPunch(new URLSearchParams(window.location.search).get("punch"));
    } catch {
      return "";
    }
  }

  /* ---------------- state ---------------- */

  /** boot | fail | start | run | done */
  let phase = $state("boot");
  let failReason = $state("");
  let manual = $state(null);
  let board = $state(null);
  // The last assigned list that loaded, kept for a reload with no signal.
  let assignedCache = $state(null);

  // Start screen
  let startName = $state("");
  let startParts = $state([]);
  let startPartsTouched = $state(false);
  let showTyped = $state(false);
  // The name this phone last started a run with (rememberedMe), read on the start screen.
  let me = $state("");
  /** "" when idle, else which button is starting (a punch id, a shift choice id, "typed") */
  let startBusy = $state("");
  let startError = $state("");
  let signedOffName = $state("");
  let inUseName = $state("");
  let leftNote = $state("");
  let pickId = $state(readPunchParam());
  let nameInput = $state(null);

  // The live run
  let runId = $state("");
  let name = $state("");
  let shiftDate = $state("");
  let startedAt = $state("");
  let punchId = $state("");
  let parts = $state([]);
  let ticks = $state({});
  let handoffNote = $state("");
  let staffNote = $state("");
  let skipNote = $state("");
  let retracted = $state({});
  let openGroups = $state({});

  // Saving
  let dirty = false;
  let version = 0;
  let changedAt = 0;
  let savedAtMs = 0;
  let inFlight = false;
  let again = false;
  let saveTimer = null;
  let retryTimer = null;
  let failures = 0;
  /** idle | saving | saved | retry */
  let saveState = $state("idle");
  let savedLabel = $state("");

  // Sign off
  let reviewing = $state(false);
  let reviewKeys = $state([]);
  let reviewHead = $state(null);
  let confirmReset = $state(false);
  let submitBusy = $state(false);
  let submitError = $state("");
  let result = $state(null);

  // Board requests answer in any order; only the newest applies.
  let boardSeq = 0;
  let boardApplied = 0;

  /* ---------------- derived ---------------- */

  const notice = $derived(str(manual?.notice));
  const handoff = $derived(arr(board?.handoff).filter((h) => str(h?.note)));
  const onShift = $derived(
    arr(board?.on_shift)
      .filter((p) => cleanPunch(p?.punch_id) && str(p?.name))
      .map((p) => ({ punch_id: cleanPunch(p.punch_id), name: str(p.name) })),
  );
  const pickPerson = $derived(pickId ? onShift.find((p) => p.punch_id === pickId) || null : null);
  // Welcome back: only when exactly one person on shift has the remembered name.
  const welcome = $derived.by(() => {
    const same = me ? onShift.filter((p) => p.name === me) : [];
    return same.length === 1 ? same[0] : null;
  });
  const otherShift = $derived(welcome ? onShift.filter((p) => p.punch_id !== welcome.punch_id) : onShift);

  const effectiveBoard = $derived.by(() => {
    if (!board) return null;
    const keys = Object.keys(retracted);
    if (!keys.length) return board;
    const drop = (list) =>
      arr(list).filter((e) => {
        const gone = retracted[e?.task_id];
        return !(gone && gone.includes(Date.parse(e.at)));
      });
    return { ...board, day: drop(board.day), week: drop(board.week) };
  });

  const checklist = $derived(manual ? checklistFrom(manual, parts) : []);
  const taskIndex = $derived.by(() => {
    const m = new Map();
    for (const part of checklist) for (const g of part.groups) for (const t of g.tasks) m.set(t.id, t);
    return m;
  });

  // Today's assigned list: the board's, else the last one this device saw for
  // the run's day (no signal), else unknown.
  const assignedSource = $derived.by(() => {
    if (board) return arr(board.assigned);
    if (assignedCache && (!shiftDate || assignedCache.date === shiftDate)) return assignedCache.list;
    return null;
  });
  const assignedKnown = $derived(assignedSource !== null);
  const assignedToday = $derived(arr(assignedSource));
  const assignedHere = $derived(assignedFor(assignedToday, parts, punchId || null));
  const assigned = $derived(assignedProgress(assignedHere, ticks, effectiveBoard, punchId || null));
  const hasAssigned = $derived(assigned.total > 0);
  const openCount = $derived(assigned.total - assigned.done);

  const assignedRows = $derived(
    assigned.rows.map((r) => {
      const t = typeof r.task_id === "string" ? taskIndex.get(r.task_id) : null;
      return {
        key: r.key,
        scope: r.scope,
        text: str(r.text) || str(t?.text),
        // A room list has four tasks called "Sweep": say which room.
        note: [
          Array.isArray(r.for_punches) ? "Just for you" : "",
          formatTime(r.time),
          r.part === "cleaning" ? str(r.group_title) : "",
          str(r.note),
        ]
          .filter(Boolean)
          .join(" · "),
        items: arr(t?.items),
        lead: !!t?.lead,
        done: !!r.done,
        mine: !!r.done?.mine,
        by: doneByLine(r.done, r.scope),
      };
    }),
  );

  const rest = $derived(restChecklist(checklist, assignedHere));
  const progress = $derived(progressOf(rest, ticks, effectiveBoard));

  // Every rest row's state, worked out in the open so the template reads plain data.
  const rows = $derived.by(() => {
    const out = {};
    for (const part of rest) {
      for (const g of part.groups) {
        let done = 0;
        let total = 0;
        for (const t of g.tasks) {
          if (t.remind) continue;
          total++;
          const d = taskDone(t, part.scope, ticks, effectiveBoard);
          if (d) done++;
          out[t.id] = { done: !!d, mine: !!d?.mine, by: doneByLine(d, part.scope) };
        }
        out["group:" + g.id] = { done, total };
      }
    }
    return out;
  });

  const barDone = $derived(hasAssigned ? assigned.done : progress.done);
  const barTotal = $derived(hasAssigned ? assigned.total : progress.total);
  const percent = $derived(barTotal ? Math.round((barDone / barTotal) * 100) : 0);
  const barLine = $derived(
    hasAssigned ? `${assigned.done} of ${assigned.total} assigned ${assigned.total === 1 ? "task" : "tasks"} done` : `${progress.done} of ${progress.total} done`,
  );

  // The review lists what was open when it opened, so a box ticked there can
  // still be unticked; anything newly open (a board update) joins it.
  const reviewRows = $derived(assignedRows.filter((r) => reviewKeys.includes(r.key) || !r.done));
  const needsNote = $derived(openCount > 0 && !skipNote.trim());
  const summaryLine = $derived(
    hasAssigned
      ? `${assigned.done} of ${assigned.total} assigned ${assigned.total === 1 ? "task" : "tasks"} done`
      : `${progress.done} of ${tasksWord(progress.total)} on the checklist done`,
  );

  const dayLabel = $derived(longDay(shiftDate || board?.today || ""));

  /* ---------------- board ---------------- */

  async function refreshBoard() {
    const seq = ++boardSeq;
    const res = await fetchBoard();
    if (seq < boardApplied) return res;
    boardApplied = seq;
    if (res.ok) {
      board = res;
      assignedCache = { date: str(res.today), list: arr(res.assigned) };
      if (phase === "run") writeDraft();
    }
    return res;
  }

  /* ---------------- draft mirror ---------------- */

  function writeDraft() {
    if (!runId) return;
    writeJson(DRAFT_KEY, {
      run_id: runId,
      name,
      shift_date: shiftDate,
      started_at: startedAt,
      punch_id: punchId || null,
      parts: $state.snapshot(parts),
      ticks: $state.snapshot(ticks),
      handoffNote,
      staffNote,
      skipNote,
      retracted: $state.snapshot(retracted),
      assigned: assignedCache ? $state.snapshot(assignedCache) : null,
      changedAt,
      savedAt: savedAtMs,
    });
  }

  /* ---------------- saving ---------------- */

  function body() {
    return {
      ticks: $state.snapshot(ticks),
      parts: $state.snapshot(parts),
      handoffNote,
      staffNote,
      skipNote,
    };
  }

  function changed() {
    dirty = true;
    version++;
    changedAt = Date.now();
    writeDraft();
    if (saveState !== "retry") saveState = "saving";
    clearTimeout(saveTimer);
    saveTimer = setTimeout(flush, SAVE_DELAY);
  }

  function stopTimers() {
    clearTimeout(saveTimer);
    clearTimeout(retryTimer);
    saveTimer = null;
    retryTimer = null;
  }

  async function flush() {
    clearTimeout(saveTimer);
    saveTimer = null;
    if (phase !== "run" || !dirty) return;
    if (inFlight) {
      again = true;
      return;
    }
    inFlight = true;
    clearTimeout(retryTimer);
    const sentVersion = version;
    const sentRun = runId;
    const sentRetracted = $state.snapshot(retracted);
    if (saveState !== "retry") saveState = "saving";
    const res = await saveRun(body());
    inFlight = false;
    if (phase !== "run" || runId !== sentRun) return;

    if (res.ok) {
      failures = 0;
      savedAtMs = Date.now();
      savedLabel = clock(res.saved_at) || clock(new Date());
      if (version === sentVersion) {
        dirty = false;
        saveState = "saved";
      }
      writeDraft();
      if (Object.keys(sentRetracted).length) {
        refreshBoard().then((b) => {
          if (!b.ok) return;
          const next = $state.snapshot(retracted);
          for (const [id, list] of Object.entries(sentRetracted)) {
            if (!next[id]) continue;
            next[id] = next[id].filter((ms) => !list.includes(ms));
            if (!next[id].length) delete next[id];
          }
          retracted = next;
          writeDraft();
        });
      }
      // Changes made while this save was out: send them now if a send was
      // asked for meanwhile (page hidden, timer fired), else on the debounce.
      if (again) {
        again = false;
        flush();
      } else if (dirty && !saveTimer) {
        saveTimer = setTimeout(flush, SAVE_DELAY);
      }
      return;
    }

    if (res.reason in LEFT) {
      leave(res.reason);
      return;
    }

    // network, config, or an answer that should not happen: keep trying.
    again = false;
    failures++;
    saveState = "retry";
    const delay = Math.min(60000, 2000 * 2 ** Math.min(failures - 1, 5));
    retryTimer = setTimeout(flush, delay);
  }

  /** Send now (page hidden, closing, back online). */
  function flushNow() {
    if (phase === "run" && dirty) flush();
  }

  /* ---------------- screens ---------------- */

  function toStart(note = "") {
    stopTimers();
    phase = "start";
    leftNote = note;
    me = rememberedMe();
    startName = startName || savedName();
    startError = "";
    signedOffName = "";
    inUseName = "";
    startBusy = "";
    confirmReset = false;
    reviewing = false;
  }

  function leave(reason) {
    removeKey(DRAFT_KEY);
    resetRun();
    toStart(LEFT[reason] || "");
    refreshBoard();
    window.scrollTo(0, 0);
  }

  function resetRun() {
    runId = "";
    punchId = "";
    ticks = {};
    handoffNote = "";
    staffNote = "";
    skipNote = "";
    retracted = {};
    dirty = false;
    again = false;
    failures = 0;
    saveState = "idle";
    savedLabel = "";
    submitError = "";
    reviewing = false;
    reviewKeys = [];
  }

  function enterRun(from, { unsaved = false } = {}) {
    runId = from.run_id;
    name = str(from.name);
    shiftDate = str(from.shift_date);
    startedAt = str(from.started_at);
    punchId = cleanPunch(from.punch_id);
    parts = cleanParts(from.parts);
    ticks = cleanTicks(from.ticks);
    handoffNote = typeof from.handoffNote === "string" ? from.handoffNote : "";
    staffNote = typeof from.staffNote === "string" ? from.staffNote : "";
    skipNote = typeof from.skipNote === "string" ? from.skipNote : "";
    retracted = cleanRetracted(from.retracted);
    if (!board) assignedCache = cleanAssignedCache(from.assigned) || assignedCache;
    openGroups = {};
    reviewing = false;
    reviewKeys = [];
    confirmReset = false;
    submitError = "";
    failures = 0;
    savedAtMs = typeof from.savedAt === "number" ? from.savedAt : Date.now();
    changedAt = typeof from.changedAt === "number" ? from.changedAt : savedAtMs;
    phase = "run";
    if (unsaved) {
      dirty = true;
      version++;
      saveState = "saving";
      writeDraft();
      flush();
    } else {
      dirty = false;
      saveState = "saved";
      savedLabel = from.savedAt ? clock(new Date(from.savedAt)) : "";
      writeDraft();
    }
  }

  /**
   * Opens a run the server answered for, with this device's copy when it has
   * changes the server never confirmed. `parts` (when the person just chose
   * them) wins over both and goes to the server with the next save.
   */
  function enterFromServer(run, mine, { parts: chosen = null, punch = "" } = {}) {
    const extra = { punch_id: punch || mine?.punch_id || "", assigned: mine?.assigned };
    if (mine && (mine.changedAt || 0) > (mine.savedAt || 0)) {
      enterRun(
        {
          ...mine,
          ...extra,
          name: run.name || mine.name,
          shift_date: run.shift_date,
          started_at: run.started_at,
          parts: chosen ?? mine.parts,
        },
        { unsaved: true },
      );
      return;
    }
    const partsChanged = chosen !== null && cleanParts(chosen).join() !== cleanParts(run.parts).join();
    enterRun(
      {
        ...extra,
        run_id: run.run_id,
        name: run.name,
        shift_date: run.shift_date,
        started_at: run.started_at,
        parts: chosen ?? run.parts,
        ticks: run.ticks,
        handoffNote: run.handoff_note ?? "",
        staffNote: run.staff_note ?? "",
        skipNote: run.skip_note ?? "",
        retracted: mine?.retracted,
        savedAt: mine?.savedAt,
      },
      { unsaved: partsChanged },
    );
  }

  async function boot() {
    phase = "boot";
    const [m] = await Promise.all([fetchManual(), refreshBoard()]);
    if (m.ok) {
      manual = m.content && typeof m.content === "object" ? m.content : {};
      writeJson(MANUAL_KEY, { content: m.content, at: Date.now() });
    } else {
      const cached = m.reason === "network" ? readJson(MANUAL_KEY) : null;
      if (m.reason === "no-manual") removeKey(MANUAL_KEY);
      if (cached?.content && typeof cached.content === "object") {
        manual = cached.content;
      } else {
        failReason = m.reason;
        phase = "fail";
        return;
      }
    }

    const stored = storedRun();
    const draft = readJson(DRAFT_KEY);
    if (!stored) {
      if (draft) removeKey(DRAFT_KEY);
      toStart();
      return;
    }
    const local = draft && draft.run_id === stored.run_id ? draft : null;

    // A Time Clock link for someone on shift whose run this device does not
    // hold: open the start screen for them. Any other run stays on the server
    // (a linked one resumes when its person taps their name).
    if (pickPerson && cleanPunch(local?.punch_id) !== pickPerson.punch_id) {
      toStart();
      return;
    }

    const res = await resumeRun();
    if (res.ok) {
      const run = res.run;
      enterFromServer(run, local && local.run_id === run.run_id ? local : null, { punch: cleanPunch(stored.punch_id) });
      return;
    }
    if (res.reason in LEFT) {
      removeKey(DRAFT_KEY);
      toStart(LEFT[res.reason]);
      return;
    }
    // No answer: carry on from this device's copy when there is one.
    if (local) {
      enterRun(local, { unsaved: (local.changedAt || 0) > (local.savedAt || 0) });
      if (saveState === "saved") savedLabel = local.savedAt ? clock(new Date(local.savedAt)) : "";
      return;
    }
    failReason = res.reason;
    phase = "fail";
  }

  function startFailLine(reason) {
    return reason === "bad-name"
      ? "Type your name, up to 40 characters."
      : reason === "busy"
        ? "Too many checklists were started today. Ask a staff member to look at the log."
        : reason === "no-manual"
          ? "The checklist is not published yet."
          : reason === "config"
            ? "The checklist can't be started on this site right now."
            : "Can't reach the studio log right now. Check the signal and try again.";
  }

  async function afterStart() {
    leftNote = "";
    signedOffName = "";
    inUseName = "";
    pickId = "";
    showTyped = false;
    await tick();
    window.scrollTo(0, 0);
  }

  /**
   * Start (or carry on) the run linked to a Time Clock punch. A run this
   * device started for the punch is carried on with its own token; anything
   * else asks the server to start one.
   * chosen: the parts array, or null to keep what a carried-on run has.
   */
  async function startLinked(person, chosen, busyKey) {
    if (startBusy) return;
    startBusy = busyKey;
    startError = "";
    signedOffName = "";
    inUseName = "";

    if (punchRun(person.punch_id)) {
      const back = await resumeLinked(person.punch_id);
      if (back.ok) {
        startBusy = "";
        rememberMe(person.name);
        const draft = readJson(DRAFT_KEY);
        enterFromServer(back.run, draft && draft.run_id === back.run.run_id ? draft : null, {
          parts: chosen,
          punch: person.punch_id,
        });
        await afterStart();
        return;
      }
      // Anything but a dead run (which resumeLinked has forgotten): try again later.
      if (!["not-found", "submitted", "stale"].includes(back.reason)) {
        startBusy = "";
        startError = "Your checklist for this shift couldn't be opened. Check the signal and tap your name again.";
        return;
      }
    }

    const res = await startRun({ name: "", parts: chosen, punchId: person.punch_id });
    startBusy = "";
    if (!res.ok) {
      if (res.reason === "signed-off") {
        signedOffName = person.name;
        if (pickId === person.punch_id) pickId = "";
        refreshBoard();
      } else if (res.reason === "in-use") {
        inUseName = person.name;
        if (pickId === person.punch_id) pickId = "";
      } else if (res.reason === "bad-punch") {
        if (pickId === person.punch_id) pickId = "";
        await refreshBoard();
        startError = `The list of people clocked in was out of date, so it has been reloaded. Tap your name again, or choose "I'm not on this list".`;
      } else {
        startError = startFailLine(res.reason);
      }
      return;
    }

    rememberMe(person.name);
    enterRun({
      run_id: res.run_id,
      name: person.name,
      shift_date: res.shift_date,
      started_at: res.started_at,
      punch_id: person.punch_id,
      parts: chosen ?? [],
      ticks: {},
      savedAt: Date.now(),
    });
    savedLabel = clock(new Date());
    await afterStart();
  }

  function tapName(person) {
    startLinked(person, startPartsTouched ? cleanParts(startParts) : null, person.punch_id);
  }

  async function startTyped(event) {
    event.preventDefault();
    if (startBusy) return;
    const n = startName.trim();
    if (!n || n.length > LIMITS.name) {
      startError = "Type your name, up to 40 characters.";
      return;
    }
    startBusy = "typed";
    startError = "";
    signedOffName = "";
    inUseName = "";
    const chosen = cleanParts(startParts);
    const res = await startRun({ name: n, parts: chosen });
    startBusy = "";
    if (!res.ok) {
      startError = startFailLine(res.reason);
      return;
    }
    rememberMe(n);
    enterRun({
      run_id: res.run_id,
      name: n,
      shift_date: res.shift_date,
      started_at: res.started_at,
      parts: chosen,
      ticks: {},
      savedAt: Date.now(),
    });
    savedLabel = clock(new Date());
    await afterStart();
  }

  async function revealTyped() {
    showTyped = true;
    me = rememberedMe();
    if (me) startName = me;
    signedOffName = "";
    inUseName = "";
    pickId = "";
    await tick();
    nameInput?.focus();
  }

  /* ---------------- running: edits ---------------- */

  /** id: a task id or a custom assigned key. row: its { done, mine } now. */
  function toggleTask(id, scope, row, event) {
    const own = ticks[id];
    const next = { ...ticks };
    let checked;
    if (row?.mine && own) {
      delete next[id];
      const ms = Date.parse(own);
      if (Number.isFinite(ms)) {
        const list = retracted[id] ? [...retracted[id]] : [];
        if (!list.includes(ms)) list.push(ms);
        retracted = { ...retracted, [id]: list };
      }
      checked = !!taskDone({ id }, scope, next, effectiveBoard);
    } else {
      next[id] = new Date().toISOString();
      checked = true;
    }
    ticks = next;
    // Keep the box in step even when the value did not change (someone else's tick).
    event.currentTarget.checked = checked;
    changed();
  }

  function togglePart(part, on) {
    const set = new Set(parts);
    if (on) set.add(part);
    else set.delete(part);
    parts = PICKABLE_PARTS.filter((p) => set.has(p));
    changed();
  }

  function toggleStartPart(part, on) {
    const set = new Set(startParts);
    if (on) set.add(part);
    else set.delete(part);
    startParts = PICKABLE_PARTS.filter((p) => set.has(p));
    startPartsTouched = true;
  }

  function toggleGroup(id, isOpen) {
    openGroups = { ...openGroups, [id]: !isOpen };
  }

  function editNote(which, value) {
    if (which === "handoff") handoffNote = value;
    else if (which === "staff") staffNote = value;
    else skipNote = value;
    changed();
  }

  /* ---------------- sign off ---------------- */

  async function openReview() {
    reviewKeys = assigned.rows.filter((r) => !r.done).map((r) => r.key);
    reviewing = true;
    submitError = "";
    confirmReset = false;
    await tick();
    window.scrollTo(0, 0);
    reviewHead?.focus();
  }

  async function closeReview() {
    reviewing = false;
    submitError = "";
    await tick();
    document.getElementById("ops-finish")?.scrollIntoView({ block: "start" });
  }

  async function submit() {
    if (submitBusy) return;
    submitError = "";
    submitBusy = true;
    stopTimers();
    // Let a save already on its way land first.
    for (let i = 0; i < 40 && inFlight; i++) await new Promise((r) => setTimeout(r, 100));
    const who = name;
    const res = await submitRun(body());
    submitBusy = false;
    if (res.ok) {
      removeKey(DRAFT_KEY);
      const num = (v, fallback) => (Number.isFinite(v) ? v : fallback);
      result = {
        name: who,
        assignedCount: num(res.assigned_count, assigned.total),
        assignedDone: num(res.assigned_done, assigned.done),
        done: num(res.done_count, progress.done),
        total: num(res.task_count, progress.total),
      };
      resetRun();
      phase = "done";
      refreshBoard();
      await tick();
      window.scrollTo(0, 0);
      return;
    }
    if (res.reason in LEFT) {
      leave(res.reason);
      return;
    }
    submitError = "Couldn't sign off. Your ticks are kept on this device. Check the signal and press Sign off again.";
    if (dirty) retryTimer = setTimeout(flush, 2000);
  }

  let resetting = false;
  async function startOver() {
    if (!confirmReset) {
      confirmReset = true;
      return;
    }
    if (resetting) return;
    resetting = true;
    confirmReset = false;
    stopTimers();
    dirty = false;
    again = false;
    for (let i = 0; i < 40 && inFlight; i++) await new Promise((r) => setTimeout(r, 100));
    // Take this run's ticks off the board so shared tasks are not shown as
    // done by a checklist that was thrown away. Best effort.
    const keepParts = $state.snapshot(parts);
    if (runId) {
      await saveRun({ ticks: {}, parts: keepParts, handoffNote: "", staffNote: "", skipNote: "" });
    }
    clearRun();
    removeKey(DRAFT_KEY);
    resetRun();
    startParts = keepParts;
    startPartsTouched = true;
    toStart();
    resetting = false;
    refreshBoard();
    await tick();
    window.scrollTo(0, 0);
  }

  function anotherChecklist() {
    result = null;
    startParts = [];
    startPartsTouched = false;
    showTyped = false;
    toStart();
    refreshBoard();
    window.scrollTo(0, 0);
  }

  /* ---------------- lifecycle ---------------- */

  onMount(() => {
    boot();

    const onVisibility = () => {
      if (document.visibilityState === "hidden") flushNow();
      else if (phase === "run" || phase === "start") refreshBoard();
    };
    const onFocus = () => {
      if (phase === "run" || phase === "start") refreshBoard();
    };
    const onOnline = () => {
      clearTimeout(retryTimer);
      flushNow();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", flushNow);
    window.addEventListener("focus", onFocus);
    window.addEventListener("online", onOnline);
    const timer = setInterval(() => {
      if (document.visibilityState === "visible" && (phase === "run" || phase === "start")) refreshBoard();
    }, BOARD_EVERY);

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", flushNow);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("online", onOnline);
      clearInterval(timer);
      stopTimers();
    };
  });

  const saveLine = $derived(
    saveState === "saving"
      ? "Saving…"
      : saveState === "retry"
        ? "Not saved yet. Will keep trying."
        : saveState === "saved"
          ? savedLabel
            ? `Saved ${savedLabel.replace(/\s/g, "\u00a0")}` // "11:12 AM" never splits before AM
            : "Saved"
          : "",
  );
</script>

{#snippet noteField(id, label, hint, value, which)}
  <label class="ops-label ops-label--gap" for={id}>{label}</label>
  <p class="ops-hint" id={id + "-hint"}>{hint}</p>
  <textarea
    {id}
    class="ops-input ops-textarea"
    rows="3"
    maxlength={NOTE_MAX}
    aria-describedby={id + "-hint"}
    {value}
    oninput={(e) => editNote(which, e.currentTarget.value)}
  ></textarea>
  {#if value.length > NOTE_MAX - 200}<p class="ops-hint ops-hint--after">{NOTE_MAX - value.length} characters left</p>{/if}
{/snippet}

{#snippet restParts(level)}
  {#each rest as part (part.part)}
    <section class="ops-part" class:ops-part--sub={level > 2} aria-labelledby={"part-" + part.part}>
      <svelte:element this={"h" + level} class="ops-h2" id={"part-" + part.part}>
        {part.label}
        {#if progress.byPart[part.part]?.total}<span class="ops-part__count">{progress.byPart[part.part].done} of {progress.byPart[part.part].total}</span>{/if}
      </svelte:element>
      {#each part.groups as g (g.id)}
        {@const isOpen = openGroups[g.id] ?? (hasAssigned ? false : OPEN_BY_DEFAULT.has(part.part))}
        {@const count = rows["group:" + g.id]}
        <div class="ops-group" id={"group-" + g.id}>
          <svelte:element this={"h" + (level + 1)} class="ops-group__h">
            <button type="button" aria-expanded={isOpen} aria-controls={"group-body-" + g.id} onclick={() => toggleGroup(g.id, isOpen)}>
              <span class="ops-group__title">{g.title}</span>
              {#if count?.total}<span class="ops-group__count">{count.done} of {count.total}</span>{/if}
              <svg viewBox="0 0 22 22" aria-hidden="true"><path class="ops-plus__v" d="M11 4v14" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none" /><path d="M4 11h14" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none" /></svg>
            </button>
          </svelte:element>
          <div class="ops-group__body" id={"group-body-" + g.id} hidden={!isOpen}>
            {#each g.tasks as t (t.id)}
              {#if t.remind}
                <div class="ops-remind">
                  <p><Text text={t.text} /></p>
                  {#if t.items.length}<Items items={t.items} depth={2} />{/if}
                </div>
              {:else}
                {@const row = rows[t.id]}
                <TaskRow
                  text={t.text}
                  items={t.items}
                  lead={t.lead}
                  by={row?.by ?? ""}
                  done={row?.done ?? false}
                  onchange={(e) => toggleTask(t.id, part.scope, row, e)}
                />
              {/if}
            {/each}
          </div>
        </div>
      {/each}
    </section>
  {/each}
{/snippet}

<div class="ops ops-check">
  {#if phase === "boot"}
    <p class="ops-boot" role="status">Opening the shift checklist…</p>
  {:else if phase === "fail"}
    <div class="ops-boot ops-boot--fail" role="alert">
      <img class="ops-logo" src="/images/lsp-studio-logo.png" width="88" height="88" alt="The Latina Sweat Project" />
      {#if failReason === "no-manual"}
        <p>The checklist is not published yet.</p>
      {:else}
        <p>
          {failReason === "config" ? "The checklist can't be loaded on this site right now." : "Can't reach the studio log right now. Check the signal and try again."}
        </p>
        <button type="button" class="ops-btn" onclick={boot}>Try again</button>
      {/if}
    </div>
  {:else if phase === "start"}
    <div class="ops-page">
      <img class="ops-logo" src="/images/lsp-studio-logo.png" width="88" height="88" alt="The Latina Sweat Project" />
      <h1 class="ops-h1">Shift checklist</h1>
      <p class="ops-intro">Tick things off as you go. It saves on its own. Sign off here before you clock out.</p>
      {#if notice}<p class="ops-notice"><Text text={notice} /></p>{/if}
      {#if leftNote}<p class="ops-said" role="status">{leftNote}</p>{/if}

      <div class="ops-startform">
        {#if pickPerson}
          <section class="ops-who" aria-labelledby="ops-who-h">
            <h2 class="ops-h2" id="ops-who-h">{pickPerson.name}, which shift is this?</h2>
            <p class="ops-hint ops-who__hint">Tap one to start.</p>
            <div class="ops-picks">
              {#each SHIFT_CHOICES as c (c.id)}
                <button type="button" class="ops-pick" disabled={!!startBusy} onclick={() => startLinked(pickPerson, c.parts, c.id)}>
                  {startBusy === c.id ? "Starting…" : c.label}
                </button>
              {/each}
            </div>
            <button type="button" class="ops-textbtn" onclick={() => (pickId = "")}>Not {pickPerson.name}?</button>
          </section>
        {:else}
          <PartsPicker parts={startParts} onchange={toggleStartPart} hint="Leave both unticked for a mid-day shift." />

          {#if onShift.length}
            <section class="ops-who" aria-labelledby="ops-who-h">
              {#if welcome}
                <h2 class="ops-h2" id="ops-who-h">Welcome back, {welcome.name}</h2>
                <p class="ops-hint ops-who__hint">Tap your name to start today's checklist.</p>
                <div class="ops-picks">
                  <button type="button" class="ops-pick" disabled={!!startBusy} onclick={() => tapName(welcome)}>
                    {startBusy === welcome.punch_id ? "Starting…" : welcome.name}
                  </button>
                </div>
                {#if otherShift.length}
                  <p class="ops-hint ops-who__hint">Not you? Pick your name.</p>
                {/if}
              {:else}
                <h2 class="ops-h2" id="ops-who-h">Who are you?</h2>
                <p class="ops-hint ops-who__hint">Tap your name to start. These are the coordinators clocked in on the Time Clock.</p>
              {/if}
              {#if otherShift.length}
                <div class="ops-picks">
                  {#each otherShift as p (p.punch_id)}
                    <button type="button" class="ops-pick" disabled={!!startBusy} onclick={() => tapName(p)}>
                      {startBusy === p.punch_id ? "Starting…" : p.name}
                    </button>
                  {/each}
                </div>
              {/if}
              {#if !showTyped}
                <button type="button" class="ops-textbtn" onclick={revealTyped}>I'm not on this list</button>
              {/if}
            </section>
          {:else if board}
            <p class="ops-hint ops-who__none">No one is clocked in on the Time Clock right now. The checklist works without it too.</p>
          {/if}

          {#if !onShift.length || showTyped}
            <form class="ops-typed" onsubmit={startTyped} novalidate>
              <label class="ops-label" for="ops-name">Your name</label>
              <input
                id="ops-name"
                class="ops-input"
                type="text"
                bind:this={nameInput}
                bind:value={startName}
                maxlength={LIMITS.name}
                autocomplete="name"
                autocapitalize="words"
                enterkeyhint="go"
                aria-describedby={startError ? "ops-start-error" : undefined}
              />
              <button type="submit" class="ops-btn ops-btn--wide" disabled={!!startBusy}>{startBusy === "typed" ? "Starting…" : "Start checklist"}</button>
            </form>
          {/if}
        {/if}

        {#if signedOffName}
          <div class="ops-signedoff" role="alert">
            <p class="ops-said">{signedOffName} already signed off this shift.</p>
            <button type="button" class="ops-textbtn ops-textbtn--strong" onclick={revealTyped}>Start as someone else</button>
          </div>
        {/if}
        {#if inUseName}
          <div class="ops-signedoff" role="alert">
            <p class="ops-said">{inUseName} already has a checklist open on another phone. Carry on there. If that phone is gone, tap I'm not on this list and type your name.</p>
          </div>
        {/if}
        <p class="ops-error" id="ops-start-error" role="alert">{startError}</p>
      </div>

      {#if handoff.length}
        <section class="ops-handoff" aria-labelledby="ops-handoff-h">
          <h2 class="ops-h2" id="ops-handoff-h">Notes from the last shift</h2>
          <ul>
            {#each handoff as h}
              <li>
                <p class="ops-handoff__who">{handoffLine(h)}</p>
                <p class="ops-handoff__note">{h.note}</p>
              </li>
            {/each}
          </ul>
        </section>
      {/if}

      <p class="ops-foot"><a class="ops-go" href="/operations/">Read the full operations manual</a></p>
    </div>
  {:else if phase === "run"}
    <div class="ops-bar" role="region" aria-label="Progress">
      <div class="ops-bar__inner">
        <p class="ops-bar__count"><strong>{barLine}</strong></p>
        <p class="ops-bar__save" aria-live="polite">{saveLine}</p>
        <div
          class="ops-meter"
          role="progressbar"
          aria-label={hasAssigned ? "Assigned tasks done" : "Tasks done"}
          aria-valuemin="0"
          aria-valuemax={barTotal}
          aria-valuenow={barDone}
        >
          <span style="width: {percent}%"></span>
        </div>
      </div>
    </div>

    <div class="ops-page">
      {#if reviewing}
        <section class="ops-review" aria-labelledby="ops-review-h">
          <h1 class="ops-h1 ops-h1--run" id="ops-review-h" tabindex="-1" bind:this={reviewHead}>Sign off</h1>
          <p class="ops-intro ops-review__sum">{name}{#if dayLabel}, {dayLabel}{/if}</p>
          <p class="ops-review__count">{summaryLine}.</p>

          {#if reviewRows.length}
            <div class="ops-review__open">
              <h2 class="ops-h3">
                {openCount === 0 ? "Everything assigned is ticked" : openCount === 1 ? "1 assigned task is still open" : `${openCount} assigned tasks are still open`}
              </h2>
              <p class="ops-hint ops-hint--top">Did one of these after all? Tick it here.</p>
              {#each reviewRows as r (r.key)}
                <TaskRow
                  text={r.text}
                  items={r.items}
                  lead={r.lead}
                  note={r.note}
                  by={r.by}
                  done={r.done}
                  onchange={(e) => toggleTask(r.key, r.scope, r, e)}
                />
              {/each}
            </div>
          {/if}

          {#if openCount > 0 || skipNote}
            {@render noteField("ops-skip-note", "What got in the way?", "One note covers every open task. Only staff read it.", skipNote, "skip")}
          {/if}
          {#if openCount > 0}
            <p class="ops-standing">You can still sign off and clock out. Assigned tasks that are often left undone without a note are noted for the studio chair.</p>
          {/if}

          <h2 class="ops-h3 ops-review__notes">Other notes, if you have any</h2>
          {@render noteField("ops-handoff-note", "Note for the next coordinator", "Whoever opens the checklist next will see this.", handoffNote, "handoff")}
          {@render noteField("ops-staff-note", "Note for staff only", "Only staff read this. The next coordinator won't see it.", staffNote, "staff")}

          <div class="ops-submit">
            <p class="ops-attest" id="ops-attest">By signing off you confirm you did the tasks you ticked.</p>
            {#if needsNote}
              <p class="ops-warn" id="ops-warn">
                {openCount === 1 ? "1 assigned task is still open" : `${openCount} assigned tasks are still open`} and there's no note saying why.
              </p>
            {/if}
            <button
              type="button"
              class="ops-btn ops-btn--wide"
              onclick={submit}
              disabled={submitBusy}
              aria-describedby={needsNote ? "ops-attest ops-warn" : "ops-attest"}
            >
              {submitBusy ? "Signing off…" : needsNote ? "Sign off anyway" : "Sign off"}
            </button>
            <p class="ops-error" role="alert">{submitError}</p>
            <button type="button" class="ops-textbtn" onclick={closeReview}>Back to the checklist</button>
          </div>
        </section>
      {:else}
        <header class="ops-runhead">
          <h1 class="ops-h1 ops-h1--run">Shift checklist</h1>
          <p class="ops-intro">{name}{#if dayLabel}, {dayLabel}{/if}</p>
          {#if notice}<p class="ops-notice"><Text text={notice} /></p>{/if}
          <PartsPicker parts={parts} onchange={togglePart} hideLegend />
        </header>

        <section class="ops-part ops-assigned" aria-labelledby="ops-assigned-h">
          <h2 class="ops-h2" id="ops-assigned-h">
            Your tasks today
            {#if hasAssigned}<span class="ops-part__count">{assigned.done} of {assigned.total} done</span>{/if}
          </h2>
          {#if hasAssigned}
            <div class="ops-assigned__list">
              {#each assignedRows as r (r.key)}
                <TaskRow
                  text={r.text}
                  items={r.items}
                  lead={r.lead}
                  note={r.note}
                  by={r.by}
                  done={r.done}
                  onchange={(e) => toggleTask(r.key, r.scope, r, e)}
                />
              {/each}
            </div>
          {:else if !assignedKnown}
            <p class="ops-assigned__none">Today's assigned tasks will show here once the page can reach the studio log. The full checklist is below.</p>
          {:else if assignedToday.length}
            <p class="ops-assigned__none">Nothing is assigned for this shift today. The full checklist is below.</p>
          {:else}
            <p class="ops-assigned__none">Nothing is assigned for today. The full checklist is below.</p>
          {/if}
        </section>

        {#if hasAssigned && rest.length}
          <section class="ops-rest" aria-labelledby="ops-rest-h">
            <h2 class="ops-h2" id="ops-rest-h">The rest of the checklist</h2>
            <p class="ops-hint ops-hint--top">Optional. Open a list and tick what you get to.</p>
            {@render restParts(3)}
          </section>
        {:else if rest.length}
          {@render restParts(2)}
        {:else if !hasAssigned}
          <p class="ops-muted ops-empty">There are no checklist tasks in the manual yet.</p>
        {/if}

        <section class="ops-finish" id="ops-finish" aria-labelledby="ops-finish-h">
          <h2 class="ops-h2" id="ops-finish-h">Finish your shift</h2>
          <p class="ops-finish__line">When your shift is over, sign off here, then clock out on the Time Clock iPad.</p>
          <button type="button" class="ops-btn ops-btn--wide" onclick={openReview}>Sign off</button>

          <div class="ops-reset">
            {#if confirmReset}
              <p class="ops-confirm" role="alert">Start over? Every tick and note on this checklist will be cleared.</p>
              <div class="ops-confirm__row">
                <button type="button" class="ops-textbtn ops-textbtn--strong" onclick={startOver}>Yes, start over</button>
                <button type="button" class="ops-textbtn" onclick={() => (confirmReset = false)}>Keep going</button>
              </div>
            {:else}
              <button type="button" class="ops-textbtn" onclick={startOver}>Start over</button>
            {/if}
          </div>
        </section>

        <p class="ops-foot"><a class="ops-go" href="/operations/">Read the full operations manual</a></p>
      {/if}
    </div>
  {:else}
    <div class="ops-page">
      <img class="ops-logo" src="/images/lsp-studio-logo.png" width="88" height="88" alt="The Latina Sweat Project" />
      <h1 class="ops-h1" tabindex="-1">You're signed off. Thank you, {result?.name || "friend"}{str(result?.name).endsWith(".") ? "" : "."}</h1>
      {#if result}
        <p class="ops-intro">
          {#if result.assignedCount > 0}
            {result.assignedDone} of {result.assignedCount} assigned {result.assignedCount === 1 ? "task" : "tasks"} done.
          {:else}
            {result.done} of {tasksWord(result.total)} done.
          {/if}
        </p>
      {/if}
      <p class="ops-nextstep">Now clock out on the Time Clock iPad.</p>
      {#if notice}<p class="ops-notice"><Text text={notice} /></p>{/if}
      <ul class="ops-next">
        <li><a class="ops-go" href="/inventory/">Closing? Count the supplies too</a></li>
        <li><a class="ops-go" href="/operations/">Read the full operations manual</a></li>
      </ul>
      <button type="button" class="ops-btn" onclick={anotherChecklist}>Start another checklist</button>
    </div>
  {/if}
</div>
