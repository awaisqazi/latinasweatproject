<!--
  Shift Tasks: the "Changes" tab. Every change to an assigned task, newest
  first, from studio_ops_assign_history (loadHistory): who made it, what
  changed in words (describeChange), when, and whether it was made on the
  website, on the time clock iPad or by a script. The parent loads the pages
  and passes them in; "Show older changes" asks it for the next one.
  Names and task words are rendered as text, never {@html}.
-->
<script>
  import Banner from "../ui/Banner.svelte";
  import SkeletonCard from "../ui/SkeletonCard.svelte";
  import { describeChange } from "../../../lib/dashboard/shiftTasks.js";

  let {
    entries = [],
    phase = "loading", // loading | ready | error
    error = "",
    today = "",
    coordinators = [],
    doc = null,
    canLoadMore = false,
    loadingMore = false,
    onRetry = () => {},
    onMore = () => {},
  } = $props();

  const rows = $derived(entries.map((e) => ({ id: e.id, ...describeChange(e, { today, coordinators, doc }) })));

  const linkClass =
    "min-h-11 shrink-0 rounded-control px-3 text-sm font-semibold text-accent-strong underline-offset-2 hover:underline disabled:cursor-not-allowed disabled:text-ink/35 disabled:no-underline";
</script>

<section aria-labelledby="st-changes-title" aria-busy={phase === "loading" || loadingMore || undefined}>
  <h4 id="st-changes-title" class="sr-only">Changes</h4>
  <p class="text-sm leading-6 text-ink/70">
    Every change to an assigned task, newest first: who made it, when, and whether it was made here or on the time clock iPad.
  </p>

  {#if phase === "loading"}
    <SkeletonCard lines={5} class="mt-4 border-0 p-0 shadow-none" />
  {:else if phase === "error"}
    <Banner tone="error" class="mt-4" message={error} onRetry={onRetry} />
  {:else if !rows.length}
    <p class="mt-3 text-sm leading-6 text-ink/70">No changes yet. From now on, every change to a shift task is listed here.</p>
  {:else}
    <ul class="mt-3 divide-y divide-ink/8">
      {#each rows as row (row.id)}
        <li class="py-3">
          <p class="break-words text-sm leading-6 text-ink">
            {row.who} {row.verb} <span class="font-semibold">{row.title}</span>{#if row.rest}{" "}{row.rest}{/if}
          </p>
          {#each row.details as line, i (i)}
            <p class="break-words text-sm leading-6 text-ink/75">{line}</p>
          {/each}
          <p class="text-xs leading-5 text-ink/60">{[row.when, row.where].filter(Boolean).join(" · ")}</p>
        </li>
      {/each}
    </ul>
    {#if error}
      <Banner tone="error" class="mt-3" message={error} onRetry={onMore} />
    {/if}
    {#if canLoadMore}
      <div class="mt-2">
        <button type="button" class={linkClass} disabled={loadingMore} onclick={onMore}>
          {loadingMore ? "Loading older changes" : "Show older changes"}
        </button>
      </div>
    {/if}
  {/if}
</section>
