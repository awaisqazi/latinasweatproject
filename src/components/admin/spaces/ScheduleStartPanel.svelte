<!--
  Schedule tab: start a month's plan (inline) or refill one (in a
  slide-over). Sources: a MarianaTek upload, a copy of the previous plan,
  or blank. Every name from the file is shown as text only.
-->
<script>
  import { untrack } from "svelte";
  import { FileUp, TriangleAlert } from "@lucide/svelte";
  import Banner from "../ui/Banner.svelte";
  import Button from "../ui/Button.svelte";
  import ConfirmDialog from "../ui/ConfirmDialog.svelte";
  import { CLASS_ROOMS, ROOM_SHORT } from "../../../lib/dashboard/spacesAdmin.js";
  import {
    chicagoToday,
    importHistoryRows,
    monthLabel,
    monthStart,
    nameKey,
    parseScheduleUpload,
    refillPlan,
    shortDate,
    slotLabel,
    startPlan,
    syncRoster,
    uploadToPlanSlots,
    uploadToRoster,
  } from "../../../lib/dashboard/scheduleBuilder.js";
  import { plural } from "./scheduleUi.js";

  let {
    supabase,
    mode = "start", // start | refill
    plans = [],
    rosterRows = null, // { formats, instructors }
    month = "", // the month to start (start mode, when not choosing)
    monthChoices = [], // first run: months to choose from
    plan = null, // refill target
    slotCount = 0, // refill: classes on the canvas now
    answerCount = 0, // refill: answers to the plan's request form (their picks are cleared)
    initialSource = "",
    onDone = () => {},
    onCancel = null,
  } = $props();

  const uid = Math.random().toString(36).slice(2, 8);
  const today = chicagoToday();
  const thisMonth = monthStart(today);

  let chosenMonth = $state(untrack(() => (mode === "refill" ? plan?.month : month || monthChoices[1] || monthChoices[0] || "")));
  $effect(() => {
    // An inline panel is reused as the user steps between months.
    const m = month;
    if (mode === "start" && m) untrack(() => (chosenMonth = m));
  });

  const targetMonth = $derived(mode === "refill" ? plan?.month : chosenMonth);
  const targetLabel = $derived(monthLabel(targetMonth));
  const prevPlan = $derived(
    [...plans]
      .filter((p) => p.month < targetMonth && p.id !== plan?.id)
      .sort((a, b) => (a.month < b.month ? 1 : -1))[0] || null,
  );
  const prevLabel = $derived(prevPlan ? monthLabel(prevPlan.month) : "");

  let source = $state(untrack(() => initialSource || (prevPlan ? "copy" : "upload")));
  $effect(() => {
    // Default again when the month changes and copy is not possible.
    if (source === "copy" && !prevPlan) untrack(() => (source = "upload"));
  });

  // Upload state
  let fileName = $state("");
  let parsed = $state.raw(null);
  let readError = $state("");
  let includeEnded = $state(false);
  let optSync = $state(true);
  let optHistory = $state(true);
  let optCurrent = $state(true);

  // Run state
  let running = $state(false);
  let step = $state("");
  let runError = $state("");
  let confirming = $state(false);

  const hasCurrentPlan = $derived(plans.some((p) => p.month === thisMonth));
  const offerCurrent = $derived(mode === "start" && source === "upload" && !hasCurrentPlan && targetMonth > thisMonth);

  const known = $derived.by(() => ({
    instructors: new Set((rosterRows?.instructors || []).map((r) => nameKey(r.name))),
    formats: new Set((rosterRows?.formats || []).map((r) => nameKey(r.name))),
  }));
  const newInstructors = $derived(parsed ? parsed.instructors.filter((p) => !known.instructors.has(nameKey(p.name))).length : 0);
  const newFormats = $derived(parsed ? parsed.formats.filter((f) => !known.formats.has(nameKey(f.name))).length : 0);
  const perRoom = $derived.by(() => {
    const out = {};
    for (const r of CLASS_ROOMS) out[r] = 0;
    for (const s of parsed?.slots || []) out[s.room] = (out[s.room] || 0) + 1;
    return out;
  });
  const formatsByRoom = $derived.by(() => {
    const out = {};
    for (const r of CLASS_ROOMS) out[r] = [];
    for (const f of parsed?.formats || []) (out[f.room] ||= []).push(f);
    return out;
  });

  const uploadReady = $derived(!!parsed && parsed.ok);
  const canSubmit = $derived(
    !running && !!targetMonth && (source === "blank" || (source === "copy" && !!prevPlan) || (source === "upload" && uploadReady)),
  );

  const submitLabel = $derived.by(() => {
    if (mode === "refill") {
      if (source === "copy") return `Replace with a copy of ${prevLabel}`;
      if (source === "blank") return `Clear the ${targetLabel} canvas`;
      return `Replace with this upload`;
    }
    if (source === "copy") return `Start ${targetLabel} from ${prevLabel}`;
    if (source === "blank") return `Start ${targetLabel} blank`;
    return `Start ${targetLabel} from this upload`;
  });

  async function handleFile(event) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    readError = "";
    parsed = null;
    fileName = file.name;
    let text = "";
    try {
      text = await file.text();
    } catch {
      readError = "Could not read that file. Try exporting it again.";
      return;
    }
    // The raw text goes in, so a quoted line break stays inside its cell and
    // lines with the wrong number of columns are reported, not dropped.
    const result = parseScheduleUpload(text, { today });
    parsed = result;
    includeEnded = false;
    input.value = "";
  }

  function clearFile() {
    parsed = null;
    fileName = "";
    readError = "";
  }

  function requestSubmit() {
    if (!canSubmit) return;
    if (mode === "refill") confirming = true;
    else run();
  }

  async function run() {
    confirming = false;
    if (!canSubmit) return;
    running = true;
    runError = "";
    const result = {
      month: targetMonth,
      mode,
      source,
      planId: null,
      created: 0,
      skipped: [],
      roster: null,
      history: null,
      historyError: "",
      alsoCurrent: null,
    };

    let slots = null;
    let note = null;
    if (source === "upload") {
      slots = uploadToPlanSlots(parsed, { includeEnded });
      note = `${fileName || "upload"} · ${shortDate(parsed.range.from)} to ${shortDate(parsed.range.to)}`;

      if (optSync) {
        step = "Adding instructors and formats";
        const res = await syncRoster(supabase, uploadToRoster(parsed));
        if (res.error) return stop(res.error);
        result.roster = res.data;
      }

      if (offerCurrent && optCurrent) {
        step = `Saving ${monthLabel(thisMonth)}`;
        const res = await startPlan(supabase, { month: thisMonth, source: "upload", sourceNote: note, slots });
        if (res.error && res.code !== "23505") return stop(res.error);
        if (!res.error) result.alsoCurrent = { month: thisMonth, created: res.data?.slots ?? 0 };
      }
    } else if (source === "copy") {
      note = `Copied from ${prevLabel}`;
    }

    step = mode === "refill" ? `Refilling ${targetLabel}` : `Starting ${targetLabel}`;
    const res =
      mode === "refill"
        ? await refillPlan(supabase, { planId: plan.id, source, sourceNote: note, slots, copyFrom: source === "copy" ? prevPlan?.id : null })
        : await startPlan(supabase, { month: targetMonth, source, sourceNote: note, slots, copyFrom: source === "copy" ? prevPlan?.id : null });
    if (res.error) return stop(res.error);
    result.planId = res.data?.plan_id || plan?.id || null;
    result.created = Number(res.data?.slots) || 0;
    result.skipped = Array.isArray(res.data?.skipped) ? res.data.skipped : [];

    if (source === "upload" && optHistory && parsed.historyRows.length) {
      step = "Adding past sessions to history";
      const hist = await importHistoryRows(supabase, parsed.historyRows);
      result.history = hist.data;
      if (hist.error) result.historyError = hist.error;
    }

    running = false;
    step = "";
    onDone(result);
  }

  function stop(message) {
    running = false;
    step = "";
    runError = message;
  }

  function endedLine(s) {
    return `${slotLabel(s)} · ${s.class_type}, last ran ${shortDate(s.last_date)}`;
  }

  const SOURCES = $derived([
    {
      id: "upload",
      title: "Upload the current schedule",
      text: "A MarianaTek export: Reports, Class Session Utilization Details, as a CSV covering the last few weeks.",
      disabled: false,
    },
    {
      id: "copy",
      title: prevPlan ? `Copy ${prevLabel}` : "Copy the previous month",
      text: prevPlan
        ? `Every class and instructor from ${prevLabel}, ready to change.`
        : `There is no plan before ${targetLabel} to copy.`,
      disabled: !prevPlan,
    },
    {
      id: "blank",
      title: "Start blank",
      text: "An empty week. Add each class by hand.",
      disabled: false,
    },
  ]);
