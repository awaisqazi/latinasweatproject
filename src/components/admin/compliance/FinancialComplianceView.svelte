<!--
  Dashboard module at /admin#compliance: what has to be done for the
  organization's filings, the questions and bank transactions that need an
  answer first, and where it stands. Only people listed in compliance_viewers
  get here; being an admin or a superuser is not enough.

  access "full" sees everything. access "answers" sees only the questions and
  transactions marked "Board can see this", and only the answer fields can be
  changed; the to-dos and the standing are never even asked for.

  Contract: supabase/migrations/20261226230000_compliance_module.sql.

  The repository is public, so all content lives in the database. Text from it
  is rendered as text only, never {@html}.

  Not related to volunteers/ComplianceView.svelte (volunteer paperwork).
-->
<script>
  import { onMount, tick, untrack } from "svelte";
  import { SvelteMap } from "svelte/reactivity";
  import Banner from "../ui/Banner.svelte";
  import Button from "../ui/Button.svelte";
  import SkeletonRow from "../ui/SkeletonRow.svelte";
  import Tabs from "../ui/Tabs.svelte";
  import ItemDrawer from "./ItemDrawer.svelte";
  import ItemList from "./ItemList.svelte";
  import PeopleDrawer from "./PeopleDrawer.svelte";
  import QuestionDrawer from "./QuestionDrawer.svelte";
  import QuestionList from "./QuestionList.svelte";
  import StandingDrawer from "./StandingDrawer.svelte";
  import StandingList from "./StandingList.svelte";
  import Toggle from "./Toggle.svelte";
  import TransactionList from "./TransactionList.svelte";
  import {
    CSV_HEADERS,
    QUESTION,
    TRANSACTION,
    answersSummary,
    csvRows,
    groupQuestions,
    loadAnswers,
    nameLookup,
    openQuestionsText,
    postedNow,
    saveRow,
  } from "../../../lib/dashboard/complianceAnswers.js";
  import { dateStamp, downloadCsv } from "../../../lib/dashboard/csv.js";
  import {
    AREAS,
    areaLabel,
    groupItems,
    isFinished,
    loadItemsAndStanding,
    numbersToWatch,
    requirementsByArea,
    summaryLine,
  } from "../../../lib/dashboard/financialCompliance.js";
  import { chicagoToday } from "../../../lib/dashboard/timeclock.js";

  let {
    supabase,
    access = "answers", // "full" | "answers"
    teamMembers = [],
    refreshKey = 0,
  } = $props();

  const full = $derived(access === "full");
  const tabs = $derived(
    [
      { id: "fc-todo", label: "To do", fullOnly: true },
      { id: "fc-questions", label: "Questions" },
      { id: "fc-transactions", label: "Transactions" },
      { id: "fc-standing", label: "Where we stand", fullOnly: true },
    ].filter((entry) => full || !entry.fullOnly),
  );

  let tab = $state(untrack(() => tabs[0].id));
  let phase = $state("loading"); // loading | error | ready
  let refreshing = $state(false);
  let loadError = $state("");
  let items = $state.raw([]);
  let standing = $state.raw([]);
  let questions = $state.raw([]);
  let transactions = $state.raw([]);
  let categories = $state.raw([]);
  let today = $state(chicagoToday());
  let area = $state("all");
  let showFinished = $state(false);
  let notice = $state("");

  let itemTarget = $state.raw(null); // { item }, with item null to add one
  let standingTarget = $state.raw(null); // { row }
  let questionTarget = $state.raw(null); // { question }, with question null to add one
  let peopleOpen = $state(false);

  const ALL_TRANSACTIONS = { need: "answer", showAnswered: false, search: "", itemId: "" };
  let filters = $state({ ...ALL_TRANSACTIONS });
  // Answers typed but not saved, by row id, so closing a row loses nothing.
  const drafts = new SvelteMap();

  let viewEl = $state();
  let titleEl = $state();

  const summary = $derived(
    full
      ? [summaryLine(items, today), openQuestionsText(questions)].filter(Boolean).join(" ")
      : answersSummary(questions, transactions),
  );
  const questionGroups = $derived(groupQuestions(questions));
  const nameOf = $derived(nameLookup(teamMembers));
  const itemTitles = $derived(new Map(items.map((item) => [item.id, item.title])));
  const itemTitle = (id) => itemTitles.get(id) || "";
  const groups = $derived(groupItems(items, { today, area, showFinished }));
  const numbers = $derived(numbersToWatch(standing));
  const requirements = $derived(requirementsByArea(standing));
  const ownerNames = $derived(
    [...new Set([...items.map((item) => item.owner), ...teamMembers.map((member) => member.full_name)])]
      .map((name) => (name || "").trim())
      .filter((name, index, all) => name && all.indexOf(name) === index)
      .sort((a, b) => a.localeCompare(b)),
  );
  const emptyText = $derived.by(() => {
    if (!items.length) return "Nothing on the list yet. Use Add to-do to start it.";
    const inArea = area === "all" ? "" : ` under ${areaLabel(area)}`;
    return showFinished ? `Nothing${inArea}.` : `Nothing open${inArea}. Check Show finished to see what is done.`;
  });

  let loadSeq = 0;
  async function load() {
    const mine = ++loadSeq;
    if (phase !== "ready") phase = "loading";
    refreshing = true;
    loadError = "";
    const [answers, lists] = await Promise.all([
      loadAnswers(supabase),
      full ? loadItemsAndStanding(supabase) : { items: [], standing: [], error: "" },
    ]);
    if (mine !== loadSeq) return;
    refreshing = false;
    if (answers.error || lists.error) {
      loadError = lists.error || answers.error;
      if (phase !== "ready") phase = "error";
      return;
    }
    today = chicagoToday();
    ({ items, standing } = lists);
    ({ questions, transactions, categories } = answers);
    phase = "ready";
  }

  onMount(load);

  let seenKey = untrack(() => refreshKey);
  $effect(() => {
    const key = refreshKey;
    untrack(() => {
      if (key === seenKey) return;
      seenKey = key;
      load();
    });
  });

  // ── Drawers ────────────────────────────────────────────────
  // A change is put in the lists right away. Its message waits until the
  // drawer has closed: while a modal drawer is open the page behind it is
  // inert, and a screen reader would miss it.

  let pendingNotice = "";
  let openedId = "";
  let openedIndex = -1;
  let focusAfterClose = ""; // id of an element, when it is not the row

  const rowEls = () => [...(viewEl?.querySelectorAll("[data-fc-row]") || [])];

  function rememberRow(id) {
    notice = "";
    pendingNotice = "";
    openedId = id;
    openedIndex = rowEls().findIndex((el) => el.dataset.fcRow === id);
  }

  function openItem(item) {
    rememberRow(item?.id || "");
    itemTarget = { item };
  }

  function openStanding(row) {
    rememberRow(row.id);
    standingTarget = { row };
  }

  function openQuestion(question) {
    rememberRow(question?.id || "");
    questionTarget = { question };
  }

  function openPeople() {
    rememberRow("");
    peopleOpen = true;
  }

  const say = (what, title) => (pendingNotice = `${what}: ${title}${/[.?!]$/.test(title) ? "" : "."}`);

  // A reload that started before this change would bring the old row back, so
  // read again and let load() drop the earlier answer.
  function dropPendingLoad() {
    if (refreshing) load();
  }

  function handleItemSaved(row, what) {
    const isNew = !items.some((item) => item.id === row.id);
    items = isNew ? [...items, row] : items.map((item) => (item.id === row.id ? row : item));
    if (isNew) {
      tab = "fc-todo";
      if (area !== "all" && row.area !== area) area = "all";
    }
    say(what, row.title);
    dropPendingLoad();
  }

  // The database unlinks what belonged to a deleted to-do.
  const unlink = (rows, id) => rows.map((row) => (row.item_id === id ? { ...row, item_id: null } : row));

  function handleItemDeleted(gone) {
    items = items.filter((item) => item.id !== gone.id);
    questions = unlink(questions, gone.id);
    transactions = unlink(transactions, gone.id);
    if (filters.itemId === gone.id) filters.itemId = "";
    say("Deleted", gone.title);
    dropPendingLoad();
  }

  function handleStandingSaved(row) {
    standing = standing.map((entry) => (entry.id === row.id ? row : entry));
    say("Saved", row.title);
    dropPendingLoad();
  }

  function putQuestion(row) {
    const known = questions.some((entry) => entry.id === row.id);
    questions = known ? questions.map((entry) => (entry.id === row.id ? row : entry)) : [...questions, row];
    dropPendingLoad();
  }

  function putTransaction(row) {
    transactions = transactions.map((entry) => (entry.id === row.id ? row : entry));
    dropPendingLoad();
  }

  function handleQuestionSaved(row, what) {
    putQuestion(row);
    say(what, row.question);
  }

  function handleQuestionDeleted(gone) {
    questions = questions.filter((entry) => entry.id !== gone.id);
    drafts.delete(gone.id);
    say("Deleted", gone.question);
    dropPendingLoad();
  }

  // Switches that save at once. Each returns an error in words, or "".
  async function switchRow(kind, row, fields, put) {
    const res = await saveRow(supabase, kind, row.id, fields, "This did not change.");
    if (res.data) put(res.data);
    return res.error;
  }

  const shareQuestion = (row, shared) => switchRow(QUESTION, row, { shared }, putQuestion);
  const shareTransaction = (row, shared) => switchRow(TRANSACTION, row, { shared }, putTransaction);
  const markPosted = (row, posted) =>
    switchRow(TRANSACTION, row, { posted_at: posted ? postedNow(row) : null }, putTransaction);

  // Every transaction, whatever the filters show.
  function downloadTransactions() {
    downloadCsv(`compliance-transactions-${dateStamp()}.csv`, CSV_HEADERS, csvRows(transactions, nameOf));
  }

  // From a to-do to its transactions.
  function showTransactions(item, need) {
    filters = { ...ALL_TRANSACTIONS, need, showAnswered: need === "all", itemId: item.id };
    tab = "fc-transactions";
    focusAfterClose = "tab-fc-transactions";
  }

  async function handleClosed() {
    itemTarget = null;
    standingTarget = null;
    questionTarget = null;
    peopleOpen = false;
    notice = pendingNotice;
    pendingNotice = "";
    await tick();
    if (focusAfterClose) {
      document.getElementById(focusAfterClose)?.focus();
      focusAfterClose = "";
      return;
    }
    // The drawer puts focus back on the row that opened it. When that row has
    // moved to another group, follow it. When it has left the list, take the
    // one now in its place.
    if (viewEl?.contains(document.activeElement)) return;
    const rows = rowEls();
    const item = items.find((entry) => entry.id === openedId);
    const moved = item && isFinished(item) ? null : rows.find((el) => el.dataset.fcRow === openedId);
    if (moved) moved.focus();
    else (rows[Math.min(openedIndex, rows.length - 1)] || titleEl)?.focus({ preventScroll: true });
  }
