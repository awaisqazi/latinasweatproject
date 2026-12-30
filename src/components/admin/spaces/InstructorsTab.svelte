<!--
  Studio Spaces · Instructors tab: every instructor in a compact list (one row
  each, opening in place to tick the formats they teach and read their
  details) or a dense Checklist table. The check marks drive the Schedule
  tab's suggestions. Logic and data calls: src/lib/dashboard/scheduleBuilder.js.

  Names, notes and formats come from the database: text only, never {@html}.
-->
<script>
  import { onMount, untrack } from "svelte";
  import { Plus, Users } from "@lucide/svelte";
  import Banner from "../ui/Banner.svelte";
  import Button from "../ui/Button.svelte";
  import SearchInput from "../ui/SearchInput.svelte";
  import Skeleton from "../ui/Skeleton.svelte";
  import Tabs from "../ui/Tabs.svelte";
  import InstructorList from "./InstructorList.svelte";
  import InstructorChecklist from "./InstructorChecklist.svelte";
  import InstructorDrawer from "./InstructorDrawer.svelte";
  import { CLASS_ROOMS, ROOM_META, ROOM_SHORT } from "../../../lib/dashboard/spacesAdmin.js";
  import {
    buildRoster,
    chicagoToday,
    filterInstructors,
    instructorLoad,
    loadPlanSlots,
    loadPlans,
    loadRosterRows,
    loadTypeStats,
    nameKey,
    referencePlan,
    rosterCounts,
    setEligibility,
  } from "../../../lib/dashboard/scheduleBuilder.js";
  import { monthOnly, plural } from "./scheduleUi.js";

  let { supabase, dataVersion = 0, onChanged = () => {}, showPerson = null } = $props();

  const today = chicagoToday();
  const MISSING_TABLE = new Set(["42P01", "PGRST205"]);
  const STATUS_TABS = [
    { id: "ins-active", label: "Active" },
    { id: "ins-paused", label: "Paused" },
    { id: "ins-former", label: "Former" },
    { id: "ins-all", label: "All" },
  ];
  const VIEW_TABS = [
    { id: "ins-list", label: "List" },
    { id: "ins-checklist", label: "Checklist" },
  ];

  // Data
  let phase = $state("loading"); // loading | off | error | ready
  let loadError = $state("");
  let rosterRows = $state.raw({ formats: [], instructors: [], links: [] });
  let plans = $state.raw([]);
  let planSlots = $state.raw([]);
  let typeStats = $state.raw([]);

  // View
  let query = $state("");
  let formatFilter = $state("");
  let statusTab = $state("ins-active");
  let viewTab = $state("ins-list");
  // Rows open in the List view, by instructor id. Kept here so it survives
  // searching, filtering, reloads and switching views.
  let openIds = $state.raw(new Set());
  let nothingChecked = $state(false);
  let notOnPlan = $state(false);
  let drawerTarget = $state.raw(null);
  let toggleError = $state("");
  let toast = $state("");

  const roster = $derived(buildRoster(rosterRows));
  const plan = $derived(referencePlan(plans, today));
  const planName = $derived(plan ? monthOnly(plan.month) : "");
  const load = $derived(instructorLoad(planSlots));
  const counts = $derived(rosterCounts(roster, load));
  const groups = $derived(
    CLASS_ROOMS.map((room) => ({
      room,
      label: `${ROOM_SHORT[room]} · ${String(ROOM_META[room]?.focus || "").toLowerCase()}`,
      formats: roster.formats.filter((f) => f.active !== false && f.room === room),
    })),
  );
  const status = $derived(statusTab.replace("ins-", ""));
  const people = $derived(
    filterInstructors(roster, { query, formatId: formatFilter || null, status, nothingChecked, notOnPlan, load }),
  );
  const filtersOn = $derived(!!query.trim() || !!formatFilter || status !== "active" || nothingChecked || notOnPlan);
  const formatName = $derived(roster.formatById.get(formatFilter)?.name || "");

  const summary = $derived.by(() => {
    const parts = [plural(counts.total, "instructor")];
    if (plan) parts.push(`${counts.onPlan} on the ${planName} plan`);
    parts.push(`${counts.nothingChecked} with nothing checked off`);
    if (counts.former) parts.push(`${counts.former} former`);
    return parts.join(" · ");
  });

  function loadFor(person) {
    return (load.get(nameKey(person.name)) || []).length;
  }

  const allShownOpen = $derived(people.length > 0 && people.every((p) => openIds.has(p.id)));
  function toggleOpen(person) {
    const next = new Set(openIds);
    if (next.has(person.id)) next.delete(person.id);
    else next.add(person.id);
    openIds = next;
  }
  function openOrCloseAll() {
    const next = new Set(openIds);
    const close = allShownOpen;
    for (const p of people) {
      if (close) next.delete(p.id);
      else next.add(p.id);
    }
    openIds = next;
  }

  /* ---------------- loading ---------------- */

  let seq = 0;
  async function loadAll({ quiet = false } = {}) {
    const mine = ++seq;
    if (!quiet) phase = "loading";
    loadError = "";
    const [r, p, t] = await Promise.all([loadRosterRows(supabase), loadPlans(supabase), loadTypeStats(supabase)]);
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
    const ids = new Set((r.data.instructors || []).map((x) => x.id));
    if ([...openIds].some((id) => !ids.has(id))) openIds = new Set([...openIds].filter((id) => ids.has(id)));
    plans = p.data;
    planSlots = s.error ? [] : s.data;
    typeStats = t.data;
    phase = "ready";
  }

  onMount(() => loadAll());

  // Our own writes bump dataVersion too; those need no reload here.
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

  // Check marks save one by one; tell the other tabs once ticking pauses.
  let changeTimer = null;
  function changedSoon() {
    clearTimeout(changeTimer);
    changeTimer = setTimeout(changed, 700);
  }

  /* ---------------- check marks ---------------- */

  function setLink(instructorId, formatId, on) {
    const links = rosterRows.links.filter((l) => !(l.instructor_id === instructorId && l.format_id === formatId));
    if (on) links.push({ instructor_id: instructorId, format_id: formatId, source: "manual" });
    rosterRows = { ...rosterRows, links };
  }

  // One queue per check box, so quick on/off clicks reach the database in order.
  const queues = new Map();
  function toggle(person, format, on) {
    toggleError = "";
    setLink(person.id, format.id, on);
    const key = `${person.id}|${format.id}`;
    const run = (queues.get(key) || Promise.resolve()).then(async () => {
      const res = await setEligibility(supabase, person.id, format.id, on);
      if (res.error) {
        setLink(person.id, format.id, !on);
        toggleError = `${person.name} and ${format.name}: ${res.error}`;
      } else {
        changedSoon();
      }
    });
    queues.set(key, run);
    return run;
  }

  /* ---------------- drawer ---------------- */

  function openPerson(person) {
    drawerTarget = { id: person.id };
  }
  // Private Events asks for one profile: { id, n }, n goes up each time.
  let shownPerson = 0;
  $effect(() => {
    const ask = showPerson;
    const ready = phase === "ready";
    untrack(() => {
      if (!ask || !ready || ask.n === shownPerson) return;
      shownPerson = ask.n;
      if (roster.instructorById.has(ask.id)) drawerTarget = { id: ask.id };
    });
  });
  function addPerson() {
    drawerTarget = { isNew: true };
  }

  async function handleSaved(row, { prev, checks }) {
    const exists = rosterRows.instructors.some((p) => p.id === row.id);
    rosterRows = {
      ...rosterRows,
      instructors: exists ? rosterRows.instructors.map((p) => (p.id === row.id ? row : p)) : [...rosterRows.instructors, row],
    };
    toast = prev ? `Saved ${row.name}.` : `Added ${row.name}.`;
    for (const formatId of checks || []) {
      const format = roster.formatById.get(formatId);
      if (format) await toggle({ ...row }, format, true);
    }
    if (prev && nameKey(prev.name) !== nameKey(row.name)) {
      // The rename reached plan slots in the database: reload them here too.
      changed();
      loadAll({ quiet: true });
      return;
    }
    changed();
  }

  function handleDeleted(person) {
    rosterRows = {
      ...rosterRows,
      instructors: rosterRows.instructors.filter((p) => p.id !== person.id),
      links: rosterRows.links.filter((l) => l.instructor_id !== person.id),
    };
    if (openIds.has(person.id)) {
      const next = new Set(openIds);
      next.delete(person.id);
      openIds = next;
    }
    toast = `${person.name} is removed.`;
    changed();
  }

  function clearFilters() {
    query = "";
    formatFilter = "";
    statusTab = "ins-active";
    nothingChecked = false;
    notOnPlan = false;
  }
