<!--
  Studio Spaces · Private Events · planner. One screen for a new event, for
  changing one, for assigning (or replacing) its instructor, and for logging a
  past one. The details on the left drive the check and the list on the right.

  Wording: a clear check says "No class conflict", never "available". The
  check cannot see anyone's personal plans.
-->
<script>
  import { onMount, untrack } from "svelte";
  import { ArrowLeft, X } from "@lucide/svelte";
  import Banner from "../ui/Banner.svelte";
  import Button from "../ui/Button.svelte";
  import ConfirmDialog from "../ui/ConfirmDialog.svelte";
  import PrivateEventForm from "./PrivateEventForm.svelte";
  import PrivateEventPersonRow from "./PrivateEventPersonRow.svelte";
  import PrivateEventRooms from "./PrivateEventRooms.svelte";
  import { loadPlanSlots, nameKey } from "../../../lib/dashboard/scheduleBuilder.js";
  import {
    ACTIVE_WEEKS, EVENT_SPACE, OFF_SITE, checkEvent, clashLine, clashNext, clashWhy, confirmList, dayText, daysNeeded, isDate, isPerson, joinWords, longDate, noEventYet, noWasForAnotherTime, orderLine, pairingNote, placeLabel, recommendForEvent, spaceOnly, staleHistory, uncheckedNote, windowText,
  } from "../../../lib/dashboard/privateEvents.js";
  import { formatTime12 } from "../../../lib/dashboard/spacesAdmin.js";
  import { activePeople, draftProblem, blankEvent, isCheckedOff, planDraft, willAskAgain } from "../../../lib/dashboard/privateEventFlow.js";
  import { roomOptions } from "../../../lib/dashboard/privateEventRooms.js";
  import { CONFLICT, loadBookingsNear, loadPrivateEvents, loadSubsNear, saveEvent } from "../../../lib/dashboard/privateEventsData.js";

  let {
    supabase,
    event = null, // the saved event, or null for a new one
    logging = false, // opened with "Log a past event"
    events = [],
    roster,
    plans = [], // null when they did not load
    history = null,
    historyError = "",
    today,
    onSaved = () => {},
    onClose = () => {},
    onReload = async () => {},
    onOpenPerson = () => {},
  } = $props();

  // The draft starts from the event once; later reloads do not overwrite what
  // is being typed (the save checks the version).
  let draft = $state(untrack(() => (event ? planDraft(event, today) : { ...blankEvent(), ...(logging ? { duration_minutes: "" } : {}) })));
  let picks = $state.raw(untrack(() => (event ? activePeople(event).map(({ instructor_id, name, taught, reply }) => ({
    instructor_id,
    name,
    // Closing an event that was planned: start from who said yes.
    taught: event.status !== "done" && taught === null && reply === "accepted" ? true : taught,
  })) : [])));
  const start = untrack(() => JSON.stringify([draft, picks]));
  const dirty = $derived(JSON.stringify([draft, picks]) !== start);

  const isPast = $derived(isDate(draft.event_date) && draft.event_date < today);
  // A past date asks who taught; everything else plans ahead.
  const past = $derived(event?.status === "done" || isPast || (logging && !isDate(draft.event_date)));
  const space = $derived(!past && spaceOnly(draft));
  const wrote = $derived(event?.request ? { date: event.request.date_text, time: event.request.time_text, guests: event.request.guests_text } : null);

  /* ---------------- what the check needs ---------------- */
  let slotsByPlan = $state.raw(new Map());
  let near = $state.raw({ date: "", subs: null, bookings: null });
  let loadingFor = $state("");

  // With no time yet, the day is read all the same, to show what is on.
  const dayOf = (d) => ({ ...d, start_time: d.start_time || "12:00", duration_minutes: d.duration_minutes || 60 });
  async function loadNear(date, fresh = false) {
    const ids = [...new Set(daysNeeded(dayOf({ ...$state.snapshot(draft), event_date: date }), plans).map((d) => d.cover?.plan.id).filter(Boolean))];
    const missing = ids.filter((id) => fresh || !slotsByPlan.has(id));
    const [subs, bookings, ...slots] = await Promise.all([
      loadSubsNear(supabase, date),
      loadBookingsNear(supabase, date),
      ...missing.map((id) => loadPlanSlots(supabase, id)),
    ]);
    const next = new Map(slotsByPlan);
    missing.forEach((id, i) => (slots[i].error ? next.delete(id) : next.set(id, slots[i].data)));
    return { near: { date, subs: subs.data, bookings: bookings.data }, slotsByPlan: next };
  }

  let seq = 0;
  // Reloads when the date changes, or when travel reaches into another plan.
  const needs = $derived(isDate(draft.event_date) && !past ? `${draft.event_date}|${daysNeeded(dayOf(draft), plans).map((d) => d.cover?.plan.id).join()}` : "");
  $effect(() => {
    const key = needs;
    untrack(async () => {
      if (!key || !supabase) return;
      const mine = ++seq;
      loadingFor = key;
      const res = await loadNear(key.split("|")[0]);
      if (mine !== seq) return;
      near = res.near;
      slotsByPlan = res.slotsByPlan;
      loadingFor = "";
    });
  });

  const args = $derived({ event: draft, plans, slotsByPlan, subs: near.subs, bookings: near.bookings, events, roster });
  const loadingCheck = $derived(!!loadingFor || (!!needs && near.date !== draft.event_date));
  const check = $derived(checkEvent(loadingCheck ? { ...args, event: { ...draft, event_date: "" } } : args));
  const checkState = $derived(loadingCheck ? "loading" : check.state);
  // A group in a regular class, or an event away from the studio, needs no room.
  const rooms = $derived(past || draft.in_class || draft.place === OFF_SITE ? null : roomOptions({ event: draft, plans, slotsByPlan, events, bookings: near.bookings, roster }));
  const recs = $derived(recommendForEvent({ event: draft, roster, check, events, history, today }));

  /* ---------------- list ---------------- */
  let onlyNew = $state(false);
  let openIds = $state.raw(new Set());
  let showUnchecked = $state(false);
  const shown = $derived(onlyNew ? recs.recommended.filter(noEventYet) : recs.recommended);
  const hasFormat = $derived(!!draft.format_name);
  const all = $derived([...recs.recommended, ...recs.busy, ...recs.unchecked, ...recs.saidNo]);
  const picked = $derived(picks.map((p) => all.find((r) => isPerson(p, r.person))).filter(Boolean));
  const pairing = $derived(pairingNote(picked, Number(draft.instructors_needed)));
  // Someone picked from the group that is not checked off for the format.
  const notChecked = $derived(hasFormat ? picks.filter((p) => p.instructor_id && !isCheckedOff(roster?.instructorById?.get(p.instructor_id), draft.format_name, roster)).map((p) => uncheckedNote(p.name, draft.format_name)) : []);
  // Kept in sight by the save button: the person may be in a list that is folded.
  const pickClashes = $derived(checkState !== "ran" ? [] : picks.flatMap((p) => {
    const person = p.instructor_id && roster?.instructorById?.get(p.instructor_id);
    return person ? check.busyFor(person).clashes.map((c) => `${clashLine(c, p.name)}. ${clashNext(c)}`) : [];
  }));
  const reminders = $derived(confirmList(draft));
  const through = $derived(history?.through ? dayText(history.through, today) : "");
  const stale = $derived(staleHistory(history, today));
  const weeks = $derived(history?.weeks || ACTIVE_WEEKS);
  const saidNo = $derived(joinWords((draft.people || []).filter((p) => p.reply === "declined" && !noWasForAnotherTime(p, draft) && !picks.some((x) => isPerson(x, p))).map((p) => p.name)));

  function toggleOpen(id) {
    const next = new Set(openIds);
    if (!next.delete(id)) next.add(id);
    openIds = next;
  }
  const isPicked = (rec) => picks.some((p) => isPerson(p, rec.person));
  function pick(rec) {
    const row = { instructor_id: rec.person.id, name: rec.person.name };
    if (isPicked(rec)) picks = picks.filter((p) => !isPerson(p, rec.person));
    // One place: the new pick takes it. Two: take someone off first.
    else if (Number(draft.instructors_needed) === 1) picks = [row];
    else picks = [...picks, row];
  }
  const full = $derived(Number(draft.instructors_needed) > 1 && picks.length >= Number(draft.instructors_needed));

  /* ---------------- who taught (past events) ---------------- */
  let addName = $state("");
  const everyone = $derived([...(roster?.instructors || [])].filter((p) => !picks.some((x) => isPerson(x, p))));
  function addTaught() {
    const name = addName.trim().replace(/\s+/g, " ");
    if (!name) return;
    const person = roster?.instructorByName?.get(nameKey(name));
    const row = { instructor_id: person?.id || null, name: person?.name || name, taught: true };
    if (!picks.some((p) => (row.instructor_id ? p.instructor_id === row.instructor_id : nameKey(p.name) === nameKey(row.name)))) picks = [...picks, row];
    addName = "";
  }
  function setTaught(p, on) {
    picks = picks.map((x) => (x === p ? { ...x, taught: on } : x));
  }

  /* ---------------- saving ---------------- */
  let busy = $state(false);
  let error = $state("");
  let conflict = $state(false);
  let warnings = $state.raw([]); // shown in the confirm dialog
  let asking = $state(false);
  let leaving = $state(false);
  const problem = $derived(draftProblem(draft, { past }));
  const askAgain = $derived(event ? willAskAgain(event, draft) : []);

  // Read everything again right before saving, so a class or event added in
  // the meantime is caught.
  async function save() {
    if (busy || problem) return;
    error = "";
    if (past || space) return commit();
    if (!picks.length) return commit();
    busy = true;
    const [res, latest] = await Promise.all([loadNear(draft.event_date, true), loadPrivateEvents(supabase)]);
    near = res.near;
    slotsByPlan = res.slotsByPlan;
    const now = checkEvent({ event: $state.snapshot(draft), plans, slotsByPlan: res.slotsByPlan, subs: res.near.subs, bookings: res.near.bookings, events: latest.data?.events || events, roster });
    busy = false;
    const found = [];
    if (now.state !== "ran") found.push(now.reason);
    if (latest.error) found.push("Other private events did not load again, so a new one may be missing from this check.");
    if (res.near.subs === null) found.push("Accepted sub requests did not load, so someone covering a class then may be missing from this check.");
    for (const p of picks) {
      const person = roster?.instructorById?.get(p.instructor_id) || p;
      for (const c of now.busyFor(person).clashes) found.push(`${clashLine(c, p.name)}. ${clashWhy(c, now.window)} ${clashNext(c)}`);
    }
    for (const c of now.room.clashes) found.push(`The room is taken: ${c}.`);
    found.push(...notChecked);
    if (found.length) {
      warnings = found;
      asking = true;
      return;
    }
    commit();
  }

  async function commit() {
    asking = false;
    busy = true;
    // Planned people keep "taught" unset; a past event records it.
    const people = space ? [] : picks.map((p) => (past ? { ...p, taught: p.taught ?? null } : { instructor_id: p.instructor_id, name: p.name }));
    const done = past && (!event || event.status === "planning" || event.status === "confirmed") && (isPast || logging);
    const res = await saveEvent(supabase, $state.snapshot(draft), people, { done });
    busy = false;
    if (res.error) {
      error = res.error;
      conflict = res.code === CONFLICT;
      return;
    }
    onSaved(res.data);
  }

  function leave() {
    if (dirty) leaving = true;
    else onClose();
  }

  const title = $derived(event ? event.event_name : logging ? "Log a past event" : "Plan an event");
  let heading;
  onMount(() => {
    heading?.focus({ preventScroll: true });
    heading?.scrollIntoView({ block: "start" });
  });

  // On a phone the details fold to one line, so who to ask is right there. They
  // start open when something needed is missing.
  let showDetails = $state(untrack(() => logging || !!draftProblem(draft, { past }) || (!past && !space && !draft.format_name)));
  const oneLine = $derived([
    isDate(draft.event_date) ? dayText(draft.event_date, today) : "No date",
    draft.start_time ? formatTime12(draft.start_time) : "",
    draft.format_name,
    draft.place ? placeLabel(draft.place) : "",
  ].filter(Boolean).join(" · "));
  let showList = $state(false);
