<!--
  Studio Spaces · Schedule tab: plan the weekly class timetable one month
  at a time. Logic and data calls: src/lib/dashboard/scheduleBuilder.js.
  Server contract: supabase/migrations/20261203120000_schedule_builder.sql.

  Names, formats and notes come from the database or an uploaded file:
  text only, never {@html}.
-->
<script>
  import { onMount, untrack } from "svelte";
  import {
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    CircleCheck,
    CopyPlus,
    Download,
    FileUp,
    LockOpen,
    Trash2,
    X,
  } from "@lucide/svelte";
  import SlideOver from "../marketing/SlideOver.svelte";
  import Badge from "../ui/Badge.svelte";
  import Banner from "../ui/Banner.svelte";
  import Button from "../ui/Button.svelte";
  import ConfirmDialog from "../ui/ConfirmDialog.svelte";
  import Skeleton from "../ui/Skeleton.svelte";
  import SkeletonCard from "../ui/SkeletonCard.svelte";
  import Tabs from "../ui/Tabs.svelte";
  import ScheduleAttentionRail from "./ScheduleAttentionRail.svelte";
  import ScheduleDayList from "./ScheduleDayList.svelte";
  import ScheduleMoreMenu from "./ScheduleMoreMenu.svelte";
  import ScheduleRoomTable from "./ScheduleRoomTable.svelte";
  import ScheduleSlotDrawer from "./ScheduleSlotDrawer.svelte";
  import ScheduleStartPanel from "./ScheduleStartPanel.svelte";
  import { CLASS_ROOMS, ROOM_SHORT } from "../../../lib/dashboard/spacesAdmin.js";
  import {
    WEEK_ORDER,
    addMonths,
    buildRoster,
    chicagoToday,
    currentPlan,
    deletePlan,
    instructorLoad,
    loadMonthBookings,
    loadPlanSlots,
    loadPlans,
    loadRosterRows,
    loadTypeStats,
    minutesOf,
    monthLabel,
    monthStart,
    nameKey,
    nextPlanMonth,
    planSummary,
    planToCsv,
    recommendInstructors,
    savePlanSlot,
    setPlanStatus,
    slotLabel,
    slotWarnings,
    splitInstructors,
  } from "../../../lib/dashboard/scheduleBuilder.js";
  import { plural, sourceLine } from "./scheduleUi.js";

  let { supabase, dataVersion = 0, onChanged = () => {} } = $props();

  const today = chicagoToday();
  const thisMonth = monthStart(today);
  const ROOM_TABS = [
    { id: "both", label: "Both rooms" },
    { id: CLASS_ROOMS[0], label: ROOM_SHORT[CLASS_ROOMS[0]] },
    { id: CLASS_ROOMS[1], label: ROOM_SHORT[CLASS_ROOMS[1]] },
  ];

  // Data
  let phase = $state("loading"); // loading | off | error | ready
  let loadError = $state("");
  let plans = $state.raw([]);
  let rosterRows = $state.raw({ formats: [], instructors: [], links: [] });
  let typeStats = $state.raw([]);
  let viewMonth = $state("");
  let slots = $state.raw([]);
  let slotsPlanId = $state(null);
  let bookings = $state.raw([]);
  let monthPhase = $state("idle"); // idle | loading | error | ready
  let monthError = $state("");

  // View
  let roomFilter = $state("both");
  let findText = $state("");
  let showChanges = $state(false);
  let drawerTarget = $state.raw(null);
  let toast = $state.raw(null); // { tone, message, undo? }
  let assigningId = $state(null);
  let startResult = $state.raw(null);
  let statusBusy = $state(false);
  let actionError = $state("");
  let confirmingDelete = $state(false);
  let deletingPlan = $state(false);
  let refill = $state.raw(null); // { source }
  let refillOpen = $state(false);
  let railOpen = $state(false); // phone "Needs attention" row

  const roster = $derived(buildRoster(rosterRows));
  const hasRoster = $derived(roster.formats.length > 0 || roster.instructors.length > 0);
  const sortedPlans = $derived([...plans].sort((a, b) => (a.month < b.month ? -1 : 1)));
  const latest = $derived(sortedPlans[sortedPlans.length - 1] || null);
  const stepMonth = $derived.by(() => {
    if (!latest) return null;
    const after = addMonths(latest.month, 1);
    return after > thisMonth ? after : plans.some((p) => p.month === thisMonth) ? after : thisMonth;
  });
  const navMonths = $derived([...sortedPlans.map((p) => p.month), ...(stepMonth ? [stepMonth] : [])]);
  const navIndex = $derived(navMonths.indexOf(viewMonth));
  const plan = $derived(plans.find((p) => p.month === viewMonth) || null);
  const running = $derived(currentPlan(plans, today));
  const readOnly = $derived(plan?.status === "final");
  const previousPlan = $derived(
    plan ? [...sortedPlans].reverse().find((p) => p.month < plan.month) || null : null,
  );

  const active = $derived(slots.filter((s) => s.active !== false));
  const rooms = $derived(roomFilter === "both" ? CLASS_ROOMS : [roomFilter]);
  const summary = $derived(planSummary(active, hasRoster ? roster : undefined));
  const warningsById = $derived.by(() => {
    const map = new Map();
    if (!plan) return map;
    for (const s of active) {
      const w = slotWarnings(s, { planSlots: active, roster: hasRoster ? roster : undefined, bookings, plan });
      if (w.length) map.set(s.id, w);
    }
    return map;
  });
  const NONE = [];
  const warningsFor = (slot) => warningsById.get(slot.id) || NONE;

  function byTime(a, b) {
    return (
      WEEK_ORDER.indexOf(Number(a.day_of_week)) - WEEK_ORDER.indexOf(Number(b.day_of_week)) ||
      minutesOf(a.start_time) - minutesOf(b.start_time) ||
      CLASS_ROOMS.indexOf(a.room) - CLASS_ROOMS.indexOf(b.room)
    );
  }
  const openSlots = $derived(
    active.filter((s) => rooms.includes(s.room) && !String(s.instructor || "").trim()).sort(byTime),
  );
  const checks = $derived.by(() => {
    const out = [];
    for (const s of [...active].filter((x) => rooms.includes(x.room)).sort(byTime)) {
      (warningsById.get(s.id) || []).forEach((w, i) => out.push({ slot: s, message: w.message, key: `${s.id}-${i}` }));
    }
    return out;
  });
  const railEmpty = $derived(!openSlots.length && !checks.length);
  const checkSlotCount = $derived(new Set(checks.map((c) => c.slot.id)).size);
  const recsFor = (slot) => recommendInstructors({ slot, planSlots: active, roster, typeStats }).recommended;

  const knownNames = $derived.by(() => {
    const names = new Map();
    for (const p of roster.instructors) names.set(nameKey(p.name), p.name);
    for (const s of active) for (const n of splitInstructors(s.instructor)) if (!names.has(nameKey(n))) names.set(nameKey(n), n);
    return [...names.values()].sort((a, b) => a.localeCompare(b));
  });
  const findKey = $derived.by(() => {
    const k = nameKey(findText);
    return k && knownNames.some((n) => nameKey(n) === k) ? k : "";
  });
  const findName = $derived(knownNames.find((n) => nameKey(n) === findKey) || "");
  const findCount = $derived(findKey ? (instructorLoad(active).get(findKey) || []).length : 0);

  /* ---------------- loading ---------------- */

  // The tables arrive with a database update; until then say so calmly.
  const MISSING_TABLE = new Set(["42P01", "PGRST205"]);

  let seq = 0;
  async function loadAll({ quiet = false } = {}) {
    const mine = ++seq;
    if (!quiet) phase = "loading";
    loadError = "";
    const [p, r, t] = await Promise.all([loadPlans(supabase), loadRosterRows(supabase), loadTypeStats(supabase)]);
    if (mine !== seq) return;
    if (MISSING_TABLE.has(p.code) || MISSING_TABLE.has(r.code)) {
      phase = "off";
      return;
    }
    if (p.error || r.error) {
      loadError = p.error || r.error;
      if (!quiet || phase !== "ready") phase = "error";
      return;
    }
    plans = p.data;
    rosterRows = r.data;
    typeStats = t.data;
    if (!viewMonth || !navMonthsFor(p.data).includes(viewMonth)) viewMonth = defaultMonth(p.data);
    phase = "ready";
    await loadMonth({ quiet, token: mine });
  }

  function navMonthsFor(list) {
    const sorted = [...list].map((x) => x.month).sort();
    if (!sorted.length) return [];
    const after = addMonths(sorted[sorted.length - 1], 1);
    const step = after > thisMonth || sorted.includes(thisMonth) ? after : thisMonth;
    return [...sorted, step];
  }

  function defaultMonth(list) {
    const months = navMonthsFor(list);
    if (!months.length) return "";
    const next = nextPlanMonth(today);
    if (months.includes(next)) return next;
    return currentPlan(list, today)?.month || months[months.length - 1];
  }

  let monthSeq = 0;
  async function loadMonth({ quiet = false, token = null } = {}) {
    const mine = ++monthSeq;
    const target = plans.find((p) => p.month === viewMonth) || null;
    if (!target) {
      slots = [];
      slotsPlanId = null;
      bookings = [];
      monthPhase = "ready";
      return;
    }
    if (!quiet || slotsPlanId !== target.id) monthPhase = "loading";
    monthError = "";
    const [s, b] = await Promise.all([loadPlanSlots(supabase, target.id), loadMonthBookings(supabase, target.month)]);
    if (mine !== monthSeq || (token !== null && token !== seq)) return;
    if (s.error) {
      monthError = s.error;
      monthPhase = "error";
      return;
    }
    slots = s.data;
    slotsPlanId = target.id;
    bookings = b.error ? [] : b.data;
    monthPhase = "ready";
  }

  onMount(() => loadAll());

  let seenVersion = untrack(() => dataVersion);
  $effect(() => {
    const v = dataVersion;
    untrack(() => {
      if (v === seenVersion) return;
      seenVersion = v;
      loadAll({ quiet: true });
    });
  });

  function goMonth(m) {
    if (!m || m === viewMonth) return;
    viewMonth = m;
    findText = "";
    actionError = "";
    loadMonth();
  }

  /* ---------------- writes ---------------- */

  function changed() {
    onChanged();
  }

  function putSlot(row) {
    const i = slots.findIndex((s) => s.id === row.id);
    slots = i === -1 ? [...slots, row] : slots.map((s) => (s.id === row.id ? row : s));
  }

  let toastTimer = null;
  function showToast(next) {
    toast = next;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (toast = null), 12000);
  }

  async function assign(slot, name) {
    if (!plan || assigningId) return;
    assigningId = slot.id;
    actionError = "";
    const prev = slot.instructor || null;
    const res = await savePlanSlot(supabase, plan.id, { ...slot, instructor: name });
    assigningId = null;
    if (res.error) {
      actionError = res.error;
      return;
    }
    putSlot(res.data);
    showToast({
      tone: "success",
      message: `${name} now has ${slotLabel(res.data)}.`,
      undo: () => undoAssign(res.data, prev),
    });
    changed();
  }

  async function undoAssign(slot, prevInstructor) {
    toast = null;
    const res = await savePlanSlot(supabase, plan.id, { ...slot, instructor: prevInstructor });
    if (res.error) {
      actionError = res.error;
      return;
    }
    putSlot(res.data);
    changed();
  }

  function openSlot(slot) {
    drawerTarget = { slot };
  }
  function addSlot({ room, day_of_week, start_time }) {
    drawerTarget = { slot: { room, day_of_week, start_time, class_type: "", instructor: null, duration_minutes: 60 } };
  }

  function handleSaved(row, prev) {
    putSlot(row);
    showToast({ tone: "success", message: prev ? `Saved ${slotLabel(row)}.` : `Added ${slotLabel(row)}.` });
    changed();
  }
  function handleDeleted(id) {
    const gone = slots.find((s) => s.id === id);
    slots = slots.filter((s) => s.id !== id);
    showToast({ tone: "success", message: gone ? `Removed ${slotLabel(gone)}.` : "Class removed." });
    changed();
  }

  async function setStatus(status) {
    if (!plan || statusBusy) return { error: null };
    statusBusy = true;
    actionError = "";
    const res = await setPlanStatus(supabase, plan.id, status);
    statusBusy = false;
    if (res.error) {
      actionError = res.error;
      return res;
    }
    plans = plans.map((p) => (p.id === res.data.id ? res.data : p));
    showToast({
      tone: "success",
      message: status === "final" ? `${monthLabel(plan.month)} is final.` : `${monthLabel(plan.month)} is open for changes again.`,
    });
    changed();
    return res;
  }

  async function removePlan() {
    if (!plan || deletingPlan) return;
    deletingPlan = true;
    const label = monthLabel(plan.month);
    const res = await deletePlan(supabase, plan.id);
    deletingPlan = false;
    confirmingDelete = false;
    if (res.error) {
      actionError = res.error;
      return;
    }
    viewMonth = "";
    showToast({ tone: "success", message: `The ${label} plan is deleted.` });
    await loadAll({ quiet: true });
    changed();
  }

  function downloadCsv() {
    if (!plan) return;
    const blob = new Blob([planToCsv(slots)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `lsp-schedule-${plan.month.slice(0, 7)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function openRefill(source) {
    refill = { source, key: Date.now() };
    refillOpen = true;
  }

  async function handleStarted(result) {
    refillOpen = false;
    startResult = result;
    viewMonth = result.month;
    findText = "";
    await loadAll({ quiet: phase === "ready" });
    changed();
  }

  const menuItems = $derived.by(() => {
    if (!plan) return [];
    const items = [];
    if (!readOnly) {
      items.push({ id: "upload", label: "Replace from an upload", icon: FileUp, onSelect: () => openRefill("upload") });
      if (previousPlan) {
        items.push({
          id: "copy",
          label: `Start over from ${monthLabel(previousPlan.month)}`,
          icon: CopyPlus,
          onSelect: () => openRefill("copy"),
        });
      }
    }
    items.push({ id: "csv", label: "Download CSV", icon: Download, onSelect: downloadCsv });
    if (!readOnly) {
      items.push({ id: "delete", label: "Delete plan", icon: Trash2, danger: true, separator: true, onSelect: () => (confirmingDelete = true) });
    }
    return items;
  });

  const summaryParts = $derived.by(() => {
    if (!plan) return [];
    const parts = [`${plural(summary.total, "class", "classes")} a week`, `${summary.open} open`, `${checkSlotCount} to check`, plural(summary.instructors, "instructor")];
    if (summary.changed) parts.push(`${plural(summary.changed, "change")} since it started`);
    return parts;
  });

  const resultLines = $derived.by(() => {
    const r = startResult;
    if (!r) return [];
    const lines = [];
    if (r.roster) {
      lines.push(
        `Roster: ${plural(r.roster.instructors_added, "new instructor")}, ${plural(r.roster.formats_added, "new format")} and ${plural(r.roster.checks_added, "format check mark")}.`,
      );
    }
    if (r.alsoCurrent) lines.push(`${monthLabel(r.alsoCurrent.month)} was saved too, with ${plural(r.alsoCurrent.created, "class", "classes")}.`);
    if (r.history) lines.push(`${plural(r.history.sent, "past session")} went to history.`);
    return lines;
  });
</script>

<div class="space-y-5">
  {#if phase === "loading"}
    <div class="space-y-3" aria-busy="true" aria-label="Loading the schedule">
      <Skeleton variant="text" class="h-8 w-64" />
      <Skeleton variant="text" class="w-96 max-w-full" />
      <div class="grid gap-5 pt-3 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <SkeletonCard lines={9} class="min-h-80" />
        <SkeletonCard lines={5} />
      </div>
    </div>
  {:else if phase === "off"}
    <p class="rounded-card border border-ink/8 bg-white px-4 py-3.5 text-sm text-ink/75 shadow-card">
      The schedule builder is not switched on yet. It needs a database update.
    </p>
  {:else if phase === "error"}
    <Banner tone="error" message={loadError} onRetry={() => loadAll()} />
  {:else if !plans.length}
    <!-- First run: nothing planned yet. -->
    <section class="rounded-card border border-ink/8 bg-white p-5 shadow-card md:p-7" aria-labelledby="schedule-first-title">
      <h3 id="schedule-first-title" class="text-xl font-bold text-ink">Plan the class schedule</h3>
      <p class="mt-1.5 max-w-2xl text-sm leading-6 text-ink/70">
        Each month gets a weekly timetable for La Villita and Gage Park. Start from what is running now in MarianaTek, then fill open slots and fix anything flagged.
      </p>
      {#if startResult === null && plans.length === 0}
        <div class="mt-6 border-t border-ink/8 pt-6">
          <ScheduleStartPanel
            {supabase}
            mode="start"
            {plans}
            {rosterRows}
            monthChoices={[thisMonth, addMonths(thisMonth, 1), addMonths(thisMonth, 2)]}
            initialSource="upload"
            onDone={handleStarted}
          />
        </div>
      {/if}
    </section>
  {:else}
    <!-- Header -->
    <div class="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
      <div class="min-w-0">
        <div class="flex items-center gap-1.5">
          <Button
            variant="ghost"
            size="sm"
            iconOnly
            icon={ChevronLeft}
            label={navIndex > 0 ? `Previous month, ${monthLabel(navMonths[navIndex - 1])}` : "No earlier month"}
            disabled={navIndex <= 0}
            onclick={() => goMonth(navMonths[navIndex - 1])}
          />
          <h3 class="min-w-[11.5rem] text-center text-2xl font-bold tabular-nums text-ink" aria-live="polite">{monthLabel(viewMonth)}</h3>
          <Button
            variant="ghost"
            size="sm"
            iconOnly
            icon={ChevronRight}
            label={navIndex < navMonths.length - 1 ? `Next month, ${monthLabel(navMonths[navIndex + 1])}` : "No later month"}
            disabled={navIndex >= navMonths.length - 1}
            onclick={() => goMonth(navMonths[navIndex + 1])}
          />
          <span class="ml-2">
            {#if plan}
              <Badge tone={plan.status === "final" ? "teal" : "gold"} size="xs">{plan.status === "final" ? "Final" : "Draft"}</Badge>
            {:else}
              <Badge tone="neutral" size="xs">Not started</Badge>
            {/if}
          </span>
        </div>
        {#if plan}
          <p class="mt-1 pl-1 text-sm text-ink/65">
            {sourceLine(plan)}{#if running?.id === plan.id}<span class="text-ink/40" aria-hidden="true">{" · "}</span><span class="font-medium text-ink/80">Running now</span>{/if}
          </p>
        {/if}
      </div>
      {#if plan}
        <div class="flex shrink-0 flex-wrap items-center gap-2">
          {#if readOnly}
            <Button variant="secondary" icon={LockOpen} loading={statusBusy} onclick={() => setStatus("draft")}>Reopen</Button>
          {:else}
            <Button variant="primary" loading={statusBusy} onclick={() => setStatus("final")}>Mark final</Button>
          {/if}
          <ScheduleMoreMenu items={menuItems} />
        </div>
      {/if}
    </div>

    {#if actionError}
      <Banner tone="error" message={actionError} onDismiss={() => (actionError = "")} />
    {/if}

    {#if startResult && plan && startResult.month === plan.month}
      <section class="rounded-card border border-green-200 bg-green-50/70 px-4 py-3.5 text-sm text-green-900" aria-label="What was created" role="status">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0 space-y-1 leading-5">
            <p class="font-semibold">
              {monthLabel(startResult.month)} is ready with {plural(startResult.created, "class", "classes")}.
            </p>
            {#each resultLines as line, i (i)}
              <p>{line}</p>
            {/each}
            {#if startResult.skipped.length}
              <p class="pt-1 font-semibold text-amber-900">Left out ({startResult.skipped.length}):</p>
              <ul class="space-y-0.5 text-amber-900">
                {#each startResult.skipped as s, i (i)}
                  <li>{slotLabel(s)} · {s.class_type}: {s.reason}</li>
                {/each}
              </ul>
            {/if}
            {#if startResult.historyError}
              <p class="text-amber-900">The plan is saved, but the past sessions did not go to history: {startResult.historyError}</p>
            {/if}
          </div>
          <button
            type="button"
            class="-m-1 grid h-7 w-7 shrink-0 place-items-center rounded text-green-900/60 hover:text-green-900"
            aria-label="Dismiss"
            onclick={() => (startResult = null)}
          >
            <X class="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </section>
    {/if}

    {#if !plan}
      <!-- An unplanned month: start it here. -->
      <section class="rounded-card border border-ink/8 bg-white p-5 shadow-card md:p-6" aria-label={`Start ${monthLabel(viewMonth)}`}>
        <p class="mb-5 max-w-2xl text-sm leading-6 text-ink/70">
          There is no plan for {monthLabel(viewMonth)} yet. {latest ? `Copying ${monthLabel(latest.month)} is the quickest start. An upload picks up changes made in MarianaTek since then.` : "Start it from an upload, or blank."}
        </p>
        <ScheduleStartPanel {supabase} mode="start" {plans} {rosterRows} month={viewMonth} onDone={handleStarted} />
      </section>
    {:else if monthPhase === "loading"}
      <div class="grid gap-5 xl:grid-cols-[minmax(0,1fr)_20rem]" aria-busy="true">
        <SkeletonCard lines={10} class="min-h-96" />
        <SkeletonCard lines={5} />
      </div>
    {:else if monthPhase === "error"}
      <Banner tone="error" message={monthError} onRetry={() => loadMonth()} />
    {:else}
      <p class="text-sm tabular-nums text-ink/75">{summaryParts.join(" · ")}</p>

      <!-- Tools -->
      <div class="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center">
        <Tabs tabs={ROOM_TABS} bind:active={roomFilter} variant="segmented" label="Rooms shown" hasPanels={false} />
        <div class="relative w-full md:w-72">
          <label for="schedule-find" class="sr-only">Find an instructor</label>
          <input
            id="schedule-find"
            class="input pr-9"
            type="text"
            list="schedule-find-names"
            placeholder="Find an instructor"
            autocomplete="off"
            bind:value={findText}
          />
          <datalist id="schedule-find-names">
            {#each knownNames as n (n)}
              <option value={n}></option>
            {/each}
          </datalist>
          {#if findText}
            <button
              type="button"
              class="absolute right-1.5 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded text-ink/50 hover:text-ink"
              aria-label="Clear the instructor search"
              onclick={() => (findText = "")}
            >
              <X class="h-4 w-4" aria-hidden="true" />
            </button>
          {/if}
        </div>
        <label class="inline-flex min-h-10 cursor-pointer items-center gap-2.5 text-sm font-medium text-ink/80 md:ml-auto">
          <span class="relative inline-flex h-5 w-9 shrink-0 items-center">
            <input type="checkbox" role="switch" class="peer sr-only" bind:checked={showChanges} />
            <span class="absolute inset-0 rounded-full bg-ink/15 transition-colors peer-checked:bg-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent"></span>
            <span class="absolute left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform peer-checked:translate-x-4"></span>
          </span>
          Show changes
        </label>
      </div>
      {#if findKey}
        <p class="-mt-1 text-sm text-ink/75" role="status">
          <span class="font-semibold text-ink">{findName}</span>
          {findCount ? `teaches ${findCount} a week` : "has no classes in this plan"}.
        </p>
      {/if}

      {#if toast}
        <Banner
          tone={toast.tone}
          message={toast.message}
          onRetry={toast.undo || null}
          retryLabel="Undo"
          onDismiss={() => (toast = null)}
        />
      {/if}

      <div class="grid items-start gap-5 {railEmpty ? '' : 'xl:grid-cols-[minmax(0,1fr)_20rem]'}">
        {#if railEmpty}
          <p class="flex items-center gap-2 text-sm text-ink/75" role="status">
            <CircleCheck class="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
            Every class has an instructor and nothing needs checking.
          </p>
        {:else}
          <aside class="xl:order-2" aria-label="Needs attention">
            <!-- Phones: one summary row, so the timetable stays near the top. -->
            <div class="rounded-card border border-ink/8 bg-white shadow-card lg:hidden">
              <button
                type="button"
                class="flex min-h-12 w-full items-center justify-between gap-3 px-4 py-2.5 text-left"
                aria-expanded={railOpen}
                aria-controls="attention-phone"
                onclick={() => (railOpen = !railOpen)}
              >
                <span class="min-w-0">
                  <span class="block text-sm font-bold text-ink">Needs attention</span>
                  <span class="block text-[13px] tabular-nums text-ink/70">{openSlots.length} open · {checks.length} to check</span>
                </span>
                <span class="inline-flex shrink-0 items-center gap-1 text-[13px] font-semibold text-accent-strong">
                  {railOpen ? "Hide" : "Show"}
                  <ChevronDown class="h-4 w-4 transition-transform {railOpen ? 'rotate-180' : ''}" aria-hidden="true" />
                </span>
              </button>
              {#if railOpen}
                <div id="attention-phone">
                  <ScheduleAttentionRail
                    bare
                    {openSlots}
                    {checks}
                    {roster}
                    {recsFor}
                    {readOnly}
                    busyId={assigningId}
                    onAssign={assign}
                    onOpen={openSlot}
                  />
                </div>
              {/if}
            </div>
            <div class="hidden lg:block">
              <ScheduleAttentionRail
                {openSlots}
                {checks}
                {roster}
                {recsFor}
                {readOnly}
                busyId={assigningId}
                onAssign={assign}
                onOpen={openSlot}
              />
            </div>
          </aside>
        {/if}

        <div class="min-w-0 xl:order-1">
          <div class="hidden space-y-5 lg:block">
            {#each rooms as room (room)}
              <ScheduleRoomTable
                {room}
                {plan}
                slots={active}
                {roster}
                {warningsFor}
                {showChanges}
                {findKey}
                {readOnly}
                onOpen={openSlot}
                onAdd={addSlot}
              />
            {/each}
          </div>
          <div class="lg:hidden">
            <ScheduleDayList
              slots={active}
              {rooms}
              {roster}
              {warningsFor}
              {showChanges}
              {findKey}
              {readOnly}
              onOpen={openSlot}
              onAdd={addSlot}
            />
          </div>
        </div>
      </div>
    {/if}
  {/if}
</div>

<ScheduleSlotDrawer
  {supabase}
  target={drawerTarget}
  {plan}
  planSlots={active}
  {roster}
  {typeStats}
  {bookings}
  {readOnly}
  onClose={() => (drawerTarget = null)}
  onSaved={handleSaved}
  onDeleted={handleDeleted}
  onReopen={() => setStatus("draft")}
/>

<SlideOver
  open={refillOpen}
  title={refill?.source === "copy" && previousPlan ? `Start over from ${monthLabel(previousPlan.month)}` : "Replace from an upload"}
  eyebrow={plan ? `Draft plan · ${monthLabel(plan.month)}` : ""}
  width="min(100vw, 46rem)"
  closeLabel="Close"
  onClose={() => (refillOpen = false)}
  onClosed={() => (refill = null)}
>
  {#if refill && plan}
    {#key refill.key}
      <div class="px-5 py-5">
        <ScheduleStartPanel
          {supabase}
          mode="refill"
          {plans}
          {rosterRows}
          {plan}
          slotCount={active.length}
          initialSource={refill.source}
          onDone={handleStarted}
          onCancel={() => (refillOpen = false)}
        />
      </div>
    {/key}
  {/if}
</SlideOver>

<ConfirmDialog
  open={confirmingDelete}
  title={plan ? `Delete the ${monthLabel(plan.month)} plan?` : "Delete this plan?"}
  message={plan
    ? `Its ${plural(active.length, "class", "classes")} go with it, including every instructor assigned here.${previousPlan ? ` ${monthLabel(previousPlan.month)} runs on in its place until the next plan.` : ""} This cannot be undone.`
    : ""}
  confirmLabel="Delete plan"
  tone="danger"
  busy={deletingPlan}
  onConfirm={removePlan}
  onCancel={() => (confirmingDelete = false)}
/>
