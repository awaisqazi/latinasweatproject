<!--
  Instructors tab: one instructor's profile card with format check-offs.
  Names and formats come from the database: text only, never {@html}.
-->
<script>
  import InstructorAvatar from "./InstructorAvatar.svelte";
  import { shortFormatName } from "../../../lib/dashboard/scheduleBuilder.js";

  let {
    person,
    groups = [], // [{ room, label, formats }]
    roster = null,
    loadLine = "",
    onToggle = () => {},
    onOpen = () => {},
  } = $props();

  const STATUS_WORD = { paused: "Paused", former: "Former" };
  const statusWord = $derived(STATUS_WORD[person.status] || "");
</script>

<article class="flex flex-col rounded-card border border-ink/8 bg-white shadow-card" aria-label={person.name}>
  <header class="flex items-center gap-3 px-4 pb-3 pt-4">
    <InstructorAvatar name={person.name} size={44} />
    <div class="min-w-0 flex-1">
      <h4 class="truncate text-[15px] font-bold leading-5 text-ink" title={person.name}>{person.name}</h4>
      <p class="mt-0.5 truncate text-[13px] leading-5 text-ink/65">
        {#if statusWord}<span class="font-semibold text-ink/80">{statusWord}</span><span aria-hidden="true">{" · "}</span>{/if}{loadLine}
      </p>
    </div>
  </header>

  <div class="flex-1 space-y-3 border-t border-ink/[0.07] px-4 pb-2 pt-3">
    {#each groups as group (group.room)}
      <fieldset class="min-w-0">
        <legend class="mb-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink/55">{group.label}</legend>
        {#if group.formats.length}
          <div class="grid grid-cols-[repeat(auto-fill,minmax(8.25rem,1fr))] gap-x-3">
            {#each group.formats as format (format.id)}
              {@const on = person.formatIds.has(format.id)}
              <label class="flex min-h-7 min-w-0 cursor-pointer items-center gap-2 rounded text-[13px] leading-4" title={format.name}>
                <input
                  type="checkbox"
                  class="h-4 w-4 shrink-0 cursor-pointer accent-[var(--color-accent)]"
                  checked={on}
                  aria-label={`${person.name} teaches ${format.name}`}
                  onchange={(e) => onToggle(person, format, e.currentTarget.checked)}
                />
                <span class="min-w-0 py-1 {on ? 'font-semibold text-ink' : 'text-ink/60'}" aria-hidden="true">{shortFormatName(format.name, roster)}</span>
              </label>
            {/each}
          </div>
        {:else}
          <p class="text-[13px] text-ink/55">No formats in this room yet.</p>
        {/if}
      </fieldset>
    {/each}
  </div>

  <footer class="px-4 pb-3 pt-1">
    <button
      type="button"
      class="-mx-1.5 inline-flex min-h-8 items-center rounded-control px-1.5 text-[13px] font-semibold text-accent-strong underline-offset-2 hover:underline"
      aria-label={`Open ${person.name}'s profile`}
      onclick={() => onOpen(person)}
    >
      Open profile
    </button>
  </footer>
</article>
