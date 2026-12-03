<!--
  Draft options (Schedule tab, assign from requests): the three drafts
  from draftOptions() side by side with their numbers, so they compare at
  a glance. Preview shows a draft on the canvas without saving; Apply saves
  it in one call (with Undo on the canvas).
-->
<script>
  import { Eye } from "@lucide/svelte";
  import SlideOver from "../marketing/SlideOver.svelte";
  import Button from "../ui/Button.svelte";
  import { monthLabel } from "../../../lib/dashboard/scheduleBuilder.js";
  import { bestDrafts } from "./assignUi.js";
  import { plural } from "./scheduleUi.js";

  let {
    open = false,
    plan = null,
    drafts = [],
    total = 0, // active classes on the plan
    answers = 0,
    applyingId = null,
    onPreview = () => {},
    onApply = () => {},
    onClose = () => {},
  } = $props();

  // Descriptions and "Pick this if" lines come with the drafts
  // (classRequests.js), so the screen never holds its own copy.
  const best = $derived(bestDrafts(drafts));
  const titleOf = (id) => drafts.find((d) => d.id === id)?.title || "";
  // All three the same: say it once, offer one Preview and Apply.
  const allSame = $derived(drafts.length > 1 && drafts.slice(1).every((d) => !!d.sameAs));
  // All the same and nothing changes: no buttons anywhere, so no footer row.
  const nothingToDo = $derived(allSame && !drafts[0]?.metrics.changed);
  const anyBold = $derived(Object.values(best).some((set) => set.size));
  const ROWS = $derived([
    { key: "changed", label: "Classes that change", value: (m) => String(m.changed) },
    { key: "filled", label: "Classes with an instructor", value: (m) => `${m.filled} of ${total}` },
    { key: "firstChoices", label: "First choices given", value: (m) => `${m.firstChoices} of ${answers}` },
    { key: "topThree", label: "Top 3 picks given", value: (m) => String(m.topThree) },
    { key: "peopleWithNothing", label: "People left with nothing", value: (m) => String(m.peopleWithNothing) },
    { key: "stillOpen", label: "Classes still open", value: (m) => String(m.stillOpen) },
  ]);
  const isBest = (key, id) => !!best[key]?.has(id);
</script>

