<!--
  Studio Spaces · Class Requests: what came back from a month's request
  form. Who answered and who has not, every answer with its top picks,
  answers from people not on the roster (link them or add them), and the
  way into assigning from them on the Schedule tab.
  Logic and data calls: src/lib/dashboard/classRequests.js.
  Names and notes come from the public form: text only.
-->
<script>
  import { onMount, untrack } from "svelte";
  import { Check, ChevronLeft, ChevronRight, Copy, Trash2, UserPlus } from "@lucide/svelte";
  import Badge from "../ui/Badge.svelte";
  import Banner from "../ui/Banner.svelte";
  import Button from "../ui/Button.svelte";
  import ConfirmDialog from "../ui/ConfirmDialog.svelte";
  import Skeleton from "../ui/Skeleton.svelte";
  import SkeletonCard from "../ui/SkeletonCard.svelte";
  import {
    buildRoster,
    chicagoToday,
    loadPlanSlots,
    loadHistoryRooms,
    loadRosterRows,
    monthLabel,
    roomsFact,
    nameKey,
    saveInstructor,
    shortFormatName,
    slotLabel,
  } from "../../../lib/dashboard/scheduleBuilder.js";
  import {
    answerFacts,
    buildRequestIndex,
    deleteRequest,
    formShareLink,
    isNotSetUp,
    linkRequest,
    loadRequestForm,
    loadRequestForms,
    loadRequests,
    peopleBoard,
    termLabel,
  } from "../../../lib/dashboard/classRequests.js";
  import { formState, formStatusLine } from "./assignUi.js";
  import { copyText } from "./clipboard.js";
  import { plural } from "./scheduleUi.js";

  let {
    supabase,
    dataVersion = 0,
    onChanged = () => {},
    onAssign = () => {}, // (month) => void: Schedule tab, assign mode
    onOpenSchedule = () => {}, // () => void: Schedule tab (to make a form)
    onChooseClasses = () => {}, // (month) => void: Schedule tab with the request form open
    showMonth = null, // { month, n }: open this month (from the Schedule tab)
  } = $props();

  const today = chicagoToday();

  let phase = $state("loading"); // loading | off | error | ready
  let loadError = $state("");
  let forms = $state.raw([]);
  let month = $state(untrack(() => showMonth?.month || ""));
  let rosterRows = $state.raw({ formats: [], instructors: [], links: [] });
  let detail = $state.raw(null); // { formId, requests, picks, slots, slotIds }
  let detailPhase = $state("idle"); // idle | loading | error | ready
  let detailError = $state("");
  let actionError = $state("");
  let flash = $state(""); // short "Copied ..." note
  let removing = $state.raw(null); // an Answer
  let removeBusy = $state(false);
  let linkChoice = $state({}); // request id -> instructor id
  let busyId = $state(null);

  const roster = $derived(buildRoster(rosterRows));
  const form = $derived(forms.find((f) => f.month === month) || null);
  const months = $derived([...forms].map((f) => f.month).sort());
  const at = $derived(months.indexOf(month));
  const active = $derived((detail?.slots || []).filter((s) => s.active !== false));
  const slotById = $derived(new Map(active.map((s) => [s.id, s])));
  const index = $derived(buildRequestIndex({ requests: detail?.requests || [], picks: detail?.picks || [], roster }));
  const board = $derived(peopleBoard({ planSlots: active, roster, index }));
  const answers = $derived(index.answers);
  const activeCount = $derived(roster.instructors.filter((p) => p.status === "active").length);
  const answeredActive = $derived(Math.max(0, activeCount - board.notAnswered.length));
  const unlinked = $derived(index.unlinked);
  const linkOptions = $derived(roster.instructors.filter((p) => p.status === "active"));
  const isDraft = $derived(form?.plan_status !== "final");
  const termFor = (m) => (m ? termLabel(m, forms.find((f) => f.month === m)?.runs_through || null) : "");
  const term = $derived(termFor(month));
  const facts = $derived(new Map(answers.map((a) => [a.request.id, answerFacts({ answer: a, planSlots: active })])));
  const status = $derived(formStatusLine({ form, month, answers: answers.length, notAnswered: board.notAnswered.length, today, offered: detail ? detail.slotIds.length : null }));

  /* ---------------- loading ---------------- */

  let seq = 0;
  async function loadAll({ quiet = false } = {}) {
    const mine = ++seq;
    if (!quiet) phase = "loading";
    loadError = "";
    const [f, r, h] = await Promise.all([loadRequestForms(supabase), loadRosterRows(supabase), loadHistoryRooms(supabase)]);
    if (mine !== seq) return;
    if (isNotSetUp(f.code) || r.code === "42P01" || r.code === "PGRST205") {
      phase = "off";
      return;
    }
    if (f.error || r.error) {
      loadError = f.error || r.error;
      if (!quiet || phase !== "ready") phase = "error";
      return;
    }
    forms = f.data;
    // history: what the room rule reads (null before the rooms update).
    rosterRows = { ...r.data, history: h.data };
    if (!month || !f.data.some((x) => x.month === month)) month = defaultMonth(f.data);
    phase = "ready";
    await loadDetail({ quiet });
  }

  function defaultMonth(list) {
    const open = list.find((x) => formState(x, today) === "open");
    return (open || list[0] || {}).month || "";
  }

  let detailSeq = 0;
  async function loadDetail({ quiet = false } = {}) {
    const mine = ++detailSeq;
    const target = forms.find((f) => f.month === month);
    if (!target) {
      detail = null;
      detailPhase = "idle";
      return;
    }
    if (!quiet || detail?.formId !== target.id) detailPhase = "loading";
    detailError = "";
    const [req, slots, offer] = await Promise.all([
      loadRequests(supabase, target.id),
      loadPlanSlots(supabase, target.plan_id),
      loadRequestForm(supabase, target.plan_id),
    ]);
    if (mine !== detailSeq) return;
    const error = req.error || slots.error || offer.error;
    if (error) {
      detailError = error;
      detailPhase = "error";
      return;
    }
    detail = {
      formId: target.id,
      requests: req.data.requests,
      picks: req.data.picks,
      slots: slots.data,
      slotIds: offer.data?.slotIds || [],
    };
    detailPhase = "ready";
  }

  onMount(() => loadAll());

  let seenVersion = untrack(() => dataVersion);
  $effect(() => {
    const v = dataVersion;
    untrack(() => {
      if (v === seenVersion) return;
      seenVersion = v;
      loadAll({ quiet: true });
    });
  });

  let seenShow = untrack(() => showMonth?.n ?? 0);
  $effect(() => {
    const req = showMonth;
    untrack(() => {
      if (!req || req.n === seenShow) return;
      seenShow = req.n;
      if (req.month && forms.some((f) => f.month === req.month) && req.month !== month) goMonth(req.month);
      else loadAll({ quiet: true });
    });
  });

  function goMonth(m) {
    if (!m || m === month) return;
    month = m;
    actionError = "";
    linkChoice = {};
    loadDetail();
  }

  /* ---------------- actions ---------------- */

  let flashTimer = null;
  function say(text) {
    flash = text;
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => (flash = ""), 3000);
  }

  async function copy(text, done) {
    const ok = await copyText(text);
    say(ok ? done : "Could not copy. Try again, or select the text and copy it.");
  }
  function copyNames() {
    const list = board.notAnswered.map((p) => p.name);
    copy(list.join(", "), `Copied ${plural(list.length, "name")}.`);
  }
  function copyLink() {
    copy(formShareLink(month, window.location.origin), "Copied the link.");
  }

  async function link(answer) {
    const id = linkChoice[answer.request.id];
    if (!id) return;
    busyId = answer.request.id;
    actionError = "";
    const res = await linkRequest(supabase, answer.request.id, id);
    busyId = null;
    if (res.error) {
      actionError = res.error;
      return;
    }
    const who = roster.instructorById.get(id)?.name || "them";
    say(`${answer.request.name}'s answer now counts for ${who}.`);
    await loadDetail({ quiet: true });
    onChanged();
  }

  async function addToRoster(answer) {
    busyId = answer.request.id;
    actionError = "";
    const res = await saveInstructor(supabase, {
      name: answer.request.name,
      email: answer.request.email || null,
      status: "active",
    });
    if (res.error) {
      busyId = null;
      actionError = res.error;
      return;
    }
    const l = await linkRequest(supabase, answer.request.id, res.data.id);
    busyId = null;
    if (l.error) {
      actionError = l.error;
    } else {
      say(`${res.data.name} is on the roster. Check off their formats in the Instructors tab.`);
    }
    await loadAll({ quiet: true });
    onChanged();
  }

  async function confirmRemove() {
    if (!removing) return;
    removeBusy = true;
    const res = await deleteRequest(supabase, removing.request.id);
    removeBusy = false;
    if (res.error) {
      actionError = res.error;
      removing = null;
      return;
    }
    say(`Removed ${removing.name}'s answer.`);
    removing = null;
    await loadDetail({ quiet: true });
    onChanged();
  }

  function topThree(answer) {
    return answer.picks
      .filter((p) => slotById.has(p.slot_id))
      .slice(0, 3)
      .map((p) => ({ rank: p.rank, slot: slotById.get(p.slot_id) }));
  }
  function pickCount(answer) {
    return answer.picks.filter((p) => slotById.has(p.slot_id)).length;
  }
  function suggestFor() {
    // No guessing: a first name alone can point at the wrong person.
    return null;
  }
