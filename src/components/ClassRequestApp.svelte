<!--
  Class request form (/scheduleinterest). Instructors pick the times they
  can teach and put them in order. One request form per schedule plan; the
  studio manager creates it from the Schedule tab in Studio Spaces, for the
  plan's month or a longer term (runs_through). Server contract:
  get_class_request_form and submit_class_request in
  supabase/migrations/20261204120000_class_requests.sql,
  20261206120000_class_requests_no_email.sql and
  20261207120000_class_request_term.sql. The form asks for no email: a
  person is their roster pick, or the name they type when they are not on
  the list. Sending again as the same person replaces their earlier answers.

  Each offered class shows only its day, time and studio. The format and who
  teaches it are for the studio team, so they never show here, and nothing
  is picked ahead of time. Someone who picks their name from the list sees a
  quiet "For reference: when you teach now" note (day, time, studio) beside
  the pick and order steps.

  Rooms: each roster person comes with the rooms they may teach in
  (20261208130000_class_request_rooms.sql). Someone with one room on file
  only sees, counts and picks times in that room, with a quiet line naming
  the room they are seeing; picks kept from before in the other room come
  off their list once, with a plain note. Both rooms, nothing on file, or a
  typed name: every time, with the room switch. "When you teach now" still
  lists every time they teach, either room.

  Props
    client  a supabase-js client. Leave it out to use the site's client; the
            QA harness passes its in-memory stand-in.
    month   "YYYY-MM" to open that month's form. Leave it out to read ?m=
            from the address, else the latest open form.

  Answers are remembered on the device per form (name, picks, order,
  note), so a reload or "Change my answers" starts filled in. A number of
  classes a week saved by the older form is ignored.
