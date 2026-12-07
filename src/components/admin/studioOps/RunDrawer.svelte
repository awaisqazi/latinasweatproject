<!--
  Shift Checklists: one submitted (or unfinished) checklist in a slide-over.
  Names, notes and task text come from the public or the manual: text only,
  never {@html}.
-->
<script>
  import { untrack } from "svelte";
  import { Trash2 } from "@lucide/svelte";
  import SlideOver from "../marketing/SlideOver.svelte";
  import Banner from "../ui/Banner.svelte";
  import Button from "../ui/Button.svelte";
  import ConfirmDialog from "../ui/ConfirmDialog.svelte";
  import SkeletonCard from "../ui/SkeletonCard.svelte";
  import { plain } from "../../../lib/opsManual/text.js";
  import {
    coordinatorText,
    deleteRun,
    doneLine,
    formatDateTime,
    formatDay,
    groupSnapshot,
    hasText,
    isLinked,
    loadAssignments,
    loadManual,
    loadSnapshot,
    onlyNotDone,
    runStatus,
    shiftLabel,
    sourceText,
    tickedCount,
    tickedSoFar,
    whenLabel,
  } from "../../../lib/dashboard/studioOps.js";
  import { formatTime as formatClockTime } from "../../../lib/opsManual/schema.js";

  let { supabase, run = null, today = "", onClose = () => {}, onDeleted = () => {} } = $props();

  let shown = $state.raw(null);
  let drawerOpen = $state(false);
  let snapshot = $state.raw(null);
  let assigned = $state.raw(null);
  let snapshotPhase = $state("idle"); // idle | loading | error | ready
  let snapshotError = $state("");
  let notDoneOnly = $state(false);
  let soFar = $state.raw([]); // a run not signed off yet: [{ key, text, at }], oldest tick first
  let confirming = $state(false);
  let deleting = $state(false);
  let deleteError = $state("");

  const status = $derived(shown ? runStatus(shown) : "");
  const grouped = $derived(groupSnapshot(snapshot));
  const visible = $derived(notDoneOnly ? onlyNotDone(grouped) : grouped);
  const doneTotal = $derived(grouped.reduce((n, p) => n + p.done, 0));
  const taskTotal = $derived(grouped.reduce((n, p) => n + p.total, 0));
  const ticked = $derived(shown ? tickedCount(shown.ticks) : 0);
  const name = $derived(shown ? coordinatorText(shown) : "");
  const assignedRows = $derived(Array.isArray(assigned) ? assigned.filter((a) => a && typeof a === "object") : []);
  const assignedDone = $derived(assignedRows.filter((a) => a.done_at).length);
  const assignedLeft = $derived(assignedRows.length - assignedDone);

  $effect(() => {
    const next = run;
    untrack(() => {
      if (next?.id && next.id !== shown?.id) openFor(next);
    });
  });

  let seq = 0;
  function openFor(next) {
    shown = next;
    snapshot = null;
    assigned = null;
    snapshotError = "";
    notDoneOnly = false;
    confirming = false;
    deleteError = "";
    drawerOpen = true;
    soFar = [];
    if (next.submitted_at) fetchSnapshot();
    else {
      snapshotPhase = "idle";
      fetchSoFar();
    }
  }

  /**
   * A run still open has no saved task list: name its ticks from the manual
   * and that day's assigned tasks. When either cannot be read the count line
   * stands alone.
   */
  async function fetchSoFar() {
    if (!shown || !tickedCount(shown.ticks)) return;
    const id = shown.id;
    const slug = shown.slug || undefined;
    const mine = ++seq;
    const [m, a] = await Promise.all([
      loadManual(supabase, slug),
      shown.shift_date ? loadAssignments(supabase, { slug, from: shown.shift_date, to: shown.shift_date }) : { days: {} },
    ]);
    if (mine !== seq || shown?.id !== id || m.error || !m.content) return;
    soFar = tickedSoFar(shown.ticks, m.content, a.days?.[shown.shift_date] || []);
  }

  async function fetchSnapshot() {
    if (!shown) return;
    const id = shown.id;
    const mine = ++seq;
    snapshotPhase = "loading";
    snapshotError = "";
    const res = await loadSnapshot(supabase, id);
    if (mine !== seq || shown?.id !== id) return;
    if (res.error) {
      snapshotError = res.error;
      snapshotPhase = "error";
      return;
    }
    snapshot = res.snapshot;
    assigned = res.assigned;
    snapshotPhase = "ready";
  }

  function requestClose() {
    if (deleting) return;
    drawerOpen = false;
  }

  function handleClosed() {
    drawerOpen = false;
    shown = null;
    snapshot = null;
    assigned = null;
    soFar = [];
    seq++;
    onClose();
  }

  async function confirmDelete() {
    if (!shown || deleting) return;
    deleting = true;
    deleteError = "";
    const id = shown.id;
    const res = await deleteRun(supabase, id);
    deleting = false;
    confirming = false;
    if (res.error) {
      deleteError = res.error;
      return;
    }
    drawerOpen = false;
    onDeleted(id);
  }

  const timeOrDash = (value) => (value ? formatDateTime(value, today) : "");
