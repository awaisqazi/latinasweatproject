<!--
  The details of a private event, in the planner. `draft` is a $state object the parent owns; every field writes to it.
  `wrote` holds the client's own words, shown beside the field they belong to.
  Text only, never {@html}.
-->
<script>
  import { ROOM_SHORT, CLASS_ROOMS } from "../../../lib/dashboard/spacesAdmin.js";
  import { nameKey } from "../../../lib/dashboard/scheduleBuilder.js";
  import { AUDIENCES, OFF_SITE, PLACES, placeLabel, spaceOnly } from "../../../lib/dashboard/privateEvents.js";

  import { lengthTo, untilOf } from "../../../lib/dashboard/privateEventRooms.js";

  let {
    draft = $bindable(),
    formats = [],
    suggested = "", // the place to use; on a phone the full list is further down
    wrote = null, // { date, time, guests }
    past = false, // logging an event that already happened
  } = $props();

  const uid = $props.id();
  const id = (name) => `${uid}-${name}`;
  const groups = $derived(CLASS_ROOMS.map((room) => ({ room, formats: formats.filter((f) => f.active !== false && f.room === room) })).filter((g) => g.formats.length));
  // A format that was renamed or switched off stays selectable on old events.
  const oldFormat = $derived(
    draft.format_name && !formats.some((f) => f.active !== false && nameKey(f.name) === nameKey(draft.format_name)) ? draft.format_name : "",
  );
  const loose = $derived(past || spaceOnly(draft));
  const chairs = AUDIENCES.find((a) => a.value === "chair");
  const inRoom = $derived(CLASS_ROOMS.includes(draft.place));

  // Only the space: from and until, setup and cleanup included. It is stored as
  // a start and a length like any event. An end typed first waits for a start.
  const rental = $derived(!past && spaceOnly(draft));
  let early = $state("");
  const until = $derived(untilOf(draft) || early);
  function setUntil(value) {
    early = value;
    draft.duration_minutes = lengthTo(draft.start_time, value);
  }
  function setStart(value) {
    const end = until;
    draft.start_time = value;
    if (rental && end) setUntil(end); // the end stays where it was
  }

  function setPlace(value) {
    draft.place = value;
    if (!CLASS_ROOMS.includes(value)) draft.in_class = false;
  }
  function toggleAudience(value, on) {
    draft.audience = on ? [...draft.audience, value] : draft.audience.filter((a) => a !== value);
  }
</script>