-->
<script>
  import { onMount, tick } from "svelte";
  import { supabase as siteClient } from "../lib/supabaseClient.js";
  import {
    NOT_CONFIGURED,
    NOT_SET_UP,
    TIMED_OUT,
    dayAndDate,
    droppedRoomLine,
    fetchOpenForm,
    formRoomsFor,
    groupFormSlots,
    hiddenRoomLine,
    picksInRooms,
    sameTimeListings,
    slotTimeRange,
    slotsTaughtBy,
    submitRequest,
    termLabel,
    termSentence,
  } from "../lib/dashboard/classRequests.js";
  import { monthLabel } from "../lib/dashboard/scheduleBuilder.js";
  import { DOW_FULL, DOW_LABELS, ROOM_SHORT } from "../lib/dashboard/spacesAdmin.js";

  let { client = undefined, month = undefined } = $props();

  const sb = client === undefined ? siteClient : client;
  const STORE = "lsp-class-request";
  const STEPS = ["Who you are", "Pick times", "Put them in order", "Review and send"];
  const ROOMS = [
    { value: "all", label: "All rooms" },
    { value: "La Villita Room", label: "La Villita" },
    { value: "Gage Park Room", label: "Gage Park" },
  ];

  // Loading and form state
  let phase = $state("loading"); // loading | ready | closed | none | error | notsetup | notconfigured
  let loadError = $state("");
  let closedMonth = $state("");
  let form = $state(null);
  let slots = $state([]);
  let people = $state([]);

  // Answer state
  let step = $state(1); // 1..4 | "done"
  let personId = $state("");
  let notOnList = $state(false);
  let typedName = $state("");
  let picks = $state([]);
  let touched = $state(false);
  let notes = $state("");
  let room = $state("all");
  let query = $state("");

  let sending = $state(false);
  let sendError = $state("");
  let pickNotice = $state("");
  let roomNotice = $state(""); // picks that came off because of the room rule, said once
  let done = $state(null); // { result, dropped, sent: [ids], at, restored }
  let live = $state("");
  let showErrors = $state(false);

  let headingEl = $state(null);
  let rootEl = $state(null);
  let panelEl = $state(null);
  let introEl = $state(null);

  // Where the site's fixed header ends on screen (it rises as its campaign
  // bands scroll away), measured, so the sticky day headings and the
  // desktop intro column sit just under it. introFits: the intro column
  // only stays in view when all of it fits on the screen.
  let headTop = $state(0);
  let introFits = $state(false);
  function updateTop() {
    const wrapper = document.getElementById("header-wrapper");
    headTop = wrapper ? Math.max(0, Math.round(wrapper.getBoundingClientRect().bottom)) : 0;
    introFits = !!introEl && introEl.offsetHeight + headTop + 24 <= window.innerHeight;
  }

  // The action bar: in the page flow at the end of each step, floating at
  // the bottom of the screen while that spot is still below the screen.
  // (Sticky positioning does not work here: the site layout clips overflow
  // on html and body.) Driven by scroll and resize events only.
  let floating = $state(false);
  let barLeft = $state(0);
  let barWidth = $state(0);
  function updateBar() {
    const slot = rootEl?.querySelector(".cr-bar-slot");
    if (!slot || !panelEl) {
      floating = false;
      return;
    }
    const r = slot.getBoundingClientRect();
    const p = panelEl.getBoundingClientRect();
    floating = r.bottom > window.innerHeight + 1 && p.top < window.innerHeight - 160;
    barLeft = Math.round(p.left);
    barWidth = Math.round(p.width);
  }

  // Derived
  const slotById = $derived(new Map(slots.map((s) => [s.id, s])));
  const person = $derived(people.find((p) => p.id === personId) || null);
  const displayName = $derived(person ? person.name : typedName.trim().replace(/\s+/g, " "));
  const firstName = $derived(displayName.split(" ")[0] || "");
  // For reference only: the offered times this person teaches today, once
  // they have picked their name from the list. Never picked for them.
  const teachNow = $derived(person ? slotsTaughtBy(slots, person.name).map((id) => slots.find((s) => s.id === id)).filter(Boolean) : []);
  // The times this person may pick (their rooms), and what to say about the rest.
  const view = $derived(formRoomsFor(person, slots));
  const roomLine = $derived(hiddenRoomLine(view));
  const groups = $derived(groupFormSlots(view.slots, { room: view.limited ? "all" : room }));
  const pickSet = $derived(new Set(picks));
  const twins = $derived(sameTimeListings(slots));
  const label = $derived(form ? termLabel(form.month, form.runs_through || null) : "");
  const termText = $derived(form ? termSentence(form.month, form.runs_through || null) : "");
  const nameOk = $derived(!!person || (notOnList && displayName.length >= 2 && displayName.length <= 80));
  const step1Ok = $derived(nameOk);
  const matches = $derived(findPeople(query, people));
  const dayCounts = $derived(countByDay(picks, slotById));

  function storageKey(formId) {
    return `${STORE}:${formId}`;
  }
  function readStore(key) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }
  function writeStore(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Private mode or full storage: the form still works, it just forgets.
    }
  }

  function fold(text) {
    return String(text || "")
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .trim();
  }
  function findPeople(q, list) {
    const needle = fold(q).replace(/\s+/g, " ");
    if (!needle) return [];
    return list
      .filter((p) => {
        const name = fold(p.name);
        return name.startsWith(needle) || name.split(/\s+/).some((w) => w.startsWith(needle)) || name.includes(` ${needle}`);
      })
      .slice(0, 8);
  }
  function countByDay(list, byId) {
    const out = new Map();
    for (const id of list) {
      const s = byId.get(id);
      if (s) out.set(Number(s.day_of_week), (out.get(Number(s.day_of_week)) || 0) + 1);
    }
    return out;
  }
  function slotShort(s) {
    return `${DOW_LABELS[Number(s.day_of_week)]} ${slotTimeRange(s)}`;
  }
  function studio(s) {
    return ROOM_SHORT[s.room] || s.room;
  }
  function studioName(r) {
    return ROOM_SHORT[r] || r;
  }
  // Two offered classes at the same day, time and studio would read the
  // same; they stay apart by number, never by format.
  function twinText(s) {
    const t = twins.get(s.id);
    return t ? `Listing ${t.n} of ${t.of}` : "";
  }
  function slotSpoken(s) {
    const t = twinText(s);
    return `${DOW_FULL[Number(s.day_of_week)]} ${slotTimeRange(s)}, ${studio(s)}${t ? `, ${t.toLowerCase()}` : ""}`;
  }

  /* ---------------------------------------------------------------- *
   * Loading
   * ---------------------------------------------------------------- */

  function wantedMonth() {
    if (month) return month;
    try {
      return new URLSearchParams(window.location.search).get("m") || null;
    } catch {
      return null;
    }
  }

  async function load({ keepStep = false } = {}) {
    phase = "loading";
    loadError = "";
    const res = await fetchOpenForm(sb, wantedMonth());
    if (res.code === NOT_CONFIGURED) {
      phase = "notconfigured";
      return;
    }
    if (res.code === NOT_SET_UP) {
      phase = "notsetup";
      return;
    }
    if (res.error) {
      loadError = res.code === TIMED_OUT ? "The class list is taking too long to load." : "The class list did not load.";
      phase = "error";
      return;
    }
    const data = res.data;
    if (!data.ok) {
      if (data.reason === "closed") {
        closedMonth = monthLabel(data.month) || "";
        phase = "closed";
      } else {
        phase = "none";
      }
      return;
    }
    form = data.form;
    slots = Array.isArray(data.slots) ? data.slots : [];
    people = Array.isArray(data.people) ? data.people : [];
    if (!keepStep) restore();
    else {
      picks = picks.filter((id) => slots.some((s) => s.id === id));
      applyRooms();
    }
    phase = "ready";
  }

  function restore() {
    const me = readStore(`${STORE}:me`) || {};
    const saved = readStore(storageKey(form.id)) || {};
    const offered = new Set(slots.map((s) => s.id));
    const who = saved.personId ?? me.personId ?? "";
    personId = people.some((p) => p.id === who) ? who : "";
    notOnList = !personId && !!(saved.notOnList ?? me.notOnList);
    typedName = saved.typedName ?? me.typedName ?? "";
    // Records saved by the older form also hold an email; it is ignored.
    picks = (Array.isArray(saved.picks) ? saved.picks : []).filter((id) => offered.has(id));
    roomNotice = "";
    applyRooms();
    touched = !!saved.touched && picks.length > 0;
    notes = typeof saved.notes === "string" ? saved.notes : "";
    if (saved.done && Array.isArray(saved.done.sent)) {
      done = { ...saved.done, sent: saved.done.sent.filter((id) => offered.has(id)), restored: true };
      step = "done";
    } else {
      // A reload lands on the step this page entry was showing, when the
      // saved answers still allow it.
      const here = historyStep();
      step = here && here !== "done" ? allowedStep(here) : 1;
    }
    writeHistory(step, "replace");
  }

  /* ---------------------------------------------------------------- *
   * Steps and the browser's Back button: each step is its own history
   * entry (same address), so Back on a phone goes back one step and
   * leaves the page from step 1 as usual.
   * ---------------------------------------------------------------- */

  function historyStep() {
    try {
      const cr = window.history.state?.cr;
      return cr && form && cr.form === form.id ? cr.step : null;
    } catch {
      return null;
    }
  }
  function writeHistory(s, how) {
    if (!form) return;
    try {
      const state = { ...(window.history.state || {}), cr: { form: form.id, step: s } };
      if (how === "push") window.history.pushState(state, "");
      else window.history.replaceState(state, "");
    } catch {
      // History can refuse (sandboxed frames); the buttons still work.
    }
  }
  // The furthest a step can be with the answers as they are now.
  function allowedStep(s) {
    const n = Number(s);
    if (!Number.isInteger(n) || n < 1) return 1;
    if (n >= 2 && !step1Ok) return 1;
    if (n >= 3 && !picks.length) return 2;
    return Math.min(n, 4);
  }
  function onPopState(event) {
    if (phase !== "ready" || !form) return;
    const cr = event.state?.cr;
    if (!cr || cr.form !== form.id) return;
    if (cr.step === "done") {
      if (done) show("done");
      else show(allowedStep(4));
      return;
    }
    // Leaving the done screen by Back reopens the answers, like
    // "Change my answers".
    if (step === "done") done = null;
    const target = allowedStep(cr.step);
    if (target !== Number(cr.step)) writeHistory(target, "replace");
    show(target);
  }

  // Remember everything on this device, per form.
  $effect(() => {
    if (phase !== "ready" || !form) return;
    const snapshot = {
      personId,
      notOnList,
      typedName,
      picks: [...picks],
      touched,
      notes,
      done: done ? { result: done.result, dropped: done.dropped, droppedNames: [...(done.droppedNames || [])], sent: [...done.sent], at: done.at } : null,
    };
    writeStore(storageKey(form.id), snapshot);
    writeStore(`${STORE}:me`, { personId, notOnList, typedName });
  });

  // The tab title carries the month once it is known.
  $effect(() => {
    if (label) document.title = `${label} Teaching Schedule | The Latina Sweat Project`;
  });

  onMount(() => {
    load();
    const onMove = () => {
      updateTop();
      updateBar();
    };
    window.addEventListener("scroll", onMove, { passive: true });
    window.addEventListener("resize", onMove);
    window.addEventListener("popstate", onPopState);
    // Steps scroll to their own heading, so the browser should not also
    // put back an old scroll position when Back changes the step.
    let restoration = null;
    try {
      restoration = window.history.scrollRestoration;
      window.history.scrollRestoration = "manual";
    } catch {
      restoration = null;
    }
    const wrapper = document.getElementById("header-wrapper");
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(onMove) : null;
    if (ro && wrapper) ro.observe(wrapper);
    onMove();
    return () => {
      window.removeEventListener("scroll", onMove);
      window.removeEventListener("resize", onMove);
      window.removeEventListener("popstate", onPopState);
      ro?.disconnect();
      try {
        if (restoration) window.history.scrollRestoration = restoration;
      } catch {
        // ignore
      }
    };
  });

  $effect(() => {
    // Re-measure whenever the content under the bar changes.
    void [step, phase, picks.length, room, notOnList, personId, sendError, pickNotice, roomNotice, form?.message];
    tick().then(() => {
      updateTop();
      updateBar();
    });
  });

  /* ---------------------------------------------------------------- *
   * Steps
   * ---------------------------------------------------------------- */

  // Forward one step (or to the done screen): a new history entry.
  function goTo(next) {
    writeHistory(next, "push");
    return show(next);
  }

  // Back to an earlier step: through the browser's history when the
  // entries behind this one are the steps in between, so the phone's Back
  // button and the page's Back button stay in step.
  function goBack(target) {
    const k = typeof step === "number" ? step - target : 0;
    if (k > 0 && historyStep() === step) {
      try {
        window.history.go(-k);
        return;
      } catch {
        // fall through
      }
    }
    writeHistory(target, "replace");
    show(target);
  }

  async function show(next) {
    sendError = "";
    step = next;
    await tick();
    // Land on the new step's heading, just under the site header.
    const top = panelEl?.getBoundingClientRect().top ?? 0;
    const header = document.getElementById("header-wrapper")?.getBoundingClientRect().bottom ?? 0;
    const y = window.scrollY + top - Math.max(16, header + 12);
    if (Math.abs(window.scrollY - y) > 8) window.scrollTo({ top: Math.max(0, y), behavior: "auto" });
    headingEl?.focus({ preventScroll: true });
    updateBar();
  }

  // On a phone the keyboard covers half the screen: bring the field (and
  // the names under it) up to just below the site header.
  function liftOnPhone(event) {
    if (window.innerWidth >= 768) return;
    const el = event.currentTarget;
    setTimeout(() => {
      const y = window.scrollY + el.getBoundingClientRect().top - 150;
      if (Math.abs(window.scrollY - y) > 40) window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
    }, 250);
  }

  // The name list goes away once a name is chosen, so focus moves on to
  // the Next button instead of falling to the page (the phone keyboard
  // goes down).
  // Picks in a room this person is not shown come off, and the notice says
  // so once (cleared by the next change to the list).
  function applyRooms() {
    const { kept, dropped } = picksInRooms(picks, slotById, view.rooms);
    if (!dropped.length) return;
    picks = kept;
    roomNotice = droppedRoomLine(dropped);
  }

  function choosePerson(p, event) {
    personId = p.id;
    notOnList = false;
    query = "";
    roomNotice = "";
    applyRooms();
    const byKeyboard = event?.detail === 0;
    tick().then(() => {
      rootEl?.querySelector(".cr-bar .cr-primary")?.focus({ preventScroll: !byKeyboard });
    });
  }
  function changePerson() {
    personId = "";
    roomNotice = "";
    query = "";
    tick().then(() => document.getElementById("cr-find")?.focus());
  }
  function notListed() {
    personId = "";
    roomNotice = "";
    notOnList = true;
    if (!typedName && query) typedName = query;
    query = "";
    tick().then(() => document.getElementById("cr-typed-name")?.focus());
  }

  function enterToNext(e) {
    if (e.key === "Enter" && !e.isComposing) {
      e.preventDefault();
      fromStep1();
    }
  }

  function fromStep1() {
    showErrors = true;
    if (!step1Ok) return;
    showErrors = false;
    goTo(2);
  }

  function toggle(id) {
    touched = true;
    pickNotice = "";
    roomNotice = "";
    picks = pickSet.has(id) ? picks.filter((x) => x !== id) : [...picks, id];
  }

  function move(i, delta) {
    const j = i + delta;
    if (j < 0 || j >= picks.length) return;
    const next = [...picks];
    [next[i], next[j]] = [next[j], next[i]];
    picks = next;
    touched = true;
    roomNotice = "";
    const s = slotById.get(next[j]);
    live = s ? `${slotSpoken(s)} is now number ${j + 1}.` : "";
    tick().then(() => {
      const btn = document.querySelector(`[data-rank-row="${next[j]}"] [data-move="${delta < 0 ? "up" : "down"}"]`);
      if (btn && !btn.disabled) btn.focus();
      else document.querySelector(`[data-rank-row="${next[j]}"] [data-move="${delta < 0 ? "down" : "up"}"]`)?.focus();
    });
  }

  function removeAt(i) {
    const id = picks[i];
    const s = slotById.get(id);
    picks = picks.filter((x) => x !== id);
    touched = true;
    roomNotice = "";
    live = s ? `Removed ${slotSpoken(s)}.` : "";
    tick().then(() => {
      const nextId = picks[Math.min(i, picks.length - 1)];
      if (nextId) document.querySelector(`[data-rank-row="${nextId}"] [data-remove]`)?.focus();
      else headingEl?.focus();
    });
  }

  function toStep4() {
    if (!picks.length) return;
    goTo(4);
  }

  async function send() {
    if (sending || !picks.length || !form) return;
    sending = true;
    sendError = "";
    const res = await submitRequest(sb, {
      formId: form.id,
      name: displayName,
      slotIds: picks,
      notes,
      instructorId: person ? person.id : null,
    });
    sending = false;

    if (res.code === "closed") {
      closedMonth = label;
      phase = "closed";
      return;
    }
    if (res.code === "none_open") {
      phase = "none";
      return;
    }
    if (res.code === "slots_unavailable") {
      const before = picks.map((id) => slotById.get(id)).filter(Boolean);
      await load({ keepStep: true });
      const gone = goneFrom(before);
      pickNotice = gone.length
        ? `${gone.length === 1 ? "This time was" : "These times were"} taken off the form while you were choosing: ${gone.join("; ")}. Pick again from what is listed now.`
        : "The times you picked were taken off the form while you were choosing. Pick again from what is listed now.";
      goBack(2);
      return;
    }
    if (res.code === NOT_SET_UP) {
      phase = "notsetup";
      return;
    }
    if (res.error) {
      sendError = res.error;
      return;
    }

    let sent = [...picks];
    let droppedNames = [];
    const dropped = Number(res.data.dropped) || 0;
    if (dropped > 0) {
      // Some picks left the form mid-way: show what was actually kept, and
      // name what was not.
      const before = picks.map((id) => slotById.get(id)).filter(Boolean);
      const again = await fetchOpenForm(sb, form.month);
      if (again.data?.ok) {
        slots = again.data.slots;
        if (Array.isArray(again.data.people)) people = again.data.people;
        const offered = new Set(slots.map((s) => s.id));
        // The server also drops picks outside the person's rooms.
        sent = picksInRooms(sent.filter((id) => offered.has(id)), slotById, view.rooms).kept;
        picks = sent;
        droppedNames = goneFrom(before);
      }
    }
    done = { result: res.data.result, dropped, droppedNames, sent, at: new Date().toISOString(), restored: false };
    goTo("done");
  }

  // "Change my answers": the done screen's entry becomes step 1, so Back
  // from step 2 goes to step 1 and then off the page.
  function changeAnswers() {
    done = null;
    writeHistory(1, "replace");
    goTo(2);
  }

  // Spoken labels ("Monday 6:00 to 7:00 AM, La Villita") of the classes in
  // `before` that the form no longer offers.
  function goneFrom(before) {
    const offered = new Set(slots.map((s) => s.id));
    return before.filter((s) => !offered.has(s.id)).map(slotSpoken);
  }

  function retry() {
    load();
  }

  const stepIndex = $derived(step === "done" ? 5 : Number(step));
