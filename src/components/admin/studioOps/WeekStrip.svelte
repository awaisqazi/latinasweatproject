<!--
  Shift Tasks: the week strip, Monday to Sunday. Each day shows how many tasks
  are assigned and a small dot when that date has its own changes. The parent
  owns the dates, the selection and the unsaved-changes check.
-->
<script>
  import { ChevronLeft, ChevronRight } from "@lucide/svelte";
  import Button from "../ui/Button.svelte";
  import { dayCell, longDay, weekLabel } from "../../../lib/dashboard/shiftTasks.js";

  let {
    dates = [],
    today = "",
    selected = "",
    plans = {},
    loading = false,
    onSelect = () => {},
    onPrev = () => {},
    onNext = () => {},
    onThisWeek = () => {},
  } = $props();

  const cells = $derived(
    dates.map((date) => {
      const plan = plans[date];
      const count = plan && Array.isArray(plan.assigned) ? plan.assigned.length : null;
      return { ...dayCell(date, today), count, own: plan?.source === "date" };
    }),
  );
  const anyOwn = $derived(cells.some((c) => c.own));
  const isThisWeek = $derived(dates.includes(today));

  function ariaFor(cell) {
    const bits = [longDay(cell.date, today)];
    if (cell.isToday) bits.push("today");
    if (cell.count !== null) bits.push(cell.count === 1 ? "1 task" : `${cell.count} tasks`);
    if (cell.own) bits.push("changed for that day only");
    return bits.join(", ");
  }

  function cellClass(cell) {
    if (cell.date === selected) return "border-ink bg-ink text-white";
    if (cell.isToday) return "border-accent bg-white text-accent-strong hover:bg-accent-soft";
    return "border-ink/12 bg-white text-ink hover:border-ink/30";
  }
</script>

<div aria-busy={loading || undefined}>
  <div class="flex items-center gap-2">
    <Button iconOnly icon={ChevronLeft} label="Previous week" class="h-11! w-11!" onclick={onPrev} />
    <p class="min-w-0 flex-1 text-center text-sm font-semibold text-ink" aria-live="polite">
      {weekLabel(dates)}
    </p>
    <Button iconOnly icon={ChevronRight} label="Next week" class="h-11! w-11!" onclick={onNext} />
  </div>

  <div class="mt-3 grid grid-cols-7 gap-1 sm:gap-2" role="group" aria-label="Pick a day">
    {#each cells as cell (cell.date)}
      <button
        type="button"
        class="flex min-h-[4.5rem] min-w-0 flex-col items-center justify-center gap-0.5 rounded-control border px-0.5 py-2 transition-colors {cellClass(cell)}"
        aria-pressed={cell.date === selected}
        aria-current={cell.isToday ? "date" : undefined}
        aria-label={ariaFor(cell)}
        onclick={() => onSelect(cell.date)}
      >
        <span class="text-xs font-semibold" aria-hidden="true">{cell.isToday ? "Today" : cell.short}</span>
        <span class="text-lg font-bold leading-6 tabular-nums" aria-hidden="true">{cell.day}</span>
        <span class="flex h-4 items-center gap-1 text-xs tabular-nums {cell.date === selected ? 'text-white/80' : 'text-ink/60'}" aria-hidden="true">
          {#if cell.count !== null}
            {cell.count}<span class="hidden sm:inline">{cell.count === 1 ? " task" : " tasks"}</span>
          {/if}
          {#if cell.own}<span class="h-1.5 w-1.5 rounded-full bg-current"></span>{/if}
        </span>
      </button>
    {/each}
  </div>

  <div class="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-ink/60">
    <p>
      {#if anyOwn}
        <span class="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-current align-middle" aria-hidden="true"></span>
        Changed for that day only
      {/if}
    </p>
    {#if !isThisWeek}
      <button
        type="button"
        class="min-h-11 font-semibold text-accent-strong underline underline-offset-2 hover:no-underline"
        onclick={onThisWeek}
      >
        Back to this week
      </button>
    {/if}
  </div>
</div>
