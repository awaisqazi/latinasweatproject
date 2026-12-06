// Studio operations manual: the RPC calls and the stored run, given a client.
// remote.js wires this to the shared Supabase client (or, under astro dev with
// ?local=1, to localDriver.js); tests wire it to a fake. Contract: ./README.md
// ("Client API").
//
// Answers are passed through as the server gives them (snake_case keys), so
// the local driver, the RPCs and the pages all speak one shape. Failures are
// narrowed to the reasons the contract lists for that RPC, plus:
//   "network"  no answer, a timeout, a PostgREST error, or a reason not listed
//   "config"   no Supabase client
//   "no-run"   a run call with no run id and token given or stored
// Nothing here throws.

const CALL_TIMEOUT_MS = 12000;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TOKEN_RE = /^[0-9a-f]{64}$/;

export const NAME_KEY = "lsp.opsManual.name";
export const runKey = (slug) => `lsp.opsManual.${slug}.run`;
/** Punch id -> { run_id, token, started_at } for every linked run this device started. */
export const punchRunsKey = (slug) => `lsp.opsManual.${slug}.punchRuns`;
export const PUNCH_RUN_MAX_AGE_MS = 36 * 60 * 60 * 1000;
export const PUNCH_RUN_MAX = 10;
/** Who this phone remembers: { name, at } with the name as shown on the start screen's button. */
export const meKey = (slug) => `lsp.opsManual.${slug}.me`;
export const ME_MAX_AGE_MS = 120 * 24 * 60 * 60 * 1000;

export const REASONS = Object.freeze({
  studio_ops_manual_get: ["no-manual"],
  studio_ops_board: ["no-manual"],
  studio_ops_run_start: ["no-manual", "bad-name", "bad-parts", "busy", "bad-punch", "signed-off", "in-use"],
  studio_ops_run_save: ["not-found", "submitted", "stale", "bad-ticks", "bad-parts"],
  studio_ops_run_resume: ["not-found", "submitted", "stale"],
  studio_ops_run_submit: ["not-found", "submitted", "stale", "bad-ticks", "bad-parts"],
});

const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

/** Wrap a Storage that may be missing or throw (Safari private mode, blocked site data). */
function safeStore(storage) {
  return {
    get(key) {
      try {
        return storage ? storage.getItem(key) : null;
      } catch {
        return null;
      }
    },
    set(key, value) {
      try {
        storage?.setItem(key, value);
      } catch {
        /* not stored: this tab still works */
      }
    },
    remove(key) {
      try {
        storage?.removeItem(key);
      } catch {
        /* nothing to do */
      }
    },
  };
}

/**
 * @param {{ db: { rpc: Function } | null, slug: string, storage?: Storage|null, timeoutMs?: number }} opts
 */
