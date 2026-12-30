<script>
  import { onMount, untrack } from "svelte";
  import {
    CalendarCheck,
    CalendarDays,
    CalendarRange,
    ChartColumn,
    CircleDashed,
    DoorOpen,
    GraduationCap,
    Inbox,
    PartyPopper,
    Users,
  } from "@lucide/svelte";
  import StatCard from "../ui/StatCard.svelte";
  import Tabs from "../ui/Tabs.svelte";
  import ScheduleBuilderTab from "./ScheduleBuilderTab.svelte";
  import InstructorsTab from "./InstructorsTab.svelte";
  import RoomsFormatsTab from "./RoomsFormatsTab.svelte";
  import SpaceCalendarTab from "./SpaceCalendarTab.svelte";
  import EventRequestsTab from "./EventRequestsTab.svelte";
  import ClassRequestsTab from "./ClassRequestsTab.svelte";
  import PrivateEventsTab from "./PrivateEventsTab.svelte";
  import InsightsTab from "./InsightsTab.svelte";
  import { chicagoToday, currentPlan, loadPlans, monthLabel } from "../../../lib/dashboard/scheduleBuilder.js";

  // `profile` is part of the module contract; this view does not need it.
  let { supabase, profile = null, refreshKey = 0 } = $props();

  let activeTab = $state("schedule");
  // Tabs mount on first visit and then stay mounted (hidden), so their
  // state survives switching back and forth.
  let visited = $state({ schedule: true });
  $effect(() => {
    const id = activeTab;
    untrack(() => {
      if (!visited[id]) visited = { ...visited, [id]: true };
    });
  });

  let classesAWeek = $state(null);
  let classesHint = $state("No plan yet");
  let openSlots = $state(null);
  let openHint = $state("");
  let instructorCount = $state(0);
  let formatCount = $state(0);
  let bookingsThisWeek = $state(0);
  let pendingRequests = $state(0);
  let privateNeeds = $state(0); // from the Private Events tab
  let statsLoading = $state(true);
  // Bumped whenever a tab changes data, so every tab and the stat cards
  // stay honest.
  let dataVersion = $state(0);

  const moduleTabs = $derived([
    { id: "schedule", label: "Schedule", icon: GraduationCap },
    { id: "instructors", label: "Instructors", icon: Users },
    { id: "rooms", label: "Rooms & Formats", icon: DoorOpen },
    { id: "calendar", label: "Space Calendar", icon: CalendarRange },
    {
      id: "requests",
      label: "Event Requests",
      icon: Inbox,
      count: pendingRequests > 0 ? pendingRequests : undefined,
    },
    { id: "classrequests", label: "Class Requests", icon: CalendarCheck },
    { id: "privateevents", label: "Private Events", icon: PartyPopper, count: privateNeeds > 0 ? privateNeeds : undefined },
    { id: "insights", label: "Insights", icon: ChartColumn },
  ]);

  let statsSeq = 0;
  async function loadStats() {
    if (!supabase) return;
    const mine = ++statsSeq;
    const weekAhead = new Date();
    weekAhead.setDate(weekAhead.getDate() + 7);
    const head = { count: "exact", head: true };

    const [plansRes, instructorsRes, formatsRes, bookingsRes, requestsRes] = await Promise.all([
      loadPlans(supabase),
      supabase.from("studio_instructors").select("id", head).eq("status", "active"),
      supabase.from("class_formats").select("id", head).eq("active", true),
      supabase
        .from("space_bookings")
        .select("id", head)
        .gte("ends_at", new Date().toISOString())
        .lte("starts_at", weekAhead.toISOString()),
      supabase.from("event_requests").select("id", head).eq("status", "pending"),
    ]);

    const plans = plansRes.data || [];
    const now = currentPlan(plans, chicagoToday());
    const latest = [...plans].sort((a, b) => (a.month < b.month ? 1 : -1))[0] || null;
    const [nowCount, openCount] = await Promise.all([
      now
        ? supabase.from("class_schedule_slots").select("id", head).eq("plan_id", now.id).eq("active", true)
        : Promise.resolve({ count: null }),
      latest
        ? supabase
            .from("class_schedule_slots")
            .select("id", head)
            .eq("plan_id", latest.id)
            .eq("active", true)
            .is("instructor", null)
        : Promise.resolve({ count: null }),
    ]);
    if (mine !== statsSeq) return;

    classesAWeek = now ? nowCount.count || 0 : null;
    // Each card says what it counts: the plan running now, the latest plan's
    // open classes, and active people on the roster.
    classesHint = now ? `Running now · ${monthLabel(now.month)} plan` : "No plan yet";
    openSlots = latest ? openCount.count || 0 : null;
    openHint = latest ? `In the ${monthLabel(latest.month)} plan` : "No plan yet";
    instructorCount = instructorsRes.error ? null : instructorsRes.count || 0;
    formatCount = formatsRes.error ? null : formatsRes.count || 0;
    bookingsThisWeek = bookingsRes.count || 0;
    pendingRequests = requestsRes.count || 0;
    statsLoading = false;
  }

  onMount(loadStats);

  let seenRefresh = untrack(() => refreshKey);
  $effect(() => {
    const key = refreshKey;
    untrack(() => {
      if (key === seenRefresh) return;
      seenRefresh = key;
      dataVersion += 1;
      loadStats();
    });
  });

  function handleDataChanged() {
    dataVersion += 1;
    loadStats();
  }

  // Class Requests and the Schedule tab hand each other a month.
  let assignRequest = $state.raw(null); // { month, n, openForm? }
  let showRequestsMonth = $state.raw(null); // { month, n }
  let handoff = 0;
  function assignFromRequests(month) {
    handoff += 1;
    assignRequest = { month, n: handoff };
    activeTab = "schedule";
  }
  function chooseOffer(month) {
    handoff += 1;
    assignRequest = { month, n: handoff, openForm: true };
    activeTab = "schedule";
  }
  function showAnswers(month) {
    handoff += 1;
    showRequestsMonth = { month, n: handoff };
    activeTab = "classrequests";
  }
  // On a phone the strip is wider than the screen: bring the open tab into
  // view, sideways only, so the page itself does not move.
  $effect(() => {
    void moduleTabs; // a number that appears makes a tab wider
    const tab = document.getElementById(`tab-${activeTab}`);
    const strip = tab?.parentElement;
    if (!strip) return;
    const a = tab.getBoundingClientRect();
    const b = strip.getBoundingClientRect();
    if (a.left < b.left || a.right > b.right) strip.scrollLeft += a.left - b.left - (b.width - a.width) / 2;
  });
  // Private Events opens a profile, to add a missing email.
  let showPerson = $state.raw(null); // { id, n }
  function openPerson(id) {
    handoff += 1;
    showPerson = { id, n: handoff };
    activeTab = "instructors";
  }