{#snippet label(name, text, required = false)}
  <label class="mb-1 block text-[13px] font-semibold text-ink" for={id(name)}>{text}{#if required}<span aria-hidden="true">&nbsp;*</span><span class="sr-only"> (needed)</span>{/if}</label>
{/snippet}
{#snippet check(checked, text, onchange)}
  <label class="inline-flex min-h-8 cursor-pointer items-center gap-2 text-[13px] text-ink">
    <input type="checkbox" class="h-4 w-4 accent-[var(--color-accent)]" {checked} onchange={(e) => onchange(e.currentTarget.checked)} />
    {text}
  </label>
{/snippet}
{#snippet theirWords(what, text)}
  {#if text}<p class="mt-1 break-words text-[12.5px] leading-[1.45] text-ink/70">Their {what}: “{text}”</p>{/if}
{/snippet}

<div class="grid gap-x-6 gap-y-4">
  <div class="space-y-4">
    <p class="text-[12.5px] leading-4 text-ink/70">* Needed to save</p>
    <div>
      {@render label("name", "Event name", true)}
      <input id={id("name")} class="input" type="text" maxlength="200" autocomplete="off" bind:value={draft.event_name} />
      {#if !loose}<p class="mt-1 text-[12.5px] leading-[1.45] text-ink/70">Instructors see this. Leave out a private client's full name.</p>{/if}
    </div>
    <div class="grid grid-cols-2 gap-3">
      <div class="min-w-0">
        {@render label("date", "Date", !spaceOnly(draft))}
        <input id={id("date")} class="input" type="date" bind:value={draft.event_date} />
      </div>
      <div class="min-w-0">
        {@render label("start", rental ? "Needed from" : "Class starts", !loose)}
        <input id={id("start")} class="input" type="time" step="300" value={draft.start_time} onchange={(e) => setStart(e.currentTarget.value)} />
      </div>
    </div>
    {#if rental}<p class="!mt-1 text-[12.5px] leading-[1.45] text-ink/70">Count setup and cleanup.</p>{/if}
    {#if past}<p class="!mt-1 text-[12px] leading-4 text-ink/75">Leave the time or length empty if nobody knows.</p>{/if}
    {#if wrote?.date || wrote?.time}
      <div class="!mt-1">
        {@render theirWords("date", wrote.date)}
        {@render theirWords("time, with setup and cleanup", wrote.time)}
      </div>
    {/if}
    <div class="grid grid-cols-2 gap-3">
      <div>
        {#if rental}
          {@render label("until", "Until")}
          <input id={id("until")} class="input" type="time" step="300" value={until} onchange={(e) => setUntil(e.currentTarget.value)} />
        {:else}
          {@render label("length", "Length in minutes", !loose)}
          <input id={id("length")} class="input" type="number" min="10" max="720" step="5" inputmode="numeric" bind:value={draft.duration_minutes} />
        {/if}
      </div>
      <div>
        {@render label("needed", "Instructors")}
        <select id={id("needed")} class="select" bind:value={draft.instructors_needed}>
          <option value={0}>None</option>
          <option value={1}>1</option>
          <option value={2}>2</option>
          {#if draft.instructors_needed > 2}<option value={draft.instructors_needed}>{draft.instructors_needed}</option>{/if}
        </select>
      </div>
    </div>
    {#if !spaceOnly(draft)}<div>
      {@render label("format", "Format")}
      <select id={id("format")} class="select" bind:value={draft.format_name}>
        <option value="">{past ? "Not known" : "Pick a format"}</option>
        {#if oldFormat}<option value={oldFormat}>{oldFormat}</option>{/if}
        {#each groups as g (g.room)}
          <optgroup label={ROOM_SHORT[g.room]}>
            {#each g.formats as f (f.id)}<option value={f.name}>{f.name}</option>{/each}
          </optgroup>
        {/each}
      </select>
    </div>{/if}
    <div>
      {@render label("place", "Place", true)}
      <select id={id("place")} class="select" value={draft.place} onchange={(e) => setPlace(e.currentTarget.value)}>
        <option value="" disabled>Pick a place</option>
        {#each PLACES as p (p.value)}<option value={p.value}>{p.label}</option>{/each}
      </select>
      {#if suggested && suggested !== draft.place}
        <p class="mt-1 flex items-center justify-between gap-3 text-[13px] leading-5 text-ink/80 lg:hidden">
          <span>Suggested: {placeLabel(suggested)}</span>
          <button type="button" class="min-h-9 shrink-0 font-semibold text-accent-strong underline-offset-2 hover:underline" onclick={() => setPlace(suggested)}>Use it</button>
        </p>
      {/if}
    </div>
    {#if inRoom && !spaceOnly(draft)}
      <label class="flex cursor-pointer items-start gap-2 text-[13px] leading-5 text-ink">
        <input type="checkbox" class="mt-0.5 h-4 w-4 shrink-0 accent-[var(--color-accent)]" bind:checked={draft.in_class} />
        The group {past ? "joined" : "is joining"} a class on the regular schedule
      </label>
    {/if}
    {#if draft.place === OFF_SITE}
      <div>
          {@render label("address", "Address")}
          <input id={id("address")} class="input" type="text" maxlength="300" autocomplete="off" bind:value={draft.address} />
          {#if !loose}<p class="mt-1 text-[12.5px] text-ink/70">Needed before you can email an instructor.</p>{/if}
      </div>
      {#if !loose}
        <div>
          {@render label("travel", "Minutes of travel each way")}
          <input id={id("travel")} class="input" type="number" min="0" max="300" step="5" inputmode="numeric" bind:value={draft.travel_minutes} />
        </div>
      {/if}
    {/if}
  </div>

  <div class="space-y-4">
    <fieldset>
      <legend class="mb-1 text-[13px] font-semibold text-ink">Who the group is <span class="font-normal text-ink/60">(optional)</span></legend>
      <div class="flex flex-wrap gap-x-5 gap-y-1">
        {#each AUDIENCES.filter((a) => a !== chairs) as a (a.value)}{@render check(draft.audience.includes(a.value), a.label, (on) => toggleAudience(a.value, on))}{/each}
      </div>
    </fieldset>
    <div class="grid grid-cols-3 items-end gap-3">
      <div>
        {@render label("guests", "Guests")}
        <input id={id("guests")} class="input" type="number" min="1" max="10000" inputmode="numeric" bind:value={draft.headcount} />
      </div>
      {#if !loose && !draft.in_class}
        <div>
          {@render label("early", "Minutes before")}
          <input id={id("early")} class="input" type="number" min="0" max="240" step="5" inputmode="numeric" bind:value={draft.arrive_minutes} />
        </div>
        <div>
          {@render label("stay", "Minutes after")}
          <input id={id("stay")} class="input" type="number" min="0" max="240" step="5" inputmode="numeric" bind:value={draft.stay_minutes} />
        </div>
      {/if}
    </div>
    {#if wrote?.guests}<div class="!mt-1">{@render theirWords("guest count", wrote.guests)}</div>{/if}
    {#if !loose}
      <div>
        {@render label("bring", "What the instructor should bring")}
        <input id={id("bring")} class="input" type="text" maxlength="1000" autocomplete="off" bind:value={draft.bring} />
        <div class="mt-1">{@render check(draft.audience.includes("chair"), chairs.label, (on) => toggleAudience("chair", on))}</div>
      </div>
      <div>
        {@render label("note", "Note to instructor")}
        <textarea id={id("note")} class="textarea" rows="2" maxlength="2000" bind:value={draft.note_to_instructor}></textarea>
        <p class="mt-1 text-[12.5px] text-ink/65">Goes in their email.</p>
      </div>
    {:else if past}
      {@render check(draft.audience.includes("chair"), "The class needed chairs", (on) => toggleAudience("chair", on))}
    {/if}
    <div>
      {@render label("internal", "Internal notes")}
      <textarea id={id("internal")} class="textarea" rows="2" maxlength="4000" bind:value={draft.internal_notes}></textarea>
      <p class="mt-1 text-[12.5px] text-ink/65">Only staff see these.</p>
    </div>
  </div>
</div>
