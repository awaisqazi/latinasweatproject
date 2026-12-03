<!--
  The bar over the canvas while assigning from requests. It says what is
  going on (who is picked up and how to place them, or which draft is being
  previewed) and holds the mode's actions: Draft options, Undo, Done; or
  Apply / Cancel for a preview. Sticks under the dashboard header.
-->
<script>
  import { Eye, Undo2, X } from "@lucide/svelte";
  import Button from "../ui/Button.svelte";
  import { plural } from "./scheduleUi.js";

  let {
    held = null, // { name }
    canDrag = true, // xl and up: dragging works
    touch = false, // a touch screen: say tap, not click
    target = null, // { label, reason, blocked } for the class under the pointer or in focus
    dayDots = false, // the phone day list is showing: its day tabs carry dots
    note = "", // where the held person's picks are when they are not shown
    preview = null, // a draft
    undoLabel = "",
    busy = false,
    applying = false,
    onDrafts = () => {},
    onUndo = () => {},
    onDone = () => {},
    onPutDown = () => {},
    onApplyPreview = () => {},
    onCancelPreview = () => {},
    onBackToOptions = () => {},
    el = $bindable(null),
  } = $props();

  const tapOrClick = $derived(touch ? "tap" : "click");
  const pickedLine = $derived(canDrag ? "is picked up. Drop them on a class, or click one." : `is picked up. ${touch ? "Tap" : "Click"} a class.`);
  const heldHint = $derived(canDrag ? "Numbers are their choices. Esc puts them down." : "Numbers are their choices.");
  const idleHint = $derived(
    canDrag
      ? touch
        ? "Drag a person by the grip onto a class, or tap a person and then a class."
        : "Drag a person from the list onto a class, or click a person and then a class."
      : `${touch ? "Tap" : "Click"} a person under People, then ${tapOrClick} a class.`,
  );
</script>

<div
  bind:this={el}
  class="rounded-card border px-4 py-2.5 shadow-pop {preview ? 'border-accent bg-accent-soft' : held ? 'border-accent bg-white' : 'border-ink/10 bg-white'}"
  role="region"
  aria-label={preview ? "Draft preview" : "Assign from requests"}
  data-assign-bar
>
  {#if preview}
    <div class="flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between">
      <p class="min-w-0 text-sm leading-5 text-ink" role="status">
        <Eye class="mr-1 inline h-4 w-4 -translate-y-px text-accent-strong" aria-hidden="true" />
        <span class="font-semibold">Previewing “{preview.title}”.</span>
        {plural(preview.metrics.changed, "class", "classes")} change, shown in teal.{dayDots ? " Days with a dot have changes." : ""} Nothing is saved yet.
      </p>
      <div class="flex shrink-0 flex-wrap items-center gap-2">
        <Button size="sm" variant="primary" loading={applying} disabled={applying} onclick={onApplyPreview}>Apply</Button>
        <Button size="sm" variant="secondary" disabled={applying} onclick={onBackToOptions}>Back to options</Button>
        <Button size="sm" variant="ghost" disabled={applying} onclick={onCancelPreview}>Cancel</Button>
      </div>
    </div>
  {:else}
    <div class="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
      <!-- Always two lines, so the bar keeps its height when someone is picked up or put down. -->
      <div class="min-w-0 text-sm leading-5" role="status" aria-live="polite">
        {#if held}
          <p class="truncate text-ink" title={`${held.name} ${pickedLine}`}>
            <span class="font-semibold">{held.name}</span>
            {pickedLine}
          </p>
          {#if target}
            <p class="truncate text-[13px] {target.blocked ? 'font-semibold text-red-800' : 'text-ink/75'}" title={`${target.label}: ${target.reason}`}>
              {target.label}: {target.reason}
            </p>
          {:else if note}
            <p class="truncate text-[13px] font-semibold text-brand-ink" title={note}>{note}</p>
          {:else}
            <p class="truncate text-[13px] text-ink/70">{heldHint}</p>
          {/if}
        {:else}
          <p class="truncate font-semibold text-ink">Assigning from requests</p>
          <p class="truncate text-[13px] text-ink/70" title={idleHint}>{idleHint}</p>
        {/if}
      </div>
      <div class="flex shrink-0 flex-wrap items-center gap-2">
        {#if held}
          <Button size="sm" variant="secondary" icon={X} onclick={onPutDown}>Put down</Button>
        {:else}
          <Button size="sm" variant="dark" disabled={busy} onclick={onDrafts}>Draft options</Button>
          <Button size="sm" variant="secondary" icon={Undo2} disabled={busy || !undoLabel} title={undoLabel ? `Undo: ${undoLabel}` : "Nothing to undo"} onclick={onUndo}>Undo</Button>
          <Button size="sm" variant="ghost" disabled={busy} onclick={onDone}>Done</Button>
        {/if}
      </div>
    </div>
  {/if}
</div>
