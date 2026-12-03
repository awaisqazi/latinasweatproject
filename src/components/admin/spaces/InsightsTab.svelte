<script>
  // Read-only utilization insights from the imported MarianaTek class
  // history. Three panels: a day-by-time heatmap per room, class type
  // performance, and instructor performance. All three load from
  // get_class_history_stats, so they can show the Mural Park era (since the
  // opening) or all time; before that database update they fall back to
  // the three all-time stats views and the era switch stays hidden.
  import { onMount } from "svelte";
  import { ArrowDown, ArrowUp, ChartColumn, ChevronsUpDown, FileUp, GraduationCap, Users } from "@lucide/svelte";
  import Panel from "../ui/Panel.svelte";
  import Badge from "../ui/Badge.svelte";
  import Banner from "../ui/Banner.svelte";
  import Button from "../ui/Button.svelte";
  import EmptyState from "../ui/EmptyState.svelte";
  import SkeletonCard from "../ui/SkeletonCard.svelte";
  import SearchInput from "../ui/SearchInput.svelte";
  import Tabs from "../ui/Tabs.svelte";
  import {
    CLASS_ROOMS,
    LEGACY_CLASS_ROOMS,
    MURAL_PARK_OPENED,
    ROOM_SHORT,
    ROOM_TONES,
    DOW_LABELS,
    formatTime12,
    parseDateStr,
    parseHistoryCsvRows,
    timeToMinutes,
  } from "../../../lib/dashboard/spacesAdmin.js";
  import { chicagoToday, importHistoryRows, shortDate, splitHistoryRows } from "../../../lib/dashboard/scheduleBuilder.js";
  import { formatShortDate } from "../../../lib/dashboard/volunteersAdmin.js";
  import { parseCSV } from "../../../lib/geminiUtils.js";

  export let supabase;
  export let dataVersion = 0;
  // Called after a CSV import, so the Space Calendar picks up the sessions.
  export let onChanged = () => {};

  const MIN_SESSIONS = 3;
  // The RPC is missing until the schedule builder database update runs.
  const RPC_MISSING = new Set(["PGRST202", "42883"]);
  const LOAD_ERROR = "Could not load the class history. Check your connection and try again.";
  const ERA_TABS = [
    { id: "era-mural", label: "Mural Park (since Nov 16, 2026)" },
    { id: "era-all", label: "All time" },
  ];
  const LEGACY_LABELS = { "Little Village Room": "Little Village (Morgan Street Studio)" };

  let slotRows = [];
  let slotLoading = true;
  let slotError = "";

  let typeRows = [];
  let typeLoading = true;
  let typeError = "";

  let instructorRows = [];
  let instructorLoading = true;
  let instructorError = "";
  let instructorQuery = "";

  // Era: Mural Park by default when it has any sessions, else all time.
  let eraTab = "era-mural";
  let eraChosen = false;
  let useRpc = true;

  let lastVersion = dataVersion;
  $: if (dataVersion !== lastVersion) {
    lastVersion = dataVersion;
    loadAll();
  }

  onMount(loadAll);

  function setLoading(on) {
    slotLoading = on;
    typeLoading = on;
    instructorLoading = on;
    if (on) {
      slotError = "";
      typeError = "";
      instructorError = "";
    }
  }

  function byUtilization(a, b) {
    const ua = a.avg_utilization == null ? -1 : Number(a.avg_utilization);
    const ub = b.avg_utilization == null ? -1 : Number(b.avg_utilization);
    return ub - ua;
  }

  let loadSeq = 0;
  async function loadAll() {
    if (!supabase) return;
    if (!useRpc) {
      loadSlotStats();
      loadTypeStats();
      loadInstructorStats();
      return;
    }
    const mine = ++loadSeq;
    setLoading(true);
    const since = eraTab === "era-mural" ? MURAL_PARK_OPENED : null;
    let data = null;
    let error = null;
    try {
      ({ data, error } = await supabase.rpc("get_class_history_stats", { p_since: since }));
    } catch {
      error = { code: null };
    }
    if (mine !== loadSeq) return;
    if (error && RPC_MISSING.has(error.code)) {
      useRpc = false;
      eraTab = "era-all";
      loadAll();
      return;
    }
    if (error || !data) {
      slotError = LOAD_ERROR;
      typeError = LOAD_ERROR;
      instructorError = LOAD_ERROR;
      slotRows = [];
      typeRows = [];
      instructorRows = [];
      setLoading(false);
      return;
    }
    if (!eraChosen) {
      eraChosen = true;
      if (eraTab === "era-mural" && !(data.slots || []).length) {
        eraTab = "era-all";
        loadAll();
        return;
      }
    }
    slotRows = Array.isArray(data.slots) ? data.slots : [];
    typeRows = (Array.isArray(data.types) ? [...data.types] : []).sort(byUtilization);
    instructorRows = (Array.isArray(data.instructors) ? [...data.instructors] : [])
      .sort((a, b) => Number(b.sessions) - Number(a.sessions) || String(a.instructor).localeCompare(String(b.instructor)));
    setLoading(false);
  }

  function changeEra(id) {
    eraChosen = true;
    eraTab = id;
    loadAll();
  }

  // ---- Fallback: the all-time views (before the database update) ---------

  async function loadSlotStats() {
    if (!supabase) return;
    slotLoading = true;
    slotError = "";
    const { data, error } = await supabase.from("class_history_slot_stats").select("*");
    if (error) {
      slotError = error.message;
      slotRows = [];
    } else {
      slotRows = data || [];
    }
    slotLoading = false;
  }

  async function loadTypeStats() {
    if (!supabase) return;
    typeLoading = true;
    typeError = "";
    const { data, error } = await supabase
      .from("class_history_type_stats")
      .select("*")
      .order("avg_utilization", { ascending: false });
    if (error) {
      typeError = error.message;
      typeRows = [];
    } else {
      typeRows = data || [];
    }
    typeLoading = false;
  }

  async function loadInstructorStats() {
    if (!supabase) return;
    instructorLoading = true;
    instructorError = "";
    const { data, error } = await supabase
      .from("class_history_instructor_stats")
      .select("*")
      .order("sessions", { ascending: false });
    if (error) {
      instructorError = error.message;
      instructorRows = [];
    } else {
      instructorRows = data || [];
    }
    instructorLoading = false;
  }

  // ---- Heatmap derivation -------------------------------------------------

  function buildHeatmap(room, rows) {
    const roomRows = (rows || []).filter((r) => r.classroom === room);
    const times = [...new Set(roomRows.map((r) => r.start_time))].sort(
      (a, b) => timeToMinutes(a) - timeToMinutes(b),
    );
    const cells = {};
    for (const r of roomRows) cells[`${r.day_of_week}|${r.start_time}`] = r;
    return { room, times, cells };
  }

  // Mural Park: its two class rooms. All time: those plus the old
  // building's room when it has history.
  $: heatmapRooms =
    eraTab === "era-mural"
      ? CLASS_ROOMS
      : [...CLASS_ROOMS, ...LEGACY_CLASS_ROOMS.filter((room) => slotRows.some((r) => r.classroom === room))];
  $: heatmaps = heatmapRooms.map((room) => buildHeatmap(room, slotRows));

  function heatmapLabel(room) {
    return LEGACY_LABELS[room] || ROOM_SHORT[room] || room;
  }

  // Background intensity scaled from utilization: white at 0, accent-soft
  // for low, deepening teal, white text on solid accent at 60%+.
  function heatClass(cell) {
    const sessions = Number(cell?.sessions || 0);
    const u = Number(cell?.avg_utilization || 0);
    if (sessions < MIN_SESSIONS) return "bg-white text-ink/45";
    if (u >= 60) return "bg-accent text-white font-semibold";
    if (u >= 45) return "bg-accent/40 text-ink font-semibold";
    if (u >= 30) return "bg-accent/20 text-ink";
    if (u >= 15) return "bg-accent-soft text-ink";
    if (u > 0) return "bg-accent-soft/50 text-ink/80";
    return "bg-white text-ink/65";
  }

  function cellTitle(cell) {
    return `${cell.sessions} session${Number(cell.sessions) === 1 ? "" : "s"}, avg ${avgCheckedIn(cell.avg_checked_in)} checked in`;
  }

  // ---- Formatting helpers -------------------------------------------------

  function pct(value) {
    return `${Math.round(Number(value) || 0)}%`;
  }

  function avgCheckedIn(value) {
    return (Number(value) || 0).toFixed(1);
  }

  // green for healthy, amber for soft, red for poor utilization.
  function utilizationTone(value) {
    const u = Number(value) || 0;
    if (u >= 40) return "green";
    if (u >= 20) return "amber";
    return "red";
  }

  // The view may surface class_types as a count or an array; handle both.
  function classTypesCount(value) {
    if (Array.isArray(value)) return value.length;
    return Number(value) || 0;
  }

  function dateWithYear(dateStr) {
    const d = String(dateStr || "").slice(0, 10);
    return d ? `${shortDate(d)}, ${d.slice(0, 4)}` : "";
  }

  // "Nov 16, 2026 to Dec 1, 2026 (186 sessions)" from the class type rows.
  function describeSource(rows) {
    const list = rows || [];
    const sessions = list.reduce((sum, r) => sum + (Number(r.sessions) || 0), 0);
    if (!sessions) return "";
    const firsts = list.map((r) => r.first_session).filter(Boolean).sort();
    const lasts = list.map((r) => r.last_session).filter(Boolean).sort();
    const count = `${sessions.toLocaleString("en-US")} session${sessions === 1 ? "" : "s"}`;
    if (!firsts.length || !lasts.length) return count;
    return `${dateWithYear(firsts[0])} to ${dateWithYear(lasts[lasts.length - 1])} (${count})`;
  }

  $: sourceText = describeSource(typeRows);

  $: filteredInstructors = instructorQuery.trim()
    ? instructorRows.filter((r) =>
        (r.instructor || "").toLowerCase().includes(instructorQuery.trim().toLowerCase()),
      )
    : instructorRows;

  // "66 instructors", or "12 of 66 instructors" while the filter is on.
  function instructorCountText(shown, total) {
    const noun = `instructor${total === 1 ? "" : "s"}`;
    return shown === total ? `${total} ${noun}` : `${shown} of ${total} ${noun}`;
  }

  // ---- Column sorting -----------------------------------------------------
  // Click a column heading to sort by it, click it again to flip the order.
  // Names start A to Z; numbers and dates start with the highest or newest.
  // The tables open the way they always have: class types by utilization,
  // instructors by sessions.

  const TYPE_COLUMNS = [
    { key: "class_type", label: "Class type", kind: "text" },
    { key: "sessions", label: "Sessions", kind: "number" },
    { key: "avg_utilization", label: "Avg utilization", kind: "number" },
    { key: "avg_checked_in", label: "Avg checked in", kind: "number" },
    { key: "last_session", label: "Last offered", kind: "date" },
  ];
  const INSTRUCTOR_COLUMNS = [
    { key: "instructor", label: "Instructor", kind: "text" },
    { key: "sessions", label: "Sessions", kind: "number" },
    { key: "avg_utilization", label: "Avg utilization", kind: "number" },
    { key: "avg_checked_in", label: "Avg checked in", kind: "number" },
    { key: "class_types", label: "Class types", kind: "count" },
    { key: "last_session", label: "Last taught", kind: "date" },
  ];

  let typeSort = { key: "avg_utilization", dir: "desc" };
  let instructorSort = { key: "sessions", dir: "desc" };

  // The stats can arrive as text ("9.5"), so numbers are read as numbers.
  function sortValue(row, col) {
    const value = row?.[col.key];
    if (col.kind === "count") return classTypesCount(value);
    if (value == null || value === "") return null;
    if (col.kind === "text") return String(value).trim() || null;
    if (col.kind === "date") return String(value).slice(0, 10);
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }

  function sortRows(rows, columns, sort, nameKey) {
    const col = columns.find((c) => c.key === sort.key) || columns[0];
    const flip = sort.dir === "asc" ? 1 : -1;
    const byName = (a, b) =>
      String(a?.[nameKey] ?? "").localeCompare(String(b?.[nameKey] ?? ""), undefined, { sensitivity: "base" });
    return [...(rows || [])].sort((a, b) => {
      const va = sortValue(a, col);
      const vb = sortValue(b, col);
      // Rows with nothing in this column stay at the bottom either way.
      if (va == null || vb == null) {
        if (va == null && vb == null) return byName(a, b);
        return va == null ? 1 : -1;
      }
      const cmp =
        typeof va === "number" && typeof vb === "number"
          ? va - vb
          : String(va).localeCompare(String(vb), undefined, { sensitivity: "base" });
      return cmp * flip || byName(a, b);
    });
  }

  function nextSort(sort, col) {
    if (sort.key === col.key) return { key: col.key, dir: sort.dir === "asc" ? "desc" : "asc" };
    return { key: col.key, dir: col.kind === "text" ? "asc" : "desc" };
  }

  function ariaSort(sort, col) {
    if (sort.key !== col.key) return undefined;
    return sort.dir === "asc" ? "ascending" : "descending";
  }

  $: sortedTypes = sortRows(typeRows, TYPE_COLUMNS, typeSort, "class_type");
  $: sortedInstructors = sortRows(filteredInstructors, INSTRUCTOR_COLUMNS, instructorSort, "instructor");

  // ---- History CSV import --------------------------------------------------
  // The dedupe unique index on class_history plus ignoreDuplicates makes
  // re-uploading overlapping exports safe: only new sessions land. Only
  // sessions before today go in: a session today or later has no final
  // attendance yet, and a duplicate could never correct it.

  let importInput;
  let importBusy = false;
  let importError = "";
  let importSuccess = "";

  async function handleImportFile(event) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file || importBusy || !supabase) return;

    importBusy = true;
    importError = "";
    importSuccess = "";

    let text = "";
    try {
      text = await file.text();
    } catch (err) {
      importError = "Could not read that CSV file. Try exporting it again.";
      importBusy = false;
      return;
    }

    // parseCSV silently drops lines whose column count != the header's, so count
    // those too, otherwise the "lines skipped" total under-reports them.
    const parsed = parseCSV(text);
    const dataLineCount = Math.max(
      0,
      text.split(/\r?\n/).filter((line) => line.trim()).length - 1,
    );
    const droppedByParser = Math.max(0, dataLineCount - parsed.length);
    const { rows, errors } = parseHistoryCsvRows(parsed);
    const skippedCount = droppedByParser + errors.length;

    if (!rows.length) {
      importError =
        "No readable sessions in that file. Export 'Class Session Utilization Details' from MarianaTek and try again.";
      importBusy = false;
      return;
    }

    const { past, future } = splitHistoryRows(rows, chicagoToday());
    const later = `${future.length} session${future.length === 1 ? "" : "s"} from today on ${future.length === 1 ? "was" : "were"} left for a later upload`;

    if (!past.length) {
      importError = `Nothing to import yet: every session in that file is today or later. Upload it again once they have run.`;
      importBusy = false;
      return;
    }

    const res = await importHistoryRows(supabase, past);
    if (res.error) {
      const sent = res.data?.sent || 0;
      importError = sent ? `${res.error} ${sent} sessions went in before it stopped.` : res.error;
      importBusy = false;
      if (sent) {
        loadAll();
        onChanged();
      }
      return;
    }

    const imported = res.data.sent;
    const parts = [`Imported ${imported} past session${imported === 1 ? "" : "s"}.`];
    if (future.length) parts.push(`${later.charAt(0).toUpperCase()}${later.slice(1)}.`);
    if (skippedCount) parts.push(`${skippedCount} unreadable line${skippedCount === 1 ? " was" : "s were"} skipped.`);
    parts.push("Sessions already in history are ignored.");
    importSuccess = parts.join(" ");
    importBusy = false;
    loadAll();
    onChanged();
  }
