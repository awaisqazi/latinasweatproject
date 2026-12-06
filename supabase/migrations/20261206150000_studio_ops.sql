-- Studio operations manual (/operations) and shift checklist (/checklist).
-- Contract: src/lib/opsManual/README.md ("Server contract").
--
-- PRIVACY RULE. The repo is PUBLIC and both pages ship EMPTY. The manual is one
-- jsonb document per slug in public.studio_ops_manual, pushed out of band by
-- scripts/ops-manual.mjs through the Management API. Nothing is seeded here.
--
-- HOUSE PATTERN (same as 20261125120000_instructor_portal.sql): every table has
-- RLS on and zero grants for anon, so the Data API reaches them only through
-- SECURITY DEFINER RPCs that RETURN jsonb {ok, reason} and never raise on bad
-- input. The one exception is the dashboard: `authenticated` users holding the
-- new `studio_ops` module may select and delete public.studio_ops_runs under
-- RLS. Run tokens sit in a side table nobody can read (the potluck pattern),
-- so the dashboard sees runs and never a token hash.
--
-- No passcode, on purpose (owner's rule for studio tools, like /inventory and
-- /checkin). A run token only proves "this browser started this run".
--
-- Slugs: 'studio' is the real manual and log; 'studio-dev' is a throwaway copy
-- for browser testing.
--
-- Calendar: "today" is (now() at time zone 'America/Chicago')::date and a week
-- runs Monday to Sunday. Ticks are bucketed by their own time, in Chicago.
--
-- pgcrypto lives in the `extensions` schema on this project, so
-- gen_random_bytes and digest are schema-qualified and every function pins
-- search_path.
--
-- Assigned tasks and the Time Clock link: a chair (module studio_ops) assigns
-- the tasks coordinators must focus on in public.studio_ops_assignments, one
-- row per assignment with its own schedule (one date, chosen weekdays or
-- every day, with optional bounds, skipped dates, a time of day and a note;
-- each for every shift, the opening shift only or the closing shift only). A
-- run can be linked to the coordinator's open time-clock punch
-- (public.timeclock_punches, written by the kiosk iPad, see
-- 20260801120000_time_clock_module.sql), and the kiosk (module time_clock)
-- reads today's assigned list and writes a sign-off at clock-out.
--
-- Additive only: five new tables, one trigger, new functions, one module key
-- on profile_modules_module_check. Reads timeclock_* and profiles, never
-- writes them.
--
-- Applied to production on 2026-12-06 (ledger version 20261206150000).

-- 1) Register the module so User Access can grant it -------------------------
-- Same list as 20261127120000_instructor_portal_admin.sql plus the new key.

alter table public.profile_modules
  drop constraint if exists profile_modules_module_check;

alter table public.profile_modules
  add constraint profile_modules_module_check
  check (
    module in (
      'marketing', 'board_projects', 'volunteers', 'subs', 'events',
      'elections', 'gala', 'users', 'spaces', 'fundraising', 'inventory',
      'time_clock', 'instructor_portal', 'studio_ops'
    )
  );

-- 2) Tables ------------------------------------------------------------------

-- The manual (see the README for the document). The copy of record.
create table if not exists public.studio_ops_manual (
  slug text primary key,
  content jsonb not null,
  updated_at timestamptz not null default now(),
  constraint studio_ops_manual_slug_check
    check (slug ~ '^[a-z0-9-]{3,40}$'),
  constraint studio_ops_manual_object_check
    check (jsonb_typeof(content) = 'object')
);

-- Every replaced document, filed by the trigger below. Newest 50 per slug.
create table if not exists public.studio_ops_manual_history (
  id bigint generated always as identity primary key,
  slug text not null,
  content jsonb not null,
  content_updated_at timestamptz not null,
  replaced_at timestamptz not null default now(),
  constraint studio_ops_manual_history_slug_check
    check (slug ~ '^[a-z0-9-]{3,40}$')
);

create index if not exists studio_ops_manual_history_slug_id_idx
  on public.studio_ops_manual_history (slug, id desc);

-- One row per checklist run. ticks = { "<task id>": "<ISO time>" }.
-- snapshot, done_count and task_count are written once, on submit.
create table if not exists public.studio_ops_runs (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  shift_date date not null,
  coordinator_name text not null,
  parts text[] not null default '{}',
  ticks jsonb not null default '{}'::jsonb,
  handoff_note text,
  staff_note text,
  started_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  submitted_at timestamptz,
  snapshot jsonb,
  done_count integer,
  task_count integer,
  -- Time Clock link. The ids are the kiosk's own client-generated UUIDs; the
  -- foreign keys are safe because the kiosk upserts rows by id and deletes
  -- by tombstone (deleted_at), so a hard delete only ever comes from an
  -- admin, and then the run keeps its names and loses the link.
  employee_id uuid references public.timeclock_employees (id) on delete set null,
  punch_id uuid references public.timeclock_punches (id) on delete set null,
  -- Full name from the time clock. Dashboard only: no anon RPC returns it.
  employee_name text,
  source text not null default 'web',
  -- Why assigned tasks were left undone, asked at sign-off.
  skip_note text,
  -- Written at submit: one entry per applicable assigned item.
  assigned jsonb,
  assigned_count integer,
  assigned_done integer,
  constraint studio_ops_runs_slug_check
    check (slug ~ '^[a-z0-9-]{3,40}$'),
  constraint studio_ops_runs_name_check
    check (char_length(coordinator_name) between 1 and 40),
  constraint studio_ops_runs_parts_check
    check (parts <@ array['opening', 'closing']::text[]),
  constraint studio_ops_runs_ticks_check
    check (jsonb_typeof(ticks) = 'object'),
  constraint studio_ops_runs_handoff_note_check
    check (handoff_note is null or char_length(handoff_note) <= 1500),
  constraint studio_ops_runs_staff_note_check
    check (staff_note is null or char_length(staff_note) <= 1500),
  constraint studio_ops_runs_snapshot_check
    check (snapshot is null or jsonb_typeof(snapshot) = 'array'),
  constraint studio_ops_runs_employee_name_check
    check (employee_name is null or char_length(employee_name) <= 120),
  constraint studio_ops_runs_source_check
    check (source in ('web', 'kiosk')),
  constraint studio_ops_runs_skip_note_check
    check (skip_note is null or char_length(skip_note) <= 1500),
  constraint studio_ops_runs_assigned_check
    check (assigned is null or jsonb_typeof(assigned) = 'array')
);

create index if not exists studio_ops_runs_slug_day_idx
  on public.studio_ops_runs (slug, shift_date);
create index if not exists studio_ops_runs_slug_updated_idx
  on public.studio_ops_runs (slug, updated_at desc);
create index if not exists studio_ops_runs_slug_submitted_idx
  on public.studio_ops_runs (slug, submitted_at desc)
  where submitted_at is not null;
-- At most one run per punch and slug.
create unique index if not exists studio_ops_runs_slug_punch_key
  on public.studio_ops_runs (slug, punch_id)
  where punch_id is not null;
create index if not exists studio_ops_runs_employee_idx
  on public.studio_ops_runs (employee_id)
  where employee_id is not null;

-- sha256 of the hex token the coordinator's browser holds. Never readable.
create table if not exists public.studio_ops_run_tokens (
  run_id uuid primary key references public.studio_ops_runs(id) on delete cascade,
  token_hash bytea not null
);

-- The chair's assignments: the tasks coordinators must focus on, one row per
-- assignment, each with its own schedule (README, "Assignments"). A manual
-- task (task_id) or the chair's own words (text); who it is for (shift: null
-- for every shift, or 'opening' / 'closing'); repeat 'once' (on_date),
-- 'weekly' (weekdays, ISO 1 = Monday ... 7 = Sunday) or 'daily', the last two
-- with optional starts_on / ends_on bounds and skip_dates (days it is left
-- out); an optional time of day and note. The row id is the tick key, so the
-- same manual task can be assigned twice in a day and ticked twice. Written
-- only through the studio_ops_assign_* RPCs (and the seed script's
-- Management API insert).
-- Earlier drafts of this file kept the assignments as per-weekday plans
-- (public.studio_ops_plans and its functions). They were never applied; drop
-- them so a database that ran a draft is left clean.
drop function if exists public.studio_ops_plan_save(text, smallint, date, jsonb);
drop function if exists public.studio_ops_plan_clear(text, date);
drop function if exists public.studio_ops_plan_for(text, date);
drop function if exists app_private.studio_ops_plan_items(text, date);
drop function if exists app_private.studio_ops_merge_items(jsonb, jsonb);
drop function if exists app_private.studio_ops_resolve(jsonb, jsonb);
drop function if exists app_private.studio_ops_clean_plan_items(jsonb, jsonb);
drop function if exists app_private.studio_ops_clean_plan_items(jsonb);
drop table if exists public.studio_ops_plans;

create table if not exists public.studio_ops_assignments (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  task_id text,
  text text,
  shift text,
  repeat text not null,
  on_date date,
  weekdays smallint[],
  starts_on date,
  ends_on date,
  skip_dates date[] not null default '{}',
  at_time time,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid,
  updated_by_name text,
  constraint studio_ops_assignments_slug_check
    check (slug ~ '^[a-z0-9-]{3,40}$'),
  constraint studio_ops_assignments_what_check
    check ((task_id is null) <> (text is null)),
  constraint studio_ops_assignments_task_check
    check (task_id is null or task_id ~ '^[a-z0-9][a-z0-9-]{1,59}$'),
  constraint studio_ops_assignments_text_check
    check (text is null or char_length(text) between 1 and 200),
  constraint studio_ops_assignments_shift_check
    check (shift is null or shift in ('opening', 'closing')),
  constraint studio_ops_assignments_repeat_check
    check (
      (repeat = 'once' and on_date is not null and weekdays is null
        and starts_on is null and ends_on is null and cardinality(skip_dates) = 0)
      or (repeat = 'weekly' and on_date is null and weekdays is not null
        and cardinality(weekdays) between 1 and 7
        and weekdays <@ array[1, 2, 3, 4, 5, 6, 7]::smallint[])
      or (repeat = 'daily' and on_date is null and weekdays is null)
    ),
  constraint studio_ops_assignments_bounds_check
    check (starts_on is null or ends_on is null or ends_on >= starts_on),
  constraint studio_ops_assignments_skips_check
    check (cardinality(skip_dates) <= 60),
  constraint studio_ops_assignments_note_check
    check (note is null or char_length(note) between 1 and 80),
  constraint studio_ops_assignments_updated_by_name_check
    check (updated_by_name is null or char_length(updated_by_name) <= 200)
);

create index if not exists studio_ops_assignments_slug_idx
  on public.studio_ops_assignments (slug);

-- 3) RLS + grants ------------------------------------------------------------
-- Supabase's default privileges grant new public tables (and sequences) to
-- anon/authenticated, so these REVOKEs are load bearing. The SECURITY DEFINER
-- functions run as the owner and are unaffected.

alter table public.studio_ops_manual enable row level security;
alter table public.studio_ops_manual_history enable row level security;
alter table public.studio_ops_runs enable row level security;
alter table public.studio_ops_run_tokens enable row level security;
alter table public.studio_ops_assignments enable row level security;

