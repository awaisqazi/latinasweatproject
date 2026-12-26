<!--
  Compliance: one to-do in a slide-over, or a new one. Opens to read (why,
  steps, cost, what we found, how sure, source), then the questions it waits
  for, then the quick edits. "Edit details" adds every other field to the same
  form and the same Save. Each question saves on its own.
  Closing drops unsaved edits without asking, as the other drawers do.
-->
<script>
  import { tick, untrack } from "svelte";
  import SlideOver from "../marketing/SlideOver.svelte";
  import Banner from "../ui/Banner.svelte";
  import Button from "../ui/Button.svelte";
  import ConfirmDialog from "../ui/ConfirmDialog.svelte";
  import Field from "../ui/Field.svelte";
  import QuestionList from "./QuestionList.svelte";
  import Toggle from "./Toggle.svelte";
  import { groupQuestions, linkedTransactions } from "../../../lib/dashboard/complianceAnswers.js";
  import {
    AREAS,
    CERTAINTIES,
    ITEM_STATUSES,
    PRIORITIES,
    areaLabel,
    certaintyLabel,
    deleteItem,
    dueText,
    isFinished,
    isHttpsUrl,
    isOverdue,
    itemForm,
    itemPatch,
    itemProblems,
    saveItem,
    sourceName,
    stepList,
  } from "../../../lib/dashboard/financialCompliance.js";

  let {
    supabase,
    target = null, // { item }, with item null to add one
    today = "",
    ownerNames = [],
    questions = [],
    transactions = [],
    drafts,
    nameOf,
    onAnswered = () => {}, // (question row) => void
    onShowTransactions = () => {}, // (item, need) => void, once the drawer closes
    onSaved = () => {}, // (row, "Added" | "Saved" | "Marked done") => void
    onDeleted = () => {}, // (item) => void
    onClose = () => {}, // after the drawer has closed
  } = $props();

  let drawerOpen = $state(false);
  let item = $state.raw(null);
  let form = $state(itemForm());
  let showDetails = $state(false);
  let problems = $state.raw({});
  let error = $state("");
  let busy = $state(""); // "" | save | done | delete
  let confirmingDelete = $state(false);
  let dueInput = $state();
  let deleteWrap = $state();
  let answerNotice = $state("");

  $effect(() => {
    const next = target;
    untrack(() => {
      if (!next) return;
      item = next.item;
      form = itemForm(item);
      showDetails = false;
      problems = {};
      error = "";
      busy = "";
      confirmingDelete = false;
      answerNotice = "";
      drawerOpen = true;
    });
  });

  const isNew = $derived(!item);
  const dirty = $derived(isNew || Object.keys(itemPatch(item, form)).length > 0);
  const steps = $derived(stepList(item?.steps));
  const due = $derived(item ? dueText(item, today) : "");
  const source = $derived(sourceName(item));
  // Open questions first, all in one list.
  const linked = $derived(
    item ? groupQuestions(questions.filter((question) => question.item_id === item.id)).flatMap((group) => group.questions) : [],
  );
  const bankLines = $derived(item ? linkedTransactions(transactions, item.id) : null);
  const reading = $derived(
    item
      ? [
          { label: "Why it matters", text: item.why },
          { label: "What to do", steps },
          { label: "What it could cost", text: item.exposure },
          { label: "What we found", text: item.evidence },
          { label: "How sure we are", text: certaintyLabel(item.certainty) },
        ].filter((part) => part.text?.trim() || part.steps?.length)
      : [],
  );

  // Fields that sit behind the details switch.
  const DETAIL_FIELDS = ["source_url", "position"];

  async function save(what = "save") {
    if (busy || (what === "save" && !dirty)) return;
    error = "";
    problems = itemProblems(form);
    // A half-typed date reads as empty; saving it would clear the due date.
    if (dueInput?.validity?.badInput) problems = { ...problems, due_date: "Enter the whole date, or clear it." };
    const first = Object.keys(problems)[0];
    if (first) {
      if (DETAIL_FIELDS.includes(first) || (first === "title" && !isNew)) showDetails = true;
      await tick();
      document.getElementById(`fc-item-${first}`)?.focus();
      return;
    }
    busy = what;
    // Mark done keeps whatever else was typed.
    const fields = itemPatch(item, what === "done" ? { ...form, status: "done" } : form);
    const res = await saveItem(supabase, item?.id, fields);
    busy = "";
    if (res.error) {
      error = res.error;
      return;
    }
    const word = isNew ? "Added" : what === "done" ? "Marked done" : "Saved";
    drawerOpen = false;
    onSaved(res.data, word);
  }

  function handleSubmit(event) {
    event.preventDefault();
    save();
  }

  async function confirmDelete() {
    if (!item || busy) return;
    busy = "delete";
    error = "";
    const res = await deleteItem(supabase, item.id);
    busy = "";
    if (res.error) {
      error = res.error;
      cancelDelete();
      return;
    }
    confirmingDelete = false;
    drawerOpen = false;
    onDeleted(item);
  }

  async function cancelDelete() {
    confirmingDelete = false;
    await tick();
    deleteWrap?.querySelector("button")?.focus();
  }

  function requestClose() {
    if (!busy) drawerOpen = false;
  }

  function showTransactions() {
    if (busy) return;
    drawerOpen = false;
    onShowTransactions(item, bankLines.need);
  }

  function handleClosed() {
    drawerOpen = false;
    onClose();
  }
