<!--
  Compliance: the form around one answer, for a question or a transaction. It
  keeps what was typed if the row is closed before saving, saves without
  writing over someone else's answer, and when two people answered at once it
  shows the other answer and lets this person choose.

  Mount one per row (keyed by its id).
-->
<script>
  import { tick, untrack } from "svelte";
  import Banner from "../ui/Banner.svelte";
  import Button from "../ui/Button.svelte";
  import { answerLines, sameAnswer, saveAnswer } from "../../../lib/dashboard/complianceAnswers.js";
  import { text } from "../../../lib/dashboard/financialCompliance.js";

  let {
    supabase,
    kind, // QUESTION | TRANSACTION
    row,
    makeForm, // (row) => { [answer field]: string }
    drafts, // SvelteMap: row id -> { base, form }
    nameOf,
    label = "", // names the group for screen readers
    saveLabel = "Save",
    controls, // snippet(form, busy)
    onSaved = () => {}, // (row, kept): kept is true when the other answer was kept
  } = $props();

  const draft = untrack(() => drafts.get(row.id));
  // The row as it was when this person started: what their answer is based on.
  let base = $state.raw(untrack(() => draft?.base || row));
  let form = $state(untrack(() => ({ ...(draft?.form || makeForm(row)) })));
  let seen = $state.raw(null); // a newer copy read while saving
  let conflict = $state.raw(null);
  let error = $state("");
  let busy = $state(false);
  let conflictEl = $state();

  const fields = $derived(Object.fromEntries(kind.keys.map((key) => [key, text(form[key]) || null])));
  const edited = $derived.by(() => {
    const opened = makeForm(base);
    return kind.keys.some((key) => form[key] !== opened[key]);
  });
  // A filled-in guess is not an edit, but it can be saved.
  const canSave = $derived(!sameAnswer(kind, fields, base));

  $effect(() => {
    const keep = edited ? { base, form: { ...form } } : null;
    untrack(() => (keep ? drafts.set(row.id, keep) : drafts.delete(row.id)));
  });

  // The row was reloaded: follow it, unless something is typed here.
  $effect(() => {
    const next = row;
    untrack(() => {
      if (next !== base && !edited && !busy) restart(next);
    });
  });

  function restart(next) {
    base = next;
    form = { ...makeForm(next) };
  }

  const newest = () => (seen && Date.parse(seen.updated_at) > Date.parse(row.updated_at) ? seen : row);

  async function save(event) {
    event?.preventDefault();
    if (busy || !canSave) return;
    error = "";
    busy = true;
    const res = await saveAnswer(supabase, kind, { row: newest(), base, fields });
    busy = false;
    if (res.error) {
      error = res.error;
      return;
    }
    if (res.conflict) {
      conflict = seen = res.conflict;
      await tick();
      conflictEl?.focus();
      return;
    }
    finish(res.data);
  }

  function finish(next, kept = false) {
    conflict = null;
    restart(next);
    drafts.delete(next.id);
    onSaved(next, kept);
  }

  function useMine() {
    base = conflict;
    conflict = null;
    save();
  }

  const otherLines = $derived(conflict ? answerLines(kind, conflict) : []);
  const otherName = $derived.by(() => {
    const name = nameOf(conflict?.answered_by);
    return name[0].toUpperCase() + name.slice(1);
  });
</script>

<form onsubmit={save} novalidate>
  <fieldset class="space-y-4">
    {#if label}
      <legend class="sr-only">{label}</legend>
    {/if}
    {@render controls(form, busy)}

    {#if error}
      <Banner tone="error" message={error} />
    {/if}

    {#if conflict}
      <div class="border-t border-ink/8 pt-4 text-sm leading-6 text-ink outline-none" tabindex="-1" role="alert" bind:this={conflictEl}>
        {#if otherLines.length}
          <p class="font-semibold">{otherName} answered this while you had it open:</p>
          {#each otherLines as line, i (i)}
            <p class="whitespace-pre-line break-words">{line}</p>
          {/each}
        {:else}
          <p class="font-semibold">Someone cleared this answer while you had it open.</p>
        {/if}
        <div class="mt-3 flex flex-wrap gap-2">
          <Button variant="secondary" onclick={() => finish(conflict, true)}>{otherLines.length ? "Keep theirs" : "Leave it cleared"}</Button>
          <Button variant="dark" onclick={useMine}>Use mine</Button>
        </div>
      </div>
    {:else}
      <Button type="submit" variant="dark" loading={busy} disabled={!canSave}>{saveLabel}</Button>
    {/if}
  </fieldset>
</form>
