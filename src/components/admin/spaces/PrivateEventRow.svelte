<!--
  Private Events · one event: where it stands and its one next step on the
  line, everything else in place. Text only, never {@html}.
-->
<script>
  import { ChevronRight } from "@lucide/svelte";
  import Banner from "../ui/Banner.svelte";
  import Button from "../ui/Button.svelte";
  import { formatTime12 } from "../../../lib/dashboard/spacesAdmin.js";
  import { OFF_SITE, audienceText, dayText, eventWindow, longDate, placeLabel, spaceOnly, windowText } from "../../../lib/dashboard/privateEvents.js";
  import { STAGES, activePeople, eventFlags, formerPeople, noticeState, plainMailError, replyText, requestAnswers, sentLine, tellProblem } from "../../../lib/dashboard/privateEventFlow.js";

  let {
    row, // { event, step } from queue()
    today,
    now,
    roster = null,
    open = false,
    busy = "", // the action running on this event
    error = "",
    onToggle = () => {},
    onPlan = () => {}, // edit or assign
    onNotify = () => {},
    onReply = () => {},
    onResolve = () => {},
    onTold = () => {}, // (event, person): told by text or call
    onUndoTold = () => {}, // (event, notice)
    onCalendar = () => {}, // open Space Calendar
    check = null, // recheckAssigned() for this event
    onStatus = () => {}, // (event, status, taught)
    onAsk = () => {}, // (event, "cancel" | "delete" | "withdraw")
    onOpenPerson = () => {},
  } = $props();

  const event = $derived(row.event);
  const step = $derived(row.step);
  const rowId = $derived(`pe-event-${event.id}`);
  const live = $derived(event.status === "planning" || event.status === "confirmed");
  const flags = $derived(eventFlags(event, { roster, today }));
  const space = $derived(spaceOnly(event));
  const everyone = $derived(
    [...(event.people || []), ...formerPeople(event).map((p) => ({ ...p, id: null, reply: "off" }))]
      .map((p) => ({ ...p, s: noticeState(event, p, { today, now }), onRoster: roster?.instructorById?.get(p.instructor_id) || null }))
      // Someone taken off who already knows is history, not work.
      // They stay when staff told them by hand, so that can be undone.
      .filter((p) => p.id || p.s.due || p.s.open || p.s.also),
  );
  // On a live event a no is one quiet line, unless an email is still unclear.
  const saidNo = $derived(live ? everyone.filter((p) => p.reply === "declined" && !p.s.open) : []);
  const people = $derived(everyone.filter((p) => !saidNo.includes(p)));
  const when = $derived(
    event.event_date
      ? `${new Date(`${event.event_date}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" })}, ${dayText(event.event_date, today)}${event.start_time ? ` · ${formatTime12(event.start_time)}` : ""}`
      : "No date yet",
  );
  // Emailed about it and not told yet that it is off: no deleting until then.
  const owed = $derived(event.status === "cancelled" && people.some((p) => p.s.due === "cancel" || p.s.open));
  const clash = $derived(check?.state === "clash");
  const over = $derived(event.status === "done" || (!!event.event_date && event.event_date < today));
  const details = $derived(
    [
      ["When", `${event.event_date ? longDate(event.event_date) : "No date yet"}, ${event.start_time ? formatTime12(event.start_time) : over ? "time not known" : "no start time yet"}${event.duration_minutes ? ` for ${event.duration_minutes} minutes` : ""}`],
      ["Instructor busy", event.in_class || space || !live || over ? "" : windowText(eventWindow(event))],
      ["Place", `${placeLabel(event.place) || "Not picked yet"}${event.in_class ? ", inside a class on the regular schedule" : ""}`],
      ["Address", event.place === OFF_SITE ? event.address || (over ? "" : "Not added yet") : ""],
      ["Format", space ? "" : event.format_name || "Not set"],
      ["Group", audienceText((event.audience || []).filter((a) => a !== "chair")).replace(/^./, (c) => c.toUpperCase())],
      ["Guests", event.headcount ? `About ${event.headcount}` : ""],
      ["Bring", event.bring],
      ["Chairs", event.audience?.includes("chair") ? "The class needs chairs" : ""],
      ["Note to instructor", event.note_to_instructor],
      ["Internal notes", event.internal_notes],
    ].filter(([, v]) => v),
  );

  // Who taught, asked when the date has passed, or today with "It happened".
  // Someone who said yes starts as yes. Anyone else has to be answered, so one
  // press never credits or drops a person nobody asked about.
  let closing = $state(false);
  const finishing = $derived(step.key === "finish" || (closing && live));
  let answers = $state.raw(new Map());
  const assigned = $derived(activePeople(event));
  const didTeach = (p) => answers.get(p.id) ?? (p.reply === "accepted" ? true : null);
  const unanswered = $derived(assigned.filter((p) => didTeach(p) === null));
  const taught = $derived(assigned.filter((p) => didTeach(p)).map((p) => p.id));
  const answer = (id, yes) => (answers = new Map(answers).set(id, yes));

  // The last stage is Confirmed until the event is over.
  const stages = $derived([...STAGES.slice(event.request_id ? 0 : 2, 4), over ? "Done" : STAGES[4]]);
  const stage = $derived(step.stage === 4 && over ? "Done" : STAGES[step.stage]);

  let whole = $state.raw(new Set()); // long texts shown in full
  const long = (v) => String(v).length > 220 || String(v).split("\n").length > 4;

  // About to tell someone who has a clash: look at it first.
  const clashFirst = $derived(clash && ["notify", "tell"].includes(step.key) && activePeople(event).some((p) => p.id === step.person?.id));
  function act() {
    if (clashFirst) onToggle(event.id);
    else if (step.key === "space") onCalendar();
    else if (step.key === "assign" || step.key === "plan" || (!step.key && clash)) onPlan(event);
    else if (step.key === "notify") onNotify(event, step.person);
    else if (!open) onToggle(event.id);
  }
  // Open, the same button sits beside the person it is about.
  const showAction = $derived((!!step.key && (!open || ["assign", "plan", "space"].includes(step.key))) || (!step.key && clash && !open));