</script>

{#snippet mainFields()}
  <Field label="Title" id="fc-item-title" required error={problems.title}>
    <input
      id="fc-item-title"
      type="text"
      class="input"
      autocomplete="off"
      required
      aria-invalid={problems.title ? "true" : undefined}
      bind:value={form.title}
      disabled={!!busy}
    />
  </Field>
  <div class="grid gap-5 sm:grid-cols-2">
    <Field label="Area" id="fc-item-area">
      <select id="fc-item-area" class="select" bind:value={form.area} disabled={!!busy}>
        {#each AREAS as area (area.id)}
          <option value={area.id}>{area.label}</option>
        {/each}
      </select>
    </Field>
    <Field label="Priority" id="fc-item-priority">
      <select id="fc-item-priority" class="select" bind:value={form.priority} disabled={!!busy}>
        {#each PRIORITIES as priority (priority.id)}
          <option value={priority.id}>{priority.label}</option>
        {/each}
      </select>
    </Field>
  </div>
{/snippet}

{#snippet longField(key, label, hint = "")}
  <Field {label} id="fc-item-{key}" {hint}>
    <textarea id="fc-item-{key}" class="textarea" rows="3" bind:value={form[key]} disabled={!!busy}></textarea>
  </Field>
{/snippet}

<SlideOver
  open={drawerOpen}
  title={isNew ? "Add to-do" : item.title}
  width="min(100vw, 36rem)"
  closeLabel="Close"
  closeDisabled={!!busy}
  onClose={requestClose}
  onClosed={handleClosed}
>
  {#if target}
    <div class="px-5 py-5 text-ink">
      {#if item}
        <div class="mb-6 space-y-5 border-b border-ink/8 pb-6">
          <div class="text-sm leading-6 text-ink/80">
            <p>{areaLabel(item.area)}</p>
            {#if due}
              <p class={isOverdue(item, today) ? "font-semibold text-red-700" : ""}>{due}</p>
            {/if}
            {#if item.due_note && item.due_note !== due}
              <p>{item.due_note}</p>
            {/if}
          </div>
          {#each reading as part (part.label)}
            <section>
              <h4 class="text-sm font-bold">{part.label}</h4>
              {#if part.steps}
                <ol class="mt-1 list-decimal space-y-1 pl-5 text-sm leading-6 text-ink/85">
                  {#each part.steps as step, i (i)}
                    <li class="break-words pl-1">{step}</li>
                  {/each}
                </ol>
              {:else}
                <p class="mt-1 whitespace-pre-line break-words text-sm leading-6 text-ink/85">{part.text}</p>
              {/if}
            </section>
          {/each}
          {#if source}
            <section>
              <h4 class="text-sm font-bold">Source</h4>
              {#if isHttpsUrl(item.source_url)}
                <a
                  href={item.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  class="inline-flex min-h-11 items-center break-words text-sm font-semibold leading-6 text-accent-strong underline underline-offset-2 hover:no-underline md:min-h-0"
                >
                  {source}<span class="sr-only"> (opens in a new tab)</span>
                </a>
              {:else}
                <p class="mt-1 break-words text-sm leading-6 text-ink/85">{source}</p>
              {/if}
            </section>
          {/if}
        </div>

        {#if linked.length || bankLines}
          <section class="mb-6 border-b border-ink/8 pb-5" aria-labelledby="fc-item-questions">
            <h4 id="fc-item-questions" class="text-sm font-bold">Questions to answer first</h4>
            {#if linked.length}
              <QuestionList
                {supabase}
                groups={[{ id: "linked", label: "", questions: linked }]}
                {drafts}
                {nameOf}
                {today}
                inset="px-0"
                say={(message) => (answerNotice = message)}
                onSaved={onAnswered}
              />
              <p class={answerNotice ? "py-1 text-sm leading-6 text-ink/75" : "sr-only"} role="status">{answerNotice}</p>
            {/if}
            {#if bankLines}
              <button
                type="button"
                class="inline-flex min-h-11 items-center text-left text-sm font-semibold leading-6 text-accent-strong underline underline-offset-2 hover:no-underline"
                onclick={showTransactions}
              >
                {bankLines.text}
              </button>
            {/if}
          </section>
        {/if}
      {/if}

      <form class="space-y-5" onsubmit={handleSubmit} novalidate>
        {#if isNew}
          {@render mainFields()}
        {/if}

        <div class="grid gap-5 sm:grid-cols-2">
          <Field label="Status" id="fc-item-status">
            <select id="fc-item-status" class="select" bind:value={form.status} disabled={!!busy}>
              {#each ITEM_STATUSES as status (status.id)}
                <option value={status.id}>{status.label}</option>
              {/each}
            </select>
          </Field>
          <Field label="Due date" id="fc-item-due_date" error={problems.due_date}>
            <input
              id="fc-item-due_date"
              type="date"
              class="input min-w-0"
              aria-invalid={problems.due_date ? "true" : undefined}
              bind:value={form.due_date}
              bind:this={dueInput}
              disabled={!!busy}
            />
          </Field>
        </div>
        <Field label="Owner" id="fc-item-owner">
          <input id="fc-item-owner" type="text" class="input" autocomplete="off" list="fc-owner-names" bind:value={form.owner} disabled={!!busy} />
          <datalist id="fc-owner-names">
            {#each ownerNames as name (name)}
              <option value={name}></option>
            {/each}
          </datalist>
        </Field>
        {@render longField("notes", "Notes")}

        <Toggle label={isNew ? "Add details" : "Edit details"} bind:checked={showDetails} />

        {#if showDetails}
          {#if !isNew}
            {@render mainFields()}
          {/if}
          <Field label="Due, in words" id="fc-item-due_note" hint="Shown on the list when there is no date.">
            <input id="fc-item-due_note" type="text" class="input" autocomplete="off" bind:value={form.due_note} disabled={!!busy} />
          </Field>
          {@render longField("why", "Why it matters")}
          {@render longField("steps", "What to do", "One step per line.")}
          {@render longField("exposure", "What it could cost")}
          {@render longField("evidence", "What we found")}
          <Field label="How sure we are" id="fc-item-certainty">
            <select id="fc-item-certainty" class="select" bind:value={form.certainty} disabled={!!busy}>
              {#each CERTAINTIES as certainty (certainty.id)}
                <option value={certainty.id}>{certainty.label}</option>
              {/each}
            </select>
          </Field>
          <Field label="Source name" id="fc-item-source_label">
            <input id="fc-item-source_label" type="text" class="input" autocomplete="off" bind:value={form.source_label} disabled={!!busy} />
          </Field>
          <Field label="Source link" id="fc-item-source_url" error={problems.source_url}>
            <input
              id="fc-item-source_url"
              type="url"
              inputmode="url"
              class="input"
              autocomplete="off"
              placeholder="https://"
              aria-invalid={problems.source_url ? "true" : undefined}
              bind:value={form.source_url}
              disabled={!!busy}
            />
          </Field>
          <Field label="Order" id="fc-item-position" error={problems.position} hint="Lower numbers come first when the date and priority are the same.">
            <input
              id="fc-item-position"
              type="text"
              inputmode="numeric"
              class="input tabular-nums"
              autocomplete="off"
              aria-invalid={problems.position ? "true" : undefined}
              bind:value={form.position}
              disabled={!!busy}
            />
          </Field>
        {/if}

        {#if error}
          <Banner tone="error" message={error} />
        {/if}

        <div class="grid grid-cols-2 gap-3 border-t border-ink/8 pt-5">
          {#if isNew || isFinished(item)}
            <Button variant="secondary" class="w-full" disabled={!!busy} onclick={requestClose}>Cancel</Button>
          {:else}
            <Button variant="secondary" class="w-full" loading={busy === "done"} disabled={!!busy} onclick={() => save("done")}>Mark done</Button>
          {/if}
          <Button type="submit" variant="primary" class="w-full" loading={busy === "save"} disabled={!!busy || !dirty}>
            {isNew ? "Add to-do" : "Save"}
          </Button>
        </div>
      </form>

      {#if item}
        <div class="mt-3" bind:this={deleteWrap}>
          <Button variant="ghost" class="-ml-4 text-red-700!" disabled={!!busy} onclick={() => (confirmingDelete = true)}>Delete this to-do</Button>
        </div>
      {/if}
    </div>
  {/if}
</SlideOver>

<ConfirmDialog
  open={confirmingDelete}
  title="Delete this to-do?"
  message={item
    ? `This removes "${item.title}" for everyone. It cannot be undone. To keep a record of it, set the status to Not needed instead.`
    : ""}
  confirmLabel="Delete"
  tone="danger"
  busy={busy === "delete"}
  onConfirm={confirmDelete}
  onCancel={cancelDelete}
/>
