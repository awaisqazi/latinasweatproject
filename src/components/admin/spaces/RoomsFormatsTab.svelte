<!--
  Studio Spaces · Rooms & Formats tab: each class room and the formats it
  takes (La Villita = strength, Gage Park = flow). The Schedule tab flags a
  class whose format belongs to the other room.
  Logic and data calls: src/lib/dashboard/scheduleBuilder.js.

  Names come from the database: text only, never {@html}.
-->
<script>
  import { onMount, untrack } from "svelte";
  import { ChevronRight, DoorOpen, Plus } from "@lucide/svelte";
  import Banner from "../ui/Banner.svelte";
  import Button from "../ui/Button.svelte";
  import Skeleton from "../ui/Skeleton.svelte";
  import SkeletonCard from "../ui/SkeletonCard.svelte";
  import FormatDrawer from "./FormatDrawer.svelte";
  import { CLASS_ROOMS, ROOM_META } from "../../../lib/dashboard/spacesAdmin.js";
  import {
    buildRoster,
    chicagoToday,
    formatUsage,
    loadPlanSlots,
    loadPlans,
    loadRosterRows,
    referencePlan,
    saveFormat,
    shortFormatName,
    unlistedFormats,
  } from "../../../lib/dashboard/scheduleBuilder.js";
  import { monthOnly, plural } from "./scheduleUi.js";

  let { supabase, dataVersion = 0, onChanged = () => {} } = $props();

  const today = chicagoToday();
  const MISSING_TABLE = new Set(["42P01", "PGRST205"]);

  let phase = $state("loading"); // loading | off | error | ready
  let loadError = $state("");
  let rosterRows = $state.raw({ formats: [], instructors: [], links: [] });
  let plans = $state.raw([]);
  let planSlots = $state.raw([]);
  let drawerTarget = $state.raw(null);
  let toast = $state("");
  let actionError = $state("");
  let restoringId = $state(null);

  const roster = $derived(buildRoster(rosterRows));
  const plan = $derived(referencePlan(plans, today));
  const planName = $derived(plan ? monthOnly(plan.month) : "");
  const usage = $derived(formatUsage(roster, planSlots));
  const unlisted = $derived(unlistedFormats(planSlots, roster));
  const panels = $derived(
    CLASS_ROOMS.map((room) => {
      const inRoom = roster.formats.filter((f) => f.room === room);
      return {
        room,
        meta: ROOM_META[room] || {},
        active: inRoom.filter((f) => f.active !== false),
        archived: inRoom.filter((f) => f.active === false),
        unlisted: unlisted.filter((u) => u.room === room),
      };
    }),
  );
  const hasFormats = $derived(roster.formats.length > 0);

  let seq = 0;
  async function loadAll({ quiet = false } = {}) {
    const mine = ++seq;
    if (!quiet) phase = "loading";
    loadError = "";
    const [r, p] = await Promise.all([loadRosterRows(supabase), loadPlans(supabase)]);
    if (mine !== seq) return;
    if (MISSING_TABLE.has(r.code) || MISSING_TABLE.has(p.code)) {
      phase = "off";
      return;
    }
    if (r.error || p.error) {
      loadError = r.error || p.error;
      if (!quiet || phase !== "ready") phase = "error";
      return;
    }
    const ref = referencePlan(p.data, today);
    const s = ref ? await loadPlanSlots(supabase, ref.id) : { data: [], error: null };
    if (mine !== seq) return;
    rosterRows = r.data;
    plans = p.data;
    planSlots = s.error ? [] : s.data;
    phase = "ready";
  }

  onMount(() => loadAll());

  let ownBumps = 0;
  let seenVersion = untrack(() => dataVersion);
  $effect(() => {
    const v = dataVersion;
    untrack(() => {
      if (v === seenVersion) return;
      seenVersion = v;
      if (ownBumps > 0) {
        ownBumps -= 1;
        return;
      }
      loadAll({ quiet: true });
    });
  });

  function changed() {
    ownBumps += 1;
    onChanged();
  }

  function putFormat(row) {
    const exists = rosterRows.formats.some((f) => f.id === row.id);
    rosterRows = {
      ...rosterRows,
      formats: exists ? rosterRows.formats.map((f) => (f.id === row.id ? row : f)) : [...rosterRows.formats, row],
    };
  }

  function openFormat(f) {
    drawerTarget = { id: f.id };
  }
  function addFormat(room, name = "") {
    drawerTarget = { isNew: true, room, name };
  }

  function handleSaved(row, prev) {
    putFormat(row);
    actionError = "";
    toast = prev ? `Saved ${row.name}.` : `Added ${row.name}.`;
    changed();
    // A rename reaches plan slots in the database; reload them here too.
    if (prev && prev.name !== row.name) loadAll({ quiet: true });
  }

  function handleDeleted(row) {
    rosterRows = {
      ...rosterRows,
      formats: rosterRows.formats.filter((f) => f.id !== row.id),
      links: rosterRows.links.filter((l) => l.format_id !== row.id),
    };
    toast = `${row.name} is deleted.`;
    changed();
  }

  async function restore(f) {
    if (restoringId) return;
    restoringId = f.id;
    actionError = "";
    const res = await saveFormat(supabase, { ...f, active: true });
    restoringId = null;
    if (res.error) {
      actionError = res.error;
      return;
    }
    putFormat(res.data);
    toast = `${res.data.name} is active again.`;
    changed();
  }
