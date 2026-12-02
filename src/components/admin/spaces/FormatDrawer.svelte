<!--
  Rooms & Formats tab: edit one class format (or add one) in a slide-over.
  Names come from the database: text only, never {@html}.
-->
<script>
  import { untrack } from "svelte";
  import { Trash2, TriangleAlert } from "@lucide/svelte";
  import SlideOver from "../marketing/SlideOver.svelte";
  import Banner from "../ui/Banner.svelte";
  import Button from "../ui/Button.svelte";
  import ConfirmDialog from "../ui/ConfirmDialog.svelte";
  import { CLASS_ROOMS, ROOM_SHORT } from "../../../lib/dashboard/spacesAdmin.js";
  import { deleteFormat, nameKey, saveFormat, suggestShortName } from "../../../lib/dashboard/scheduleBuilder.js";
  import { plural } from "./scheduleUi.js";

  let {
    supabase,
    target = null, // { id } for an existing format, { isNew: true, name?, room? } for a new one
    formats = [],
    usage = new Map(), // format id -> { instructors, weekly }
    planName = "",
    onClose = () => {},
    onSaved = () => {},
    onDeleted = () => {},
  } = $props();

  let drawerOpen = $state(false);
  let original = $state.raw(null);
  let form = $state({ name: "", short_name: "", duration_minutes: 60, room: CLASS_ROOMS[0], active: true });
  let saving = $state(false);
  let deleting = $state(false);
  let confirmingDelete = $state(false);
  let error = $state("");

  $effect(() => {
    const next = target;
    untrack(() => {
      if (next) init(next);
    });
  });

  function init(next) {
    const row = next.id ? formats.find((f) => f.id === next.id) || null : null;
    original = row;
    form = {
      name: row?.name || next.name || "",
      short_name: row?.short_name || (next.name ? suggestShortName(next.name) || "" : ""),
      duration_minutes: Number(row?.duration_minutes) || 60,
      room: row?.room || next.room || CLASS_ROOMS[0],
      active: row ? row.active !== false : true,
    };
    error = "";
    saving = false;
    deleting = false;
    confirmingDelete = false;
    drawerOpen = true;
  }

  const isNew = $derived(!original);
  const busy = $derived(saving || deleting);
  const use = $derived(original ? usage.get(original.id) || { instructors: 0, weekly: 0 } : { instructors: 0, weekly: 0 });
  const renamed = $derived(!!original && !!form.name.trim() && nameKey(form.name) !== nameKey(original.name));
  const moved = $derived(!!original && form.room !== original.room);
  const shortPlaceholder = $derived(suggestShortName(form.name) || form.name.trim() || "Yoga Sculpt");

  async function save() {
    if (busy) return;
    error = "";
    saving = true;
    const sortOrder = original
      ? original.sort_order
      : Math.max(0, ...formats.map((f) => Number(f.sort_order) || 0)) + 1;
    const res = await saveFormat(supabase, { ...form, id: original?.id, sort_order: sortOrder });
    saving = false;
    if (res.error) {
      error = res.error;
      return;
    }
    const prev = original;
    drawerOpen = false;
    onSaved(res.data, prev);
  }

  async function confirmDelete() {
    if (!original || deleting) return;
    deleting = true;
    error = "";
    const res = await deleteFormat(supabase, original.id);
    deleting = false;
    confirmingDelete = false;
    if (res.error) {
      error = res.error;
      return;
    }
    const gone = original;
    drawerOpen = false;
    onDeleted(gone);
  }

  function requestClose() {
    if (busy) return;
    drawerOpen = false;
  }
  function handleClosed() {
    drawerOpen = false;
    onClose();
  }

  const fid = (name) => `format-${name}`;
</script>

<SlideOver
  open={drawerOpen}
  title={isNew ? "New format" : original?.name || "Format"}
  eyebrow={isNew ? "Rooms & Formats" : `Class format · ${ROOM_SHORT[original?.room] || ""}`}
  width="min(100vw, 32rem)"
  closeLabel="Close format editor"
  closeDisabled={busy}
  onClose={requestClose}
  onClosed={handleClosed}
