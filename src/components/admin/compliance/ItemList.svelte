<!--
  Compliance, "To do": the groups from groupItems(), each a heading over
  hairline rows. A row is one button that opens the item.
-->
<script>
  import { dueText, isOverdue, itemFacts } from "../../../lib/dashboard/financialCompliance.js";

  let { groups = [], today = "", onOpen = () => {} } = $props();
</script>

<div class="divide-y divide-ink/8">
  {#each groups as group (group.id)}
    <section class="pb-1 pt-5" aria-labelledby="fc-group-{group.id}">
      <h4 id="fc-group-{group.id}" class="px-4 pb-1 text-base font-bold text-ink md:px-5">{group.label}</h4>
      <ul class="divide-y divide-ink/8">
        {#each group.items as item (item.id)}
          {@const due = dueText(item, today)}
          <li>
            <button
              type="button"
              class="flex min-h-11 w-full flex-col gap-x-8 gap-y-0.5 px-4 py-3 text-left transition-colors hover:bg-ink/[0.03] sm:flex-row sm:items-start sm:justify-between md:px-5"
              aria-haspopup="dialog"
              data-fc-row={item.id}
              onclick={() => onOpen(item)}
            >
              <span class="min-w-0 break-words">
                <span class="block text-[15px] font-semibold leading-6 text-ink">{item.title}</span>
                <!-- Each fact stays whole, so a phone breaks the line between them. -->
                <span class="block text-sm leading-5 text-ink/65">
                  {#each itemFacts(item) as fact, i (i)}{#if i}{" · "}{/if}<span class="inline-block">{fact}</span>{/each}
                </span>
              </span>
              {#if due}
                <span
                  class="text-sm leading-6 tabular-nums sm:max-w-[45%] sm:shrink-0 sm:text-right {isOverdue(item, today)
                    ? 'font-semibold text-red-700'
                    : 'text-ink/75'}">{due}</span
                >
              {/if}
            </button>
          </li>
        {/each}
      </ul>
    </section>
  {/each}
</div>
