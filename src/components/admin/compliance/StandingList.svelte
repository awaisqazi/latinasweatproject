<!--
  Compliance, "Where we stand": the numbers to watch, then the requirements
  under their areas. A row is one button that opens it for editing.
-->
<script>
  import { formatValue, overLimitText, standingStatusLabel } from "../../../lib/dashboard/financialCompliance.js";
  import { formatDateOnlyLabel } from "../../../lib/dashboard/timeclock.js";

  let { numbers = [], requirements = [], onOpen = () => {} } = $props();

  const rowClass =
    "flex min-h-11 w-full items-start justify-between gap-x-6 px-4 py-3 text-left transition-colors hover:bg-ink/[0.03] md:px-5";
  const headingClass = "px-4 pb-1 text-base font-bold text-ink md:px-5";

  const hasLimit = (row) => row.limit_value !== null && row.limit_value !== undefined;
</script>

<div class="divide-y divide-ink/8">
  {#if numbers.length}
    <section class="pb-1 pt-5" aria-labelledby="fc-numbers">
      <h4 id="fc-numbers" class={headingClass}>Numbers to watch</h4>
      <ul class="divide-y divide-ink/8">
        {#each numbers as row (row.id)}
          {@const over = overLimitText(row)}
          <li>
            <button type="button" class={rowClass} aria-haspopup="dialog" data-fc-row={row.id} onclick={() => onOpen(row)}>
              <span class="min-w-0 break-words">
                <span class="block text-[15px] font-semibold leading-6 text-ink">{row.title}</span>
                {#if over}
                  <span class="block text-sm font-semibold leading-5 text-ink">{over}</span>
                {/if}
                {#if row.limit_note}
                  <span class="block text-sm leading-5 text-ink/65">{row.limit_note}</span>
                {/if}
                {#if row.as_of}
                  <span class="block text-sm leading-5 text-ink/65">As of {formatDateOnlyLabel(row.as_of)}</span>
                {/if}
              </span>
              <span class="shrink-0 text-right tabular-nums">
                <span class="block text-[15px] font-semibold leading-6 text-ink">{formatValue(row.value, row.unit)}</span>
                {#if hasLimit(row)}
                  <span class="block text-sm leading-5 text-ink/65">against {formatValue(row.limit_value, row.unit)}</span>
                {/if}
              </span>
            </button>
          </li>
        {/each}
      </ul>
    </section>
  {/if}

  {#each requirements as area (area.id)}
    <section class="pb-1 pt-5" aria-labelledby="fc-area-{area.id}">
      <h4 id="fc-area-{area.id}" class={headingClass}>{area.label}</h4>
      <ul class="divide-y divide-ink/8">
        {#each area.rows as row (row.id)}
          <li>
            <button type="button" class={rowClass} aria-haspopup="dialog" data-fc-row={row.id} onclick={() => onOpen(row)}>
              <span class="min-w-0 break-words">
                <span class="block text-[15px] font-semibold leading-6 text-ink">{row.title}</span>
                {#if row.summary}
                  <span class="block max-w-3xl text-sm leading-5 text-ink/65">{row.summary}</span>
                {/if}
              </span>
              <span class="shrink-0 text-right text-sm leading-6 text-ink/75">{standingStatusLabel(row.status)}</span>
            </button>
          </li>
        {/each}
      </ul>
    </section>
  {/each}
</div>
