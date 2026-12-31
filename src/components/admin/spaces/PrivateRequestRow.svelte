<!--
  Private Events · one request from the /privateevents form, reviewed in place.
  It asks only whether an instructor is needed, the name, and the date and
  start when they are known (and the place, when it is only the space). Everything else is filled in once, in the planner.
  The client's words stay beside what we read out of them.
  Nothing here writes to the client. Text only, never {@html}.
-->
<script>
  import { untrack } from "svelte";
  import { ChevronRight } from "@lucide/svelte";
  import { CLASS_ROOMS } from "../../../lib/dashboard/spacesAdmin.js";
  import Banner from "../ui/Banner.svelte";
  import Button from "../ui/Button.svelte";
  import PrivateEventRooms from "./PrivateEventRooms.svelte";
  import { EVENT_SPACE, PLACES, dayText, isDate, joinWords } from "../../../lib/dashboard/privateEvents.js";
  import { approvalProblem, chicagoDay, eventFromRequest, eventToDraft, readDate, requestAnswers, requestTitle } from "../../../lib/dashboard/privateEventFlow.js";
  import { lengthTo, readSpaceTimes, roomOptions, sameDay, untilOf } from "../../../lib/dashboard/privateEventRooms.js";
  import { decideRequest, loadRoomDay } from "../../../lib/dashboard/privateEventsData.js";

  let {
    supabase,
    request,
    event = null, // a cancelled event from an earlier approval
    today,
    plans = [], // null when they did not load
    events = [],
    requests = [],
    roster = null,
    line = "", // where it stands, for a closed request
    open = false,
    onToggle = () => {},
    onDecided = () => {},
  } = $props();

  const answers = $derived(requestAnswers(request));
  const title = $derived(requestTitle(request));
  const isNew = $derived(request.status === "new");
  const received = $derived(dayText(chicagoDay(request.submitted_at), today));
  const rowId = $derived(`pe-req-${request.id}`);

  let needs = $state(null); // null | true | false
  // An event left from an earlier approval is used again, with its details as
  // they are now; the version check covers a change made since.
  let draft = $state(untrack(() => (event ? { ...eventToDraft(event), request_id: request.id } : eventFromRequest(request))));
  let checked = $state(false);
  let note = $state("");
  let busy = $state("");
  let error = $state("");

  // The form asks for the time with setup and cleanup. That is what a rental
  // needs, and not when a class starts. Fields nobody touched follow the answer.
  const filled = (forSpace) => {
    const times = forSpace ? readSpaceTimes(request.time_text) : null;
    const first = eventFromRequest(request);
    return times ? [times.start, times.length] : [first.start_time, first.duration_minutes];
  };
  function choose(value) {
    const [start, length] = filled(needs === false);
    if (!event && draft.start_time === start && draft.duration_minutes === length) [draft.start_time, draft.duration_minutes] = filled(value === false);
    // Hours of a rental are not the length of a class.
    else if (!event && value && needs === false) draft.duration_minutes = "";
    needs = value;
  }
  let early = $state(""); // an end typed before the start
  const until = $derived(untilOf(draft) || early);
  function setUntil(value) {
    early = value;
    draft.duration_minutes = lengthTo(draft.start_time, value);
  }
  function setStart(value) {
    const end = until;
    draft.start_time = value;
    if (needs === false && end) setUntil(end);
  }

  /* What is open that day */
  let day = $state.raw({ date: "", slotsByPlan: new Map(), bookings: [] });
  let daySeq = 0;
  const wanted = $derived(open && isNew && needs !== null && isDate(draft.event_date) ? draft.event_date : "");
  $effect(() => {
    const date = wanted;
    untrack(async () => {
      if (!date) return;
      const mine = ++daySeq;
      const res = await loadRoomDay(supabase, date, plans);
      if (mine === daySeq) day = { date, ...res };
    });
  });
  const roomEvent = $derived({ ...draft, instructors_needed: needs === false ? 0 : 1 });
  const rooms = $derived(roomOptions({ event: day.date === draft.event_date ? roomEvent : { ...roomEvent, event_date: "" }, plans, slotsByPlan: day.slotsByPlan, bookings: day.bookings, events, roster }));
  const rivals = $derived(sameDay(requests, request, draft.event_date, { readDate, title: requestTitle }));

  // A tick for one date does not hold for another.
  const when = $derived(`${draft.event_date}|${draft.start_time}|${needs === false ? draft.duration_minutes : ""}`);
  let seen = untrack(() => when);
  $effect(() => {
    const now = when;
    untrack(() => {
      if (now !== seen) checked = false;
      seen = now;
    });
  });
  const problem = $derived(needs !== null ? approvalProblem(draft, { checked, space: needs === false }) : "");

  async function decide(action) {
    if (busy) return;
    busy = action;
    error = "";
    const approve = action === "approve";
    const res = await decideRequest(supabase, request.id, action, {
      note,
      needsInstructor: approve ? needs : null,
      draft: approve ? { ...$state.snapshot(draft), instructors_needed: needs ? Number(draft.instructors_needed) || 1 : 0 } : null,
      eventVersion: approve && event ? draft.version : null,
    });
    busy = "";
    if (res.error) {
      error = res.error;
      onDecided({ action, error: res.error, code: res.code });
      return;
    }
    onDecided({ action, title, eventId: approve && needs ? res.data.event_id : null, spaceId: approve && !needs ? res.data.event_id : null });
  }