</script>

<SlideOver
  open={drawerOpen}
  title={shown ? name || "Checklist" : ""}
  eyebrow={shown ? `Shift checklist · ${formatDay(shown.shift_date, today)}` : "Shift checklist"}
  closeLabel="Close checklist"
  closeDisabled={deleting}
  onClose={requestClose}
  onClosed={handleClosed}
>
  {#if shown}
    <div class="space-y-6 px-5 py-5 text-ink">
      <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
        <dt class="text-ink/60">Coordinator</dt>
        <dd class="font-semibold">{name}</dd>
        {#if isLinked(shown) && hasText(shown.coordinator_name) && shown.coordinator_name.trim() !== name}
          <dt class="text-ink/60">On the checklist</dt>
          <dd>{shown.coordinator_name}</dd>
        {/if}
        <dt class="text-ink/60">Date</dt>
        <dd>{formatDay(shown.shift_date, today)}</dd>
        <dt class="text-ink/60">Shift</dt>
        <dd>{shiftLabel(shown.parts)}</dd>
        <dt class="text-ink/60">Started</dt>
        <dd>{timeOrDash(shown.started_at) || "Unknown"}</dd>
        <dt class="text-ink/60">Submitted</dt>
        <dd>
          {#if shown.submitted_at}
            {timeOrDash(shown.submitted_at)}
          {:else if status === "in-progress"}
            Not yet (still in progress)
          {:else}
            Not submitted
          {/if}
        </dd>
        <dt class="text-ink/60">From</dt>
        <dd>{sourceText(shown)}{#if isLinked(shown)}, linked to the time clock{/if}</dd>
      </dl>

      <section aria-labelledby="rd-assigned">
        <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h4 id="rd-assigned" class="text-base font-bold">Assigned tasks</h4>
          {#if shown.submitted_at && snapshotPhase === "ready" && assignedRows.length}
            <p class="text-sm tabular-nums text-ink/70">{assignedDone} of {assignedRows.length} done</p>
          {/if}
        </div>
        {#if !shown.submitted_at}
          <p class="mt-1 text-sm leading-6 text-ink/70">Assigned tasks are recorded when the coordinator signs off.</p>
        {:else if snapshotPhase === "loading"}
          <SkeletonCard lines={3} class="mt-2" />
        {:else if snapshotPhase === "ready"}
          {#if !assignedRows.length}
            <p class="mt-1 text-sm leading-6 text-ink/70">No tasks were assigned for this shift.</p>
          {:else}
            <ul class="mt-2 divide-y divide-ink/8">
              {#each assignedRows as task, i (task.key || i)}
                {@const facts = [formatClockTime(task.time), whenLabel(task.when), task.employee_id ? `For ${name}` : ""].filter(Boolean).join(" · ")}
                <li class="flex items-start justify-between gap-3 py-2 text-sm leading-5">
                  <span class="min-w-0 break-words">
                    <span class="block text-ink">{plain(task.text || "")}{#if facts}{" "}<span class="text-xs text-ink/60">· {facts}</span>{/if}</span>
                    {#if hasText(task.note)}
                      <span class="mt-0.5 block text-xs text-ink/60">Note from the chair: {task.note}</span>
                    {/if}
                  </span>
                  <span class="shrink-0 text-right text-xs tabular-nums {task.done_at ? 'text-ink/60' : 'font-semibold text-red-700'}">
                    {task.done_at ? `Done ${doneLine(task, shown.shift_date)}` : "Not done"}
                  </span>
                </li>
              {/each}
            </ul>
          {/if}
        {/if}
      </section>

      {#if hasText(shown.skip_note) || (snapshotPhase === "ready" && assignedLeft > 0)}
        <section aria-labelledby="rd-skip">
          <h4 id="rd-skip" class="text-sm font-bold">Why some were left</h4>
          {#if hasText(shown.skip_note)}
            <p class="mt-1 whitespace-pre-line break-words text-sm leading-6 text-ink/85">{shown.skip_note}</p>
          {:else}
            <p class="mt-1 text-sm text-ink/55">No note was left.</p>
          {/if}
        </section>
      {/if}

      <div class="space-y-4">
        <div>
          <h4 class="text-sm font-bold">Note for staff</h4>
          {#if hasText(shown.staff_note)}
            <p class="mt-1 whitespace-pre-line break-words text-sm leading-6 text-ink/85">{shown.staff_note}</p>
          {:else}
            <p class="mt-1 text-sm text-ink/55">None</p>
          {/if}
        </div>
        <div>
          <h4 class="text-sm font-bold">Note for the next coordinator</h4>
          {#if hasText(shown.handoff_note)}
            <p class="mt-1 whitespace-pre-line break-words text-sm leading-6 text-ink/85">{shown.handoff_note}</p>
          {:else}
            <p class="mt-1 text-sm text-ink/55">None</p>
          {/if}
        </div>
      </div>

      <div class="border-t border-ink/10 pt-5">
        {#if !shown.submitted_at}
          <p class="text-sm leading-6 text-ink/80">
            {status === "in-progress" ? "This checklist has not been submitted yet." : "This checklist was not submitted."}
            {ticked === 1 ? "1 box was ticked so far." : `${ticked} boxes were ticked so far.`}
          </p>
          {#if soFar.length}
            <h4 class="mt-4 text-sm font-bold">Ticked so far</h4>
            <ul class="mt-1.5 space-y-1.5">
              {#each soFar as t (t.key)}
                <li class="flex items-start justify-between gap-3 text-sm leading-5">
                  <span class="min-w-0 break-words text-ink/80">{t.text ? plain(t.text) : "A task no longer on the list"}</span>
                  <span class="shrink-0 text-right text-xs tabular-nums text-ink/60">{t.at ? doneLine({ done_at: t.at }, shown.shift_date) : ""}</span>
                </li>
              {/each}
            </ul>
          {/if}
        {:else if snapshotPhase === "loading"}
          <SkeletonCard lines={5} />
        {:else if snapshotPhase === "error"}
          <Banner tone="error" message={snapshotError} onRetry={fetchSnapshot} />
        {:else if !grouped.length}
          <p class="text-sm leading-6 text-ink/80">No task list was saved with this checklist.</p>
        {:else}
          <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
            <h4 class="text-base font-bold">Tasks</h4>
            <p class="text-sm tabular-nums text-ink/70">{doneTotal} of {taskTotal} done</p>
          </div>
          <label class="mt-3 flex min-h-10 cursor-pointer items-center gap-2.5 text-sm">
            <input type="checkbox" class="h-4 w-4 accent-[var(--color-accent)]" bind:checked={notDoneOnly} />
            Show only what was not done
          </label>

          {#if !visible.length}
            <p class="mt-4 text-sm text-ink/70">Everything was done.</p>
          {/if}

          {#each visible as part (part.part)}
            <section class="mt-5">
              <div class="flex items-baseline justify-between gap-3 border-b border-ink/10 pb-1.5">
                <h5 class="text-sm font-bold uppercase tracking-wide">{part.label}</h5>
                <span class="shrink-0 text-xs tabular-nums text-ink/60">{part.done} of {part.total}</span>
              </div>
              {#each part.groups as g (g.id)}
                <div class="mt-3">
                  <div class="flex items-baseline justify-between gap-3">
                    <h6 class="text-sm font-semibold text-ink/85">{g.title}</h6>
                    <span class="shrink-0 text-xs tabular-nums text-ink/55">{g.done} of {g.total}</span>
                  </div>
                  <ul class="mt-1.5 space-y-1.5">
                    {#each g.tasks as task, i (task.task_id || i)}
                      <li class="flex items-start justify-between gap-3 text-sm leading-5">
                        <span class="min-w-0 break-words {task.done ? 'text-ink/80' : 'text-ink'}">
                          {task.text}{#if task.lead}{" "}<span class="text-ink/65">(lead)</span>{/if}
                        </span>
                        <span class="shrink-0 text-right text-xs tabular-nums {task.done ? 'text-ink/60' : 'font-semibold text-red-700'}">
                          {doneLine(task, shown.shift_date)}
                        </span>
                      </li>
                    {/each}
                  </ul>
                </div>
              {/each}
            </section>
          {/each}
        {/if}
      </div>

      <div class="border-t border-ink/10 pt-5">
        {#if deleteError}
          <Banner tone="error" message={deleteError} class="mb-3" onDismiss={() => (deleteError = "")} />
        {/if}
        <Button variant="danger" icon={Trash2} disabled={deleting} onclick={() => (confirming = true)}>
          Delete checklist
        </Button>
      </div>
    </div>
  {/if}
</SlideOver>

<ConfirmDialog
  open={confirming}
  title="Delete this checklist?"
  message={shown
    ? `Delete ${name}'s checklist for ${formatDay(shown.shift_date, today)}, with its notes and ticks? This cannot be undone.`
    : ""}
  confirmLabel="Delete checklist"
  cancelLabel="Cancel"
  tone="danger"
  busy={deleting}
  onConfirm={confirmDelete}
  onCancel={() => (confirming = false)}
/>