</script>

<div class="space-y-4">
  {#if phase === "loading"}
    <div class="space-y-3" aria-busy="true" aria-label="Loading instructors">
      <Skeleton variant="text" class="h-5 w-80 max-w-full" />
      <Skeleton variant="text" class="h-10 w-full" />
      <div class="mt-2 divide-y divide-ink/[0.07] overflow-hidden rounded-card border border-ink/8 bg-white shadow-card">
        {#each [0, 1, 2, 3, 4, 5] as i (i)}
          <div class="flex min-h-[3.25rem] items-center gap-3 px-4 py-2.5">
            <Skeleton variant="circle" class="h-8 w-8 shrink-0" />
            <Skeleton variant="text" class="w-40 max-w-[40%] shrink-0" />
            <div class="hidden flex-1 md:block"><Skeleton variant="text" class={i % 2 ? "w-1/2" : "w-2/3"} /></div>
            <Skeleton variant="text" class="ml-auto w-16 shrink-0" />
          </div>
        {/each}
      </div>
    </div>
  {:else if phase === "off"}
    <p class="rounded-card border border-ink/8 bg-white px-4 py-3.5 text-sm text-ink/75 shadow-card">
      The instructor list is not switched on yet. It needs a database update.
    </p>
  {:else if phase === "error"}
    <Banner tone="error" message={loadError} onRetry={() => loadAll()} />
  {:else if !roster.instructors.length}
    <div class="rounded-card border border-dashed border-ink/15 bg-canvas/60 px-4 py-12 text-center">
      <span class="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-card">
        <Users class="h-5 w-5 text-ink/40" aria-hidden="true" />
      </span>
      <h3 class="mt-3 font-bold text-ink">No instructors yet</h3>
      <p class="mx-auto mt-1 max-w-md text-sm leading-6 text-ink/65">
        Upload the current schedule in the Schedule tab. It adds everyone who teaches and checks off the formats they already teach. You can also add people one at a time.
      </p>
      <div class="mt-4 flex justify-center">
        <Button variant="primary" icon={Plus} onclick={addPerson}>Add instructor</Button>
      </div>
    </div>
  {:else}
    <div class="flex flex-wrap items-center justify-between gap-3">
      <p class="text-sm tabular-nums text-ink/75">{summary}</p>
      <Button variant="primary" icon={Plus} onclick={addPerson}>Add instructor</Button>
    </div>

    <!-- Tools -->
    <div class="flex flex-col gap-3 xl:flex-row xl:flex-wrap xl:items-center">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchInput bind:value={query} placeholder="Find by name" label="Find an instructor by name" debounce={0} class="w-full sm:w-60" />
        <div class="w-full sm:w-60">
          <label for="instructor-format-filter" class="sr-only">Show people checked off for a format</label>
          <select id="instructor-format-filter" class="select" bind:value={formatFilter}>
            <option value="">Any format</option>
            {#each groups as group (group.room)}
              {#if group.formats.length}
                <optgroup label={ROOM_SHORT[group.room]}>
                  {#each group.formats as f (f.id)}
                    <option value={f.id}>{f.name}</option>
                  {/each}
                </optgroup>
              {/if}
            {/each}
          </select>
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-x-5 gap-y-3">
        <Tabs tabs={STATUS_TABS} bind:active={statusTab} variant="segmented" label="Status shown" hasPanels={false} />
        <label class="inline-flex min-h-10 cursor-pointer items-center gap-2 text-sm font-medium text-ink/80">
          <input type="checkbox" class="h-4 w-4 accent-[var(--color-accent)]" bind:checked={nothingChecked} />
          Nothing checked off
        </label>
        <label class="inline-flex min-h-10 cursor-pointer items-center gap-2 text-sm font-medium text-ink/80">
          <input type="checkbox" class="h-4 w-4 accent-[var(--color-accent)]" bind:checked={notOnPlan} />
          Not on the plan
        </label>
      </div>
      <div class="flex flex-wrap items-center gap-x-4 gap-y-2 xl:ml-auto">
        <!-- On a laptop this button sits in the list's heading line instead. -->
        {#if viewTab === "ins-list" && people.length}
          <button
            type="button"
            class="inline-flex min-h-10 items-center rounded-control px-1 text-sm font-semibold text-accent-strong underline-offset-2 hover:underline md:hidden"
            onclick={openOrCloseAll}
          >
            {allShownOpen ? "Close all" : "Open all"}
          </button>
        {/if}
        <Tabs tabs={VIEW_TABS} bind:active={viewTab} variant="segmented" label="View" hasPanels={false} />
      </div>
    </div>

    {#if filtersOn}
      <p class="-mt-1 text-sm text-ink/70" role="status">
        {plural(people.length, "person", "people")} shown{formatName ? ` · checked off for ${formatName}` : ""}.
        <button type="button" class="ml-1 rounded font-semibold text-accent-strong underline-offset-2 hover:underline" onclick={clearFilters}>Clear filters</button>
      </p>
    {/if}

    {#if toggleError}
      <Banner tone="error" message={toggleError} onDismiss={() => (toggleError = "")} />
    {/if}
    {#if toast}
      <Banner tone="success" message={toast} onDismiss={() => (toast = "")} />
    {/if}

    {#if !people.length}
      <div class="rounded-card border border-dashed border-ink/15 bg-canvas/60 px-4 py-10 text-center">
        <h3 class="font-bold text-ink">No one matches</h3>
        <p class="mx-auto mt-1 max-w-md text-sm leading-6 text-ink/65">Try another name or format, or clear the filters.</p>
        <div class="mt-4 flex justify-center">
          <Button variant="secondary" onclick={clearFilters}>Clear filters</Button>
        </div>
      </div>
    {:else if viewTab === "ins-checklist"}
      <InstructorChecklist {people} {groups} {roster} {loadFor} onToggle={toggle} onOpen={openPerson} />
    {:else}
      <InstructorList
        {people}
        {groups}
        {roster}
        {load}
        planName={plan ? planName : ""}
        {openIds}
        allOpen={allShownOpen}
        onToggleAll={openOrCloseAll}
        onToggleOpen={toggleOpen}
        onToggle={toggle}
        onOpen={openPerson}
      />
    {/if}
  {/if}
</div>

<InstructorDrawer
  {supabase}
  target={drawerTarget}
  {roster}
  {groups}
  {load}
  {planName}
  {typeStats}
  onToggle={toggle}
  onClose={() => (drawerTarget = null)}
  onSaved={handleSaved}
  onDeleted={handleDeleted}
/>
