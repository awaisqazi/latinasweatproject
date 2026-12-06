<!--
  Dashboard module `studio_ops`: read the shift checklists coordinators submit
  at /checklist. Reads public.studio_ops_runs under RLS (select and delete).
  Contract: src/lib/opsManual/README.md.

  Coordinator names and both notes come from the public: text only, never
  {@html}.
-->
<script>
  import { onMount, untrack } from "svelte";
  import { CalendarCheck, ClipboardCheck, ClipboardX, MessageSquareText } from "@lucide/svelte";
  import Banner from "../ui/Banner.svelte";
  import Button from "../ui/Button.svelte";
  import DataTable from "../ui/DataTable.svelte";
  import EmptyState from "../ui/EmptyState.svelte";
  import SkeletonCard from "../ui/SkeletonCard.svelte";
  import StatCard from "../ui/StatCard.svelte";
  import Tabs from "../ui/Tabs.svelte";
  import RunDrawer from "./RunDrawer.svelte";
  import FollowThrough from "./FollowThrough.svelte";
  import {
    STUDIO_SLUG,
    chicagoDate,
    compareRunsNewestFirst,
    coordinatorText,
    formatDateTime,
    loadRun,
    loadRuns,
    runStatus,
    sinceDateFor,
    staffNotes,
    summarize,
    tableRow,
  } from "../../../lib/dashboard/studioOps.js";

  // `profile` is part of the module contract; this view does not need it.
  // `slug` lets the DEV harness pick the log.
  let { supabase, profile = null, refreshKey = 0, slug: slugProp = "" } = $props();

  // The real log is "studio". In dev only, ?opsSlug=studio-dev reads the
  // throwaway copy; a production build drops this branch.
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

  const RANGE_TABS = [
    { id: "7", label: "7 days" },
    { id: "30", label: "30 days" },
    { id: "90", label: "90 days" },
  ];
  const VIEW_TABS = [
    { id: "sc-runs", label: "Checklists" },
    { id: "sc-notes", label: "Notes for staff" },
    { id: "sc-follow", label: "Follow-through" },
  ];
  const COLUMNS = [
    { key: "date", label: "Date", sortable: true },
    { key: "coordinator", label: "Coordinator" },
    { key: "shift", label: "Shift" },
    { key: "assigned", label: "Assigned" },
    { key: "done", label: "All tasks", class: "tabular-nums", hideBelow: "xl" },
    { key: "notes", label: "Notes", hideBelow: "lg" },
    { key: "from", label: "From", hideBelow: "lg" },
    { key: "status", label: "Status" },
  ];

  let range = $state("30");
  let view = $state("sc-runs");
  let phase = $state("loading"); // loading | error | ready
  let refreshing = $state(false);
  let errorMessage = $state("");
  let runs = $state.raw([]);
  let loadedDays = $state(30);
  let now = $state.raw(new Date());
  let sortDirection = $state("desc");
  let selected = $state.raw(null);

  const today = $derived(chicagoDate(now));
  const stats = $derived(summarize(runs, { days: loadedDays }));
  const notes = $derived(staffNotes(runs));
  const rows = $derived.by(() => {
    const sorted = [...runs].sort(compareRunsNewestFirst);
    if (sortDirection === "asc") sorted.reverse();
    return sorted.map((run) => tableRow(run, now, today));
  });

  let loadSeq = 0;
  async function load() {
    const mine = ++loadSeq;
    const days = Number(range) || 30;
    if (phase !== "ready") phase = "loading";
    refreshing = true;
    errorMessage = "";
    const stamp = new Date();
    const res = await loadRuns(supabase, { slug, sinceDate: sinceDateFor(days, stamp) });
    if (mine !== loadSeq) return;
    refreshing = false;
    if (res.error) {
      errorMessage = res.error;
      if (phase !== "ready") phase = "error";
      return;
    }
    now = stamp;
    runs = res.rows;
    loadedDays = days;
    phase = "ready";
  }

  function changeRange(id) {
    range = id;
    phase = "loading";
    load();
  }

  function onSort() {
    sortDirection = sortDirection === "desc" ? "asc" : "desc";
  }

  function openRun(run) {
    selected = run;
  }

  // Follow-through lists shifts outside the loaded range too, so the run is
  // read on its own before the drawer opens.
  let opening = $state("");
  let openError = $state("");
  async function openRunById(id) {
    if (!id || opening) return;
    const known = runs.find((r) => r.id === id);
    if (known) {
      openRun(known);
      return;
    }
    opening = id;
    openError = "";
    const res = await loadRun(supabase, id);
    opening = "";
    if (res.error) {
      openError = res.error;
      return;
    }
    openRun(res.run);
  }

  function handleDeleted() {
    load();
  }

  onMount(load);

  let seenKey = untrack(() => refreshKey);
  $effect(() => {
    const key = refreshKey;
    untrack(() => {
      if (key === seenKey) return;
      seenKey = key;
      load();
    });
  });

  const rangeWords = $derived(`the last ${loadedDays} days`);
</script>

