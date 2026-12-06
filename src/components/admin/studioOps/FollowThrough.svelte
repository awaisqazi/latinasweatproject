<!--
  Shift Checklists, tab "Follow-through": per coordinator, over a date range,
  how many shifts they worked, signed off, left assigned tasks open, and of
  those, without a note. A record to have a conversation from, so the wording
  stays plain. Reads studio_ops_followthrough (loadFollowthrough).
  Names come from the time clock or the checklist: text only, never {@html}.
-->
<script>
  import { onMount, untrack } from "svelte";
  import { UsersRound } from "@lucide/svelte";
  import Banner from "../ui/Banner.svelte";
  import Button from "../ui/Button.svelte";
  import DataTable from "../ui/DataTable.svelte";
  import EmptyState from "../ui/EmptyState.svelte";
  import {
    addDays,
    clockText,
    followAssignedText,
    followStatusText,
    formatDay,
    loadFollowthrough,
    shiftsFor,
    sinceDateFor,
    summariseFollowthrough,
  } from "../../../lib/dashboard/studioOps.js";

  let { supabase, slug, today = "", refreshKey = 0, opening = "", onOpenRun = () => {} } = $props();

  const COLUMNS = [
    { key: "name", label: "Coordinator" },
    { key: "shifts", label: "Shifts", class: "tabular-nums" },
    { key: "signedOff", label: "Signed off", class: "tabular-nums" },
    { key: "withOpen", label: "Left assigned tasks", class: "tabular-nums" },
    { key: "unexplained", label: "Of those, no note", class: "tabular-nums" },
    { key: "noSignoff", label: "No sign-off", class: "tabular-nums" },
  ];
  const MAX_DAYS = 120;

  const initialTo = untrack(() => today);
  let from = $state(addDays(initialTo, -29) || sinceDateFor(30));
  let to = $state(initialTo);
  let phase = $state("loading"); // loading | error | ready
  let errorMessage = $state("");
  let rangeError = $state("");
  let rows = $state.raw([]);
  let selectedKey = $state("");

  const people = $derived(summariseFollowthrough(rows));
  const person = $derived(people.find((p) => p.key === selectedKey) || null);
  const shifts = $derived(person ? shiftsFor(rows, person.key) : []);

  function checkRange() {
    if (!from || !to) return "Pick both dates.";
    if (from > to) return "The first date must come before the second.";
    const days = (Date.parse(to) - Date.parse(from)) / 86400000 + 1;
    if (days > MAX_DAYS) return `Pick a range of ${MAX_DAYS} days or less.`;
    return "";
  }

  let seq = 0;
  async function load() {
    rangeError = checkRange();
    if (rangeError) return;
    const mine = ++seq;
    if (phase !== "ready") phase = "loading";
    errorMessage = "";
    const res = await loadFollowthrough(supabase, { slug, from, to });
    if (mine !== seq) return;
    if (res.error) {
      errorMessage = res.error;
      if (phase !== "ready") phase = "error";
      return;
    }
    rows = res.rows;
    if (selectedKey && !summariseFollowthrough(res.rows).some((p) => p.key === selectedKey)) selectedKey = "";
    phase = "ready";
  }

  function pick(row) {
    selectedKey = selectedKey === row.key ? "" : row.key;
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

  const tableRows = $derived(people.map((p) => ({ ...p, id: p.key })));
</script>

<div class="space-y-4">
  <p class="text-sm leading-6 text-ink/70">
    Each coordinator's shifts from the time clock and the checklists: whether they signed off, and whether the tasks
    picked for that day were done or explained. Pick a name to see their shifts.
  </p>

  <div class="flex flex-wrap items-end gap-3">
    <div>
      <label for="ft-from" class="block text-sm font-semibold text-ink">From</label>
      <input id="ft-from" type="date" class="input mt-1.5 min-h-11" bind:value={from} max={to || undefined} onchange={load} />
    </div>
    <div>
      <label for="ft-to" class="block text-sm font-semibold text-ink">To</label>
      <input id="ft-to" type="date" class="input mt-1.5 min-h-11" bind:value={to} min={from || undefined} onchange={load} />
    </div>
  </div>
  {#if rangeError}
    <p class="text-sm font-medium text-red-700" role="alert">{rangeError}</p>
  {/if}

  {#if errorMessage}
    <Banner tone="error" message={errorMessage} onRetry={load} />
  {/if}

  {#if phase === "loading"}
    <DataTable columns={COLUMNS} rows={[]} loading={true} />
  {:else if phase === "ready"}
    {#if !people.length}
      <EmptyState
        title="No coordinator shifts in these dates"
        message="Shifts show up here once coordinators clock in on the time clock or fill in the checklist."
        icon={UsersRound}
      />
    {:else}
      <DataTable columns={COLUMNS} rows={tableRows} onRowClick={pick} minWidth="760px" />
    {/if}

    {#if person}
      <section class="rounded-card border border-ink/8 bg-white p-4 shadow-card md:p-5" aria-labelledby="ft-person">
        <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h4 id="ft-person" class="text-base font-bold text-ink">Shifts for {person.name}</h4>
          <button
            type="button"
            class="min-h-9 text-sm font-semibold text-accent-strong underline underline-offset-2 hover:no-underline"
            onclick={() => (selectedKey = "")}
          >
            Close
          </button>
        </div>
        <ul class="mt-2 divide-y divide-ink/8">
          {#each shifts as s, i (s.punch_id || s.run_id || i)}
            {@const assigned = followAssignedText(s)}
            {@const clock = clockText(s)}
            <li class="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div class="min-w-0 text-sm leading-6">
                <p class="font-semibold text-ink">{formatDay(s.shift_date, today)}{#if clock}<span class="font-normal text-ink/70">, {clock}</span>{/if}</p>
                <p class="text-ink/75">
                  {followStatusText(s)}{#if assigned}. Assigned tasks: {assigned}{/if}{#if s.source === "kiosk"}. From the time clock iPad{/if}
                </p>
              </div>
              {#if s.run_id}
                <Button
                  size="sm"
                  variant="secondary"
                  class="min-h-11! self-start sm:self-auto"
                  loading={opening === s.run_id}
                  onclick={() => onOpenRun(s.run_id)}
                >
                  View checklist
                </Button>
              {/if}
            </li>
          {/each}
        </ul>
      </section>
    {/if}
  {/if}
</div>