</script>

{#snippet teachNowList(short = false)}
  <ul class="mt-2 leading-snug text-off-black {short ? 'space-y-1.5 text-[15px]' : 'space-y-1 text-[16px]'}">
    {#each teachNow as s (s.id)}
      {#if short}
        <li><span class="block whitespace-nowrap tabular-nums">{DOW_LABELS[Number(s.day_of_week)]} {slotTimeRange(s)}</span><span class="block text-[14px] text-[#555]">{studio(s)}</span></li>
      {:else}
        <li><span class="whitespace-nowrap tabular-nums">{DOW_FULL[Number(s.day_of_week)]} {slotTimeRange(s)}</span> <span class="whitespace-nowrap text-[#555]">· {studio(s)}</span></li>
      {/if}
    {/each}
  </ul>
{/snippet}

{#snippet roomNoticeBox()}
  {#if roomNotice}
    <p class="mt-4 rounded-xl bg-[#fff6e5] px-4 py-3 text-[15px] leading-relaxed text-[#5c4300]" role="status" data-room-notice>{roomNotice}</p>
  {/if}
{/snippet}

{#snippet teachNowFold()}
  {#if teachNow.length}
    <details class="cr-now mt-4 lg:hidden" data-teach-now="fold">
      <summary class="cr-focus flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg text-[16px] font-semibold text-off-black">
        <svg viewBox="0 0 16 16" class="cr-now-caret h-4 w-4 shrink-0 text-[#7a6553] transition-transform" aria-hidden="true"><path d="M6 3.5l4.5 4.5L6 12.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
        When you teach now ({teachNow.length})
      </summary>
      <div class="pb-1 pl-6">
        <p class="text-[15px] text-[#555]">For reference only.</p>
        {@render teachNowList()}
      </div>
    </details>
  {/if}
{/snippet}

<div class="cr" data-class-request-form bind:this={rootEl} style="--cr-top:{headTop}px">
  <div class="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-x-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:px-8">
    <!-- Intro: on large screens it stays in view beside the form (when all
         of it fits on the screen), just under the site header -->
    <header bind:this={introEl} class="cr-intro px-5 pb-7 pt-1 sm:px-8 sm:pb-8 lg:self-start lg:px-0 lg:pt-10" class:cr-intro-stuck={introFits}>
      <p class="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#7a6553]">Instructor scheduling</p>
      <h1 class="cr-title mt-2 text-balance font-extrabold leading-[1.05] tracking-tight text-off-black">
        {#if phase === "ready" && label}
          {label} Teaching Schedule
        {:else if phase === "closed" && closedMonth}
          {closedMonth} Teaching Schedule
        {:else}
          Teaching Schedule
        {/if}
      </h1>
      {#if phase === "ready"}
        <!-- On a phone the intro folds away after step 1; the steps need the room. -->
        <div class={step !== 1 ? "hidden lg:block" : ""}>
        <p class="mt-4 max-w-xl text-[17px] leading-relaxed text-off-black sm:mt-5 lg:text-[18px]">
          Pick the times you can teach{termText ? "" : ` in ${label}`} and put them in order, most wanted first. It takes about two minutes.
        </p>
        {#if termText}
          <p class="mt-3 max-w-xl text-[17px] font-semibold leading-relaxed text-off-black lg:text-[18px]" data-term-note>{termText}</p>
        {/if}
        <p class="mt-3 max-w-xl text-[15px] leading-relaxed text-[#555]">
          Picking a time is a request, not a booking. The chief of staff builds the schedule from everyone's answers and confirms with you.
        </p>
        {#if form?.closes_on}
          <p class="mt-4 text-[15px] font-semibold text-off-black">Please answer by {dayAndDate(form.closes_on)}.</p>
        {/if}
        {#if form?.message}
          <figure class="mt-6 max-w-xl lg:mt-8">
            <figcaption class="text-[13px] font-semibold uppercase tracking-[0.12em] text-[#7a6553]">From the studio</figcaption>
            <blockquote class="mt-2 whitespace-pre-line text-[16px] leading-relaxed text-off-black">{form.message}</blockquote>
          </figure>
        {/if}
        </div>

        <ol class="mt-10 hidden space-y-1 lg:block" aria-label="Steps">
          {#each STEPS as name, i (name)}
            {@const n = i + 1}
            <li>
              <button
                type="button"
                class="cr-focus flex min-h-11 w-full items-center gap-4 rounded-lg px-2 text-left text-[15px] transition disabled:cursor-default {n === stepIndex ? 'font-bold text-off-black' : n < stepIndex ? 'text-off-black hover:bg-black/[0.04]' : 'text-[#8a8a8a]'}"
                disabled={n >= stepIndex || step === "done" || (n > 1 && !step1Ok)}
                aria-current={n === stepIndex ? "step" : undefined}
                onclick={() => goBack(n)}
              >
                <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[13px] font-bold tabular-nums {n === stepIndex ? 'bg-off-black text-white' : n < stepIndex ? 'bg-[#e9e0d4] text-off-black' : 'border border-black/15 text-[#8a8a8a]'}">
                  {#if n < stepIndex}
                    <svg viewBox="0 0 16 16" class="h-3.5 w-3.5" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
                  {:else}
                    {n}
                  {/if}
                </span>
                {name}
              </button>
            </li>
          {/each}
        </ol>

      {:else if phase === "loading"}
        <p class="mt-5 max-w-xl text-[17px] leading-relaxed text-[#4a4a4a]">Pick the times you can teach and put them in order.</p>
      {/if}
    </header>

    <!-- The form -->
    <section bind:this={panelEl} class="cr-panel bg-white lg:mt-10 lg:self-start lg:rounded-2xl lg:shadow-[0_1px_2px_rgb(30_30_30/0.06),0_12px_40px_-20px_rgb(30_30_30/0.25)]" aria-busy={phase === "loading"}>
      {#if phase === "loading"}
        <div class="px-5 py-8 sm:px-8" aria-label="Loading the classes">
          <div class="h-4 w-28 animate-pulse rounded bg-black/[0.06]"></div>
          <div class="mt-4 h-7 w-56 animate-pulse rounded bg-black/[0.07]"></div>
          <div class="mt-8 space-y-3">
            {#each [0, 1, 2, 3] as i (i)}
              <div class="h-14 animate-pulse rounded-xl bg-black/[0.05]"></div>
            {/each}
          </div>
          <p class="sr-only">Loading the classes.</p>
        </div>
      {:else if phase === "none" || phase === "notsetup"}
        <div class="px-5 py-12 sm:px-8 sm:py-16">
          <h2 class="text-2xl font-bold text-off-black">No request form is open right now</h2>
          <p class="mt-3 max-w-md text-[16px] leading-relaxed text-[#4a4a4a]">
            When the next month's schedule is ready for requests, the chief of staff shares the link in the team group chat. Check back then.
          </p>
        </div>
      {:else if phase === "closed"}
        <div class="px-5 py-12 sm:px-8 sm:py-16">
          <h2 class="text-2xl font-bold text-off-black">The {closedMonth || "request"} form is closed</h2>
          <p class="mt-3 max-w-md text-[16px] leading-relaxed text-[#4a4a4a]">
            It is not taking answers any more. If something changed for you, message the chief of staff directly.
          </p>
        </div>
      {:else if phase === "error"}
        <div class="px-5 py-12 sm:px-8 sm:py-16" role="alert">
          <h2 class="text-2xl font-bold text-off-black">{loadError}</h2>
          <p class="mt-3 max-w-md text-[16px] leading-relaxed text-[#4a4a4a]">Check your connection, then try again.</p>
          <button type="button" class="cr-focus cr-primary mt-6" onclick={retry}>Try again</button>
        </div>
      {:else if phase === "notconfigured"}
        <div class="px-5 py-12 sm:px-8 sm:py-16" role="alert">
          <h2 class="text-2xl font-bold text-off-black">This form is not connected yet</h2>
          <p class="mt-3 max-w-md text-[16px] leading-relaxed text-[#4a4a4a]">The page cannot reach the studio database. Please message the chief of staff.</p>
        </div>
      {:else if step === "done" && done}
        <!-- Done -->
        <div class="px-5 pb-10 pt-8 sm:px-8 sm:pt-10">
          <h2 bind:this={headingEl} tabindex="-1" class="cr-heading text-[1.75rem] font-bold leading-tight text-off-black">
            {#if done.restored}
              Your answers are in
            {:else if done.result === "updated"}
              Your answers were updated
            {:else}
              Thank you{firstName ? `, ${firstName}` : ""}
            {/if}
          </h2>
          <p class="mt-3 text-[16px] leading-relaxed text-[#4a4a4a]">
            {#if done.restored}
              You sent these from this device{done.at ? ` on ${new Date(done.at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}` : ""}.
            {:else if done.result === "updated"}
              Your new answers replaced the ones you sent before.
            {:else}
              Your answers are in.
            {/if}
            The chief of staff builds the {label} schedule from everyone's answers and confirms with you.
          </p>

          {#if done.dropped > 0 && !done.restored}
            {@const names = done.droppedNames || []}
            <div class="mt-5 rounded-xl bg-[#fff6e5] px-4 py-3 text-[15px] leading-relaxed text-[#5c4300]">
              {#if names.length === 1}
                <p><span class="font-semibold">{names[0]}</span> was taken off the form while you were choosing, so it is not included.</p>
              {:else if names.length > 1}
                <p>These times were taken off the form while you were choosing, so they are not included:</p>
                <ul class="mt-1">
                  {#each names as n (n)}
                    <li class="font-semibold">{n}</li>
                  {/each}
                </ul>
              {:else}
                <p>{done.dropped === 1 ? "One time you picked was" : `${done.dropped} times you picked were`} taken off the form while you were choosing, so {done.dropped === 1 ? "it is" : "they are"} not included.</p>
              {/if}
            </div>
          {/if}

          <h3 class="mt-8 text-[13px] font-semibold uppercase tracking-[0.12em] text-[#7a6553]">What you sent</h3>
          <ol class="mt-3 divide-y divide-black/[0.07] border-y border-black/[0.07]">
            {#each done.sent as id, i (id)}
              {@const s = slotById.get(id)}
              {#if s}
                <li class="flex items-baseline gap-4 py-3">
                  <span class="w-6 shrink-0 text-right text-[15px] font-bold tabular-nums text-off-black">{i + 1}</span>
                  <span class="min-w-0">
                    <span class="block text-[16px] font-semibold text-off-black">{DOW_FULL[s.day_of_week]} {slotTimeRange(s)}</span>
                    <span class="block text-[15px] text-[#555]">{studio(s)}{#if twinText(s)}<span class="whitespace-nowrap">{" · "}{twinText(s)}</span>{/if}</span>
                  </span>
                </li>
              {/if}
            {/each}
          </ol>
          <dl class="mt-5 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-[15px]">
            <dt class="text-[#555]">Name</dt>
            <dd class="font-medium text-off-black">{displayName}</dd>
            {#if termText}
              <dt class="text-[#555]">Schedule</dt>
              <dd class="font-medium text-off-black">{label}</dd>
            {/if}
          </dl>

          <button type="button" class="cr-focus cr-secondary mt-8 w-full sm:w-auto" onclick={changeAnswers}>Change my answers</button>
          <p class="mt-3 text-[14px] text-[#666]">Sending again replaces these answers.</p>
        </div>
      {:else}
        <!-- Steps 1 to 4: who you are, pick times, put them in order, review and send -->
        {@const side = (step === 2 || step === 3) && teachNow.length > 0}
        <div class="px-5 pt-7 sm:px-8 sm:pt-9 {side ? 'lg:flex lg:items-start lg:justify-between lg:gap-6' : ''}">
          <div class="min-w-0">
            <p class="text-[13px] font-semibold uppercase tracking-[0.12em] text-[#7a6553]">Step {step} of 4</p>
            <h2 bind:this={headingEl} tabindex="-1" class="cr-heading mt-1.5 text-[1.6rem] font-bold leading-tight text-off-black sm:text-[1.75rem]">
              {#if step === 1}Who are you?{:else if step === 2}Tap the times you want{:else if step === 3}Put them in order{:else}Review and send{/if}
            </h2>
          </div>
          {#if side}
            <!-- Laptops: a quiet note in the corner of the pick and order steps. Phones get the fold below. -->
            <aside class="hidden w-[15rem] shrink-0 rounded-xl bg-[#f6f1ea] px-4 py-3 lg:block" aria-labelledby="cr-now-side-title" data-teach-now="side">
              <h3 id="cr-now-side-title" class="text-[12px] font-semibold uppercase leading-snug tracking-[0.1em] text-[#7a6553]">For reference: when you teach now</h3>
              {@render teachNowList(true)}
            </aside>
          {/if}
        </div>

        {#if step === 1}
          <div class="px-5 pb-6 pt-5 sm:px-8">
            {#if person}
              <div class="flex items-center justify-between gap-4 rounded-xl bg-[#f6f1ea] px-4 py-3">
                <div class="min-w-0">
                  <p class="text-[13px] text-[#666]">You are</p>
                  <p class="truncate text-[17px] font-semibold text-off-black">{person.name}</p>
                </div>
                <button type="button" class="cr-focus cr-link shrink-0" onclick={changePerson}>Change</button>
              </div>
            {:else if notOnList}
              <label for="cr-typed-name" class="block text-[15px] font-semibold text-off-black">Your full name</label>
              <input
                id="cr-typed-name"
                class="cr-input mt-2"
                type="text"
                autocomplete="name"
                maxlength="80"
                bind:value={typedName}
                onkeydown={enterToNext}
                aria-invalid={showErrors && !nameOk}
                aria-describedby="cr-name-hint"
              />
              {#if showErrors && !nameOk}
                <p class="mt-2 text-[14px] text-[#b42318]">Type your full name.</p>
              {/if}
              <button type="button" class="cr-focus cr-link mt-3" onclick={() => { notOnList = false; tick().then(() => document.getElementById("cr-find")?.focus()); }}>
                Find my name on the list instead
              </button>
            {:else}
              <label for="cr-find" class="block text-[15px] font-semibold text-off-black">Find your name</label>
              <input
                id="cr-find"
                class="cr-input mt-2"
                type="search"
                autocomplete="off"
                placeholder="Start typing your first or last name"
                bind:value={query}
                onfocus={liftOnPhone}
                aria-controls="cr-matches"
                aria-describedby={showErrors && !nameOk ? "cr-find-error cr-name-hint" : "cr-name-hint"}
              />
              {#if showErrors && !nameOk}
                <p id="cr-find-error" class="mt-2 text-[14px] text-[#b42318]">Pick your name, or tap "I'm not on the list".</p>
              {/if}
              <ul id="cr-matches" class="mt-2" aria-label="Matching names">
                {#each matches as p (p.id)}
                  <li>
                    <button type="button" class="cr-focus flex min-h-12 w-full items-center justify-between gap-3 rounded-lg px-3 text-left text-[16px] text-off-black hover:bg-[#f6f1ea]" onclick={(e) => choosePerson(p, e)}>
                      <span class="truncate">{p.name}</span>
                      <span class="shrink-0 text-[14px] font-medium text-[#7a6553]">This is me</span>
                    </button>
                  </li>
                {/each}
              </ul>
              {#if query.trim() && !matches.length}
                <p class="mt-2 px-3 text-[15px] text-[#555]">No one on the list matches "{query.trim()}".</p>
              {/if}
              <button type="button" class="cr-focus cr-link mt-3" onclick={notListed}>I'm not on the list</button>
            {/if}

            <p id="cr-name-hint" class="mt-5 text-[14px] leading-snug text-[#666]">Sending the form again replaces your earlier answers.</p>
          </div>
          <div class="cr-bar-slot"><div class="cr-bar" class:cr-floating={floating} style="--bar-left:{barLeft}px;--bar-width:{barWidth}px">
            <span class="cr-bar-text text-[15px] text-[#555]">{view.slots.length} {view.slots.length === 1 ? "time" : "times"} to choose from</span>
            <button type="button" class="cr-focus cr-primary ml-auto" onclick={fromStep1}>Next</button>
          </div></div>
        {:else if step === 2}
          <div class="px-5 pt-3 sm:px-8">
            <p class="text-[16px] leading-relaxed text-[#4a4a4a]">
              Tap a time to add or remove it. The order you tap in is your first draft of the ranking.
            </p>
            {#if roomLine}
              <p class="mt-3 text-[15px] leading-relaxed text-[#555]" data-room-line>{roomLine}</p>
            {/if}
            {@render teachNowFold()}
            {#if pickNotice}
              <p class="mt-4 rounded-xl bg-[#fff6e5] px-4 py-3 text-[15px] leading-relaxed text-[#5c4300]" role="alert">{pickNotice}</p>
            {/if}
            {@render roomNoticeBox()}
            {#if !view.limited}
              <div class="mt-5 grid grid-cols-3 rounded-xl bg-[#f3eee7] p-1" role="group" aria-label="Show rooms">
                {#each ROOMS as r (r.value)}
                  <button
                    type="button"
                    class="cr-focus min-h-11 rounded-lg px-2 text-[15px] font-semibold transition {room === r.value ? 'bg-white text-off-black shadow-[0_1px_2px_rgb(30_30_30/0.12)]' : 'text-[#5a5a5a] hover:text-off-black'}"
                    aria-pressed={room === r.value}
                    onclick={() => (room = r.value)}
                  >
                    {r.label}
                  </button>
                {/each}
              </div>
            {/if}
          </div>

          <div class="pb-4 pt-2">
            {#each groups as g (g.day)}
              <section class="mt-3" aria-labelledby="cr-day-{g.day}">
                <!-- Stays under the site header while this day's classes scroll by -->
                <div class="cr-day flex items-baseline justify-between gap-3 px-5 pb-2 pt-2 sm:px-8">
                  <h3 id="cr-day-{g.day}" class="text-[17px] font-bold text-off-black">{g.label}</h3>
                  {#if dayCounts.get(g.day)}
                    <span class="shrink-0 text-[14px] text-[#555]">{dayCounts.get(g.day)} picked</span>
                  {/if}
                </div>
                <ul class="border-y border-black/[0.07]">
                  {#each g.slots as s (s.id)}
                    {@const on = pickSet.has(s.id)}
                    <li class="border-b border-black/[0.07] last:border-b-0">
                      <button
                        type="button"
                        class="cr-focus-inset flex min-h-[64px] w-full items-center gap-4 px-5 py-3 text-left transition sm:px-8 {on ? 'bg-[#f6f1ea]' : 'bg-white hover:bg-[#faf7f3]'}"
                        aria-pressed={on}
                        aria-label={slotSpoken(s)}
                        onclick={() => toggle(s.id)}
                      >
                        <span class="min-w-0 flex-1">
                          <span class="block text-[16px] font-semibold tabular-nums text-off-black">{slotTimeRange(s)}</span>
                          <span class="mt-0.5 block text-[15px] leading-snug text-[#555]">{studio(s)}{#if twinText(s)}<span class="whitespace-nowrap">{" · "}{twinText(s)}</span>{/if}</span>
                        </span>
                        <span
                          class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition {on ? 'bg-off-black text-white' : 'border-[1.5px] border-black/25 text-transparent'}"
                          aria-hidden="true"
                        >
                          <svg viewBox="0 0 16 16" class="h-4 w-4"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
                        </span>
                      </button>
                    </li>
                  {/each}
                </ul>
              </section>
            {:else}
              <p class="px-5 py-8 text-[16px] text-[#555] sm:px-8">
                {view.limited ? `There are no ${view.rooms.map(studioName).join(" or ")} times on this form.` : "No times in this room on the form."}
              </p>
            {/each}
          </div>
          <div class="cr-bar-slot"><div class="cr-bar" class:cr-floating={floating} style="--bar-left:{barLeft}px;--bar-width:{barWidth}px">
            <button type="button" class="cr-focus cr-link" onclick={() => goBack(1)}>Back</button>
            <span class="cr-bar-text text-right text-[15px] font-semibold tabular-nums text-off-black" aria-live="polite">{picks.length ? `${picks.length} picked` : "Pick at least one time"}</span>
            <button type="button" class="cr-focus cr-primary ml-auto" disabled={!picks.length} onclick={() => goTo(3)}>Next</button>
          </div></div>
        {:else if step === 3}
          <div class="px-5 pt-3 sm:px-8">
            <p class="text-[16px] leading-relaxed text-[#4a4a4a]">Most wanted on top. Use the arrows to move a time up or down, or take it off your list.</p>
            {@render roomNoticeBox()}
            {@render teachNowFold()}
          </div>
          {#if picks.length}
            <ol class="mt-5 border-y border-black/[0.07]" aria-label="Your picks, most wanted first">
              {#each picks as id, i (id)}
                {@const s = slotById.get(id)}
                {#if s}
                  <!-- With very large text the arrows move under the class instead of off the edge -->
                  <li class="flex flex-wrap items-center justify-end gap-x-3 gap-y-1 border-b border-black/[0.07] py-2.5 pl-5 pr-3 last:border-b-0 sm:gap-x-4 sm:pl-8 sm:pr-6" data-rank-row={id}>
                    <span class="flex min-w-0 flex-[1_1_6rem] items-center gap-3 sm:gap-4">
                      <span class="w-7 shrink-0 text-right text-[22px] font-bold tabular-nums leading-none text-off-black" aria-hidden="true">{i + 1}</span>
                      <span class="min-w-0 flex-1">
                        <span class="block text-[16px] font-semibold leading-snug text-off-black">{slotShort(s)}</span>
                        <span class="block text-[15px] leading-snug text-[#555]">{studio(s)}{#if twinText(s)}<span class="whitespace-nowrap">{" · "}{twinText(s)}</span>{/if}</span>
                      </span>
                    </span>
                    <span class="flex shrink-0 items-center">
                      <button type="button" class="cr-focus cr-icon" data-move="up" disabled={i === 0} aria-label="Move {slotSpoken(s)} up" onclick={() => move(i, -1)}>
                        <svg viewBox="0 0 20 20" class="h-5 w-5" aria-hidden="true"><path d="M5 12.5l5-5 5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
                      </button>
                      <button type="button" class="cr-focus cr-icon" data-move="down" disabled={i === picks.length - 1} aria-label="Move {slotSpoken(s)} down" onclick={() => move(i, 1)}>
                        <svg viewBox="0 0 20 20" class="h-5 w-5" aria-hidden="true"><path d="M5 7.5l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
                      </button>
                      <button type="button" class="cr-focus cr-icon" data-remove aria-label="Remove {slotSpoken(s)}" onclick={() => removeAt(i)}>
                        <svg viewBox="0 0 20 20" class="h-[18px] w-[18px]" aria-hidden="true"><path d="M6 6l8 8M14 6l-8 8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" /></svg>
                      </button>
                    </span>
                  </li>
                {/if}
              {/each}
            </ol>
          {:else}
            <div class="px-5 py-8 sm:px-8">
              <p class="text-[16px] text-[#555]">Your list is empty.</p>
              <button type="button" class="cr-focus cr-secondary mt-4" onclick={() => goBack(2)}>Pick times</button>
            </div>
          {/if}
          <p class="sr-only" aria-live="polite">{live}</p>
          <div class="cr-bar-slot mt-6"><div class="cr-bar" class:cr-floating={floating} style="--bar-left:{barLeft}px;--bar-width:{barWidth}px">
            <button type="button" class="cr-focus cr-link" onclick={() => goBack(2)}>Back</button>
            {#if !picks.length}
              <span class="cr-bar-text text-right text-[15px] font-semibold text-off-black">Pick at least one time</span>
            {/if}
            <button type="button" class="cr-focus cr-primary ml-auto" disabled={!picks.length} onclick={toStep4}>Next</button>
          </div></div>
        {:else if step === 4}
          <div class="px-5 pb-6 pt-3 sm:px-8">
            {#if termText}
              <p class="text-[17px] font-semibold leading-relaxed text-off-black" data-term-note>{termText}</p>
            {/if}
            <p class="text-[16px] leading-relaxed text-[#4a4a4a] {termText ? 'mt-2' : ''}">You picked {picks.length} {picks.length === 1 ? "time" : "times"}. Check the order, add a note if you like, then send.</p>
            {@render roomNoticeBox()}

            <h3 class="mt-6 text-[13px] font-semibold uppercase tracking-[0.12em] text-[#7a6553]">Your order</h3>
            <ol class="mt-2 space-y-1.5 text-[16px]">
              {#each picks as id, i (id)}
                {@const s = slotById.get(id)}
                {#if s}
                  <li class="flex gap-3">
                    <span class="w-6 shrink-0 text-right font-bold tabular-nums text-off-black">{i + 1}</span>
                    <span class="min-w-0 text-off-black">{slotShort(s)} <span class="whitespace-nowrap text-[#555]">· {studio(s)}</span>{#if twinText(s)} <span class="whitespace-nowrap text-[#555]">· {twinText(s)}</span>{/if}</span>
                  </li>
                {/if}
              {/each}
            </ol>
            <button type="button" class="cr-focus cr-link mt-2" onclick={() => goBack(3)}>Change the order</button>

            <label for="cr-notes" class="mt-6 block text-[16px] font-semibold text-off-black">
              Anything the chief of staff should know? <span class="font-normal text-[#666]">Optional</span>
            </label>
            <textarea
              id="cr-notes"
              class="cr-input mt-2 min-h-28 resize-y py-3"
              maxlength="500"
              rows="3"
              placeholder="Weeks you are away, times that are hard"
              bind:value={notes}
            ></textarea>
            <p class="mt-1 text-right text-[13px] tabular-nums text-[#777]">{notes.length} of 500</p>

            {#if sendError}
              <p class="mt-6 rounded-xl bg-[#fdecea] px-4 py-3 text-[15px] leading-relaxed text-[#8a1c12]" role="alert">{sendError}</p>
            {/if}
          </div>
          <div class="cr-bar-slot"><div class="cr-bar" class:cr-floating={floating} style="--bar-left:{barLeft}px;--bar-width:{barWidth}px">
            <button type="button" class="cr-focus cr-link" onclick={() => goBack(3)}>Back</button>
            <button type="button" class="cr-focus cr-primary ml-auto" disabled={sending} onclick={send}>
              {sending ? "Sending..." : sendError ? "Try again" : "Send my answers"}
            </button>
          </div></div>
        {/if}
      {/if}
    </section>
  </div>
</div>

<style>
  /* The site layout puts overflow-x: hidden on both html and body, which
     makes body a scroll container that never scrolls, so position: sticky
     never sticks. On this page clip instead (same look, no scroll
     container) so the day headings and the desktop intro stay in view. */
  :global(html:has([data-class-request-form]) body) {
    overflow-x: clip;
  }
  /* The headline grows with the reader's text size but never past the
     screen width, and wraps in balanced lines. */
  .cr-title {
    font-size: min(2rem, 10vw);
    overflow-wrap: break-word;
  }
  @media (min-width: 640px) {
    .cr-title {
      font-size: min(3rem, 7.5vw);
    }
  }
  @media (min-width: 1024px) {
    .cr-title {
      font-size: min(3.4rem, 5.2vw);
    }
    .cr-intro-stuck {
      position: sticky;
      top: var(--cr-top, 0px);
    }
  }
  /* Day headings on "Tap the classes you want": opaque, just under the
     site header, with the hairline that sits above the day's first class. */
  .cr :global(.cr-day) {
    position: sticky;
    top: var(--cr-top, 0px);
    z-index: 10;
    background: #fff;
    box-shadow: 0 1px 0 rgb(30 30 30 / 0.07);
  }
  /* "When you teach now" on a phone: the caret turns when it opens. */
  .cr :global(.cr-now summary::-webkit-details-marker) {
    display: none;
  }
  .cr :global(.cr-now[open] .cr-now-caret) {
    transform: rotate(90deg);
  }
  .cr :global(.cr-focus:focus-visible) {
    outline: 2.5px solid #1e1e1e;
    outline-offset: 2px;
  }
  .cr :global(.cr-focus-inset:focus-visible) {
    outline: 2.5px solid #1e1e1e;
    outline-offset: -3px;
  }
  .cr-heading:focus {
    outline: none;
  }
  .cr :global(.cr-primary) {
    display: inline-flex;
    min-height: 48px;
    align-items: center;
    justify-content: center;
    border-radius: 999px;
    background: #1e1e1e;
    padding: 0 1.75rem;
    font-size: 16px;
    font-weight: 700;
    color: #fff;
    transition: background-color 150ms;
  }
  .cr :global(.cr-primary:hover:not(:disabled)) {
    background: #3a3a3a;
  }
  .cr :global(.cr-primary:disabled) {
    cursor: not-allowed;
    background: #c9c4bd;
  }
  .cr :global(.cr-secondary) {
    display: inline-flex;
    min-height: 48px;
    align-items: center;
    justify-content: center;
    border-radius: 999px;
    border: 1.5px solid #1e1e1e;
    padding: 0 1.5rem;
    font-size: 16px;
    font-weight: 700;
    color: #1e1e1e;
    background: #fff;
  }
  .cr :global(.cr-secondary:hover) {
    background: #f6f1ea;
  }
  .cr :global(.cr-link) {
    display: inline-flex;
    min-height: 44px;
    align-items: center;
    border-radius: 6px;
    padding: 0 0.25rem;
    font-size: 15px;
    font-weight: 600;
    color: #1e1e1e;
    text-decoration: underline;
    text-decoration-color: rgb(30 30 30 / 0.3);
    text-underline-offset: 4px;
  }
  .cr :global(.cr-link:hover) {
    text-decoration-color: #1e1e1e;
  }
  .cr :global(.cr-input) {
    display: block;
    width: 100%;
    min-height: 50px;
    border-radius: 12px;
    border: 1.5px solid rgb(30 30 30 / 0.18);
    background: #fff;
    padding: 0 1rem;
    font-size: 16px;
    color: #1e1e1e;
  }
  .cr :global(.cr-input::placeholder) {
    color: #8a8a8a;
  }
  .cr :global(.cr-input:focus) {
    border-color: #1e1e1e;
    outline: none;
    box-shadow: 0 0 0 3px rgb(181 161 141 / 0.45);
  }
  .cr :global(.cr-input[aria-invalid="true"]) {
    border-color: #b42318;
  }
  .cr :global(.cr-icon) {
    display: inline-flex;
    height: 44px;
    width: 44px;
    align-items: center;
    justify-content: center;
    border-radius: 10px;
    color: #1e1e1e;
  }
  .cr :global(.cr-icon:hover:not(:disabled)) {
    background: #f3eee7;
  }
  .cr :global(.cr-icon:disabled) {
    color: #cfcac3;
  }
  .cr :global(.cr-bar-slot) {
    min-height: 72px;
  }
  /* Bar text takes the room left over; with very large text the button
     moves to its own line instead of past the screen edge. */
  .cr :global(.cr-bar-text) {
    flex: 1 1 4rem;
    min-width: 0;
  }
  .cr :global(.cr-bar.cr-floating) {
    position: fixed;
    bottom: 0;
    left: var(--bar-left);
    width: var(--bar-width);
    box-shadow: 0 -8px 24px -16px rgb(30 30 30 / 0.35);
    border-radius: 0;
  }
  .cr :global(.cr-bar) {
    position: relative;
    z-index: 40;
    min-height: 72px;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 1rem;
    border-top: 1px solid rgb(30 30 30 / 0.08);
    background: #fff;
    padding: 0.75rem 1.25rem calc(0.75rem + env(safe-area-inset-bottom));
  }
  @media (min-width: 640px) {
    .cr :global(.cr-bar) {
      padding-left: 2rem;
      padding-right: 2rem;
    }
  }
  @media (min-width: 1024px) {
    .cr :global(.cr-bar) {
      border-bottom-left-radius: 1rem;
      border-bottom-right-radius: 1rem;
    }
  }
</style>
