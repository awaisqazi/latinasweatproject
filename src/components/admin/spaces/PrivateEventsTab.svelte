<!--
  Studio Spaces · Private Events: requests from the /privateevents form and
  every private event, each with one next step (review, assign, notify, answer,
  done). Picking people happens in PrivateEventPlanner.
  Logic: src/lib/dashboard/privateEvents.js (check and order),
  privateEventFlow.js (steps and emails), privateEventsData.js (calls).
  Until the tab is opened it loads only what its number needs.
  Text only, never {@html}.
-->
<script>
  import { onMount, tick, untrack } from "svelte";
  import { Plus } from "@lucide/svelte";
  import Banner from "../ui/Banner.svelte";
  import Button from "../ui/Button.svelte";
  import ConfirmDialog from "../ui/ConfirmDialog.svelte";
  import Skeleton from "../ui/Skeleton.svelte";
  import PrivateEventNotify from "./PrivateEventNotify.svelte";
  import PrivateEventPlanner from "./PrivateEventPlanner.svelte";
  import PrivateEventRow from "./PrivateEventRow.svelte";
  import PrivateRequestRow from "./PrivateRequestRow.svelte";
  import { assignedAhead, isBooked, recheckAssigned } from "../../../lib/dashboard/privateEvents.js";
  import { buildRoster, chicagoToday, loadPlans, loadRosterRows } from "../../../lib/dashboard/scheduleBuilder.js";
  import { needsYou, nextWords, noticeState, queue, tellQuestion } from "../../../lib/dashboard/privateEventFlow.js";
  import {
    CONFLICT, MISSING, decideRequest, deleteEvent, loadHistory, loadOpenPrivateEvents, loadPrivateEvents, loadRecheck, markTold, resolveNotice, setEventStatus, setReply, undoTold,
  } from "../../../lib/dashboard/privateEventsData.js";

  let {
    supabase,
    dataVersion = 0,
    active = true, // on screen; until the first time, only the number loads
    onChanged = () => {},
    onNeeds = () => {}, // (how many things need a person)
    onOpenPerson = () => {},
    onOpenCalendar = () => {},
  } = $props();

  let phase = $state("loading"); // loading | off | error | ready
  let loadError = $state("");
  let requests = $state.raw([]);
  let events = $state.raw([]);
  let roster = $state.raw(null);
  let plans = $state.raw([]);
  let plansError = $state("");
  let history = $state.raw(null);
  let historyError = $state("");
  let today = $state(chicagoToday());
  let now = $state(Date.now());

  let planning = $state.raw(null); // { event, logging, n } while the planner is open
  let openIds = $state.raw(new Set());
  let showClosed = $state(false);
  let notify = $state.raw(null); // { event, person }
  let ask = $state.raw(null); // { event, what }
  let busy = $state.raw({ id: "", what: "" });
  let rowError = $state.raw({ id: "", text: "" });
  let toast = $state("");
  let notice = $state(""); // a clash of edits, shown at the top

  const hasEmail = (p) => !!String(roster?.instructorById?.get(p.instructor_id)?.email || "").trim();
  const lists = $derived(queue({ requests, events, today, now, hasEmail, isBooked: (e) => isBooked(e, bookings) }));
  const cancelledByRequest = $derived(new Map(events.filter((e) => e.request_id).map((e) => [e.request_id, e])));
  const needs = $derived(needsYou(lists, checks));
  $effect(() => {
    const n = phase === "ready" || (counted && phase === "loading") ? needs.total : 0;
    untrack(() => onNeeds(n));
  });
  const nothing = $derived(!requests.length && !events.length);

  // Everyone already on an upcoming event, checked again: classes, subs and
  // other events change after someone is picked. Runs after every load, and
  // when a row is opened and the last check is over a minute old.
  let checks = $state.raw(new Map());
  let bookings = $state.raw([]);
  let checkedAt = 0;
  let checkSeq = 0;
  async function recheck() {
    const mine = ++checkSeq;
    const args = { events, plans: plansError ? null : plans, today };
    const data = await loadRecheck(supabase, args);
    if (mine !== checkSeq) return;
    checks = recheckAssigned({ ...args, ...data, roster });
    bookings = data.bookings || [];
    checkedAt = Date.now();
  }

  // The number on the tab: new requests and open events, and the class check
  // only when someone is already on an upcoming event.
  let counted = $state(false);
  async function count() {
    const mine = ++seq;
    const main = await loadOpenPrivateEvents(supabase);
    if (mine !== seq) return;
    if (MISSING.has(main.code)) return void (phase = "off");
    if (main.error) return; // opening the tab tries again and says so
    const day = chicagoToday();
    const check = assignedAhead(main.data.events, day).length > 0;
    const [people, planRes] = check ? await Promise.all([loadRosterRows(supabase), loadPlans(supabase)]) : [{ data: null }, { data: [], error: "" }];
    if (mine !== seq) return;
    today = day;
    now = Date.now();
    requests = main.data.requests;
    events = main.data.events;
    roster = people.data ? buildRoster(people.data) : null;
    plans = planRes.data || [];
    plansError = planRes.error || people.error || "";
    counted = true;
    recheck();
  }

  let opened = false;
  let seq = 0;
  async function load({ quiet = false } = {}) {
    if (!opened) return count();
    const mine = ++seq;
    if (!quiet) phase = "loading";
    const [main, people, planRes] = await Promise.all([
      loadPrivateEvents(supabase),
      loadRosterRows(supabase),
      loadPlans(supabase),
    ]);
    if (mine !== seq) return;
    today = chicagoToday();
    now = Date.now();
    if (MISSING.has(main.code) || MISSING.has(people.code)) {
      phase = "off";
      return;
    }
    if (main.error || people.error) {
      loadError = main.error || people.error;
      if (!quiet || phase !== "ready") phase = "error";
      else notice = loadError;
      return;
    }
    requests = main.data.requests;
    events = main.data.events;
    roster = buildRoster(people.data);
    plans = planRes.data || [];
    plansError = planRes.error || "";
    phase = "ready";
    recheck();
  }
  // The class history is the big read, and only the planner uses it.
  let historyLoading = false;
  $effect(() => {
    if (!active || phase !== "ready") return;
    untrack(async () => {
      if (history || historyLoading) return;
      historyLoading = true;
      const res = await loadHistory(supabase);
      history = res.data || null;
      historyError = res.error || "";
      historyLoading = false;
    });
  });
  $effect(() => {
    if (!active) return;
    untrack(() => {
      if (opened) return;
      opened = true;
      load();
    });
  });
  onMount(() => {
    if (!active) count();
    // "Still sending" turns into "please check" without a reload.
    const timer = setInterval(() => (now = Date.now()), 30000);
    return () => clearInterval(timer);
  });

  // Our own writes bump dataVersion too; those already reloaded here.
  let ownBumps = 0;
  let seenVersion = untrack(() => dataVersion);
  $effect(() => {
    const v = dataVersion;
    untrack(() => {
      if (v === seenVersion) return;
      seenVersion = v;
      if (ownBumps > 0) ownBumps -= 1;
      else load({ quiet: true });
    });
  });
  async function changed() {
    ownBumps += 1;
    onChanged();
    await load({ quiet: true });
  }

  function toggle(id) {
    const next = new Set(openIds);
    if (!next.delete(id)) {
      next.add(id);
      if (checks.has(id) && Date.now() - checkedAt > 60000) recheck();
    }
    openIds = next;
  }
  async function showRow(id) {
    openIds = new Set([...openIds, id]);
    if (lists.closed.some((r) => r.id === id)) showClosed = true;
    await tick();
    const el = document.getElementById(`pe-event-${id}`);
    el?.scrollIntoView({ block: "center" });
    el?.focus({ preventScroll: true });
  }

  /* ---------------- planner ---------------- */
  let plannerNo = 0;
  function plan(event = null, logging = false) {
    plannerNo += 1;
    toast = "";
    planning = { event, logging, n: plannerNo };
  }
  async function planById(id) {
    const event = events.find((e) => e.id === id);
    if (event) plan(event);
    else planning = null;
  }
  async function saved({ id, status }) {
    await changed();
    planning = null;
    await tick();
    const step = [...lists.coming, ...lists.update].find((r) => r.id === id)?.step;
    const next = nextWords(step);
    toast = status === "done" ? "Saved in the log." : next ? `Saved. Next: ${next}.` : "Saved.";
    showRow(id);
  }

  /* ---------------- one action on one event ---------------- */
  async function run(event, what, call, done = "") {
    if (busy.id) return false;
    busy = { id: event.id, what };
    rowError = { id: "", text: "" };
    toast = "";
    const res = await call();
    busy = { id: "", what: "" };
    if (res.error) {
      rowError = { id: event.id, text: res.error };
      if (res.code === CONFLICT || res.code === "P0002") await load({ quiet: true });
      return false;
    }
    await changed();
    toast = done;
    return true;
  }
  const status = (event, value, taught) =>
    run(event, value, () => setEventStatus(supabase, event, value, taught), value === "done" ? `${event.event_name} is done.` : value === "cancelled" ? `${event.event_name} is cancelled.` : `${event.event_name} is open again.`);
  async function reply(event, person, value) {
    const ok = await run(event, "reply", () => setReply(supabase, event, person.id, value), value === "declined" ? `${person.name} said no. Pick the next person.` : "");
    // A failed save puts the menu back to what is on file.
    if (!ok) events = [...events];
    else if (value === "declined") planById(event.id);
  }
  const resolve = (event, n, sent) => run(event, "resolve", () => resolveNotice(supabase, n.id, sent));

  // "I told them myself" asks first, naming what they should have heard.
  let telling = $state.raw(null); // { event, person, title, facts }
  const askTold = (event, person) => (telling = { event, person, ...tellQuestion(event, person, noticeState(event, person, { today, now }), today) });
  async function toldMyself() {
    const { event, person } = telling;
    const ok = await run(event, "told", () => markTold(supabase, event, person.instructor_id), `Noted that you told ${person.name}.`);
    telling = null;
    if (!ok) openIds = new Set([...openIds, event.id]);
  }
  const untell = (event, n) => run(event, "told", () => undoTold(supabase, n.id), `Undone. ${n.instructor_name} is not marked as told.`);

  const told = $derived(ask ? (ask.event.people || []).filter((p) => ["assign", "update"].includes(noticeState(ask.event, p, { today, now }).last?.kind) && p.reply !== "declined").map((p) => p.name) : []);
  const ASK = {
    cancel: { title: "Cancel this event?", confirm: "Cancel event", keep: "Keep it" },
    withdraw: { title: "The client withdrew?", confirm: "Close and cancel", keep: "Keep it" },
    delete: { title: "Delete this event?", confirm: "Delete", keep: "Keep it" },
  };
  async function confirmed() {
    const { event, what } = ask;
    let ok;
    if (what === "delete") ok = await run(event, what, () => deleteEvent(supabase, event), `${event.event_name} is deleted.`);
    else if (what === "withdraw") ok = await run(event, what, () => decideRequest(supabase, event.request_id, "withdraw"), `${event.event_name} is cancelled.`);
    else ok = await status(event, "cancelled");
    ask = null;
    if (!ok) openIds = new Set([...openIds, event.id]);
  }

  /* ---------------- requests ---------------- */
  async function decided({ action, title, eventId, spaceId, error, code }) {
    if (error) {
      if (code === CONFLICT) {
        notice = error;
        await load({ quiet: true });
      }
      return;
    }
    await changed();
    if (eventId) return planById(eventId);
    toast = action === "reopen" ? `${title} is back in review.` : action === "decline" ? `${title} is declined. Nothing was sent to them.` : action === "withdraw" ? `${title} is closed.` : `${title} is approved. Nothing was sent to them.`;
    if (action === "approve" && spaceId) showRow(spaceId);
  }

  async function sent(person) {
    notify = null;
    await changed();
    toast = `The email to ${person.name} went out.`;
  }
  function openPerson(id) {
    notify = null;
    onOpenPerson(id);
  }
