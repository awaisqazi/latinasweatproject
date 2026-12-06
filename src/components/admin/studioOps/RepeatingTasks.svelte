<!--
  Shift Tasks: the "Repeating tasks" tab. Every repeating assignment, grouped
  as "Every day" and by weekday pattern ("Every Monday and Friday"), each with
  its facts line (time, who it is for, the repeat in words, the note), Edit
  (the editor, rendered by the parent through the `editor` snippet), and its
  skipped days from today on, each of which can be brought back. A task no
  longer in the manual says so and can be removed.
  Text is rendered as text, never {@html}.
-->
<script>
  import { plain } from "../../../lib/opsManual/text.js";
  import { skipLabel } from "../../../lib/dashboard/shiftTasks.js";

  let {
    groups = [],
    today = "",
    disabled = false,
    editingId = "",
    editor = null, // snippet(row)
    onEdit = () => {},
    onUnskip = () => {},
    onRemove = () => {},
  } = $props();

  const linkClass =
    "min-h-11 shrink-0 rounded-control px-3 text-sm font-semibold text-accent-strong underline-offset-2 hover:underline disabled:cursor-not-allowed disabled:text-ink/35 disabled:no-underline";
</script>

<section aria-labelledby="st-rep-title">
  <h4 id="st-rep-title" class="sr-only">Repeating tasks</h4>
  {#if !groups.length}
    <p class="text-sm leading-6 text-ink/70">
      Nothing repeats yet. On the By day tab, tick a task or add your own, open its options, and pick Every week on or Every day.
    </p>
  {/if}
  {#each groups as group, gi (group.label)}
    <div class={gi ? "mt-6" : ""}>
      <h5 class="text-sm font-bold text-ink">{group.label}</h5>
      <ul class="mt-1 divide-y divide-ink/8">
        {#each group.items as item (item.row.id)}
          {@const name = item.gone ? "A task no longer in the manual" : plain(item.title)}
          <li class="py-2">
            <div class="flex items-start gap-2">
              <div class="min-w-0 flex-1 py-1.5">
                <p class="break-words text-sm leading-6 text-ink">
                  {name}{#if item.room}{" "}<span class="text-ink/60">· {item.room}</span>{/if}
                </p>
                {#if item.gone}
                  <p class="text-xs leading-5 text-ink/65">It is no longer in the manual, so coordinators do not see it.</p>
                {:else}
                  <p class="text-xs leading-5 text-ink/65">{item.facts}</p>
                {/if}
              </div>
              {#if item.gone}
                <button type="button" class={linkClass} {disabled} onclick={() => onRemove(item.row.id)}>
                  Remove<span class="sr-only"> {name}</span>
                </button>
              {:else if editingId !== item.row.id}
                <button type="button" class={linkClass} {disabled} onclick={() => onEdit(item.row.id)}>
                  Edit<span class="sr-only"> {name}</span>
                </button>
              {/if}
            </div>
            {#if item.skips.length}
              <div class="flex flex-wrap items-center gap-x-1 text-xs text-ink/70">
                <span class="mr-1">Skipped on</span>
                {#each item.skips as d (d)}
                  <button type="button" class={linkClass} {disabled} onclick={() => onUnskip(item.row.id, d)}>
                    Bring back {skipLabel(d, today)}<span class="sr-only"> for {name}</span>
                  </button>
                {/each}
              </div>
            {/if}
            {#if editingId === item.row.id && editor}
              {@render editor(item.row)}
            {/if}
          </li>
        {/each}
      </ul>
    </div>
  {/each}
</section>
