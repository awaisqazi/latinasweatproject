<!--
  Dashboard: results of the instructor superlatives (/superlatives), who has
  sent theirs in, and the switch that stops nominations.
  Seen with the Sub Requests permission; the database checks it again.
  It shows totals only. Who picked whom is not available here on purpose.
-->
<script>
  import Banner from "../ui/Banner.svelte";
  import Button from "../ui/Button.svelte";
  import ConfirmDialog from "../ui/ConfirmDialog.svelte";
  import Panel from "../ui/Panel.svelte";
  import SkeletonCard from "../ui/SkeletonCard.svelte";
  import { superlativeGroups, superlatives } from "../../../data/superlatives.js";
  import { resultsText, tally, votesText } from "../../../lib/superlatives/superlatives.js";

  let { supabase, refreshKey = 0 } = $props();

  const LINK = "https://latinasweatproject.com/superlatives";

  let data = $state(null);
  let loading = $state(false);
  let error = $state("");
  let notice = $state("");
  let busy = $state(false);
  /** null | { kind: "close" } | { kind: "clear", person } */
  let asking = $state(null);

  const rows = $derived(tally(superlatives, data?.totals));
  const sent = $derived((data?.people ?? []).filter((person) => person.sent));
  const waiting = $derived((data?.people ?? []).filter((person) => !person.sent));

  $effect(() => {
    refreshKey;
    load();
  });

  async function call(name, args) {
    const { data: result, error: failure } = await supabase.rpc(name, args);
    if (failure) throw failure;
    return result;
  }

  async function load() {
    loading = true;
    error = "";
    try {
      data = await call("superlatives_results");
    } catch {
      error = "The results didn't load.";
    }
    loading = false;
  }

  async function run(work, done) {
    busy = true;
    error = "";
    notice = "";
    try {
      await work();
      notice = done;
      await load();
    } catch {
      error = "That didn't save. Try again.";
    }
    busy = false;
    asking = null;
  }

  const setOpen = (open) =>
    run(() => call("superlatives_set_open", { p_open: open }), open ? "Nominations are open." : "Nominations are closed.");

  function confirmAsk() {
    if (asking.kind === "close") return setOpen(false);
    const { person } = asking;
    return run(
      () => call("superlatives_clear_ballot", { p_nominator: person.id }),
      `Cleared. ${person.name} can send nominations again.`,
    );
  }

  async function copy(text, done) {
    error = "";
    try {
      await navigator.clipboard.writeText(text);
      notice = done;
    } catch {
      error = "Your browser didn't allow copying.";
    }
  }
</script>

<div class="space-y-5">
  <div class="flex flex-wrap items-end justify-between gap-4">
    <div>
      <h2 class="text-2xl font-bold text-ink">Instructor superlatives</h2>
      {#if data}
        <p class="mt-1 text-sm leading-6 text-ink/70">
          Nominations are {data.open ? "open" : "closed"}. {sent.length} of {data.people.length} instructors have sent theirs in.
        </p>
      {/if}
    </div>
    {#if data}
      <div class="flex flex-wrap gap-2">
        <Button onclick={() => copy(LINK, "Link copied.")}>Copy the link</Button>
        <Button disabled={!sent.length} onclick={() => copy(resultsText(rows), "Results copied.")}>Copy the results</Button>
        {#if data.open}
          <Button variant="dark" disabled={busy} onclick={() => (asking = { kind: "close" })}>Close nominations</Button>
        {:else}
          <Button variant="primary" loading={busy} onclick={() => setOpen(true)}>Reopen nominations</Button>
        {/if}
      </div>
    {/if}
  </div>

  {#if error}<Banner message={error} onRetry={data ? null : load} />{/if}
  {#if notice}<Banner tone="success" message={notice} onDismiss={() => (notice = "")} />{/if}

  {#if !data && loading}
    <SkeletonCard />
    <SkeletonCard />
  {:else if data}
    {#each superlativeGroups as group (group.key)}
      <Panel title="{group.lead}…" id="superlatives-{group.key}">
        <ul class="divide-y divide-ink/8">
          {#each rows.filter((row) => row.group === group.key) as row (row.key)}
            <li class="grid gap-x-6 gap-y-1 py-3 sm:grid-cols-2">
              <p class="text-sm leading-6 text-ink/75">{row.text}</p>
              <div class="text-sm leading-6">
                {#if row.leaders.length}
                  <p class="font-bold text-ink">
                    {row.leaders.map((person) => person.name).join(", ")}
                    <span class="font-normal text-ink/70">
                      {row.leaders.length > 1 ? "tied at " : ""}{votesText(row.leaders[0].count)}
                    </span>
                  </p>
                  {#if row.others.length}
                    <p class="text-ink/70">
                      Then {row.others.map((person) => `${person.name} ${person.count}`).join(", ")}
                    </p>
                  {/if}
                {:else}
                  <p class="text-ink/60">No votes yet</p>
                {/if}
              </div>
            </li>
          {/each}
        </ul>
      </Panel>
    {/each}

    <div class="grid gap-5 lg:grid-cols-2">
      <Panel title="Sent ({sent.length})" id="superlatives-sent">
        {#if sent.length}
          <p class="mb-2 text-sm leading-6 text-ink/70">
            If someone lost access to the phone they used, clear theirs so they can send again.
          </p>
          <ul class="divide-y divide-ink/8">
            {#each sent as person (person.id)}
              <li class="flex items-center justify-between gap-3 py-1.5 text-sm text-ink">
                {person.name}
                <Button size="sm" variant="ghost" disabled={busy} onclick={() => (asking = { kind: "clear", person })}>Clear</Button>
              </li>
            {/each}
          </ul>
        {:else}
          <p class="text-sm leading-6 text-ink/70">Nobody yet. Copy the link and send it to the instructors.</p>
        {/if}
      </Panel>
      <Panel title="Not yet ({waiting.length})" id="superlatives-waiting">
        <p class="text-sm leading-7 text-ink/75">{waiting.map((person) => person.name).join(", ") || "Everyone has sent theirs in."}</p>
      </Panel>
    </div>
  {/if}
</div>

<ConfirmDialog
  open={Boolean(asking)}
  title={asking?.kind === "clear" ? `Clear ${asking.person.name}'s nominations?` : "Close nominations?"}
  message={asking?.kind === "clear"
    ? "Their picks are deleted and leave the totals. This can't be undone."
    : "Instructors can't send or change nominations until you reopen them."}
  confirmLabel={asking?.kind === "clear" ? "Clear" : "Close nominations"}
  {busy}
  onConfirm={confirmAsk}
  onCancel={() => (asking = null)}
/>
