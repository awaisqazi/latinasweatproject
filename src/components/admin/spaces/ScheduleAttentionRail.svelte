<!--
  "Needs attention" rail (Schedule tab): open slots with one-click
  suggestions, then everything to check. When the plan's request form has
  answers, recsFor() puts the people who asked for the class first, with a
  note such as "Asked for this, 1st choice". Names are text only.
-->
<script>
  import { TriangleAlert } from "@lucide/svelte";
  import { isFormatToDecide, slotLabel, shortFormatName } from "../../../lib/dashboard/scheduleBuilder.js";

  let {
    openSlots = [],
    checks = [], // [{ slot, message, key }]
    roster = null,
    recsFor = () => [],
    readOnly = false,
    busyId = null,
    onAssign = () => {},
    onOpen = () => {},
    bare = false, // inside another card (the phone summary row): no frame, no title
  } = $props();

  const CHECKS_SHOWN = 8;
  let showAllChecks = $state(false);
  const visibleChecks = $derived(showAllChecks ? checks : checks.slice(0, CHECKS_SHOWN));
</script>

<section
  class={bare ? "" : "rounded-card border border-ink/8 bg-white shadow-card"}
  aria-labelledby={bare ? undefined : "attention-title"}
>
  {#if !bare}
    <h3 id="attention-title" class="px-4 pt-4 text-base font-bold text-ink">Needs attention</h3>
  {/if}

  {#if !openSlots.length && !checks.length}
    <p class="px-4 pb-4 pt-1.5 text-sm leading-6 text-ink/70">Every class has an instructor and nothing needs checking.</p>
  {:else}
    <div class="border-t border-ink/8 {bare ? '' : 'mt-3'}">
      <h4 class="flex items-baseline justify-between px-4 pt-3 text-[13px] font-semibold text-ink">
        Open slots <span class="font-normal tabular-nums text-ink/60">{openSlots.length}</span>
      </h4>
      {#if openSlots.length}
        <ul class="mt-1">
          {#each openSlots as slot (slot.id)}
            {@const recs = readOnly ? [] : recsFor(slot).slice(0, 3)}
            <li class="border-b border-ink/[0.06] px-4 py-3 last:border-b-0">
              <button
                type="button"
                class="block w-full rounded text-left hover:underline hover:decoration-ink/30 hover:underline-offset-2"
                onclick={() => onOpen(slot)}
              >
                <span class="block text-sm font-semibold tabular-nums text-ink">{slotLabel(slot)}</span>
                <span class="block text-[13px] text-ink/65">{shortFormatName(slot.class_type, roster)}</span>
              </button>
              {#if !readOnly}
                {#if recs.length}
                  <ul class="mt-2 space-y-1" aria-label={`Suggested for ${slotLabel(slot)}`}>
                    {#each recs as rec (rec.instructor.id)}
                      <li>
                        <button
                          type="button"
                          class="group flex w-full items-baseline justify-between gap-3 rounded-control border border-ink/10 px-2.5 py-1.5 text-left transition-colors hover:border-accent/50 hover:bg-accent-soft disabled:opacity-50"
                          disabled={busyId === slot.id}
                          aria-label={`Give ${slotLabel(slot)} to ${rec.instructor.name}`}
                          onclick={() => onAssign(slot, rec.instructor.name)}
                        >
                          <span class="min-w-0">
                            <span class="block truncate text-[13px] font-semibold text-ink">{rec.instructor.name}</span>
                            <span class="line-clamp-2 block text-[12px] leading-4 text-ink/65">{rec.note || rec.reasons[0]}</span>
                          </span>
                          <span class="shrink-0 text-[12px] font-semibold text-accent-strong opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">Assign</span>
                        </button>
                      </li>
                    {/each}
                  </ul>
                {:else}
                  <p class="mt-1.5 text-[12.5px] leading-5 text-ink/65">{isFormatToDecide(slot.class_type) ? "Pick a format first to see who can teach it." : "No one checked off for this format is free then."}</p>
                {/if}
                <button
                  type="button"
                  class="mt-1.5 rounded text-[12.5px] font-semibold text-accent-strong underline-offset-2 hover:underline"
                  onclick={() => onOpen(slot)}
                >
                  Pick someone else
                </button>
              {/if}
            </li>
          {/each}
        </ul>
      {:else}
        <p class="px-4 pb-3 pt-1 text-[13px] text-ink/65">Every class has an instructor.</p>
      {/if}
    </div>

    <div class="border-t border-ink/8 pb-2">
      <h4 class="flex items-baseline justify-between px-4 pt-3 text-[13px] font-semibold text-ink">
        To check <span class="font-normal tabular-nums text-ink/60">{checks.length}</span>
      </h4>
      {#if checks.length}
        <ul class="mt-1">
          {#each visibleChecks as item (item.key)}
            <li>
              <button
                type="button"
                class="flex w-full items-start gap-2 px-4 py-2 text-left transition-colors hover:bg-ink/[0.03]"
                onclick={() => onOpen(item.slot)}
              >
                <TriangleAlert class="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
                <span class="min-w-0 text-[13px] leading-5">
                  <span class="font-semibold tabular-nums text-ink">{slotLabel(item.slot)}</span>
                  <span class="block text-ink/70">{item.message}</span>
                </span>
              </button>
            </li>
          {/each}
        </ul>
        {#if checks.length > CHECKS_SHOWN}
          <button
            type="button"
            class="mx-4 mt-1 rounded text-[12.5px] font-semibold text-accent-strong underline-offset-2 hover:underline"
            onclick={() => (showAllChecks = !showAllChecks)}
          >
            {showAllChecks ? "Show fewer" : `Show all ${checks.length}`}
          </button>
        {/if}
      {:else}
        <p class="px-4 pb-2 pt-1 text-[13px] text-ink/65">Nothing to check.</p>
      {/if}
    </div>
  {/if}
</section>
