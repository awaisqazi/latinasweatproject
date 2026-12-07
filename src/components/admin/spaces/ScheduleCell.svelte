<!--
  One timetable cell (Schedule tab): a filled class, an open slot, or an
  empty time that offers "+" on hover / focus. Used by the room tables and
  the mobile day list. Names come from the database: text only.

  Assign from requests adds three looks on top (see `extras`):
    asked     how many people asked for the slot (a quiet count)
    drop      while someone is picked up: how the slot reads for them
              (top, asked, fine, unchecked, clash, theirs), with the reason
    proposed  a draft preview: the proposed name, not saved
-->
<script>
  import { Plus, TriangleAlert, User } from "@lucide/svelte";
  import { ROOM_SHORT } from "../../../lib/dashboard/spacesAdmin.js";
  import { isFormatToDecide, shortFormatName, slotLabel } from "../../../lib/dashboard/scheduleBuilder.js";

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
    extras = null, // { asked, showAsked, drop, target, proposed } (assign from requests)
    onOpen = () => {},
    onPick = null, // set while someone is picked up or a draft is previewed: a click goes here
    onAdd = null,
  } = $props();

  const drop = $derived(extras?.drop || null);
  const proposed = $derived(extras?.proposed || null);
  const asked = $derived(extras?.asked || 0);
  const shownName = $derived(proposed ? proposed.instructor || "" : slot?.instructor || "");
  const isOpen = $derived(!!slot && !String(shownName || "").trim());
  const format = $derived(slot ? shortFormatName(slot.class_type, roster) : "");
  const undecided = $derived(!!slot && isFormatToDecide(slot.class_type));
  const marked = $derived(showChange && !!change && !drop && !proposed);
  const rank = $derived(drop && (drop.state === "top" || drop.state === "asked") ? drop.rank : null);
  const blocked = $derived(drop?.state === "clash");
  const dimmed = $derived(drop?.state === "clash" || drop?.state === "unchecked");
  const showCount = $derived(!!extras?.showAsked && asked > 0 && !drop && !proposed);

  const label = $derived.by(() => {
    if (!slot) return "";
    const parts = [`${slotLabel(slot)}: ${slot.class_type}`];
    if (proposed) {
      parts.push(`proposed ${proposed.instructor || "open"}, not saved`);
      parts.push(proposed.from ? `now ${proposed.from}` : "open now");
    } else {
      parts.push(isOpen ? "open, no instructor yet" : `with ${slot.instructor}`);
    }
    if (drop?.reason) parts.push(drop.reason);
    if (asked && extras?.showAsked) parts.push(`${asked} asked for this`);
    if (warnings.length && !drop) parts.push(`${warnings.length} to check`);
    if (marked) parts.push(change);
    return parts.join(", ");
  });
  const title = $derived.by(() => {
    if (!slot) return "";
    const lines = [slot.class_type];
    if (proposed) {
      lines.push(`Proposed: ${proposed.instructor || "Open"} (not saved)`);
      lines.push(`Now: ${proposed.from || "Open"}`);
    } else {
      lines.push(isOpen ? "Open" : slot.instructor);
    }
    if (drop?.reason) lines.push(drop.reason);
    if (asked && extras?.showAsked) lines.push(`${asked} asked for this`);
    if (!drop) for (const w of warnings) lines.push(`! ${w.message}`);
    if (change && !drop && !proposed) lines.push(change);
    return lines.join("\n");
  });

  const ring = $derived.by(() => {
    if (extras?.target) return blocked ? "ring-2 ring-red-600 ring-offset-1" : "ring-[3px] ring-ink ring-offset-1";
    if (!drop) return "";
    if (drop.state === "top") return "ring-2 ring-accent ring-offset-1";
    if (drop.state === "asked") return "ring-1 ring-accent/70";
    if (drop.state === "theirs") return "ring-1 ring-ink/45";
    return "";
  });
</script>

{#if slot}
  <button
    type="button"
    class="cell group relative flex w-full flex-col justify-center rounded-[7px] border px-1.5 py-1.5 text-left transition-[border-color,opacity,box-shadow] duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent
      {proposed
        ? 'border-2 border-dashed border-accent bg-accent-soft'
        : isOpen
          ? 'border-dashed border-brand-strong/70 bg-brand-soft hover:border-brand-strong'
          : 'border-ink/10 hover:border-ink/35'}
      {highlight === 'match' && !drop ? 'ring-2 ring-accent ring-offset-1' : ''}
      {highlight === 'dim' && !drop ? 'opacity-30 hover:opacity-100' : ''}
      {ring}
      {dimmed ? (blocked ? 'opacity-35 saturate-0' : 'opacity-55') : ''}
      {blocked ? 'cursor-not-allowed' : ''}"
    style={isOpen || proposed ? undefined : `background-color: ${tint}`}
    aria-label={label}
    aria-disabled={blocked || undefined}
    data-drop-slot={drop || onPick ? slot.id : undefined}
    {title}
    onclick={() => (onPick ? onPick(slot) : onOpen(slot))}
  >
    <span class="line-clamp-2 text-[12px] font-semibold leading-[1.25] {undecided ? 'text-ink/65' : 'text-ink'} {rank || showCount || extras ? 'pr-4' : ''}">{format}</span>
    <!-- While assigning, the corner mark's space is kept whether it shows a
         count, a rank or nothing, so rows keep their height on pick up. -->
    <!-- Marks sit at the end of the second line, so the format name keeps the
         full width of the cell. -->
    <span class="mt-0.5 flex min-w-0 items-center gap-1">
      {#if proposed}
        <span class="min-w-0 flex-1 truncate text-[11.5px] font-semibold leading-tight text-accent-strong">{proposed.instructor || "Open"}</span>
      {:else if isOpen}
        <span class="min-w-0 flex-1 text-[11.5px] font-semibold leading-tight text-brand-ink">Open</span>
      {:else}
        <span class="min-w-0 flex-1 truncate text-[11.5px] leading-tight text-ink/70">{slot.instructor}</span>
      {/if}
      {#if (warnings.length && !drop && !proposed) || marked}
        <span class="flex shrink-0 items-center gap-0.5" aria-hidden="true">
          {#if marked}
            <span class="h-[7px] w-[7px] rounded-full bg-accent"></span>
          {/if}
          {#if warnings.length && !drop && !proposed}
            <TriangleAlert class="h-3 w-3 text-amber-600" strokeWidth={2.5} />
          {/if}
        </span>
      {/if}
    </span>
    {#if showRoom}
      <span class="mt-0.5 text-[11px] leading-tight text-ink/60">{ROOM_SHORT[slot.room] || slot.room}</span>
    {/if}
    {#if rank}
      <span
        class="absolute right-[3px] top-[3px] grid h-[17px] min-w-[17px] place-items-center rounded-full px-1 text-[10.5px] font-bold tabular-nums leading-none
          {drop.state === 'top' ? 'bg-accent text-white' : 'border border-accent/50 bg-white text-accent-strong'}"
        aria-hidden="true">{rank}</span
      >
    {:else if showCount}
      <span class="absolute right-[4px] top-[4px] inline-flex items-center gap-px text-[10.5px] font-semibold tabular-nums leading-none text-ink/70" aria-hidden="true">
        <User class="h-2.5 w-2.5" strokeWidth={2.5} />{asked}
      </span>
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
