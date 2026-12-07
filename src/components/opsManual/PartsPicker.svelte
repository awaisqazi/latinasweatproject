<!--
  "I'm opening the studio" and "I'm closing the studio", on the start screen
  and at the top of a running checklist. onchange(part, on). A shift is one
  or the other, never both: the page unticks the other one when one is ticked.
-->
<script>
  import Box from "./Box.svelte";

  let { parts = [], onchange, legend = "This shift", hideLegend = false, hint = "" } = $props();
</script>

<fieldset class="ops-parts">
  <legend class={hideLegend ? "ops-sr" : "ops-label"}>{legend}</legend>
  <label class="ops-tick">
    <input type="checkbox" checked={parts.includes("opening")} onchange={(e) => onchange("opening", e.currentTarget.checked)} />
    <Box />
    <span class="ops-tick__text">I'm opening the studio</span>
  </label>
  <label class="ops-tick">
    <input type="checkbox" checked={parts.includes("closing")} onchange={(e) => onchange("closing", e.currentTarget.checked)} />
    <Box />
    <span class="ops-tick__text">I'm closing the studio</span>
  </label>
  {#if hint}<p class="ops-hint">{hint}</p>{/if}
</fieldset>
