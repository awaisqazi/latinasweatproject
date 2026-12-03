<!--
  One room's weekly timetable (Schedule tab, lg and up): times down the
  side, Monday to Sunday across. Scrolls sideways inside its panel when the
  window is narrow.
-->
<script>
  import { Plus } from "@lucide/svelte";
  import { DOW_FULL, DOW_LABELS, ROOM_META } from "../../../lib/dashboard/spacesAdmin.js";
  import {
    describeChange,
    monthLabel,
    nameKey,
    roomMatrix,
    shortFormatName,
    splitInstructors,
  } from "../../../lib/dashboard/scheduleBuilder.js";
  import ScheduleCell from "./ScheduleCell.svelte";
  import { formatKey, plural, time12 } from "./scheduleUi.js";

  let {
    room,
    plan,
    slots = [],
    roster = null,
    warningsFor = () => [],
    showChanges = false,
    findKey = "",
    readOnly = false,
    keepSpace = false, // read only for a moment (someone picked up, a preview): keep the footer's space so nothing jumps
    extrasFor = null, // (slot) => cell extras, assign from requests
    onPick = null, // set while someone is picked up or a draft is previewed
    onOpen = () => {},
    onAdd = () => {},
  } = $props();

  const matrix = $derived(roomMatrix(slots, room));
  const key = $derived(formatKey(slots, room));
  const tints = $derived(new Map(key.map((f) => [f.key, f.fill])));
  const meta = $derived(ROOM_META[room] || { short: room, focus: "", capacity: null });
  const titleId = $derived(`room-${nameKey(room).replace(/[^a-z]+/g, "-")}`);

  // The day names sit in their own row that sticks under the dashboard
  // header (and the assign bar) while this table is read. The table scrolls
  // sideways inside its panel, which would stop a sticky thead, so the row is
  // a copy outside that scroller kept in line with its scroll position.
  let scrollX = $state(0);

  function highlightFor(slot) {
    if (!findKey) return null;
    if (!slot) return null;
    return splitInstructors(slot.instructor).some((n) => nameKey(n) === findKey) ? "match" : "dim";
  }
</script>

<section class="rounded-card border border-ink/8 bg-white shadow-card" aria-labelledby={titleId}>
  <header class="px-4 pb-3 pt-4 md:px-5">
    <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <h3 id={titleId} class="text-lg font-bold leading-tight text-ink">{room}</h3>
      <p class="text-sm tabular-nums text-ink/65">
        {meta.focus}{meta.capacity ? ` · ${meta.capacity} spots` : ""} · {plural(matrix.count, "class", "classes")} a week{#if matrix.openCount}
          {" · "}<span class="font-semibold text-brand-ink">{matrix.openCount} open</span>{/if}
      </p>
    </div>
    {#if key.length > 1}
      <ul class="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5 text-[12px] leading-4 text-ink/70" aria-label="Format colours">
        {#each key as f (f.key)}
          <li class="flex items-center gap-1.5">
            <span
              class="h-3 w-3 shrink-0 rounded-[3px] border border-ink/15"
              style={`background-color: ${f.fill}`}
              aria-hidden="true"
            ></span>
            {shortFormatName(f.name, roster)}
          </li>
        {/each}
      </ul>
    {/if}
  </header>

  {#if matrix.times.length}
    <div
      class="sticky z-[12] overflow-hidden border-t border-ink/8 bg-white shadow-[0_1px_0_rgb(0_0_0/0.06)]"
      style="top: calc(var(--sched-top, 0px) + var(--sched-bar, 0px))"
      aria-hidden="true"
      data-day-head
    >
      <table class="w-full min-w-[640px] table-fixed border-separate border-spacing-0" style={`transform: translateX(${-scrollX}px)`}>
        <colgroup>
          <col class="w-[4.5rem]" />
          {#each matrix.days as d (d)}
            <col />
          {/each}
        </colgroup>
        <tbody>
          <tr>
            <td class="px-3 py-2"></td>
            {#each matrix.days as d (d)}
              <td class="px-1 py-2 text-left text-[12px] font-semibold text-ink/75">{DOW_LABELS[d]}</td>
            {/each}
          </tr>
        </tbody>
      </table>
      <span class="absolute inset-y-0 left-0 w-[4.5rem] bg-white"></span>
    </div>
    <div class="thin-scroll overflow-x-auto" onscroll={(e) => (scrollX = e.currentTarget.scrollLeft)}>
      <table class="w-full min-w-[640px] table-fixed border-separate border-spacing-0">
        <caption class="sr-only">{room} weekly timetable for {monthLabel(plan?.month)}</caption>
        <colgroup>
          <col class="w-[4.5rem]" />
          {#each matrix.days as d (d)}
            <col />
          {/each}
        </colgroup>
        <!-- Column names for screen readers; the visible row is the sticky copy above. -->
        <thead>
          <tr>
            <th scope="col" class="h-0 p-0"><span class="sr-only">Start time</span></th>
            {#each matrix.days as d (d)}
              <th scope="col" class="h-0 p-0"><span class="sr-only">{DOW_FULL[d]}</span></th>
            {/each}
          </tr>
        </thead>
        <tbody>
          {#each matrix.times as t, rowIndex (t)}
            <tr>
              <th
                scope="row"
                class="sticky left-0 z-10 whitespace-nowrap bg-white py-[3px] pl-3 pr-1.5 text-left align-top text-[12px] font-medium tabular-nums text-ink/70 {rowIndex ? 'border-t border-ink/[0.06]' : ''}"
              >
                <span class="block pt-[7px]">{time12(t)}</span>
              </th>
              {#each matrix.days as d (d)}
                {@const slot = matrix.cell(d, t)}
                <td class="p-[2px] align-top {rowIndex ? 'border-t border-ink/[0.06]' : ''}">
                  <ScheduleCell
                    {slot}
                    {roster}
                    tint={slot ? tints.get(nameKey(slot.class_type)) || "#ffffff" : "#ffffff"}
                    warnings={slot ? warningsFor(slot) : []}
                    change={slot ? describeChange(slot) : null}
                    showChange={showChanges}
                    highlight={highlightFor(slot)}
                    {readOnly}
                    emptyLabel={`Add a class on ${DOW_FULL[d]} at ${time12(t)} in ${meta.short}`}
                    extras={slot && extrasFor ? extrasFor(slot) : null}
                    {onPick}
                    {onOpen}
                    onAdd={() => onAdd({ room, day_of_week: d, start_time: t })}
                  />
                </td>
              {/each}
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {:else}
    <p class="border-t border-ink/8 px-4 py-6 text-sm text-ink/65 md:px-5">No classes in this room yet.</p>
  {/if}

  {#if !readOnly || keepSpace}
    <div class="border-t border-ink/8 px-2.5 py-2" class:invisible={readOnly} aria-hidden={readOnly ? "true" : undefined}>
      <button
        type="button"
        tabindex={readOnly ? -1 : undefined}
        disabled={readOnly}
        class="inline-flex min-h-9 items-center gap-1.5 rounded-control px-2.5 text-sm font-semibold text-accent-strong transition-colors hover:bg-accent-soft"
        onclick={() => onAdd({ room, day_of_week: 1, start_time: "" })}
      >
        <Plus class="h-4 w-4" aria-hidden="true" />
        Add a time
      </button>
    </div>
  {/if}
</section>