export function createOpsApi({ db, slug, storage = null, timeoutMs = CALL_TIMEOUT_MS, now = () => Date.now() }) {
  const store = safeStore(storage);

  async function call(name, args) {
    if (!db || typeof db.rpc !== "function") return { ok: false, reason: "config" };
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = setTimeout(() => controller?.abort(), timeoutMs);
    try {
      const { data, error } = await db.rpc(name, args).abortSignal(controller?.signal);
      if (error) return { ok: false, reason: "network", error: error.code || "" };
      if (!isObj(data)) return { ok: false, reason: "network" };
      if (data.ok === true) return data;
      const reason = REASONS[name].includes(data.reason) ? data.reason : "network";
      return { ok: false, reason };
    } catch {
      return { ok: false, reason: "network" };
    } finally {
      clearTimeout(timer);
    }
  }

  /* ---------------- stored run and name ---------------- */

  /** { run_id, token, shift_date, started_at, punch_id } or null (punch_id null for a typed name). */
  function storedRun() {
    try {
      const v = JSON.parse(store.get(runKey(slug)) || "null");
      if (isObj(v) && UUID_RE.test(v.run_id || "") && TOKEN_RE.test(v.token || "")) return v;
    } catch {
      /* fall through */
    }
    return null;
  }

  function storeRun(run) {
    store.set(
      runKey(slug),
      JSON.stringify({
        run_id: run.run_id,
        token: run.token,
        shift_date: run.shift_date ?? null,
        started_at: run.started_at ?? null,
        punch_id: typeof run.punch_id === "string" && UUID_RE.test(run.punch_id) ? run.punch_id.toLowerCase() : null,
      }),
    );
  }

  function clearRun() {
    store.remove(runKey(slug));
  }

  /* ---------------- linked runs this device started ---------------- */

  // The server never hands a linked run's token out twice (a second start
  // answers in-use), so the device keeps every linked token it was given,
  // keyed by punch id: "Start over" and leaving the run keep it, and only an
  // answer saying the run is dead removes it. Entries older than 36 hours
  // (the server's last write) are pruned, and at most 10 are kept.
  function prune(v) {
    const out = {};
    if (!isObj(v)) return out;
    const cutoff = now() - PUNCH_RUN_MAX_AGE_MS;
    const live = Object.entries(v)
      .filter(([punch, e]) =>
        UUID_RE.test(punch) && isObj(e) && UUID_RE.test(e.run_id || "") && TOKEN_RE.test(e.token || "") &&
        Number.isFinite(Date.parse(e.started_at)) && Date.parse(e.started_at) >= cutoff,
      )
      .sort((a, b) => Date.parse(b[1].started_at) - Date.parse(a[1].started_at))
      .slice(0, PUNCH_RUN_MAX);
    for (const [punch, e] of live) out[punch.toLowerCase()] = { run_id: e.run_id, token: e.token, started_at: e.started_at };
    return out;
  }

  function readPunchRuns() {
    try {
      return prune(JSON.parse(store.get(punchRunsKey(slug)) || "null"));
    } catch {
      return {};
    }
  }

  function writePunchRuns(map) {
    if (Object.keys(map).length) store.set(punchRunsKey(slug), JSON.stringify(map));
    else store.remove(punchRunsKey(slug));
  }

  /** { run_id, token, started_at } for a punch this device started a run for, or null. */
  function punchRun(punchId) {
    if (typeof punchId !== "string" || !UUID_RE.test(punchId)) return null;
    return readPunchRuns()[punchId.toLowerCase()] || null;
  }

  function rememberPunchRun(punchId, run) {
    const map = readPunchRuns();
    map[punchId.toLowerCase()] = { run_id: run.run_id, token: run.token, started_at: run.started_at ?? new Date(now()).toISOString() };
    writePunchRuns(prune(map));
  }

  /** The server says this run is dead: forget it as the current run and in the punch map. */
  function forgetRunId(runId) {
    if (typeof runId !== "string") return;
    if (storedRun()?.run_id === runId) clearRun();
    const map = readPunchRuns();
    let changed = false;
    for (const [punch, e] of Object.entries(map)) {
      if (e.run_id === runId) {
        delete map[punch];
        changed = true;
      }
    }
    if (changed) writePunchRuns(map);
  }

  function savedName() {
    const v = store.get(NAME_KEY);
    return typeof v === "string" ? v.slice(0, 40) : "";
  }

  function saveName(name) {
    if (typeof name === "string" && name.trim()) store.set(NAME_KEY, name.trim().slice(0, 40));
  }

  /* ---------------- who this phone remembers ---------------- */

  // Written when a run is started or carried on by tapping a name (and when a
  // typed-name run starts); read by the start screen to say "Welcome back".
  // Entries older than 120 days are forgotten. Start over keeps it.

  /** The remembered name, or "" (an entry older than 120 days is removed). */
  function rememberedMe() {
    let v = null;
    try {
      v = JSON.parse(store.get(meKey(slug)) || "null");
    } catch {
      v = null;
    }
    const at = isObj(v) ? Date.parse(v.at) : NaN;
    if (!isObj(v) || typeof v.name !== "string" || !v.name.trim() || !Number.isFinite(at) || at < now() - ME_MAX_AGE_MS) {
      if (v !== null) store.remove(meKey(slug));
      return "";
    }
    return v.name.trim().slice(0, 40);
  }

  /** Remembers this name (replacing any other); an empty name is ignored. */
  function rememberMe(name) {
    if (typeof name !== "string" || !name.trim()) return;
    store.set(meKey(slug), JSON.stringify({ name: name.trim().slice(0, 40), at: new Date(now()).toISOString() }));
  }

  function who(opts) {
    const run_id = opts?.runId ?? storedRun()?.run_id;
    const token = opts?.token ?? storedRun()?.token;
    if (typeof run_id !== "string" || typeof token !== "string") return null;
    return { p_run_id: run_id, p_token: token };
  }

  function runBody(opts) {
    return {
      p_ticks: isObj(opts?.ticks) ? opts.ticks : {},
      p_parts: Array.isArray(opts?.parts) ? opts.parts : [],
      p_handoff_note: typeof opts?.handoffNote === "string" ? opts.handoffNote : null,
      p_staff_note: typeof opts?.staffNote === "string" ? opts.staffNote : null,
      p_skip_note: typeof opts?.skipNote === "string" ? opts.skipNote : null,
    };
  }

  // The run is dead for these answers: forget it so the page starts fresh.
  function forgetOn(res, reasons, runId) {
    if (!res.ok && reasons.includes(res.reason)) forgetRunId(runId);
    return res;
  }

  const DEAD = ["not-found", "submitted", "stale"];

  /* ---------------- one function per RPC ---------------- */

  const api = {
    slug,
    storedRun,
    storeRun,
    clearRun,
    punchRun,
    savedName,
    saveName,
    rememberedMe,
    rememberMe,

    /** -> { ok, content, content_updated_at } | { ok: false, reason: "no-manual"|"network"|"config" } */
    fetchManual() {
      return call("studio_ops_manual_get", { p_slug: slug });
    },

    /** -> { ok, today, week_start, day, week, handoff, assigned, on_shift } | { ok: false, reason } */
    fetchBoard() {
      return call("studio_ops_board", { p_slug: slug });
    },

    /**
     * Starts a run; on success stores { run_id, token } and the name. With
     * punchId (an on_shift punch_id from the board) the run is linked to that
     * time-clock punch and the server names it; the token also goes into the
     * punch map. A punch that already has an open run answers in-use (the
     * device that started it gets back in with resumeLinked).
     * -> { ok, run_id, token, shift_date, started_at } | { ok: false, reason }
     */
    async startRun({ name, parts, punchId } = {}) {
      const args = {
        p_slug: slug,
        p_name: typeof name === "string" ? name : "",
        // The server treats null as no parts picked.
        p_parts: parts === null ? null : Array.isArray(parts) ? parts : [],
      };
      if (punchId !== undefined && punchId !== null) {
        if (typeof punchId !== "string" || !UUID_RE.test(punchId)) return { ok: false, reason: "bad-punch" };
        args.p_punch_id = punchId;
      }
      const res = await call("studio_ops_run_start", args);
      if (res.ok && UUID_RE.test(res.run_id || "") && TOKEN_RE.test(res.token || "")) {
        storeRun({ ...res, punch_id: args.p_punch_id ?? null });
        if (args.p_punch_id) rememberPunchRun(args.p_punch_id, res);
        saveName(name);
      } else if (res.ok) {
        return { ok: false, reason: "network" };
      }
      return res;
    },

    /** -> { ok, saved_at } | { ok: false, reason }. Forgets the run on not-found, submitted or stale. */
    async saveRun(opts = {}) {
      const id = who(opts);
      if (!id) return { ok: false, reason: "no-run" };
      return forgetOn(await call("studio_ops_run_save", { ...id, ...runBody(opts) }), DEAD, id.p_run_id);
    },

    /** -> { ok, run } | { ok: false, reason }. Forgets the run on not-found, submitted or stale. */
    async resumeRun(opts = {}) {
      const id = who(opts);
      if (!id) return { ok: false, reason: "no-run" };
      const res = await call("studio_ops_run_resume", id);
      if (res.ok && !isObj(res.run)) return { ok: false, reason: "network" };
      return forgetOn(res, DEAD, id.p_run_id);
    },

    /**
     * Gets back into the linked run this device started for a punch, with the
     * token from the punch map; on success it becomes the stored run.
     * -> { ok, run } | { ok: false, reason: "no-run" | "not-found" | "submitted" | "stale" | "network" | "config" }
     */
    async resumeLinked(punchId) {
      const e = punchRun(punchId);
      if (!e) return { ok: false, reason: "no-run" };
      const res = await api.resumeRun({ runId: e.run_id, token: e.token });
      if (res.ok) storeRun({ run_id: e.run_id, token: e.token, shift_date: res.run.shift_date, started_at: res.run.started_at, punch_id: punchId });
      return res;
    },

    /** -> { ok, submitted_at, done_count, task_count, assigned_count, assigned_done } | { ok: false, reason }. Forgets the run once it is in. */
    async submitRun(opts = {}) {
      const id = who(opts);
      if (!id) return { ok: false, reason: "no-run" };
      const res = await call("studio_ops_run_submit", { ...id, ...runBody(opts) });
      if (res.ok) forgetRunId(id.p_run_id);
      return forgetOn(res, DEAD, id.p_run_id);
    },
  };
  return api;
}
