<!--
  One section's blocks in the guide: p, note, heading, list, letter, tasks.
  Unknown block types are skipped. Headings arrive with `anchor` already set
  by OpsGuideApp (#<section id>-<slug>); tasks blocks use their own id.
  In the guide a tasks block reads as a titled list.

  Two or more cleaning (Maintenance) task lists in a row, with any note
  blocks between them, are kept together as one run of short room lists:
  one column on phones, two columns on wide screens (ops.css .ops-rooms),
  each note across both columns so the reading order never changes. The rule
  reads the block's part only; no section id or text is assumed.
-->
<script>
  import Text from "./Text.svelte";
  import Items from "./Items.svelte";
  import Letter from "./Letter.svelte";
  import { arr, str } from "./format.js";

  let { blocks = [] } = $props();

  const list = $derived(arr(blocks).filter((b) => b && typeof b === "object"));

  const isRoom = (b) => b.type === "tasks" && b.part === "cleaning" && arr(b.items).length > 0;
  const isNote = (b) => b.type === "note" && !!str(b.text);

  // [{ rooms: false, b } | { rooms: true, blocks }]
  const units = $derived.by(() => {
    const out = [];
    let i = 0;
    while (i < list.length) {
      if (isRoom(list[i])) {
        let last = i;
        let count = 0;
        for (let j = i; j < list.length && (isRoom(list[j]) || isNote(list[j])); j++) {
          if (isRoom(list[j])) {
            last = j;
            count++;
          }
        }
        if (count >= 2) {
          out.push({ rooms: true, blocks: list.slice(i, last + 1) });
          i = last + 1;
          continue;
        }
      }
      out.push({ rooms: false, b: list[i] });
      i++;
    }
    return out;
  });
</script>

{#snippet one(b)}
  {#if b.type === "p" && str(b.text)}
    <p class="ops-p"><Text text={b.text} /></p>
  {:else if b.type === "note" && str(b.text)}
    <p class="ops-note"><Text text={b.text} /></p>
  {:else if b.type === "heading" && str(b.text)}
    <h3 class="ops-h3 ops-anchor" id={b.anchor || undefined}><Text text={b.text} /></h3>
  {:else if b.type === "list"}
    <Items items={b.items} ordered={b.ordered === true} />
  {:else if b.type === "letter" && str(b.text)}
    <Letter title={b.title} text={b.text} />
  {:else if b.type === "tasks" && arr(b.items).length}
    <section class="ops-tasks ops-anchor" id={str(b.id) || undefined}>
      {#if str(b.title)}<h3 class="ops-h3">{b.title}</h3>{/if}
      <ul class="ops-list ops-list--d1 ops-tasklist">
        {#each arr(b.items).filter((t) => typeof t?.text === "string" && t.text.trim()) as t}
          <li>
            <Text text={t.text} />{#if t.lead === true}{" "}<span class="ops-lead">(lead)</span>{/if}
            {#if arr(t.items).length}<Items items={t.items} depth={2} />{/if}
          </li>
        {/each}
      </ul>
    </section>
  {/if}
{/snippet}

<div class="ops-blocks">
  {#each units as u}
    {#if u.rooms}
      <div class="ops-rooms">
        {#each u.blocks as b}{@render one(b)}{/each}
      </div>
    {:else}
      {@render one(u.b)}
    {/if}
  {/each}
</div>
