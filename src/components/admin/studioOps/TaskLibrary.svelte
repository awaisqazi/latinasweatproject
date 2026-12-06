<!--
  Shift Tasks: "Pick from the manual" for one day. The manual's tasks under
  their part ("Opening shift", "During the shift", "Maintenance", "Closing
  shift", each with its hint), one group per tasks block. A box is ticked when
  any assignment of that task applies that day. Ticking assigns it for that
  day only and shows "Options" (the editor, rendered by the parent through the
  `editor` snippet). Unticking removes a one-day assignment, and leaves a
  repeating one out for that day only: the row then says so, with "Undo" and
  "Remove every day". "All" and "None" per group. Every change saves at once
  (the parent does the saving). Manual text is rendered with plain() as text,
  never {@html}.
-->
<script>
  import { plain } from "../../../lib/opsManual/text.js";
  import {
    LIBRARY_PART_HINTS,
    LIBRARY_PART_LABELS,
    doneByLine,
    skippedOn,
    tickedOn,
  } from "../../../lib/dashboard/shiftTasks.js";

  let {
    library = [],
    items = [],
    assignments = [],
    date = "",
    disabled = false,
    editingTask = "",
    editor = null, // snippet(taskId)
    onTick = () => {},
    onUntick = () => {},
    onGroup = () => {},
    onOptions = () => {},
    onUndoSkip = () => {},
    onRemoveEvery = () => {},
  } = $props();

  // Consecutive groups of the same part sit under one part heading.
  const parts = $derived.by(() => {
    const out = [];
    for (const g of library) {
      const last = out[out.length - 1];
      if (last && last.part === g.part) last.groups.push(g);
      else out.push({ part: g.part, label: LIBRARY_PART_LABELS[g.part] || g.label, groups: [g] });
    }
    return out;
  });

  const ticked = $derived(tickedOn(items));
  const tickedIn = (g) => g.tasks.filter((t) => ticked.has(t.id)).length;
  const linkClass =
    "min-h-11 shrink-0 rounded-control px-3 text-sm font-semibold text-accent-strong underline-offset-2 hover:underline disabled:cursor-not-allowed disabled:text-ink/35 disabled:no-underline";
</script>

<section aria-labelledby="st-lib-title">
  <h4 id="st-lib-title" class="text-base font-bold text-ink">Pick from the manual</h4>
  <p class="mt-0.5 text-sm leading-6 text-ink/65">Tick a task to assign it for this day. Use Options to set a time, a note, or to repeat it.</p>

  {#each parts as part, pi (part.part + pi)}
    <div class="mt-6">
      <h5 class="text-sm font-bold text-ink">{part.label}</h5>
      {#if LIBRARY_PART_HINTS[part.part]}
        <p class="text-xs text-ink/60">{LIBRARY_PART_HINTS[part.part]}</p>
      {/if}

      {#each part.groups as g (g.id)}
        {@const n = tickedIn(g)}
        {@const titleId = `st-group-${g.id}`}
        <div class="mt-3 border-t border-ink/10 pt-2" role="group" aria-labelledby={titleId}>
          <div class="flex flex-wrap items-center justify-between gap-x-3">
            <h6 id={titleId} class="min-w-0 py-1 text-sm font-semibold text-ink/85">
              {plain(g.title)}
              <span class="ml-1 font-normal tabular-nums text-ink/55">{n} of {g.tasks.length}</span>
            </h6>
            <div class="flex items-center">
              <button
                type="button"
                class={linkClass}
                aria-label="Assign every task in {plain(g.title)} for this day"
                disabled={disabled || n === g.tasks.length}
                onclick={() => onGroup(g.tasks.map((t) => t.id), true)}
              >
                All
              </button>
              <button
                type="button"
                class={linkClass}
                aria-label="Take every task in {plain(g.title)} off this day"
                disabled={disabled || n === 0}
                onclick={() => onGroup(g.tasks.map((t) => t.id), false)}
              >
                None
              </button>
            </div>
          </div>

          <ul>
            {#each g.tasks as task (task.id)}
              {@const mine = ticked.get(task.id) || []}
              {@const on = mine.length > 0}
              {@const skipped = on ? [] : skippedOn(assignments, task.id, date)}
              {@const doneEntry = mine.find((a) => a.done)?.done}
              <li class="rounded-control {on ? 'bg-brand-soft/60' : ''}">
                <div class="flex items-start gap-1">
                  <label class="flex min-h-11 min-w-0 flex-1 cursor-pointer items-start gap-3 rounded-control px-2 py-2.5 hover:bg-ink/[0.03]">
                    <input
                      type="checkbox"
                      class="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-[var(--color-accent)]"
                      checked={on}
                      {disabled}
                      onchange={(e) => (e.currentTarget.checked ? onTick(task.id) : onUntick(task.id))}
                    />
                    <span class="min-w-0 flex-1">
                      <span class="block break-words text-sm leading-6 text-ink">{plain(task.text)}{#if mine.length > 1}{" "}<span class="text-xs text-ink/60">· assigned {mine.length} times</span>{/if}</span>
                      {#if doneEntry}
                        <span class="block text-xs leading-5 text-ink/65">{doneByLine(doneEntry, date)}</span>
                      {/if}
                    </span>
                  </label>
                  {#if on && editingTask !== task.id}
                    <button type="button" class={linkClass} {disabled} onclick={() => onOptions(task.id)}>
                      Options<span class="sr-only"> for {plain(task.text)}</span>
                    </button>
                  {/if}
                </div>
                {#if skipped.length}
                  <div class="flex flex-wrap items-center gap-x-1 pb-1 pl-10 pr-2 text-xs text-ink/70">
                    <span class="mr-1">Skipped for this day only.</span>
                    <button type="button" class={linkClass} {disabled} onclick={() => onUndoSkip(task.id)}>
                      Undo<span class="sr-only"> skipping {plain(task.text)}</span>
                    </button>
                    <button type="button" class={linkClass} {disabled} onclick={() => onRemoveEvery(task.id)}>
                      Remove every day<span class="sr-only">: {plain(task.text)}</span>
                    </button>
                  </div>
                {/if}
                {#if editingTask === task.id && editor}
                  <div class="pb-2.5 pl-2 pr-2 sm:pl-10">
                    {@render editor(task.id)}
                  </div>
                {/if}
              </li>
            {/each}
          </ul>
        </div>
      {/each}
    </div>
  {/each}
</section>