revoke all on table public.studio_ops_manual from public, anon, authenticated, service_role;
revoke all on table public.studio_ops_manual_history from public, anon, authenticated, service_role;
revoke all on table public.studio_ops_runs from public, anon, authenticated, service_role;
revoke all on table public.studio_ops_run_tokens from public, anon, authenticated, service_role;
revoke all on table public.studio_ops_assignments from public, anon, authenticated, service_role;
revoke all on sequence public.studio_ops_manual_history_id_seq from public, anon, authenticated, service_role;

-- Dashboard: read and delete runs, nothing else. A delete takes the token row
-- with it (on delete cascade; referential actions bypass RLS).
grant select, delete on table public.studio_ops_runs to authenticated;

drop policy if exists studio_ops_runs_select on public.studio_ops_runs;
create policy studio_ops_runs_select
  on public.studio_ops_runs
  for select
  to authenticated
  using ((select app_private.has_module('studio_ops')));

drop policy if exists studio_ops_runs_delete on public.studio_ops_runs;
create policy studio_ops_runs_delete
  on public.studio_ops_runs
  for delete
  to authenticated
  using ((select app_private.has_module('studio_ops')));

-- Assignments: module holders read; every write goes through the RPCs.
grant select on table public.studio_ops_assignments to authenticated;

drop policy if exists studio_ops_assignments_select on public.studio_ops_assignments;
create policy studio_ops_assignments_select
  on public.studio_ops_assignments
  for select
  to authenticated
  using ((select app_private.has_module('studio_ops')));

-- 4) History trigger ---------------------------------------------------------
-- Fires on every replacement of the document (the push script's upsert takes
-- the UPDATE path once a slug exists), whenever the content actually changes.

create or replace function app_private.studio_ops_keep_history()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare
  v_keep constant integer := 50;
begin
  if new.content is not distinct from old.content then
    return new;
  end if;

  insert into public.studio_ops_manual_history (slug, content, content_updated_at, replaced_at)
  values (old.slug, old.content, old.updated_at, new.updated_at);

  delete from public.studio_ops_manual_history h
  where h.slug = old.slug
    and h.id not in (
      select k.id
      from public.studio_ops_manual_history k
      where k.slug = old.slug
      order by k.id desc
      limit v_keep
    );

  return new;
end;
$fn$;

revoke all on function app_private.studio_ops_keep_history() from public;

drop trigger if exists studio_ops_manual_keep_history on public.studio_ops_manual;
create trigger studio_ops_manual_keep_history
before update on public.studio_ops_manual
for each row execute function app_private.studio_ops_keep_history();

-- 5) Private helpers ---------------------------------------------------------

-- A tick time from the client, or null when it is not an ISO 8601 date-time.
-- The pattern goes first so words Postgres would accept ('now', 'today',
-- 'infinity', 'epoch') never reach the cast.
create or replace function app_private.studio_ops_parse_time(p_value text)
returns timestamptz
language plpgsql
stable
set search_path = public, pg_temp
as $fn$
begin
  if p_value is null
     or p_value !~ '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,6})?)?(Z|[+-]\d{2}(:?\d{2})?)$' then
    return null;
  end if;
  return p_value::timestamptz;
exception when others then
  return null;
end;
$fn$;

-- Ticks as stored: same keys, every value an ISO time in UTC with
-- milliseconds. A value that does not parse, or is more than 5 minutes in the
-- future, becomes now(). Returns null when the ticks are refused: not an
-- object, more than 400 keys, or a key that is not a task id.
create or replace function app_private.studio_ops_clean_ticks(p_ticks jsonb)
returns jsonb
language plpgsql
stable
set search_path = public, pg_temp
as $fn$
declare
  v_out jsonb := '{}'::jsonb;
  v_key text;
  v_val jsonb;
  v_at timestamptz;
  v_n integer := 0;
begin
  if p_ticks is null or jsonb_typeof(p_ticks) <> 'object' then
    return null;
  end if;

  for v_key, v_val in select e.key, e.value from jsonb_each(p_ticks) e loop
    v_n := v_n + 1;
    if v_n > 400 or v_key !~ '^[a-z0-9][a-z0-9-]{1,59}$' then
      return null;
    end if;
    v_at := case when jsonb_typeof(v_val) = 'string'
                 then app_private.studio_ops_parse_time(v_val #>> '{}')
                 end;
    if v_at is null or v_at > now() + interval '5 minutes' then
      v_at := now();
    end if;
    v_out := v_out || jsonb_build_object(
      v_key,
      to_char(v_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
    );
  end loop;

  return v_out;
end;
$fn$;

-- Picked parts, sorted and de-duplicated, or null when any is not a pickable
-- part. A null array is an empty pick (a mid-day shift).
create or replace function app_private.studio_ops_clean_parts(p_parts text[])
returns text[]
language sql
immutable
set search_path = public, pg_temp
as $fn$
  select case
    when p_parts is null then '{}'::text[]
    when exists (
      select 1 from unnest(p_parts) p
      where p is null or p not in ('opening', 'closing')
    ) then null
    else array(
      select p from unnest(array['opening', 'closing']) p
      where p = any (p_parts)
    )
  end;
$fn$;

-- A note as stored: trimmed, cut at 1,500 characters, empty as null.
create or replace function app_private.studio_ops_clean_note(p_note text)
returns text
language sql
immutable
set search_path = public, pg_temp
as $fn$
  select nullif(btrim(left(btrim(coalesce(p_note, '')), 1500)), '');
$fn$;

-- The latest tick per task for a slug between two Chicago dates (inclusive),
-- leaving out one run (null leaves none out). Runs whose last save was before
-- the window cannot hold a tick inside it (a tick is never stored later than
-- its save plus 5 minutes), so the scan starts there. Only runs whose
-- shift_date is from 3 days before the window to 1 day after it are read (the
-- slug and shift_date index): a web run takes saves for at most 36 hours
-- after it starts, and a linked run's shift_date is its punch's clock-in
-- date, so its ticks (and the kiosk's, stamped at sign-off) fall inside that.
--
-- This is on the anonymous board's path, so tick values are not sent through
-- the plpgsql parser: every write stores them as UTC with milliseconds
-- ("2026-12-01T15:00:00.000Z"), so only values of exactly that shape, with a
-- real calendar date, are cast; anything else is skipped and never raises.
-- The nested CASEs keep the order of the checks.
create or replace function app_private.studio_ops_latest_ticks(
  p_slug text,
  p_from date,
  p_to date,
  p_skip_run uuid
)
returns table (task_id text, name text, at timestamptz, at_text text)
language sql
stable
set search_path = public, pg_temp
as $fn$
  select distinct on (t.key)
    t.key, r.coordinator_name, t.at, t.value
  from public.studio_ops_runs r
  cross join lateral (
    select e.key, e.value,
      case when e.value ~ '^[1-9][0-9]{3}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])T([01][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]\.[0-9]{3}Z$'
        then case when substr(e.value, 9, 2)::integer <= case substr(e.value, 6, 2)
                         when '02' then case when substr(e.value, 1, 4)::integer % 4 = 0
                                                  and (substr(e.value, 1, 4)::integer % 100 <> 0
                                                       or substr(e.value, 1, 4)::integer % 400 = 0)
                                             then 29 else 28 end
                         when '04' then 30 when '06' then 30 when '09' then 30 when '11' then 30
                         else 31 end
                  then e.value::timestamptz end
      end as at
    from jsonb_each_text(r.ticks) e
  ) t
  where r.slug = p_slug
    and r.shift_date between p_from - 3 and p_to + 1
    and (p_skip_run is null or r.id <> p_skip_run)
    and r.updated_at >= (p_from::timestamp at time zone 'America/Chicago') - interval '10 minutes'
    and t.at is not null
    and t.at >= (p_from::timestamp at time zone 'America/Chicago')
    and t.at < ((p_to + 1)::timestamp at time zone 'America/Chicago')
  order by t.key, t.at desc;
$fn$;

-- The submit snapshot (README, "submit"): one entry per checklist task in the
-- run's parts, in checklist order (part, then group `order` with unordered
-- groups last, then document position). `remind` and `checklist: false` tasks
-- are left out. done_at is this run's own tick; for cleaning (day) and weekly
-- (week) tasks with no own tick, the latest tick by another run in that window,
-- with done_by naming who. The day and the week are those of p_date, the run's
-- shift_date, never today. Reads a malformed document without raising: what it
-- cannot read it skips.
-- An earlier draft took no date (it used today); drop it so no overload stays.
drop function if exists app_private.studio_ops_snapshot(text, jsonb, text[], jsonb, uuid);
create or replace function app_private.studio_ops_snapshot(
  p_slug text,
  p_content jsonb,
  p_parts text[],
  p_ticks jsonb,
  p_run_id uuid,
  p_date date
)
returns jsonb
language sql
stable
set search_path = public, pg_temp
as $fn$
  with
  cal as (
    select p_date as today
  ),
  win as (
    select today, today - (extract(isodow from today)::integer - 1) as week_start
    from cal
  ),
  sec as (
    select s.value as sec, s.ord as sec_ord
    from jsonb_array_elements(
      case when jsonb_typeof(p_content -> 'sections') = 'array'
           then p_content -> 'sections' else '[]'::jsonb end
    ) with ordinality s(value, ord)
    where jsonb_typeof(s.value) = 'object'
  ),
  blk as (
    select b.value as blk, sec.sec_ord, b.ord as blk_ord
    from sec
    cross join lateral jsonb_array_elements(
      case when jsonb_typeof(sec.sec -> 'blocks') = 'array'
           then sec.sec -> 'blocks' else '[]'::jsonb end
    ) with ordinality b(value, ord)
    where jsonb_typeof(b.value) = 'object'
      and b.value ->> 'type' = 'tasks'
      and jsonb_typeof(b.value -> 'items') = 'array'
      and (
        b.value ->> 'part' in ('shift', 'cleaning', 'weekly')
        or (b.value ->> 'part' in ('opening', 'closing') and (b.value ->> 'part') = any (p_parts))
      )
  ),
  task as (
    select
      blk.blk ->> 'part' as part,
      array_position(array['opening', 'shift', 'cleaning', 'weekly', 'closing'], blk.blk ->> 'part') as part_ord,
      case when jsonb_typeof(blk.blk -> 'order') = 'number'
           then (blk.blk -> 'order')::text::numeric end as grp_order,
      blk.sec_ord, blk.blk_ord, t.ord as task_ord,
      case when jsonb_typeof(blk.blk -> 'id') = 'string' then blk.blk ->> 'id' else '' end as group_id,
      case when jsonb_typeof(blk.blk -> 'title') = 'string' then blk.blk ->> 'title' else '' end as group_title,
      t.value ->> 'id' as task_id,
      t.value ->> 'text' as task_text,
      coalesce(t.value -> 'lead' = 'true'::jsonb, false) as is_lead
    from blk
    cross join lateral jsonb_array_elements(blk.blk -> 'items') with ordinality t(value, ord)
    where jsonb_typeof(t.value) = 'object'
      and jsonb_typeof(t.value -> 'id') = 'string'
      and jsonb_typeof(t.value -> 'text') = 'string'
      and t.value -> 'remind' is distinct from 'true'::jsonb
      and t.value -> 'checklist' is distinct from 'false'::jsonb
  ),
  day_ticks as (
    select l.task_id, l.name, l.at_text
    from win, app_private.studio_ops_latest_ticks(p_slug, win.today, win.today, p_run_id) l
  ),
  week_ticks as (
    select l.task_id, l.name, l.at_text
    from win, app_private.studio_ops_latest_ticks(p_slug, win.week_start, win.week_start + 6, p_run_id) l
  ),
  snap as (
    select
      task.*,
      p_ticks ->> task.task_id as own_at,
      case task.part when 'cleaning' then d.at_text when 'weekly' then w.at_text end as other_at,
      case task.part when 'cleaning' then d.name when 'weekly' then w.name end as other_name
    from task
    left join day_ticks d on d.task_id = task.task_id
    left join week_ticks w on w.task_id = task.task_id
  )
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'part', part,
      'group_id', group_id,
      'group_title', group_title,
      'task_id', task_id,
      'text', task_text,
      'lead', is_lead,
      'done_at', coalesce(own_at, other_at),
      'done_by', case when own_at is null then other_name end
    )
    order by part_ord, grp_order asc nulls last, sec_ord, blk_ord, task_ord
  ), '[]'::jsonb)
  from snap;
