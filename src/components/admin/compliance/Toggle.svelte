<!--
  Compliance: a labelled switch or checkbox. Bind `checked` in a form, or pass
  `onToggle` for one that saves at once: it returns an error in words, or "",
  and the control goes back if the save did not take.
-->
<script>
  import { tick } from "svelte";

  let {
    checked = $bindable(false),
    label,
    look = "switch", // switch | checkbox
    onToggle = null, // async (value) => error; the owner updates `checked`
  } = $props();

  let busy = false;
  let error = $state("");

  async function change(event) {
    const input = event.currentTarget;
    if (!onToggle) {
      checked = input.checked;
      return;
    }
    if (!busy) {
      busy = true;
      error = "";
      error = (await onToggle(input.checked)) || "";
      busy = false;
      await tick();
    }
    input.checked = checked;
  }
</script>

<div>
  <label class="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-semibold text-ink">
    {#if look === "switch"}
      <span class="relative inline-flex h-5 w-9 shrink-0 items-center">
        <input type="checkbox" role="switch" class="peer sr-only" {checked} onchange={change} />
        <span class="absolute inset-0 rounded-full bg-ink/25 transition-colors peer-checked:bg-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent"></span>
        <span class="absolute left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform peer-checked:translate-x-4"></span>
      </span>
    {:else}
      <input type="checkbox" class="h-5 w-5 shrink-0 accent-[var(--color-accent)] md:h-4 md:w-4" {checked} onchange={change} />
    {/if}
    {label}
  </label>
  {#if error}
    <p class="pb-2 text-sm leading-6 text-red-700" role="alert">{error}</p>
  {/if}
</div>
