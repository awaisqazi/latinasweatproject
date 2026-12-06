// Studio operations manual client for the pages: the six public RPCs in
// supabase/migrations/20261206150000_studio_ops.sql, the stored run and the
// coordinator's name. Contract: ./README.md ("Client API").
//
// The work is done by api.js (calls, reasons, storage) and, for ?local=1,
// localDriver.js. This file only picks the slug and the client.
//
//   - nothing here throws: a dead network is { ok: false, reason: "network" },
//     a missing config { ok: false, reason: "config" };
//   - ?slug= and ?local=1 work only under `astro dev`: each branch is guarded
//     directly on import.meta.env.DEV, which Vite replaces with `false` in a
//     production build, so the bundler drops the branch and the local driver.

import { supabase as sharedClient } from "../supabaseClient.js";
import { createOpsApi } from "./api.js";
import { createLocalDriver } from "./localDriver.js";

export const DEFAULT_SLUG = "studio";
const SLUG_RE = /^[a-z0-9-]{3,40}$/;
const LOCAL_CONTENT_URL = "/private/ops-manual/content.json";
const LOCAL_ASSIGNMENTS_URL = "/private/ops-manual/assignments.json";

function queryParam(name) {
  try {
    return new URLSearchParams(window.location.search).get(name);
  } catch {
    return null;
  }
}

function browserStorage() {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

/** "studio"; under astro dev only, ?slug=studio-dev picks another. */
export function opsSlug() {
  if (import.meta.env.DEV) {
    // Local preview keeps its own slug, so its storage keys never collide with
    // the real ones: a practice run must not show up as a real run later.
    if (localMode()) return "local-preview";
    const asked = queryParam("slug");
    if (asked && SLUG_RE.test(asked)) return asked;
  }
  return DEFAULT_SLUG;
}

/** true under astro dev with ?local=1 (always false in a production build). */
export function localMode() {
  if (import.meta.env.DEV) {
    return queryParam("local") === "1";
  }
  return false;
}

async function loadLocalContent() {
  if (import.meta.env.DEV) {
    try {
      const res = await fetch(`${LOCAL_CONTENT_URL}?t=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) return null;
      return JSON.parse(await res.text());
    } catch {
      return null;
    }
  }
  return null;
}

async function loadLocalAssignments() {
  if (import.meta.env.DEV) {
    try {
      const res = await fetch(`${LOCAL_ASSIGNMENTS_URL}?t=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) return null;
      return JSON.parse(await res.text());
    } catch {
      return null;
    }
  }
  return null;
}

let api = null;
let driver = null;

/**
 * Under astro dev with ?local=1, the local driver (one per page), which also
 * answers the dashboard and kiosk RPCs; null otherwise and always null in a
 * production build. The dashboard can pass it where it would pass the
 * Supabase client to the src/lib/dashboard/studioOps.js assignment calls.
 */
export function localDriverClient() {
  if (import.meta.env.DEV) {
    if (localMode()) {
      driver ||= createLocalDriver({
        loadContent: loadLocalContent,
        loadAssignments: loadLocalAssignments,
        storage: browserStorage(),
        // One invented task for Test Beto M. only, so the preview shows a person's task.
        practice: true,
      });
      return driver;
    }
  }
  return null;
}

function getApi() {
  if (api) return api;
  let db = sharedClient || null;
  if (import.meta.env.DEV) {
    if (localMode()) db = localDriverClient();
  }
  api = createOpsApi({ db, slug: opsSlug(), storage: browserStorage() });
  return api;
}

/* One function per RPC. Shapes: api.js and the README.
   startRun({ name, parts, punchId }); saveRun and submitRun take
   { ticks, parts, handoffNote, staffNote, skipNote }. */
export const fetchManual = () => getApi().fetchManual();
export const fetchBoard = () => getApi().fetchBoard();
export const startRun = (opts) => getApi().startRun(opts);
export const saveRun = (opts) => getApi().saveRun(opts);
export const resumeRun = (opts) => getApi().resumeRun(opts);
export const resumeLinked = (punchId) => getApi().resumeLinked(punchId);
export const submitRun = (opts) => getApi().submitRun(opts);

/* Stored run ({ run_id, token, shift_date, started_at, punch_id }), the linked
   runs this device started ({ run_id, token, started_at } by punch id), the
   typed name, and who this phone remembers ({ name, at }). */
export const storedRun = () => getApi().storedRun();
export const clearRun = () => getApi().clearRun();
export const punchRun = (punchId) => getApi().punchRun(punchId);
export const savedName = () => getApi().savedName();
export const saveName = (name) => getApi().saveName(name);
export const rememberedMe = () => getApi().rememberedMe();
export const rememberMe = (name) => getApi().rememberMe(name);
