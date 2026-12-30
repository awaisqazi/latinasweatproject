<!--
  One person in the planner: counts and that time on one line, and why, their
  day and their other events in place. Text only, never {@html}.
-->
<script>
  import { slide } from "svelte/transition";
  import { ChevronRight } from "@lucide/svelte";
  import InstructorAvatar from "./InstructorAvatar.svelte";
  import { clashWhy, clock, dayText, eventsShort } from "../../../lib/dashboard/privateEvents.js";

  let {
    rec,
    today,
    window: slot = null, // eventWindow(), to say why something clashes
    checkState = "ran", // ran | blocked | loading | incomplete
    hasFormat = true,
    weeks = 12, // weeks with classes that the recent count covers
    picked = false,
    pickDisabled = false,
    open = false,
    onToggle = () => {},
    onPick = () => {},
    onOpenPerson = () => {},
  } = $props();

  const person = $derived(rec.person);
  const clashes = $derived(rec.busy.clashes);
  const thatTime = $derived(
    clashes.length
      ? `${clashes[0].start === null ? "" : `${clock(clashes[0].coreStart ?? clashes[0].start)} `}${clashes[0].short}${clashes.length > 1 ? ` and ${clashes.length - 1} more` : ""}`
      : checkState === "ran" ? "No class conflict" : checkState === "loading" ? "Checking" : "Not checked",
  );
  const mixed = $derived(rec.mixedWith.length > 0);
  const number = (n) => (n === null ? "–" : mixed ? `${n} for ${rec.mixedWith.length > 1 ? `all ${rec.mixedWith.length + 1}` : "both"}` : String(n));
  const rowId = $derived(`pe-person-${person.id}`);
  const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
</script>

