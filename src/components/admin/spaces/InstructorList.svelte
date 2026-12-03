<!--
  Instructors tab, List view: one compact row per instructor that opens in
  place. Which rows are open lives in InstructorsTab (openIds), so it
  survives searching, filtering and reloads.
  Names, notes and formats come from the database: text only, never {@html}.
-->
<script>
  import { onMount } from "svelte";
  import InstructorRow from "./InstructorRow.svelte";
  import { nameKey } from "../../../lib/dashboard/scheduleBuilder.js";

  let {
    people = [],
    groups = [], // [{ room, label, formats }]
    roster = null,
    load = new Map(), // instructorLoad() of the reference plan
    planName = "", // "December", or "" when there is no plan
    openIds = new Set(),
    allOpen = false, // every shown row is open
    onToggleAll = () => {},
    onToggleOpen = () => {},
    onToggle = () => {},
    onOpen = () => {},
  } = $props();

  let reduceMotion = $state(false);
  onMount(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    reduceMotion = mq.matches;
    const update = () => (reduceMotion = mq.matches);
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  });
</script>

<div class="ins-list overflow-hidden rounded-card border border-ink/8 bg-white shadow-card">
  <div class="ins-head hidden border-b border-ink/10 text-[12px] font-semibold text-ink/60 md:grid">
    <span class="col-start-2 col-end-4 flex items-baseline gap-4">
      Instructor
      <button
        type="button"
        class="-my-1 inline-flex min-h-6 items-center rounded px-0.5 text-[12px] font-semibold text-accent-strong underline-offset-2 hover:underline"
        onclick={onToggleAll}
      >
        {allOpen ? "Close all" : "Open all"}
      </button>
    </span>
    <span>Checked off for</span>
    <span class="text-right">{planName ? `${planName} plan` : "Plan"}</span>
  </div>
  <ul class="divide-y divide-ink/[0.07]" aria-label="Instructors">
    {#each people as person (person.id)}
      <InstructorRow
        {person}
        {groups}
        {roster}
        {planName}
        {reduceMotion}
        slots={load.get(nameKey(person.name)) || []}
        open={openIds.has(person.id)}
        {onToggleOpen}
        {onToggle}
        {onOpen}
      />
    {/each}
  </ul>
</div>

<style>
  .ins-list {
    --ins-cols: 1rem 2rem minmax(0, 15rem) minmax(0, 1fr) 8.5rem;
  }
  .ins-head {
    grid-template-columns: var(--ins-cols);
    column-gap: 0.75rem;
    align-items: end;
    padding: 0.625rem 1rem 0.5rem;
  }
</style>
