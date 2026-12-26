<!--
  Compliance: edit one "Where we stand" row. A row with a value is a number to
  watch; without one it is a requirement under its area.
-->
<script>
  import { tick, untrack } from "svelte";
  import SlideOver from "../marketing/SlideOver.svelte";
  import Banner from "../ui/Banner.svelte";
  import Button from "../ui/Button.svelte";
  import Field from "../ui/Field.svelte";
  import {
    STANDING_STATUSES,
    areaLabel,
    formatValue,
    hasValue,
    saveStanding,
    standingForm,
    standingPatch,
    standingProblems,
  } from "../../../lib/dashboard/financialCompliance.js";

  let {
    supabase,
    target = null, // { row }
    onSaved = () => {}, // (row) => void
    onClose = () => {}, // after the drawer has closed
  } = $props();

  let drawerOpen = $state(false);
  let row = $state.raw(null);
  let form = $state(standingForm());
  let problems = $state.raw({});
  let error = $state("");
  let saving = $state(false);
  let asOfInput = $state();

  $effect(() => {
    const next = target;
    untrack(() => {
      if (!next) return;
      row = next.row;
      form = standingForm(row);
      problems = {};
      error = "";
      saving = false;
      drawerOpen = true;
    });
  });

  const dirty = $derived(!!row && Object.keys(standingPatch(row, form)).length > 0);
  const limitText = $derived.by(() => {
    if (!row) return "";
    const limit = formatValue(row.limit_value, row.unit);
    return [limit && `The limit is ${limit}.`, row.limit_note].filter(Boolean).join(" ");
  });
  const valueHint = $derived(
    hasValue(row)
      ? `Leave it empty to list this under ${areaLabel(row.area)} instead.`
      : "Optional. With a number, this moves to Numbers to watch.",
  );

  async function save(event) {
    event?.preventDefault();
    if (saving || !dirty) return;
    error = "";
    problems = standingProblems(form);
    if (asOfInput?.validity?.badInput) problems = { ...problems, as_of: "Enter the whole date, or clear it." };
    const first = Object.keys(problems)[0];
    if (first) {
      await tick();
      document.getElementById(`fc-standing-${first}`)?.focus();
      return;
    }
    saving = true;
    const res = await saveStanding(supabase, row.id, standingPatch(row, form));
    saving = false;
    if (res.error) {
      error = res.error;
      return;
    }
    drawerOpen = false;
    onSaved(res.data);
  }

  function requestClose() {
    if (!saving) drawerOpen = false;
  }

  function handleClosed() {
    drawerOpen = false;
    onClose();
  }
</script>

<SlideOver
  open={drawerOpen}
  title={row?.title || ""}
  closeLabel="Close"
  closeDisabled={saving}
  onClose={requestClose}
  onClosed={handleClosed}
>
  {#if target}
    <form class="space-y-5 px-5 py-5 text-ink" onsubmit={save} novalidate>
      {#if limitText}
        <p class="text-sm leading-6 text-ink/80">{limitText}</p>
      {/if}

      <Field label="Status" id="fc-standing-status">
        <select id="fc-standing-status" class="select" bind:value={form.status} disabled={saving}>
          {#each STANDING_STATUSES as status (status.id)}
            <option value={status.id}>{status.label}</option>
          {/each}
        </select>
      </Field>

      <Field label="Summary" id="fc-standing-summary">
        <textarea id="fc-standing-summary" class="textarea" rows="4" bind:value={form.summary} disabled={saving}></textarea>
      </Field>

      <Field label={row?.unit === "count" ? "Number" : "Amount in dollars"} id="fc-standing-value" error={problems.value} hint={valueHint}>
        <input
          id="fc-standing-value"
          type="text"
          inputmode="decimal"
          autocomplete="off"
          class="input tabular-nums"
          aria-invalid={problems.value ? "true" : undefined}
          bind:value={form.value}
          disabled={saving}
        />
      </Field>

      <Field label="As of" id="fc-standing-as_of" error={problems.as_of}>
        <input
          id="fc-standing-as_of"
          type="date"
          class="input min-w-0"
          aria-invalid={problems.as_of ? "true" : undefined}
          bind:value={form.as_of}
          bind:this={asOfInput}
          disabled={saving}
        />
      </Field>

      {#if error}
        <Banner tone="error" message={error} />
      {/if}

      <div class="grid grid-cols-2 gap-3 border-t border-ink/8 pt-5">
        <Button variant="secondary" class="w-full" disabled={saving} onclick={requestClose}>Cancel</Button>
        <Button type="submit" variant="primary" class="w-full" loading={saving} disabled={!dirty}>Save</Button>
      </div>
    </form>
  {/if}
</SlideOver>