</script>

<div class="space-y-6">
  {#if mode === "refill"}
    <div class="rounded-control border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm leading-6 text-amber-900">
      This replaces all {plural(slotCount, "class", "classes")} on the {targetLabel} canvas, including changes made here.
      {#if answerCount}
        <strong class="mt-1 block font-semibold">
          The {plural(answerCount, "answer")} to the {targetLabel} request form lose every pick, because the classes they picked are replaced. Instructors would need to answer again.
        </strong>
      {/if}
    </div>
  {/if}

  {#if mode === "start" && monthChoices.length > 1}
    <fieldset>
      <legend class="text-sm font-semibold text-ink">Which month?</legend>
      <div class="mt-2 inline-flex flex-wrap gap-1 rounded-control border border-ink/10 bg-ink/[0.04] p-1">
        {#each monthChoices as m (m)}
          <label
            class="relative inline-flex min-h-9 cursor-pointer items-center rounded-[6px] px-3.5 text-sm font-semibold transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent {chosenMonth === m ? 'bg-white text-ink shadow-card' : 'text-ink/65 hover:text-ink'}"
          >
            <input type="radio" class="sr-only" name="month-{uid}" value={m} bind:group={chosenMonth} />
            {monthLabel(m)}{m === thisMonth ? " (now)" : ""}
          </label>
        {/each}
      </div>
    </fieldset>
  {/if}

  <fieldset>
    <legend class="text-sm font-semibold text-ink">
      {mode === "refill" ? "Fill it again from" : `Start ${targetLabel} from`}
    </legend>
    <div class="mt-2 grid gap-2 md:grid-cols-3">
      {#each SOURCES as opt (opt.id)}
        <label
          data-source-option={opt.id}
          class="relative flex cursor-pointer flex-col rounded-card border bg-white px-4 py-3.5 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent
            {opt.disabled ? 'cursor-not-allowed border-ink/8 bg-ink/[0.02]' : source === opt.id ? 'border-accent ring-1 ring-accent' : 'border-ink/12 hover:border-ink/30'}"
        >
          <span class="flex items-start gap-2.5">
            <input
              type="radio"
              class="mt-1 h-4 w-4 shrink-0 accent-[var(--color-accent)]"
              name="source-{uid}"
              value={opt.id}
              disabled={opt.disabled || running}
              bind:group={source}
            />
            <span class="min-w-0">
              <span class="block text-sm font-semibold {opt.disabled ? 'text-ink/55' : 'text-ink'}">
                {opt.title}{#if opt.id === "upload" && mode === "start" && !prevPlan}<span class="ml-1.5 font-normal text-ink/60">Suggested</span>{/if}
              </span>
              <span class="mt-0.5 block text-[13px] leading-5 text-ink/65">{opt.text}</span>
            </span>
          </span>
        </label>
      {/each}
    </div>
  </fieldset>

  {#if source === "upload"}
    <div>
      {#if !parsed}
        <label
          for="upload-{uid}"
          class="flex cursor-pointer flex-col items-center justify-center rounded-card border border-dashed border-ink/20 bg-canvas/70 px-4 py-7 text-center transition-colors hover:border-accent/60 hover:bg-accent-soft/60 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent"
        >
          <FileUp class="h-5 w-5 text-ink/50" aria-hidden="true" />
          <span class="mt-2 text-sm font-semibold text-ink">Choose the CSV file</span>
          <span class="mt-0.5 text-[13px] text-ink/65">Nothing is saved until you start the plan.</span>
          <input
            id="upload-{uid}"
            type="file"
            accept=".csv,text/csv"
            class="sr-only"
            data-schedule-upload
            onchange={handleFile}
          />
        </label>
      {:else}
        <section class="rounded-card border border-ink/10 bg-white" aria-labelledby="upload-summary-{uid}">
          <header class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-ink/8 px-4 py-3">
            <h4 id="upload-summary-{uid}" class="min-w-0 truncate text-sm font-bold text-ink">{fileName}</h4>
            <label class="cursor-pointer rounded text-[13px] font-semibold text-accent-strong underline-offset-2 hover:underline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent">
              Choose another file
              <input type="file" accept=".csv,text/csv" class="sr-only" data-schedule-upload onchange={handleFile} />
            </label>
          </header>

          <div class="space-y-4 px-4 py-4">
            {#if parsed.range}
              <dl class="grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-4">
                <div>
                  <dt class="text-[12.5px] text-ink/65">Sessions</dt>
                  <dd class="mt-0.5 font-semibold tabular-nums">{parsed.sessionCount}</dd>
                  <dd class="text-[12.5px] text-ink/65">{shortDate(parsed.range.from)} to {shortDate(parsed.range.to)}</dd>
                </div>
                <div>
                  <dt class="text-[12.5px] text-ink/65">Weekly classes</dt>
                  <dd class="mt-0.5 font-semibold tabular-nums">{parsed.slots.length}</dd>
                  <dd class="text-[12.5px] text-ink/65">
                    {CLASS_ROOMS.map((r) => `${ROOM_SHORT[r]} ${perRoom[r] || 0}`).join(" · ")}
                  </dd>
                </div>
                <div>
                  <dt class="text-[12.5px] text-ink/65">Instructors</dt>
                  <dd class="mt-0.5 font-semibold tabular-nums">{parsed.instructors.length}</dd>
                  <dd class="text-[12.5px] text-ink/65">{newInstructors === parsed.instructors.length ? "All new" : `${newInstructors} new`}</dd>
                </div>
                <div>
                  <dt class="text-[12.5px] text-ink/65">Formats</dt>
                  <dd class="mt-0.5 font-semibold tabular-nums">{parsed.formats.length}</dd>
                  <dd class="text-[12.5px] text-ink/65">{newFormats === parsed.formats.length ? "All new" : `${newFormats} new`}</dd>
                </div>
              </dl>

              <div class="grid gap-4 border-t border-ink/8 pt-4 sm:grid-cols-2">
                {#each CLASS_ROOMS as r (r)}
                  <div>
                    <h5 class="text-[13px] font-semibold text-ink">{r}</h5>
                    {#if formatsByRoom[r].length}
                      <ul class="mt-1 space-y-0.5 text-[13px] leading-5 text-ink/75">
                        {#each formatsByRoom[r] as f (f.name)}
                          <li>{f.name}</li>
                        {/each}
                      </ul>
                    {:else}
                      <p class="mt-1 text-[13px] text-ink/60">No formats</p>
                    {/if}
                  </div>
                {/each}
              </div>
            {/if}

            {#if parsed.errors.length}
              <ul class="space-y-1 rounded-control border border-amber-200 bg-amber-50 px-3.5 py-2.5">
                {#each parsed.errors as e, i (i)}
                  <li class="flex items-start gap-2 text-[13px] leading-5 text-amber-900">
                    <TriangleAlert class="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
                    {e}
                  </li>
                {/each}
              </ul>
            {/if}

            {#if parsed.ended.length}
              <div class="border-t border-ink/8 pt-4">
                <p class="text-[13px] font-semibold text-ink">Left out because they stopped running</p>
                <ul class="mt-1 space-y-0.5 text-[13px] leading-5 text-ink/75">
                  {#each parsed.ended as s, i (i)}
                    <li>{endedLine(s)}</li>
                  {/each}
                </ul>
                <label class="mt-2 inline-flex min-h-9 cursor-pointer items-center gap-2.5 text-sm">
                  <input type="checkbox" class="h-4 w-4 accent-[var(--color-accent)]" bind:checked={includeEnded} />
                  Include {parsed.ended.length === 1 ? "this one" : "these"} too
                </label>
              </div>
            {/if}
          </div>
        </section>

        {#if parsed.ok}
          <fieldset class="mt-4 space-y-1">
            <legend class="sr-only">Options</legend>
            <label class="flex min-h-9 cursor-pointer items-start gap-2.5 py-1 text-sm leading-5">
              <input type="checkbox" class="mt-0.5 h-4 w-4 shrink-0 accent-[var(--color-accent)]" bind:checked={optSync} />
              <span>
                Add new instructors and formats to the roster, and check off the formats each person already teaches
                <span class="block text-[12.5px] text-ink/65">{plural(newInstructors, "new instructor")} · {plural(newFormats, "new format")}</span>
              </span>
            </label>
            {#if parsed.historyRows.length}
              <label class="flex min-h-9 cursor-pointer items-start gap-2.5 py-1 text-sm leading-5">
                <input type="checkbox" class="mt-0.5 h-4 w-4 shrink-0 accent-[var(--color-accent)]" bind:checked={optHistory} />
                <span>Add past sessions to history ({plural(parsed.historyRows.length, "session")}), for Insights and the Space Calendar</span>
              </label>
            {/if}
            {#if offerCurrent}
              <label class="flex min-h-9 cursor-pointer items-start gap-2.5 py-1 text-sm leading-5">
                <input type="checkbox" class="mt-0.5 h-4 w-4 shrink-0 accent-[var(--color-accent)]" bind:checked={optCurrent} />
                <span>Also save this as {monthLabel(thisMonth)}, the schedule running now</span>
              </label>
            {/if}
          </fieldset>
        {/if}
      {/if}
      {#if readError}
        <Banner tone="error" class="mt-3" message={readError} />
      {/if}
    </div>
  {/if}

  {#if runError}
    <Banner tone="error" message={runError} onDismiss={() => (runError = "")} />
  {/if}

  <div class="flex flex-wrap items-center gap-3">
    <Button variant="primary" loading={running} disabled={!canSubmit} onclick={requestSubmit}>{submitLabel}</Button>
    {#if onCancel}
      <Button variant="ghost" disabled={running} onclick={onCancel}>Cancel</Button>
    {/if}
    {#if source === "upload" && parsed && !running}
      <button type="button" class="rounded text-[13px] font-semibold text-ink/65 underline-offset-2 hover:text-ink hover:underline" onclick={clearFile}>
        Remove the file
      </button>
    {/if}
    {#if running && step}
      <p class="text-sm text-ink/70" role="status">{step}…</p>
    {/if}
  </div>
</div>

<ConfirmDialog
  open={confirming}
  title={`Replace the ${targetLabel} classes?`}
  message={`All ${plural(slotCount, "class", "classes")} on the ${targetLabel} canvas are removed, including changes made here, and the canvas is filled again ${source === "copy" ? `from ${prevLabel}` : source === "blank" ? "with nothing" : "from the upload"}.${answerCount ? ` The ${plural(answerCount, "answer")} to the request form lose their picks.` : ""} This cannot be undone.`}
  confirmLabel="Replace classes"
  tone="danger"
  onConfirm={run}
  onCancel={() => (confirming = false)}
/>
