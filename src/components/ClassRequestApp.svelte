<!--
  Class request form (/scheduleinterest). Instructors pick the classes they
  want to teach next month and put them in order. One request form per
  schedule plan; the studio manager creates it from the Schedule tab in
  Studio Spaces. Server contract: get_class_request_form and
  submit_class_request in supabase/migrations/20261204120000_class_requests.sql.

  Props
    client  a supabase-js client. Leave it out to use the site's client; the
            QA harness passes its in-memory stand-in.
    month   "YYYY-MM" to open that month's form. Leave it out to read ?m=
            from the address, else the latest open form.

  Answers are remembered on the device per form (name, email, picks, order,
  how many a week, note), so a reload or "Change my answers" starts filled in.
-->
<script>
  import { onMount, tick } from "svelte";
  import { supabase as siteClient } from "../lib/supabaseClient.js";
  import {
    NOT_CONFIGURED,
    NOT_SET_UP,
    TIMED_OUT,
    dayAndDate,
    fetchOpenForm,
    groupFormSlots,
    slotTimeRange,
    slotsTaughtBy,
    submitRequest,
  } from "../lib/dashboard/classRequests.js";
  import { monthLabel } from "../lib/dashboard/scheduleBuilder.js";
  import { DOW_FULL, DOW_LABELS, ROOM_SHORT } from "../lib/dashboard/spacesAdmin.js";

  let { client = undefined, month = undefined } = $props();

  const sb = client === undefined ? siteClient : client;
  const STORE = "lsp-class-request";
  const STEPS = ["Who you are", "Pick classes", "Put them in order", "Classes a week"];
  const ROOMS = [
    { value: "all", label: "All rooms" },
    { value: "La Villita Room", label: "La Villita" },
    { value: "Gage Park Room", label: "Gage Park" },
  ];
  const WANTED_MIN = 1;
  const WANTED_MAX = 20;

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
  let email = $state("");
  let picks = $state([]);
  let touched = $state(false);
  let wanted = $state(null);
  let notes = $state("");
  let room = $state("all");
  let query = $state("");

  let sending = $state(false);
  let sendError = $state("");
  let pickNotice = $state("");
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
  const yoursNow = $derived(displayName ? slotsTaughtBy(slots, displayName) : []);
  const yoursSet = $derived(new Set(yoursNow));
  const groups = $derived(groupFormSlots(slots, { room }));
  const pickSet = $derived(new Set(picks));
  const label = $derived(form ? monthLabel(form.month) : "");
  const monthName = $derived(label ? label.split(" ")[0] : "");
  const emailOk = $derived(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim()) && email.trim().length <= 160);
  const nameOk = $derived(!!person || (notOnList && displayName.length >= 2 && displayName.length <= 80));
  const step1Ok = $derived(nameOk && emailOk);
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
  // Each offered class says who has it today: "Yours now", "Now: <name>",
  // or "Needs an instructor" when nobody does.
  function hasInstructor(s) {
    return typeof s.instructor === "string" && s.instructor.trim() !== "";
  }
  function slotSpoken(s) {
    return `${DOW_FULL[Number(s.day_of_week)]} ${slotTimeRange(s)}, ${s.class_type}, ${ROOM_SHORT[s.room] || s.room}`;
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
    else picks = picks.filter((id) => slots.some((s) => s.id === id));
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
    email = saved.email ?? me.email ?? "";
    picks = (Array.isArray(saved.picks) ? saved.picks : []).filter((id) => offered.has(id));
    touched = !!saved.touched && picks.length > 0;
    wanted = Number.isInteger(saved.wanted) ? saved.wanted : null;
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
      email,
      picks: [...picks],
      touched,
      wanted,
      notes,
      done: done ? { result: done.result, dropped: done.dropped, droppedNames: [...(done.droppedNames || [])], sent: [...done.sent], at: done.at } : null,
    };
    writeStore(storageKey(form.id), snapshot);
    writeStore(`${STORE}:me`, { personId, notOnList, typedName, email });
  });

  // The tab title carries the month once it is known.
  $effect(() => {
    if (label) document.title = `${label} Teaching Shifts | The Latina Sweat Project`;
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
    void [step, phase, picks.length, room, notOnList, personId, sendError, pickNotice, form?.message];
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
  // the next field instead of falling to the page. A tap with the email
  // already filled in moves to Next, so the phone keyboard stays down.
  function choosePerson(p, event) {
    personId = p.id;
    notOnList = false;
    query = "";
    const byKeyboard = event?.detail === 0;
    tick().then(() => {
      const target = byKeyboard || !emailOk ? document.getElementById("cr-email") : rootEl?.querySelector(".cr-bar .cr-primary");
      target?.focus({ preventScroll: !byKeyboard });
    });
  }
  function changePerson() {
    personId = "";
    query = "";
    tick().then(() => document.getElementById("cr-find")?.focus());
  }
  function notListed() {
    personId = "";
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
    // Classes they teach now start picked, ahead of anything else.
    if (!touched) {
      const rest = picks.filter((id) => !yoursSet.has(id));
      picks = [...yoursNow, ...rest];
    }
    goTo(2);
  }

  function toggle(id) {
    touched = true;
    pickNotice = "";
    picks = pickSet.has(id) ? picks.filter((x) => x !== id) : [...picks, id];
  }

  function move(i, delta) {
    const j = i + delta;
    if (j < 0 || j >= picks.length) return;
    const next = [...picks];
    [next[i], next[j]] = [next[j], next[i]];
    picks = next;
    touched = true;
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
    live = s ? `Removed ${slotSpoken(s)}.` : "";
    tick().then(() => {
      const nextId = picks[Math.min(i, picks.length - 1)];
      if (nextId) document.querySelector(`[data-rank-row="${nextId}"] [data-remove]`)?.focus();
      else headingEl?.focus();
    });
  }

  function toStep4() {
    if (!picks.length) return;
    if (wanted == null) {
      const guess = yoursNow.length ? yoursNow.length : Math.min(2, picks.length);
      wanted = Math.max(WANTED_MIN, Math.min(WANTED_MAX, guess));
    }
    goTo(4);
  }

  function bump(delta) {
    const base = wanted ?? 1;
    wanted = Math.max(WANTED_MIN, Math.min(WANTED_MAX, base + delta));
  }

  async function send() {
    if (sending || !picks.length || !form) return;
    sending = true;
    sendError = "";
    const res = await submitRequest(sb, {
      formId: form.id,
      name: displayName,
      email: email.trim(),
      slotIds: picks,
      wantedPerWeek: wanted,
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
        ? `${gone.length === 1 ? "This class was" : "These classes were"} taken off the form while you were choosing: ${gone.join("; ")}. Pick again from what is listed now.`
        : "The classes you picked were taken off the form while you were choosing. Pick again from what is listed now.";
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
        const offered = new Set(slots.map((s) => s.id));
        sent = sent.filter((id) => offered.has(id));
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

  // Spoken labels ("Monday 6:00 to 7:00 AM, Yoga Flow, La Villita") of the
  // classes in `before` that the form no longer offers.
  function goneFrom(before) {
    const offered = new Set(slots.map((s) => s.id));
    return before.filter((s) => !offered.has(s.id)).map(slotSpoken);
  }

  function retry() {
    load();
  }

  const stepIndex = $derived(step === "done" ? 5 : Number(step));
</script>

<div class="cr" data-class-request-form bind:this={rootEl} style="--cr-top:{headTop}px">
  <div class="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-x-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:px-8">
    <!-- Intro: on large screens it stays in view beside the form (when all
         of it fits on the screen), just under the site header -->
    <header bind:this={introEl} class="cr-intro px-5 pb-7 pt-1 sm:px-8 sm:pb-8 lg:self-start lg:px-0 lg:pt-10" class:cr-intro-stuck={introFits}>
      <p class="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#7a6553]">Instructor scheduling</p>
      <h1 class="cr-title mt-2 text-balance font-extrabold leading-[1.05] tracking-tight text-off-black">
        {#if phase === "ready" && label}
          {label} Teaching Shifts
        {:else if phase === "closed" && closedMonth}
          {closedMonth} Teaching Shifts
        {:else}
          Teaching Shifts
        {/if}
      </h1>
      {#if phase === "ready"}
        <!-- On a phone the intro folds away after step 1; the steps need the room. -->
        <div class={step !== 1 ? "hidden lg:block" : ""}>
        <p class="mt-4 max-w-xl text-[17px] leading-relaxed text-off-black sm:mt-5 lg:text-[18px]">
          Pick the {monthName} classes you want to teach and put them in order, most wanted first. It takes about two minutes.
        </p>
        <p class="mt-3 max-w-xl text-[15px] leading-relaxed text-[#555]">
          Picking a class is a request, not a booking. The studio manager builds the schedule from everyone's answers and confirms with you.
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
        <p class="mt-5 max-w-xl text-[17px] leading-relaxed text-[#4a4a4a]">Pick the classes you want to teach next month and put them in order.</p>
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
            When the next month's schedule is ready for requests, the studio manager shares the link in the team group chat. Check back then.
          </p>
        </div>
      {:else if phase === "closed"}
        <div class="px-5 py-12 sm:px-8 sm:py-16">
          <h2 class="text-2xl font-bold text-off-black">The {closedMonth || "request"} form is closed</h2>
          <p class="mt-3 max-w-md text-[16px] leading-relaxed text-[#4a4a4a]">
            It is not taking answers any more. If something changed for you, message the studio manager directly.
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
          <p class="mt-3 max-w-md text-[16px] leading-relaxed text-[#4a4a4a]">The page cannot reach the studio database. Please message the studio manager.</p>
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
            The studio manager builds the {monthName} schedule from everyone's answers and confirms your classes with you.
          </p>

          {#if done.dropped > 0 && !done.restored}
            {@const names = done.droppedNames || []}
            <div class="mt-5 rounded-xl bg-[#fff6e5] px-4 py-3 text-[15px] leading-relaxed text-[#5c4300]">
              {#if names.length === 1}
                <p><span class="font-semibold">{names[0]}</span> was taken off the form while you were choosing, so it is not included.</p>
              {:else if names.length > 1}
                <p>These classes were taken off the form while you were choosing, so they are not included:</p>
                <ul class="mt-1">
                  {#each names as n (n)}
                    <li class="font-semibold">{n}</li>
                  {/each}
                </ul>
              {:else}
                <p>{done.dropped === 1 ? "One class you picked was" : `${done.dropped} classes you picked were`} taken off the form while you were choosing, so {done.dropped === 1 ? "it is" : "they are"} not included.</p>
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
                    <span class="block text-[15px] text-[#555]">{s.class_type}<span class="whitespace-nowrap">{" · "}{ROOM_SHORT[s.room] || s.room}</span></span>
                  </span>
                </li>
              {/if}
            {/each}
          </ol>
          <dl class="mt-5 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-[15px]">
            <dt class="text-[#555]">Name</dt>
            <dd class="font-medium text-off-black">{displayName}</dd>
            <dt class="text-[#555]">Email</dt>
            <dd class="break-all font-medium text-off-black">{email}</dd>
            {#if wanted}
              <dt class="text-[#555]">Classes a week</dt>
              <dd class="font-medium text-off-black">{wanted}</dd>
            {/if}
          </dl>

          <button type="button" class="cr-focus cr-secondary mt-8 w-full sm:w-auto" onclick={changeAnswers}>Change my answers</button>
          <p class="mt-3 text-[14px] text-[#666]">Sending again with the same email replaces these answers.</p>
        </div>
      {:else}
        <!-- Steps 1 to 4 -->
        <div class="px-5 pt-7 sm:px-8 sm:pt-9">
          <p class="text-[13px] font-semibold uppercase tracking-[0.12em] text-[#7a6553]">Step {step} of 4</p>
          <h2 bind:this={headingEl} tabindex="-1" class="cr-heading mt-1.5 text-[1.6rem] font-bold leading-tight text-off-black sm:text-[1.75rem]">
            {#if step === 1}Who are you?{:else if step === 2}Tap the classes you want{:else if step === 3}Put them in order{:else}How many classes a week?{/if}
          </h2>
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
                aria-invalid={showErrors && !nameOk}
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
                aria-describedby={showErrors && !nameOk ? "cr-find-error" : undefined}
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

            <label for="cr-email" class="mt-7 block text-[15px] font-semibold text-off-black">Email</label>
            <input
              id="cr-email"
              class="cr-input mt-2"
              type="email"
              inputmode="email"
              autocomplete="email"
              maxlength="160"
              bind:value={email}
              onkeydown={enterToNext}
              aria-invalid={showErrors && !emailOk}
              aria-describedby={showErrors && !emailOk ? "cr-email-error cr-email-hint" : "cr-email-hint"}
            />
            {#if showErrors && !emailOk}
              <p id="cr-email-error" class="mt-2 text-[14px] text-[#b42318]">Enter an email like name@example.com.</p>
            {/if}
            <p id="cr-email-hint" class="mt-2 text-[14px] leading-snug text-[#666]">
              So the studio can reply. If you send the form again with this email, your new answers replace the old ones.
            </p>
          </div>
          <div class="cr-bar-slot"><div class="cr-bar" class:cr-floating={floating} style="--bar-left:{barLeft}px;--bar-width:{barWidth}px">
            <span class="cr-bar-text text-[15px] text-[#555]">{slots.length} classes to choose from</span>
            <button type="button" class="cr-focus cr-primary ml-auto" onclick={fromStep1}>Next</button>
          </div></div>
        {:else if step === 2}
          <div class="px-5 pt-3 sm:px-8">
            <p class="text-[15px] leading-relaxed text-[#4a4a4a]">
              {#if yoursNow.length}
                Classes you teach now are marked "Yours now" and already picked.
              {/if}
              Tap a class to add or remove it. The order you tap in is your first draft of the ranking.
            </p>
            {#if pickNotice}
              <p class="mt-4 rounded-xl bg-[#fff6e5] px-4 py-3 text-[15px] leading-relaxed text-[#5c4300]" role="alert">{pickNotice}</p>
            {/if}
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
                        onclick={() => toggle(s.id)}
                      >
                        <span class="min-w-0 flex-1">
                          <span class="flex flex-wrap items-baseline gap-x-3">
                            <span class="text-[16px] font-semibold tabular-nums text-off-black">{slotTimeRange(s)}</span>
                            {#if yoursSet.has(s.id)}
                              <span class="text-[13px] font-semibold text-[#7a6553]">Yours now</span>
                            {:else if !hasInstructor(s)}
                              <span class="text-[13px] font-semibold text-[#7a6553]">Needs an instructor</span>
                            {:else}
                              <span class="text-[13px] text-[#555]">Now: {s.instructor.trim()}</span>
                            {/if}
                          </span>
                          <span class="mt-0.5 block text-[15px] leading-snug text-[#555]">{s.class_type}<span class="whitespace-nowrap">{" · "}{ROOM_SHORT[s.room] || s.room}</span></span>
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
              <p class="px-5 py-8 text-[16px] text-[#555] sm:px-8">No classes in this room on the form.</p>
            {/each}
          </div>
          <div class="cr-bar-slot"><div class="cr-bar" class:cr-floating={floating} style="--bar-left:{barLeft}px;--bar-width:{barWidth}px">
            <button type="button" class="cr-focus cr-link" onclick={() => goBack(1)}>Back</button>
            <span class="cr-bar-text text-right text-[15px] font-semibold tabular-nums text-off-black" aria-live="polite">{picks.length ? `${picks.length} picked` : "Pick at least one class"}</span>
            <button type="button" class="cr-focus cr-primary ml-auto" disabled={!picks.length} onclick={() => goTo(3)}>Next</button>
          </div></div>
        {:else if step === 3}
          <div class="px-5 pt-3 sm:px-8">
            <p class="text-[15px] leading-relaxed text-[#4a4a4a]">Most wanted on top. Use the arrows to move a class up or down, or take it off your list.</p>
          </div>
          {#if picks.length}
            <ol class="mt-5 border-y border-black/[0.07]" aria-label="Your classes, most wanted first">
              {#each picks as id, i (id)}
                {@const s = slotById.get(id)}
                {#if s}
                  <!-- With very large text the arrows move under the class instead of off the edge -->
                  <li class="flex flex-wrap items-center justify-end gap-x-3 gap-y-1 border-b border-black/[0.07] py-2.5 pl-5 pr-3 last:border-b-0 sm:gap-x-4 sm:pl-8 sm:pr-6" data-rank-row={id}>
                    <span class="flex min-w-0 flex-[1_1_6rem] items-center gap-3 sm:gap-4">
                      <span class="w-7 shrink-0 text-right text-[22px] font-bold tabular-nums leading-none text-off-black" aria-hidden="true">{i + 1}</span>
                      <span class="min-w-0 flex-1">
                        <span class="block text-[15px] font-semibold leading-snug text-off-black sm:text-[16px]">{slotShort(s)}</span>
                        <span class="block text-[14px] leading-snug text-[#555] sm:text-[15px]">{s.class_type}<span class="hidden whitespace-nowrap sm:inline">{" · "}{ROOM_SHORT[s.room] || s.room}</span></span>
                        <span class="block whitespace-nowrap text-[14px] leading-snug text-[#777] sm:hidden">{ROOM_SHORT[s.room] || s.room}</span>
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
              <button type="button" class="cr-focus cr-secondary mt-4" onclick={() => goBack(2)}>Pick classes</button>
            </div>
          {/if}
          <p class="sr-only" aria-live="polite">{live}</p>
          <div class="cr-bar-slot mt-6"><div class="cr-bar" class:cr-floating={floating} style="--bar-left:{barLeft}px;--bar-width:{barWidth}px">
            <button type="button" class="cr-focus cr-link" onclick={() => goBack(2)}>Back</button>
            {#if !picks.length}
              <span class="cr-bar-text text-right text-[15px] font-semibold text-off-black">Pick at least one class</span>
            {/if}
            <button type="button" class="cr-focus cr-primary ml-auto" disabled={!picks.length} onclick={toStep4}>Next</button>
          </div></div>
        {:else if step === 4}
          <div class="px-5 pb-6 pt-3 sm:px-8">
            <p class="text-[15px] leading-relaxed text-[#4a4a4a]">You picked {picks.length} {picks.length === 1 ? "class" : "classes"}. The studio manager will not give you more than the number you choose here.</p>
            <div class="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2" role="group" aria-labelledby="cr-wanted-label">
              <span id="cr-wanted-label" class="sr-only">Classes a week</span>
              <button type="button" class="cr-focus cr-step" aria-label="One fewer" disabled={(wanted ?? 1) <= WANTED_MIN} onclick={() => bump(-1)}>
                <svg viewBox="0 0 20 20" class="h-5 w-5" aria-hidden="true"><path d="M5 10h10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg>
              </button>
              <output class="cr-count text-center text-[2.5rem] font-bold tabular-nums leading-none text-off-black" aria-live="polite">{wanted ?? 1}</output>
              <button type="button" class="cr-focus cr-step" aria-label="One more" disabled={(wanted ?? 1) >= WANTED_MAX} onclick={() => bump(1)}>
                <svg viewBox="0 0 20 20" class="h-5 w-5" aria-hidden="true"><path d="M5 10h10M10 5v10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg>
              </button>
              <span class="ml-1 text-[16px] text-[#555]">{(wanted ?? 1) === 1 ? "class a week" : "classes a week"}</span>
            </div>

            <label for="cr-notes" class="mt-8 block text-[15px] font-semibold text-off-black">
              Anything the studio manager should know? <span class="font-normal text-[#666]">Optional</span>
            </label>
            <textarea
              id="cr-notes"
              class="cr-input mt-2 min-h-28 resize-y py-3"
              maxlength="500"
              rows="3"
              placeholder="Weeks you are away, times that are hard, formats you would like to try"
              bind:value={notes}
            ></textarea>
            <p class="mt-1 text-right text-[13px] tabular-nums text-[#777]">{notes.length} of 500</p>

            <h3 class="mt-6 text-[13px] font-semibold uppercase tracking-[0.12em] text-[#7a6553]">Your order</h3>
            <ol class="mt-2 space-y-1.5 text-[15px]">
              {#each picks as id, i (id)}
                {@const s = slotById.get(id)}
                {#if s}
                  <li class="flex gap-3">
                    <span class="w-6 shrink-0 text-right font-bold tabular-nums text-off-black">{i + 1}</span>
                    <span class="min-w-0 text-off-black">{slotShort(s)} <span class="text-[#555]">· {s.class_type}</span></span>
                  </li>
                {/if}
              {/each}
            </ol>
            <button type="button" class="cr-focus cr-link mt-2" onclick={() => goBack(3)}>Change the order</button>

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
  /* The stepper's number: 4rem wide, narrower only when very large text
     would push the stepper past a small screen. */
  .cr-count {
    width: min(4rem, 25vw);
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
  .cr :global(.cr-step) {
    display: inline-flex;
    height: 52px;
    width: 52px;
    align-items: center;
    justify-content: center;
    border-radius: 999px;
    border: 1.5px solid rgb(30 30 30 / 0.2);
    color: #1e1e1e;
    background: #fff;
  }
  .cr :global(.cr-step:hover:not(:disabled)) {
    border-color: #1e1e1e;
  }
  .cr :global(.cr-step:disabled) {
    color: #cfcac3;
    border-color: rgb(30 30 30 / 0.08);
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
