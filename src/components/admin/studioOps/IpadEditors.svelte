<!--
  Shift Tasks: the "iPad access" tab. The people whose badge may save a change
  to the task list on the time clock iPad (studio_ops_editors_list), each with
  who added them and a Remove button, and a select to give someone access.
  Add and remove save at once (no confirm); the parent calls
  studio_ops_editors_set and passes back the lists, `busy` while it waits and
  a `notice` for the polite status line.
  Names are rendered as text, never {@html}.
-->
<script>
  import Banner from "../ui/Banner.svelte";
  import SkeletonCard from "../ui/SkeletonCard.svelte";
  import { chicagoDate, formatDay, hasText } from "../../../lib/dashboard/studioOps.js";

  let {
    editors = [],
    people = [],
    phase = "loading", // loading | ready | error
    error = "",
    busy = false,
    notice = "",
    today = "",
    onAdd = () => {},
    onRemove = () => {},
    onRetry = () => {},
    onDismiss = () => {},
  } = $props();

  let picked = $state("");

  const editorIds = $derived(new Set(editors.map((e) => String(e.id).toLowerCase())));
  const choices = $derived(people.filter((p) => !editorIds.has(String(p.id).toLowerCase())));

  // A person who became an editor elsewhere (or left the time clock) is no longer a choice.
  $effect(() => {
    if (picked && !choices.some((p) => p.id === picked)) picked = "";
  });

  /** "Added by Ana Rivera on Mon, Dec 7", "Added on Mon, Dec 7", or "". */
  function addedLine(editor) {
    const day = formatDay(chicagoDate(editor?.added_at), today);
    const by = hasText(editor?.added_by_name) ? ` by ${editor.added_by_name.trim()}` : "";
    if (!day) return by ? `Added${by}` : "";
    return `Added${by} on ${day}`;
  }

  function add() {
    if (!picked || busy) return;
    const id = picked;
    picked = "";
    onAdd(id);
  }

  const linkClass =
    "min-h-11 shrink-0 rounded-control px-3 text-sm font-semibold text-accent-strong underline-offset-2 hover:underline disabled:cursor-not-allowed disabled:text-ink/35 disabled:no-underline";
</script>

<section aria-labelledby="st-ipad-title" aria-busy={phase === "loading" || busy || undefined}>
  <h4 id="st-ipad-title" class="sr-only">iPad access</h4>
  <p class="text-sm leading-6 text-ink/70">
    On the time clock iPad, a change to the task list is saved only after one of these people scans their badge, and their name goes on the
    change. Anyone with Shift Checklists access can change tasks here on the website without a badge.
  </p>

  {#if phase === "loading"}
    <SkeletonCard lines={4} class="mt-4 border-0 p-0 shadow-none" />
  {:else if phase === "error"}
    <Banner tone="error" class="mt-4" message={error} onRetry={onRetry} />
  {:else}
    {#if error}
      <Banner tone="error" class="mt-4" message={error} onDismiss={onDismiss} />
    {/if}

    {#if editors.length}
      <ul class="mt-3 divide-y divide-ink/8">
        {#each editors as editor (editor.id)}
          {@const added = addedLine(editor)}
          <li class="flex items-start gap-2 py-2">
            <div class="min-w-0 flex-1 py-1.5">
              <p class="break-words text-sm leading-6 text-ink">{editor.name}</p>
              {#if added}<p class="text-xs leading-5 text-ink/65">{added}</p>{/if}
            </div>
            <button type="button" class={linkClass} disabled={busy} onclick={() => onRemove(editor.id)}>
              Remove<span class="sr-only"> {editor.name}</span>
            </button>
          </li>
        {/each}
      </ul>
    {:else}
      <p class="mt-3 text-sm leading-6 text-ink/70">Nobody yet. Until someone is added, the task list cannot be changed from the iPad.</p>
    {/if}

    <div class="mt-4 flex flex-wrap items-end gap-3">
      <div class="min-w-0">
        <label for="st-ipad-person" class="block text-sm font-semibold text-ink">Give access to</label>
        <select id="st-ipad-person" class="input mt-1.5 min-h-11" bind:value={picked} disabled={busy || !choices.length}>
          <option value="">{choices.length ? "Pick a person" : "Everyone on the time clock has access"}</option>
          {#each choices as person (person.id)}
            <option value={person.id}>{person.name}</option>
          {/each}
        </select>
      </div>
      <button type="button" class={linkClass} disabled={!picked || busy} onclick={add}>Give access</button>
    </div>
  {/if}

  <p class="mt-2 min-h-5 text-sm text-ink/65" role="status" aria-live="polite">{notice}</p>
</section>