$fn$;

-- Every checklist task of a document, any part (not `remind`, not
-- `checklist: false`), with its group and document position. Reads a
-- malformed document without raising.
create or replace function app_private.studio_ops_tasks(p_content jsonb)
returns table (
  task_id text,
  task_text text,
  part text,
  group_id text,
  group_title text,
  sec_ord bigint,
  blk_ord bigint,
  task_ord bigint
)
language sql
immutable
set search_path = public, pg_temp
as $fn$
  select
    t.value ->> 'id',
    t.value ->> 'text',
    b.value ->> 'part',
    case when jsonb_typeof(b.value -> 'id') = 'string' then b.value ->> 'id' else '' end,
    case when jsonb_typeof(b.value -> 'title') = 'string' then b.value ->> 'title' else '' end,
    s.ord, b.ord, t.ord
  from jsonb_array_elements(
         case when jsonb_typeof(p_content -> 'sections') = 'array'
              then p_content -> 'sections' else '[]'::jsonb end
       ) with ordinality s(value, ord)
  cross join lateral jsonb_array_elements(
         case when jsonb_typeof(s.value -> 'blocks') = 'array'
              then s.value -> 'blocks' else '[]'::jsonb end
       ) with ordinality b(value, ord)
  cross join lateral jsonb_array_elements(
         case when jsonb_typeof(b.value -> 'items') = 'array'
              then b.value -> 'items' else '[]'::jsonb end
       ) with ordinality t(value, ord)
  where jsonb_typeof(s.value) = 'object'
    and jsonb_typeof(b.value) = 'object'
    and b.value ->> 'type' = 'tasks'
    and b.value ->> 'part' in ('opening', 'shift', 'cleaning', 'weekly', 'closing')
    and jsonb_typeof(t.value) = 'object'
    and jsonb_typeof(t.value -> 'id') = 'string'
    and jsonb_typeof(t.value -> 'text') = 'string'
    and t.value -> 'remind' is distinct from 'true'::jsonb
    and t.value -> 'checklist' is distinct from 'false'::jsonb;
$fn$;

-- Trims whitespace (spaces, tabs, line breaks) at both ends.
create or replace function app_private.studio_ops_trim(p_text text)
returns text
language sql
immutable
set search_path = public, pg_temp
as $fn$
  select regexp_replace(p_text, '^[[:space:]]+|[[:space:]]+$', '', 'g');
$fn$;