</script>

<div class="space-y-5">
  {#if phase === "loading"}
    <div class="space-y-3" aria-busy="true" aria-label="Loading class requests">
      <Skeleton variant="text" class="h-8 w-64" />
      <Skeleton variant="text" class="w-96 max-w-full" />
      <SkeletonCard lines={8} class="min-h-72" />
    </div>
  {:else if phase === "off"}
    <p class="rounded-card border border-ink/8 bg-white px-4 py-3.5 text-sm text-ink/75 shadow-card">
      Class requests are not set up on this site yet. Ask whoever looks after the website to turn them on.
    </p>
  {:else if phase === "error"}
    <Banner tone="error" message={loadError} onRetry={() => loadAll()} />
  {:else if !forms.length}
    <section class="rounded-card border border-ink/8 bg-white p-5 shadow-card md:p-7" aria-labelledby="requests-empty-title">
      <h3 id="requests-empty-title" class="text-xl font-bold text-ink">No request forms yet</h3>
      <p class="mt-1.5 max-w-2xl text-sm leading-6 text-ink/70">
        A request form asks instructors which classes they want to teach in a month, in order. Make one from the Schedule tab: open the month, then use <span class="font-semibold text-ink">Request form</span> above the timetable. The answers show up here.
      </p>
      <Button variant="dark" class="mt-5" onclick={onOpenSchedule}>Go to the Schedule tab</Button>
    </section>
  {:else}
    <!-- Header -->
    <div class="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
      <div class="min-w-0">
        <div class="flex items-center gap-1.5">
          <Button
            variant="ghost"
            size="sm"
            iconOnly
            icon={ChevronLeft}
            label={at > 0 ? `Previous form, ${termFor(months[at - 1])}` : "No earlier form"}
            disabled={at <= 0}
            onclick={() => goMonth(months[at - 1])}
          />
          <h3 class="min-w-[11.5rem] text-center text-2xl font-bold tabular-nums text-ink" aria-live="polite">{term}</h3>
          <Button
            variant="ghost"
            size="sm"
            iconOnly
            icon={ChevronRight}
            label={at < months.length - 1 ? `Next form, ${termFor(months[at + 1])}` : "No later form"}
            disabled={at >= months.length - 1}
            onclick={() => goMonth(months[at + 1])}
          />
          <span class="ml-2">
            {#if form}
              <Badge tone={formState(form, today) === "open" ? "teal" : "neutral"} size="xs">{formState(form, today) === "open" ? "Open" : "Closed"}</Badge>
            {/if}
          </span>
        </div>
        <p class="mt-1 pl-1 text-sm tabular-nums text-ink/70" data-requests-status>{detailPhase === "ready" ? status : " "}</p>
      </div>
      {#if detailPhase === "ready"}
        <div class="flex shrink-0 flex-wrap items-center gap-2">
          {#if answers.length && isDraft}
            <Button variant="dark" onclick={() => onAssign(month)}>Assign from requests</Button>
          {/if}
          {#if formState(form, today) === "open"}
            <Button variant="secondary" icon={Copy} onclick={copyLink}>Copy link</Button>
          {/if}
        </div>
      {/if}
    </div>

    {#if flash}
      <p class="flex items-center gap-2 text-sm text-ink/80" role="status"><Check class="h-4 w-4 text-accent" aria-hidden="true" />{flash}</p>
    {/if}
    {#if actionError}
      <Banner tone="error" message={actionError} onDismiss={() => (actionError = "")} />
    {/if}

    {#if detailPhase === "loading"}
      <SkeletonCard lines={8} class="min-h-72" />
    {:else if detailPhase === "error"}
      <Banner tone="error" message={detailError} onRetry={() => loadDetail()} />
    {:else if detailPhase === "ready"}
      {#if !isDraft && answers.length}
        <p class="text-[13px] text-ink/70">The {monthLabel(month)} plan is final. Reopen it on the Schedule tab to assign from these answers.</p>
      {/if}
      {#if isDraft && detail.slotIds.length === 0}
        <section class="flex flex-col gap-3 rounded-card border border-ink/8 bg-white px-4 py-3 shadow-card sm:flex-row sm:items-center sm:justify-between md:px-5" aria-label="Classes offered" data-no-offer>
          <p class="text-sm leading-5 text-amber-900">The form offers no classes right now, so instructors see that nothing is open. Choose which classes to offer.</p>
          <Button variant="dark" class="shrink-0" onclick={() => onChooseClasses(month)}>Choose classes</Button>
        </section>
      {/if}

      <!-- Who answered -->
      <section class="rounded-card border border-ink/8 bg-white px-4 py-4 shadow-card md:px-5" aria-labelledby="who-answered-title">
        <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h4 id="who-answered-title" class="text-base font-bold text-ink">
            {answeredActive} of {plural(activeCount, "active instructor")} answered
          </h4>
          {#if unlinked.length}
            <p class="text-[13px] text-ink/70">Plus {plural(unlinked.length, "answer")} from people not on the roster</p>
          {/if}
        </div>
        {#if board.notAnswered.length}
          <div class="mt-3 border-t border-ink/8 pt-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <p class="text-[13px] font-semibold text-ink/80">Has not answered ({board.notAnswered.length})</p>
              <Button variant="ghost" size="sm" icon={Copy} onclick={copyNames}>Copy names</Button>
            </div>
            <p class="mt-1 text-[13px] leading-6 text-ink/75" data-not-answered>{board.notAnswered.map((p) => p.name).join(", ")}</p>
          </div>
        {:else if activeCount}
          <p class="mt-2 text-[13px] text-ink/70">Everyone active on the roster has answered.</p>
        {/if}
      </section>

      <!-- Not on the roster -->
      {#if unlinked.length}
        <section class="rounded-card border border-amber-200 bg-white shadow-card" aria-labelledby="unlinked-title">
          <div class="px-4 pt-4 md:px-5">
            <h4 id="unlinked-title" class="text-base font-bold text-ink">Not on the roster ({unlinked.length})</h4>
            <p class="mt-0.5 text-[13px] leading-5 text-ink/70">
              These names match nobody on the instructor list. Link each one to the right person, or add them, so their picks count when you assign.
            </p>
          </div>
          <ul class="mt-2 divide-y divide-ink/[0.07]">
            {#each unlinked as a (a.request.id)}
              {@const suggestion = suggestFor(a)}
              <li class="flex flex-col gap-2.5 px-4 py-3 md:flex-row md:items-center md:justify-between md:px-5" data-unlinked={a.request.id}>
                <div class="min-w-0">
                  <p class="text-sm font-semibold text-ink">{a.request.name}</p>
                </div>
                <div class="flex flex-wrap items-center gap-2 md:flex-nowrap">
                  <label class="sr-only" for={`link-${a.request.id}`}>Link {a.request.name} to someone on the roster</label>
                  <select
                    id={`link-${a.request.id}`}
                    class="select !min-h-9 !w-56 max-w-full text-[13px]"
                    value={linkChoice[a.request.id] ?? suggestion?.id ?? ""}
                    onchange={(e) => (linkChoice = { ...linkChoice, [a.request.id]: e.currentTarget.value })}
                  >
                    <option value="">Pick someone…</option>
                    {#each linkOptions as p (p.id)}
                      <option value={p.id}>{p.name}</option>
                    {/each}
                  </select>
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={busyId === a.request.id}
                    disabled={!!busyId || !(linkChoice[a.request.id] ?? suggestion?.id)}
                    onclick={() => {
                      if (!linkChoice[a.request.id] && suggestion) linkChoice = { ...linkChoice, [a.request.id]: suggestion.id };
                      link(a);
                    }}
                  >
                    Link
                  </Button>
                  <span class="text-[12.5px] text-ink/60" aria-hidden="true">or</span>
                  <Button size="sm" variant="secondary" icon={UserPlus} disabled={!!busyId} onclick={() => addToRoster(a)}>Add to roster</Button>
                </div>
              </li>
            {/each}
          </ul>
        </section>
      {/if}

      <!-- Answers -->
      {#if !answers.length}
        <section class="rounded-card border border-ink/8 bg-white px-4 py-6 shadow-card md:px-5" aria-label="Answers">
          <p class="text-sm font-semibold text-ink">No answers yet.</p>
          <p class="mt-1 max-w-xl text-[13px] leading-5 text-ink/70">
            {formState(form, today) === "open"
              ? "Send the link to the team chat. Answers show up here as instructors send them."
              : "The form is closed. Reopen it from Request form on the Schedule tab to take answers."}
          </p>
        </section>
      {:else}
        <section class="rounded-card border border-ink/8 bg-white shadow-card" aria-labelledby="answers-title">
          <h4 id="answers-title" class="px-4 pb-2 pt-4 text-base font-bold text-ink md:px-5">Answers ({answers.length})</h4>

          <!-- md and up: a table -->
          <div class="thin-scroll hidden overflow-x-auto md:block">
            <table class="w-full min-w-[58rem] border-collapse text-sm">
              <thead>
                <tr class="border-y border-ink/8 bg-ink/[0.02] text-left text-[12px] font-semibold text-ink/70">
                  <th scope="col" class="px-5 py-2">Name</th>
                  <th scope="col" class="px-3 py-2 text-right">Teaches now</th>
                  <th scope="col" class="px-3 py-2 text-right">Picked</th>
                  <th scope="col" class="px-3 py-2 text-right">Weekly max</th>
                  <th scope="col" class="px-3 py-2">Rooms</th>
                  <th scope="col" class="px-3 py-2">Top three</th>
                  <th scope="col" class="px-3 py-2">Note</th>
                  <th scope="col" class="px-3 py-2">Roster</th>
                  {#if isDraft}<th scope="col" class="px-3 py-2"><span class="sr-only">Remove</span></th>{/if}
                </tr>
              </thead>
              <tbody>
                {#each answers as a (a.request.id)}
                  {@const f = facts.get(a.request.id)}
                  <tr class="border-b border-ink/[0.06] align-top last:border-b-0" data-answer={a.request.id}>
                    <td class="px-5 py-2.5">
                      <p class="font-semibold text-ink">{a.name}</p>
                      {#if f?.overlapLine}<p class="mt-0.5 text-[12.5px] leading-4 text-ink/65" data-answer-overlap>{f.overlapLine}</p>{/if}
                    </td>
                    <td class="whitespace-nowrap px-3 py-2.5 text-right tabular-nums text-ink/85">{f?.teachesNow ?? 0}</td>
                    <td class="px-3 py-2.5 text-right tabular-nums text-ink/85">{f?.picked ?? pickCount(a)}</td>
                    <td class="whitespace-nowrap px-3 py-2.5 text-right tabular-nums text-ink/85">{f?.weeklyMax ?? ""}</td>
                    <td class="whitespace-nowrap px-3 py-2.5 text-[12.5px] {a.person && !a.person.rooms?.length ? 'text-amber-900' : 'text-ink/75'}" data-answer-rooms>{a.person ? roomsFact(a.person.rooms) : ""}</td>
                    <td class="px-3 py-2.5">
                      <ol class="space-y-0.5 text-[12.5px] leading-4">
                        {#each topThree(a) as t (t.slot.id)}
                          <li class="flex gap-1.5">
                            <span class="w-3 shrink-0 text-right font-semibold tabular-nums text-ink/65">{t.rank}</span>
                            <span class="min-w-0"><span class="tabular-nums text-ink">{slotLabel(t.slot)}</span> <span class="text-ink/65">{shortFormatName(t.slot.class_type, roster)}</span></span>
                          </li>
                        {:else}
                          <li class="text-ink/65">None left on the plan</li>
                        {/each}
                      </ol>
                    </td>
                    <td class="max-w-[16rem] px-3 py-2.5 text-[12.5px] leading-[1.45] text-ink/75">
                      <span class="line-clamp-3 whitespace-pre-line break-words" title={a.request.notes || ""}>{a.request.notes || ""}</span>
                    </td>
                    <td class="whitespace-nowrap px-3 py-2.5 text-[12.5px] {a.person ? 'text-ink/75' : 'font-semibold text-amber-900'}">
                      {a.person ? "On the roster" : "Not on the roster"}
                    </td>
                    {#if isDraft}
                      <td class="px-3 py-2 text-right">
                        <Button variant="ghost" size="sm" iconOnly icon={Trash2} label={`Remove ${a.name}'s answer`} onclick={() => (removing = a)} />
                      </td>
                    {/if}
                  </tr>
                {/each}
              </tbody>
            </table>
          </div>

          <!-- Phones: a list -->
          <ul class="divide-y divide-ink/[0.07] border-t border-ink/8 md:hidden">
            {#each answers as a (a.request.id)}
              {@const f = facts.get(a.request.id)}
              <li class="px-4 py-3">
                <div class="flex items-start justify-between gap-3">
                  <div class="min-w-0">
                    <p class="text-sm font-semibold text-ink">{a.name}</p>
                    <p class="text-[12.5px] tabular-nums text-ink/70">
                      Teaches {f?.teachesNow ?? 0} now · picked {f?.picked ?? pickCount(a)}{f?.weeklyMax ? ` · weekly max ${f.weeklyMax}` : ""}{a.person ? ` · Rooms: ${roomsFact(a.person.rooms)}` : " · Not on the roster"}
                    </p>
                    {#if f?.overlapLine}<p class="text-[12.5px] leading-4 text-ink/65">{f.overlapLine}</p>{/if}
                  </div>
                  {#if isDraft}
                    <Button variant="ghost" size="sm" iconOnly icon={Trash2} label={`Remove ${a.name}'s answer`} onclick={() => (removing = a)} />
                  {/if}
                </div>
                <ol class="mt-1.5 space-y-0.5 text-[12.5px] leading-4">
                  {#each topThree(a) as t (t.slot.id)}
                    <li class="flex gap-1.5">
                      <span class="w-3 shrink-0 text-right font-semibold tabular-nums text-ink/65">{t.rank}</span>
                      <span class="min-w-0"><span class="tabular-nums text-ink">{slotLabel(t.slot)}</span> <span class="text-ink/65">{shortFormatName(t.slot.class_type, roster)}</span></span>
                    </li>
                  {/each}
                </ol>
                {#if a.request.notes}
                  <p class="mt-1.5 whitespace-pre-line break-words text-[12.5px] leading-5 text-ink/75">{a.request.notes}</p>
                {/if}
              </li>
            {/each}
          </ul>
        </section>
      {/if}
    {/if}
  {/if}
</div>

<ConfirmDialog
  open={!!removing}
  title="Remove this answer?"
  message={removing
    ? `${removing.name}'s ${term} answer (${plural(removing.picks.length, "pick")}) is deleted. They can send the form again while it is open.`
    : ""}
  confirmLabel="Remove answer"
  tone="danger"
  busy={removeBusy}
  onConfirm={confirmRemove}
  onCancel={() => (removing = null)}
/>
