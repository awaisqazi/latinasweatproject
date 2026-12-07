<!--
  People rail (Schedule tab, assign from requests): everyone who answered
  the request form, people with nothing first, each with "1 assigned ·
  teaches 3 now" (and their roster weekly max when set) and their ranked
  picks. A pick in a room they are not checked off for says so ("Not
  checked off for La Villita"). Pick someone up by dragging (lg and up), or
  select them with a click, tap or Enter and then pick a class.
  Names come from the database and the public form: text only.
-->
<script>
  import { Check, ChevronDown, GripVertical, Search, X } from "@lucide/svelte";
  import { nameKey, shortFormatName, slotLabel } from "../../../lib/dashboard/scheduleBuilder.js";
  import { ordinal } from "../../../lib/dashboard/classRequests.js";
  import { firstName } from "./assignUi.js";

  let {
    people = [], // peopleBoard().people
    notAnswered = [], // peopleBoard().notAnswered (roster rows)
    roster = null,
    heldKey = "",
    canDrag = true,
    touch = false, // a touch screen: the grip is a full 44 px target and hints say tap
    bare = false, // inside another card (phones): no frame, no title
    paused = false, // a draft preview is on: nobody can be picked up
    onSelect = () => {}, // (held, { keyboard }) => void
    onDragStart = () => {}, // (event, held) => void
    onPlace = () => {}, // (held, slot) => void: a pick row was chosen
  } = $props();

  const PICKS_SHOWN = 3;
  let query = $state("");
  let expanded = $state.raw(new Set());
  let suppressClick = false;

  const q = $derived(nameKey(query));
  const match = (name) => !q || nameKey(name).includes(q);
  const shown = $derived(people.filter((p) => match(p.name)));
  const groups = $derived([
    { id: "nothing", title: "Nothing yet", list: shown.filter((p) => p.status === "nothing") },
    { id: "some", title: "Have some", list: shown.filter((p) => p.status === "some") },
    { id: "done", title: "At their weekly max", list: shown.filter((p) => p.status === "done") },
  ].filter((g) => g.list.length));
  const quiet = $derived(notAnswered.filter((p) => match(p.name)));

  function heldFor(entry) {
    return { key: nameKey(entry.name), name: entry.name, person: entry.person || null, entry };
  }
  function heldForRoster(p) {
    return { key: nameKey(p.name), name: p.name, person: p, entry: null };
  }

  function toggle(id) {
    const next = new Set(expanded);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    expanded = next;
  }

  function down(event, held, fromHandle) {
    if (!canDrag || paused || event.button !== 0) return;
    // Touch drags start from the grip only, so the list still scrolls.
    if (event.pointerType === "touch" && !fromHandle) return;
    suppressClick = false;
    // A finished drag must not also count as a click on the person.
    onDragStart(event, held, () => {
      suppressClick = true;
      window.addEventListener("pointerup", () => setTimeout(() => (suppressClick = false), 0), { once: true, capture: true });
    });
  }
  function click(event, held) {
    if (suppressClick) {
      suppressClick = false;
      return;
    }
    onSelect(held, { keyboard: event.detail === 0 });
  }

  function factsLine(p) {
    return `${p.assigned} assigned · teaches ${p.teachesNow} now${p.cap ? ` · max ${p.cap}` : ""}`;
  }
  const STATE_TEXT = { theirs: "Theirs", open: "Open" };
</script>

{#snippet personHeader(held, line, isHeld, sub = null)}
  <div class="flex items-stretch">
    {#if canDrag}
      <span
        class="grip flex shrink-0 cursor-grab items-center justify-center text-ink/40 hover:text-ink/70 {touch ? 'min-h-11 w-11' : 'w-7'}"
        aria-hidden="true"
        onpointerdown={(e) => down(e, held, true)}
      >
        <GripVertical class="h-4 w-4" />
      </span>
    {/if}
    <button
      type="button"
      class="flex min-h-11 min-w-0 flex-1 select-none items-center justify-between gap-2 py-1.5 pr-2 text-left {canDrag ? 'cursor-grab' : 'pl-3'}"
      aria-pressed={isHeld}
      disabled={paused}
      data-person-key={held.key}
      aria-label={isHeld ? `${held.name} is picked up. Pick a class, or press Escape to put them down.` : `Pick up ${held.name}. ${line}`}
      onpointerdown={(e) => down(e, held, false)}
      onclick={(e) => click(e, held)}
    >
      <span class="min-w-0">
        <span class="block truncate text-sm font-semibold text-ink">{held.name}</span>
        <span class="block text-[12.5px] tabular-nums leading-4 text-ink/70">{line}</span>
        {#if sub}<span class="block text-[12px] leading-4 text-amber-900">{sub}</span>{/if}
      </span>
      {#if isHeld}
        <span class="shrink-0 text-[12px] font-semibold text-accent-strong">Picked up</span>
      {/if}
    </button>
  </div>
{/snippet}

<section
  class={bare ? "flex min-h-0 flex-1 flex-col" : "flex max-h-[inherit] flex-col rounded-card border border-ink/8 bg-white shadow-card"}
  aria-labelledby={bare ? undefined : "people-rail-title"}
>
  {#if !bare}
    <div class="px-4 pt-4">
      <h3 id="people-rail-title" class="text-base font-bold text-ink">People</h3>
      <p class="mt-0.5 text-[12.5px] leading-5 text-ink/70">
        {paused
          ? "Apply or cancel the preview to place people."
          : canDrag
            ? touch
              ? "Drag someone by the grip onto a class, or tap them and then the class."
              : "Drag someone onto a class, or click them and then the class."
            : touch
              ? "Tap someone, then tap a class."
              : "Click someone, then click a class."}
      </p>
    </div>
  {/if}

  <div class="px-3 pt-3">
    <div class="relative">
      <label for={bare ? "people-find-phone" : "people-find"} class="sr-only">Find a person</label>
      <Search class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/45" aria-hidden="true" />
      <input
        id={bare ? "people-find-phone" : "people-find"}
        class="input !pl-9 !pr-9"
        type="search"
        placeholder="Find a person"
        autocomplete="off"
        bind:value={query}
      />
      {#if query}
        <button
          type="button"
          class="absolute right-1.5 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded text-ink/50 hover:text-ink"
          aria-label="Clear the search"
          onclick={() => (query = "")}
        >
          <X class="h-4 w-4" aria-hidden="true" />
        </button>
      {/if}
    </div>
  </div>

  <div class="thin-scroll mt-2 min-h-0 flex-1 overflow-y-auto pb-2">
    {#each groups as g (g.id)}
      <h4 class="flex items-baseline justify-between px-4 pb-1 pt-3 text-[12.5px] font-semibold text-ink/75">
        {g.title} <span class="font-normal tabular-nums text-ink/65">{g.list.length}</span>
      </h4>
      <ul>
        {#each g.list as p (p.id)}
          {@const held = heldFor(p)}
          {@const isHeld = heldKey === held.key}
          {@const open = expanded.has(p.id)}
          {@const picks = open ? p.picks : p.picks.slice(0, PICKS_SHOWN)}
          <li class="mx-2 mb-1 rounded-control border {isHeld ? 'border-accent bg-accent-soft' : 'border-transparent'}">
            {@render personHeader(held, factsLine(p), isHeld, p.linked ? null : "Not on the roster")}
            {#if picks.length}
              <ol class="pb-1.5 {canDrag ? (touch ? 'pl-11' : 'pl-7') : 'pl-3'} pr-2" aria-label={`${p.name}'s picks`}>
                {#each picks as pick (pick.slot_id)}
                  <li>
                    <button
                      type="button"
                      class="group flex w-full items-baseline gap-2 rounded px-1 py-[3px] text-left text-[12.5px] leading-4 hover:bg-ink/[0.04]"
                      aria-label={`Give ${p.name} ${pick.label}, their ${ordinal(pick.rank)} choice. ${pick.state === "taken" ? `Taught by ${pick.by} now.` : pick.state === "theirs" ? "Already theirs." : "Open."}${pick.roomWarning ? ` ${pick.roomWarning}.` : ""}`}
                      disabled={paused}
                      onclick={() => onPlace(held, pick.slot)}
                    >
                      <span class="w-5 shrink-0 text-right font-semibold tabular-nums text-ink/70">{pick.rank}</span>
                      <span class="min-w-0 flex-1">
                        <span class="font-medium tabular-nums text-ink">{slotLabel(pick.slot)}</span>
                        <span class="block truncate text-ink/65">{shortFormatName(pick.class_type, roster)}</span>
                        {#if pick.roomWarning}<span class="block text-amber-900" data-pick-room>{pick.roomWarning}</span>{/if}
                      </span>
                      <span
                        class="shrink-0 text-[12px] {pick.state === 'theirs'
                          ? 'inline-flex items-center gap-0.5 font-semibold text-accent-strong'
                          : pick.state === 'open'
                            ? 'font-semibold text-brand-ink'
                            : 'text-ink/65'}"
                      >
                        {#if pick.state === "theirs"}<Check class="h-3 w-3" aria-hidden="true" />{/if}
                        {pick.state === "taken" ? firstName(pick.by) : STATE_TEXT[pick.state]}
                      </span>
                    </button>
                  </li>
                {/each}
              </ol>
              {#if p.picks.length > PICKS_SHOWN}
                <button
                  type="button"
                  class="mb-1.5 inline-flex items-center gap-1 rounded text-[12.5px] font-semibold text-accent-strong underline-offset-2 hover:underline {canDrag ? 'ml-8' : 'ml-4'}"
                  aria-expanded={open}
                  onclick={() => toggle(p.id)}
                >
                  {open ? "Show top 3" : `All ${p.picks.length} picks`}
                  <ChevronDown class="h-3.5 w-3.5 transition-transform {open ? 'rotate-180' : ''}" aria-hidden="true" />
                </button>
              {/if}
            {:else}
              <p class="pb-2 text-[12.5px] text-ink/65 {canDrag ? 'pl-8' : 'pl-4'}">Their picks are no longer on the plan.</p>
            {/if}
          </li>
        {/each}
      </ul>
    {:else}
      {#if q}
        <p class="px-4 py-3 text-[13px] text-ink/65">No one who answered matches that name.</p>
      {/if}
    {/each}

    {#if quiet.length}
      <details class="group mt-2 border-t border-ink/8" open={!!q}>
        <summary class="flex min-h-10 cursor-pointer list-none items-center justify-between gap-2 px-4 text-[12.5px] font-semibold text-ink/75 [&::-webkit-details-marker]:hidden">
          <span class="inline-flex items-center gap-1.5">
            <ChevronDown class="h-3.5 w-3.5 -rotate-90 text-ink/50 transition-transform group-open:rotate-0" aria-hidden="true" />
            Has not answered
          </span>
          <span class="font-normal tabular-nums text-ink/65">{quiet.length}</span>
        </summary>
        <ul class="pb-1">
          {#each quiet as person (person.id)}
            {@const held = heldForRoster(person)}
            <li class="mx-2 rounded-control border {heldKey === held.key ? 'border-accent bg-accent-soft' : 'border-transparent'}">
              {@render personHeader(held, "Has not answered", heldKey === held.key)}
            </li>
          {/each}
        </ul>
      </details>
    {/if}
  </div>
</section>

<style>
  .grip {
    touch-action: none;
  }
</style>
