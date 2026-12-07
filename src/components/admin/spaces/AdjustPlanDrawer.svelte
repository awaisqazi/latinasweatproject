<!--
  Schedule tab: "Adjust plan" while the month's request form is up.
    A. Add times: one or many time slots in one go (rooms, days, start,
       minutes, format or "decide later"), a live preview that leaves out
       overlaps, then the classes are made open on the plan and put on the
       form, with a note for the team chat (times and studios only).
    B. Added while the form is open: classes made after the form, with
       whether the form offers each and how many picked it; Edit, Remove.
    C. On the form now: what the form offers against the plan, and putting
       classes on the form without touching the rest.
  Server contract: add_class_request_form_slots and the new-class trigger
  in supabase/migrations/20261208120000_class_request_adjust.sql.
  Names, notes and formats come from the database: text only, never {@html}.
-->
<script>
  import { tick, untrack } from "svelte";
  import { Check, Copy, Plus, X } from "@lucide/svelte";
  import SlideOver from "../marketing/SlideOver.svelte";
  import Banner from "../ui/Banner.svelte";
  import Button from "../ui/Button.svelte";
  import ConfirmDialog from "../ui/ConfirmDialog.svelte";
  import { CLASS_ROOMS, DOW_FULL, DOW_LABELS, ROOM_SHORT } from "../../../lib/dashboard/spacesAdmin.js";
  import {
    FORMAT_TO_DECIDE,
    WEEK_ORDER,
    deletePlanSlot,
    isFormatToDecide,
    monthLabel,
    nameKey,
    savePlanSlot,
    shortFormatName,
    slotLabel,
  } from "../../../lib/dashboard/scheduleBuilder.js";
  import {
    MAX_BATCH_TIMES,
    MAX_MINUTES,
    MIN_MINUTES,
    addRequestFormSlots,
    buildTimeBatch,
    formShareLink,
    isNotSetUp,
    newTimesMessage,
    saveRequestForm,
    slotTimeRange,
    termLabel,
  } from "../../../lib/dashboard/classRequests.js";
  import { addedSinceForm, formCoverage, formState, removeAddedMessage } from "./assignUi.js";
  import { copyText } from "./clipboard.js";
  import { plural } from "./scheduleUi.js";

  let {
    supabase,
    open = false,
    plan = null,
    slots = [], // active plan slots
    roster = null,
    form = null,
    slotIds = [], // offered now
    index = null, // buildRequestIndex(), for picks per class
    today = "",
    onClose = () => {},
    onClosed = () => {}, // after the slide-out, focus back on the opener
    onChanged = async () => {}, // reload the Schedule tab's slots and form
    onEdit = () => {}, // (slot) => open the slot drawer
    onChooseOffer = () => {}, // open the request form drawer
  } = $props();

  const BOTH = "both";
  const ROOM_CHOICES = [...CLASS_ROOMS.map((r) => ({ value: r, label: ROOM_SHORT[r] || r })), { value: BOTH, label: "Both rooms" }];

  let nextRowId = 1;
  function blankRow() {
    return { id: nextRowId++, room: CLASS_ROOMS[0], days: [], start: "", minutes: 45, format: "" };
  }

  let rows = $state([blankRow()]);
  let attempted = $state(false);
  let saving = $state(false);
  let result = $state.raw(null); // { added: slot[], failed: [{ item, error }], formError, closed }
  let copied = $state(false);
  let copyFailed = $state(false);
  let offerBusy = $state(""); // "" | slot id | "all" | "result"
  let offerError = $state("");
  let removing = $state.raw(null); // { slot, picks, onForm }
  let removeBusy = $state(false);
  let removeError = $state("");
  let resultEl = $state(null);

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
    rows = [blankRow()];
    attempted = false;
    result = null;
    copied = false;
    copyFailed = false;
    offerBusy = "";
    offerError = "";
    removeError = "";
  }

  const roomsOf = (row) => (row.room === BOTH ? [...CLASS_ROOMS] : [row.room]);
  const formatsFor = (row) =>
    row.room === BOTH ? [] : (roster?.formats || []).filter((f) => f.active !== false && f.room === row.room);

  const batchInput = $derived(
    rows.map((r) => ({ rooms: roomsOf(r), days: r.days, start: r.start, minutes: Number(r.minutes), format: r.format })),
  );
  const batch = $derived(buildTimeBatch(batchInput, slots, { roster }));
  const rowsWithErrors = $derived(batch.rowErrors.filter((e) => Object.keys(e).length).length);
  const formNow = $derived(formState(form, today));
  const link = $derived(plan ? formShareLink(plan.month, typeof window !== "undefined" ? window.location.origin : "") : "");
  const term = $derived(plan ? termLabel(plan.month, form?.runs_through || null) : "");
  const addCount = $derived(batch.ready.length);
  const canAdd = $derived(!saving && addCount > 0 && !batch.overCap && !!plan && !!form);

  const added = $derived(addedSinceForm(slots, form, slotIds, index));
  const coverage = $derived(formCoverage(slots, slotIds));
  const offeredSet = $derived(new Set(slotIds));

  const message = $derived(
    result && result.added.length && !result.formError && !result.closed
      ? newTimesMessage({ month: plan?.month, runsThrough: form?.runs_through || null, slots: result.added, link })
      : "",
  );

  function formatText(slot) {
    return isFormatToDecide(slot.class_type) ? FORMAT_TO_DECIDE : shortFormatName(slot.class_type, roster);
  }
  function whenText(slot) {
    return `${DOW_LABELS[Number(slot.day_of_week)]} ${slotTimeRange(slot)}`;
  }

  /* ---------------- builder ---------------- */

  function addRow() {
    const last = rows[rows.length - 1];
    rows = [...rows, { ...blankRow(), room: last?.room || CLASS_ROOMS[0], minutes: last?.minutes || 45 }];
  }
  function removeRow(id) {
    rows = rows.filter((r) => r.id !== id);
    if (!rows.length) rows = [blankRow()];
  }
  function setRoom(row, value) {
    row.room = value;
    if (row.format && !formatsFor(row).some((f) => f.name === row.format)) row.format = "";
  }
  function toggleDay(row, d) {
    row.days = row.days.includes(d) ? row.days.filter((x) => x !== d) : [...row.days, d];
  }
  function setFormat(row, name) {
    row.format = name;
    const f = roster?.formatByName?.get(nameKey(name));
    if (f?.duration_minutes) row.minutes = f.duration_minutes;
  }

  /* ---------------- saving ---------------- */

  // Puts classes on the form without touching the rest. A database without
  // the adjust update has no add-only call: then the whole offer is saved
  // again with these added (same last day, note and term).
  async function putOnForm(ids) {
    const res = await addRequestFormSlots(supabase, plan.id, ids);
    if (!isNotSetUp(res.code)) return res;
    return saveRequestForm(supabase, {
      planId: plan.id,
      slotIds: [...new Set([...slotIds, ...ids])],
      closesOn: form?.closes_on || null,
      message: form?.message || null,
      status: null,
      runsThrough: form?.runs_through || null,
    });
  }

  async function runSave(items, previous = []) {
    if (!plan || saving) return;
    saving = true;
    copied = false;
    copyFailed = false;
    const made = [];
    const failed = [];
    let next = 0;
    // A few at a time: the batch never overlaps itself, so the order of
    // the inserts does not matter.
    async function worker() {
      while (next < items.length) {
        const item = items[next++];
        const res = await savePlanSlot(supabase, plan.id, {
          day_of_week: item.day_of_week,
          start_time: item.start_time,
          duration_minutes: item.duration_minutes,
          class_type: item.class_type,
          instructor: null,
          room: item.room,
          notes: null,
          active: true,
        });
        if (res.error) failed.push({ item, error: res.error });
        else made.push(res.data);
      }
    }
    await Promise.all([worker(), worker(), worker(), worker()]);
    let formError = "";
    if (made.length) {
      const f = await putOnForm(made.map((s) => s.id));
      if (f.error) formError = f.error;
    }
    const all = [...previous, ...made];
    const order = (a, b) => WEEK_ORDER.indexOf(Number(a.day_of_week)) - WEEK_ORDER.indexOf(Number(b.day_of_week)) || String(a.start_time).localeCompare(String(b.start_time)) || CLASS_ROOMS.indexOf(a.room) - CLASS_ROOMS.indexOf(b.room);
    result = {
      added: all.sort(order),
      failed: failed.sort((a, b) => order(a.item, b.item)),
      formError: formError || (previous.length ? result?.formError || "" : ""),
      closed: formNow !== "open",
    };
    if (!failed.length) {
      rows = [blankRow()];
      attempted = false;
    }
    saving = false;
    // The outcome sits above the rows: bring it into view.
    tick().then(() => resultEl?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
    if (made.length) await onChanged();
  }

  function addTimes() {
    attempted = true;
    // A row with a problem would be skipped without a word: fix it first.
    if (rowsWithErrors || !canAdd) return;
    runSave(batch.ready);
  }
  function retryFailed() {
    if (!result?.failed.length) return;
    runSave(result.failed.map((f) => f.item), result.added);
  }
  async function retryForm() {
    if (!result?.added.length || offerBusy) return;
    offerBusy = "result";
    const f = await putOnForm(result.added.map((s) => s.id));
    offerBusy = "";
    result = { ...result, formError: f.error || "" };
    if (!f.error) await onChanged();
  }

  async function offer(ids, key) {
    if (!plan || offerBusy || !ids.length) return;
    offerBusy = key;
    offerError = "";
    const f = await putOnForm(ids);
    offerBusy = "";
    if (f.error) {
      offerError = f.error;
      return;
    }
    await onChanged();
  }

  async function confirmRemove() {
    if (!removing || removeBusy) return;
    removeBusy = true;
    removeError = "";
    const res = await deletePlanSlot(supabase, removing.slot.id);
    removeBusy = false;
    if (res.error) {
      removeError = res.error;
      removing = null;
      return;
    }
    removing = null;
    await onChanged();
  }

  async function copyMessage() {
    copyFailed = false;
    const ok = await copyText(message);
    if (ok) {
      copied = true;
      setTimeout(() => (copied = false), 2500);
    } else {
      copyFailed = true;
    }
  }

  function close() {
    if (saving) return;
    onClose();
  }

  const fid = (row, name) => `adjust-${row.id}-${name}`;
  const err = (i, key) => (attempted ? batch.rowErrors[i]?.[key] || "" : "");
  const confirmation = $derived.by(() => {
    if (!result || !result.added.length) return "";
    const n = result.added.length;
    const head = `${plural(n, "time")} added.`;
    if (result.formError) return `${head} ${n === 1 ? "It is" : "They are"} on the plan, but not on the form yet.`;
    if (result.closed) return `${head} ${n === 1 ? "It is" : "They are"} on the form and will show when it is open again.`;
    return `${head} ${n === 1 ? "It is" : "They are"} on the form now.`;
  });
</script>

<SlideOver
  {open}
  title="Adjust plan"
  eyebrow={plan ? `${term || monthLabel(plan.month)} · request form ${formNow === "open" ? "open" : "closed"}` : ""}
  width="min(100vw, 46rem)"
  closeLabel="Close adjust plan"
  closeDisabled={saving}
  onClose={close}
  {onClosed}
>
  {#if plan && form}
    <div class="flex min-h-full flex-col text-ink" data-adjust-drawer>
      <div class="flex-1 space-y-7 px-5 py-5">
        <!-- A. Add times -->
        <section class="space-y-4" aria-labelledby="adjust-add-title">
          <div>
            <h4 id="adjust-add-title" class="text-base font-bold">Add times</h4>
            <p class="mt-1 text-[13px] leading-5 text-ink/70">
              New times go on the plan with no instructor and straight onto the form{formNow === "open" ? "" : ", so they show when it is open again"}. Instructors see the time and the studio only.
            </p>
          </div>

          {#if result}
            <div class="scroll-mt-4 space-y-3" role="status" bind:this={resultEl} data-adjust-result>
              {#if confirmation}
                <p class="flex items-start gap-2 text-sm font-semibold leading-6 {result.formError ? 'text-amber-900' : 'text-green-900'}">
                  {#if !result.formError}<Check class="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />{/if}
                  {confirmation}
                </p>
              {/if}
              {#if result.formError}
                <div class="space-y-2">
                  <p class="text-[13px] leading-5 text-amber-900">{result.formError}</p>
                  <Button variant="secondary" size="sm" loading={offerBusy === "result"} onclick={retryForm}>Put them on the form</Button>
                </div>
              {/if}
              {#if result.failed.length}
                <div class="space-y-2" data-adjust-failed>
                  <p class="text-sm font-semibold text-red-800">{result.failed.length === 1 ? "This time was not added:" : `These ${result.failed.length} times were not added:`}</p>
                  <ul class="space-y-1 text-[13px] leading-5 text-ink/85">
                    {#each result.failed as f (f.item.key)}
                      <li><span class="font-semibold tabular-nums">{whenText(f.item)}, {ROOM_SHORT[f.item.room]}</span>: {f.error}</li>
                    {/each}
                  </ul>
                  <Button variant="secondary" size="sm" loading={saving} onclick={retryFailed}>{result.failed.length === 1 ? "Try it again" : `Try these ${result.failed.length} again`}</Button>
                </div>
              {/if}
              {#if message}
                <div>
                  <p class="text-sm font-semibold text-ink" id="adjust-message-label">Message for the team chat</p>
                  <div class="mt-1.5 whitespace-pre-line break-words rounded-control bg-ink/[0.04] px-3.5 py-3 text-[13px] leading-5 text-ink/85" aria-labelledby="adjust-message-label" data-adjust-message>{message}</div>
                  <div class="mt-2 flex items-center gap-3">
                    <Button variant="secondary" size="sm" icon={copied ? Check : Copy} onclick={copyMessage}>{copied ? "Copied" : "Copy message"}</Button>
                    {#if copyFailed}<span class="text-[12.5px] text-red-700">Could not copy. Select the text and copy it.</span>{/if}
                  </div>
                </div>
              {/if}
            </div>
          {/if}

          {#each rows as row, i (row.id)}
            {@const fmts = formatsFor(row)}
            <div class="space-y-3.5 border-t border-ink/10 pt-4" role="group" aria-labelledby={fid(row, "title")} data-adjust-row={i}>
              <div class="flex items-center justify-between gap-3">
                <p id={fid(row, "title")} class="text-sm font-semibold text-ink">{rows.length > 1 ? `Time ${i + 1}` : "Time"}</p>
                {#if rows.length > 1}
                  <button
                    type="button"
                    class="inline-flex min-h-9 items-center gap-1 rounded px-1 text-[13px] font-semibold text-ink/70 hover:text-ink max-sm:min-h-11"
                    aria-label={`Remove time ${i + 1}`}
                    onclick={() => removeRow(row.id)}
                  >
                    <X class="h-4 w-4" aria-hidden="true" />Remove
                  </button>
                {/if}
              </div>

              <div role="radiogroup" aria-labelledby={fid(row, "room-label")} aria-describedby={err(i, "rooms") ? fid(row, "room-error") : undefined}>
                <p id={fid(row, "room-label")} class="text-[13px] font-semibold text-ink/80">Room</p>
                <div class="mt-1 flex flex-wrap gap-x-5 gap-y-0.5">
                  {#each ROOM_CHOICES as o (o.value)}
                    <label class="inline-flex min-h-9 cursor-pointer items-center gap-2 text-sm max-sm:min-h-11">
                      <input type="radio" class="h-4 w-4 accent-[var(--color-accent)]" name={fid(row, "room")} value={o.value} checked={row.room === o.value} onchange={() => setRoom(row, o.value)} />
                      {o.label}
                    </label>
                  {/each}
                </div>
                {#if err(i, "rooms")}<p id={fid(row, "room-error")} class="mt-1 text-[12.5px] font-semibold text-red-700">{err(i, "rooms")}</p>{/if}
              </div>

              <fieldset aria-describedby={err(i, "days") ? fid(row, "days-error") : undefined}>
                <legend class="text-[13px] font-semibold text-ink/80">Days</legend>
                <div class="mt-1 grid grid-cols-4 gap-x-3 gap-y-0.5 sm:flex sm:flex-wrap sm:gap-x-4">
                  {#each WEEK_ORDER as d (d)}
                    <label class="inline-flex min-h-9 cursor-pointer items-center gap-2 text-sm max-sm:min-h-11">
                      <input type="checkbox" class="h-4 w-4 accent-[var(--color-accent)]" checked={row.days.includes(d)} onchange={() => toggleDay(row, d)} aria-label={DOW_FULL[d]} />
                      <span aria-hidden="true">{DOW_LABELS[d]}</span>
                    </label>
                  {/each}
                </div>
                {#if err(i, "days")}<p id={fid(row, "days-error")} class="mt-1 text-[12.5px] font-semibold text-red-700">{err(i, "days")}</p>{/if}
              </fieldset>

              <div class="grid grid-cols-2 gap-3 sm:grid-cols-[9rem_7rem_minmax(0,1fr)]">
                <div>
                  <label class="block text-[13px] font-semibold text-ink/80" for={fid(row, "start")}>Start time</label>
                  <input
                    id={fid(row, "start")}
                    type="time"
                    step="300"
                    class="input mt-1 tabular-nums"
                    bind:value={row.start}
                    aria-invalid={err(i, "start") ? true : undefined}
                    aria-describedby={err(i, "start") ? fid(row, "start-error") : undefined}
                  />
                  {#if err(i, "start")}<p id={fid(row, "start-error")} class="mt-1 text-[12.5px] font-semibold text-red-700">{err(i, "start")}</p>{/if}
                </div>
                <div>
                  <label class="block text-[13px] font-semibold text-ink/80" for={fid(row, "minutes")}>Minutes</label>
                  <input
                    id={fid(row, "minutes")}
                    type="number"
                    min={MIN_MINUTES}
                    max={MAX_MINUTES}
                    step="5"
                    class="input mt-1 tabular-nums"
                    bind:value={row.minutes}
                    aria-invalid={batch.rowErrors[i]?.minutes ? true : undefined}
                    aria-describedby={batch.rowErrors[i]?.minutes ? fid(row, "minutes-error") : undefined}
                  />
                  {#if batch.rowErrors[i]?.minutes}<p id={fid(row, "minutes-error")} class="mt-1 text-[12.5px] font-semibold text-red-700">{batch.rowErrors[i].minutes}</p>{/if}
                </div>
                <div class="col-span-2 sm:col-span-1">
                  <label class="block text-[13px] font-semibold text-ink/80" for={fid(row, "format")}>Format</label>
                  <select
                    id={fid(row, "format")}
                    class="select mt-1"
                    value={row.room === BOTH ? "" : row.format}
                    disabled={row.room === BOTH}
                    aria-describedby={row.room === BOTH ? fid(row, "format-hint") : undefined}
                    onchange={(e) => setFormat(row, e.currentTarget.value)}
                  >
                    <option value="">Decide later</option>
                    {#each fmts as f (f.id)}
                      <option value={f.name}>{f.name}</option>
                    {/each}
                  </select>
                  {#if row.room === BOTH}
                    <p id={fid(row, "format-hint")} class="mt-1 text-[12.5px] leading-5 text-ink/65">With both rooms the format is decided later. Each format belongs to one room.</p>
                  {/if}
                </div>
              </div>
            </div>
          {/each}

          <button
            type="button"
            class="inline-flex min-h-9 items-center gap-1.5 rounded text-[13px] font-semibold text-accent-strong underline-offset-2 hover:underline max-sm:min-h-11"
            onclick={addRow}
          >
            <Plus class="h-4 w-4" aria-hidden="true" />Add another time
          </button>

          <div class="border-t border-ink/10 pt-4" aria-live="polite" data-adjust-preview>
            <p class="text-sm font-semibold tabular-nums text-ink">
              {addCount
                ? `This adds ${plural(addCount, "time")}`
                : batch.overlapping.length
                  ? "This adds no times yet."
                  : "Pick a room, days and a start time to see what this adds."}
            </p>
            {#if batch.overCap}
              <p class="mt-1 text-[13px] font-semibold leading-5 text-red-700" role="alert">That is {addCount} times. Add at most {MAX_BATCH_TIMES} in one go.</p>
            {/if}
            {#if batch.duplicates}
              <p class="mt-1 text-[13px] leading-5 text-ink/65">{batch.duplicates === 1 ? "1 repeated time counts once." : `${batch.duplicates} repeated times count once.`}</p>
            {/if}
            {#if addCount}
              <ul class="thin-scroll mt-2 max-h-64 divide-y divide-ink/[0.07] overflow-y-auto text-[13px]">
                {#each batch.ready as item (item.key)}
                  <li class="flex flex-wrap items-baseline justify-between gap-x-3 py-1.5">
                    <span class="tabular-nums text-ink">{whenText(item)}, {ROOM_SHORT[item.room]}</span>
                    <span class="text-ink/65">{formatText(item)}</span>
                  </li>
                {/each}
              </ul>
            {/if}
            {#if batch.overlapping.length}
              <div class="mt-3">
                <p class="text-[13px] font-semibold leading-5 text-amber-900">
                  {batch.overlapping.length === 1 ? "1 time is left out" : `${batch.overlapping.length} times are left out`}: a room holds one class at a time. Pick another start time to add {batch.overlapping.length === 1 ? "it" : "them"}.
                </p>
                <ul class="mt-1 space-y-1 text-[13px] leading-5">
                  {#each batch.overlapping as item (item.key)}
                    <li class="text-ink/80"><span class="tabular-nums text-ink">{whenText(item)}, {ROOM_SHORT[item.room]}</span>. {item.overlap.text}.</li>
                  {/each}
                </ul>
              </div>
            {/if}
          </div>
        </section>

        <!-- B. Added while the form is open -->
        <section class="space-y-3 border-t border-ink/10 pt-5" aria-labelledby="adjust-added-title" data-adjust-added>
          <h4 id="adjust-added-title" class="text-base font-bold">Added while the form is open</h4>
          {#if removeError}
            <Banner tone="error" message={removeError} onDismiss={() => (removeError = "")} />
          {/if}
          {#if added.length}
            <ul class="divide-y divide-ink/[0.07]">
              {#each added as a (a.slot.id)}
                <li class="flex flex-col gap-2 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                  <div class="min-w-0 text-[13px] leading-5">
                    <p class="text-sm font-semibold tabular-nums text-ink">{whenText(a.slot)}, {ROOM_SHORT[a.slot.room]}</p>
                    <p class="text-ink/70">
                      {formatText(a.slot)} · {a.onForm ? "On the form" : "Not on the form"} · {a.picks ? `Picked by ${plural(a.picks, "person", "people")}` : "No picks yet"}
                    </p>
                  </div>
                  <div class="flex shrink-0 items-center gap-1.5">
                    <Button variant="secondary" size="sm" class="max-sm:min-h-11" onclick={() => onEdit(a.slot)}>Edit</Button>
                    <Button variant="ghost" size="sm" class="max-sm:min-h-11 !text-red-700 hover:!bg-red-50" onclick={() => (removing = { slot: a.slot, picks: a.picks, onForm: a.onForm })}>Remove</Button>
                  </div>
                </li>
              {/each}
            </ul>
          {:else}
            <p class="text-[13px] text-ink/65">No classes added since the form was made.</p>
          {/if}
        </section>

        <!-- C. On the form now -->
        <section class="space-y-3 border-t border-ink/10 pt-5" aria-labelledby="adjust-offer-title" data-adjust-offer>
          <h4 id="adjust-offer-title" class="text-base font-bold">On the form now</h4>
          <p class="text-[13px] leading-5 text-ink/80" data-adjust-coverage>
            {coverage.offered === coverage.total && coverage.total
              ? `The form offers all ${plural(coverage.total, "class", "classes")} on the plan`
              : `The form offers ${coverage.offered} of the plan's ${plural(coverage.total, "class", "classes")}`}{coverage.offered
              ? `: ${CLASS_ROOMS.map((r) => `${coverage.byRoom[r] || 0} in ${ROOM_SHORT[r]}`).join(", ")}`
              : ""}.{coverage.notOnForm.length ? ` ${coverage.notOnForm.length === 1 ? "1 class is" : `${coverage.notOnForm.length} classes are`} not on the form.` : ""}
          </p>
          {#if offerError}
            <Banner tone="error" message={offerError} onDismiss={() => (offerError = "")} />
          {/if}
          {#if coverage.notOnForm.length}
            <div>
              <div class="flex items-center justify-between gap-3">
                <p class="text-[13px] font-semibold text-ink">Not on the form</p>
                <Button variant="secondary" size="sm" class="max-sm:min-h-11" loading={offerBusy === "all"} disabled={!!offerBusy} onclick={() => offer(coverage.notOnForm.map((s) => s.id), "all")}>Put all on the form</Button>
              </div>
              <ul class="thin-scroll mt-1 max-h-72 divide-y divide-ink/[0.07] overflow-y-auto">
                {#each coverage.notOnForm as s (s.id)}
                  <li class="flex items-center justify-between gap-3 py-2">
                    <div class="min-w-0 text-[13px] leading-5">
                      <p class="font-semibold tabular-nums text-ink">{whenText(s)}, {ROOM_SHORT[s.room]}</p>
                      <p class="truncate text-ink/70">{formatText(s)}</p>
                    </div>
                    <Button variant="ghost" size="sm" class="shrink-0 max-sm:min-h-11" loading={offerBusy === s.id} disabled={!!offerBusy} onclick={() => offer([s.id], s.id)}>Put on the form</Button>
                  </li>
                {/each}
              </ul>
            </div>
          {/if}
          <button
            type="button"
            class="inline-flex min-h-9 items-center rounded text-[13px] font-semibold text-accent-strong underline-offset-2 hover:underline max-sm:min-h-11"
            onclick={onChooseOffer}
          >
            Choose exactly what the form offers
          </button>
        </section>
      </div>

      <footer class="sticky bottom-0 flex items-center justify-between gap-3 border-t border-ink/10 bg-white px-5 py-3.5">
        <p class="min-w-0 text-[13px] tabular-nums text-ink/70">
          {attempted && rowsWithErrors
            ? `Fix ${rowsWithErrors === 1 ? "the time" : `${rowsWithErrors} times`} marked above.`
            : batch.overCap
              ? `At most ${MAX_BATCH_TIMES} times in one go.`
              : addCount
                ? "Each one starts open, with no instructor."
                : "Nothing to add yet"}
        </p>
        <div class="flex shrink-0 items-center gap-2">
          <Button variant="ghost" class="max-sm:min-h-11" disabled={saving} onclick={close}>Close</Button>
          <Button variant="primary" class="max-sm:min-h-11" loading={saving} disabled={saving || !addCount || batch.overCap} onclick={addTimes}>
            {addCount ? `Add ${plural(addCount, "time")}` : "Add times"}
          </Button>
        </div>
      </footer>
    </div>
  {/if}
</SlideOver>

<ConfirmDialog
  open={!!removing}
  title="Remove this class?"
  message={removing ? removeAddedMessage({ label: slotLabel(removing.slot), picks: removing.picks, onForm: removing.onForm }) : ""}
  confirmLabel="Remove class"
  tone="danger"
  busy={removeBusy}
  onConfirm={confirmRemove}
  onCancel={() => (removing = null)}
/>
