<!--
  Schedule tab: the month's request form. Before it exists: what to offer,
  how long the schedule runs, an optional last day and note, "Create form"
  (two clicks with the defaults). After: the link and a ready message to
  copy, where it stands, Close form / Reopen, and changing what it offers.
  Server contract: save_class_request_form in
  supabase/migrations/20261204120000_class_requests.sql and
  20261207120000_class_request_term.sql (runs_through).
-->
<script>
  import { untrack } from "svelte";
  import { Check, Copy, Lock, LockOpen } from "@lucide/svelte";
  import SlideOver from "../marketing/SlideOver.svelte";
  import Banner from "../ui/Banner.svelte";
  import Button from "../ui/Button.svelte";
  import { ROOM_SHORT } from "../../../lib/dashboard/spacesAdmin.js";
  import { monthLabel, shortFormatName } from "../../../lib/dashboard/scheduleBuilder.js";
  import {
    dayAndDate,
    formShareLink,
    formShareMessage,
    saveRequestForm,
    termEnd,
    termLabel,
    termMonths,
    termOptions,
  } from "../../../lib/dashboard/classRequests.js";
  import { formState, formStatusLine, groupForOffer, offerChoiceFor, offerIds, picksLost, termHint } from "./assignUi.js";
  import { copyText } from "./clipboard.js";
  import { plural, time12 } from "./scheduleUi.js";

  let {
    supabase,
    open = false,
    plan = null,
    slots = [], // active plan slots
    roster = null,
    form = null,
    slotIds = [], // offered now
    index = null, // buildRequestIndex, for the picks a change would clear
    answers = 0,
    notAnswered = 0,
    today = "",
    onClose = () => {},
    onSaved = () => {}, // ({ form, slotIds }) => void
  } = $props();

  let editing = $state(false);
  let choice = $state("all");
  let picked = $state.raw(new Set());
  let closesOn = $state("");
  let note = $state("");
  let runsThrough = $state(""); // "YYYY-MM-01", the last month the schedule covers
  let saving = $state(false);
  let error = $state("");
  let copied = $state(""); // "link" | "message" | ""
  let copyFailed = $state("");
  let justCreated = $state(false);

  // Fresh fields every time the drawer opens.
  let wasOpen = false;
  $effect(() => {
    const isOpen = open;
    untrack(() => {
      if (isOpen && !wasOpen) reset();
      wasOpen = isOpen;
    });
  });

  function reset() {
    // A form that offers nothing (its plan was filled again) opens on the
    // offer, with every class preselected.
    const fresh = !form || !slotIds.length;
    editing = fresh;
    choice = fresh ? "all" : offerChoiceFor(slotIds, slots);
    picked = new Set(fresh ? offerIds("all", slots) : slotIds);
    closesOn = form?.closes_on || "";
    note = form?.message || "";
    runsThrough = plan ? termEnd(plan.month, form?.runs_through || null) : "";
    error = "";
    copied = "";
    copyFailed = "";
    justCreated = false;
  }

  const formNow = $derived(formState(form, today));
  const allCount = $derived(offerIds("all", slots).length);
  const openCount = $derived(offerIds("open", slots).length);
  const groups = $derived(groupForOffer(slots));
  const nextIds = $derived(offerIds(choice, slots, picked));
  const lost = $derived(form ? picksLost(slotIds, nextIds, index) : { classes: 0, people: 0 });
  const link = $derived(plan ? formShareLink(plan.month, typeof window !== "undefined" ? window.location.origin : "") : "");
  // What the saved form covers (the message, the status line) and what the
  // fields say now (the title while creating, the hint under the select).
  const savedThrough = $derived(form?.runs_through || null);
  const savedTerm = $derived(plan ? termLabel(plan.month, savedThrough) : "");
  const termChoices = $derived(plan ? termOptions(plan.month) : []);
  const chosenMonths = $derived(plan ? termMonths(plan.month, runsThrough) : 1);
  const message = $derived(
    plan
      ? formShareMessage({
          month: plan.month,
          runsThrough: savedThrough,
          closesOn: form?.closes_on || null,
          link,
          today,
        })
      : "",
  );
  const statusLine = $derived(formStatusLine({ form, month: plan?.month || null, answers, notAnswered, today, offered: form ? slotIds.length : null }));
  const offerLine = $derived.by(() => {
    if (!form) return "";
    const c = offerChoiceFor(slotIds, slots);
    if (!slotIds.length) return "No classes right now. Choose which classes to offer.";
    if (c === "all") return `Every class on the plan (${slotIds.length})`;
    if (c === "open") return `Open slots only (${slotIds.length})`;
    return `${plural(slotIds.length, "class", "classes")} you chose, of ${allCount}`;
  });
  const noteTooLong = $derived(note.trim().length > 600);
  // A last day before today (Chicago) would make a form that is closed from
  // the start, so it is refused at the field.
  const dateInPast = $derived(!!closesOn && !!today && closesOn < today);
  const canSave = $derived(!saving && nextIds.length > 0 && !noteTooLong && !dateInPast);
  const title = $derived(
    form ? `${savedTerm} request form` : `Ask instructors about ${plan ? termLabel(plan.month, runsThrough) : ""}`,
  );

  function togglePick(id) {
    const next = new Set(picked);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    picked = next;
  }
  function setMany(ids, on) {
    const next = new Set(picked);
    for (const id of ids) {
      if (on) next.add(id);
      else next.delete(id);
    }
    picked = next;
  }
  const allIn = (list) => list.every((s) => picked.has(s.id));

  async function save({ status = null, keepOffer = false, closes = closesOn, msg = note, through = runsThrough } = {}) {
    if (!plan || saving) return;
    error = "";
    saving = true;
    const ids = keepOffer ? null : nextIds;
    const res = await saveRequestForm(supabase, {
      planId: plan.id,
      slotIds: ids,
      closesOn: closes || null,
      message: msg,
      status: status || (form ? null : "open"),
      runsThrough: through || null,
    });
    saving = false;
    if (res.error) {
      error = res.error;
      return;
    }
    const created = !form;
    onSaved({ form: res.data, slotIds: ids ?? slotIds });
    editing = false;
    if (created) justCreated = true;
  }

  function closeForm() {
    save({ status: "closed", keepOffer: true, closes: form?.closes_on || "", msg: form?.message || "", through: savedThrough });
  }
  function reopenForm() {
    // A passed last day would close it again straight away, so it goes.
    const keepDate = form?.closes_on && form.closes_on >= today ? form.closes_on : "";
    save({ status: "open", keepOffer: true, closes: keepDate, msg: form?.message || "", through: savedThrough });
  }

  async function copy(kind) {
    copyFailed = "";
    const ok = await copyText(kind === "link" ? link : message);
    if (ok) {
      copied = kind;
      setTimeout(() => {
        if (copied === kind) copied = "";
      }, 2500);
    } else {
      copyFailed = kind;
    }
  }

  function close() {
    if (saving) return;
    onClose();
  }
