<!--
  Dashboard module `studio_ops`, view "Shift Tasks" (/admin#shift-tasks, short
  link /shifttasks): the chair assigns the tasks coordinators must focus on.
  Every assigned task is one assignment with its own schedule: one day, chosen
  weekdays or every day, with optional From and Until dates, skipped days, a
  time, who it is for (every shift, the opening shift or the closing shift)
  and a note. Four tabs: "By day" (the week strip, the day's list, "Add your
  own task" and "Pick from the manual"), "Repeating tasks", "Changes" (the
  change log, ChangeHistory) and "iPad access" (who may save a change on the
  time clock iPad, IpadEditors).
  Every change saves at once: the list changes first, the server is asked in
  order behind it, and a line says "Saving" or "Saved" (an error says why,
  with Retry, and the list is read again from the server).
  Contract: src/lib/opsManual/README.md ("Assignments", "Dashboard RPCs",
  "iPad editors", "Change log").
  Pure logic: src/lib/dashboard/shiftTasks.js.

  Manual text, the chair's tasks and coordinator names are rendered as text,
  never {@html}.
-->
<script>
  import { onMount, untrack } from "svelte";
  import { ListChecks, Plus } from "@lucide/svelte";
  import Banner from "../ui/Banner.svelte";
  import Button from "../ui/Button.svelte";
  import EmptyState from "../ui/EmptyState.svelte";
  import SkeletonCard from "../ui/SkeletonCard.svelte";
  import WeekStrip from "./WeekStrip.svelte";
  import TaskLibrary from "./TaskLibrary.svelte";
  import RepeatingTasks from "./RepeatingTasks.svelte";
  import AssignmentEditor from "./AssignmentEditor.svelte";
  import ChangeHistory from "./ChangeHistory.svelte";
  import IpadEditors from "./IpadEditors.svelte";
  import { assignableTasks } from "../../../lib/opsManual/schema.js";
  import { plain } from "../../../lib/opsManual/text.js";
  import {
    HISTORY_PAGE,
    STUDIO_SLUG,
    addDays,
    chicagoDate,
    deleteAssignment,
    groupLibrary,
    loadAssignments,
    loadEditors,
    loadHistory,
    loadManual,
    saveAssignment,
    setEditor,
    skipAssignment,
    weekOf,
  } from "../../../lib/dashboard/studioOps.js";
  import {
    PAST_DAY_LINE,
    changedElsewhere,
    countLine,
    daysFrom,
    doneIndexFrom,
    factsLine,
    longDay,
    newOnce,
    progressLine,
    repeatingGroups,
    roomOf,
    rowOf,
    skippedOn,
    tickedOn,
    weekStripPlans,
  } from "../../../lib/dashboard/shiftTasks.js";

  // `profile` is part of the module contract; this view does not need it.
  // `slug` lets the DEV harness point at the local driver's slug.
  let { supabase, profile = null, refreshKey = 0, slug: slugProp = "" } = $props();

  // The real assignments are "studio". In dev only, ?opsSlug=studio-dev edits
  // the throwaway copy; a production build drops this branch.
  function pickSlug() {
    if (import.meta.env.DEV) {
      try {
        if (new URLSearchParams(window.location.search).get("opsSlug") === "studio-dev") return "studio-dev";
      } catch {
        // no window: keep the real slug
      }
    }
    return STUDIO_SLUG;
  }
  const slug = untrack(() => slugProp) || pickSlug();

  let phase = $state("loading"); // loading | ready | empty | forbidden | error
  let pageError = $state("");
  let doc = $state.raw(null);
  let library = $state.raw([]);
  const firstDay = chicagoDate(new Date());
  let today = $state(firstDay);
  let selected = $state(firstDay);
  let weekDates = $state.raw(weekOf(firstDay));
  let tab = $state("day"); // day | repeating | changes | access

  let assignments = $state.raw([]);
  let doneIndex = $state.raw({});
  let listPhase = $state("loading"); // loading | ready | error
  let listError = $state("");

  // editing: { kind: "new" | "row" | "library" | "repeating", id, task? }
  let editing = $state.raw(null);

  let pendingCount = $state(0);
  let savedOnce = $state(false);
  let saveError = $state.raw(null); // { message, retry }
  let notice = $state(""); // a task open here was changed somewhere else
  let coordinators = $state.raw([]); // [{ id, name }]: who a task can be for

  // The "Changes" tab: the change log, newest first, a page at a time.
  let history = $state.raw([]);
  let historyPhase = $state("loading"); // loading | ready | error
  let historyError = $state("");
  let historyMore = $state(false);
  let historyLoadingMore = $state(false);

  // The "iPad access" tab.
  let editors = $state.raw([]);
  let people = $state.raw([]);
  let editorsPhase = $state("loading"); // loading | ready | error
  let editorsError = $state("");
  let editorsBusy = $state(false);
  let editorsNotice = $state("");

  const tasks = $derived(assignableTasks(doc));
  const days = $derived(daysFrom(doc, assignments, weekDates, doneIndex));
  const items = $derived(days[selected] || []);
  const isPast = $derived(selected < today);
  const progress = $derived(progressLine(items, selected, today));
  const groups = $derived(repeatingGroups(assignments, doc, today, coordinators));
  const repeatingCount = $derived(groups.reduce((n, g) => n + g.items.length, 0));

  /* ---------------- loading ---------------- */

  function failFrom(res) {
    if (res.reason === "forbidden") {
      phase = "forbidden";
      pageError = res.error;
      return true;
    }
    if (res.reason === "no-manual") {
      phase = "empty";
      return true;
    }
    return false;
  }

  let loadSeq = 0;
  let lastLoadAt = 0;
  const CLOSED_LINE =
    "The task you had open was just changed on the front desk iPad or in another window, so it was closed here. The list shows the latest.";

  /** Reads the assignments and the shown week's ticks. quiet: no skeleton. */
  async function loadList({ quiet = false } = {}) {
    const dates = weekDates;
    const mine = ++loadSeq;
    lastLoadAt = Date.now();
    if (!quiet) listPhase = "loading";
    const res = await loadAssignments(supabase, { slug, from: dates[0], to: dates[dates.length - 1] });
    if (mine !== loadSeq) return;
    if (res.error) {
      if (failFrom(res)) return;
      if (!quiet || listPhase !== "ready") {
        listError = res.error;
        listPhase = "error";
      }
      return;
    }
    if (res.today) today = res.today;
    doneIndex = doneIndexFrom(res.days);
    coordinators = res.coordinators;
    // A change still on its way would be undone by this answer; it reloads after.
    if (pendingCount === 0) {
      // A task open in the editor that changed elsewhere would save old values
      // over the new ones: close it, so it opens again from the latest.
      if (editing?.id && changedElsewhere(assignments, res.assignments).has(editing.id)) {
        editing = null;
        if (!saveError) notice = CLOSED_LINE;
      }
      assignments = res.assignments;
    }
    listError = "";
    listPhase = "ready";
  }

  /* ---------------- the change log ---------------- */

  let historySeq = 0;
  let lastHistoryAt = 0;
  const idOf = (e) => Number(e?.id);

  /**
   * Reads the newest page of the log. quiet (a refresh, or the tab opened
   * again): no skeleton, and the newer entries go on top of the pages already
   * shown; a failure leaves what is shown.
   */
  async function loadChanges({ quiet = false } = {}) {
    const mine = ++historySeq;
    lastHistoryAt = Date.now();
    const keep = quiet && historyPhase === "ready";
    if (!keep) historyPhase = "loading";
    const res = await loadHistory(supabase, { slug, limit: HISTORY_PAGE });
    if (mine !== historySeq) return;
    if (res.error) {
      if (!keep) {
        historyError = res.error;
        historyPhase = "error";
      }
      return;
    }
    const top = history.length ? idOf(history[0]) : NaN;
    const fresh = keep && Number.isFinite(top) ? res.entries.filter((e) => idOf(e) > top) : res.entries;
    if (keep && history.length && fresh.length < res.entries.length) {
      history = [...fresh, ...history];
    } else {
      history = res.entries;
      historyMore = res.entries.length >= HISTORY_PAGE;
    }
    historyError = "";
    historyPhase = "ready";
  }

  /** "Show older changes": the page before the oldest entry shown. */
  async function moreChanges() {
    if (historyLoadingMore || !history.length) return;
    historyLoadingMore = true;
    historyError = "";
    const res = await loadHistory(supabase, { slug, limit: HISTORY_PAGE, before: Math.min(...history.map(idOf)) });
    historyLoadingMore = false;
    if (res.error) {
      historyError = res.error;
      return;
    }
    const oldest = Math.min(...history.map(idOf));
    history = [...history, ...res.entries.filter((e) => idOf(e) < oldest)];
    historyMore = res.entries.length >= HISTORY_PAGE;
  }

  /* ---------------- iPad access ---------------- */

  let editorsSeq = 0;
  let lastEditorsAt = 0;

  async function loadAccess({ quiet = false } = {}) {
    const mine = ++editorsSeq;
    lastEditorsAt = Date.now();
    const keep = quiet && editorsPhase === "ready";
    if (!keep) editorsPhase = "loading";
    const res = await loadEditors(supabase, { slug });
    if (mine !== editorsSeq) return;
    if (res.error) {
      if (!keep) {
        editorsError = res.error;
        editorsPhase = "error";
      }
      return;
    }
    editors = res.editors;
    people = res.people;
    editorsPhase = "ready";
  }

  /** Gives (on) or takes away iPad access at once; the answer is the new list. */
  async function setAccess(id, on) {
    if (editorsBusy) return;
    const name = (people.find((p) => p.id === id) || editors.find((e) => e.id === id))?.name || "That person";
    editorsBusy = true;
    editorsError = "";
    editorsNotice = "Saving";
    editorsSeq += 1; // a refresh on its way would put the old list back
    const res = await setEditor(supabase, { slug, employeeId: id, on });
    editorsBusy = false;
    if (res.error) {
      editorsError = res.error;
      editorsNotice = "";
      return;
    }
    editors = res.editors;
    people = res.people;
    editorsNotice = on ? `Saved. ${name} can now save changes on the iPad.` : `Saved. ${name} can no longer save changes on the iPad.`;
  }

  async function init() {
    phase = "loading";
    pageError = "";
    today = chicagoDate(new Date());
    const m = await loadManual(supabase, slug);
    if (m.error) {
      if (failFrom(m)) return;
      pageError = m.error;
      phase = "error";
      return;
    }
    if (!m.content) {
      phase = "empty";
      return;
    }
    doc = m.content;
    library = groupLibrary(m.content);
    phase = "ready";
    await loadList();
  }

  /* ---------------- moving between days ---------------- */

  function goDay(date) {
    if (date === selected) return;
    editing = null;
    selected = date;
    if (!weekDates.includes(date)) {
      weekDates = weekOf(date);
      loadList();
    }
  }

  // Previous and next keep the same weekday, so the chair can step through Sundays.
  const prevWeek = () => goDay(addDays(selected, -7));
  const nextWeek = () => goDay(addDays(selected, 7));
  const thisWeek = () => goDay(today);

  /* ---------------- saving: optimistic, in order ---------------- */

  // The stamp (updated_at) of each task as this page's editor knows it: taken
  // when the editor opens and from this page's own saves, never from a reload.
  // A save sends it, so a form opened before the iPad or another window changed
  // the task is refused ("changed") and does not put old values back.
  const known = new Map();

  /** Opens the editor (or closes it, with null). */
  function openEditor(next) {
    editing = next;
    if (next?.id) known.set(next.id, rowOf(assignments, next.id)?.updated_at ?? null);
  }

  let queue = Promise.resolve();
  let tmpSeq = 0;
  const idMap = new Map(); // made-up id -> the server's id
  const realId = (id) => idMap.get(id) || id;

  /**
   * apply(): changes the list on screen now. call(): asks the server, after
   * every earlier change; answers { assignment?, error }. On an error the list
   * is read again from the server and the error offers Retry.
   */
  function change(apply, call) {
    saveError = null;
    notice = "";
    apply();
    pendingCount += 1;
    queue = queue.then(async () => {
      let res;
      try {
        res = await call();
      } catch {
        res = { error: "Could not save this change. Check your connection and try again." };
      }
      pendingCount -= 1;
      if (res?.error) {
        // Someone else's change is never retried over: the list reloads instead.
        saveError = { message: res.error, retry: res.reason === "changed" ? null : () => change(apply, call) };
        if (res.reason === "forbidden") failFrom(res);
        else loadList({ quiet: true });
        return;
      }
      savedOnce = true;
      if (pendingCount === 0) loadList({ quiet: true });
      // A change that lands while the log is in front shows there at once.
      if (tab === "changes") loadChanges({ quiet: true });
    });
  }

  /** Puts the server's copy of a row in place of the one on screen (made-up id or not). */
  function settle(localId, row) {
    if (!row) return;
    known.set(row.id, row.updated_at ?? null);
    assignments = assignments.map((a) => (a.id === localId || a.id === row.id ? row : a));
    if (editing?.id === localId) editing = { ...editing, id: row.id };
  }

  /** Creates an assignment; answers the made-up id it has until the server answers. */
  function create(payload) {
    const tmp = `tmp-${++tmpSeq}`;
    const row = { ...payload, id: tmp, created_at: "9999-12-31T23:59:59.999999Z", updated_at: null, updated_by_name: null };
    change(
      () => (assignments = [...assignments, row]),
      async () => {
        const res = await saveAssignment(supabase, { slug, assignment: payload });
        if (res.assignment) {
          idMap.set(tmp, res.assignment.id);
          settle(tmp, res.assignment);
        }
        return res;
      },
    );
    return tmp;
  }

  function update(payload) {
    const localId = payload.id;
    change(
      () => (assignments = assignments.map((a) => (a.id === localId ? { ...a, ...payload } : a))),
      async () => {
        const id = realId(localId);
        const res = await saveAssignment(supabase, { slug, assignment: { ...payload, id }, ifUpdatedAt: known.get(id) || null });
        // Its form holds values from before the other change: close it.
        if (res.reason === "changed" && (editing?.id === localId || editing?.id === id)) editing = null;
        settle(localId, res.assignment);
        return res;
      },
    );
  }

  function remove(id) {
    if (editing?.id === id) editing = null;
    change(
      () => (assignments = assignments.filter((a) => a.id !== id)),
      () => deleteAssignment(supabase, { slug, id: realId(id) }),
    );
  }

  function skip(id, date, on) {
    if (on && editing?.id === id) editing = null;
    change(
      () =>
        (assignments = assignments.map((a) => {
          if (a.id !== id) return a;
          const set = new Set(a.skip_dates || []);
          if (on) set.add(date);
          else set.delete(date);
          return { ...a, skip_dates: [...set].sort() };
        })),
      async () => {
        const res = await skipAssignment(supabase, { slug, id: realId(id), date, skip: on });
        settle(id, res.assignment);
        return res;
      },
    );
  }

  /* ---------------- the day's actions ---------------- */

  function addOwn() {
    openEditor({ kind: "new", id: null });
  }

  function createOwn(payload) {
    const id = create({ ...payload, on_date: payload.on_date || selected });
    openEditor({ kind: "new", id });
  }

  function tick(taskId) {
    create(newOnce({ task_id: taskId }, selected));
  }

  /** Takes a manual task off the day: a one-day assignment goes, a repeating one skips this day. */
  function untick(taskId) {
    for (const item of tickedOn(items).get(taskId) || []) {
      const row = rowOf(assignments, item.key);
      if (!row) continue;
      if (row.repeat === "once") remove(row.id);
      else skip(row.id, selected, true);
    }
    if (editing?.task === taskId) editing = null;
  }

  function setGroup(ids, on) {
    const ticked = tickedOn(items);
    for (const id of ids) {
      if (on && !ticked.has(id)) tick(id);
      if (!on && ticked.has(id)) untick(id);
    }
  }

  function openOptions(taskId) {
    const first = (tickedOn(items).get(taskId) || [])[0];
    if (first) openEditor({ kind: "library", id: first.key, task: taskId });
  }

  const undoSkip = (taskId) => skippedOn(assignments, taskId, selected).forEach((a) => skip(a.id, selected, false));
  const removeEvery = (taskId) => skippedOn(assignments, taskId, selected).forEach((a) => remove(a.id));

  function editorRemove(id, mode, date) {
    editing = null;
    if (mode === "skip") skip(id, date, true);
    else remove(id);
  }

  /** What the editor shows for a manual task: { text, part, room }. */
  function taskInfo(row) {
    if (!row?.task_id) return null;
    const t = tasks.get(row.task_id);
    if (!t) return { text: "A task no longer in the manual", part: null, room: "" };
    return { text: t.text, part: t.part, room: t.part === "cleaning" ? t.group_title : "" };
  }

  /* ---------------- lifecycle ---------------- */

  onMount(() => {
    init();
  });

  // Leaving the page (reload, close, typing another address) while a change is on its way.
  $effect(() => {
    if (pendingCount === 0) return;
    const warn = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  });

  // The front desk iPad edits the same tasks: read them again every few
  // seconds while this page is in front, and when it comes back into view.
  const REFRESH_MS = 15000;
  function refresh() {
    if (phase !== "ready" || document.hidden) return;
    // The tab in front, cheaply: the newest page of the log, or the editors.
    if (tab === "changes" && historyPhase === "ready" && !historyLoadingMore && Date.now() - lastHistoryAt >= 4000) {
      loadChanges({ quiet: true });
    }
    if (tab === "access" && editorsPhase === "ready" && !editorsBusy && Date.now() - lastEditorsAt >= 4000) {
      loadAccess({ quiet: true });
    }
    if (listPhase === "loading" || pendingCount > 0) return;
    if (Date.now() - lastLoadAt < 4000) return;
    loadList({ quiet: true });
  }
  $effect(() => {
    if (phase !== "ready") return;
    const timer = setInterval(refresh, REFRESH_MS);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
    };
  });

  let seenKey = untrack(() => refreshKey);
  $effect(() => {
    const key = refreshKey;
    untrack(() => {
      if (key === seenKey) return;
      seenKey = key;
      if (phase !== "ready") init();
      else {
        today = chicagoDate(new Date());
        loadList({ quiet: true });
        if (tab === "changes") loadChanges({ quiet: true });
        if (tab === "access" && !editorsBusy) loadAccess({ quiet: true });
      }
    });
  });

  const tabClass = (on) =>
    `min-h-11 border-b-2 px-1 text-sm font-semibold transition-colors ${on ? "border-ink text-ink" : "border-transparent text-ink/60 hover:text-ink"}`;
  const linkClass =
    "min-h-11 shrink-0 rounded-control px-3 text-sm font-semibold text-accent-strong underline-offset-2 hover:underline disabled:cursor-not-allowed disabled:text-ink/35 disabled:no-underline";

  const TABS = [
    { id: "day", label: "By day" },
    { id: "repeating", label: "Repeating tasks" },
    { id: "changes", label: "Changes" },
    { id: "access", label: "iPad access" },
  ];

  /** Puts a tab in front; the log is read each time it opens, the editors too. */
  function showTab(next) {
    if (next === tab) return;
    tab = next;
    editing = null;
    if (next === "changes") loadChanges({ quiet: true });
    if (next === "access") {
      editorsNotice = "";
      if (!editorsBusy) loadAccess({ quiet: true });
    }
  }

  function onTabKey(event) {
    const i = TABS.findIndex((t) => t.id === tab);
    let next = -1;
    if (event.key === "ArrowRight") next = (i + 1) % TABS.length;
    else if (event.key === "ArrowLeft") next = (i - 1 + TABS.length) % TABS.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = TABS.length - 1;
    if (next < 0) return;
    event.preventDefault();
    showTab(TABS[next].id);
    document.getElementById(`st-tab-${TABS[next].id}`)?.focus();
  }
