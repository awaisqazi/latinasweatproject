<!--
  Small centered dialog with up to three choices (native <dialog>), for
  drops that need a decision: "Assign and check off", "Assign only",
  "Cancel". Same look as the kit's ConfirmDialog.
-->
<script>
  import Button from "../ui/Button.svelte";

  let {
    open = false,
    title = "",
    message = "",
    choices = [], // [{ id, label, variant? }], the first is the default
    busy = false,
    onChoose = () => {}, // (id) => void
    onCancel = () => {},
  } = $props();

  let dialog = $state(null);
  const titleId = `choice-${Math.random().toString(36).slice(2)}`;

  $effect(() => {
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  });

  function cancelEvent(event) {
    event.preventDefault();
    if (!busy) onCancel();
  }
  function backdrop(event) {
    if (event.target === dialog && !busy) onCancel();
  }
</script>

<dialog
  bind:this={dialog}
  class="m-auto w-[min(92vw,28rem)] rounded-card border border-ink/10 bg-white p-0 text-ink shadow-pop backdrop:bg-ink/35"
  aria-labelledby={titleId}
  oncancel={cancelEvent}
  onclick={backdrop}
>
  {#if open}
    <div class="p-5">
      <h3 id={titleId} class="text-lg font-bold leading-tight">{title}</h3>
      {#if message}
        <p class="mt-2 text-sm leading-6 text-ink/75">{message}</p>
      {/if}
    </div>
    <div class="flex flex-col-reverse gap-2 border-t border-ink/8 px-5 py-3.5 sm:flex-row sm:justify-end">
      <Button variant="ghost" disabled={busy} onclick={onCancel}>Cancel</Button>
      {#each [...choices].reverse() as c (c.id)}
        <Button variant={c.variant || "secondary"} loading={busy && c.id === choices[0]?.id} disabled={busy} onclick={() => onChoose(c.id)}>
          {c.label}
        </Button>
      {/each}
    </div>
  {/if}
</dialog>
