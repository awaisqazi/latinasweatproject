<!--
  Instructors tab, Checklist view: one dense table for fast bulk checking.
  Sticky name column and header rows; scrolls inside its own panel.
  Names and formats come from the database: text only, never {@html}.
-->
<script>
  import InstructorAvatar from "./InstructorAvatar.svelte";
  import { shortFormatName } from "../../../lib/dashboard/scheduleBuilder.js";

  let {
    people = [],
    groups = [], // [{ room, label, formats }]
    roster = null,
    loadFor = () => 0,
    onToggle = () => {},
    onOpen = () => {},
  } = $props();

  const columns = $derived(groups.flatMap((g) => g.formats.map((f, i) => ({ format: f, first: i === 0 }))));
  const STATUS_WORD = { paused: "Paused", former: "Former" };
</script>

<div class="overflow-hidden rounded-card border border-ink/8 bg-white shadow-card">
  <div class="thin-scroll max-h-[calc(100vh-15rem)] min-h-[20rem] overflow-auto">
    <table class="w-max min-w-full border-separate border-spacing-0 text-sm">
      <caption class="sr-only">Formats each instructor is checked off for</caption>
      <thead>
        <tr class="h-9">
          <th
            scope="col"
            rowspan="2"
            class="sticky left-0 top-0 z-30 border-b border-r border-ink/10 bg-white px-4 py-2 text-left align-bottom text-[12px] font-semibold text-ink/65"
          >
            Instructor
          </th>
          {#each groups as group (group.room)}
            {#if group.formats.length}
              <th
                scope="colgroup"
                colspan={group.formats.length}
                class="sticky top-0 z-20 h-9 border-b border-l border-ink/10 bg-white px-3 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-ink/60"
              >
                {group.label}
              </th>
            {/if}
          {/each}
          <td rowspan="2" class="sticky top-0 z-20 w-full border-b border-ink/10 bg-white" aria-hidden="true"></td>
        </tr>
        <tr>
          {#each columns as col (col.format.id)}
            <th
              scope="col"
              class="sticky top-9 z-20 h-[10.5rem] w-11 min-w-11 border-b border-ink/10 bg-white px-0 pb-2.5 text-center align-bottom {col.first ? 'border-l' : ''}"
              title={col.format.name}
            >
              <span class="vertical inline-block max-h-[9.5rem] overflow-hidden text-ellipsis whitespace-nowrap text-left text-[12.5px] font-semibold leading-none text-ink/80">
                {shortFormatName(col.format.name, roster)}
              </span>
            </th>
          {/each}
        </tr>
      </thead>
      <tbody>
        {#each people as person, i (person.id)}
          {@const load = loadFor(person)}
          <tr class="group">
            <th
              scope="row"
              class="sticky left-0 z-10 border-r border-ink/10 px-3 py-1.5 text-left font-normal {i % 2 ? 'bg-[#fafaf8]' : 'bg-white'} group-hover:bg-accent-soft"
            >
              <button
                type="button"
                class="flex w-[15rem] items-center gap-2.5 rounded text-left"
                aria-label={`Open ${person.name}'s profile`}
                onclick={() => onOpen(person)}
              >
                <InstructorAvatar name={person.name} size={28} />
                <span class="min-w-0 flex-1">
                  <span class="block truncate text-[13px] font-semibold leading-4 text-ink group-hover:underline group-hover:decoration-ink/30 group-hover:underline-offset-2">{person.name}</span>
                  <span class="block truncate text-[11.5px] leading-4 text-ink/60">
                    {STATUS_WORD[person.status] ? `${STATUS_WORD[person.status]} · ` : ""}{load ? `${load} a week` : "Not on the plan"}
                  </span>
                </span>
              </button>
            </th>
            {#each columns as col (col.format.id)}
              {@const on = person.formatIds.has(col.format.id)}
              <td class="p-0 text-center {i % 2 ? 'bg-[#fafaf8]' : 'bg-white'} group-hover:bg-accent-soft {col.first ? 'border-l border-ink/10' : ''}">
                <label class="grid h-10 w-11 cursor-pointer place-items-center" title={`${person.name} · ${col.format.name}`}>
                  <input
                    type="checkbox"
                    class="h-4 w-4 cursor-pointer accent-[var(--color-accent)]"
                    checked={on}
                    aria-label={`${person.name} teaches ${col.format.name}`}
                    onchange={(e) => onToggle(person, col.format, e.currentTarget.checked)}
                  />
                </label>
              </td>
            {/each}
            <td class="{i % 2 ? 'bg-[#fafaf8]' : 'bg-white'} group-hover:bg-accent-soft" aria-hidden="true"></td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
</div>

<style>
  .vertical {
    writing-mode: vertical-rl;
    transform: rotate(180deg);
  }
</style>
