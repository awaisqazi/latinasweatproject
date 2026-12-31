<!--
  Private Events · the three spaces for one event: what is open, what is taken
  and by what, and which one to use. `result` comes from roomOptions().
  Saving an event does not book a class room: that is done in Space Calendar.
  Text only, never {@html}.
-->
<script>
  import Button from "../ui/Button.svelte";
  import { ROOM_META } from "../../../lib/dashboard/spacesAdmin.js";
  import { EVENT_SPACE } from "../../../lib/dashboard/privateEvents.js";

  let {
    result,
    place = "", // what is picked now
    loading = false,
    space = false, // only the space, no instructor
    notes = true, // false when the class check beside it already says them
    onPick = () => {},
  } = $props();

  const TONE = { open: "text-emerald-800", day: "text-ink", unknown: "text-amber-900", taken: "text-red-800" };
  const picked = $derived(result.options.find((o) => o.place === result.pick));
</script>

<section class="rounded-card border border-ink/8 bg-white shadow-card" aria-label="Which space to use" aria-live="polite">
  <div class="px-4 pb-3 pt-3.5">
    <h5 class="font-bold text-ink">Which space to use</h5>
    {#if loading}
      <p class="mt-0.5 text-[13px] leading-5 text-ink/80">Checking what is open.</p>
    {:else if result.state === "incomplete"}
      <p class="mt-0.5 text-[13px] leading-5 text-ink/80">Add the date to see what is open.</p>
    {:else}
      {#if picked}
        <p class="mt-0.5 text-[13px] leading-5 text-ink/80"><span class="font-semibold text-ink">Suggested: {picked.label}.</span> {result.why}</p>
      {:else if result.why}
        <p class="mt-0.5 text-[13px] leading-5 text-ink/80">{result.why}</p>
      {/if}
      {#if !result.timed && !(result.why && !picked)}
        <p class="mt-0.5 text-[13px] leading-5 text-ink/80">{space ? "Add both times to check them." : "Add the start time to check that time."}</p>
      {:else if result.timed && result.assumed}
        <p class="mt-0.5 text-[13px] leading-5 text-ink/80">Checked for a 45-minute class.</p>
      {/if}
    {/if}
  </div>
  {#if !loading && result.state === "ran"}
    <ul class="divide-y divide-ink/[0.07] border-t border-ink/[0.07]">
      {#each result.options as o (o.place)}
        <li class="flex items-center justify-between gap-4 px-4 py-2.5">
          <div class="min-w-0 text-[13px] leading-5">
            <p class="flex flex-wrap items-baseline gap-x-2 text-[14px] text-ink">
              <span class="font-bold">{o.label}</span>
              <span class="text-[13px] font-semibold {o.place === EVENT_SPACE && o.state === "open" ? "text-ink" : TONE[o.state]}">{o.status}</span>
            </p>
            {#each o.lines as line, i (i)}<p class="break-words text-ink/80">{line.endsWith(".") ? line : `${line}.`}</p>{/each}
            {#if o.openAt}<p class="text-ink/80">Open {o.openAt}.</p>{/if}
            {#if o.small && o.state !== "taken"}<p class="text-amber-900">More guests than its {ROOM_META[o.place].capacity} class spots.</p>{/if}
            {#if o.place === EVENT_SPACE && o.state !== "taken"}<p class="text-ink/80">Only private events saved here are checked. Ask if LSP has its own event then.</p>{/if}
          </div>
          <div class="flex w-[4.5rem] shrink-0 justify-end">
            {#if place === o.place}<span class="text-[13px] font-semibold text-ink">Picked</span>
            {:else if o.state !== "taken"}<Button size="sm" onclick={() => onPick(o.place)}>Use<span class="sr-only">&nbsp;{o.label}</span></Button>{/if}
          </div>
        </li>
      {/each}
    </ul>
    {#each notes ? result.notes : [] as n (n)}<p class="border-t border-ink/[0.07] px-4 py-2.5 text-[13px] leading-5 text-amber-900">{n}</p>{/each}
  {/if}
</section>
