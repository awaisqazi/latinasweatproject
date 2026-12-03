<!--
  Instructors tab, List view: one instructor as a row that opens in place.
  Closed: name, what they are checked off for, classes a week. Open: check
  boxes that save as they are ticked, their classes on the plan, contact
  details and notes, and a way into the full profile.
  Names, notes and formats come from the database: text only, never {@html}.
-->
<script>
  import { slide } from "svelte/transition";
  import { ChevronRight } from "@lucide/svelte";
  import InstructorAvatar from "./InstructorAvatar.svelte";
  import {
    checkedFormatShortNames,
    shortFormatName,
    slotLabel,
  } from "../../../lib/dashboard/scheduleBuilder.js";

  let {
    person,
    groups = [], // [{ room, label, formats }]
    roster = null,
    slots = [], // this person's classes on the reference plan
    planName = "", // "December", or "" when there is no plan
    open = false,
    reduceMotion = false,
    onToggleOpen = () => {},
    onToggle = () => {},
    onOpen = () => {},
  } = $props();

  const STATUS_WORD = { paused: "Paused", former: "Former" };
  const statusWord = $derived(STATUS_WORD[person.status] || "");
  const checked = $derived(checkedFormatShortNames(person, roster));
  const checkedText = $derived(checked.join(", "));
  const loadText = $derived(!planName ? "No plan yet" : slots.length ? `${slots.length} a week` : "Not on the plan");
  const weeklyMax = $derived(Number(person.weekly_max) > 0 ? Number(person.weekly_max) : 0);
  const email = $derived(String(person.email || "").trim());
  const phone = $derived(String(person.phone || "").trim());
  const notes = $derived(String(person.notes || "").trim());
  const hasDetails = $derived(!!(email || phone || weeklyMax || notes));

  const rowId = $derived(`ins-row-${person.id}`);
  const panelId = $derived(`ins-row-${person.id}-details`);
  const motion = $derived({ duration: reduceMotion ? 0 : 140 });
</script>