</script>

{#snippet offerFields()}
  <fieldset>
    <legend class="text-sm font-semibold text-ink">What to offer</legend>
    <div class="mt-2 space-y-1.5">
      {#each [
        { id: "all", label: "Every class on the plan", hint: plural(allCount, "class", "classes") },
        { id: "open", label: "Open slots only", hint: openCount ? `${openCount} without an instructor` : "Every class has an instructor now" },
        { id: "pick", label: "Let me choose", hint: "Pick classes from a list" },
      ] as o (o.id)}
        <label
          class="flex min-h-11 cursor-pointer items-center gap-3 rounded-control border px-3 py-2 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent {choice === o.id ? 'border-accent bg-accent-soft' : 'border-ink/12 hover:border-ink/30'}"
          data-offer={o.id}
        >
          <input type="radio" class="h-4 w-4 accent-[var(--color-accent)]" name="offer-choice" value={o.id} bind:group={choice} disabled={o.id === "open" && !openCount} />
          <span class="min-w-0">
            <span class="block text-sm font-semibold text-ink">{o.label}</span>
            <span class="block text-[12.5px] tabular-nums text-ink/70">{o.hint}</span>
          </span>
        </label>
      {/each}
    </div>
  </fieldset>

  {#if choice === "pick"}
    <div class="rounded-control border border-ink/10">
      <p class="flex items-center justify-between gap-3 border-b border-ink/8 px-3 py-2 text-[13px] text-ink/75">
        <span class="tabular-nums"><span class="font-semibold text-ink">{nextIds.length}</span> of {allCount} picked</span>
        <span class="flex gap-3">
          <button type="button" class="rounded font-semibold text-accent-strong underline-offset-2 hover:underline" onclick={() => setMany(offerIds("all", slots), true)}>All</button>
          <button type="button" class="rounded font-semibold text-accent-strong underline-offset-2 hover:underline" onclick={() => setMany(offerIds("all", slots), false)}>None</button>
        </span>
      </p>
      <div class="thin-scroll max-h-[22rem] overflow-y-auto">
        {#each groups as g (g.room)}
          {@const roomSlots = g.days.flatMap((d) => d.slots)}
          <div class="border-b border-ink/8 last:border-b-0">
            <label class="sticky top-0 z-[1] flex min-h-10 cursor-pointer items-center gap-2.5 bg-white px-3 text-sm font-bold text-ink">
              <input type="checkbox" class="h-4 w-4 accent-[var(--color-accent)]" checked={allIn(roomSlots)} onchange={(e) => setMany(roomSlots.map((s) => s.id), e.currentTarget.checked)} />
              {g.room}
              <span class="font-normal tabular-nums text-ink/65">{roomSlots.filter((s) => picked.has(s.id)).length} of {roomSlots.length}</span>
            </label>
            {#each g.days as d (d.day)}
              <div class="pb-1.5">
                <label class="flex min-h-9 cursor-pointer items-center gap-2.5 px-3 pl-8 text-[13px] font-semibold text-ink/85">
                  <input type="checkbox" class="h-4 w-4 accent-[var(--color-accent)]" checked={allIn(d.slots)} onchange={(e) => setMany(d.slots.map((s) => s.id), e.currentTarget.checked)} />
                  {d.label}
                </label>
                <ul>
                  {#each d.slots as s (s.id)}
                    <li>
                      <label class="flex min-h-9 cursor-pointer items-center gap-2.5 px-3 pl-[3.25rem] text-[13px] hover:bg-ink/[0.03]">
                        <input type="checkbox" class="h-4 w-4 shrink-0 accent-[var(--color-accent)]" checked={picked.has(s.id)} onchange={() => togglePick(s.id)} />
                        <span class="w-[4.5rem] shrink-0 tabular-nums text-ink/80">{time12(s.start_time)}</span>
                        <span class="min-w-0 flex-1 truncate text-ink">{shortFormatName(s.class_type, roster)}</span>
                        <span class="max-w-[9rem] shrink-0 truncate text-[12.5px] {s.instructor ? 'text-ink/65' : 'font-semibold text-brand-ink'}">{s.instructor || "Open"}</span>
                      </label>
                    </li>
                  {/each}
                </ul>
              </div>
            {/each}
          </div>
        {/each}
      </div>
    </div>
  {/if}

  <div>
    <label class="block text-sm font-semibold text-ink" for="request-runs">Schedule runs</label>
    <select id="request-runs" class="select mt-1.5 sm:!w-[13rem]" aria-describedby="request-runs-hint" bind:value={runsThrough}>
      {#each termChoices as o (o.value)}
        <option value={o.value}>{o.label}</option>
      {/each}
    </select>
    <p id="request-runs-hint" class="mt-1 text-[12.5px] text-ink/65" data-request-runs-hint>{termHint(chosenMonths)}</p>
  </div>

  <div class="grid gap-4 sm:grid-cols-[13rem_1fr]">
    <div>
      <label class="block text-sm font-semibold text-ink" for="request-closes">Last day to answer</label>
      <input
        id="request-closes"
        type="date"
        class="input mt-1.5 tabular-nums"
        min={today}
        aria-invalid={dateInPast || undefined}
        aria-describedby="request-closes-hint"
        bind:value={closesOn}
      />
      {#if dateInPast}
        <p id="request-closes-hint" class="mt-1 text-[12.5px] font-semibold leading-5 text-red-700" role="alert">
          That day has passed. Pick today or a later day, or leave it empty.
        </p>
      {:else}
        <p id="request-closes-hint" class="mt-1 text-[12.5px] text-ink/65">{closesOn ? dayAndDate(closesOn, { today }) : "Optional. Leave it empty to keep it open."}</p>
      {/if}
    </div>
    <div>
      <label class="block text-sm font-semibold text-ink" for="request-note">Note to instructors</label>
      <textarea id="request-note" class="textarea mt-1.5" rows="3" maxlength="700" placeholder="Optional. Shown at the top of the form." bind:value={note}></textarea>
      <p class="mt-1 text-[12.5px] tabular-nums {noteTooLong ? 'font-semibold text-red-700' : 'text-ink/65'}" role={noteTooLong ? "alert" : undefined}>
        {note.trim().length} of 600{noteTooLong ? `. Shorten the note by ${note.trim().length - 600} to save the form.` : ""}
      </p>
    </div>
  </div>

  {#if form && lost.classes > 0}
    <p class="rounded-control border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[13px] leading-5 text-amber-900" role="status">
      {plural(lost.classes, "class", "classes")} you are taking off {lost.classes === 1 ? "was" : "were"} picked by {plural(lost.people, "person", "people")}. Those picks are cleared when you save.
    </p>
  {/if}
{/snippet}

<SlideOver
  {open}
  {title}
  eyebrow={plan ? `Draft plan · ${monthLabel(plan.month)}` : ""}
  width="min(100vw, 38rem)"
  closeLabel="Close the request form"
  closeDisabled={saving}
  onClose={close}
>
  {#if plan}
    <div class="flex min-h-full flex-col text-ink">
      <div class="flex-1 space-y-6 px-5 py-5">
        {#if error}
          <Banner tone="error" message={error} onDismiss={() => (error = "")} />
        {/if}

        {#if !form}
          <p class="text-sm leading-6 text-ink/75">
            Instructors open one link, pick the times they can teach for {termLabel(plan.month, runsThrough)}, and put them in order. Their answers show up here to assign from.
          </p>
          {@render offerFields()}
        {:else}
          {#if justCreated && formNow === "open"}
            <p class="flex items-start gap-2 rounded-control border border-green-200 bg-green-50 px-3.5 py-2.5 text-sm leading-6 text-green-900" role="status">
              <Check class="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
              The form is open. Send the link to the team chat.
            </p>
          {/if}

          <section aria-labelledby="request-status-title">
            <h4 id="request-status-title" class="sr-only">Where it stands</h4>
            <div class="flex flex-wrap items-center justify-between gap-3">
              <p class="text-[15px] font-semibold tabular-nums text-ink" data-request-status>{statusLine}</p>
              {#if formNow === "open"}
                <Button variant="secondary" size="sm" icon={Lock} loading={saving && !editing} disabled={saving} onclick={closeForm}>Close form</Button>
              {:else}
                <Button variant="secondary" size="sm" icon={LockOpen} loading={saving && !editing} disabled={saving} onclick={reopenForm}>Reopen</Button>
              {/if}
            </div>
            {#if formNow !== "open"}
              <p class="mt-1 text-[13px] leading-5 text-ink/70">The link shows instructors that the form is closed. Reopen it to take more answers.</p>
            {/if}
          </section>

          <section class="space-y-4 border-t border-ink/10 pt-5" aria-labelledby="request-share-title">
            <h4 id="request-share-title" class="text-base font-bold">Share it</h4>
            <div>
              <label class="block text-sm font-semibold text-ink" for="request-link">Link</label>
              <div class="mt-1.5 flex gap-2">
                <input id="request-link" class="input min-w-0 flex-1 text-[13px]" readonly value={link} onfocus={(e) => e.currentTarget.select()} />
                <Button variant="primary" icon={copied === "link" ? Check : Copy} onclick={() => copy("link")}>{copied === "link" ? "Copied" : "Copy link"}</Button>
              </div>
              {#if copyFailed === "link"}<p class="mt-1 text-[12.5px] text-red-700">Could not copy. Select the link and copy it.</p>{/if}
            </div>
            {#if formNow !== "open"}
              <p class="text-[13px] leading-5 text-ink/70" data-request-message-closed>The form is closed, so there is no message to send. Reopen it first, and the message for the team chat shows here.</p>
            {:else if !slotIds.length}
              <p class="text-[13px] leading-5 text-amber-900" data-request-message-closed>The form offers no classes right now, so there is no message to send. Choose classes under What it offers, then the message shows here.</p>
            {:else}
            <div>
              <p class="text-sm font-semibold text-ink" id="request-message-label">Message for the team chat</p>
              <div class="mt-1.5 rounded-control border border-ink/10 bg-ink/[0.03] px-3.5 py-3 text-[13px] leading-5 text-ink/85 whitespace-pre-line break-words" aria-labelledby="request-message-label" data-request-message>{message}</div>
              <div class="mt-2 flex items-center gap-3">
                <Button variant="secondary" size="sm" icon={copied === "message" ? Check : Copy} onclick={() => copy("message")}>{copied === "message" ? "Copied" : "Copy message"}</Button>
                {#if copyFailed === "message"}<span class="text-[12.5px] text-red-700">Could not copy. Select the text and copy it.</span>{/if}
              </div>
            </div>
            {/if}
          </section>

          <section class="space-y-4 border-t border-ink/10 pt-5" aria-labelledby="request-offer-title">
            <div class="flex items-baseline justify-between gap-3">
              <h4 id="request-offer-title" class="text-base font-bold">What it offers</h4>
              {#if !editing}
                <button type="button" class="rounded text-[13px] font-semibold text-accent-strong underline-offset-2 hover:underline" onclick={() => (editing = true)}>Change</button>
              {/if}
            </div>
            {#if editing}
              {@render offerFields()}
            {:else}
              <dl class="grid grid-cols-[8.5rem_1fr] gap-x-4 gap-y-2 text-sm">
                <dt class="text-ink/65">Classes</dt>
                <dd class="tabular-nums {slotIds.length ? '' : 'font-semibold text-amber-900'}">{offerLine}</dd>
                <dt class="text-ink/65">Schedule runs</dt>
                <dd data-request-term>{termMonths(plan.month, savedThrough) > 1 ? `${savedTerm} (${termMonths(plan.month, savedThrough)} months)` : `${savedTerm} only`}</dd>
                <dt class="text-ink/65">Last day</dt>
                <dd>{form.closes_on ? dayAndDate(form.closes_on, { today }) : "None"}</dd>
                <dt class="text-ink/65">Note</dt>
                <dd class="whitespace-pre-line break-words {form.message ? '' : 'text-ink/65'}">{form.message || "None"}</dd>
              </dl>
            {/if}
          </section>
        {/if}
      </div>

      {#if !form || editing}
        <footer class="sticky bottom-0 flex items-center justify-between gap-3 border-t border-ink/10 bg-white px-5 py-3.5">
          <p class="text-[13px] tabular-nums text-ink/70">
            {dateInPast
              ? "Fix the last day to answer to save."
              : noteTooLong
                ? "The note is over 600 characters."
                : nextIds.length
                  ? `Offers ${plural(nextIds.length, "class", "classes")}`
                  : "Pick at least one class"}
          </p>
          <div class="flex items-center gap-2">
            {#if form}
              <Button
                variant="ghost"
                disabled={saving}
                onclick={() => {
                  reset();
                  editing = false;
                }}>Cancel</Button
              >
            {:else}
              <Button variant="ghost" disabled={saving} onclick={close}>Cancel</Button>
            {/if}
            <Button variant="primary" loading={saving} disabled={!canSave} onclick={() => save()}>{form ? "Save changes" : "Create form"}</Button>
          </div>
        </footer>
      {/if}
    </div>
  {/if}
</SlideOver>