-- A date from a jsonb string "YYYY-MM-DD", or null when it is not a real date.
create or replace function app_private.studio_ops_parse_date(p_value jsonb)
returns date
language plpgsql
immutable
set search_path = public, pg_temp
as $fn$
begin
  if p_value is null or jsonb_typeof(p_value) <> 'string'
     or (p_value #>> '{}') !~ '^\d{4}-\d{2}-\d{2}$' then
    return null;
  end if;
  return (p_value #>> '{}')::date;
exception when others then
  return null;
end;
$fn$;

-- One assignment checked and normalised (README, "Assignments"), mirrored by
-- validateAssignment in schema.js. Answers { ok: false, reason } with reason
-- 'bad-assignment' (any field) or 'bad-task' (only the manual task is wrong:
-- checked last, and only with p_content), else { ok: true, id, task_id, text,
-- shift, repeat, on_date, weekdays, starts_on, ends_on, skip_dates, at_time,
-- note }. Fields that do not belong to the repeat kind are nulled without
-- being read. The read-only row keys (slug, created_at, updated_at,
-- updated_by, updated_by_name) are ignored; any other key refuses.
create or replace function app_private.studio_ops_clean_assignment(p jsonb, p_content jsonb)
returns jsonb
language plpgsql
immutable
set search_path = public, pg_temp
as $fn$
declare
  v_bad constant jsonb := jsonb_build_object('ok', false, 'reason', 'bad-assignment');
  v_id uuid;
  v_task text;
  v_text text;
  v_part text;
  v_shift text;
  v_repeat text;
  v_on date;
  v_days smallint[];
  v_start date;
  v_end date;
  v_skips date[] := '{}';
  v_time time;
  v_note text;
begin
  if p is null or jsonb_typeof(p) <> 'object'
     or exists (select 1 from jsonb_object_keys(p) k
                where k not in ('id', 'task_id', 'text', 'shift', 'repeat', 'on_date', 'weekdays',
                                'starts_on', 'ends_on', 'skip_dates', 'at_time', 'note',
                                'slug', 'created_at', 'updated_at', 'updated_by', 'updated_by_name')) then
    return v_bad;
  end if;

  if coalesce(jsonb_typeof(p -> 'id'), 'null') <> 'null' then
    if jsonb_typeof(p -> 'id') <> 'string'
       or lower(p ->> 'id') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      return v_bad;
    end if;
    v_id := lower(p ->> 'id')::uuid;
  end if;

  if (coalesce(jsonb_typeof(p -> 'task_id'), 'null') = 'null')
     = (coalesce(jsonb_typeof(p -> 'text'), 'null') = 'null') then
    return v_bad;
  end if;
  if coalesce(jsonb_typeof(p -> 'task_id'), 'null') <> 'null' then
    if jsonb_typeof(p -> 'task_id') <> 'string' or (p ->> 'task_id') !~ '^[a-z0-9][a-z0-9-]{1,59}$' then
      return v_bad;
    end if;
    v_task := p ->> 'task_id';
  else
    if jsonb_typeof(p -> 'text') <> 'string' then
      return v_bad;
    end if;
    v_text := app_private.studio_ops_trim(p ->> 'text');
    if char_length(v_text) < 1 or char_length(v_text) > 200 then
      return v_bad;
    end if;
  end if;

  if coalesce(jsonb_typeof(p -> 'shift'), 'null') <> 'null' then
    if jsonb_typeof(p -> 'shift') <> 'string' or (p ->> 'shift') not in ('opening', 'closing') then
      return v_bad;
    end if;
    v_shift := p ->> 'shift';
  end if;

  if jsonb_typeof(p -> 'repeat') is distinct from 'string'
     or (p ->> 'repeat') not in ('once', 'weekly', 'daily') then
    return v_bad;
  end if;
  v_repeat := p ->> 'repeat';

  if v_repeat = 'once' then
    v_on := app_private.studio_ops_parse_date(p -> 'on_date');
    if v_on is null then
      return v_bad;
    end if;
  end if;

  if v_repeat = 'weekly' then
    if jsonb_typeof(p -> 'weekdays') is distinct from 'array'
       or jsonb_array_length(p -> 'weekdays') = 0
       or exists (select 1 from jsonb_array_elements(p -> 'weekdays') d
                  where jsonb_typeof(d) <> 'number' or d::text !~ '^[1-7]$') then
      return v_bad;
    end if;
    select array_agg(distinct (d::text)::smallint order by (d::text)::smallint)
    into v_days
    from jsonb_array_elements(p -> 'weekdays') d;
  end if;

  if v_repeat in ('weekly', 'daily') then
    if coalesce(jsonb_typeof(p -> 'starts_on'), 'null') <> 'null' then
      v_start := app_private.studio_ops_parse_date(p -> 'starts_on');
      if v_start is null then
        return v_bad;
      end if;
    end if;
    if coalesce(jsonb_typeof(p -> 'ends_on'), 'null') <> 'null' then
      v_end := app_private.studio_ops_parse_date(p -> 'ends_on');
      if v_end is null then
        return v_bad;
      end if;
    end if;
    if v_start is not null and v_end is not null and v_end < v_start then
      return v_bad;
    end if;
    if coalesce(jsonb_typeof(p -> 'skip_dates'), 'null') <> 'null' then
      if jsonb_typeof(p -> 'skip_dates') <> 'array'
         or exists (select 1 from jsonb_array_elements(p -> 'skip_dates') d
                    where app_private.studio_ops_parse_date(d) is null) then
        return v_bad;
      end if;
      -- Sorted, unique, the newest 60.
      select coalesce(array_agg(s.x order by s.x), '{}')
      into v_skips
      from (
        select distinct app_private.studio_ops_parse_date(d) as x
        from jsonb_array_elements(p -> 'skip_dates') d
        order by 1 desc
        limit 60
      ) s;
    end if;
  end if;

  if coalesce(jsonb_typeof(p -> 'at_time'), 'null') <> 'null' then
    if jsonb_typeof(p -> 'at_time') <> 'string'
       or (p ->> 'at_time') !~ '^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$' then
      return v_bad;
    end if;
    v_time := left(p ->> 'at_time', 5)::time;
  end if;

  if coalesce(jsonb_typeof(p -> 'note'), 'null') <> 'null' then
    if jsonb_typeof(p -> 'note') <> 'string' then
      return v_bad;
    end if;
    v_note := app_private.studio_ops_trim(p ->> 'note');
    if char_length(v_note) > 80 then
      return v_bad;
    end if;
    v_note := nullif(v_note, '');
  end if;

  -- Last: the manual task must be assignable now; its opening or closing part
  -- decides who it is for.
  if v_task is not null and p_content is not null then
    select t.part into v_part
    from app_private.studio_ops_tasks(p_content) t
    where t.task_id = v_task
    order by t.sec_ord, t.blk_ord, t.task_ord
    limit 1;
    if v_part is null then
      return jsonb_build_object('ok', false, 'reason', 'bad-task');
    end if;
    if v_part in ('opening', 'closing') then
      v_shift := null;
    end if;
  end if;

  return jsonb_build_object(
    'ok', true,
    'id', v_id,
    'task_id', v_task,
    'text', v_text,
    'shift', v_shift,
    'repeat', v_repeat,
    'on_date', v_on,
    'weekdays', v_days,
    'starts_on', v_start,
    'ends_on', v_end,
    'skip_dates', to_jsonb(v_skips),
    'at_time', to_char(v_time, 'HH24:MI'),
    'note', v_note
  );
end;
$fn$;

-- One stored assignment as the RPCs answer it. at_time is "HH:MM", dates are
-- "YYYY-MM-DD", created_at is fixed-width UTC (so it sorts as text).
create or replace function app_private.studio_ops_assignment_json(a public.studio_ops_assignments)
returns jsonb
language sql
stable
set search_path = public, pg_temp
as $fn$
  select jsonb_build_object(
    'id', a.id,
    'task_id', a.task_id,
    'text', a.text,
    'shift', a.shift,
    'repeat', a.repeat,
    'on_date', a.on_date,
    'weekdays', a.weekdays,
    'starts_on', a.starts_on,
    'ends_on', a.ends_on,
    'skip_dates', to_jsonb(a.skip_dates),
    'at_time', to_char(a.at_time, 'HH24:MI'),
    'note', a.note,
    'created_at', to_char(a.created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
    'updated_at', a.updated_at,
    'updated_by_name', a.updated_by_name
  );
$fn$;

-- Every assignment of a slug, oldest first.
create or replace function app_private.studio_ops_slug_assignments(p_slug text)
returns jsonb
language sql
stable
set search_path = public, pg_temp
as $fn$
  select coalesce(jsonb_agg(app_private.studio_ops_assignment_json(a) order by a.created_at, a.id), '[]'::jsonb)
  from public.studio_ops_assignments a
  where a.slug = p_slug;
$fn$;

-- Does an assignment (as jsonb) apply on a Chicago date? once: on_date is the
-- date. daily and weekly: the date is inside the optional bounds and not
-- skipped, and for weekly its ISO weekday is listed. Mirrored by appliesOn.
create or replace function app_private.studio_ops_applies(p_a jsonb, p_date date)
returns boolean
language sql
immutable
set search_path = public, pg_temp
as $fn$
  select coalesce(case p_a ->> 'repeat'
    when 'once' then app_private.studio_ops_parse_date(p_a -> 'on_date') = p_date
    when 'daily' then true
    when 'weekly' then coalesce(p_a -> 'weekdays' @> jsonb_build_array(extract(isodow from p_date)::integer), false)
    else false
  end, false)
  and (p_a ->> 'repeat' = 'once' or (
    (app_private.studio_ops_parse_date(p_a -> 'starts_on') is null
      or p_date >= app_private.studio_ops_parse_date(p_a -> 'starts_on'))
    and (app_private.studio_ops_parse_date(p_a -> 'ends_on') is null
      or p_date <= app_private.studio_ops_parse_date(p_a -> 'ends_on'))
    and not coalesce(p_a -> 'skip_dates' @> jsonb_build_array(to_char(p_date, 'YYYY-MM-DD')), false)
  ));
$fn$;

-- The resolver (README, "Resolved assigned list"), mirrored exactly by
-- resolveAssignments in schema.js: the assignments that apply on p_date, each
-- { key, assignment_id, task_id, text, note, time, when, repeat, part, scope,
--   group_id, group_title }
-- key = assignment id; scope is 'day' for every item. A manual assignment
-- resolves only while its task is a checklist task of the document (first
-- occurrence of the id wins; text, part and group from the manual); `when` is
-- the part for an opening or closing task, else the assignment's shift. A
-- custom assignment gets part 'assigned' and no group. Order: opening, every
-- shift, closing; then time (none last); then manual tasks in document order,
-- custom after; then created_at, then id.
create or replace function app_private.studio_ops_resolve_assignments(
  p_content jsonb,
  p_assignments jsonb,
  p_date date
)
returns jsonb
language sql
immutable
set search_path = public, pg_temp
as $fn$
  with
  t as (
    select distinct on (x.task_id) x.*
    from app_private.studio_ops_tasks(coalesce(p_content, '{}'::jsonb)) x
    order by x.task_id, x.sec_ord, x.blk_ord, x.task_ord
  ),
  a as (
    select e.value as it
    from jsonb_array_elements(
           case when jsonb_typeof(p_assignments) = 'array' then p_assignments else '[]'::jsonb end
         ) e
    where jsonb_typeof(e.value) = 'object'
      and jsonb_typeof(e.value -> 'id') = 'string'
      and app_private.studio_ops_applies(e.value, p_date)
  ),
  r as (
    select a.it, t.task_id as m_task, t.task_text, t.part as m_part, t.group_id, t.group_title,
           t.sec_ord, t.blk_ord, t.task_ord,
           case when (a.it ->> 'at_time') ~ '^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$'
                then left(a.it ->> 'at_time', 5) end as tm,
           case when jsonb_typeof(a.it -> 'note') = 'string'
                     and app_private.studio_ops_trim(a.it ->> 'note') <> ''
                then a.it ->> 'note' end as note,
           case when a.it ->> 'shift' in ('opening', 'closing') then a.it ->> 'shift' end as shift
    from a
    left join t
      on jsonb_typeof(a.it -> 'task_id') = 'string' and t.task_id = a.it ->> 'task_id'
    where (jsonb_typeof(a.it -> 'task_id') = 'string' and t.task_id is not null)
       or (jsonb_typeof(a.it -> 'task_id') is distinct from 'string'
           and jsonb_typeof(a.it -> 'text') = 'string')
  ),
  o as (
    select r.*,
           case when r.m_task is not null and r.m_part in ('opening', 'closing') then r.m_part
                else r.shift end as w
    from r
  )
  select coalesce(jsonb_agg(
    case when o.m_task is not null then
      jsonb_build_object(
        'key', o.it -> 'id', 'assignment_id', o.it -> 'id', 'task_id', o.m_task,
        'text', o.task_text, 'note', o.note, 'time', o.tm, 'when', o.w,
        'repeat', o.it -> 'repeat', 'part', o.m_part, 'scope', 'day',
        'group_id', o.group_id, 'group_title', o.group_title)
    else
      jsonb_build_object(
        'key', o.it -> 'id', 'assignment_id', o.it -> 'id', 'task_id', null,
        'text', o.it -> 'text', 'note', o.note, 'time', o.tm, 'when', o.w,
        'repeat', o.it -> 'repeat', 'part', 'assigned', 'scope', 'day',
        'group_id', null, 'group_title', null)
    end
    order by case o.w when 'opening' then 0 when 'closing' then 2 else 1 end,
             o.tm asc nulls last,
             (o.m_task is null), o.sec_ord, o.blk_ord, o.task_ord,
             coalesce(o.it ->> 'created_at', '') collate "C",
             (o.it ->> 'id') collate "C"
  ), '[]'::jsonb)
  from o;
$fn$;

-- The resolved assigned list for a slug and Chicago date. The one resolver
-- every RPC uses.
create or replace function app_private.studio_ops_assigned(p_slug text, p_date date)
returns jsonb
language sql
stable
set search_path = public, pg_temp
as $fn$
  select app_private.studio_ops_resolve_assignments(
    (select m.content from public.studio_ops_manual m where m.slug = p_slug),
    app_private.studio_ops_slug_assignments(p_slug),
    p_date
  );
$fn$;

-- The assigned items that apply to a run: an item whose `when` is null is for
-- every shift; 'opening' or 'closing' applies only when the run's parts
-- include it. (An item without a `when` key falls back to its part.)
create or replace function app_private.studio_ops_applicable(p_assigned jsonb, p_parts text[])
returns jsonb
language sql
immutable
set search_path = public, pg_temp
as $fn$
  select coalesce(jsonb_agg(e.value order by e.ord), '[]'::jsonb)
  from jsonb_array_elements(
         case when jsonb_typeof(p_assigned) = 'array' then p_assigned else '[]'::jsonb end
       ) with ordinality e(value, ord)
  cross join lateral (
    select case
             when e.value ->> 'when' in ('opening', 'closing') then e.value ->> 'when'
             when not (e.value ? 'when') and e.value ->> 'part' in ('opening', 'closing') then e.value ->> 'part'
           end as w
  ) x
  where x.w is null
     or x.w = any (coalesce(p_parts, '{}'::text[]));
$fn$;

-- Latest tick per assigned key by any run of the slug on a Chicago date
-- (every assigned item is day scope). -> [ { key, name, at } ] in assigned
-- order, keys with a tick only.
create or replace function app_private.studio_ops_assigned_done(p_slug text, p_date date, p_assigned jsonb)
returns jsonb
language sql
stable
set search_path = public, pg_temp
as $fn$
  select coalesce(jsonb_agg(jsonb_build_object('key', a.it ->> 'key', 'name', d.name, 'at', d.at_text)
                            order by a.ord), '[]'::jsonb)
  from jsonb_array_elements(
         case when jsonb_typeof(p_assigned) = 'array' then p_assigned else '[]'::jsonb end
       ) with ordinality a(it, ord)
  join app_private.studio_ops_latest_ticks(p_slug, p_date, p_date, null) d
    on d.task_id = a.it ->> 'key';
$fn$;

-- What a submitted run records about its assigned items: one entry per
-- applicable item for the run's shift date,
-- { key, assignment_id, task_id, text, note, time, when, part, done_at, done_by }.
-- done_at is the run's own tick on the key, else the latest tick on it by
-- another run of the slug that date, with done_by naming who. done_by is null
-- for the run's own tick.
create or replace function app_private.studio_ops_assigned_record(
  p_slug text,
  p_date date,
  p_parts text[],
  p_ticks jsonb,
  p_run_id uuid
)
returns jsonb
language sql
stable
set search_path = public, pg_temp
as $fn$
  with
  a as (
    select e.value as it, e.ord
    from jsonb_array_elements(
           app_private.studio_ops_applicable(app_private.studio_ops_assigned(p_slug, p_date), p_parts)
         ) with ordinality e(value, ord)
  ),
  d as (select * from app_private.studio_ops_latest_ticks(p_slug, p_date, p_date, p_run_id)),
  x as (
    select a.ord, a.it,
           case when jsonb_typeof(p_ticks -> (a.it ->> 'key')) = 'string'
                then p_ticks ->> (a.it ->> 'key') end as own_at,
           d.at_text as other_at,
           d.name as other_name
    from a
    left join d on d.task_id = a.it ->> 'key'
  )
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'key', x.it -> 'key',
      'assignment_id', x.it -> 'assignment_id',
      'task_id', x.it -> 'task_id',
      'text', x.it -> 'text',
      'note', x.it -> 'note',
      'time', x.it -> 'time',
      'when', coalesce(x.it -> 'when', 'null'::jsonb),
      'part', x.it -> 'part',
      'done_at', coalesce(x.own_at, x.other_at),
      'done_by', case when x.own_at is null then x.other_name end
    )
    order by x.ord
  ), '[]'::jsonb)
  from x;
$fn$;

-- The ticks the submit snapshot reads (snapshotTicks in schema.js): the run's
-- own, plus each assigned manual task ticked under its assignment key,
-- credited to the task id with the earliest such tick. A tick the run already
-- has under the task id wins.
create or replace function app_private.studio_ops_snapshot_ticks(p_ticks jsonb, p_assigned jsonb)
returns jsonb
language sql
immutable
set search_path = public, pg_temp
as $fn$
  select coalesce((
    select jsonb_object_agg(x.task_id, x.at)
    from (
      select e ->> 'task_id' as task_id, min(p_ticks ->> (e ->> 'key')) as at
      from jsonb_array_elements(
             case when jsonb_typeof(p_assigned) = 'array' then p_assigned else '[]'::jsonb end
           ) e
      where jsonb_typeof(e -> 'task_id') = 'string'
        and jsonb_typeof(p_ticks -> (e ->> 'key')) = 'string'
      group by 1
    ) x
  ), '{}'::jsonb) || coalesce(p_ticks, '{}'::jsonb);
