<!--
  Compact "More" menu for the Schedule header (menu button pattern:
  arrow keys, Escape, click outside).
-->
<script>
  import { tick } from "svelte";
  import { ChevronDown } from "@lucide/svelte";

  let { items = [], label = "More" } = $props(); // [{ id, label, icon?, danger?, onSelect }]

  let open = $state(false);
  let root = $state(null);
  let trigger = $state(null);
  const buttons = $state([]);
  const menuId = `menu-${Math.random().toString(36).slice(2)}`;

  async function show(focusIndex = 0) {
    open = true;
    await tick();
    buttons[focusIndex]?.focus();
  }
  function hide(returnFocus = true) {
    open = false;
    if (returnFocus) trigger?.focus();
  }
  function toggle() {
    if (open) hide();
    else show(0);
  }
  function onTriggerKey(event) {
    if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      show(0);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      show(items.length - 1);
    }
  }
  function onMenuKey(event) {
    const i = buttons.indexOf(document.activeElement);
    if (event.key === "Escape") {
      event.preventDefault();
      hide();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      buttons[(i + 1) % items.length]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      buttons[(i - 1 + items.length) % items.length]?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      buttons[0]?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      buttons[items.length - 1]?.focus();
    } else if (event.key === "Tab") {
      hide(false);
    }
  }
  function pick(item) {
    hide(false);
    item.onSelect?.();
  }

  $effect(() => {
    if (!open) return;
    const onDown = (event) => {
      if (root && !root.contains(event.target)) hide(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  });
</script>

<div class="relative" bind:this={root}>
  <button
    bind:this={trigger}
    type="button"
    class="inline-flex min-h-10 items-center gap-1.5 rounded-control border border-ink/14 bg-white px-3.5 text-sm font-semibold text-ink shadow-card transition-colors hover:border-ink/30 hover:bg-ink/[0.03]"
    aria-haspopup="menu"
    aria-expanded={open}
    aria-controls={open ? menuId : undefined}
    onclick={toggle}
    onkeydown={onTriggerKey}
  >
    {label}
    <ChevronDown class="h-4 w-4 text-ink/60 transition-transform {open ? 'rotate-180' : ''}" aria-hidden="true" />
  </button>
  {#if open}
    <div
      id={menuId}
      role="menu"
      tabindex="-1"
      aria-label={label}
      class="absolute right-0 z-30 mt-1.5 w-64 rounded-card border border-ink/10 bg-white py-1.5 shadow-pop"
      onkeydown={onMenuKey}
    >
      {#each items as item, i (item.id)}
        {#if item.separator}
          <div class="my-1.5 border-t border-ink/8" role="separator"></div>
        {/if}
        <button
          bind:this={buttons[i]}
          type="button"
          role="menuitem"
          class="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm transition-colors focus:bg-ink/[0.05] focus:outline-none {item.danger ? 'text-red-700 hover:bg-red-50' : 'text-ink hover:bg-ink/[0.04]'}"
          onclick={() => pick(item)}
        >
          {#if item.icon}
            <item.icon class="h-4 w-4 shrink-0 {item.danger ? 'text-red-600' : 'text-ink/55'}" aria-hidden="true" />
          {/if}
          {item.label}
        </button>
      {/each}
    </div>
  {/if}
</div>
