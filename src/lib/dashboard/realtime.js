// Live dashboard updates over a single Realtime channel (one WebSocket per
// tab; the client multiplexes all four table subscriptions over it).
// INSERT/UPDATE events are RLS-scoped per subscriber; DELETE events carry
// only the primary key. Callers should treat events as "something changed"
// signals and re-derive state from payload.new / a refetch — never as the
// sole source of truth, since a dropped connection auto-reconnects without
// replaying missed events (the existing load-on-navigate behavior covers
// those gaps).

export function subscribeDashboardRealtime(
  supabase,
  { onProjects, onBoard, onWorkspace, onFundraising, onTimeClock, onSpaces } = {},
) {
  if (!supabase) return () => {};

  const channel = supabase
    .channel("dashboard-live")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "projects" },
      (payload) => onProjects?.(payload),
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "board_projects" },
      (payload) => onBoard?.(payload),
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "board_project_tasks" },
      (payload) => onBoard?.(payload),
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "workspace_tasks" },
      (payload) => onWorkspace?.(payload),
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "fundraising_prospects" },
      (payload) => onFundraising?.(payload),
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "fundraising_interactions" },
      (payload) => onFundraising?.(payload),
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "fundraising_donor_profiles" },
      (payload) => onFundraising?.(payload),
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "fundraising_outreach_campaigns" },
      (payload) => onFundraising?.(payload),
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "fundraising_outreach_items" },
      (payload) => onFundraising?.(payload),
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "fundraising_templates" },
      (payload) => onFundraising?.(payload),
    )
    // The studio iPad kiosk pushes punches, roster edits, and a heartbeat on
    // every sync, so the Time Clock view can stay live while staff clock in.
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "timeclock_punches" },
      (payload) => onTimeClock?.(payload),
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "timeclock_employees" },
      (payload) => onTimeClock?.(payload),
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "timeclock_kiosk_status" },
      (payload) => onTimeClock?.(payload),
    )
    // Event requests arrive from the public /eventsrequest form via the
    // Apps Script webhook, so the Studio Spaces queue refreshes live.
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "event_requests" },
      (payload) => onSpaces?.(payload),
    )
    .subscribe();

  // A channel of its own: Supabase refuses a whole channel when one of its
  // tables is not published, and these two are not until their migration runs.
  // If it is refused, only Private Events goes without live updates; the tab
  // still loads when it is opened and after every change made in it.
  const privateEvents = supabase
    .channel("dashboard-private-events")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "private_event_requests" },
      (payload) => onSpaces?.(payload),
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "private_events" },
      (payload) => onSpaces?.(payload),
    )
    .subscribe(() => {});

  return () => {
    supabase.removeChannel(channel);
    supabase.removeChannel(privateEvents);
  };
}