<li class={open ? "bg-[#fafaf8]" : ""}>
  <button
    type="button"
    id={rowId}
    class="ins-row w-full text-left transition-colors duration-100 hover:bg-accent-soft focus-visible:!outline-offset-[-2px]"
    aria-expanded={open}
    aria-controls={panelId}
    onclick={() => onToggleOpen(person)}
  >
    <span class="ins-chev grid place-items-center text-ink/45" aria-hidden="true">
      <ChevronRight class="h-4 w-4 transition-transform duration-150 motion-reduce:transition-none {open ? 'rotate-90' : ''}" strokeWidth={2.25} />
    </span>
    <span class="ins-av"><InstructorAvatar name={person.name} size={32} /></span>
    <span class="ins-name flex min-w-0 items-baseline gap-2">
      <span class="truncate text-[14px] font-bold leading-5 text-ink" title={person.name}>{person.name}</span>
      {#if statusWord}<span class="shrink-0 text-[12.5px] leading-5 text-ink/55">{statusWord}</span>{/if}
    </span>
    {#if checked.length}
      <span class="ins-fmts truncate text-[13px] leading-5 text-ink/70" title={checkedText}>{checkedText}</span>
    {:else}
      <span class="ins-fmts truncate text-[13px] leading-5 text-amber-900">Nothing checked off</span>
    {/if}
    <span class="ins-load whitespace-nowrap text-right text-[13px] leading-5 tabular-nums {slots.length ? 'text-ink/80' : 'text-ink/50'}">{loadText}</span>
  </button>

  {#if open}
    <div id={panelId} role="group" aria-labelledby={rowId} transition:slide={motion}>
      <div class="ins-body grid gap-x-12 gap-y-6 pb-5 pt-2 xl:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
        <div class="min-w-0">
          <h5 class="text-[13px] font-semibold text-ink">Formats they teach</h5>
          <div class="mt-2 grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {#each groups as group (group.room)}
              <fieldset class="min-w-0">
                <legend class="mb-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink/55">{group.label}</legend>
                {#if group.formats.length}
                  {#each group.formats as format (format.id)}
                    {@const on = person.formatIds.has(format.id)}
                    <label class="flex min-h-7 min-w-0 cursor-pointer items-center gap-2 text-[13px] leading-4" title={format.name}>
                      <input
                        type="checkbox"
                        class="h-4 w-4 shrink-0 cursor-pointer accent-[var(--color-accent)]"
                        checked={on}
                        aria-label={`${person.name} teaches ${format.name}`}
                        onchange={(e) => onToggle(person, format, e.currentTarget.checked)}
                      />
                      <span class="min-w-0 truncate py-1 {on ? 'font-semibold text-ink' : 'text-ink/60'}" aria-hidden="true">{shortFormatName(format.name, roster)}</span>
                    </label>
                  {/each}
                {:else}
                  <p class="text-[13px] text-ink/55">No formats in this room yet.</p>
                {/if}
              </fieldset>
            {/each}
          </div>
        </div>

        <div class="grid min-w-0 content-start gap-x-10 gap-y-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] xl:grid-cols-1">
          <div class="min-w-0">
            <h5 class="text-[13px] font-semibold text-ink">{planName ? `On the ${planName} plan` : "On the plan"}</h5>
            {#if slots.length}
              <ul class="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-[13px] leading-5">
                {#each slots as slot (slot.id)}
                  <li class="col-span-2 grid grid-cols-subgrid">
                    <span class="whitespace-nowrap tabular-nums text-ink/70">{slotLabel(slot)}</span>
                    <span class="truncate font-semibold text-ink" title={slot.class_type}>{shortFormatName(slot.class_type, roster)}</span>
                  </li>
                {/each}
              </ul>
            {:else}
              <p class="mt-2 text-[13px] leading-5 text-ink/65">
                {planName ? `No classes on the ${planName} plan.` : "There is no plan yet."}
              </p>
            {/if}
          </div>

          <div class="min-w-0">
            {#if hasDetails}
              <h5 class="text-[13px] font-semibold text-ink">Details</h5>
              <dl class="mt-2 space-y-2.5 text-[13px] leading-5 sm:space-y-1.5">
                {#if email}
                  <div class="grid gap-x-3 sm:grid-cols-[5.5rem_minmax(0,1fr)]">
                    <dt class="text-ink/60">Email</dt>
                    <dd class="min-w-0 truncate"><a class="text-accent-strong underline-offset-2 hover:underline" href={`mailto:${email}`} title={email}>{email}</a></dd>
                  </div>
                {/if}
                {#if phone}
                  <div class="grid gap-x-3 sm:grid-cols-[5.5rem_minmax(0,1fr)]">
                    <dt class="text-ink/60">Phone</dt>
                    <dd class="min-w-0 tabular-nums"><a class="text-accent-strong underline-offset-2 hover:underline" href={`tel:${phone.replace(/[^\d+]/g, "")}`}>{phone}</a></dd>
                  </div>
                {/if}
                {#if weeklyMax}
                  <div class="grid gap-x-3 sm:grid-cols-[5.5rem_minmax(0,1fr)]">
                    <dt class="text-ink/60">Weekly max</dt>
                    <dd class="min-w-0 tabular-nums text-ink/85">At most {weeklyMax} a week</dd>
                  </div>
                {/if}
                {#if notes}
                  <div class="grid gap-x-3 sm:grid-cols-[5.5rem_minmax(0,1fr)]">
                    <dt class="text-ink/60">Notes</dt>
                    <dd class="min-w-0 max-w-[60ch] whitespace-pre-line break-words text-ink/85">{notes}</dd>
                  </div>
                {/if}
              </dl>
            {/if}
            <button
              type="button"
              class="inline-flex min-h-9 items-center rounded-control border border-ink/14 bg-white px-3 text-[13px] font-semibold text-ink shadow-card transition-colors duration-150 hover:border-ink/30 hover:bg-ink/[0.03] {hasDetails ? 'mt-4' : ''}"
              aria-label={`Open ${person.name}'s profile`}
              onclick={() => onOpen(person)}
            >
              Edit profile
            </button>
          </div>
        </div>
      </div>
    </div>
  {/if}
</li>

<style>
  /* Phone: two lines. Line 1 the name and classes a week, line 2 the formats. */
  .ins-row {
    display: grid;
    grid-template-columns: 1rem 2rem minmax(0, 1fr) auto;
    grid-template-areas:
      "chev av name load"
      "chev av fmts fmts";
    column-gap: 0.625rem;
    row-gap: 0.125rem;
    align-items: center;
    min-height: 3.5rem;
    padding: 0.5rem 0.75rem;
  }
  .ins-chev { grid-area: chev; }
  .ins-av { grid-area: av; display: flex; }
  .ins-name { grid-area: name; }
  .ins-fmts { grid-area: fmts; min-width: 0; }
  .ins-load { grid-area: load; }
  /* Details line up with the name, not the chevron. */
  .ins-body { padding-left: 5rem; padding-right: 0.75rem; }

  /* Laptop: one line, columns shared with the heading line above. */
  @media (min-width: 768px) {
    .ins-row {
      grid-template-columns: var(--ins-cols);
      grid-template-areas: "chev av name fmts load";
      column-gap: 0.75rem;
      min-height: 3.25rem;
      padding: 0.625rem 1rem;
    }
    .ins-body { padding-left: 5.5rem; padding-right: 1.5rem; }
  }
</style>