</script>

<section class="space-y-4" aria-labelledby="spaces-view-title">
  <h3 id="spaces-view-title" class="sr-only">Studio Spaces</h3>

  <!-- Three then two up to 2xl, so no label or hint is cut off; five across from 2xl. -->
  <div class="grid gap-3 sm:grid-cols-2 sm:[&>*:nth-child(5)]:col-span-2 lg:grid-cols-6 lg:[&>*:nth-child(-n+3)]:col-span-2 lg:[&>*:nth-child(n+4)]:col-span-3 2xl:grid-cols-5 2xl:[&>*:nth-child(n)]:col-span-1">
    <StatCard
      label="Classes a week"
      value={classesAWeek === null ? "–" : classesAWeek}
      hint={classesHint}
      icon={GraduationCap}
      tone="teal"
      loading={statsLoading}
    />
    <StatCard
      label="Open slots"
      value={openSlots === null ? "–" : openSlots}
      hint={openHint}
      icon={CircleDashed}
      tone={openSlots > 0 ? "rose" : "neutral"}
      loading={statsLoading}
    />
    <StatCard
      label="Instructors"
      value={instructorCount === null ? "–" : instructorCount}
      hint={formatCount === null ? "Not set up yet" : `Active on the roster · ${formatCount} ${formatCount === 1 ? "format" : "formats"}`}
      icon={Users}
      tone="gold"
      loading={statsLoading}
    />
    <StatCard
      label="Event requests"
      value={pendingRequests}
      icon={Inbox}
      tone={pendingRequests > 0 ? "rose" : "neutral"}
      hint="Waiting for a decision"
      loading={statsLoading}
    />
    <StatCard label="Room bookings" value={bookingsThisWeek} hint="Next 7 days" icon={CalendarDays} tone="gold" loading={statsLoading} />
  </div>

  <Tabs tabs={moduleTabs} bind:active={activeTab} label="Studio space sections" />

  <div id="tabpanel-schedule" role="tabpanel" aria-labelledby="tab-schedule" class:hidden={activeTab !== "schedule"}>
    <ScheduleBuilderTab {supabase} {dataVersion} onChanged={handleDataChanged} {assignRequest} onShowAnswers={showAnswers} />
  </div>

  {#if visited.instructors}
    <div id="tabpanel-instructors" role="tabpanel" aria-labelledby="tab-instructors" class:hidden={activeTab !== "instructors"}>
      <InstructorsTab {supabase} {dataVersion} onChanged={handleDataChanged} {showPerson} />
    </div>
  {/if}

  {#if visited.rooms}
    <div id="tabpanel-rooms" role="tabpanel" aria-labelledby="tab-rooms" class:hidden={activeTab !== "rooms"}>
      <RoomsFormatsTab {supabase} {dataVersion} onChanged={handleDataChanged} />
    </div>
  {/if}

  {#if visited.calendar}
    <div id="tabpanel-calendar" role="tabpanel" aria-labelledby="tab-calendar" class:hidden={activeTab !== "calendar"}>
      <SpaceCalendarTab {supabase} {dataVersion} onChanged={handleDataChanged} />
    </div>
  {/if}

  {#if visited.requests}
    <div id="tabpanel-requests" role="tabpanel" aria-labelledby="tab-requests" class:hidden={activeTab !== "requests"}>
      <EventRequestsTab {supabase} {dataVersion} onChanged={handleDataChanged} />
    </div>
  {/if}

  {#if visited.classrequests}
    <div id="tabpanel-classrequests" role="tabpanel" aria-labelledby="tab-classrequests" class:hidden={activeTab !== "classrequests"}>
      <ClassRequestsTab
        {supabase}
        {dataVersion}
        onChanged={handleDataChanged}
        onAssign={assignFromRequests}
        onChooseClasses={chooseOffer}
        onOpenSchedule={() => (activeTab = "schedule")}
        showMonth={showRequestsMonth}
      />
    </div>
  {/if}

  <!-- Always here, so its number is right before anyone opens it. -->
  <div id="tabpanel-privateevents" role="tabpanel" aria-labelledby="tab-privateevents" class:hidden={activeTab !== "privateevents"}>
    <PrivateEventsTab
      {supabase}
      {dataVersion}
      active={activeTab === "privateevents"}
      onChanged={handleDataChanged}
      onNeeds={(n) => (privateNeeds = n)}
      onOpenPerson={openPerson}
      onOpenCalendar={() => (activeTab = "calendar")}
    />
  </div>

  {#if visited.insights}
    <div id="tabpanel-insights" role="tabpanel" aria-labelledby="tab-insights" class:hidden={activeTab !== "insights"}>
      <InsightsTab {supabase} {dataVersion} onChanged={handleDataChanged} />
    </div>
  {/if}
</section>
