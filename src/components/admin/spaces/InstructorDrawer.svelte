<!--
  Instructors tab: one instructor's profile in a slide-over (or a new one).
  Check marks on an existing profile save as they are ticked; on a new
  profile they save with it. Names, notes and formats come from the
  database: text only, never {@html}.
-->
<script>
  import { untrack } from "svelte";
  import { Trash2 } from "@lucide/svelte";
  import SlideOver from "../marketing/SlideOver.svelte";
  import Banner from "../ui/Banner.svelte";
  import Button from "../ui/Button.svelte";
  import ConfirmDialog from "../ui/ConfirmDialog.svelte";
  import InstructorAvatar from "./InstructorAvatar.svelte";
  import {
    deleteInstructor,
    nameKey,
    saveInstructor,
    shortFormatName,
    slotLabel,
  } from "../../../lib/dashboard/scheduleBuilder.js";
  import { plural } from "./scheduleUi.js";

  let {
    supabase,
    target = null, // { id } for an existing instructor, { isNew: true } for a new one
    roster = null,
    groups = [], // [{ room, label, formats }] active formats per room
    load = new Map(),
    planName = "", // "December", or "" when there is no plan
    typeStats = [],
    onToggle = async () => {},
    onClose = () => {},
    onSaved = () => {},
    onDeleted = () => {},
  } = $props();

  const STATUSES = [
    { value: "active", label: "Active", hint: "Teaching now. Suggested for open classes." },
    { value: "paused", label: "Paused", hint: "On a break. Not suggested for classes." },
    { value: "former", label: "Former", hint: "No longer teaching. Not suggested for classes." },
  ];

  let drawerOpen = $state(false);
  let personId = $state(null);
  let form = $state({ name: "", email: "", phone: "", status: "active", weekly_max: "", notes: "" });
  let newChecks = $state.raw(new Set());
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
    const person = next.id ? roster?.instructorById?.get(next.id) : null;
    personId = person?.id || null;
    form = {
      name: person?.name || "",
      email: person?.email || "",
      phone: person?.phone || "",
      status: person?.status || "active",
      weekly_max: person?.weekly_max ?? "",
      notes: person?.notes || "",
    };
    newChecks = new Set();
    error = "";
    saving = false;
    deleting = false;
    confirmingDelete = false;
    drawerOpen = true;
  }

  // The live roster row, so check marks follow the cards.
  const person = $derived(personId ? roster?.instructorById?.get(personId) || null : null);
  const isNew = $derived(!personId);
  const busy = $derived(saving || deleting);
  const renamed = $derived(!!person && nameKey(form.name) !== nameKey(person.name) && !!form.name.trim());

  const planSlots = $derived(person ? load.get(nameKey(person.name)) || [] : []);
  const history = $derived.by(() => {
    if (!person) return [];
    const key = nameKey(person.name);
    return (typeStats || [])
      .filter((r) => nameKey(r.instructor) === key)
      .sort((a, b) => Number(b.sessions) - Number(a.sessions) || String(a.class_type).localeCompare(String(b.class_type)));
  });

  const title = $derived(isNew ? "New instructor" : person?.name || "Instructor");

  function isChecked(format) {
    return isNew ? newChecks.has(format.id) : !!person?.formatIds?.has(format.id);
  }

  function tick(format, on) {
    if (isNew) {
      const next = new Set(newChecks);
      if (on) next.add(format.id);
      else next.delete(format.id);
      newChecks = next;
      return;
    }
    if (person) onToggle(person, format, on);
  }

  async function save() {
    if (busy) return;
    error = "";
    saving = true;
    const res = await saveInstructor(supabase, { id: personId || undefined, ...form });
    saving = false;
    if (res.error) {
      error = res.error;
      return;
    }
    const prev = person;
    const checks = isNew ? [...newChecks] : [];
    drawerOpen = false;
    onSaved(res.data, { prev, checks });
  }

  async function confirmDelete() {
    if (!person || deleting) return;
    deleting = true;
    error = "";
    const res = await deleteInstructor(supabase, person.id);
    deleting = false;
    confirmingDelete = false;
    if (res.error) {
      error = res.error;
      return;
    }
    const gone = person;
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

  function avg(value) {
    const n = Number(value);
    return Number.isFinite(n) ? Math.round(n) : 0;
  }

  const fid = (name) => `instructor-${name}`;
</script>

<SlideOver
  open={drawerOpen}
  {title}
  eyebrow={isNew ? "Instructors" : "Instructor profile"}
  width="min(100vw, 34rem)"
  closeLabel="Close instructor profile"
  closeDisabled={busy}
  onClose={requestClose}
  onClosed={handleClosed}
>
  {#if target}
    <div class="flex min-h-full flex-col text-ink">
      <div class="flex-1 space-y-6 px-5 py-5">
        {#if error}
          <Banner tone="error" message={error} onDismiss={() => (error = "")} />
        {/if}

        <div class="flex items-center gap-3.5">
          <InstructorAvatar name={form.name.trim() || person?.name || ""} size={56} />
          <div class="min-w-0 flex-1">
            <label class="block text-sm font-semibold" for={fid("name")}>Full name</label>
            <input
              id={fid("name")}
              class="input mt-1.5"
              autocomplete="off"
              maxlength="120"
              placeholder="First and last name"
              bind:value={form.name}
            />
          </div>
        </div>
        {#if !isNew}
          <p class="-mt-4 text-[12.5px] leading-5 {renamed ? 'text-amber-900' : 'text-ink/65'}">
            {renamed
              ? `Saving renames ${person.name} on every plan, so the schedule shows the new name.`
              : "A new name carries into the schedule on its own."}
          </p>
        {/if}

        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label class="block text-sm font-semibold" for={fid("email")}>Email <span class="font-normal text-ink/60">(optional)</span></label>
            <input id={fid("email")} type="email" class="input mt-1.5" autocomplete="off" bind:value={form.email} />
          </div>
          <div>
            <label class="block text-sm font-semibold" for={fid("phone")}>Phone <span class="font-normal text-ink/60">(optional)</span></label>
            <input id={fid("phone")} type="tel" class="input mt-1.5" autocomplete="off" bind:value={form.phone} />
          </div>
        </div>

        <fieldset>
          <legend class="text-sm font-semibold">Status</legend>
          <div class="mt-2 space-y-1.5">
            {#each STATUSES as s (s.value)}
              <label
                class="flex cursor-pointer items-start gap-3 rounded-control border px-3.5 py-2.5 transition-colors {form.status === s.value
                  ? 'border-accent/60 bg-accent-soft'
                  : 'border-ink/10 hover:border-ink/25'}"
              >
                <input type="radio" name={fid("status")} value={s.value} class="mt-0.5 h-4 w-4 shrink-0 accent-[var(--color-accent)]" bind:group={form.status} />
                <span class="min-w-0 text-sm leading-5">
                  <span class="font-semibold">{s.label}</span>
                  <span class="block text-[12.5px] text-ink/65">{s.hint}</span>
                </span>
              </label>
            {/each}
          </div>
        </fieldset>

        <div>
          <label class="block text-sm font-semibold" for={fid("max")}>Weekly max <span class="font-normal text-ink/60">(optional)</span></label>
          <input
            id={fid("max")}
            type="number"
            min="1"
            max="40"
            step="1"
            class="input mt-1.5 !w-28 tabular-nums"
            aria-describedby={fid("max-hint")}
            bind:value={form.weekly_max}
          />
          <p id={fid("max-hint")} class="mt-1.5 text-[12.5px] text-ink/65">Suggest at most this many classes a week. Leave it empty for no limit.</p>
        </div>

        <section class="border-t border-ink/10 pt-5" aria-labelledby={fid("formats-title")}>
          <div class="flex items-baseline justify-between gap-3">
            <h4 id={fid("formats-title")} class="text-base font-bold">Formats they teach</h4>
            <p class="text-[12.5px] text-ink/60">{isNew ? "Saved with the profile" : "Saves as you tick"}</p>
          </div>
          <p class="mt-1 text-[12.5px] leading-5 text-ink/65">The Schedule tab suggests them for open classes in these formats.</p>
          <div class="mt-3 space-y-4">
            {#each groups as group (group.room)}
              <fieldset class="min-w-0">
                <legend class="mb-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink/55">{group.label}</legend>
                {#if group.formats.length}
                  <div class="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
                    {#each group.formats as format (format.id)}
                      {@const on = isChecked(format)}
                      <label class="flex min-h-8 min-w-0 cursor-pointer items-center gap-2.5 text-sm" title={format.name}>
                        <input
                          type="checkbox"
                          class="h-4 w-4 shrink-0 cursor-pointer accent-[var(--color-accent)]"
                          checked={on}
                          aria-label={`${form.name.trim() || "This instructor"} teaches ${format.name}`}
                          onchange={(e) => tick(format, e.currentTarget.checked)}
                        />
                        <span class="min-w-0 truncate {on ? 'font-semibold text-ink' : 'text-ink/65'}" aria-hidden="true">{shortFormatName(format.name, roster)}</span>
                      </label>
                    {/each}
                  </div>
                {:else}
                  <p class="text-[13px] text-ink/55">No formats in this room yet.</p>
                {/if}
              </fieldset>
            {/each}
          </div>
        </section>

        {#if !isNew}
          <section class="border-t border-ink/10 pt-5" aria-labelledby={fid("plan-title")}>
            <h4 id={fid("plan-title")} class="text-base font-bold">
              {planName ? `On the ${planName} plan` : "On the plan"}
              {#if planSlots.length}<span class="ml-1 text-sm font-normal text-ink/60">{plural(planSlots.length, "class", "classes")} a week</span>{/if}
            </h4>
            {#if planSlots.length}
              <ul class="mt-2 divide-y divide-ink/[0.07]">
                {#each planSlots as slot (slot.id)}
                  <li class="flex items-baseline justify-between gap-3 py-2 text-sm">
                    <span class="tabular-nums text-ink/80">{slotLabel(slot)}</span>
                    <span class="min-w-0 truncate text-right font-semibold" title={slot.class_type}>{shortFormatName(slot.class_type, roster)}</span>
                  </li>
                {/each}
              </ul>
            {:else}
              <p class="mt-1.5 text-sm text-ink/65">
                {planName ? `No classes on the ${planName} plan.` : "There is no plan yet."}
              </p>
            {/if}
          </section>

          {#if history.length}
            <section class="border-t border-ink/10 pt-5" aria-labelledby={fid("history-title")}>
              <h4 id={fid("history-title")} class="text-base font-bold">Class history</h4>
              <p class="mt-0.5 text-[12.5px] text-ink/65">From uploaded MarianaTek sessions.</p>
              <ul class="mt-2 divide-y divide-ink/[0.07]">
                {#each history as row (row.class_type)}
                  <li class="flex items-baseline justify-between gap-3 py-2 text-sm">
                    <span class="min-w-0 truncate font-semibold" title={row.class_type}>{shortFormatName(row.class_type, roster)}</span>
                    <span class="shrink-0 tabular-nums text-ink/70">
                      {plural(Number(row.sessions) || 0, "class", "classes")} · avg {avg(row.avg_checked_in)} checked in
                    </span>
                  </li>
                {/each}
              </ul>
            </section>
          {/if}
        {/if}

        <div>
          <label class="block text-sm font-semibold" for={fid("notes")}>Notes</label>
          <textarea id={fid("notes")} class="textarea mt-1.5" rows="2" placeholder="Only staff see this" bind:value={form.notes}></textarea>
        </div>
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
          <Button variant="primary" loading={saving} disabled={busy || !form.name.trim()} onclick={save}>{isNew ? "Add instructor" : "Save"}</Button>
        </div>
      </footer>
    </div>
  {/if}
</SlideOver>

<ConfirmDialog
  open={confirmingDelete}
  title={person ? `Delete ${person.name}?` : "Delete this instructor?"}
  message={person
    ? `Their check marks are removed. Any classes still under their name stay on the schedule until someone reassigns them. To stop suggestions but keep the profile, set them to Former instead.`
    : ""}
  confirmLabel="Delete instructor"
  tone="danger"
  busy={deleting}
  onConfirm={confirmDelete}
  onCancel={() => (confirmingDelete = false)}
/>