$fn$;

-- "Ana R.": first name, last initial and a period, at most 40 characters.
-- 'Coordinator' when the time clock has no name.
create or replace function app_private.studio_ops_short_name(p_first text, p_last text)
returns text
language sql
immutable
set search_path = public, pg_temp
as $fn$
  select left(coalesce(nullif(concat_ws(' ',
    nullif(app_private.studio_ops_trim(coalesce(p_first, '')), ''),
    nullif(upper(left(app_private.studio_ops_trim(coalesce(p_last, '')), 1)), '') || '.'
  ), ''), 'Coordinator'), 40);
$fn$;

-- "Ana Rivera", or null when the time clock has no name.
create or replace function app_private.studio_ops_full_name(p_first text, p_last text)
returns text
language sql
immutable
set search_path = public, pg_temp
as $fn$
  select left(nullif(concat_ws(' ',
    nullif(app_private.studio_ops_trim(coalesce(p_first, '')), ''),
    nullif(app_private.studio_ops_trim(coalesce(p_last, '')), '')
  ), ''), 120);
$fn$;

revoke all on function app_private.studio_ops_parse_time(text) from public;
revoke all on function app_private.studio_ops_clean_ticks(jsonb) from public;
revoke all on function app_private.studio_ops_clean_parts(text[]) from public;
revoke all on function app_private.studio_ops_clean_note(text) from public;
revoke all on function app_private.studio_ops_latest_ticks(text, date, date, uuid) from public;
revoke all on function app_private.studio_ops_snapshot(text, jsonb, text[], jsonb, uuid, date) from public;
revoke all on function app_private.studio_ops_tasks(jsonb) from public;
revoke all on function app_private.studio_ops_trim(text) from public;
revoke all on function app_private.studio_ops_parse_date(jsonb) from public;
revoke all on function app_private.studio_ops_clean_assignment(jsonb, jsonb) from public;
revoke all on function app_private.studio_ops_assignment_json(public.studio_ops_assignments) from public;
revoke all on function app_private.studio_ops_slug_assignments(text) from public;
revoke all on function app_private.studio_ops_applies(jsonb, date) from public;
revoke all on function app_private.studio_ops_resolve_assignments(jsonb, jsonb, date) from public;
revoke all on function app_private.studio_ops_snapshot_ticks(jsonb, jsonb) from public;
revoke all on function app_private.studio_ops_assigned(text, date) from public;
revoke all on function app_private.studio_ops_applicable(jsonb, text[]) from public;
revoke all on function app_private.studio_ops_assigned_done(text, date, jsonb) from public;
revoke all on function app_private.studio_ops_assigned_record(text, date, text[], jsonb, uuid) from public;
revoke all on function app_private.studio_ops_short_name(text, text) from public;
revoke all on function app_private.studio_ops_full_name(text, text) from public;

-- 6) Public RPCs -------------------------------------------------------------
-- Earlier drafts of this file had shorter signatures. Nothing was ever
-- applied, but drop them so a re-run never leaves an overload behind.
drop function if exists public.studio_ops_run_start(text, text, text[]);
drop function if exists public.studio_ops_run_save(uuid, text, jsonb, text[], text, text);
drop function if exists public.studio_ops_run_submit(uuid, text, jsonb, text[], text, text);
drop function if exists app_private.studio_ops_run_write(uuid, text, jsonb, text[], text, text, boolean);