{#snippet about(d)}
  {#if d.sameAs && allSame}
    <!-- Said once above the table. -->
  {:else if d.sameAs}
    <span class="mt-1 block text-[12.5px] font-semibold leading-[1.45] text-ink/75">Same result as {titleOf(d.sameAs)}.</span>
    <span class="mt-1 block text-[12.5px] leading-[1.45] text-ink/60">{d.blurb}</span>
  {:else}
    <span class="mt-1 block text-[12.5px] leading-[1.45] text-ink/70">{d.blurb}</span>
    <span class="mt-1.5 block text-[12.5px] leading-[1.45] text-ink">{d.pickIf}</span>
  {/if}
{/snippet}

{#snippet actions(d)}
  {#if d.sameAs}
    {#if !allSame}
      <p class="text-[13px] leading-5 text-ink/60">{d.metrics.changed ? `Preview ${titleOf(d.sameAs)} to see it.` : "Changes nothing with these answers."}</p>
    {/if}
  {:else if d.metrics.changed}
    <div class="flex flex-wrap gap-2">
      <Button size="sm" variant="secondary" icon={Eye} disabled={!!applyingId} onclick={() => onPreview(d)}>Preview</Button>
      <Button size="sm" variant="primary" loading={applyingId === d.id} disabled={!!applyingId} onclick={() => onApply(d)}>Apply</Button>
    </div>
  {:else if !allSame}
    <p class="text-[13px] leading-5 text-ink/70">Changes nothing with these answers.</p>
  {/if}
{/snippet}

<SlideOver
  {open}
  title="Draft options"
  eyebrow={plan ? `Assign from requests · ${monthLabel(plan.month)}` : ""}
  width="min(100vw, 54rem)"
  closeLabel="Close draft options"
  closeDisabled={!!applyingId}
  {onClose}
>
  <div class="space-y-5 px-5 py-5 text-ink">
    <p class="max-w-2xl text-sm leading-6 text-ink/75">
      Three ways to fill the plan from the {plural(answers, "answer")}. Each one only uses people who asked for a class, are checked off for it, are free at that time, and are under the number of classes they want. None of them takes away anyone's last class. Preview one to see it on the schedule first. Nothing is saved until you apply.
    </p>
    {#if allSame}
      <p class="max-w-2xl text-sm font-semibold leading-6 text-ink" role="status">
        With these answers all three options come out the same{drafts[0]?.metrics.changed ? ", so there is one result to look at." : ", and none of them changes anything."}
      </p>
    {/if}

    <!-- md and up: one column per draft, numbers lined up in rows. -->
    <div class="hidden overflow-hidden rounded-card border border-ink/10 md:block">
      <table class="w-full table-fixed border-collapse text-sm">
        <caption class="sr-only">The three drafts compared</caption>
        <colgroup>
          <col class="w-[30%]" />
          {#each drafts as d (d.id)}<col />{/each}
        </colgroup>
        <thead>
          <tr class="border-b border-ink/10 align-top">
            <td class="px-4 py-3"></td>
            {#each drafts as d (d.id)}
              <th scope="col" class="border-l border-ink/8 px-4 py-3 text-left font-normal">
                <span class="block text-[15px] font-bold leading-tight {d.sameAs ? 'text-ink/60' : 'text-ink'}">{d.title}</span>
                {@render about(d)}
              </th>
            {/each}
          </tr>
        </thead>
        <tbody>
          {#each ROWS as row (row.key)}
            <tr class="border-b border-ink/[0.07] last:border-b-0">
              <th scope="row" class="px-4 py-2.5 text-left text-[13px] font-medium text-ink/75">{row.label}</th>
              {#each drafts as d (d.id)}
                <td class="border-l border-ink/8 px-4 py-2.5 tabular-nums {isBest(row.key, d.id) ? 'font-bold text-ink' : d.sameAs ? 'text-ink/50' : 'text-ink/75'}">
                  {row.value(d.metrics)}
                  {#if isBest(row.key, d.id)}<span class="sr-only"> (better than the others)</span>{/if}
                </td>
              {/each}
            </tr>
          {/each}
        </tbody>
        {#if !nothingToDo}<tfoot>
          <tr class="border-t border-ink/10 bg-ink/[0.02]">
            <td class="px-4 py-3 text-[12.5px] leading-5 text-ink/65">{anyBold ? "Bold is better than the others on that row." : ""}</td>
            {#each drafts as d (d.id)}
              <td class="border-l border-ink/8 px-4 py-3" data-draft={d.id}>{@render actions(d)}</td>
            {/each}
          </tr>
        </tfoot>{/if}
      </table>
    </div>

    <!-- Phones: one block per draft. -->
    <div class="space-y-3 md:hidden">
      {#each drafts as d (d.id)}
        <section class="rounded-card border border-ink/10" aria-label={d.title} data-draft-phone={d.id}>
          <div class="px-4 pt-3.5">
            <h4 class="text-[15px] font-bold leading-tight {d.sameAs ? 'text-ink/60' : ''}">{d.title}</h4>
            <p>{@render about(d)}</p>
          </div>
          <dl class="mt-2.5 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 border-t border-ink/[0.07] px-4 py-2.5 text-[13px]">
            {#each ROWS as row (row.key)}
              <dt class="text-ink/75">{row.label}</dt>
              <dd class="text-right tabular-nums {isBest(row.key, d.id) ? 'font-bold text-ink' : d.sameAs ? 'text-ink/50' : 'text-ink/75'}">{row.value(d.metrics)}</dd>
            {/each}
          </dl>
          {#if !(d.sameAs && allSame) && !nothingToDo}
            <div class="border-t border-ink/[0.07] px-4 py-3">{@render actions(d)}</div>
          {/if}
        </section>
      {/each}
      {#if anyBold}<p class="text-[12.5px] text-ink/65">Bold is better than the others on that row.</p>{/if}
    </div>
  </div>
</SlideOver>