</script>

{#snippet toldButton(p)}
  {@const missing = tellProblem(event, p.s.due)}
  {#if missing}<p class="text-amber-900">{missing} <button type="button" class="font-semibold text-accent-strong underline-offset-2 hover:underline" onclick={() => onPlan(event)}>Edit the event</button></p>
  {:else}<Button size="sm" loading={busy === "told"} disabled={!!busy} onclick={() => onTold(event, p)}>I told them myself</Button>{/if}
{/snippet}
{#snippet value(label, text)}
  <dd class="min-w-0 break-words text-ink">
    <span class="whitespace-pre-line {long(text) && !whole.has(label) ? 'line-clamp-4' : ''}">{text}</span>
    {#if long(text)}<button type="button" class="font-semibold text-accent-strong underline-offset-2 hover:underline" aria-expanded={whole.has(label)} onclick={() => { const next = new Set(whole); if (!next.delete(label)) next.add(label); whole = next; }}>{whole.has(label) ? "Show less" : "Show all"}</button>{/if}
  </dd>
{/snippet}

<li class={open ? "bg-[#fafaf8]" : ""}>
  <div class="flex flex-col md:flex-row md:items-center md:gap-3 md:pr-4">
    <button
      type="button"
      id={rowId}
      class="grid min-w-0 flex-1 grid-cols-[1rem_minmax(0,1fr)] items-center gap-x-3 py-2.5 pl-3 pr-3 text-left transition-colors duration-100 hover:bg-accent-soft focus-visible:!outline-offset-[-2px] md:min-h-[3.25rem] md:grid-cols-[1rem_12.5rem_minmax(0,1fr)_minmax(0,1.2fr)] md:pl-4 md:pr-0"
      aria-expanded={open}
      aria-controls="{rowId}-more"
      onclick={() => onToggle(event.id)}
    >
      <ChevronRight class="h-4 w-4 text-ink/45 transition-transform duration-150 motion-reduce:transition-none {open ? 'rotate-90' : ''}" strokeWidth={2.25} aria-hidden="true" />
      <span class="order-2 col-start-2 text-[13px] leading-5 tabular-nums text-ink/80 md:order-none md:col-start-auto">{when}</span>
      <span class="truncate text-[14px] font-bold leading-5 text-ink" title={event.event_name}>{event.event_name}</span>
      <span class="order-3 col-start-2 min-w-0 text-[13px] leading-5 md:order-none md:col-start-auto">
        <span class="block text-ink/80 md:truncate" title={step.line}>{step.line}</span>
        {#if check?.line}<span class="block {clash ? 'font-semibold text-red-800' : check.state === 'unchecked' ? 'text-amber-900' : 'text-ink/75'}">{check.line}</span>{/if}
      </span>
    </button>
    <div class="shrink-0 px-3 pl-10 md:flex md:w-40 md:justify-end md:p-0 {showAction ? 'pb-3' : ''}">{#if showAction}<Button size="sm" variant={step.key === "finish" ? "secondary" : "primary"} onclick={act}>{clashFirst ? "Check the clash" : step.label || "Change instructor"}</Button>{/if}</div>
  </div>

  {#if open}
    <div id="{rowId}-more" role="group" aria-labelledby={rowId} class="space-y-4 px-4 pb-5 pt-1 text-[13px] leading-5 md:pl-11 md:pr-6">
      {#if live && !space}
        <ol class="flex flex-wrap gap-x-4 text-ink/60" aria-label="Where this event stands">
          {#each stages as name (name)}
            {@const on = stage === name}
            <li class={on ? "font-bold text-ink" : ""} aria-current={on ? "step" : undefined}>{name}</li>
          {/each}
        </ol>
      {/if}
      {#if error}<Banner tone="error" message={error} />{/if}
      {#each flags as f (f)}<p class="font-semibold text-amber-900">{f}</p>{/each}
      {#if check}
        <div class="space-y-1">
          {#each check.clashes as c, i (i)}<p class="font-semibold text-red-800">{c}</p>{/each}
          {#if clash}<Button size="sm" onclick={() => onPlan(event)}>Change instructor or time</Button>{/if}
          {#if check.state === "clear"}<p class="text-ink/75">No class conflict on the schedule as it is now.</p>{/if}
          {#each check.notes as n, i (i)}<p class="text-amber-900">{n}</p>{/each}
        </div>
      {/if}

      <div class="grid gap-x-12 gap-y-6 lg:grid-cols-2">
        <div class="order-2 min-w-0 lg:order-1">
          <h5 class="font-semibold text-ink">Details</h5>
          <dl class="mt-2 space-y-1.5">
            {#each details as [label, text] (label)}
              <div class="grid gap-x-3 sm:grid-cols-[8rem_minmax(0,1fr)]">
                <dt class="text-ink/65">{label}</dt>
                {@render value(label, text)}
              </div>
            {/each}
          </dl>
          {#if event.request}
            <details class="mt-3">
              <summary class="min-h-8 cursor-pointer font-semibold text-accent-strong">Client and what they sent</summary>
              <dl class="mt-1 space-y-1.5">
                {#each [["Contact", [event.request.contact_name, event.request.email, event.request.phone].filter(Boolean).join(", ")], ...requestAnswers(event.request).map((a) => [a.label, a.value])] as [label, text] (label)}
                  <div class="grid gap-x-3 sm:grid-cols-[8rem_minmax(0,1fr)]">
                    <dt class="text-ink/65">{label}</dt>
                    {@render value(label, text)}
                  </div>
                {/each}
              </dl>
              <p class="mt-1.5 text-ink/70">None of this goes to the instructor.</p>
            </details>
          {/if}
        </div>

        <div class="order-1 min-w-0 lg:order-2">
          {#if space}
            <h5 class="font-semibold text-ink">Instructors</h5>
            <p class="mt-1 text-ink/80">None needed. This event is only the space.</p>
          {:else if finishing}
            <h5 class="font-semibold text-ink">Who taught it?</h5>
            {#each assigned as p (p.id)}
              <fieldset class="mt-1 flex flex-wrap items-center gap-x-5 text-[14px] text-ink">
                <legend class="float-left mr-1 py-1.5">Did {p.name} teach?</legend>
                {#each [[true, "Yes"], [false, "No"]] as [yes, text] (text)}
                  <label class="inline-flex min-h-9 cursor-pointer items-center gap-2">
                    <input type="radio" class="h-4 w-4 accent-[var(--color-accent)]" name="{rowId}-{p.id}-taught" checked={didTeach(p) === yes} onchange={() => answer(p.id, yes)} />
                    {text}
                  </label>
                {/each}
              </fieldset>
            {:else}
              <p class="mt-1 text-ink/80">Nobody was assigned.</p>
            {/each}
            {#if unanswered.length}
              <p class="mt-1 text-ink/75">{unanswered.map((p) => p.name).join(" and ")} never answered, so say if they taught.</p>
            {:else if !taught.length}
              <p class="mt-1 text-ink/75">Someone else taught? <button type="button" class="font-semibold text-accent-strong underline-offset-2 hover:underline" onclick={() => onPlan(event)}>Add who taught</button></p>
            {/if}
            <div class="mt-3 flex flex-wrap gap-2">
              {#if assigned.length}<Button variant="primary" size="sm" loading={busy === "done"} disabled={!!busy || !!unanswered.length} onclick={() => onStatus(event, "done", taught)}>Mark done</Button>{/if}
              <Button variant={assigned.length ? "ghost" : "secondary"} size="sm" disabled={!!busy} onclick={() => onStatus(event, "done", null)}>Nobody remembers who taught</Button>
              {#if step.key === "finish"}<Button size="sm" loading={busy === "cancelled"} disabled={!!busy} onclick={() => onStatus(event, "cancelled")}>It was cancelled</Button>
              {:else}<Button size="sm" disabled={!!busy} onclick={() => (closing = false)}>Not yet</Button>{/if}
            </div>
          {:else}
            <h5 class="font-semibold text-ink">Instructors</h5>
            {#if people.length}
              <ul class="mt-1 divide-y divide-ink/[0.07]">
                {#each people as p (p.id || p.instructor_id)}
                  <li class="py-2.5">
                    <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                      <span class="min-w-0 text-[14px] font-semibold text-ink">{p.name}</span>
                      {#if live && p.id}
                        <span class="flex items-center gap-2">
                          <label class="sr-only" for="{rowId}-{p.id}">What {p.name} answered</label>
                          <select id="{rowId}-{p.id}" class="select !min-h-9 !w-auto !py-1 !text-[13px]" disabled={!!busy} value={p.reply} onchange={(e) => onReply(event, p, e.currentTarget.value)}>
                            {#each ["waiting", "accepted", "declined"] as r (r)}<option value={r}>{replyText(r)}</option>{/each}
                          </select>
                        </span>
                      {:else}
                        <span class="text-ink/75">{p.reply === "off" ? "No longer on it" : event.status === "done" ? (p.taught === true ? "Taught" : p.taught === false ? "Did not teach" : "Planned, not recorded") : event.status === "cancelled" && p.reply === "waiting" ? "" : replyText(p.reply)}</span>
                      {/if}
                    </div>
                    {#each p.s.told as n (n.id)}
                      <p class="text-ink/75">
                        {sentLine(n, today)}.
                        {#if n === p.s.last && n.status === "by_hand" && !over && !p.s.open}<button type="button" class="font-semibold text-accent-strong underline-offset-2 hover:underline" disabled={!!busy} onclick={() => onUndoTold(event, n)}>Undo</button>{/if}
                      </p>
                    {/each}
                    {#if p.s.changed.length}<p class="text-amber-900">Changed since they were told: {p.s.changed.join(", ")}.</p>{/if}
                    {#if p.s.failed}<p class="text-red-800">{plainMailError(p.s.failed.error)}</p>{/if}
                    {#if p.s.open && !p.s.sending}
                      <p class="mt-1 text-amber-900">We cannot tell if the last email went out. Look in the Sent folder of collab@latinasweatproject.com.</p>
                      <div class="mt-2 flex flex-wrap gap-2">
                        <Button size="sm" disabled={!!busy} onclick={() => onResolve(event, p.s.open, true)}>It was sent</Button>
                        <Button size="sm" disabled={!!busy} onclick={() => onResolve(event, p.s.open, false)}>It was not sent</Button>
                      </div>
                    {:else if p.s.sending}
                      <p class="text-ink/75">Sending now.</p>
                    {:else if p.s.due && !String(p.onRoster?.email || "").trim()}
                      <p class="text-amber-900">
                        No email on file. Tell them yourself{p.s.due !== "cancel" ? "" : event.status === "cancelled" ? " that it is cancelled" : " that they are off this event"}.
                        {#if p.onRoster}<button type="button" class="font-semibold text-accent-strong underline-offset-2 hover:underline" onclick={() => onOpenPerson(p.instructor_id)}>Open their profile</button>{/if}
                      </p>
                      <div class="mt-2">{@render toldButton(p)}</div>
                    {:else if p.s.due}
                      <div class="mt-2 flex flex-wrap gap-2">
                        <Button size="sm" variant="primary" onclick={() => onNotify(event, p)}>
                          {p.s.due === "assign" ? "Notify instructor" : p.s.due === "update" ? "Send the changes" : event.status === "cancelled" ? "Send the cancellation" : "Tell them they are off it"}
                        </Button>
                        {@render toldButton(p)}
                      </div>
                    {:else if p.s.also && String(p.onRoster?.email || "").trim()}
                      <div class="mt-2"><Button size="sm" disabled={!!busy} onclick={() => onNotify(event, p)}>{p.s.also === "cancel" ? "Email them too" : "Email the details too"}</Button></div>
                    {/if}
                  </li>
                {/each}
              </ul>
              {#if live && people.some((p) => p.id && p.reply === "waiting")}<p class="mt-1 text-ink/75">Picked is not confirmed. Set the answer when they reply.</p>{/if}
            {:else}
              <p class="mt-1 text-ink/80">{event.status === "done" ? "Nobody recorded who taught." : "Nobody yet."}</p>
            {/if}
            {#if saidNo.length}
              <p class="mt-2 border-t border-ink/[0.07] pt-2 text-ink/75">
                Said no: {#each saidNo as p, i (p.id)}{i ? ", " : ""}{p.name} <button type="button" class="font-semibold text-accent-strong underline-offset-2 hover:underline" disabled={!!busy} onclick={() => onReply(event, p, "waiting")}>Undo</button>{/each}
              </p>
            {/if}
          {/if}
        </div>
      </div>

      <div class="flex flex-wrap gap-2 border-t border-ink/10 pt-4">
        {#if event.status !== "cancelled"}<Button size="sm" onclick={() => onPlan(event)}>{live && !space && step.key !== "finish" ? "Edit or change instructor" : "Edit"}</Button>{/if}
        {#if live && !space && event.event_date === today && !finishing}<Button size="sm" disabled={!!busy} onclick={() => (closing = true)}>It happened</Button>{/if}
        {#if live && step.key !== "finish"}
          <Button size="sm" disabled={!!busy} onclick={() => onAsk(event, "cancel")}>Cancel event</Button>
          {#if event.request?.status === "approved"}<Button size="sm" disabled={!!busy} onclick={() => onAsk(event, "withdraw")}>The client withdrew</Button>{/if}
        {/if}
        <!-- With the request back in review, approving it there opens the event again. -->
        {#if !live && event.request?.status !== "new"}<Button size="sm" loading={busy === "planning"} disabled={!!busy} onclick={() => onStatus(event, "planning")}>Open again</Button>{/if}
        <!-- Once someone was told, the database wants it cancelled first. -->
        {#if !owed && !(live && (event.notices || []).some((n) => n.status !== "failed"))}<Button size="sm" variant="danger" disabled={!!busy} onclick={() => onAsk(event, "delete")}>Delete</Button>{/if}
      </div>
      {#if event.status === "cancelled" && event.request?.status === "new"}<p class="text-ink/75">The client's request is back in review. Approve it there and this event opens again.</p>{/if}
      {#if owed}<p class="text-ink/75">You can delete this once everyone who was told to come knows it is cancelled.</p>{/if}
    </div>
  {/if}
</li>