</script>

<div class="fc">
  <section class="space-y-5" aria-labelledby="fc-title" bind:this={viewEl}>
    <div class="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div class="min-w-0">
        <h3 id="fc-title" class="text-2xl font-bold text-ink outline-none" tabindex="-1" bind:this={titleEl}>Compliance</h3>
        <p class="mt-1 min-h-6 text-sm leading-6 text-ink/75">{phase === "ready" ? summary : ""}</p>
      </div>
      {#if full && tab !== "fc-standing"}
        <div class="flex flex-wrap gap-3 max-md:*:flex-1 md:shrink-0">
          {#if tab === "fc-todo"}
            <Button variant="primary" disabled={phase !== "ready"} onclick={() => openItem(null)}>Add to-do</Button>
          {:else}
            <Button variant="secondary" disabled={phase !== "ready"} onclick={openPeople}>Who can answer</Button>
            {#if tab === "fc-questions"}
              <Button variant="primary" disabled={phase !== "ready"} onclick={() => openQuestion(null)}>Add question</Button>
            {:else}
              <Button variant="secondary" disabled={!transactions.length} onclick={downloadTransactions}>Download CSV</Button>
            {/if}
          {/if}
        </div>
      {/if}
    </div>

    {#if loadError}
      <Banner tone="error" message={loadError} onRetry={load} />
    {/if}

    {#if phase === "loading"}
      <div class="rounded-card border border-ink/8 bg-white shadow-card" role="status" aria-label="Loading the compliance list">
        {#each Array(6) as _, i (i)}
          <SkeletonRow columns={3} />
        {/each}
      </div>
    {:else if phase === "ready"}
      <div>
        <Tabs {tabs} bind:active={tab} variant="underline" label="Compliance views" />
        <!-- Always here, so a save is announced and the list does not jump. -->
        <p class="my-1 min-h-6 text-sm leading-6 text-ink/75" role="status">{notice}</p>

        {#if tab === "fc-todo"}
          <div role="tabpanel" id="tabpanel-fc-todo" aria-labelledby="tab-fc-todo" aria-busy={refreshing || undefined}>
            <div class="rounded-card border border-ink/8 bg-white shadow-card">
              <div class="flex flex-col gap-x-6 gap-y-1 border-b border-ink/8 px-4 py-3 sm:flex-row sm:items-center md:px-5">
                <div class="flex items-center gap-3 sm:w-80">
                  <label class="shrink-0 text-sm font-semibold text-ink" for="fc-area">Area</label>
                  <select id="fc-area" class="select min-w-0" bind:value={area}>
                    <option value="all">All areas</option>
                    {#each AREAS as entry (entry.id)}
                      <option value={entry.id}>{entry.label}</option>
                    {/each}
                  </select>
                </div>
                <Toggle look="checkbox" label="Show finished" bind:checked={showFinished} />
              </div>
              {#if groups.length}
                <ItemList {groups} {today} onOpen={openItem} />
              {:else}
                <p class="px-4 py-6 text-sm leading-6 text-ink/75 md:px-5">{emptyText}</p>
              {/if}
            </div>
          </div>
        {:else if tab === "fc-questions"}
          <div role="tabpanel" id="tabpanel-fc-questions" aria-labelledby="tab-fc-questions" aria-busy={refreshing || undefined}>
            <div class="rounded-card border border-ink/8 bg-white shadow-card">
              {#if questions.length}
                <p class="border-b border-ink/8 px-4 py-3 text-sm leading-6 text-ink/80 md:px-5">
                  Short facts are best. Leave out opinions about who is at fault.
                </p>
                <QuestionList
                  {supabase}
                  groups={questionGroups}
                  {drafts}
                  {nameOf}
                  {today}
                  {itemTitle}
                  manage={full}
                  say={(message) => (notice = message)}
                  onSaved={putQuestion}
                  onShare={shareQuestion}
                  onEdit={openQuestion}
                />
              {:else}
                <p class="px-4 py-6 text-sm leading-6 text-ink/75 md:px-5">
                  {full ? "No questions yet. Use Add question to write one." : "There are no questions for you right now."}
                </p>
              {/if}
            </div>
          </div>
        {:else if tab === "fc-transactions"}
          <div role="tabpanel" id="tabpanel-fc-transactions" aria-labelledby="tab-fc-transactions" aria-busy={refreshing || undefined}>
            <div class="rounded-card border border-ink/8 bg-white shadow-card">
              {#if transactions.length}
                <p class="border-b border-ink/8 px-4 py-3 text-sm leading-6 text-ink/80 md:px-5">Saving here does not change QuickBooks.</p>
                <TransactionList
                  {supabase}
                  {transactions}
                  {categories}
                  bind:filters
                  {drafts}
                  {nameOf}
                  {today}
                  {itemTitle}
                  manage={full}
                  say={(message) => (notice = message)}
                  onSaved={putTransaction}
                  onShare={shareTransaction}
                  onPosted={markPosted}
                />
              {:else}
                <p class="px-4 py-6 text-sm leading-6 text-ink/75 md:px-5">
                  {full ? "No transactions yet." : "There are no transactions for you right now."}
                </p>
              {/if}
            </div>
          </div>
        {:else}
          <div role="tabpanel" id="tabpanel-fc-standing" aria-labelledby="tab-fc-standing" aria-busy={refreshing || undefined}>
            <div class="rounded-card border border-ink/8 bg-white shadow-card">
              {#if standing.length}
                <StandingList {numbers} {requirements} onOpen={openStanding} />
              {:else}
                <p class="px-4 py-6 text-sm leading-6 text-ink/75 md:px-5">Nothing here yet.</p>
              {/if}
            </div>
          </div>
        {/if}
      </div>
    {/if}
  </section>

  {#if full}
    <ItemDrawer
      {supabase}
      target={itemTarget}
      {today}
      {ownerNames}
      {questions}
      {transactions}
      {drafts}
      {nameOf}
      onAnswered={putQuestion}
      onShowTransactions={showTransactions}
      onSaved={handleItemSaved}
      onDeleted={handleItemDeleted}
      onClose={handleClosed}
    />
    <StandingDrawer {supabase} target={standingTarget} onSaved={handleStandingSaved} onClose={handleClosed} />
    <QuestionDrawer
      {supabase}
      target={questionTarget}
      {items}
      onSaved={handleQuestionSaved}
      onDeleted={handleQuestionDeleted}
      onClose={handleClosed}
    />
    <PeopleDrawer {supabase} open={peopleOpen} {teamMembers} {nameOf} onClose={handleClosed} />
  {/if}
</div>

<style>
  /* Phones: every control is at least 44px tall, and fields are 16px so iOS
     does not zoom in on them. Set once here for the shared kit's buttons,
     tabs and drawers too, which are smaller on their own. */
  @media (width < 48rem) {
    .fc :global(:is(button, .input, .select)) {
      min-height: 2.75rem;
    }

    .fc :global(:is(.input, .select, .textarea)) {
      font-size: 1rem;
    }

    /* All four tabs fit across a 375px screen. */
    .fc :global([role="tablist"]) {
      gap: 0;
    }

    .fc :global([role="tab"]) {
      padding-inline: 0.4375rem;
      font-size: 0.8125rem;
    }

    /* The drawer's close button is an icon alone, so it needs the width too. */
    .fc :global(dialog header button) {
      display: grid;
      min-width: 2.75rem;
      place-items: center;
    }
  }
</style>