</script>

{#snippet eventRow(row)}
  <PrivateEventRow
    {row}
    {today}
    {now}
    {roster}
    open={openIds.has(row.id)}
    busy={busy.id === row.id ? busy.what : ""}
    error={rowError.id === row.id ? rowError.text : ""}
    onToggle={toggle}
    onPlan={(e) => plan(e)}
    onNotify={(event, person) => (notify = { event, person })}
    onReply={reply}
    onResolve={resolve}
    onTold={askTold}
    onUndoTold={untell}
    onCalendar={onOpenCalendar}
    check={checks.get(row.id) || null}
    onStatus={status}
    onAsk={(event, what) => (ask = { event, what })}
    onOpenPerson={openPerson}
  />
{/snippet}
{#snippet requestRow(r, line = "")}
  <PrivateRequestRow {supabase} request={r} {line} event={cancelledByRequest.get(r.id) || null} {today} plans={plansError ? null : plans} {events} {requests} {roster} open={openIds.has(r.id)} onToggle={toggle} onDecided={decided} />
{/snippet}
{#snippet section(title, hint, body)}
  <section class="space-y-2" aria-label={title}>
    <div>
      <h4 class="font-bold text-ink">{title}</h4>
      {#if hint}<p class="text-[13px] leading-5 text-ink/75">{hint}</p>{/if}
    </div>
    <ul class="divide-y divide-ink/[0.07] overflow-hidden rounded-card border border-ink/8 bg-white shadow-card">{@render body()}</ul>
  </section>
{/snippet}

{#if phase === "loading"}
  <div class="space-y-3" aria-busy="true" aria-label="Loading private events">
    <Skeleton variant="text" class="h-5 w-80 max-w-full" />
    <Skeleton variant="text" class="h-40 w-full" />
  </div>
{:else if phase === "off"}
  <p class="rounded-card border border-ink/8 bg-white px-4 py-3.5 text-sm text-ink/75 shadow-card">Private Events is not switched on yet. It needs a database update.</p>
{:else if phase === "error"}
  <Banner tone="error" message={loadError} onRetry={() => load()} />
{:else if planning}
  {#key planning.n}
    <div class="pe-touch"><PrivateEventPlanner
      {supabase}
      event={planning.event}
      logging={planning.logging}
      {events}
      {roster}
      plans={plansError ? null : plans}
      {history}
      {historyError}
      {today}
      onSaved={saved}
      onClose={() => (planning = null)}
      onReload={async (id) => { await load({ quiet: true }); planById(id); }}
      onOpenPerson={openPerson}
    /></div>
  {/key}
{:else}
  <div class="pe-touch space-y-6">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <p class="text-sm tabular-nums text-ink/80"><span class="font-semibold text-ink">{needs.text}</span></p>
      <div class="flex flex-wrap gap-2">
        <Button onclick={() => plan(null, true)}>Log a past event</Button>
        <Button variant="primary" icon={Plus} onclick={() => plan()}>Plan an event</Button>
      </div>
    </div>
    {#if notice}<Banner tone="warning" message={notice} onDismiss={() => (notice = "")} />{/if}
    {#if toast}<Banner tone="success" message={toast} onDismiss={() => (toast = "")} />{/if}

    {#if nothing}
      <div class="rounded-card border border-dashed border-ink/15 bg-canvas/60 px-4 py-10 text-center">
        <h4 class="font-bold text-ink">No private events yet</h4>
        <p class="mx-auto mt-1 max-w-md text-sm leading-6 text-ink/75">Plan the next one to see who to ask. Logging past ones first makes the order better, because it shows who has done them before.</p>
      </div>
    {/if}
    {#if lists.review.length}
      {#snippet body()}{#each lists.review as r (r.id)}{@render requestRow(r)}{/each}{/snippet}
      {@render section("Requests to review", "From the private events form. Oldest first.", body)}
    {/if}
    {#if lists.update.length}
      {#snippet body()}{#each lists.update as row (row.id)}{@render eventRow(row)}{/each}{/snippet}
      {@render section("The date has passed", "Say who taught, so the next recommendation is right.", body)}
    {/if}
    {#if lists.coming.length}
      {#snippet body()}{#each lists.coming as row (row.id)}{@render eventRow(row)}{/each}{/snippet}
      {@render section("Coming up", "", body)}
    {/if}
    {#if lists.closed.length}
      <div class="space-y-2">
        <button type="button" class="min-h-9 text-[14px] font-semibold text-accent-strong underline-offset-2 hover:underline" aria-expanded={showClosed} onclick={() => (showClosed = !showClosed)}>
          {showClosed ? "Hide" : "Show"} {lists.closed.length} past and closed
        </button>
        {#if showClosed}
          {#snippet body()}{#each lists.closed as row (row.id)}{#if row.type === "event"}{@render eventRow(row)}{:else}{@render requestRow(row.request, row.line)}{/if}{/each}{/snippet}
          {@render section("Past and closed", "", body)}
        {/if}
      </div>
    {/if}
  </div>
{/if}

<PrivateEventNotify
  {supabase}
  target={notify}
  onClose={() => (notify = null)}
  onSent={sent}
  onChanged={changed}
  onOpenPerson={openPerson}
  onEdit={(id) => { notify = null; planById(id); }}
  onTold={(event, person) => { notify = null; askTold(event, person); }}
/>

<ConfirmDialog open={!!ask} title={ask ? ASK[ask.what].title : ""} confirmLabel={ask ? ASK[ask.what].confirm : ""} cancelLabel="Keep it" busy={!!busy.id} onConfirm={confirmed} onCancel={() => (ask = null)}>
  {#if ask}
    <p>
      {#if ask.what === "delete"}
        This removes {ask.event.event_name} and its email record for good. {["planning", "confirmed"].includes(ask.event.status) && ask.event.request ? "The client's request goes back to review." : ""}
      {:else}
        {ask.event.event_name} stays in the log as cancelled. Nothing is sent to the client.
      {/if}
    </p>
    {#if told.length && ask.what !== "delete"}<p class="mt-2">{told.join(" and ")} was told about it. Tell them it is cancelled next.</p>{/if}
  {/if}
</ConfirmDialog>

<ConfirmDialog open={!!telling} title={telling?.title || ""} confirmLabel="Yes, I told them" cancelLabel="Not yet" tone="primary" busy={!!busy.id} onConfirm={toldMyself} onCancel={() => (telling = null)}>
  {#if telling}<ul class="space-y-0.5 text-ink/85">{#each telling.facts as f (f)}<li>{f}</li>{/each}</ul>{/if}
</ConfirmDialog>

<style>
  /* Room for a thumb on a phone. */
  @media (max-width: 767px) {
    .pe-touch :global(button),
    .pe-touch :global(summary),
    .pe-touch :global(select),
    .pe-touch :global(label:has(input[type="checkbox"], input[type="radio"])),
    .pe-touch :global(input:not([type="checkbox"], [type="radio"])) {
      min-height: 2.75rem !important;
    }
    /* A link inside a sentence: the same reach, without opening up the lines. */
    .pe-touch :global(p button) {
      display: inline-block;
      min-height: 0 !important;
      margin-block: -0.75rem;
      padding-block: 0.75rem;
    }
    .pe-touch :global(label:has(input[type="checkbox"], input[type="radio"])),
    .pe-touch :global(summary) {
      display: flex;
      align-items: center;
    }
  }
</style>
