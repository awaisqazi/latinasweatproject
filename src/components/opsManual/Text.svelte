<!--
  One string of manual text: plain words, **bold**, and bare https links and
  email addresses, from segments() in src/lib/opsManual/text.js. Rendered as
  text nodes and <a> elements only, never {@html}.
-->
<script>
  import { segments } from "../../lib/opsManual/text.js";

  let { text = "" } = $props();

  const segs = $derived(segments(text));
</script>

{#each segs as s}{#if s.kind === "bold"}<strong>{s.text}</strong>{:else if s.kind === "link"}{#if s.external}<a class="ops-inl" href={s.href} target="_blank" rel="noopener">{#if s.bold}<strong>{s.text}</strong>{:else}{s.text}{/if}</a>{:else}<a class="ops-inl ops-mail" href={s.href}>{#if s.bold}<strong>{s.text}</strong>{:else}{s.text}{/if}</a>{/if}{:else}{s.text}{/if}{/each}