</script>

<li class={open ? "bg-[#fafaf8]" : ""}>
  <div class="flex items-center gap-3 pr-3 md:pr-4">
    <button
      type="button"
      id={rowId}
      class="grid min-w-0 flex-1 grid-cols-[1rem_minmax(0,1fr)] items-center gap-x-3 py-2.5 pl-3 text-left transition-colors duration-100 hover:bg-accent-soft focus-visible:!outline-offset-[-2px] md:min-h-[3.25rem] md:grid-cols-[1rem_12.5rem_minmax(0,1fr)_minmax(0,1.2fr)] md:pl-4"
      aria-expanded={open}
      aria-controls="{rowId}-more"
      onclick={() => onToggle(request.id)}
    >
      <ChevronRight class="h-4 w-4 text-ink/45 transition-transform duration-150 motion-reduce:transition-none {open ? 'rotate-90' : ''}" strokeWidth={2.25} aria-hidden="true" />
      <span class="hidden text-[13px] leading-5 text-ink/80 md:block">{isNew ? `Received ${received}` : received}</span>
      <span class="truncate text-[14px] font-bold leading-5 text-ink" title={title}>{title}</span>
      <span class="col-start-2 truncate text-[13px] leading-5 text-ink/80 md:col-start-auto">{isNew ? [request.date_text, request.event_type].filter(Boolean).join(" · ") || "No date given" : line}</span>
    </button>
    <div class="flex shrink-0 justify-end md:w-40">{#if isNew && !open}<Button size="sm" onclick={() => onToggle(request.id)}>Review</Button>{/if}</div>
  </div>

  {#if open}
    <div id="{rowId}-more" role="group" aria-labelledby={rowId} class="px-4 pb-5 pt-1 md:pl-11 md:pr-6">
      <div class="grid gap-x-12 gap-y-6 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
        <div class="min-w-0">
          <h5 class="text-[13px] font-semibold text-ink">What they sent</h5>
          <dl class="mt-2 space-y-2 text-[13px] leading-5">
            <div>
              <dt class="text-ink/65">Contact</dt>
              <dd class="break-words text-ink">
                {request.contact_name || "No name"}
                {#if request.email}<br /><a class="text-accent-strong underline-offset-2 hover:underline" href={`mailto:${request.email}`}>{request.email}</a>{/if}
                {#if request.phone}<br /><span class="tabular-nums">{request.phone}</span>{/if}
              </dd>
            </div>
            {#each answers as a (a.label)}
              <div>
                <dt class="text-ink/65">{a.label}</dt>
                <dd class="whitespace-pre-line break-words text-ink">{a.value}</dd>
              </div>
            {/each}
          </dl>
        </div>

        <div class="min-w-0 space-y-4">
          {#if error}<Banner tone="error" message={error} />{/if}
          {#if isNew}
            <fieldset>
              <legend class="text-[14px] font-bold text-ink">Does this event need an instructor?</legend>
              <p class="mt-0.5 text-[13px] leading-5 text-ink/75">The form does not ask. Many requests are only for the space.</p>
              <div class="mt-2 flex flex-wrap gap-x-6">
                {#each [[true, "Yes, someone from LSP teaches"], [false, "No, only the space"]] as [value, text] (text)}
                  <label class="inline-flex min-h-10 cursor-pointer items-center gap-2 text-[14px] text-ink">
                    <input type="radio" class="h-4 w-4 accent-[var(--color-accent)]" name="{rowId}-needs" checked={needs === value} onchange={() => choose(value)} />
                    {text}
                  </label>
                {/each}
              </div>
            </fieldset>

            {#if needs !== null}
              <div class="border-t border-ink/10 pt-4">
                <div class="grid max-w-xl grid-cols-2 gap-x-3 gap-y-4">
                  <div class="col-span-2">
                    <label class="mb-1 block text-[13px] font-semibold text-ink" for="{rowId}-name">Event name *</label>
                    <input id="{rowId}-name" class="input" type="text" maxlength="200" autocomplete="off" bind:value={draft.event_name} />
                    {#if needs}<p class="mt-1 text-[12.5px] leading-[1.45] text-ink/70">Instructors see this. Leave out a private client's full name.</p>{/if}
                  </div>
                  <div class="min-w-0 {needs ? '' : 'col-span-2'}">
                    <label class="mb-1 block text-[13px] font-semibold text-ink" for="{rowId}-date">Date</label>
                    <input id="{rowId}-date" class="input" type="date" bind:value={draft.event_date} />
                    {#if request.date_text}<p class="mt-1 break-words text-[12.5px] leading-[1.45] text-ink/70">Their date: “{request.date_text}”</p>{/if}
                  </div>
                  <div class="min-w-0">
                    <label class="mb-1 block text-[13px] font-semibold text-ink" for="{rowId}-start">{needs ? "Class starts" : "Needed from"}</label>
                    <input id="{rowId}-start" class="input" type="time" step="300" value={draft.start_time} onchange={(e) => setStart(e.currentTarget.value)} />
                    {#if request.time_text && needs}<p class="mt-1 break-words text-[12.5px] leading-[1.45] text-ink/70">Their time, with setup and cleanup: “{request.time_text}”</p>{/if}
                  </div>
                  {#if !needs}
                    <div class="min-w-0">
                      <label class="mb-1 block text-[13px] font-semibold text-ink" for="{rowId}-until">Until</label>
                      <input id="{rowId}-until" class="input" type="time" step="300" value={until} onchange={(e) => setUntil(e.currentTarget.value)} />
                    </div>
                    <p class="col-span-2 -mt-3 break-words text-[12.5px] leading-[1.45] text-ink/70">Count setup and cleanup.{#if request.time_text}&nbsp;Their time, with both: “{request.time_text}”{/if}</p>
                  {/if}
                </div>
                {#if draft.event_date}
                  <div class="mt-4 max-w-xl space-y-2">
                    <PrivateEventRooms result={rooms} place={draft.place} loading={day.date !== draft.event_date} space={!needs} onPick={(p) => (draft.place = p)} />
                    {#if rivals.length}<p class="text-[13px] font-semibold leading-5 text-amber-900">{joinWords(rivals)} also asked for this day, and {rivals.length > 1 ? "have" : "has"} no answer yet.</p>{/if}
                  </div>
                {/if}
                <div class="max-w-xl">
                  {#if !needs}
                    <div class="mt-4">
                      <label class="mb-1 block text-[13px] font-semibold text-ink" for="{rowId}-place">Place *</label>
                      <select id="{rowId}-place" class="select" bind:value={draft.place}>
                        <option value="" disabled>Pick a place</option>
                        {#each PLACES as p (p.value)}<option value={p.value}>{p.label}</option>{/each}
                      </select>
                      {#if CLASS_ROOMS.includes(draft.place)}<p class="mt-1 text-[12.5px] leading-[1.45] text-ink/70">Approving does not book it. Book it in Space Calendar next.</p>{:else if draft.place === EVENT_SPACE}<p class="mt-1 text-[12.5px] leading-[1.45] text-ink/70">Approving with the times keeps it from looking open to the next request here.</p>{/if}
                    </div>
                  {/if}
                </div>
                {#if draft.event_date || draft.start_time}
                  <label class="mt-4 flex cursor-pointer items-start gap-2 text-[14px] leading-5 text-ink">
                    <input type="checkbox" class="mt-0.5 h-4 w-4 shrink-0 accent-[var(--color-accent)]" bind:checked />
                    I checked the date and {needs ? "start" : "times"} with what the client wrote or told us
                  </label>
                {:else}
                  <p class="mt-3 text-[13px] leading-5 text-ink/75">Not settled yet? Leave them empty. You can add them later.</p>
                {/if}
              </div>
            {/if}

            <div>
              <label class="mb-1 block text-[13px] font-semibold text-ink" for="{rowId}-note">Note for the team <span class="font-normal text-ink/60">(optional)</span></label>
              <input id="{rowId}-note" class="input max-w-xl" type="text" maxlength="2000" autocomplete="off" bind:value={note} />
            </div>
            <p class="text-[13px] leading-5 text-ink/80">Nothing here emails the client or promises them anything. Write to them yourself{request.email ? "" : ". They left no email"}.</p>
            <div class="flex flex-wrap items-center gap-2">
              <Button variant="primary" loading={busy === "approve"} disabled={needs === null || !!problem || !!busy} onclick={() => decide("approve")}>
                {needs === false ? "Approve, space only" : "Approve and plan it"}
              </Button>
              <Button loading={busy === "decline"} disabled={!!busy} onclick={() => decide("decline")}>Decline</Button>
              <Button variant="ghost" loading={busy === "withdraw"} disabled={!!busy} onclick={() => decide("withdraw")}>The client withdrew</Button>
              {#if problem}<span class="text-[13px] text-ink/75">{problem}</span>{/if}
            </div>
          {:else}
            <p class="text-[13px] leading-5 text-ink/80">
              {line}{request.decided_by_name ? `, by ${request.decided_by_name}` : ""}{request.decided_at ? ` on ${dayText(chicagoDay(request.decided_at), today)}` : ""}.
              {#if request.decision_note}<br />{request.decision_note}{/if}
            </p>
            <Button size="sm" loading={busy === "reopen"} onclick={() => decide("reopen")}>Open again</Button>
          {/if}
        </div>
      </div>
    </div>
  {/if}
</li>
