<!--
  Schedule tab: edit one plan slot (or add one) in a slide-over, with live
  instructor suggestions. Names, notes and formats come from the database:
  text only, never {@html}.
-->
<script>
  import { untrack } from "svelte";
  import { Check, ChevronRight, Lock, Trash2, TriangleAlert } from "@lucide/svelte";
  import SlideOver from "../marketing/SlideOver.svelte";
  import Banner from "../ui/Banner.svelte";
  import Button from "../ui/Button.svelte";
  import ConfirmDialog from "../ui/ConfirmDialog.svelte";
  import { CLASS_ROOMS, DOW_FULL, ROOM_SHORT } from "../../../lib/dashboard/spacesAdmin.js";
  import {
    FORMAT_TO_DECIDE,
    WEEK_ORDER,
    deletePlanSlot,
    describeChange,
    hhmm,
    isFormatToDecide,
    monthLabel,
    nameKey,
    recommendInstructors,
    savePlanSlot,
    slotLabel,
    slotWarnings,
  } from "../../../lib/dashboard/scheduleBuilder.js";
  import { ordinal, recommendWithRequests } from "../../../lib/dashboard/classRequests.js";
  import { plural, time12 } from "./scheduleUi.js";

  let {
    supabase,
    target = null, // { slot } : an existing slot (with id) or a draft { room, day_of_week, start_time }
    plan = null,
    planSlots = [],
    roster = null,
    typeStats = [],
    bookings = [],
    readOnly = false,
    index = null, // buildRequestIndex() when the plan's request form has answers
    onClose = () => {},
    onSaved = () => {},
    onDeleted = () => {},
    onReopen = null,
  } = $props();

  let drawerOpen = $state(false);
  let original = $state.raw(null);
  let form = $state({
    class_type: "",
    day_of_week: 1,
    start_time: "",
    duration_minutes: 60,
    room: CLASS_ROOMS[0],
    notes: "",
    instructor: "",
  });
  let query = $state("");
  let saving = $state(false);
  let deleting = $state(false);
  let confirmingDelete = $state(false);
  let reopening = $state(false);
  let error = $state("");

  $effect(() => {
    const next = target;
    untrack(() => {
      if (next) init(next.slot);
    });
  });

  function init(slot) {
    original = slot?.id ? slot : null;
    form = {
      class_type: slot?.class_type || "",
      day_of_week: Number.isInteger(Number(slot?.day_of_week)) ? Number(slot.day_of_week) : 1,
      start_time: hhmm(slot?.start_time) || "",
      duration_minutes: Number(slot?.duration_minutes) || 60,
      room: slot?.room || CLASS_ROOMS[0],
      notes: slot?.notes || "",
      instructor: slot?.instructor || "",
    };
    query = "";
    error = "";
    confirmingDelete = false;
    saving = false;
    deleting = false;
    drawerOpen = true;
  }

  const isNew = $derived(!original);
  const busy = $derived(saving || deleting || reopening);

  // The slot as it stands in the form, for live warnings and suggestions.
  const draft = $derived({
    ...(original || {}),
    id: original?.id,
    class_type: form.class_type,
    day_of_week: Number(form.day_of_week),
    start_time: hhmm(form.start_time),
    duration_minutes: Number(form.duration_minutes) || 60,
    room: form.room,
    instructor: form.instructor.trim() || null,
    active: true,
  });
  const ready = $derived(!!draft.start_time && !!String(draft.class_type || "").trim());
  const others = $derived(planSlots.filter((s) => !original || s.id !== original.id));
  const warnings = $derived(ready ? slotWarnings(draft, { planSlots: others, roster, bookings, plan }) : []);
  const recs = $derived(
    ready && roster
      ? index
        ? recommendWithRequests({ slot: draft, planSlots: others, roster, typeStats, index })
        : recommendInstructors({ slot: draft, planSlots: others, roster, typeStats })
      : { recommended: [], busy: [], others: [] },
  );
  // Asked for this: only for a saved slot that people could pick.
  const askedList = $derived(index && original?.id && recs.asked ? recs.asked : []);
  const askedKeys = $derived(new Set(askedList.map((a) => nameKey(a.name))));
  const change = $derived(original ? describeChange(original) : null);

  const roomFormats = $derived((roster?.formats || []).filter((f) => f.active !== false && f.room === form.room));
  const otherFormats = $derived((roster?.formats || []).filter((f) => f.active !== false && f.room !== form.room));
  // "Format to decide": a class added before its format was picked. It is
  // not an unknown format; suggestions wait for a real one.
  const undecided = $derived(isFormatToDecide(form.class_type));
  const unknownFormat = $derived(
    !!form.class_type && !undecided && !(roster?.formats || []).some((f) => f.active !== false && nameKey(f.name) === nameKey(form.class_type)),
  );
  const formatLabel = $derived(
    undecided ? "this format" : roster?.formatByName?.get(nameKey(form.class_type))?.name || form.class_type || "this format",
  );
  const hasRoster = $derived((roster?.instructors || []).length > 0);
  const hasFormats = $derived((roster?.formats || []).length > 0);

  const q = $derived(nameKey(query));
  const filter = (list) => (q ? list.filter((r) => nameKey(r.instructor.name).includes(q)) : list);
  const shownAsked = $derived(q ? askedList.filter((a) => nameKey(a.name).includes(q)) : askedList);
  const shownRecommended = $derived(filter(recs.recommended).filter((r) => !askedKeys.has(nameKey(r.instructor.name))));
  const shownBusy = $derived(filter(recs.busy));
  const shownOthers = $derived(filter(recs.others));
  const exactInRoster = $derived(!!q && !!roster?.instructorByName?.get(q));
  const currentKeys = $derived(new Set(String(form.instructor || "").split(",").map(nameKey).filter(Boolean)));

  const title = $derived(isNew ? "New class" : slotLabel(original));
  const eyebrow = $derived(plan ? `${readOnly ? "Final plan" : "Draft plan"} · ${monthLabel(plan.month)}` : "Class");

  function pickFormat(name) {
    form.class_type = name;
    const f = roster?.formatByName?.get(nameKey(name));
    if (f?.duration_minutes) form.duration_minutes = f.duration_minutes;
  }

  function choose(name) {
    form.instructor = name;
    query = "";
  }

  async function save() {
    if (busy || readOnly) return;
    error = "";
    saving = true;
    const payload = {
      id: original?.id,
      day_of_week: Number(form.day_of_week),
      start_time: form.start_time,
      duration_minutes: Number(form.duration_minutes) || 60,
      class_type: form.class_type,
      instructor: form.instructor,
      room: form.room,
      notes: form.notes,
      active: true,
    };
    const res = await savePlanSlot(supabase, plan?.id, payload);
    saving = false;
    if (res.error) {
      error = res.error;
      return;
    }
    const prev = original;
    drawerOpen = false;
    onSaved(res.data, prev);
  }

  async function confirmDelete() {
    if (!original || deleting) return;
    deleting = true;
    error = "";
    const res = await deletePlanSlot(supabase, original.id);
    deleting = false;
    confirmingDelete = false;
    if (res.error) {
      error = res.error;
      return;
    }
    const id = original.id;
    drawerOpen = false;
    onDeleted(id);
  }

  async function reopen() {
    if (!onReopen) return;
    reopening = true;
    error = "";
    const res = await onReopen();
    reopening = false;
    if (res?.error) error = res.error;
  }

  function requestClose() {
    if (busy) return;
    drawerOpen = false;
  }
  function handleClosed() {
    drawerOpen = false;
    onClose();
  }

  const fieldId = (name) => `slot-${name}`;

  const LOAD_REASON = /^Teaches \d+ a week in this plan$|^Not on this plan yet$|^Asked for this, /;
  function askedReason(a) {
    if (!a.person) return "Not on the roster";
    if (a.clash) return `Teaching ${a.clash.class_type} at ${time12(a.clash.start_time)} that day`;
    if (undecided) return a.roomWarning || "Pick a format to see if they are checked off for it";
    if (!a.eligible) return a.person.status !== "active" ? "Not active on the roster" : `Not checked off for ${formatLabel}`;
    return (a.rec?.reasons || []).filter((r) => !LOAD_REASON.test(r)).join(" · ");
  }