</script>

{#snippet editorFor(row, date)}
  <AssignmentEditor
    {row}
    task={taskInfo(row)}
    {date}
    {today}
    {coordinators}
    idBase={`st-edit-${row ? row.id : "new"}`}
    onSave={update}
    onCreate={createOwn}
    onRemove={(mode) => editorRemove(row.id, mode, date)}
    onDone={() => (editing = null)}
  />
{/snippet}

{#snippet libraryEditor(taskId)}
  {@const row = rowOf(assignments, editing?.id)}
  {#if row}{@render editorFor(row, selected)}{/if}
{/snippet}

{#snippet repeatingEditor(row)}
  {@render editorFor(row, "")}
{/snippet}

<section class="space-y-6" aria-labelledby="st-title">
  <div class="min-w-0">
    <h3 id="st-title" class="text-2xl font-bold text-ink">Shift Tasks</h3>
    <p class="mt-1 text-sm leading-6 text-ink/65">
      Assign what coordinators should focus on, for one day or on repeat. They see these first, tick them, and sign off before clocking out.
      <a href="/checklist/" target="_blank" rel="noopener" class="font-semibold text-accent-strong underline underline-offset-2 hover:no-underline">See what coordinators see</a>
      <span class="text-ink/40" aria-hidden="true">·</span>
      <a href="/operations/" target="_blank" rel="noopener" class="font-semibold text-accent-strong underline underline-offset-2 hover:no-underline">Open the manual</a>
    </p>
  </div>

  {#if slug !== STUDIO_SLUG}
    <Banner tone="warning" message="You are editing test assignments ({slug}), not the real ones." />
  {/if}

  {#if phase === "loading"}
    <SkeletonCard lines={3} />
    <SkeletonCard lines={6} />
  {:else if phase === "forbidden"}
    <Banner tone="warning" message={pageError} />
  {:else if phase === "error"}
    <Banner tone="error" message={pageError} onRetry={init} />
  {:else if phase === "empty"}
    <EmptyState
      title="There is no manual in the database yet"
      message="Shift tasks are picked from the operations manual. Once the manual is published, its tasks show up here."
      icon={ListChecks}
    />
  {:else}
    <div class="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 border-b border-ink/10">
      <div class="flex flex-wrap gap-x-5" role="tablist" aria-label="Show">
        {#each TABS as t (t.id)}
          <button
            type="button"
            id={`st-tab-${t.id}`}
            role="tab"
            aria-selected={tab === t.id}
            aria-controls="st-panel"
            tabindex={tab === t.id ? 0 : -1}
            class={tabClass(tab === t.id)}
            onclick={() => showTab(t.id)}
            onkeydown={onTabKey}
          >
            {t.label}{#if t.id === "repeating" && listPhase === "ready"}<span class="ml-1 font-normal tabular-nums text-ink/55">{repeatingCount}</span>{/if}
          </button>
        {/each}
      </div>
      <p class="min-h-11 py-3 text-sm text-ink/65" role="status" aria-live="polite">
        {#if pendingCount > 0}Saving{:else if savedOnce && !saveError}Saved{/if}
      </p>
    </div>

    {#if saveError}
      <Banner tone="error" message={saveError.message} onRetry={saveError.retry} onDismiss={() => (saveError = null)} />
    {:else if notice}
      <Banner tone="info" message={notice} onDismiss={() => (notice = "")} />
    {/if}

    <div id="st-panel" role="tabpanel" aria-labelledby={`st-tab-${tab}`} class="space-y-6">
      {#if tab === "day"}
        <div class="rounded-card border border-ink/8 bg-white p-4 shadow-card md:p-5">
          <WeekStrip
            dates={weekDates}
            {today}
            {selected}
            plans={listPhase === "ready" ? weekStripPlans(days) : {}}
            loading={listPhase === "loading"}
            onSelect={goDay}
            onPrev={prevWeek}
            onNext={nextWeek}
            onThisWeek={thisWeek}
          />
        </div>

        <div class="rounded-card border border-ink/8 bg-white p-4 shadow-card md:p-5" aria-busy={listPhase === "loading" || undefined}>
          <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h4 class="text-xl font-bold text-ink">Assigned for {longDay(selected, today)}</h4>
            {#if listPhase === "ready"}
              <p class="text-sm tabular-nums text-ink/70">{countLine(items.length)}</p>
            {/if}
          </div>

          {#if listPhase === "loading"}
            <SkeletonCard lines={5} class="mt-4 border-0 p-0 shadow-none" />
          {:else if listPhase === "error"}
            <Banner tone="error" class="mt-4" message={listError} onRetry={() => loadList()} />
          {:else}
            {#if progress}
              <p class="mt-1 text-sm leading-6 text-ink/75">{progress}</p>
            {/if}
            {#if isPast}
              <p class="mt-1 text-sm leading-6 text-ink/65">{PAST_DAY_LINE}</p>
            {/if}

            {#if editing?.kind === "new"}
              {@const row = rowOf(assignments, editing.id)}
              <AssignmentEditor
                {row}
                date={selected}
                {today}
                {coordinators}
                idBase="st-edit-new"
                onSave={update}
                onCreate={createOwn}
                onRemove={(mode) => row && editorRemove(row.id, mode, selected)}
                onDone={() => (editing = null)}
              />
            {/if}

            {#if items.length}
              <ul class="mt-3 divide-y divide-ink/8">
                {#each items as item (item.key)}
                  {@const row = rowOf(assignments, item.key)}
                  {@const room = roomOf(item)}
                  {@const open = editing?.kind === "row" && editing.id === item.key}
                  <li class="py-2">
                    <div class="flex items-start gap-2">
                      <div class="min-w-0 flex-1 py-1.5">
                        <p class="break-words text-sm leading-6 text-ink">
                          {plain(item.text)}{#if room}{" "}<span class="text-ink/60">· {room}</span>{/if}
                        </p>
                        <p class="text-xs leading-5 text-ink/65">{factsLine(item, row, { date: selected, today, coordinators })}</p>
                      </div>
                      {#if !isPast && !open && editing?.id !== item.key}
                        <button type="button" class={linkClass} onclick={() => openEditor({ kind: "row", id: item.key })}>
                          Edit<span class="sr-only"> {plain(item.text)}</span>
                        </button>
                      {/if}
                    </div>
                    {#if open && row}
                      {@render editorFor(row, selected)}
                    {/if}
                  </li>
                {/each}
              </ul>
            {:else if editing?.kind !== "new"}
              <p class="mt-3 text-sm leading-6 text-ink/70">
                {isPast ? "Nothing was assigned for this day." : "Nothing is assigned for this day yet. Add your own task or pick from the manual below."}
              </p>
            {/if}

            {#if !isPast && editing?.kind !== "new"}
              <div class="mt-3">
                <Button variant="secondary" icon={Plus} class="min-h-11!" onclick={addOwn}>Add your own task</Button>
              </div>
            {/if}
          {/if}
        </div>

        {#if listPhase === "ready" && !isPast}
          <div class="rounded-card border border-ink/8 bg-white p-4 shadow-card md:p-5">
            {#if library.length}
              <TaskLibrary
                {library}
                {items}
                {assignments}
                date={selected}
                editingTask={editing?.kind === "library" ? editing.task : ""}
                editor={libraryEditor}
                onTick={tick}
                onUntick={untick}
                onGroup={setGroup}
                onOptions={openOptions}
                onUndoSkip={undoSkip}
                onRemoveEvery={removeEvery}
              />
            {:else}
              <p class="text-sm leading-6 text-ink/70">The manual has no checklist tasks to pick from yet. You can still add your own above.</p>
            {/if}
          </div>
        {/if}
      {:else if tab === "changes"}
        <div class="rounded-card border border-ink/8 bg-white p-4 shadow-card md:p-5">
          <ChangeHistory
            entries={history}
            phase={historyPhase}
            error={historyError}
            {today}
            {coordinators}
            {doc}
            canLoadMore={historyMore}
            loadingMore={historyLoadingMore}
            onRetry={() => loadChanges()}
            onMore={moreChanges}
          />
        </div>
      {:else if tab === "access"}
        <div class="rounded-card border border-ink/8 bg-white p-4 shadow-card md:p-5">
          <IpadEditors
            {editors}
            {people}
            phase={editorsPhase}
            error={editorsError}
            busy={editorsBusy}
            notice={editorsNotice}
            {today}
            onAdd={(id) => setAccess(id, true)}
            onRemove={(id) => setAccess(id, false)}
            onRetry={() => loadAccess()}
            onDismiss={() => (editorsError = "")}
          />
        </div>
      {:else}
        <div class="rounded-card border border-ink/8 bg-white p-4 shadow-card md:p-5" aria-busy={listPhase === "loading" || undefined}>
          {#if listPhase === "loading"}
            <SkeletonCard lines={5} class="border-0 p-0 shadow-none" />
          {:else if listPhase === "error"}
            <Banner tone="error" message={listError} onRetry={() => loadList()} />
          {:else}
            <RepeatingTasks
              {groups}
              {today}
              editingId={editing?.kind === "repeating" ? editing.id : ""}
              editor={repeatingEditor}
              onEdit={(id) => openEditor({ kind: "repeating", id })}
              onUnskip={(id, d) => skip(id, d, false)}
              onRemove={remove}
            />
          {/if}
        </div>
      {/if}
    </div>
  {/if}
</section>
