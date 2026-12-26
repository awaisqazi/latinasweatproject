<!--
  Compliance, "Transactions": bank lines that need a category or a reason. A
  row opens in place; saving it opens the next one still to do, with focus in
  its first field, so a long list can be worked through from the keyboard.
  Nothing here changes QuickBooks.
-->
<script>
  import { tick } from "svelte";
  import { ChevronDown } from "@lucide/svelte";
  import Field from "../ui/Field.svelte";
  import AnswerBox from "./AnswerBox.svelte";
  import Toggle from "./Toggle.svelte";
  import {
    ANSWER_MAX,
    NEED_FILTERS,
    RECEIPTS,
    TRANSACTION,
    answeredBy,
    categoryGroups,
    changedAfterPosting,
    dayOf,
    filterTransactions,
    isClassified,
    nextOpenId,
    payeeName,
    signedAmount,
    transactionForm,
  } from "../../../lib/dashboard/complianceAnswers.js";
  import { formatDateOnlyLabel } from "../../../lib/dashboard/timeclock.js";

  let {
    supabase,
    transactions = [],
    categories = [],
    filters = $bindable(), // { need, showAnswered, search, itemId }
    itemTitle = () => "",
    drafts,
    nameOf,
    today = "",
    manage = false, // full access: sharing and "Entered in QuickBooks"
    say = () => {},
    onSaved = () => {},
    onShare = async () => "", // (row, value) => error
    onPosted = async () => "", // (row, value) => error
  } = $props();

  const uid = $props.id();
  let openId = $state("");
  let statusEl = $state();

  const rows = $derived(filterTransactions(transactions, filters));
  const hints = $derived(new Map(categories.map((category) => [category.name, category.hint || ""])));
  const countText = $derived(
    rows.length ? `${rows.length} ${rows.length === 1 ? "transaction" : "transactions"}` : "No transactions match.",
  );

  async function handleSaved(row, kept) {
    const next = nextOpenId(rows, row.id);
    onSaved(row);
    openId = next;
    const what = kept ? "Kept the other answer" : isClassified(row) ? "Saved" : "Saved, but it still needs a category";
    say(`${what}: ${payeeName(row)}, ${signedAmount(row.amount).shown}.${next ? "" : " That was the last one here."}`);
    await tick();
    if (!next) {
      statusEl?.focus();
      return;
    }
    document.getElementById(`${uid}-${next}-category`)?.focus({ preventScroll: true });
    document.getElementById(`${uid}-${next}-row`)?.scrollIntoView({ block: "nearest" });
  }
</script>