>
  {#if target}
    <div class="flex min-h-full flex-col text-ink">
      <div class="flex-1 space-y-5 px-5 py-5">
        {#if error}
          <Banner tone="error" message={error} onDismiss={() => (error = "")} />
        {/if}

        {#if !isNew}
          <p class="text-sm tabular-nums text-ink/70">
            {plural(use.instructors, "instructor")} checked off{planName ? ` · ${use.weekly} a week on the ${planName} plan` : ""}
          </p>
        {/if}

        <div>
          <label class="block text-sm font-semibold" for={fid("name")}>Name</label>
          <input id={fid("name")} class="input mt-1.5" autocomplete="off" maxlength="120" placeholder="As it appears in MarianaTek" bind:value={form.name} />
          <p class="mt-1.5 text-[12.5px] leading-5 {renamed ? 'text-amber-900' : 'text-ink/65'}">
            {renamed
              ? `Saving renames ${original.name} on every plan, so the schedule shows the new name.`
              : "Keep it the same as MarianaTek. A new name carries into the schedule on its own."}
          </p>
        </div>

        <div class="grid gap-4 sm:grid-cols-[1fr_8rem]">
          <div>
            <label class="block text-sm font-semibold" for={fid("short")}>Short name <span class="font-normal text-ink/60">(optional)</span></label>
            <input id={fid("short")} class="input mt-1.5" autocomplete="off" maxlength="40" placeholder={shortPlaceholder} bind:value={form.short_name} />
            <p class="mt-1.5 text-[12.5px] text-ink/65">Shown on the timetable.</p>
          </div>
          <div>
            <label class="block text-sm font-semibold" for={fid("minutes")}>Minutes</label>
            <input id={fid("minutes")} type="number" min="15" max="480" step="5" class="input mt-1.5 tabular-nums" bind:value={form.duration_minutes} />
          </div>
        </div>

        <fieldset>
          <legend class="text-sm font-semibold">Room</legend>
          <div class="mt-2 grid gap-2 sm:grid-cols-2">
            {#each CLASS_ROOMS as room (room)}
              <label
                class="flex cursor-pointer items-center gap-2.5 rounded-control border px-3.5 py-2.5 text-sm transition-colors {form.room === room
                  ? 'border-accent/60 bg-accent-soft font-semibold'
                  : 'border-ink/10 hover:border-ink/25'}"
              >
                <input type="radio" name={fid("room")} value={room} class="h-4 w-4 accent-[var(--color-accent)]" bind:group={form.room} />
                {room}
              </label>
            {/each}
          </div>
          {#if moved}
            <p class="mt-2.5 flex items-start gap-2 rounded-control border border-amber-200 bg-amber-50 px-3 py-2.5 text-[13px] leading-5 text-amber-900">
              <TriangleAlert class="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
              {use.weekly
                ? `The ${plural(use.weekly, "class", "classes")} already on the ${planName} plan stay in ${ROOM_SHORT[original.room]} and get flagged until someone moves them.`
                : `Classes already on a plan stay where they are and get flagged until someone moves them.`}
            </p>
          {/if}
        </fieldset>

        <label class="flex cursor-pointer items-start gap-3 border-t border-ink/10 pt-5">
          <span class="relative mt-0.5 inline-flex h-5 w-9 shrink-0 items-center">
            <input type="checkbox" role="switch" class="peer sr-only" bind:checked={form.active} />
            <span class="absolute inset-0 rounded-full bg-ink/15 transition-colors peer-checked:bg-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent"></span>
            <span class="absolute left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform peer-checked:translate-x-4"></span>
          </span>
          <span class="min-w-0 text-sm leading-5">
            <span class="font-semibold">{form.active ? "Active" : "Archived"}</span>
            <span class="block text-[12.5px] text-ink/65">Archived formats stay on existing plans but cannot be picked for new classes.</span>
          </span>
        </label>
      </div>

      <footer class="sticky bottom-0 flex items-center justify-between gap-3 border-t border-ink/10 bg-white px-5 py-3.5">
        <div>
          {#if !isNew}
            <Button variant="ghost" icon={Trash2} disabled={busy} onclick={() => (confirmingDelete = true)} class="!text-red-700 hover:!bg-red-50">
              Delete
            </Button>
          {/if}
        </div>
        <div class="flex items-center gap-2">
          <Button variant="ghost" disabled={busy} onclick={requestClose}>Cancel</Button>
          <Button variant="primary" loading={saving} disabled={busy || !form.name.trim()} onclick={save}>{isNew ? "Add format" : "Save"}</Button>
        </div>
      </footer>
    </div>
  {/if}
</SlideOver>

<ConfirmDialog
  open={confirmingDelete}
  title={original ? `Delete ${original.name}?` : "Delete this format?"}
  message={original
    ? `Its check marks come off every instructor (${plural(use.instructors, "person", "people")} now). Classes already on a plan keep the name and get flagged until someone picks another format. To keep it out of new classes without losing anything, archive it instead.`
    : ""}
  confirmLabel="Delete format"
  tone="danger"
  busy={deleting}
  onConfirm={confirmDelete}
  onCancel={() => (confirmingDelete = false)}
/>
