<!--
  A letter block: a template people send as written. Line breaks are kept;
  "Copy" puts the plain text (no ** markers) on the clipboard and confirms
  with "Copied". Without clipboard access it selects the text instead.
-->
<script>
  import Text from "./Text.svelte";
  import { plain } from "../../lib/opsManual/text.js";

  let { title = "", text = "", id = "" } = $props();

  let done = $state("");
  let body = $state(null);
  let timer;

  async function copy() {
    clearTimeout(timer);
    try {
      await navigator.clipboard.writeText(plain(text));
      done = "Copied";
    } catch {
      try {
        const range = document.createRange();
        range.selectNodeContents(body);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        done = "Selected. Copy it from your menu.";
      } catch {
        done = "Select the text to copy it.";
      }
    }
    timer = setTimeout(() => (done = ""), 3000);
  }
</script>

<div class="ops-letter" {id}>
  <div class="ops-letter__head">
    <h3 class="ops-h3">{title}</h3>
    <button type="button" class="ops-textbtn ops-noprint" onclick={copy}>{done || "Copy"}</button>
  </div>
  <div class="ops-letter__text" bind:this={body}><Text {text} /></div>
  <span class="ops-sr" aria-live="polite">{done}</span>
</div>