<li class={open ? "bg-[#fafaf8]" : ""}>
  <div class="flex items-center gap-2 pr-3 md:pr-4">
    <button
      type="button"
      id={rowId}
      class="pe-person min-w-0 flex-1 text-left transition-colors duration-100 hover:bg-accent-soft focus-visible:!outline-offset-[-2px]"
      aria-expanded={open}
      aria-controls="{rowId}-more"
      onclick={() => onToggle(person.id)}
    >
      <span class="a-chev text-ink/45" aria-hidden="true"><ChevronRight class="h-4 w-4 transition-transform duration-150 motion-reduce:transition-none {open ? 'rotate-90' : ''}" strokeWidth={2.25} /></span>
      <span class="a-av flex"><InstructorAvatar name={person.name} size={32} /></span>
      <span class="a-name min-w-0">
        <span class="block truncate text-[14px] font-bold leading-5 text-ink" title={person.name}>{person.name}</span>
        {#if mixed && hasFormat}<span class="block text-[12px] leading-4 text-amber-900">History may be combined</span>{/if}
        {#if !rec.hasEmail}<span class="block text-[12px] leading-4 text-amber-900">No email on file</span>{/if}
      </span>
      {#if hasFormat}
        <span class="a-all text-[13px] leading-5 tabular-nums text-ink/80"><span class="md:sr-only">Classes taught:&nbsp;</span>{number(rec.allTime)}</span>
        <span class="a-recent text-[13px] leading-5 tabular-nums text-ink/80"><span class="md:sr-only">In the last {weeks} weeks of classes:&nbsp;</span>{number(rec.recent)}</span>
      {/if}
      <span class="a-events break-words text-[13px] leading-5 tabular-nums text-ink/80"><span class="md:sr-only">Private events:&nbsp;</span>{eventsShort(rec, today)}</span>
      <span class="a-time break-words text-[13px] leading-5 {clashes.length ? 'font-semibold text-red-800' : 'text-ink/80'}">{thatTime}</span>
    </button>
    <button
      type="button"
      class="inline-flex min-h-9 w-[4.75rem] shrink-0 items-center justify-center rounded-control border text-[13px] font-semibold transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-45 {picked
        ? 'border-ink bg-ink text-white hover:bg-black'
        : 'border-ink/20 bg-white text-ink hover:border-ink/40 hover:bg-ink/[0.03]'}"
      aria-pressed={picked}
      aria-label={picked ? `Take off ${person.name}` : `Pick ${person.name}`}
      disabled={pickDisabled}
      onclick={() => onPick(rec)}
    >
      {picked ? "Picked" : "Pick"}
    </button>
  </div>

  {#if open}
    <div id="{rowId}-more" role="group" aria-labelledby={rowId} transition:slide={{ duration: reduce ? 0 : 140 }}>
      <div class="grid gap-x-10 gap-y-4 pb-5 pl-[3.25rem] pr-4 pt-1 text-[13px] leading-5 md:pl-[5.5rem] lg:grid-cols-2">
        <div class="min-w-0">
          <h5 class="font-semibold text-ink">Why</h5>
          <ul class="mt-1 space-y-1 text-ink/80">
            {#each rec.reasons as reason, i (i)}<li>{reason}</li>{/each}
          </ul>
        </div>
        <div class="min-w-0 space-y-4">
          <div>
            <h5 class="font-semibold text-ink">That day</h5>
            <ul class="mt-1 space-y-1 text-ink/80">
              {#each clashes as c, i (i)}<li class="font-semibold text-red-800">{c.text}. {clashWhy(c, slot)}</li>{/each}
              {#each rec.around as a, i (i)}<li>{a.text}</li>{/each}
              {#each rec.busy.freed as f, i (i)}<li>{f}.</li>{/each}
              {#if !clashes.length && !rec.around.length}
                <li>{checkState === "ran" ? "No classes or other private events on the schedule that day." : "Not checked yet."}</li>
              {/if}
            </ul>
          </div>
          {#if rec.events.taught.length}
            <div>
              <h5 class="font-semibold text-ink">Private events taught</h5>
              <ul class="mt-1 space-y-1 text-ink/80">
                {#each rec.events.taught.slice(0, 6) as e (e.id)}
                  <li>{dayText(e.event_date, today)}: {e.event_name}{e.format_name ? `, ${e.format_name}` : ""}</li>
                {/each}
                {#if rec.events.taught.length > 6}<li>And {rec.events.taught.length - 6} earlier.</li>{/if}
              </ul>
            </div>
          {/if}
          <p class="text-ink/80">
            {#if rec.hasEmail}
              Email on file.
            {:else}
              <span class="font-semibold text-amber-900">No email on file, so they cannot be notified from here.</span>
              <button type="button" class="font-semibold text-accent-strong underline-offset-2 hover:underline" onclick={() => onOpenPerson(person.id)}>Open their profile</button>
            {/if}
          </p>
        </div>
      </div>
    </div>
  {/if}
</li>

<style>
  .pe-person {
    display: grid;
    grid-template-columns: 1rem 2rem minmax(0, 1fr);
    grid-template-areas:
      "chev av name"
      "chev av time"
      "chev av all"
      "chev av recent"
      "chev av events";
    column-gap: 0.625rem;
    align-items: center;
    padding: 0.625rem 0 0.625rem 0.75rem;
  }
  .a-chev { grid-area: chev; }
  .a-av { grid-area: av; align-self: start; }
  .a-chev { align-self: start; padding-top: 0.5rem; }
  .a-name { grid-area: name; }
  .a-all { grid-area: all; }
  .a-recent { grid-area: recent; }
  .a-events { grid-area: events; }
  .a-time { grid-area: time; }
  @media (min-width: 768px) {
    .pe-person {
      grid-template-columns: var(--pe-cols);
      grid-template-areas: "chev av name time all recent events";
      column-gap: 0.75rem;
      min-height: 3.25rem;
      padding: 0.5rem 0 0.5rem 1rem;
    }
    .a-chev, .a-av { align-self: center; padding-top: 0; }
  }
</style>
