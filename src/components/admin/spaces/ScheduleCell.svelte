<!--
  One timetable cell (Schedule tab): a filled class, an open slot, or an
  empty time that offers "+" on hover / focus. Used by the room tables and
  the mobile day list. Names come from the database: text only.
-->
<script>
  import { Plus, TriangleAlert } from "@lucide/svelte";
  import { ROOM_SHORT } from "../../../lib/dashboard/spacesAdmin.js";
  import { shortFormatName, slotLabel } from "../../../lib/dashboard/scheduleBuilder.js";

  let {
    slot = null,
    roster = null,
    tint = "#ffffff",
    warnings = [],
    change = null,
    showChange = false,
    highlight = null, // "match" | "dim" | null
    readOnly = false,
    showRoom = false,
    emptyLabel = "",
    onOpen = () => {},
    onAdd = null,
  } = $props();

  const isOpen = $derived(!!slot && !String(slot.instructor || "").trim());
  const format = $derived(slot ? shortFormatName(slot.class_type, roster) : "");
  const marked = $derived(showChange && !!change);
  const label = $derived.by(() => {
    if (!slot) return "";
    const parts = [`${slotLabel(slot)}: ${slot.class_type}`];
    parts.push(isOpen ? "open, no instructor yet" : `with ${slot.instructor}`);
    if (warnings.length) parts.push(`${warnings.length} to check`);
    if (marked) parts.push(change);
    return parts.join(", ");
  });
  const title = $derived.by(() => {
    if (!slot) return "";
    const lines = [slot.class_type, isOpen ? "Open" : slot.instructor];
    for (const w of warnings) lines.push(`! ${w.message}`);
    if (change) lines.push(change);
    return lines.join("\n");
  });
</script>

{#if slot}
  <button
    type="button"
    class="cell group flex w-full flex-col justify-center rounded-[7px] border px-1.5 py-1.5 text-left transition-[border-color,opacity,box-shadow] duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent
      {isOpen ? 'border-dashed border-brand-strong/70 bg-brand-soft hover:border-brand-strong' : 'border-ink/10 hover:border-ink/35'}
      {highlight === 'match' ? 'ring-2 ring-accent ring-offset-1' : ''}
      {highlight === 'dim' ? 'opacity-30 hover:opacity-100' : ''}"
    style={isOpen ? undefined : `background-color: ${tint}`}
    aria-label={label}
    {title}
    onclick={() => onOpen(slot)}
  >
    <span class="line-clamp-2 text-[12px] font-semibold leading-[1.25] text-ink">{format}</span>
    <!-- Marks sit at the end of the second line, so the format name keeps the
         full width of the cell. -->
    <span class="mt-0.5 flex min-w-0 items-center gap-1">
      {#if isOpen}
        <span class="min-w-0 flex-1 text-[11.5px] font-semibold leading-tight text-brand-ink">Open</span>
      {:else}
        <span class="min-w-0 flex-1 truncate text-[11.5px] leading-tight text-ink/70">{slot.instructor}</span>
      {/if}
      {#if warnings.length || marked}
        <span class="flex shrink-0 items-center gap-0.5" aria-hidden="true">
          {#if marked}
            <span class="h-[7px] w-[7px] rounded-full bg-accent"></span>
          {/if}
          {#if warnings.length}
            <TriangleAlert class="h-3 w-3 text-amber-600" strokeWidth={2.5} />
          {/if}
        </span>
      {/if}
    </span>
    {#if showRoom}
      <span class="mt-0.5 text-[11px] leading-tight text-ink/60">{ROOM_SHORT[slot.room] || slot.room}</span>
    {/if}
  </button>
{:else if onAdd && !readOnly}
  <button
    type="button"
    class="flex h-full min-h-[46px] w-full items-center justify-center rounded-[7px] border border-transparent text-ink/0 transition-colors duration-150 hover:border-dashed hover:border-ink/20 hover:text-ink/45 focus-visible:border-dashed focus-visible:border-ink/25 focus-visible:text-ink/55 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
    aria-label={emptyLabel || "Add a class here"}
    title={emptyLabel || "Add a class here"}
    onclick={onAdd}
  >
    <Plus class="h-4 w-4" aria-hidden="true" />
  </button>
{/if}

<style>
  .cell {
    min-height: 46px;
  }
</style>
