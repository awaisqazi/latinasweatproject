<!--
  Compliance, full access only: who can answer. Adds and removes people who
  only answer. Full access is shown but never given or taken away here; the
  database refuses it too.
-->
<script>
  import { tick, untrack } from "svelte";
  import SlideOver from "../marketing/SlideOver.svelte";
  import Banner from "../ui/Banner.svelte";
  import Button from "../ui/Button.svelte";
  import ConfirmDialog from "../ui/ConfirmDialog.svelte";
  import Field from "../ui/Field.svelte";
  import { addPerson, loadPeople, removePerson } from "../../../lib/dashboard/complianceAnswers.js";

  let { supabase, open = false, teamMembers = [], nameOf, onClose = () => {} } = $props();

  let drawerOpen = $state(false);
  let people = $state.raw(null); // null while loading
  let picked = $state("");
  let busy = $state(false);
  let error = $state("");
  let notice = $state("");
  let removing = $state.raw(null);
  let body = $state();

  $effect(() => {
    const next = open;
    untrack(() => {
      if (!next) return;
      drawerOpen = true;
      picked = "";
      notice = "";
      load();
    });
  });

  const byName = (a, b) => nameOf(a.profile_id).localeCompare(nameOf(b.profile_id));
  const full = $derived((people || []).filter((person) => person.access === "full").sort(byName));
  const answering = $derived((people || []).filter((person) => person.access === "answers").sort(byName));
  const available = $derived(
    teamMembers
      .filter((member) => !(people || []).some((person) => person.profile_id === member.id))
      .map((member) => ({ id: member.id, name: nameOf(member.id) }))
      .sort((a, b) => a.name.localeCompare(b.name)),
  );

  async function load() {
    error = "";
    people = null;
    const res = await loadPeople(supabase);
    if (res.error) error = res.error;
    else people = res.data;
  }

  async function add(event) {
    event.preventDefault();
    if (!picked || busy) return;
    busy = true;
    error = "";
    const res = await addPerson(supabase, picked);
    busy = false;
    if (res.error) {
      error = res.error;
      return;
    }
    people = [...people, res.data];
    notice = `${nameOf(res.data.profile_id)} can answer now.`;
    picked = "";
    await tick();
    document.getElementById("fc-people-add")?.focus();
  }

  async function confirmRemove() {
    if (!removing || busy) return;
    busy = true;
    error = "";
    const gone = removing;
    const res = await removePerson(supabase, gone.profile_id);
    busy = false;
    removing = null;
    if (res.error) {
      error = res.error;
    } else {
      people = people.filter((person) => person.profile_id !== gone.profile_id);
      notice = `${nameOf(gone.profile_id)} can no longer see this.`;
    }
    await tick();
    document.getElementById("fc-people-add")?.focus();
  }

  async function cancelRemove() {
    const id = removing?.profile_id;
    removing = null;
    await tick();
    body?.querySelector(`[data-person="${id}"] button`)?.focus();
  }

  function requestClose() {
    if (!busy) drawerOpen = false;
  }

  function handleClosed() {
    drawerOpen = false;
    onClose();
  }
</script>

<SlideOver open={drawerOpen} title="Who can answer" closeLabel="Close" closeDisabled={busy} onClose={requestClose} onClosed={handleClosed}>
  {#if open}
    <div class="space-y-6 px-5 py-5 text-sm leading-6 text-ink" bind:this={body}>
      <p class="text-ink/85">
        These people see only the questions and transactions marked "Board can see this", and can change only the answers.
      </p>

      {#if error}
        <Banner tone="error" message={error} onRetry={people ? null : load} />
      {/if}

      {#if people}
        <section aria-labelledby="fc-people-answering">
          <h4 id="fc-people-answering" class="font-bold">Can answer</h4>
          {#if answering.length}
            <ul class="mt-1 divide-y divide-ink/8 border-y border-ink/8">
              {#each answering as person (person.profile_id)}
                <li class="flex items-center justify-between gap-4 py-1.5" data-person={person.profile_id}>
                  <span class="min-w-0 break-words">{nameOf(person.profile_id)}</span>
                  <Button variant="ghost" class="shrink-0 text-red-700!" disabled={busy} onclick={() => (removing = person)}>
                    Remove<span class="sr-only"> {nameOf(person.profile_id)}</span>
                  </Button>
                </li>
              {/each}
            </ul>
          {:else}
            <p class="mt-1 text-ink/75">Nobody yet.</p>
          {/if}
        </section>

        <form onsubmit={add}>
          <Field label="Add someone" id="fc-people-add" hint="Only people with a dashboard login are listed.">
            <select id="fc-people-add" class="select" bind:value={picked} disabled={busy}>
              <option value="">Choose a person</option>
              {#each available as member (member.id)}
                <option value={member.id}>{member.name}</option>
              {/each}
            </select>
          </Field>
          <Button type="submit" variant="dark" class="mt-3" loading={busy && !removing} disabled={!picked}>Add</Button>
        </form>

        <section aria-labelledby="fc-people-full" class="border-t border-ink/8 pt-5">
          <h4 id="fc-people-full" class="font-bold">Full access</h4>
          <p class="mt-1 break-words">{full.map((person) => nameOf(person.profile_id)).join(", ")}</p>
          <p class="mt-1 text-ink/65">They see everything on this page. That cannot be changed here.</p>
        </section>
      {:else if !error}
        <p class="text-ink/75">Loading.</p>
      {/if}
      <p role="status" class="min-h-6">{notice}</p>
    </div>
  {/if}
</SlideOver>

<ConfirmDialog
  open={Boolean(removing)}
  title="Remove {removing ? nameOf(removing.profile_id) : ''}?"
  message="They will no longer see this page. The answers they gave stay."
  confirmLabel="Remove"
  tone="danger"
  {busy}
  onConfirm={confirmRemove}
  onCancel={cancelRemove}
/>