<div class="flex flex-col gap-x-6 gap-y-3 border-b border-ink/8 px-4 py-3 md:px-5 lg:flex-row lg:items-center">
  <div class="flex items-center gap-3 lg:w-60">
    <label class="shrink-0 text-sm font-semibold text-ink" for="{uid}-need">Show</label>
    <select id="{uid}-need" class="select min-w-0" bind:value={filters.need}>
      {#each NEED_FILTERS as need (need.id)}
        <option value={need.id}>{need.label}</option>
      {/each}
    </select>
  </div>
  <div class="flex items-center gap-3 lg:w-80">
    <label class="shrink-0 text-sm font-semibold text-ink" for="{uid}-search">Search</label>
    <input id="{uid}-search" type="search" class="input min-w-0" autocomplete="off" placeholder="Payee or description" bind:value={filters.search} />
  </div>
  <Toggle look="checkbox" label="Show answered" bind:checked={filters.showAnswered} />
</div>

{#if filters.itemId && itemTitle(filters.itemId)}
  <p class="border-b border-ink/8 px-4 py-2 text-sm leading-6 text-ink/80 md:px-5">
    Only the ones for "{itemTitle(filters.itemId)}".
    <button type="button" class="font-semibold text-accent-strong underline underline-offset-2 hover:no-underline" onclick={() => (filters.itemId = "")}>
      Show every transaction
    </button>
  </p>
{/if}

<p class="px-4 pt-3 text-sm leading-6 text-ink/65 outline-none md:px-5 {rows.length ? 'pb-1' : 'pb-5'}" role="status" tabindex="-1" bind:this={statusEl}>
  {countText}
</p>

<ul class="divide-y divide-ink/8">
  {#each rows as row (row.id)}
    {@const isOpen = openId === row.id}
    {@const amount = signedAmount(row.amount)}
    {@const date = formatDateOnlyLabel(row.txn_date)}
    {@const id = `${uid}-${row.id}`}
    <li id="{id}-row" class="scroll-mb-4 scroll-mt-20">
      <button
        type="button"
        class="flex min-h-11 w-full flex-wrap items-start gap-x-4 px-4 py-3 text-left transition-colors hover:bg-ink/[0.03] md:flex-nowrap md:px-5"
        aria-expanded={isOpen}
        aria-controls={isOpen ? id : undefined}
        data-fc-row={row.id}
        onclick={() => (openId = isOpen ? "" : row.id)}
      >
        <!-- Phones: date, amount and arrow on one line, the rest below them. -->
        <span class="shrink-0 text-sm leading-6 tabular-nums text-ink/65 max-md:flex-1 md:w-24">{date}</span>
        <span class="min-w-0 break-words max-md:order-last max-md:w-full md:flex-1">
          <span class="block text-[15px] font-semibold leading-6 text-ink">{payeeName(row)}</span>
          {#if row.reason}
            <span class="block max-w-3xl text-sm leading-5 text-ink/65">{row.reason}</span>
          {/if}
          {#if isClassified(row)}
            <span class="mt-1 block text-sm leading-5 text-ink">{row.category}{row.purpose ? `. ${row.purpose}` : ""}</span>
            <span class="block text-sm leading-5 text-ink/65">{answeredBy(row, nameOf, today)}</span>
          {:else if row.purpose}
            <span class="mt-1 block text-sm leading-5 text-ink">{row.purpose}</span>
          {/if}
          {#if changedAfterPosting(row)}
            <span class="block text-sm font-semibold leading-5 text-ink">The answer changed after it was entered in QuickBooks</span>
          {:else if row.posted_at}
            <span class="block text-sm leading-5 text-ink/65">Entered in QuickBooks {dayOf(row.posted_at, today)}</span>
          {/if}
          {#if drafts.has(row.id) && !isOpen}
            <span class="block text-sm font-semibold leading-5 text-ink">Not saved yet</span>
          {/if}
        </span>
        <span class="shrink-0 text-[15px] font-semibold leading-6 tabular-nums text-ink">
          <span aria-hidden="true">{amount.shown}</span><span class="sr-only">{amount.spoken}</span>
        </span>
        <ChevronDown class="mt-1 h-4 w-4 shrink-0 text-ink/50 transition-transform {isOpen ? 'rotate-180' : ''}" aria-hidden="true" />
      </button>

      {#if isOpen}
        <div {id} class="space-y-4 px-4 pb-5 pt-1 md:pl-[8.25rem] md:pr-14">
          {#if (row.payee && row.description) || row.suggested_category}
            <div class="text-sm leading-6 text-ink/85">
              {#if row.payee && row.description}
                <p class="break-words">On the bank line: {row.description}</p>
              {/if}
              {#if row.suggested_category}
                <p>Suggested category: {row.suggested_category}</p>
              {/if}
            </div>
          {/if}

          <AnswerBox
            {supabase}
            kind={TRANSACTION}
            {row}
            makeForm={transactionForm}
            {drafts}
            {nameOf}
            label="{payeeName(row)}, {date}, {amount.spoken}"
            onSaved={handleSaved}
          >
            {#snippet controls(form, busy)}
              <div class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_9rem]">
                <Field label="Category" id="{id}-category" hint={hints.get(form.category) || ""}>
                  <select id="{id}-category" class="select" bind:value={form.category} disabled={busy}>
                    <option value="">Not chosen</option>
                    {#each categoryGroups(categories, [row.category, transactionForm(row).category]) as group (group.id)}
                      <optgroup label={group.label}>
                        {#each group.names as name (name)}
                          <option value={name}>{name}</option>
                        {/each}
                      </optgroup>
                    {/each}
                  </select>
                </Field>
                <Field label="What was it for?" id="{id}-purpose">
                  <input id="{id}-purpose" type="text" class="input" autocomplete="off" maxlength={ANSWER_MAX} bind:value={form.purpose} disabled={busy} />
                </Field>
                <Field label="Receipt" id="{id}-receipt">
                  <select id="{id}-receipt" class="select" bind:value={form.receipt} disabled={busy}>
                    {#each RECEIPTS as receipt (receipt.id)}
                      <option value={receipt.id}>{receipt.label}</option>
                    {/each}
                  </select>
                </Field>
              </div>
            {/snippet}
          </AnswerBox>

          {#if manage}
            <div class="flex flex-wrap gap-x-8 border-t border-ink/8 pt-3">
              <Toggle label="Board can see this" checked={row.shared} onToggle={(value) => onShare(row, value)} />
              <Toggle look="checkbox" label="Entered in QuickBooks" checked={Boolean(row.posted_at)} onToggle={(value) => onPosted(row, value)} />
            </div>
          {/if}
        </div>
      {/if}
    </li>
  {/each}
</ul>