</script>

{#snippet group(list)}
  <ul class="divide-y divide-ink/[0.07]">
    {#each list as rec (rec.person.id)}
      <PrivateEventPersonRow
        {rec}
        {today}
        window={check.window}
        {checkState}
        {hasFormat}
        {weeks}
        picked={isPicked(rec)}
        pickDisabled={full && !isPicked(rec)}
        open={openIds.has(rec.person.id)}
        onToggle={toggleOpen}
        onPick={pick}
        {onOpenPerson}
      />
    {/each}
  </ul>
{/snippet}

{#snippet reminderList()}
  <ul class="mt-1.5 list-disc space-y-0.5 pl-5 text-ink/85 md:columns-2 md:gap-8">
    {#each reminders as r (r)}<li class="break-inside-avoid">{r}</li>{/each}
  </ul>
{/snippet}

<div class="space-y-4">
  <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
    <Button variant="ghost" size="sm" icon={ArrowLeft} onclick={leave} class="-ml-3">Back to events</Button>
    <h4 bind:this={heading} tabindex="-1" class="min-w-0 scroll-mt-24 truncate text-lg font-bold text-ink !outline-none">{title}</h4>
  </div>

  <div class="grid gap-6 lg:grid-cols-[21rem_minmax(0,1fr)]">
    <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 lg:hidden {showDetails ? 'hidden' : ''}">
      <p class="min-w-0 text-[14px] leading-5 text-ink">{oneLine}</p>
      <Button size="sm" onclick={() => (showDetails = true)}>Edit details</Button>
    </div>
    <section aria-label="Event details" class="self-start rounded-card border border-ink/8 bg-white p-4 shadow-card {showDetails ? '' : 'hidden lg:block'}">
      <PrivateEventForm bind:draft formats={roster?.formats || []} {wrote} {past} suggested={rooms && !loadingCheck ? rooms.pick : ""} />
      {#if !problem && !past && !space && hasFormat}<Button class="mt-4 w-full lg:!hidden" onclick={() => (showDetails = false)}>Show who to ask</Button>{/if}
    </section>

    <section aria-label={past ? "Who taught" : "Who to ask"} class="min-w-0 space-y-4">
      {#if past}
        <div class="rounded-card border border-ink/8 bg-white p-4 shadow-card">
          <h5 class="font-bold text-ink">Who taught it?</h5>
          <p class="mt-1 text-[13px] leading-5 text-ink/75">Tick only the people who taught. If nobody remembers, leave it blank. The event is still saved, and it counts as nobody's experience.</p>
          {#if picks.length}
            <ul class="mt-3 divide-y divide-ink/[0.07]">
              {#each picks as p (p.instructor_id || p.name)}
                <li class="flex min-h-11 items-center justify-between gap-3">
                  <label class="flex min-w-0 cursor-pointer items-center gap-2.5 text-[14px] font-semibold text-ink">
                    <input type="checkbox" class="h-4 w-4 shrink-0 accent-[var(--color-accent)]" checked={p.taught === true} onchange={(e) => setTaught(p, e.currentTarget.checked)} />
                    <span class="truncate">{p.name}</span>
                    {#if p.taught !== true}<span class="font-normal text-ink/65">not ticked</span>{/if}
                  </label>
                  <Button variant="ghost" size="sm" onclick={() => (picks = picks.filter((x) => x !== p))}>Take off</Button>
                </li>
              {/each}
            </ul>
          {/if}
          <form class="mt-3 flex max-w-md gap-2" onsubmit={(e) => (e.preventDefault(), addTaught())}>
            <label class="sr-only" for="pe-taught">Add who taught</label>
            <input id="pe-taught" class="input" type="text" list="pe-people" maxlength="120" autocomplete="off" placeholder="Name" bind:value={addName} />
            <datalist id="pe-people">{#each everyone as p (p.id)}<option value={p.name}></option>{/each}</datalist>
            <Button type="submit" onclick={() => {}}>Add</Button>
          </form>
        </div>
        {#if isPast && event && event.status !== "done"}
          <p class="text-[13px] text-ink/75">The date has passed, so saving marks this event done.</p>
        {/if}
      {:else}
        <!-- The check -->
        <div class="rounded-card border border-ink/8 bg-white px-4 py-3.5 text-[13px] leading-5 shadow-card" aria-live="polite">
          {#if checkState === "incomplete"}
            <p class="text-ink/80">{space ? "Add the date and both times to check if the space is taken." : check.reason}</p>
          {:else if checkState === "loading"}
            <p class="text-ink/80">Checking {longDate(draft.event_date)}.</p>
          {:else}
            <p class="text-[14px] font-semibold text-ink">{longDate(draft.event_date)}</p>
            <p class="text-ink/80">{draft.in_class ? "Checked against the class time only." : space ? "" : `The instructor is busy ${windowText(check.window)}.`}</p>
            {#if checkState === "blocked"}<p class="mt-2 font-semibold text-red-800">{check.reason}</p>{/if}
            {#each check.room.clashes as c, i (i)}<p class="mt-2 font-semibold text-red-800">The room is taken: {c}.</p>{/each}
            {#if check.room.own}<p class="mt-2 text-ink/80">{check.room.own}</p>
            {:else if check.room.applies && !check.room.clashes.length && !check.room.note && checkState === "ran"}
              <p class="mt-2 text-ink/80">{draft.in_class ? "No other booking in the room." : "The room has no class or booking then. Saving does not book it. Add it in Space Calendar."}</p>
            {/if}
            {#if check.room.note && draft.place !== EVENT_SPACE}<p class="mt-2 text-amber-900">{check.room.note}</p>{/if}
            {#each check.notes as n, i (i)}<p class="mt-2 text-amber-900">{n}</p>{/each}
          {/if}
          {#if historyError && !space}<p class="mt-2 text-amber-900">{historyError} Classes taught are not part of the order below.</p>{/if}
        </div>

        {#if rooms}<PrivateEventRooms result={rooms} place={draft.place} loading={loadingCheck} {space} notes={checkState === "incomplete"} onPick={(p) => (draft.place = p)} />{/if}

        {#if space}
          <p class="text-[14px] leading-6 text-ink/80">This event is only the space, so there is nobody to pick. Choose 1 or 2 instructors in the details if that changes.</p>
        {:else if !hasFormat}
          <p class="text-[14px] leading-6 text-ink/80">Pick a format to see who to ask first.</p>
        {:else}
          {#if saidNo}<p class="text-[14px] font-semibold leading-6 text-ink">{saidNo} said no.{picks.length < Number(draft.instructors_needed) ? " Pick someone else." : ""}</p>{/if}
          <div class="space-y-2">
            <div class="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <h5 class="font-bold text-ink">Who to ask first</h5>
              <label class="inline-flex min-h-8 cursor-pointer items-center gap-2 text-[13px] font-medium text-ink">
                <input type="checkbox" class="h-4 w-4 accent-[var(--color-accent)]" bind:checked={onlyNew} />
                No private event yet
              </label>
            </div>
            <p class="max-w-[78ch] text-[13px] leading-5 text-ink/75">
              {orderLine({ formatName: draft.format_name, audience: draft.audience, small: recs.small, weeks })}{through && !stale ? ` Class counts run through ${through}.` : ""}
            </p>
            {#if stale}<p class="max-w-[78ch] text-[13px] font-semibold leading-5 text-amber-900">{stale}</p>{/if}
            <div class="pe-people overflow-hidden rounded-card border border-ink/8 bg-white shadow-card">
              <div class="pe-head hidden border-b border-ink/10 text-[12px] font-semibold leading-4 text-ink/65 md:grid">
                <span class="col-start-3">Instructor</span>
                <span>That time</span>
                <span>Classes taught</span>
                <span>Last {weeks} weeks of classes</span>
                <span>Private events</span>
              </div>
              {#if shown.length}
                {@render group(shown)}
              {:else}
                <p class="px-4 py-6 text-[14px] text-ink/80">
                  {#if recs.recommended.length}Everyone here has a private event done or coming up.
                  {:else if recs.busy.length}Everyone checked off for {draft.format_name} has something at or close to that time.
                  {:else}Nobody is checked off for {draft.format_name}. You can check people off in the Instructors tab.{/if}
                </p>
              {/if}
            </div>
          </div>

          {#if recs.busy.length}
            <div class="space-y-2">
              <h5 class="font-bold text-ink">Has something at or close to that time</h5>
              <div class="pe-people overflow-hidden rounded-card border border-ink/8 bg-white shadow-card">{@render group(recs.busy)}</div>
            </div>
          {/if}
          {#if recs.unchecked.length}
            <div class="space-y-2">
              <button type="button" class="min-h-9 text-[14px] font-semibold text-accent-strong underline-offset-2 hover:underline" aria-expanded={showUnchecked} onclick={() => (showUnchecked = !showUnchecked)}>
                {showUnchecked ? "Hide" : "Show"} {recs.unchecked.length} not checked off for {draft.format_name}
              </button>
              {#if showUnchecked}
                <div class="pe-people overflow-hidden rounded-card border border-ink/8 bg-white shadow-card">{@render group(recs.unchecked)}</div>
              {/if}
            </div>
          {/if}
        {/if}

      {/if}

      <!-- Save bar -->
      <div class="sticky bottom-3 z-10 rounded-card border border-ink/12 bg-white px-4 py-3 shadow-pop">
        {#if error}
          <Banner tone="error" message={error} onRetry={conflict ? () => onReload(event.id) : null} retryLabel="Load the latest version" class="mb-3" />
        {/if}
        {#if !past && !space && picks.length}
          <div class="mb-2 text-[13px] leading-5">
            <p class="flex flex-wrap items-center gap-x-3 text-ink/80">
              <span><span class="font-bold text-ink">Before you ask:</span> have they passed the teaching check, and are they free that day?</span>
              <button type="button" class="min-h-8 font-semibold text-accent-strong underline-offset-2 hover:underline" aria-expanded={showList} onclick={() => (showList = !showList)}>{showList ? "Hide the full list" : "Show the full list"}</button>
            </p>
            {#if showList}
              <div class="max-h-[40vh] overflow-y-auto pb-1">
                {@render reminderList()}
                <p class="mt-1.5 text-ink/75">From the Instructor Handbook. The dashboard does not know these.</p>
              </div>
            {/if}
          </div>
        {/if}
        {#if !past && !space}{#each pickClashes as c (c)}<p class="mb-2 text-[13px] font-semibold leading-5 text-red-800">{c}</p>{/each}{#each notChecked as n (n)}<p class="mb-2 text-[13px] font-semibold leading-5 text-amber-900">{n}</p>{/each}{/if}
        {#if askAgain.length}<p class="mb-2 text-[13px] leading-5 text-amber-900">{askAgain.join(" and ")} said yes to the old details. Saving asks them again.</p>{/if}
        {#if !past && !space && pairing}<p class="mb-2 text-[13px] leading-5 text-amber-900">{pairing}</p>{/if}
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1 text-[14px] text-ink">
            {#if past}
              <span>{picks.some((p) => p.taught) ? `Taught by ${picks.filter((p) => p.taught).map((p) => p.name).join(" and ")}` : "Teacher not recorded"}</span>
            {:else if space}
              <span class="text-ink/75">Only the space</span>
            {:else if picks.length}
              {#each picks as p (p.instructor_id || p.name)}
                <span class="inline-flex items-center gap-1 font-semibold">
                  {p.name}
                  <button type="button" class="grid h-8 w-8 place-items-center rounded text-ink/60 hover:text-ink" aria-label="Take off {p.name}" onclick={() => (picks = picks.filter((x) => x !== p))}><X class="h-4 w-4" aria-hidden="true" /></button>
                </span>
              {/each}
              {#if picks.length < Number(draft.instructors_needed)}<span class="text-ink/75">One more to pick</span>{/if}
            {:else}
              <span class="text-ink/75">Nobody picked yet</span>
            {/if}
          </div>
          <div class="flex items-center gap-3">
            {#if problem}<span class="text-[13px] text-ink/75">{problem}</span>{/if}
            <Button variant="primary" loading={busy} disabled={!!problem} onclick={save}>
              {past ? "Save as done" : space ? "Save" : picks.length ? "Save and assign" : "Save without an instructor"}
            </Button>
          </div>
        </div>
      </div>
    </section>
  </div>
</div>

<ConfirmDialog open={asking} title="Assign anyway?" confirmLabel="Assign anyway" tone="primary" onConfirm={commit} onCancel={() => (asking = false)}>
  <ul class="space-y-1.5">{#each warnings as w, i (i)}<li>{w}</li>{/each}</ul>
</ConfirmDialog>
<ConfirmDialog open={leaving} title="Leave without saving?" message="Your changes to this event will be lost." confirmLabel="Leave" cancelLabel="Keep editing" onConfirm={onClose} onCancel={() => (leaving = false)} />

<style>
  .pe-people {
    --pe-cols: 1rem 2rem minmax(0, 1.2fr) minmax(0, 1.1fr) 5.25rem 5.25rem minmax(0, 0.9fr);
  }
  .pe-head {
    grid-template-columns: var(--pe-cols);
    column-gap: 0.75rem;
    align-items: end;
    /* The Pick button's width, its gap and the row's right padding. */
    padding: 0.625rem calc(4.75rem + 0.5rem + 1rem) 0.5rem 1rem;
  }
</style>
