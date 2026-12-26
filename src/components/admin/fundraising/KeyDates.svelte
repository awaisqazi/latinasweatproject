<script>
  // Dated deadlines and events: for one grant in the prospect drawer, or for
  // the team when prospectId is null (Events > Calendar). Every date here also
  // reaches the shared Google Calendar. Hidden until the database has the table.
  import { CalendarPlus } from "@lucide/svelte";
  import Badge from "../ui/Badge.svelte";
  import Banner from "../ui/Banner.svelte";
  import Button from "../ui/Button.svelte";
  import Field from "../ui/Field.svelte";
  import {
    DATE_KINDS, dateHeading, dayLabel, deleteDate, loadDates, saveDate, saveErrorMessage, sortDates, validateDate,
  } from "../../../lib/dashboard/fundraisingDates";

  let {
    supabase,
    prospectId = null,
    title = "Key dates",
    intro = "",
    onChanged = () => {},
  } = $props();

  const uid = $props.id();
  const blank = () => ({ id: "", happens_on: "", label: "", kind: prospectId ? "deadline" : "team", certainty: "confirmed", source_url: "" });

  let dates = $state([]);
  let known = $state(false);
  let draft = $state(null);
  let saving = $state(false);
  let errorMessage = $state("");
  let confirmingId = $state("");

  $effect(() => {
    load(prospectId);
  });

  async function load(id) {
    if (!supabase) return;
    draft = null;
    confirmingId = "";
    const result = await loadDates(supabase, { prospectId: id });
    if (id !== prospectId) return;
    known = !result.missing && !result.error;
    dates = sortDates(result.data);
  }

  function edit(entry) {
    errorMessage = "";
    draft = entry ? { ...entry, source_url: entry.source_url || "" } : blank();
  }

  async function save(event) {
    event.preventDefault();
    if (saving) return;
    const checked = validateDate(draft);
    if (!checked.ok) {
      errorMessage = checked.error;
      return;
    }
    await run(() => saveDate(supabase, { id: draft.id, prospectId, values: checked.values }), () => (draft = null));
  }

  async function run(action, after = () => {}) {
    saving = true;
    errorMessage = "";
    const { error } = await action();
    if (error) errorMessage = saveErrorMessage(error);
    else {
      after();
      const result = await loadDates(supabase, { prospectId });
      if (!result.error) dates = sortDates(result.data);
      onChanged();
    }
    saving = false;
  }
</script>

{#if known}
  <section class="mt-5 rounded-control border border-ink/8 bg-white p-4" aria-labelledby={`${uid}-title`}>
    <div class="flex items-center justify-between gap-3">
      <h4 id={`${uid}-title`} class="font-bold text-ink">{title}</h4>
      {#if !draft}
        <Button size="sm" icon={CalendarPlus} onclick={() => edit(null)}>Add a date</Button>
      {/if}
    </div>
    {#if intro}<p class="mt-1 text-sm leading-6 text-ink/60">{intro}</p>{/if}

    {#if errorMessage}<Banner tone="error" message={errorMessage} class="mt-3" />{/if}

    {#if draft}
      <form class="mt-3 grid gap-3 sm:grid-cols-2" onsubmit={save}>
        <Field label="Date" id={`${uid}-day`}>
          <input id={`${uid}-day`} type="date" class="input" bind:value={draft.happens_on} disabled={saving} />
        </Field>
        <Field label="Type" id={`${uid}-kind`}>
          <select id={`${uid}-kind`} class="select" bind:value={draft.kind} disabled={saving}>
            {#each DATE_KINDS as option (option.value)}<option value={option.value}>{option.label}</option>{/each}
          </select>
        </Field>
        <Field label="What is it" id={`${uid}-label`} class="sm:col-span-2">
          <input id={`${uid}-label`} type="text" class="input" maxlength="200" placeholder={prospectId ? "Letter of inquiry" : "Fundraising board meeting"} bind:value={draft.label} disabled={saving} />
        </Field>
        <Field label="Link (optional)" id={`${uid}-url`}>
          <input id={`${uid}-url`} type="url" class="input" placeholder="https://" bind:value={draft.source_url} disabled={saving} />
        </Field>
        <Field label="How sure are we" id={`${uid}-certainty`}>
          <select id={`${uid}-certainty`} class="select" bind:value={draft.certainty} disabled={saving}>
            <option value="confirmed">Confirmed</option>
            <option value="expected">Expected, not published yet</option>
          </select>
        </Field>
        <div class="flex gap-2 sm:col-span-2">
          <Button type="submit" size="sm" variant="primary" loading={saving}>Save date</Button>
          <Button size="sm" variant="ghost" disabled={saving} onclick={() => (draft = null)}>Cancel</Button>
        </div>
      </form>
    {/if}

    {#if dates.length}
      <ul class="mt-3 divide-y divide-ink/8">
        {#each dates as entry (entry.id)}
          <li class="py-2.5">
            <div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span class="w-28 shrink-0 text-sm font-bold tabular-nums {entry.done ? 'text-ink/45' : 'text-ink'}">{dayLabel(entry.happens_on)}</span>
              <span class="min-w-0 flex-1 text-sm leading-6 {entry.done ? 'text-ink/45 line-through' : 'text-ink/80'}">
                {#if entry.source_url}
                  <a class="underline decoration-ink/25 underline-offset-2 hover:decoration-ink" href={entry.source_url} target="_blank" rel="noreferrer">{entry.label}</a>
                {:else}{entry.label}{/if}
              </span>
              <Badge size="xs" tone={entry.done ? "neutral" : entry.certainty === "expected" ? "amber" : "blue"}>{dateHeading(entry)}</Badge>
            </div>
            <div class="-ml-3 mt-1 flex flex-wrap gap-1">
              {#if confirmingId === entry.id}
                <Button size="sm" variant="danger" loading={saving} onclick={() => run(() => deleteDate(supabase, entry.id), () => (confirmingId = ""))}>Delete this date</Button>
                <Button size="sm" variant="ghost" disabled={saving} onclick={() => (confirmingId = "")}>Keep it</Button>
              {:else}
                <Button size="sm" variant="ghost" disabled={saving} onclick={() => run(() => saveDate(supabase, { id: entry.id, values: { done: !entry.done } }))}>
                  {entry.done ? "Reopen" : "Mark done"}
                </Button>
                <Button size="sm" variant="ghost" disabled={saving} onclick={() => edit(entry)}>Edit</Button>
                <Button size="sm" variant="ghost" disabled={saving} onclick={() => (confirmingId = entry.id)}>Delete</Button>
              {/if}
            </div>
          </li>
        {/each}
      </ul>
    {:else if !draft}
      <p class="mt-2 text-sm leading-6 text-ink/60">No dates yet. Every date you add also shows on the shared Google Calendar.</p>
    {/if}
  </section>
{/if}