</script>

{#snippet recRow(rec, tone)}
  {@const selected = currentKeys.has(nameKey(rec.instructor.name))}
  <li class="flex items-start justify-between gap-3 py-2.5">
    <div class="min-w-0">
      <p class="text-sm font-semibold text-ink">
        {rec.instructor.name}
        <span class="ml-1 font-normal text-ink/60">{rec.load === 0 ? "none yet" : `${rec.load} a week`}</span>
      </p>
      <p class="mt-0.5 line-clamp-2 text-[12.5px] leading-[1.4] {tone === 'busy' ? 'text-red-800' : rec.roomWarning ? 'text-amber-900' : 'text-ink/65'}">
        {rec.reasons.filter((r) => !/^Teaches \d+ a week in this plan$|^Not on this plan yet$/.test(r)).join(" · ")}
      </p>
    </div>
    {#if !readOnly}
      <button
        type="button"
        class="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-control border px-2.5 text-[13px] font-semibold transition-colors {selected
          ? 'border-accent bg-accent text-white'
          : 'border-ink/15 bg-white text-ink hover:border-accent/60 hover:bg-accent-soft'}"
        aria-pressed={selected}
        aria-label={selected ? `${rec.instructor.name} is selected` : `Select ${rec.instructor.name}`}
        onclick={() => choose(rec.instructor.name)}
      >
        {#if selected}<Check class="h-3.5 w-3.5" aria-hidden="true" />Selected{:else}Select{/if}
      </button>
    {/if}
  </li>
{/snippet}

<SlideOver
  open={drawerOpen}
  {title}
  {eyebrow}
  width="min(100vw, 34rem)"
  closeLabel="Close class editor"
  closeDisabled={busy}
  onClose={requestClose}
  onClosed={handleClosed}
>
  {#if target}
    <div class="flex min-h-full flex-col text-ink">
      <div class="flex-1 space-y-6 px-5 py-5">
        {#if readOnly}
          <div class="flex items-start gap-3 rounded-control bg-ink/[0.04] px-3.5 py-3 text-sm">
            <Lock class="mt-0.5 h-4 w-4 shrink-0 text-ink/60" aria-hidden="true" />
            <div class="min-w-0 flex-1">
              <p class="leading-5 text-ink/80">This plan is final. Reopen it to make changes.</p>
              {#if onReopen}
                <Button size="sm" variant="secondary" class="mt-2.5" loading={reopening} onclick={reopen}>Reopen plan</Button>
              {/if}
            </div>
          </div>
        {/if}

        {#if error}
          <Banner tone="error" message={error} onDismiss={() => (error = "")} />
        {/if}

        {#if warnings.length}
          <ul class="space-y-1.5 rounded-control border border-amber-200 bg-amber-50 px-3.5 py-3" aria-label="To check">
            {#each warnings as w, i (i)}
              <li class="flex items-start gap-2 text-[13px] leading-5 text-amber-900">
                <TriangleAlert class="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
                {w.message}
              </li>
            {/each}
          </ul>
        {/if}

        {#if readOnly}
          <dl class="grid grid-cols-[7rem_1fr] gap-x-4 gap-y-2.5 text-sm">
            <dt class="text-ink/60">Class</dt>
            <dd class="font-semibold">{form.class_type}</dd>
            <dt class="text-ink/60">When</dt>
            <dd>{DOW_FULL[form.day_of_week]} {time12(form.start_time)} · {form.duration_minutes} minutes</dd>
            <dt class="text-ink/60">Room</dt>
            <dd>{form.room}</dd>
            <dt class="text-ink/60">Instructor</dt>
            <dd>{form.instructor || "Open"}</dd>
            {#if form.notes}
              <dt class="text-ink/60">Notes</dt>
              <dd class="whitespace-pre-line break-words">{form.notes}</dd>
            {/if}
            {#if change}
              <dt class="text-ink/60">Change</dt>
              <dd class="text-ink/70">{change}</dd>
            {/if}
          </dl>
        {:else}
          <div class="space-y-4">
            <div>
              <label class="block text-sm font-semibold" for={fieldId("format")}>Class format</label>
              {#if hasFormats}
                <select
                  id={fieldId("format")}
                  class="select mt-1.5"
                  value={form.class_type}
                  onchange={(e) => pickFormat(e.currentTarget.value)}
                >
                  {#if !form.class_type}
                    <option value="" disabled>Pick a format</option>
                  {/if}
                  <option value={FORMAT_TO_DECIDE}>{FORMAT_TO_DECIDE}</option>
                  {#if unknownFormat}
                    <option value={form.class_type}>{form.class_type} (not in the formats list)</option>
                  {/if}
                  <optgroup label={`${ROOM_SHORT[form.room] || form.room} formats`}>
                    {#each roomFormats as f (f.id)}
                      <option value={f.name}>{f.name}</option>
                    {/each}
                  </optgroup>
                  {#if otherFormats.length}
                    <optgroup label="Other room's formats">
                      {#each otherFormats as f (f.id)}
                        <option value={f.name}>{f.name}</option>
                      {/each}
                    </optgroup>
                  {/if}
                </select>
              {:else}
                <input
                  id={fieldId("format")}
                  class="input mt-1.5"
                  bind:value={form.class_type}
                  placeholder="Yoga Flow"
                  autocomplete="off"
                />
                <p class="mt-1.5 text-xs text-ink/65">No class formats are saved yet. Type the name as it appears in MarianaTek.</p>
              {/if}
            </div>

            <div class="grid grid-cols-2 gap-3 sm:grid-cols-[1.3fr_1fr_0.8fr]">
              <div class="col-span-2 sm:col-span-1">
                <label class="block text-sm font-semibold" for={fieldId("day")}>Day</label>
                <select id={fieldId("day")} class="select mt-1.5" bind:value={form.day_of_week}>
                  {#each WEEK_ORDER as d (d)}
                    <option value={d}>{DOW_FULL[d]}</option>
                  {/each}
                </select>
              </div>
              <div>
                <label class="block text-sm font-semibold" for={fieldId("time")}>Start time</label>
                <input id={fieldId("time")} type="time" step="300" class="input mt-1.5" bind:value={form.start_time} />
              </div>
              <div>
                <label class="block text-sm font-semibold" for={fieldId("minutes")}>Minutes</label>
                <input
                  id={fieldId("minutes")}
                  type="number"
                  min="15"
                  max="480"
                  step="5"
                  class="input mt-1.5 tabular-nums"
                  bind:value={form.duration_minutes}
                />
              </div>
            </div>

            <div>
              <label class="block text-sm font-semibold" for={fieldId("room")}>Room</label>
              <select id={fieldId("room")} class="select mt-1.5" bind:value={form.room}>
                {#each CLASS_ROOMS as r (r)}
                  <option value={r}>{r}</option>
                {/each}
              </select>
            </div>
          </div>
        {/if}

        {#if !readOnly}
        <section class="border-t border-ink/10 pt-5" aria-labelledby="slot-teacher-title">
          <div class="flex items-baseline justify-between gap-3">
            <h4 id="slot-teacher-title" class="text-base font-bold">Instructor</h4>
            {#if change && !readOnly}
              <p class="text-[12.5px] text-ink/60">{change}</p>
            {/if}
          </div>

          {#if !readOnly}
            <div class="mt-2.5 flex items-center justify-between gap-3 rounded-control border border-ink/10 px-3.5 py-2.5">
              {#if form.instructor.trim()}
                <p class="min-w-0 truncate text-sm"><span class="font-semibold">{form.instructor}</span></p>
                <button
                  type="button"
                  class="shrink-0 rounded text-[13px] font-semibold text-accent-strong underline-offset-2 hover:underline"
                  onclick={() => (form.instructor = "")}
                >
                  Mark open
                </button>
              {:else}
                <p class="text-sm font-semibold text-brand-ink">Open, no instructor yet</p>
              {/if}
            </div>

            {#if !hasRoster}
              <p class="mt-3 text-[13px] leading-5 text-ink/70">
                There are no instructor cards yet. Instructors and the formats each one is checked off for live in the Instructors tab, and an upload fills them in.
              </p>
            {/if}

            <div class="mt-3">
              <label class="sr-only" for={fieldId("who")}>Find an instructor by name</label>
              <input
                id={fieldId("who")}
                type="search"
                class="input"
                placeholder={hasRoster ? "Find an instructor by name" : "Type an instructor's name"}
                autocomplete="off"
                bind:value={query}
              />
              {#if query.trim() && !exactInRoster}
                <button
                  type="button"
                  class="mt-2 inline-flex items-center gap-1 rounded text-[13px] font-semibold text-accent-strong underline-offset-2 hover:underline"
                  onclick={() => choose(query.trim().replace(/\s+/g, " "))}
                >
                  Use “{query.trim()}”{hasRoster ? " (not on the instructor list)" : ""}
                </button>
              {/if}
            </div>
          {:else}
            <p class="mt-2 text-sm">{form.instructor || "Open, no instructor yet"}</p>
          {/if}

          {#if ready && askedList.length}
            <div class="mt-4" data-asked-list>
              <h5 class="text-[13px] font-semibold text-ink">Asked for this <span class="font-normal text-ink/60">({shownAsked.length})</span></h5>
              {#if shownAsked.length}
                <ul class="divide-y divide-ink/[0.07]">
                  {#each shownAsked as a (a.request.id)}
                    {@const selected = currentKeys.has(nameKey(a.name))}
                    {@const fits = !!a.person && a.eligible && !a.clash && !a.roomWarning}
                    <li class="flex items-start justify-between gap-3 py-2.5">
                      <div class="min-w-0">
                        <p class="text-sm font-semibold text-ink">
                          {a.name}
                          <span class="ml-1 font-normal text-ink/65">{ordinal(a.rank)} choice{a.rec ? ` · ${a.rec.load} assigned · teaches ${a.rec.teachesNow} now` : ""}</span>
                        </p>
                        <p class="mt-0.5 line-clamp-2 text-[12.5px] leading-[1.4] {fits ? 'text-ink/65' : 'text-amber-900'}">{askedReason(a)}</p>
                      </div>
                      <button
                        type="button"
                        class="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-control border px-2.5 text-[13px] font-semibold transition-colors {selected
                          ? 'border-accent bg-accent text-white'
                          : 'border-ink/15 bg-white text-ink hover:border-accent/60 hover:bg-accent-soft'}"
                        aria-pressed={selected}
                        aria-label={selected ? `${a.name} is selected` : `Select ${a.name}`}
                        onclick={() => choose(a.name)}
                      >
                        {#if selected}<Check class="h-3.5 w-3.5" aria-hidden="true" />Selected{:else}Select{/if}
                      </button>
                    </li>
                  {/each}
                </ul>
              {:else}
                <p class="mt-1.5 text-[13px] text-ink/65">No one who asked matches that name.</p>
              {/if}
            </div>
          {/if}

          {#if hasRoster && ready && undecided}
            <p class="mt-3 text-[13px] leading-5 text-ink/70" data-pick-format-first>Pick a format first. Suggestions follow the format, so they show once one is picked.</p>
          {:else if hasRoster && ready}
            <div class="mt-4">
              <h5 class="text-[13px] font-semibold text-ink">{askedList.length ? "Also suggested" : "Suggested"} <span class="font-normal text-ink/60">({shownRecommended.length})</span></h5>
              {#if shownRecommended.length}
                <ul class="divide-y divide-ink/[0.07]">
                  {#each shownRecommended as rec (rec.instructor.id)}
                    {@render recRow(rec, "ok")}
                  {/each}
                </ul>
              {:else}
                <p class="mt-1.5 text-[13px] leading-5 text-ink/65">
                  {q ? "No suggested instructor matches that name." : `No one checked off for ${formatLabel} is free at this time.`}
                </p>
              {/if}
            </div>

            <details class="group mt-3 border-t border-ink/[0.07] pt-2" open={!!q && shownBusy.length > 0}>
              <summary class="flex min-h-9 cursor-pointer list-none items-center gap-1.5 text-[13px] font-semibold text-ink/80 [&::-webkit-details-marker]:hidden">
                <ChevronRight class="h-4 w-4 text-ink/50 transition-transform group-open:rotate-90" aria-hidden="true" />
                Teaching at that time <span class="font-normal text-ink/60">({shownBusy.length})</span>
              </summary>
              {#if shownBusy.length}
                <ul class="divide-y divide-ink/[0.07] pl-5">
                  {#each shownBusy as rec (rec.instructor.id)}
                    {@render recRow(rec, "busy")}
                  {/each}
                </ul>
              {:else}
                <p class="pb-1 pl-5 text-[13px] text-ink/60">No one.</p>
              {/if}
            </details>

            <details class="group border-t border-ink/[0.07] pt-2" open={!!q && shownOthers.length > 0}>
              <summary class="flex min-h-9 cursor-pointer list-none items-center gap-1.5 text-[13px] font-semibold text-ink/80 [&::-webkit-details-marker]:hidden">
                <ChevronRight class="h-4 w-4 text-ink/50 transition-transform group-open:rotate-90" aria-hidden="true" />
                Not checked off for {formatLabel} <span class="font-normal text-ink/60">({shownOthers.length})</span>
              </summary>
              {#if shownOthers.length}
                <ul class="divide-y divide-ink/[0.07] pl-5">
                  {#each shownOthers as rec (rec.instructor.id)}
                    {@render recRow(rec, "other")}
                  {/each}
                </ul>
              {:else}
                <p class="pb-1 pl-5 text-[13px] text-ink/60">No one.</p>
              {/if}
            </details>
          {:else if hasRoster && !readOnly}
            <p class="mt-3 text-[13px] text-ink/65">Pick a format and a start time to see suggestions.</p>
          {/if}
        </section>
        {/if}

        {#if !readOnly}
          <div>
            <label class="block text-sm font-semibold" for={fieldId("notes")}>Notes</label>
            <textarea id={fieldId("notes")} class="textarea mt-1.5" rows="2" bind:value={form.notes} placeholder="Only staff see this"></textarea>
          </div>
        {/if}
      </div>

      {#if !readOnly}
        <footer class="sticky bottom-0 flex items-center justify-between gap-3 border-t border-ink/10 bg-white px-5 py-3.5">
          <div>
            {#if !isNew}
              <Button variant="ghost" icon={Trash2} disabled={busy} onclick={() => (confirmingDelete = true)} class="!text-red-700 hover:!bg-red-50">
                Delete
              </Button>
            {/if}
          </div>
          <div class="flex items-center gap-2">
            <Button variant="ghost" disabled={busy} onclick={requestClose}>Cancel</Button>
            <Button variant="primary" loading={saving} disabled={busy} onclick={save}>{isNew ? "Add class" : "Save"}</Button>
          </div>
        </footer>
      {/if}
    </div>
  {/if}
</SlideOver>

<ConfirmDialog
  open={confirmingDelete}
  title="Delete this class?"
  message={original
    ? `${isFormatToDecide(original.class_type) ? "The class" : original.class_type} on ${DOW_FULL[original.day_of_week]} at ${time12(original.start_time)} comes off the ${plan ? monthLabel(plan.month) : ""} plan${original.instructor ? `, and ${original.instructor} is no longer down to teach it` : ""}.`
    : ""}
  confirmLabel="Delete class"
  tone="danger"
  busy={deleting}
  onConfirm={confirmDelete}
  onCancel={() => (confirmingDelete = false)}
/>
