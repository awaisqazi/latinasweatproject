<!--
  A manual list: Item = string | { text, items? }, nested up to 3 deep.
  `ordered` numbers the top level; nested levels of a numbered list use
  letters, then roman numerals. Used by the guide and under checklist tasks.

  `depth` is the visual level (the marker style): detail lines under a task
  start at 2. `level` counts the nesting from where this list started, so a
  task's own items still get all three levels.
-->
<script>
  import Text from "./Text.svelte";
  import Items from "./Items.svelte";
  import { arr } from "./format.js";

  let { items = [], ordered = false, depth = 1, level = 1, class: cls = "" } = $props();

  const list = $derived(
    arr(items)
      .map((it) => (typeof it === "string" ? { text: it, items: [] } : { text: typeof it?.text === "string" ? it.text : "", items: arr(it?.items) }))
      .filter((it) => it.text.trim()),
  );
</script>

{#if list.length}
  <svelte:element this={ordered ? "ol" : "ul"} class="ops-list ops-list--d{Math.min(depth, 4)} {cls}">
    {#each list as it}
      <li>
        <Text text={it.text} />
        {#if it.items.length && level < 3}<Items items={it.items} {ordered} depth={depth + 1} level={level + 1} />{/if}
      </li>
    {/each}
  </svelte:element>
{/if}
