<!--
  One tick row on /checklist: the whole row is the label of a real checkbox.
  Text, "(lead)", the chair's note as a quiet second line, the manual's detail
  lines, and "Ana R., 9:12 AM" when someone else did a shared task.
  The parent owns the state: onchange gets the change event and decides.
-->
<script>
  import Text from "./Text.svelte";
  import Items from "./Items.svelte";
  import Box from "./Box.svelte";

  let { text = "", items = [], lead = false, note = "", by = "", done = false, onchange } = $props();
</script>

<label class="ops-task" class:is-done={done}>
  <input type="checkbox" checked={done} {onchange} />
  <Box />
  <span class="ops-task__body">
    <span class="ops-task__text"><Text {text} />{#if lead}{" "}<span class="ops-lead">(lead)</span>{/if}</span>
    {#if note}<span class="ops-task__note">{note}</span>{/if}
    {#if items.length}<Items {items} depth={2} class="ops-task__items" />{/if}
    {#if by}<span class="ops-task__by">{by}</span>{/if}
  </span>
</label>
