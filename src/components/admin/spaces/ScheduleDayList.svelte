<!--
  Schedule tab below lg: a day switcher and that day's classes by time, the
  room named on each row. Same cells and drawer as the room tables.
-->
<script module>
  function todayDow() {
    const d = new Date().getDay();
    return Number.isInteger(d) ? d : 1;
  }
</script>

<script>
  import { Plus } from "@lucide/svelte";
  import { DOW_FULL, DOW_LABELS } from "../../../lib/dashboard/spacesAdmin.js";
  import {
    WEEK_ORDER,
    describeChange,
    minutesOf,
    nameKey,
    splitInstructors,
  } from "../../../lib/dashboard/scheduleBuilder.js";
  import ScheduleCell from "./ScheduleCell.svelte";
  import { formatKey, time12 } from "./scheduleUi.js";

  let {
    slots = [],
    rooms = [],
    roster = null,
    warningsFor = () => [],
    showChanges = false,
    findKey = "",
    readOnly = false,
    keepSpace = false, // read only for a moment (someone picked up, a preview): keep the footer's space so nothing jumps
    extrasFor = null, // (slot) => cell extras, assign from requests
    onPick = null, // set while someone is picked up or a draft is previewed
    markDays = null, // Set of days to mark instead of open days (the picked-up person's picks)
    day = $bindable(todayDow()),
    onOpen = () => {},
    onAdd = () => {},
  } = $props();


  const active = $derived(slots.filter((s) => s.active !== false && rooms.includes(s.room)));
  const counts = $derived.by(() => {
    const out = new Map(WEEK_ORDER.map((d) => [d, 0]));
    for (const s of active) out.set(Number(s.day_of_week), (out.get(Number(s.day_of_week)) || 0) + 1);
    return out;
  });
  const openDays = $derived(new Set(active.filter((s) => !String(s.instructor || "").trim()).map((s) => Number(s.day_of_week))));
  const list = $derived(
    active
      .filter((s) => Number(s.day_of_week) === day)
      .sort((a, b) => minutesOf(a.start_time) - minutesOf(b.start_time) || rooms.indexOf(a.room) - rooms.indexOf(b.room)),
  );
  const tints = $derived.by(() => {
    const map = new Map();
    for (const r of rooms) {
      for (const f of formatKey(slots, r)) map.set(`${r}|${f.key}`, f.fill);
    }
    return map;
  });

  function highlightFor(slot) {
    if (!findKey) return null;
    return splitInstructors(slot.instructor).some((n) => nameKey(n) === findKey) ? "match" : "dim";
  }
</script>

<div>
  <!-- The day switcher stays under the dashboard header (and the assign bar) while the day's classes scroll. -->
  <div class="sticky z-[12] -mx-1 bg-canvas px-1 py-1" style="top: calc(var(--sched-top, 0px) + var(--sched-bar, 0px))" data-day-head>
  <div class="grid grid-cols-7 gap-1 rounded-control border border-ink/10 bg-ink/[0.04] p-1" role="group" aria-label="Day">
    {#each WEEK_ORDER as d (d)}
      <button
        type="button"
        class="relative flex min-h-12 flex-col items-center justify-center rounded-[6px] text-sm font-semibold transition-colors {day === d ? 'bg-white text-ink shadow-card' : 'text-ink/65 hover:text-ink'}"
        aria-pressed={day === d}
        aria-label={`${DOW_FULL[d]}, ${counts.get(d) || 0} classes`}
        onclick={() => (day = d)}
      >
        {DOW_LABELS[d]}
        <span class="text-[11px] font-medium tabular-nums text-ink/60">{counts.get(d) || 0}</span>
        {#if markDays}
          {#if markDays.has(d)}
            <span class="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true"></span>
          {/if}
        {:else if openDays.has(d)}
          <span class="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-brand-strong" aria-hidden="true"></span>
        {/if}
      </button>
    {/each}
  </div>
  </div>

  <section class="mt-2 rounded-card border border-ink/8 bg-white shadow-card" aria-label={`${DOW_FULL[day]} classes`}>
    <h3 class="border-b border-ink/8 px-4 py-3 text-base font-bold text-ink">{DOW_FULL[day]}</h3>
    {#if list.length}
      <ul class="divide-y divide-ink/[0.06]">
        {#each list as slot (slot.id)}
          <li class="flex items-stretch gap-3 px-3 py-1.5">
            <span class="w-[4.25rem] shrink-0 pt-3 text-[12.5px] font-medium tabular-nums text-ink/70">{time12(slot.start_time)}</span>
            <div class="min-w-0 flex-1">
              <ScheduleCell
                {slot}
                {roster}
                tint={tints.get(`${slot.room}|${nameKey(slot.class_type)}`) || "#ffffff"}
                warnings={warningsFor(slot)}
                change={describeChange(slot)}
                showChange={showChanges}
                highlight={highlightFor(slot)}
                {readOnly}
                showRoom={true}
                extras={extrasFor ? extrasFor(slot) : null}
                {onPick}
                {onOpen}
              />
            </div>
          </li>
        {/each}
      </ul>
    {:else}
      <p class="px-4 py-6 text-sm text-ink/65">No classes on {DOW_FULL[day]}.</p>
    {/if}
    {#if !readOnly || keepSpace}
      <div class="border-t border-ink/8 px-2.5 py-2" class:invisible={readOnly} aria-hidden={readOnly ? "true" : undefined}>
        <button
          type="button"
          tabindex={readOnly ? -1 : undefined}
          disabled={readOnly}
          class="inline-flex min-h-10 items-center gap-1.5 rounded-control px-2.5 text-sm font-semibold text-accent-strong transition-colors hover:bg-accent-soft"
          onclick={() => onAdd({ room: rooms[0], day_of_week: day, start_time: "" })}
        >
          <Plus class="h-4 w-4" aria-hidden="true" />
          Add a class on {DOW_FULL[day]}
        </button>
      </div>
    {/if}
  </section>
</div>