</script>

<div class="space-y-4">
  {#if phase === "loading"}
    <div class="space-y-3" aria-busy="true" aria-label="Loading rooms and formats">
      <Skeleton variant="text" class="h-5 w-96 max-w-full" />
      <div class="grid gap-5 pt-2 lg:grid-cols-2">
        <SkeletonCard lines={8} />
        <SkeletonCard lines={8} />
      </div>
    </div>
  {:else if phase === "off"}
    <p class="rounded-card border border-ink/8 bg-white px-4 py-3.5 text-sm text-ink/75 shadow-card">
      Rooms and formats are not switched on yet. They need a database update.
    </p>
  {:else if phase === "error"}
    <Banner tone="error" message={loadError} onRetry={() => loadAll()} />
  {:else}
    <p class="max-w-4xl text-sm leading-6 text-ink/75">
      Each room takes its own formats. The Schedule tab offers these when you add a class and flags a format placed in the other room.
    </p>

    {#if actionError}
      <Banner tone="error" message={actionError} onDismiss={() => (actionError = "")} />
    {/if}
    {#if toast}
      <Banner tone="success" message={toast} onDismiss={() => (toast = "")} />
    {/if}

    {#if !hasFormats && !unlisted.length}
      <div class="rounded-card border border-dashed border-ink/15 bg-canvas/60 px-4 py-12 text-center">
        <span class="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-card">
          <DoorOpen class="h-5 w-5 text-ink/40" aria-hidden="true" />
        </span>
        <h3 class="mt-3 font-bold text-ink">No class formats yet</h3>
        <p class="mx-auto mt-1 max-w-md text-sm leading-6 text-ink/65">
          Uploading the current schedule in the Schedule tab adds every format in the room it runs in. You can also add them one at a time.
        </p>
        <div class="mt-4 flex flex-wrap justify-center gap-2">
          {#each CLASS_ROOMS as room (room)}
            <Button variant="secondary" icon={Plus} onclick={() => addFormat(room)}>Add to {ROOM_META[room]?.short || room}</Button>
          {/each}
        </div>
      </div>
    {:else}
      <div class="grid items-start gap-5 lg:grid-cols-2">
        {#each panels as panel (panel.room)}
          <section class="rounded-card border border-ink/8 bg-white shadow-card" aria-labelledby={`room-${panel.meta.short}`}>
            <header class="flex items-start justify-between gap-3 px-4 pb-3 pt-4 md:px-5">
              <div class="min-w-0">
                <h3 id={`room-${panel.meta.short}`} class="text-lg font-bold leading-tight text-ink">{panel.room}</h3>
                <p class="mt-1 text-sm text-ink/65">
                  {panel.meta.focus} · {panel.meta.capacity} spots · {panel.meta.blurb}
                </p>
              </div>
              <Button variant="secondary" size="sm" icon={Plus} class="shrink-0 whitespace-nowrap" onclick={() => addFormat(panel.room)}>Add format</Button>
            </header>

            {#if panel.active.length}
              <div class="hidden grid-cols-[minmax(0,1fr)_3.75rem_5.25rem_6.5rem] gap-3 border-t border-ink/8 px-4 py-2 text-[11px] md:px-5 font-semibold uppercase tracking-[0.08em] text-ink/55 sm:grid" aria-hidden="true">
                <span>Format</span>
                <span class="text-right">Minutes</span>
                <span class="text-right">Instructors</span>
                <span class="text-right">{planName ? `${planName} plan` : "On the plan"}</span>
              </div>
              <ul class="border-t border-ink/8 sm:border-t-0">
                {#each panel.active as f (f.id)}
                  {@const u = usage.get(f.id) || { instructors: 0, weekly: 0 }}
                  {@const short = shortFormatName(f.name, roster)}
                  <li class="border-b border-ink/[0.06] last:border-b-0">
                    <button
                      type="button"
                      class="group grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 px-4 py-2.5 text-left transition-colors hover:bg-ink/[0.025] focus-visible:bg-ink/[0.025] sm:grid-cols-[minmax(0,1fr)_3.75rem_5.25rem_6.5rem] md:px-5"
                      aria-label={`${f.name}: ${f.duration_minutes || 60} minutes, ${plural(u.instructors, "instructor")} checked off, ${u.weekly} a week on the plan. Edit`}
                      onclick={() => openFormat(f)}
                    >
                      <span class="min-w-0">
                        <span class="block text-sm font-semibold text-ink group-hover:underline group-hover:decoration-ink/30 group-hover:underline-offset-2">{f.name}</span>
                        {#if short !== f.name}
                          <span class="block text-[12.5px] text-ink/60">Timetable: {short}</span>
                        {/if}
                        <span class="block text-[12.5px] tabular-nums text-ink/65 sm:hidden">
                          {f.duration_minutes || 60} min · {plural(u.instructors, "instructor")} · {u.weekly} a week
                        </span>
                      </span>
                      <ChevronRight class="h-4 w-4 text-ink/35 sm:hidden" aria-hidden="true" />
                      <span class="hidden text-right text-sm tabular-nums text-ink/75 sm:block">{f.duration_minutes || 60}</span>
                      <span class="hidden text-right text-sm tabular-nums sm:block {u.instructors ? 'text-ink/75' : 'text-ink/45'}">{u.instructors || "None"}</span>
                      <span class="hidden text-right text-sm tabular-nums sm:block {u.weekly ? 'text-ink/75' : 'text-ink/45'}">{u.weekly ? `${u.weekly} a week` : "None"}</span>
                    </button>
                  </li>
                {/each}
              </ul>
            {:else}
              <p class="border-t border-ink/8 px-4 py-6 text-sm text-ink/65 md:px-5">No active formats in this room.</p>
            {/if}

            {#if panel.unlisted.length}
              <div class="border-t border-ink/8 bg-amber-50/60 px-4 py-3 md:px-5">
                <h4 class="text-[13px] font-semibold text-amber-950">On the schedule but not in this list</h4>
                <ul class="mt-1.5 space-y-1">
                  {#each panel.unlisted as u (u.name)}
                    <li class="flex items-center justify-between gap-3 text-sm">
                      <span class="min-w-0 text-amber-950">
                        <span class="font-semibold">{u.name}</span>
                        <span class="text-amber-900/80"> · {u.count} a week{planName ? ` on the ${planName} plan` : ""}</span>
                      </span>
                      <button
                        type="button"
                        class="shrink-0 rounded px-1 text-[13px] font-semibold text-accent-strong underline-offset-2 hover:underline"
                        aria-label={`Add ${u.name} to ${panel.meta.short}`}
                        onclick={() => addFormat(panel.room, u.name)}
                      >
                        Add it
                      </button>
                    </li>
                  {/each}
                </ul>
              </div>
            {/if}

            {#if panel.archived.length}
              <details class="group border-t border-ink/8">
                <summary class="flex min-h-11 cursor-pointer list-none items-center gap-1.5 px-4 text-[13px] font-semibold text-ink/75 md:px-5 [&::-webkit-details-marker]:hidden">
                  <ChevronRight class="h-4 w-4 text-ink/45 transition-transform group-open:rotate-90" aria-hidden="true" />
                  Archived <span class="font-normal tabular-nums text-ink/60">({panel.archived.length})</span>
                </summary>
                <ul class="pb-2">
                  {#each panel.archived as f (f.id)}
                    <li class="flex items-center justify-between gap-3 px-4 py-1.5 pl-10 md:px-5 md:pl-11">
                      <button
                        type="button"
                        class="min-w-0 truncate rounded text-left text-sm text-ink/65 underline-offset-2 hover:text-ink hover:underline"
                        onclick={() => openFormat(f)}
                      >
                        {f.name}
                      </button>
                      <Button variant="ghost" size="sm" loading={restoringId === f.id} disabled={!!restoringId} onclick={() => restore(f)}>Restore</Button>
                    </li>
                  {/each}
                </ul>
              </details>
            {/if}
          </section>
        {/each}
      </div>
    {/if}
  {/if}
</div>

<FormatDrawer
  {supabase}
  target={drawerTarget}
  formats={roster.formats}
  {usage}
  {planName}
  onClose={() => (drawerTarget = null)}
  onSaved={handleSaved}
  onDeleted={handleDeleted}
/>