create or replace function public.studio_ops_manual_get(p_slug text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, extensions, pg_temp
as $fn$
declare
  v_slug text := btrim(coalesce(p_slug, ''));
  v_content jsonb;
  v_at timestamptz;
begin
  if v_slug !~ '^[a-z0-9-]{3,40}$' then
    return jsonb_build_object('ok', false, 'reason', 'no-manual');
  end if;

  select m.content, m.updated_at into v_content, v_at
  from public.studio_ops_manual m
  where m.slug = v_slug;

  if v_content is null then
    return jsonb_build_object('ok', false, 'reason', 'no-manual');
  end if;

  return jsonb_build_object('ok', true, 'content', v_content, 'content_updated_at', v_at);
end;
$fn$;

-- on_shift names coordinators as "Ana R." and returns nothing else about
-- them: no badge, pin, email, employee id or full last name.
create or replace function public.studio_ops_board(p_slug text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, extensions, pg_temp
as $fn$
declare
  v_slug text := btrim(coalesce(p_slug, ''));
  v_today date := (now() at time zone 'America/Chicago')::date;
  v_week_start date;
  v_day jsonb;
  v_week jsonb;
  v_handoff jsonb;
  v_on_shift jsonb;
begin
  if v_slug !~ '^[a-z0-9-]{3,40}$'
     or not exists (select 1 from public.studio_ops_manual m where m.slug = v_slug) then
    return jsonb_build_object('ok', false, 'reason', 'no-manual');
  end if;

  v_week_start := v_today - (extract(isodow from v_today)::integer - 1);

  select coalesce(jsonb_agg(jsonb_build_object('task_id', l.task_id, 'name', l.name, 'at', l.at_text)
                            order by l.task_id), '[]'::jsonb)
  into v_day
  from app_private.studio_ops_latest_ticks(v_slug, v_today, v_today, null) l;

  select coalesce(jsonb_agg(jsonb_build_object('task_id', l.task_id, 'name', l.name, 'at', l.at_text)
                            order by l.task_id), '[]'::jsonb)
  into v_week
  from app_private.studio_ops_latest_ticks(v_slug, v_week_start, v_week_start + 6, null) l;

  select coalesce(jsonb_agg(jsonb_build_object('name', h.coordinator_name, 'note', h.handoff_note,
                                               'submitted_at', h.submitted_at)
                            order by h.submitted_at desc), '[]'::jsonb)
  into v_handoff
  from (
    select r.coordinator_name, r.handoff_note, r.submitted_at
    from public.studio_ops_runs r
    where r.slug = v_slug
      and r.submitted_at is not null
      and r.submitted_at > now() - interval '4 days'
      and r.handoff_note is not null
    order by r.submitted_at desc
    limit 3
  ) h;

  select coalesce(jsonb_agg(jsonb_build_object(
           'punch_id', p.id,
           'name', app_private.studio_ops_short_name(e.first_name, e.last_name)
         ) order by p.clock_in_at, p.id), '[]'::jsonb)
  into v_on_shift
  from public.timeclock_punches p
  join public.timeclock_employees e on e.id = p.employee_id
  where p.shift_role = 'coordinator'
    and p.clock_out_at is null
    and p.deleted_at is null
    and e.deleted_at is null
    and p.clock_in_at > now() - interval '18 hours'
    and not exists (
      select 1 from public.studio_ops_runs r
      where r.slug = v_slug and r.punch_id = p.id and r.submitted_at is not null
    );

  return jsonb_build_object(
    'ok', true,
    'today', to_char(v_today, 'YYYY-MM-DD'),
    'week_start', to_char(v_week_start, 'YYYY-MM-DD'),
    'day', v_day,
    'week', v_week,
    'handoff', v_handoff,
    'assigned', app_private.studio_ops_assigned(v_slug, v_today),
    'on_shift', v_on_shift
  );
end;
$fn$;

-- With p_punch_id the run is linked to that open coordinator punch: names
-- come from the time clock (p_name is ignored) and shift_date is the Chicago
-- date of the clock-in. One run per punch: when the punch already has a run,
-- the answer is `signed-off` (submitted) or `in-use` (still open), and nothing
-- changes. The token is never reissued; only the device that started the run
-- holds it. Linked starts are bounded by one run per open punch, so the daily
-- cap counts and applies to starts without a punch only (150 per slug and
-- Chicago day), counted under a transaction-scoped advisory lock on the slug
-- and day so two racing starts cannot both pass it.
create or replace function public.studio_ops_run_start(
  p_slug text,
  p_name text,
  p_parts text[],
  p_punch_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $fn$
declare
  v_slug text := btrim(coalesce(p_slug, ''));
  v_name text := btrim(coalesce(p_name, ''));
  v_parts text[] := app_private.studio_ops_clean_parts(p_parts);
  v_today date := (now() at time zone 'America/Chicago')::date;
  v_shift_date date;
  v_token text;
  v_id uuid;
  v_started timestamptz;
  v_employee_id uuid;
  v_clock_in timestamptz;
  v_full text;
  v_first text;
  v_last text;
  v_submitted timestamptz;
begin
  if v_slug !~ '^[a-z0-9-]{3,40}$'
     or not exists (select 1 from public.studio_ops_manual m where m.slug = v_slug) then
    return jsonb_build_object('ok', false, 'reason', 'no-manual');
  end if;
  if v_parts is null then
    return jsonb_build_object('ok', false, 'reason', 'bad-parts');
  end if;

  if p_punch_id is not null then
    select p.employee_id, p.clock_in_at, e.first_name, e.last_name
    into v_employee_id, v_clock_in, v_first, v_last
    from public.timeclock_punches p
    join public.timeclock_employees e on e.id = p.employee_id
    where p.id = p_punch_id
      and p.shift_role = 'coordinator'
      and p.clock_out_at is null
      and p.deleted_at is null
      and e.deleted_at is null;
    if not found then
      return jsonb_build_object('ok', false, 'reason', 'bad-punch');
    end if;

    select r.submitted_at into v_submitted
    from public.studio_ops_runs r
    where r.slug = v_slug and r.punch_id = p_punch_id;
    if found then
      return jsonb_build_object('ok', false, 'reason',
        case when v_submitted is not null then 'signed-off' else 'in-use' end);
    end if;

    v_name := app_private.studio_ops_short_name(v_first, v_last);
    v_full := app_private.studio_ops_full_name(v_first, v_last);
    v_shift_date := (v_clock_in at time zone 'America/Chicago')::date;
  else
    if char_length(v_name) < 1 or char_length(v_name) > 40 then
      return jsonb_build_object('ok', false, 'reason', 'bad-name');
    end if;
    v_shift_date := v_today;

    perform pg_advisory_xact_lock(
      hashtextextended('studio_ops_run_start:' || v_slug || ':' || to_char(v_today, 'YYYY-MM-DD'), 0)
    );
    if (select count(*) from public.studio_ops_runs r
        where r.slug = v_slug and r.shift_date = v_today and r.punch_id is null) >= 150 then
      return jsonb_build_object('ok', false, 'reason', 'busy');
    end if;
  end if;

  insert into public.studio_ops_runs
    (slug, shift_date, coordinator_name, parts, punch_id, employee_id, employee_name, source)
  values
    (v_slug, v_shift_date, v_name, v_parts, p_punch_id, v_employee_id, v_full, 'web')
  on conflict (slug, punch_id) where punch_id is not null do nothing
  returning id, started_at into v_id, v_started;

  if v_id is null then
    -- Another start (or the kiosk) made the punch's run first. Its token stays
    -- with whoever made it; this caller gets none.
    select r.submitted_at into v_submitted
    from public.studio_ops_runs r
    where r.slug = v_slug and r.punch_id = p_punch_id;
    return jsonb_build_object('ok', false, 'reason',
      case when v_submitted is not null then 'signed-off' else 'in-use' end);
  end if;

  v_token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into public.studio_ops_run_tokens (run_id, token_hash)
  values (v_id, extensions.digest(v_token, 'sha256'));

  return jsonb_build_object(
    'ok', true,
    'run_id', v_id,
    'token', v_token,
    'shift_date', to_char(v_shift_date, 'YYYY-MM-DD'),
    'started_at', v_started
  );
end;
$fn$;

-- Submits a run that is already locked and cleaned: stamps submitted_at and
-- writes the snapshot and the assigned record with their counts. Shared by
-- run_write and the kiosk sign-off.
create or replace function app_private.studio_ops_run_finish(
  p_run_id uuid,
  p_ticks jsonb,
  p_parts text[],
  p_at timestamptz
)
returns public.studio_ops_runs
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $fn$
declare
  v_run public.studio_ops_runs%rowtype;
  v_content jsonb;
  v_snapshot jsonb;
  v_assigned jsonb;
begin
  select r.* into v_run from public.studio_ops_runs r where r.id = p_run_id;

  select m.content into v_content
  from public.studio_ops_manual m
  where m.slug = v_run.slug;

  -- An assigned manual task ticked under its assignment key counts for the
  -- task in the snapshot too (studio_ops_snapshot_ticks).
  v_snapshot := app_private.studio_ops_snapshot(
    v_run.slug, coalesce(v_content, '{}'::jsonb), p_parts,
    app_private.studio_ops_snapshot_ticks(
      p_ticks,
      app_private.studio_ops_applicable(app_private.studio_ops_assigned(v_run.slug, v_run.shift_date), p_parts)
    ),
    v_run.id,
    v_run.shift_date
  );
  v_assigned := app_private.studio_ops_assigned_record(
    v_run.slug, v_run.shift_date, p_parts, p_ticks, v_run.id
  );

  update public.studio_ops_runs
  set ticks = p_ticks,
      parts = p_parts,
      updated_at = p_at,
      submitted_at = p_at,
      snapshot = v_snapshot,
      task_count = jsonb_array_length(v_snapshot),
      done_count = (select count(*) from jsonb_array_elements(v_snapshot) s
                    where jsonb_typeof(s -> 'done_at') = 'string'),
      assigned = v_assigned,
      assigned_count = jsonb_array_length(v_assigned),
      assigned_done = (select count(*) from jsonb_array_elements(v_assigned) s
                       where jsonb_typeof(s -> 'done_at') = 'string')
  where id = v_run.id
  returning * into v_run;

  return v_run;
end;
$fn$;

revoke all on function app_private.studio_ops_run_finish(uuid, jsonb, text[], timestamptz) from public;

-- Save and submit share one body. p_submit = false saves; true also stamps
-- submitted_at and writes the snapshot and the assigned record. Private: the
-- two RPCs below call it.
create or replace function app_private.studio_ops_run_write(
  p_run_id uuid,
  p_token text,
  p_ticks jsonb,
  p_parts text[],
  p_handoff_note text,
  p_staff_note text,
  p_skip_note text,
  p_submit boolean
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $fn$
declare
  v_token text := coalesce(p_token, '');
  v_run public.studio_ops_runs%rowtype;
  v_ticks jsonb;
  v_parts text[];
  v_at timestamptz := now();
begin
  if p_run_id is null or v_token !~ '^[0-9a-f]{64}$' then
    return jsonb_build_object('ok', false, 'reason', 'not-found');
  end if;

  -- A wrong token takes the same path as a missing run.
  select r.* into v_run
  from public.studio_ops_runs r
  join public.studio_ops_run_tokens t on t.run_id = r.id
  where r.id = p_run_id
    and t.token_hash = extensions.digest(v_token, 'sha256')
  for update of r;

  if not found then
    return jsonb_build_object('ok', false, 'reason', 'not-found');
  end if;
  if v_run.submitted_at is not null then
    return jsonb_build_object('ok', false, 'reason', 'submitted');
  end if;
  -- A checklist from an earlier shift takes no more writes.
  if v_run.started_at < now() - interval '36 hours' then
    return jsonb_build_object('ok', false, 'reason', 'stale');
  end if;

  v_ticks := app_private.studio_ops_clean_ticks(p_ticks);
  if v_ticks is null then
    return jsonb_build_object('ok', false, 'reason', 'bad-ticks');
  end if;
  v_parts := app_private.studio_ops_clean_parts(p_parts);
  if v_parts is null then
    return jsonb_build_object('ok', false, 'reason', 'bad-parts');
  end if;

  update public.studio_ops_runs
  set ticks = v_ticks,
      parts = v_parts,
      handoff_note = app_private.studio_ops_clean_note(p_handoff_note),
      staff_note = app_private.studio_ops_clean_note(p_staff_note),
      skip_note = app_private.studio_ops_clean_note(p_skip_note),
      updated_at = v_at
  where id = v_run.id;

  if not coalesce(p_submit, false) then
    return jsonb_build_object('ok', true, 'saved_at', v_at);
  end if;

  v_run := app_private.studio_ops_run_finish(v_run.id, v_ticks, v_parts, v_at);

  return jsonb_build_object(
    'ok', true,
    'submitted_at', v_run.submitted_at,
    'done_count', v_run.done_count,
    'task_count', v_run.task_count,
    'assigned_count', v_run.assigned_count,
    'assigned_done', v_run.assigned_done
  );
end;
$fn$;

revoke all on function app_private.studio_ops_run_write(uuid, text, jsonb, text[], text, text, text, boolean) from public;

create or replace function public.studio_ops_run_save(
  p_run_id uuid,
  p_token text,
  p_ticks jsonb,
  p_parts text[],
  p_handoff_note text,
  p_staff_note text,
  p_skip_note text default null
)
returns jsonb
language sql
security definer
set search_path = public, extensions, pg_temp
as $fn$
  select app_private.studio_ops_run_write(
    p_run_id, p_token, p_ticks, p_parts, p_handoff_note, p_staff_note, p_skip_note, false
  );
$fn$;

create or replace function public.studio_ops_run_submit(
  p_run_id uuid,
  p_token text,
  p_ticks jsonb,
  p_parts text[],
  p_handoff_note text,
  p_staff_note text,
  p_skip_note text default null
)
returns jsonb
language sql
security definer
set search_path = public, extensions, pg_temp
as $fn$
  select app_private.studio_ops_run_write(
    p_run_id, p_token, p_ticks, p_parts, p_handoff_note, p_staff_note, p_skip_note, true
  );
$fn$;

create or replace function public.studio_ops_run_resume(p_run_id uuid, p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, extensions, pg_temp
as $fn$
declare
  v_token text := coalesce(p_token, '');
  v_run public.studio_ops_runs%rowtype;
begin
  if p_run_id is null or v_token !~ '^[0-9a-f]{64}$' then
    return jsonb_build_object('ok', false, 'reason', 'not-found');
  end if;

  select r.* into v_run
  from public.studio_ops_runs r
  join public.studio_ops_run_tokens t on t.run_id = r.id
  where r.id = p_run_id
    and t.token_hash = extensions.digest(v_token, 'sha256');

  if not found then
    return jsonb_build_object('ok', false, 'reason', 'not-found');
  end if;
  if v_run.submitted_at is not null then
    return jsonb_build_object('ok', false, 'reason', 'submitted');
  end if;
  if v_run.started_at < now() - interval '20 hours' then
    return jsonb_build_object('ok', false, 'reason', 'stale');
  end if;

  return jsonb_build_object(
    'ok', true,
    'run', jsonb_build_object(
      'run_id', v_run.id,
      'name', v_run.coordinator_name,
      'parts', to_jsonb(v_run.parts),
      'ticks', v_run.ticks,
      'handoff_note', v_run.handoff_note,
      'staff_note', v_run.staff_note,
      'skip_note', v_run.skip_note,
      'linked', v_run.punch_id is not null,
      'shift_date', to_char(v_run.shift_date, 'YYYY-MM-DD'),
      'started_at', v_run.started_at
    )
  );
end;
$fn$;

-- 6b) Dashboard RPCs (authenticated, module studio_ops) ----------------------

-- Every assignment of the slug, and for each date from p_from to p_to (at
-- most 62 days) the resolved list with who ticked each item that date. One
-- call draws a whole week.
create or replace function public.studio_ops_assign_list(p_slug text, p_from date, p_to date)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, extensions, pg_temp
as $fn$
declare
  v_slug text := btrim(coalesce(p_slug, ''));
  v_content jsonb;
  v_all jsonb;
  v_days jsonb := '{}'::jsonb;
  v_d date;
begin
  if not coalesce(app_private.has_module('studio_ops'), false) then
    return jsonb_build_object('ok', false, 'reason', 'forbidden');
  end if;
  select m.content into v_content from public.studio_ops_manual m where m.slug = v_slug;
  if v_slug !~ '^[a-z0-9-]{3,40}$' or v_content is null then
    return jsonb_build_object('ok', false, 'reason', 'no-manual');
  end if;
  if p_from is null or p_to is null or p_from > p_to or p_to - p_from >= 62 then
    return jsonb_build_object('ok', false, 'reason', 'bad-range');
  end if;

  v_all := app_private.studio_ops_slug_assignments(v_slug);
  v_d := p_from;
  while v_d <= p_to loop
    v_days := v_days || jsonb_build_object(to_char(v_d, 'YYYY-MM-DD'), (
      select coalesce(jsonb_agg(
               e.it || jsonb_build_object('done',
                 case when l.task_id is null then null
                      else jsonb_build_object('name', l.name, 'at', l.at_text) end)
               order by e.ord), '[]'::jsonb)
      from jsonb_array_elements(app_private.studio_ops_resolve_assignments(v_content, v_all, v_d))
           with ordinality e(it, ord)
      left join app_private.studio_ops_latest_ticks(v_slug, v_d, v_d, null) l
        on l.task_id = e.it ->> 'key'
    ));
    v_d := v_d + 1;
  end loop;

  return jsonb_build_object(
    'ok', true,
    'today', to_char((now() at time zone 'America/Chicago')::date, 'YYYY-MM-DD'),
    'assignments', v_all,
    'days', v_days
  );
end;
$fn$;

-- Creates an assignment (no id) or replaces one of the slug (with its id).
create or replace function public.studio_ops_assign_save(p_slug text, p_assignment jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $fn$
declare
  v_slug text := btrim(coalesce(p_slug, ''));
  v_content jsonb;
  v_c jsonb;
  v_uid uuid := auth.uid();
  v_by text;
  v_row public.studio_ops_assignments%rowtype;
  v_days smallint[];
  v_skips date[];
begin
  if not coalesce(app_private.has_module('studio_ops'), false) then
    return jsonb_build_object('ok', false, 'reason', 'forbidden');
  end if;
  select m.content into v_content from public.studio_ops_manual m where m.slug = v_slug;
  if v_slug !~ '^[a-z0-9-]{3,40}$' or v_content is null then
    return jsonb_build_object('ok', false, 'reason', 'no-manual');
  end if;

  v_c := app_private.studio_ops_clean_assignment(p_assignment, v_content);
  if not coalesce((v_c ->> 'ok')::boolean, false) then
    return jsonb_build_object('ok', false, 'reason', coalesce(v_c ->> 'reason', 'bad-assignment'));
  end if;
  v_days := case when jsonb_typeof(v_c -> 'weekdays') = 'array'
                 then array(select x::smallint from jsonb_array_elements_text(v_c -> 'weekdays') x) end;
  v_skips := array(select x::date from jsonb_array_elements_text(v_c -> 'skip_dates') x);

  select left(coalesce(nullif(btrim(p.full_name), ''), nullif(btrim(p.email), '')), 200)
  into v_by
  from public.profiles p
  where p.id = v_uid;

  if v_c ->> 'id' is not null then
    update public.studio_ops_assignments a
    set task_id = v_c ->> 'task_id',
        text = v_c ->> 'text',
        shift = v_c ->> 'shift',
        repeat = v_c ->> 'repeat',
        on_date = (v_c ->> 'on_date')::date,
        weekdays = v_days,
        starts_on = (v_c ->> 'starts_on')::date,
        ends_on = (v_c ->> 'ends_on')::date,
        skip_dates = v_skips,
        at_time = (v_c ->> 'at_time')::time,
        note = v_c ->> 'note',
        updated_at = now(),
        updated_by = v_uid,
        updated_by_name = v_by
    where a.id = (v_c ->> 'id')::uuid and a.slug = v_slug
    returning a.* into v_row;
    if not found then
      return jsonb_build_object('ok', false, 'reason', 'not-found');
    end if;
  else
    if (select count(*) from public.studio_ops_assignments a where a.slug = v_slug) >= 300 then
      return jsonb_build_object('ok', false, 'reason', 'too-many');
    end if;
    insert into public.studio_ops_assignments as a
      (slug, task_id, text, shift, repeat, on_date, weekdays, starts_on, ends_on, skip_dates,
       at_time, note, updated_by, updated_by_name)
    values
      (v_slug, v_c ->> 'task_id', v_c ->> 'text', v_c ->> 'shift', v_c ->> 'repeat',
       (v_c ->> 'on_date')::date, v_days, (v_c ->> 'starts_on')::date, (v_c ->> 'ends_on')::date,
       v_skips, (v_c ->> 'at_time')::time, v_c ->> 'note', v_uid, v_by)
    returning a.* into v_row;
  end if;

  return jsonb_build_object('ok', true, 'assignment', app_private.studio_ops_assignment_json(v_row));
end;
$fn$;

-- Removes an assignment of the slug. ok also when it was already gone.
create or replace function public.studio_ops_assign_delete(p_slug text, p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $fn$
begin
  if not coalesce(app_private.has_module('studio_ops'), false) then
    return jsonb_build_object('ok', false, 'reason', 'forbidden');
  end if;
  delete from public.studio_ops_assignments
  where slug = btrim(coalesce(p_slug, '')) and id = p_id;
  return jsonb_build_object('ok', true);
end;
$fn$;

-- Skips a repeating assignment on one date (p_skip true) or brings that date
-- back (false). Skip dates stay sorted and unique, the newest 60.
create or replace function public.studio_ops_assign_skip(p_slug text, p_id uuid, p_date date, p_skip boolean)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $fn$
declare
  v_row public.studio_ops_assignments%rowtype;
  v_uid uuid := auth.uid();
begin
  if not coalesce(app_private.has_module('studio_ops'), false) then
    return jsonb_build_object('ok', false, 'reason', 'forbidden');
  end if;
  select a.* into v_row
  from public.studio_ops_assignments a
  where a.slug = btrim(coalesce(p_slug, '')) and a.id = p_id
  for update;
  if not found then
    return jsonb_build_object('ok', false, 'reason', 'not-found');
  end if;
  if p_date is null or v_row.repeat = 'once' then
    return jsonb_build_object('ok', false, 'reason', 'bad-assignment');
  end if;

  update public.studio_ops_assignments a
  set skip_dates = array(
        select s.x from (
          select distinct x
          from unnest(case when coalesce(p_skip, true) then v_row.skip_dates || p_date
                           else array_remove(v_row.skip_dates, p_date) end) x
          order by x desc
          limit 60
        ) s
        order by s.x
      ),
      updated_at = now(),
      updated_by = v_uid,
      updated_by_name = coalesce(
        (select left(coalesce(nullif(btrim(p.full_name), ''), nullif(btrim(p.email), '')), 200)
         from public.profiles p where p.id = v_uid),
        a.updated_by_name)
  where a.id = v_row.id
  returning a.* into v_row;

  return jsonb_build_object('ok', true, 'assignment', app_private.studio_ops_assignment_json(v_row));
end;
$fn$;

-- Follow-through for a date range (at most 120 days): one row per
-- coordinator punch whose Chicago clock-in date is in range, joined to its run,
-- plus runs in range that have no live punch (typed-name runs). Lets a
-- studio_ops holder see sign-offs without holding time_clock.
create or replace function public.studio_ops_followthrough(p_slug text, p_from date, p_to date)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, extensions, pg_temp
as $fn$
declare
  v_slug text := btrim(coalesce(p_slug, ''));
  v_rows jsonb;
begin
  if not coalesce(app_private.has_module('studio_ops'), false) then
    return jsonb_build_object('ok', false, 'reason', 'forbidden');
  end if;
  if p_from is null or p_to is null or p_from > p_to or p_to - p_from >= 120 then
    return jsonb_build_object('ok', false, 'reason', 'bad-range');
  end if;

  with
  punch as (
    select p.id, p.employee_id, p.clock_in_at, p.clock_out_at,
           (p.clock_in_at at time zone 'America/Chicago')::date as day,
           app_private.studio_ops_full_name(e.first_name, e.last_name) as full_name
    from public.timeclock_punches p
    join public.timeclock_employees e on e.id = p.employee_id
    where p.shift_role = 'coordinator'
      and p.deleted_at is null
      and (p.clock_in_at at time zone 'America/Chicago')::date between p_from and p_to
  ),
  rows as (
    select pu.id as punch_id, r.id as run_id, pu.employee_id,
           coalesce(pu.full_name, r.employee_name, r.coordinator_name) as name,
           pu.day as shift_date, pu.clock_in_at, pu.clock_out_at,
           r.submitted_at, r.source, r.assigned_count, r.assigned_done, r.skip_note
    from punch pu
    left join public.studio_ops_runs r on r.slug = v_slug and r.punch_id = pu.id
    union all
    select r.punch_id, r.id, r.employee_id,
           coalesce(r.employee_name, r.coordinator_name),
           r.shift_date, null::timestamptz, null::timestamptz,
           r.submitted_at, r.source, r.assigned_count, r.assigned_done, r.skip_note
    from public.studio_ops_runs r
    where r.slug = v_slug
      and r.shift_date between p_from and p_to
      and (r.punch_id is null
           or not exists (select 1 from public.timeclock_punches p
                          where p.id = r.punch_id
                            and p.shift_role = 'coordinator'
                            and p.deleted_at is null))
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'punch_id', x.punch_id,
           'run_id', x.run_id,
           'employee_id', x.employee_id,
           'name', x.name,
           'shift_date', to_char(x.shift_date, 'YYYY-MM-DD'),
           'clock_in_at', x.clock_in_at,
           'clock_out_at', x.clock_out_at,
           'status', case when x.submitted_at is not null then 'signed-off'
                          when x.run_id is not null then 'in-progress'
                          else 'none' end,
           'source', x.source,
           'assigned_count', x.assigned_count,
           'assigned_done', x.assigned_done,
           'has_skip_note', x.skip_note is not null
         ) order by x.shift_date desc, x.clock_in_at desc nulls last, x.name), '[]'::jsonb)
  into v_rows
  from rows x;

  return jsonb_build_object('ok', true, 'rows', v_rows);
end;
$fn$;

-- 6c) Kiosk RPCs (authenticated, module time_clock) --------------------------

-- Today's plan for the time-clock iPad, which caches it for offline use.
create or replace function public.studio_ops_kiosk_plan(p_slug text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, extensions, pg_temp
as $fn$
declare
  v_slug text := btrim(coalesce(p_slug, ''));
  v_today date := (now() at time zone 'America/Chicago')::date;
  v_assigned jsonb;
  v_runs jsonb;
begin
  if not coalesce(app_private.has_module('time_clock'), false) then
    return jsonb_build_object('ok', false, 'reason', 'forbidden');
  end if;
  if v_slug !~ '^[a-z0-9-]{3,40}$'
     or not exists (select 1 from public.studio_ops_manual m where m.slug = v_slug) then
    return jsonb_build_object('ok', false, 'reason', 'no-manual');
  end if;

  v_assigned := app_private.studio_ops_assigned(v_slug, v_today);

  select coalesce(jsonb_agg(jsonb_build_object(
           'punch_id', r.punch_id,
           'parts', to_jsonb(r.parts),
           'ticked', coalesce((select jsonb_agg(k order by k) from jsonb_object_keys(r.ticks) k), '[]'::jsonb),
           'submitted_at', r.submitted_at
         ) order by r.started_at), '[]'::jsonb)
  into v_runs
  from public.studio_ops_runs r
  where r.slug = v_slug and r.shift_date = v_today and r.punch_id is not null;

  return jsonb_build_object(
    'ok', true,
    'today', to_char(v_today, 'YYYY-MM-DD'),
    'assigned', v_assigned,
    'day', app_private.studio_ops_assigned_done(v_slug, v_today, v_assigned),
    'runs', v_runs
  );
end;
$fn$;

-- The sign-off the iPad sends at clock-out (or later, when it syncs).
-- Idempotent, keyed on the punch: finds or creates the punch's run, merges
-- parts, ticks and the skip note, and submits it if it is still open.
create or replace function public.studio_ops_kiosk_signoff(
  p_slug text,
  p_punch_id uuid,
  p_opened boolean,
  p_closing boolean,
  p_done text[],
  p_skip_note text,
  p_at timestamptz
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $fn$
declare
  v_slug text := btrim(coalesce(p_slug, ''));
  v_at timestamptz := case when p_at is null or p_at > now() + interval '5 minutes'
                           then now() else p_at end;
  v_at_text text;
  v_flags text[];
  v_note text := app_private.studio_ops_clean_note(p_skip_note);
  v_employee_id uuid;
  v_first text;
  v_last text;
  v_clock_in timestamptz;
  v_run public.studio_ops_runs%rowtype;
  v_found boolean;
  v_pass integer;
  v_ticks jsonb;
  v_parts text[];
  v_key text;
  v_changed boolean := false;
  v_already boolean;
begin
  if not coalesce(app_private.has_module('time_clock'), false) then
    return jsonb_build_object('ok', false, 'reason', 'forbidden');
  end if;
  if v_slug !~ '^[a-z0-9-]{3,40}$'
     or not exists (select 1 from public.studio_ops_manual m where m.slug = v_slug) then
    return jsonb_build_object('ok', false, 'reason', 'no-manual');
  end if;
  if coalesce(cardinality(p_done), 0) > 400
     or exists (select 1 from unnest(coalesce(p_done, '{}'::text[])) k
                where k is null or k !~ '^[a-z0-9][a-z0-9-]{1,59}$') then
    return jsonb_build_object('ok', false, 'reason', 'bad-done');
  end if;

  -- Open or already closed: the iPad may sync after clock-out.
  select p.employee_id, p.clock_in_at, e.first_name, e.last_name
  into v_employee_id, v_clock_in, v_first, v_last
  from public.timeclock_punches p
  join public.timeclock_employees e on e.id = p.employee_id
  where p.id = p_punch_id
    and p.shift_role = 'coordinator'
    and p.deleted_at is null;
  if not found then
    return jsonb_build_object('ok', false, 'reason', 'bad-punch');
  end if;

  v_at_text := to_char(v_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
  v_flags := array_remove(array[
    case when coalesce(p_opened, false) then 'opening' end,
    case when coalesce(p_closing, false) then 'closing' end
  ], null);

  -- Every check runs before a run is made, so a refused call leaves nothing.
  -- A second pass covers a run another call made in between.
  for v_pass in 1..2 loop
    select r.* into v_run
    from public.studio_ops_runs r
    where r.slug = v_slug and r.punch_id = p_punch_id
    for update;
    v_found := found;

    v_ticks := case when v_found then v_run.ticks else '{}'::jsonb end;
    foreach v_key in array coalesce(p_done, '{}'::text[]) loop
      if not (v_ticks ? v_key) then
        v_ticks := v_ticks || jsonb_build_object(v_key, v_at_text);
      end if;
    end loop;
    if (select count(*) from jsonb_object_keys(v_ticks)) > 400 then
      return jsonb_build_object('ok', false, 'reason', 'bad-done');
    end if;

    exit when v_found;

    -- A new run files the shift on the punch's clock-in date.
    insert into public.studio_ops_runs
      (slug, shift_date, coordinator_name, parts, punch_id, employee_id, employee_name, source)
    values
      (v_slug, (v_clock_in at time zone 'America/Chicago')::date,
       app_private.studio_ops_short_name(v_first, v_last),
       app_private.studio_ops_clean_parts(v_flags), p_punch_id, v_employee_id,
       app_private.studio_ops_full_name(v_first, v_last), 'kiosk')
    on conflict (slug, punch_id) where punch_id is not null do nothing
    returning * into v_run;
    exit when found;
  end loop;

  v_already := v_run.submitted_at is not null;
  v_parts := app_private.studio_ops_clean_parts(v_run.parts || v_flags);
  v_changed := v_parts is distinct from v_run.parts or v_ticks is distinct from v_run.ticks;
  if v_note is not null and v_note is distinct from v_run.skip_note then
    v_changed := true;
  else
    v_note := v_run.skip_note;
  end if;

  if not v_already then
    update public.studio_ops_runs set skip_note = v_note where id = v_run.id;
    v_run := app_private.studio_ops_run_finish(v_run.id, v_ticks, v_parts, now());
  elsif v_changed then
    update public.studio_ops_runs
    set ticks = v_ticks,
        parts = v_parts,
        skip_note = v_note,
        updated_at = now(),
        assigned = app_private.studio_ops_assigned_record(v_run.slug, v_run.shift_date, v_parts, v_ticks, v_run.id)
    where id = v_run.id
    returning * into v_run;
    update public.studio_ops_runs
    set assigned_count = jsonb_array_length(v_run.assigned),
        assigned_done = (select count(*) from jsonb_array_elements(v_run.assigned) s
                         where jsonb_typeof(s -> 'done_at') = 'string')
    where id = v_run.id
    returning * into v_run;
  end if;

  return jsonb_build_object(
    'ok', true,
    'run_id', v_run.id,
    'assigned_count', v_run.assigned_count,
    'assigned_done', v_run.assigned_done,
    'already', v_already
  );
end;
$fn$;

-- 7) Function grants ---------------------------------------------------------
-- Postgres grants EXECUTE to PUBLIC on every new function and Supabase's
-- default privileges add anon/authenticated, so revoke from everyone first,
-- then grant: the six public RPCs to anon and authenticated, the dashboard
-- and kiosk RPCs to authenticated only (each also checks its module).

revoke all on function public.studio_ops_manual_get(text) from public, anon, authenticated, service_role;
revoke all on function public.studio_ops_board(text) from public, anon, authenticated, service_role;
revoke all on function public.studio_ops_run_start(text, text, text[], uuid) from public, anon, authenticated, service_role;
revoke all on function public.studio_ops_run_save(uuid, text, jsonb, text[], text, text, text) from public, anon, authenticated, service_role;
revoke all on function public.studio_ops_run_resume(uuid, text) from public, anon, authenticated, service_role;
revoke all on function public.studio_ops_run_submit(uuid, text, jsonb, text[], text, text, text) from public, anon, authenticated, service_role;
revoke all on function public.studio_ops_assign_list(text, date, date) from public, anon, authenticated, service_role;
revoke all on function public.studio_ops_assign_save(text, jsonb) from public, anon, authenticated, service_role;
revoke all on function public.studio_ops_assign_delete(text, uuid) from public, anon, authenticated, service_role;
revoke all on function public.studio_ops_assign_skip(text, uuid, date, boolean) from public, anon, authenticated, service_role;
revoke all on function public.studio_ops_followthrough(text, date, date) from public, anon, authenticated, service_role;
revoke all on function public.studio_ops_kiosk_plan(text) from public, anon, authenticated, service_role;
revoke all on function public.studio_ops_kiosk_signoff(text, uuid, boolean, boolean, text[], text, timestamptz) from public, anon, authenticated, service_role;

grant execute on function public.studio_ops_manual_get(text) to anon, authenticated;
grant execute on function public.studio_ops_board(text) to anon, authenticated;
grant execute on function public.studio_ops_run_start(text, text, text[], uuid) to anon, authenticated;
grant execute on function public.studio_ops_run_save(uuid, text, jsonb, text[], text, text, text) to anon, authenticated;
grant execute on function public.studio_ops_run_resume(uuid, text) to anon, authenticated;
grant execute on function public.studio_ops_run_submit(uuid, text, jsonb, text[], text, text, text) to anon, authenticated;
grant execute on function public.studio_ops_assign_list(text, date, date) to authenticated;
grant execute on function public.studio_ops_assign_save(text, jsonb) to authenticated;
grant execute on function public.studio_ops_assign_delete(text, uuid) to authenticated;
grant execute on function public.studio_ops_assign_skip(text, uuid, date, boolean) to authenticated;
grant execute on function public.studio_ops_followthrough(text, date, date) to authenticated;
grant execute on function public.studio_ops_kiosk_plan(text) to authenticated;
grant execute on function public.studio_ops_kiosk_signoff(text, uuid, boolean, boolean, text[], text, timestamptz) to authenticated;

notify pgrst, 'reload schema';

-- Runbook --------------------------------------------------------------------
-- Push, pull and status: node scripts/ops-manual.mjs --help
-- Recent versions of a slug (sizes only, no content printed):
--   select id, content_updated_at as live_from, replaced_at as live_until,
--          octet_length(content::text) as bytes
--   from public.studio_ops_manual_history where slug = 'studio'
--   order by id desc limit 10;
-- Put a version back (the trigger files the document it replaces):
--   update public.studio_ops_manual
--   set content = (select content from public.studio_ops_manual_history where id = <id>),
--       updated_at = now()
--   where slug = 'studio';
-- Clear the throwaway test log:
--   delete from public.studio_ops_runs where slug = 'studio-dev';
--
-- Teardown (removes the feature entirely; run by hand, in this order):
--   drop function if exists public.studio_ops_manual_get(text);
--   drop function if exists public.studio_ops_board(text);
--   drop function if exists public.studio_ops_run_start(text, text, text[], uuid);
--   drop function if exists public.studio_ops_run_save(uuid, text, jsonb, text[], text, text, text);
--   drop function if exists public.studio_ops_run_resume(uuid, text);
--   drop function if exists public.studio_ops_run_submit(uuid, text, jsonb, text[], text, text, text);
--   drop function if exists public.studio_ops_assign_list(text, date, date);
--   drop function if exists public.studio_ops_assign_save(text, jsonb);
--   drop function if exists public.studio_ops_assign_delete(text, uuid);
--   drop function if exists public.studio_ops_assign_skip(text, uuid, date, boolean);
--   drop function if exists public.studio_ops_followthrough(text, date, date);
--   drop function if exists public.studio_ops_kiosk_plan(text);
--   drop function if exists public.studio_ops_kiosk_signoff(text, uuid, boolean, boolean, text[], text, timestamptz);
--   drop function if exists app_private.studio_ops_run_write(uuid, text, jsonb, text[], text, text, text, boolean);
--   drop function if exists app_private.studio_ops_run_finish(uuid, jsonb, text[], timestamptz);
--   drop function if exists app_private.studio_ops_assigned_record(text, date, text[], jsonb, uuid);
--   drop function if exists app_private.studio_ops_assigned_done(text, date, jsonb);
--   drop function if exists app_private.studio_ops_applicable(jsonb, text[]);
--   drop function if exists app_private.studio_ops_assigned(text, date);
--   drop function if exists app_private.studio_ops_snapshot_ticks(jsonb, jsonb);
--   drop function if exists app_private.studio_ops_resolve_assignments(jsonb, jsonb, date);
--   drop function if exists app_private.studio_ops_applies(jsonb, date);
--   drop function if exists app_private.studio_ops_slug_assignments(text);
--   drop function if exists app_private.studio_ops_assignment_json(public.studio_ops_assignments);
--   drop function if exists app_private.studio_ops_clean_assignment(jsonb, jsonb);
--   drop function if exists app_private.studio_ops_parse_date(jsonb);
--   drop function if exists app_private.studio_ops_tasks(jsonb);
--   drop function if exists app_private.studio_ops_short_name(text, text);
--   drop function if exists app_private.studio_ops_full_name(text, text);
--   drop function if exists app_private.studio_ops_trim(text);
--   drop function if exists app_private.studio_ops_snapshot(text, jsonb, text[], jsonb, uuid, date);
--   drop function if exists app_private.studio_ops_latest_ticks(text, date, date, uuid);
--   drop function if exists app_private.studio_ops_clean_note(text);
--   drop function if exists app_private.studio_ops_clean_parts(text[]);
--   drop function if exists app_private.studio_ops_clean_ticks(jsonb);
--   drop function if exists app_private.studio_ops_parse_time(text);
--   drop trigger if exists studio_ops_manual_keep_history on public.studio_ops_manual;
--   drop function if exists app_private.studio_ops_keep_history();
--   drop table if exists public.studio_ops_assignments;
--   drop table if exists public.studio_ops_run_tokens;
--   drop table if exists public.studio_ops_runs;
--   drop table if exists public.studio_ops_manual_history;
--   drop table if exists public.studio_ops_manual;
--   delete from public.profile_modules where module = 'studio_ops';
--   (then re-add profile_modules_module_check without 'studio_ops')
--   notify pgrst, 'reload schema';
