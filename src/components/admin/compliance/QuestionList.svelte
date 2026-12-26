<!--
  Compliance: questions as rows that open in place to be answered. Used by the
  Questions tab and, for its linked questions, by a to-do's drawer.
-->
<script>
  import { tick } from "svelte";
  import { ChevronDown } from "@lucide/svelte";
  import Button from "../ui/Button.svelte";
  import Field from "../ui/Field.svelte";
  import AnswerBox from "./AnswerBox.svelte";
  import Toggle from "./Toggle.svelte";
  import {
    ANSWER_MAX,
    QUESTION,
    answerChoices,
    answeredBy,
    isAnswered,
    questionFacts,
  } from "../../../lib/dashboard/complianceAnswers.js";

  let {
    supabase,
    groups = [], // [{ id, label, questions }]; no heading without a label
    drafts,
    nameOf,
    today = "",
    inset = "px-4 md:px-5", // side padding of a row
    manage = false, // full access, on the tab: sharing and editing
    itemTitle = () => "", // (item id) => title of the linked to-do
    say = () => {}, // announces a result
    onSaved = () => {}, // (row) => void
    onShare = async () => "", // (question, value) => error
    onEdit = () => {}, // (question)
  } = $props();

  const uid = $props.id();
  let openId = $state("");
  let root = $state();

  const makeForm = (question) => ({ answer: question.answer || "", answer_note: question.answer_note || "" });
  const rowButtons = () => [...(root?.querySelectorAll("[data-fc-row]") || [])];

  // An answered question moves to the other group, so focus goes to the row
  // now in its place; otherwise it goes back to the row itself.
  async function handleSaved(before, row) {
    const at = rowButtons().findIndex((el) => el.dataset.fcRow === row.id);
    const moved = isAnswered(before) !== isAnswered(row);
    openId = "";
    onSaved(row);
    say(`${isAnswered(row) ? "Saved" : "Open again"}: ${row.question}`);
    await tick();
    const rows = rowButtons();
    const target = moved ? rows[Math.min(at, rows.length - 1)] : rows.find((el) => el.dataset.fcRow === row.id);
    target?.focus();
  }
</script>

<div class="divide-y divide-ink/8" bind:this={root}>
  {#each groups as group (group.id)}
    <section class={group.label ? "pb-1 pt-5" : ""} aria-labelledby={group.label ? `${uid}-${group.id}` : undefined}>
      {#if group.label}
        <h4 id="{uid}-{group.id}" class="pb-1 text-base font-bold text-ink {inset}">{group.label}</h4>
      {/if}
      <ul class="divide-y divide-ink/8">
        {#each group.questions as question (question.id)}
          {@const isOpen = openId === question.id}
          {@const answered = isAnswered(question)}
          {@const id = `${uid}-${question.id}`}
          <li>
            <button
              type="button"
              class="flex min-h-11 w-full items-start justify-between gap-4 py-3 text-left transition-colors hover:bg-ink/[0.03] {inset}"
              aria-expanded={isOpen}
              aria-controls={isOpen ? id : undefined}
              data-fc-row={question.id}
              onclick={() => (openId = isOpen ? "" : question.id)}
            >
              <span class="min-w-0 max-w-3xl break-words">
                <span class="block text-[15px] font-semibold leading-6 text-ink">{question.question}</span>
                <span class="block text-sm leading-5 text-ink/65">{questionFacts(question).join(" · ")}</span>
                {#if answered}
                  <span class="mt-1 block whitespace-pre-line text-sm leading-6 text-ink">{question.answer}</span>
                  {#if question.answer_note}
                    <span class="block whitespace-pre-line text-sm leading-6 text-ink/80">{question.answer_note}</span>
                  {/if}
                  <span class="block text-sm leading-5 text-ink/65">{answeredBy(question, nameOf, today)}</span>
                {/if}
                {#if drafts.has(question.id) && !isOpen}
                  <span class="block text-sm font-semibold leading-5 text-ink">Not saved yet</span>
                {/if}
              </span>
              <ChevronDown class="mt-1 h-4 w-4 shrink-0 text-ink/50 transition-transform {isOpen ? 'rotate-180' : ''}" aria-hidden="true" />
            </button>

            {#if isOpen}
              <div {id} class="max-w-3xl space-y-4 pb-5 pt-1 {inset}">
                {#if question.context}
                  <p class="whitespace-pre-line break-words text-sm leading-6 text-ink/85">{question.context}</p>
                {/if}
                {#if manage && itemTitle(question.item_id)}
                  <p class="text-sm leading-6 text-ink/65">For the to-do: {itemTitle(question.item_id)}</p>
                {/if}

                <AnswerBox
                  {supabase}
                  kind={QUESTION}
                  row={question}
                  {makeForm}
                  {drafts}
                  {nameOf}
                  label={question.question}
                  saveLabel="Save answer"
                  onSaved={(row) => handleSaved(question, row)}
                >
                  {#snippet controls(form, busy)}
                    {#if question.choices?.length}
                      <Field label="Answer" id="{id}-answer" hint={answered ? "Choose Not answered to open the question again." : ""}>
                        <select id="{id}-answer" class="select" bind:value={form.answer} disabled={busy}>
                          <option value="">Not answered</option>
                          {#each answerChoices(question) as choice (choice)}
                            <option value={choice}>{choice}</option>
                          {/each}
                        </select>
                      </Field>
                    {:else}
                      <Field label="Answer" id="{id}-answer" hint={answered ? "Empty it to open the question again." : ""}>
                        <textarea id="{id}-answer" class="textarea" rows="3" maxlength={ANSWER_MAX} bind:value={form.answer} disabled={busy}></textarea>
                      </Field>
                    {/if}
                    {#if question.choices?.length || question.answer_note}
                      <Field label="Details, if any" id="{id}-note">
                        <textarea id="{id}-note" class="textarea" rows="2" maxlength={ANSWER_MAX} bind:value={form.answer_note} disabled={busy}></textarea>
                      </Field>
                    {/if}
                  {/snippet}
                </AnswerBox>

                {#if manage}
                  <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t border-ink/8 pt-3">
                    <Toggle label="Board can see this" checked={question.shared} onToggle={(value) => onShare(question, value)} />
                    <Button variant="secondary" onclick={() => onEdit(question)}>Edit question</Button>
                  </div>
                {/if}
              </div>
            {/if}
          </li>
        {/each}
      </ul>
    </section>
  {/each}
</div>