</script>

<div class="space-y-4">
  <!-- Era switch and history CSV import -->
  <div class="flex flex-wrap items-center justify-between gap-3">
    {#if useRpc}
      <Tabs tabs={ERA_TABS} bind:active={eraTab} onChange={changeEra} variant="segmented" label="Sessions shown" hasPanels={false} />
    {/if}
    <div class="flex flex-wrap items-center gap-3 {useRpc ? 'sm:ml-auto' : 'w-full justify-between'}">
      <p class="max-w-md text-xs leading-5 text-ink/65">
        Export "Class Session Utilization Details" from MarianaTek and upload it here to keep insights current.
      </p>
      <input
        bind:this={importInput}
        type="file"
        accept=".csv"
        class="hidden"
        onchange={handleImportFile}
      />
      <Button
        variant="secondary"
        icon={FileUp}
        loading={importBusy}
        onclick={() => importInput?.click()}
      >
        Import history CSV
      </Button>
    </div>
  </div>

  {#if importError}
    <Banner tone="error" message={importError} onDismiss={() => (importError = "")} />
  {/if}

  {#if importSuccess}
    <Banner tone="success" message={importSuccess} onDismiss={() => (importSuccess = "")} />
  {/if}

  <!-- Panel 1: day-by-time heatmap per room -->
  {#if slotLoading && !slotRows.length}
    <SkeletonCard lines={8} />
  {:else}
    <Panel title="Best and worst time slots" id="insights-slot-heatmap" loading={slotLoading}>
      {#if slotError}
        <Banner tone="error" message={slotError} onRetry={loadAll} />
      {:else if !slotRows.length}
        <EmptyState
          title="No session history yet"
          message={eraTab === "era-mural" && useRpc
            ? "No sessions at Mural Park are uploaded yet. Upload a MarianaTek export to see which days and times fill up."
            : "Once class history is imported, this heatmap shows which days and times fill up."}
          icon={ChartColumn}
        />
      {:else}
        <p class="mb-4 text-sm leading-6 text-ink/65">
          Average utilization by day and start time. Darker teal means fuller classes,
          so the darkest cells are the strongest candidates when scheduling new classes.
        </p>
        <div class="grid gap-5 xl:grid-cols-2">
          {#each heatmaps as heatmap (heatmap.room)}
            <div>
              <div class="mb-2 flex items-center gap-2">
                <Badge tone={ROOM_TONES[heatmap.room] || "neutral"}>{heatmapLabel(heatmap.room)}</Badge>
              </div>
              {#if !heatmap.times.length}
                <p class="rounded-control border border-dashed border-ink/15 px-3 py-6 text-center text-sm text-ink/65">
                  No imported sessions for this room.
                </p>
              {:else}
                <div class="thin-scroll overflow-x-auto rounded-control border border-ink/8">
                  <table class="w-full min-w-[480px] border-collapse text-center text-xs">
                    <thead>
                      <tr class="border-b border-ink/10 bg-canvas/70">
                        <th scope="col" class="px-2 py-2 text-left text-[11px] font-semibold uppercase tracking-[0.1em] text-ink/65">
                          Time
                        </th>
                        {#each DOW_LABELS as day (day)}
                          <th scope="col" class="px-2 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-ink/65">
                            {day}
                          </th>
                        {/each}
                      </tr>
                    </thead>
                    <tbody>
                      {#each heatmap.times as time (time)}
                        <tr class="border-b border-ink/6 last:border-b-0">
                          <th scope="row" class="whitespace-nowrap px-2 py-1.5 text-left text-xs font-semibold text-ink/80">
                            {formatTime12(time)}
                          </th>
                          {#each DOW_LABELS as day, dow (day)}
                            {@const cell = heatmap.cells[`${dow}|${time}`]}
                            {#if cell}
                              <td class="px-2 py-1.5 tabular-nums {heatClass(cell)}" title={cellTitle(cell)}>
                                {pct(cell.avg_utilization)}{Number(cell.sessions) < MIN_SESSIONS ? "*" : ""}
                              </td>
                            {:else}
                              <td class="bg-white px-2 py-1.5 text-ink/20" aria-label="No sessions"></td>
                            {/if}
                          {/each}
                        </tr>
                      {/each}
                    </tbody>
                  </table>
                </div>
              {/if}
              {#if eraTab === "era-all" && heatmap.room === "Gage Park Room"}
                <p class="mt-2 text-xs text-ink/60">Includes the Morgan Street Studio room of the same name.</p>
              {/if}
            </div>
          {/each}
        </div>
        <p class="mt-3 text-xs text-ink/45">
          * Fewer than {MIN_SESSIONS} sessions at this slot, treat with caution. Hover a cell for session counts.
        </p>
      {/if}
    </Panel>
  {/if}

  <!-- Panel 2: class type performance -->
  {#if typeLoading && !typeRows.length}
    <SkeletonCard lines={6} />
  {:else}
    <Panel title="Class types" id="insights-class-types" loading={typeLoading}>
      {#if typeError}
        <Banner tone="error" message={typeError} onRetry={loadAll} />
      {:else if !typeRows.length}
        <EmptyState
          title="No class types yet"
          message="Class type performance appears here once session history is imported."
          icon={GraduationCap}
        />
      {:else}
        <div class="thin-scroll overflow-x-auto">
          <table class="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr class="border-b border-ink/10 bg-canvas/70">
                {#each TYPE_COLUMNS as col (col.key)}
                  {@const active = typeSort.key === col.key}
                  <th scope="col" aria-sort={ariaSort(typeSort, col)} class="p-0">
                    <button
                      type="button"
                      class="sort-head {col.kind === 'text' ? '' : 'justify-end'} {active ? 'text-ink' : 'text-ink/65'}"
                      onclick={() => (typeSort = nextSort(typeSort, col))}
                    >
                      {#if col.kind === "text"}{col.label}{/if}
                      {#if active}
                        <svelte:component this={typeSort.dir === "asc" ? ArrowUp : ArrowDown} class="h-3 w-3 shrink-0" aria-hidden="true" />
                      {:else}
                        <ChevronsUpDown class="h-3 w-3 shrink-0 opacity-40" aria-hidden="true" />
                      {/if}
                      {#if col.kind !== "text"}{col.label}{/if}
                    </button>
                  </th>
                {/each}
              </tr>
            </thead>
            <tbody>
              {#each sortedTypes as row (row.class_type)}
                <tr class="border-b border-ink/6 last:border-b-0">
                  <td class="px-3 py-2.5 font-semibold text-ink">{row.class_type}</td>
                  <td class="px-3 py-2.5 text-right tabular-nums text-ink/80">{row.sessions}</td>
                  <td class="px-3 py-2.5 text-right">
                    <Badge tone={utilizationTone(row.avg_utilization)} size="xs">{pct(row.avg_utilization)}</Badge>
                  </td>
                  <td class="px-3 py-2.5 text-right tabular-nums text-ink/80">{avgCheckedIn(row.avg_checked_in)}</td>
                  <td class="px-3 py-2.5 text-right whitespace-nowrap text-ink/65">
                    {row.last_session ? formatShortDate(parseDateStr(String(row.last_session).slice(0, 10))) : "–"}
                  </td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      {/if}
    </Panel>
  {/if}

  <!-- Panel 3: instructor performance -->
  {#if instructorLoading && !instructorRows.length}
    <SkeletonCard lines={6} />
  {:else}
    <Panel title="Instructors" id="insights-instructors" loading={instructorLoading}>
      <svelte:fragment slot="actions">
        <SearchInput
          bind:value={instructorQuery}
          placeholder="Filter instructors"
          label="Filter instructors by name"
          class="w-48 sm:w-56"
        />
      </svelte:fragment>
      {#if instructorError}
        <Banner tone="error" message={instructorError} onRetry={loadAll} />
      {:else if !instructorRows.length}
        <EmptyState
          title="No instructors yet"
          message="Instructor performance appears here once session history is imported."
          icon={Users}
        />
      {:else if !filteredInstructors.length}
        <EmptyState
          title="No matching instructors"
          message={`Nobody matches "${instructorQuery.trim()}".`}
          icon={Users}
        />
      {:else}
        <div class="thin-scroll overflow-x-auto">
          <table class="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr class="border-b border-ink/10 bg-canvas/70">
                {#each INSTRUCTOR_COLUMNS as col (col.key)}
                  {@const active = instructorSort.key === col.key}
                  <th scope="col" aria-sort={ariaSort(instructorSort, col)} class="p-0">
                    <button
                      type="button"
                      class="sort-head {col.kind === 'text' ? '' : 'justify-end'} {active ? 'text-ink' : 'text-ink/65'}"
                      onclick={() => (instructorSort = nextSort(instructorSort, col))}
                    >
                      {#if col.kind === "text"}{col.label}{/if}
                      {#if active}
                        <svelte:component this={instructorSort.dir === "asc" ? ArrowUp : ArrowDown} class="h-3 w-3 shrink-0" aria-hidden="true" />
                      {:else}
                        <ChevronsUpDown class="h-3 w-3 shrink-0 opacity-40" aria-hidden="true" />
                      {/if}
                      {#if col.kind !== "text"}{col.label}{/if}
                    </button>
                  </th>
                {/each}
              </tr>
            </thead>
            <tbody>
              {#each sortedInstructors as row (row.instructor)}
                <tr class="border-b border-ink/6 last:border-b-0">
                  <td class="px-3 py-2.5 font-semibold text-ink">{row.instructor}</td>
                  <td class="px-3 py-2.5 text-right tabular-nums text-ink/80">{row.sessions}</td>
                  <td class="px-3 py-2.5 text-right">
                    <Badge tone={utilizationTone(row.avg_utilization)} size="xs">{pct(row.avg_utilization)}</Badge>
                  </td>
                  <td class="px-3 py-2.5 text-right tabular-nums text-ink/80">{avgCheckedIn(row.avg_checked_in)}</td>
                  <td class="px-3 py-2.5 text-right tabular-nums text-ink/80">{classTypesCount(row.class_types)}</td>
                  <td class="px-3 py-2.5 text-right whitespace-nowrap text-ink/65">
                    {row.last_session ? formatShortDate(parseDateStr(String(row.last_session).slice(0, 10))) : "–"}
                  </td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
        <p class="mt-3 text-xs text-ink/45">{instructorCountText(filteredInstructors.length, instructorRows.length)}</p>
      {/if}
    </Panel>
  {/if}

  {#if sourceText}
    <p class="text-sm leading-6 text-ink/65">
      Data source: uploaded MarianaTek session history, {sourceText}.
      Utilization is checked-in attendance relative to capacity.
    </p>
  {/if}
</div>

<style>
  /* A column heading you can click to sort: the whole cell is the button. */
  .sort-head {
    display: flex;
    width: 100%;
    align-items: center;
    gap: 0.25rem;
    padding: 0.625rem 0.75rem;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    white-space: nowrap;
    cursor: pointer;
    transition: color 120ms ease, background-color 120ms ease;
  }
  .sort-head:hover {
    color: var(--color-ink);
    background-color: color-mix(in srgb, var(--color-ink) 5%, transparent);
  }
  .sort-head:focus-visible {
    outline: 2px solid var(--color-accent);
    outline-offset: -2px;
  }
  /* Room for a thumb on phones and tablets. */
  @media (pointer: coarse) {
    .sort-head {
      min-height: 2.75rem;
    }
  }
</style>