<section class="space-y-6" aria-labelledby="sc-title">
  <div class="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
    <div class="min-w-0">
      <h3 id="sc-title" class="text-2xl font-bold text-ink">Shift Checklists</h3>
      <p class="mt-1 text-sm leading-6 text-ink/65">
        What coordinators tick and submit at the end of each shift.
        <a href="/checklist/" target="_blank" rel="noopener" class="font-semibold text-accent-strong underline underline-offset-2 hover:no-underline">Open the checklist</a>
        <span class="text-ink/40" aria-hidden="true">·</span>
        <a href="/operations/" target="_blank" rel="noopener" class="font-semibold text-accent-strong underline underline-offset-2 hover:no-underline">Open the manual</a>
        <span class="text-ink/40" aria-hidden="true">·</span>
        <a href="#shift-tasks" class="font-semibold text-accent-strong underline underline-offset-2 hover:no-underline">Set today's tasks</a>
      </p>
    </div>
    <div class="md:shrink-0">
      <Tabs
        tabs={RANGE_TABS}
        active={range}
        onChange={changeRange}
        variant="segmented"
        label="Date range"
        hasPanels={false}
      />
    </div>
  </div>

  {#if slug !== STUDIO_SLUG}
    <Banner tone="warning" message="You are reading the test log ({slug}), not the real one." />
  {/if}

  {#if errorMessage}
    <Banner tone="error" message={errorMessage} onRetry={load} />
  {/if}

  {#if phase === "loading"}
    <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {#each Array(4) as _, i (i)}
        <SkeletonCard lines={2} />
      {/each}
    </div>
    <DataTable columns={COLUMNS} rows={[]} loading={true} />
  {:else if phase === "ready"}
    <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard label="Checklists submitted" value={stats.submitted} icon={ClipboardCheck} tone="teal" hint={`In ${rangeWords}`} />
      <StatCard
        label="Days covered"
        value={`${stats.daysWithSubmitted} of ${stats.days}`}
        icon={CalendarCheck}
        tone="gold"
        hint="With a submitted checklist"
      />
      <StatCard label="Notes for staff" value={stats.staffNotes} icon={MessageSquareText} tone="neutral" hint={`In ${rangeWords}`} />
      <StatCard
        label="Not submitted"
        value={stats.notSubmitted}
        icon={ClipboardX}
        tone={stats.notSubmitted > 0 ? "rose" : "neutral"}
        hint="Started, never sent"
      />
    </div>

    <div class="space-y-4">
      <Tabs tabs={VIEW_TABS} bind:active={view} variant="underline" label="Shift checklist views" />

      {#if view === "sc-runs"}
        <div role="tabpanel" id="tabpanel-sc-runs" aria-labelledby="tab-sc-runs" aria-busy={refreshing || undefined}>
          {#if !rows.length}
            <EmptyState
              title={`No checklists in ${rangeWords}`}
              message="Coordinators fill these in at latinasweatproject.com/checklist. Each one shows up here as soon as it is started."
              icon={ClipboardCheck}
            />
          {:else}
            <DataTable
              columns={COLUMNS}
              {rows}
              onRowClick={(row) => openRun(row.run)}
              sortField="date"
              {sortDirection}
              {onSort}
              minWidth="820px"
            />
          {/if}
        </div>
      {:else if view === "sc-follow"}
        <div role="tabpanel" id="tabpanel-sc-follow" aria-labelledby="tab-sc-follow">
          {#if openError}
            <Banner tone="error" class="mb-4" message={openError} onDismiss={() => (openError = "")} />
          {/if}
          <FollowThrough {supabase} {slug} {today} {refreshKey} {opening} onOpenRun={openRunById} />
        </div>
      {:else}
        <div role="tabpanel" id="tabpanel-sc-notes" aria-labelledby="tab-sc-notes" aria-busy={refreshing || undefined}>
          {#if !notes.length}
            <EmptyState
              title={`No notes for staff in ${rangeWords}`}
              message="When a coordinator writes a note for staff on their checklist, it shows up here."
              icon={MessageSquareText}
            />
          {:else}
            <ul class="space-y-3">
              {#each notes as run (run.id)}
                <li class="rounded-card border border-ink/8 bg-white p-4 shadow-card">
                  <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <p class="font-semibold text-ink">{coordinatorText(run)}</p>
                    <p class="text-xs text-ink/60">
                      {formatDateTime(run.submitted_at || run.updated_at || run.started_at, today)}{#if !run.submitted_at}{runStatus(run, now) === "in-progress" ? " · In progress" : " · Not submitted"}{/if}
                    </p>
                  </div>
                  <p class="mt-2 whitespace-pre-line break-words text-sm leading-6 text-ink/85">{run.staff_note}</p>
                  <div class="mt-3">
                    <Button size="sm" variant="secondary" onclick={() => openRun(run)}>View checklist</Button>
                  </div>
                </li>
              {/each}
            </ul>
          {/if}
        </div>
      {/if}
    </div>
  {/if}
</section>

<RunDrawer
  {supabase}
  run={selected}
  {today}
  onClose={() => (selected = null)}
  onDeleted={handleDeleted}
/>
