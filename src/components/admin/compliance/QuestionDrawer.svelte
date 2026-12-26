<!--
  Compliance, full access only: add a question, or edit or delete one. The
  answer itself is given on the row, never here.
-->
<script>
  import { tick, untrack } from "svelte";
  import SlideOver from "../marketing/SlideOver.svelte";
  import Banner from "../ui/Banner.svelte";
  import Button from "../ui/Button.svelte";
  import ConfirmDialog from "../ui/ConfirmDialog.svelte";
  import Field from "../ui/Field.svelte";
  import Toggle from "./Toggle.svelte";
  import { AREAS, isFinished } from "../../../lib/dashboard/financialCompliance.js";
  import {
    QUESTION,
    deleteQuestion,
    questionForm,
    questionPatch,
    questionProblems,
    saveRow,
  } from "../../../lib/dashboard/complianceAnswers.js";

  let {
    supabase,
    target = null, // { question }, with question null to add one
    items = [],
    onSaved = () => {}, // (row, "Added" | "Saved") => void
    onDeleted = () => {}, // (question) => void
    onClose = () => {}, // after the drawer has closed
  } = $props();

  let drawerOpen = $state(false);
  let question = $state.raw(null);
  let form = $state(questionForm());
  let problems = $state.raw({});
  let error = $state("");
  let busy = $state(""); // "" | save | delete
  let confirmingDelete = $state(false);
  let deleteWrap = $state();

  $effect(() => {
    const next = target;
    untrack(() => {
      if (!next) return;
      question = next.question;
      form = questionForm(question);
      problems = {};
      error = "";
      busy = "";
      confirmingDelete = false;
      drawerOpen = true;
    });
  });

  const dirty = $derived(!question || Object.keys(questionPatch(question, form)).length > 0);
  // Open to-dos, and the one already linked even when it is finished.
  const itemOptions = $derived(
    items
      .filter((item) => !isFinished(item) || item.id === question?.item_id)
      .sort((a, b) => a.title.localeCompare(b.title)),
  );

  async function save(event) {
    event.preventDefault();
    if (busy || !dirty) return;
    error = "";
    problems = questionProblems(form);
    const first = Object.keys(problems)[0];
    if (first) {
      await tick();
      document.getElementById(`fc-question-${first}`)?.focus();
      return;
    }
    busy = "save";
    const res = await saveRow(supabase, QUESTION, question?.id, questionPatch(question, form));
    busy = "";
    if (res.error) {
      error = res.error;
      return;
    }
    drawerOpen = false;
    onSaved(res.data, question ? "Saved" : "Added");
  }

  async function confirmDelete() {
    if (!question || busy) return;
    busy = "delete";
    error = "";
    const res = await deleteQuestion(supabase, question.id);
    busy = "";
    if (res.error) {
      error = res.error;
      cancelDelete();
      return;
    }
    confirmingDelete = false;
    drawerOpen = false;
    onDeleted(question);
  }

  async function cancelDelete() {
    confirmingDelete = false;
    await tick();
    deleteWrap?.querySelector("button")?.focus();
  }

  function requestClose() {
    if (!busy) drawerOpen = false;
  }

  function handleClosed() {
    drawerOpen = false;
    onClose();
  }
</script>

<SlideOver
  open={drawerOpen}
  title={question ? "Edit question" : "Add question"}
  closeLabel="Close"
  closeDisabled={!!busy}
  onClose={requestClose}
  onClosed={handleClosed}
>
  {#if target}
    <div class="px-5 py-5 text-ink">
      <form class="space-y-5" onsubmit={save} novalidate>
        <Field label="Question" id="fc-question-question" required error={problems.question}>
          <textarea id="fc-question-question" class="textarea" rows="3" required aria-invalid={problems.question ? "true" : undefined} bind:value={form.question} disabled={!!busy}></textarea>
        </Field>
        <Field label="Background" id="fc-question-context" hint="What someone needs to know to answer it.">
          <textarea id="fc-question-context" class="textarea" rows="3" bind:value={form.context} disabled={!!busy}></textarea>
        </Field>
        <Field label="Who knows" id="fc-question-who_knows">
          <input id="fc-question-who_knows" type="text" class="input" autocomplete="off" bind:value={form.who_knows} disabled={!!busy} />
        </Field>
        <Field label="Area" id="fc-question-area">
          <select id="fc-question-area" class="select" bind:value={form.area} disabled={!!busy}>
            {#each AREAS as area (area.id)}
              <option value={area.id}>{area.label}</option>
            {/each}
          </select>
        </Field>
        <Field label="To-do that waits for it" id="fc-question-item_id">
          <select id="fc-question-item_id" class="select" bind:value={form.item_id} disabled={!!busy}>
            <option value="">None</option>
            {#each itemOptions as item (item.id)}
              <option value={item.id}>{item.title}</option>
            {/each}
          </select>
        </Field>
        <Field label="Choices" id="fc-question-choices" error={problems.choices} hint="One per line, 2 to 12. Leave it empty for a written answer.">
          <textarea id="fc-question-choices" class="textarea" rows="4" aria-invalid={problems.choices ? "true" : undefined} bind:value={form.choices} disabled={!!busy}></textarea>
        </Field>
        <Toggle label="Board can see this" bind:checked={form.shared} />

        {#if error}
          <Banner tone="error" message={error} />
        {/if}

        <div class="grid grid-cols-2 gap-3 border-t border-ink/8 pt-5">
          <Button variant="secondary" class="w-full" disabled={!!busy} onclick={requestClose}>Cancel</Button>
          <Button type="submit" variant="primary" class="w-full" loading={busy === "save"} disabled={!!busy || !dirty}>
            {question ? "Save" : "Add question"}
          </Button>
        </div>
      </form>
      {#if question}
        <div class="mt-3" bind:this={deleteWrap}>
          <Button variant="ghost" class="-ml-4 text-red-700!" disabled={!!busy} onclick={() => (confirmingDelete = true)}>Delete this question</Button>
        </div>
      {/if}
    </div>
  {/if}
</SlideOver>

<ConfirmDialog
  open={confirmingDelete}
  title="Delete this question?"
  message={question ? `This removes "${question.question}" and its answer for everyone. It cannot be undone.` : ""}
  confirmLabel="Delete"
  tone="danger"
  busy={busy === "delete"}
  onConfirm={confirmDelete}
  onCancel={cancelDelete}
/>
