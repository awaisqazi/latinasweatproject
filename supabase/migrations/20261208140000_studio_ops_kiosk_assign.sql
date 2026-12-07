-- Shift Tasks from the time clock iPad's admin screen.
-- Contract: src/lib/opsManual/README.md ("Dashboard RPCs", "Kiosk admin").
-- Builds on 20261206150000_studio_ops.sql and
-- 20261206170000_studio_ops_person_tasks.sql, which are applied and not edited.
--
-- The iPad's admin screen and the dashboard's Shift Tasks page read and write
-- the same rows through the same RPCs, so each mirrors the other.
--   1. The four assign RPCs accept a caller holding studio_ops OR time_clock
--      (the kiosk signs in with time_clock). Same signatures, same answers.
--   2. studio_ops_assign_save takes an optional `if_updated_at` in its jsonb:
--      the updated_at of the row the caller loaded. When the stored row has
--      changed since, nothing is written and the answer is
--      { ok: false, reason: 'changed', assignment: <the current row> }.
--      Without the key the save behaves exactly as before.
--   3. New studio_ops_assign_override: change a repeating task on one day
--      only (skips that day on the repeating row and creates a one-day row),
--      in one transaction.
--   4. New studio_ops_assign_library: the assignable manual tasks, grouped, so
--      a client need not read the manual document itself.
--
-- Old clients keep working: no signature changes, answers only gain keys.
--
-- Applied to production on 2026-12-07 (ledger version 20261208140000).

-- 1) Who may assign ----------------------------------------------------------

create or replace function app_private.studio_ops_can_assign()
returns boolean
language sql
stable
set search_path = public, pg_temp
as $fn$
  select coalesce(app_private.has_module('studio_ops'), false)
      or coalesce(app_private.has_module('time_clock'), false);
$fn$;

revoke all on function app_private.studio_ops_can_assign() from public;

-- A timestamptz from a jsonb string, or null when it is not one. Never raises.
create or replace function app_private.studio_ops_parse_stamp(p_value jsonb)
returns timestamptz
language plpgsql
stable
set search_path = public, pg_temp
as $fn$
begin
  if jsonb_typeof(p_value) is distinct from 'string' then
    return null;
  end if;
  return (p_value #>> '{}')::timestamptz;
exception when others then
  return null;
end;
$fn$;

revoke all on function app_private.studio_ops_parse_stamp(jsonb) from public;

-- Two stamps are the same when they are less than a millisecond apart, so a
-- client that keeps dates at millisecond precision can send one back. Every
-- change below moves updated_at forward by at least two milliseconds, so a
-- changed row never passes for the one that was loaded.
create or replace function app_private.studio_ops_same_stamp(p_a timestamptz, p_b timestamptz)
returns boolean
language sql
immutable
set search_path = public, pg_temp
as $fn$
  select p_a is not null and p_b is not null
     and abs(extract(epoch from (p_a - p_b))) < 0.001;
$fn$;

revoke all on function app_private.studio_ops_same_stamp(timestamptz, timestamptz) from public;

-- 2) The four assign RPCs ------------------------------------------------------

-- As in 20261206170000, except the permission check (studio_ops or time_clock).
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
  v_coordinators jsonb;
begin
  if not app_private.studio_ops_can_assign() then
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

  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name)
                            order by lower(c.name), c.name, c.id), '[]'::jsonb)
  into v_coordinators
  from (
    select e.id,
           coalesce(app_private.studio_ops_full_name(e.first_name, e.last_name), 'Coordinator') as name
    from public.timeclock_employees e
    where e.is_active
      and e.deleted_at is null
      and e.profile_role in ('coordinator', 'both')
  ) c;

  return jsonb_build_object(
    'ok', true,
    'today', to_char((now() at time zone 'America/Chicago')::date, 'YYYY-MM-DD'),
    'assignments', v_all,
    'days', v_days,
    'coordinators', v_coordinators
  );
end;
$fn$;

-- As in 20261206170000, except the permission check and `if_updated_at`.
-- `if_updated_at` is taken out before the assignment is checked (it is not a
-- field of the row). With an id: the row is locked, and when if_updated_at is
-- given and is not the row's updated_at (to the millisecond) the answer is 'changed' with the
-- current row, nothing written. A value that is not a timestamp is
-- 'bad-assignment'. Without an id the key is ignored.
create or replace function public.studio_ops_assign_save(p_slug text, p_assignment jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $fn$
declare
  v_slug text := btrim(coalesce(p_slug, ''));
  v_content jsonb;
  v_in jsonb;
  v_c jsonb;
  v_uid uuid := auth.uid();
  v_by text;
  v_row public.studio_ops_assignments%rowtype;
  v_days smallint[];
  v_skips date[];
  v_employee uuid;
  v_has_if boolean := false;
  v_if timestamptz;
begin
  if not app_private.studio_ops_can_assign() then
    return jsonb_build_object('ok', false, 'reason', 'forbidden');
  end if;
  select m.content into v_content from public.studio_ops_manual m where m.slug = v_slug;
  if v_slug !~ '^[a-z0-9-]{3,40}$' or v_content is null then
    return jsonb_build_object('ok', false, 'reason', 'no-manual');
  end if;

  v_in := p_assignment;
  if jsonb_typeof(v_in) = 'object' and v_in ? 'if_updated_at' then
    if jsonb_typeof(v_in -> 'if_updated_at') <> 'null' then
      v_has_if := true;
      v_if := app_private.studio_ops_parse_stamp(v_in -> 'if_updated_at');
      if v_if is null then
        return jsonb_build_object('ok', false, 'reason', 'bad-assignment');
      end if;
    end if;
    v_in := v_in - 'if_updated_at';
  end if;

  v_c := app_private.studio_ops_clean_assignment(v_in, v_content);
  if not coalesce((v_c ->> 'ok')::boolean, false) then
    return jsonb_build_object('ok', false, 'reason', coalesce(v_c ->> 'reason', 'bad-assignment'));
  end if;

  v_employee := (v_c ->> 'employee_id')::uuid;
  if v_employee is not null and not exists (
    select 1 from public.timeclock_employees e
    where e.id = v_employee
      and e.deleted_at is null
      and e.profile_role in ('coordinator', 'both')
  ) then
    return jsonb_build_object('ok', false, 'reason', 'bad-employee');
  end if;

  v_days := case when jsonb_typeof(v_c -> 'weekdays') = 'array'
                 then array(select x::smallint from jsonb_array_elements_text(v_c -> 'weekdays') x) end;
  v_skips := array(select x::date from jsonb_array_elements_text(v_c -> 'skip_dates') x);

  select left(coalesce(nullif(btrim(p.full_name), ''), nullif(btrim(p.email), '')), 200)
  into v_by
  from public.profiles p
  where p.id = v_uid;

  if v_c ->> 'id' is not null then
    select a.* into v_row
    from public.studio_ops_assignments a
    where a.id = (v_c ->> 'id')::uuid and a.slug = v_slug
    for update;
    if not found then
      return jsonb_build_object('ok', false, 'reason', 'not-found');
    end if;
    if v_has_if and not app_private.studio_ops_same_stamp(v_row.updated_at, v_if) then
      return jsonb_build_object('ok', false, 'reason', 'changed',
                                'assignment', app_private.studio_ops_assignment_json(v_row));
    end if;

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
        employee_id = v_employee,
        updated_at = greatest(clock_timestamp(), a.updated_at + interval '2 milliseconds'),
        updated_by = v_uid,
        updated_by_name = v_by
    where a.id = v_row.id
    returning a.* into v_row;
  else
    if (select count(*) from public.studio_ops_assignments a where a.slug = v_slug) >= 300 then
      return jsonb_build_object('ok', false, 'reason', 'too-many');
    end if;
    insert into public.studio_ops_assignments as a
      (slug, task_id, text, shift, repeat, on_date, weekdays, starts_on, ends_on, skip_dates,
       at_time, note, employee_id, updated_by, updated_by_name)
    values
      (v_slug, v_c ->> 'task_id', v_c ->> 'text', v_c ->> 'shift', v_c ->> 'repeat',
       (v_c ->> 'on_date')::date, v_days, (v_c ->> 'starts_on')::date, (v_c ->> 'ends_on')::date,
       v_skips, (v_c ->> 'at_time')::time, v_c ->> 'note', v_employee, v_uid, v_by)
    returning a.* into v_row;
  end if;

  return jsonb_build_object('ok', true, 'assignment', app_private.studio_ops_assignment_json(v_row));
end;
$fn$;

-- As in 20261206150000, except the permission check.
create or replace function public.studio_ops_assign_delete(p_slug text, p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $fn$
begin
  if not app_private.studio_ops_can_assign() then
    return jsonb_build_object('ok', false, 'reason', 'forbidden');
  end if;
  delete from public.studio_ops_assignments
  where slug = btrim(coalesce(p_slug, '')) and id = p_id;
  return jsonb_build_object('ok', true);
end;
$fn$;

-- As in 20261206150000, except the permission check and the stamp (see
-- studio_ops_same_stamp).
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
  if not app_private.studio_ops_can_assign() then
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
      updated_at = greatest(clock_timestamp(), a.updated_at + interval '2 milliseconds'),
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

-- 3) Change a repeating task on one day only --------------------------------------

-- The repeating row p_id stops applying on p_date (the date joins its skip
-- dates) and a one-day row for p_date is created from p_assignment. One
-- transaction: both happen or neither.
--   p_assignment: the fields of an assignment (task_id or text, shift,
--   at_time, note, employee_id), checked by the same rules as a save. Its id,
--   repeat, on_date, weekdays, starts_on, ends_on and skip_dates are ignored:
--   the new row is always `once` on p_date. `if_updated_at`, when given, is
--   checked against the repeating row as in studio_ops_assign_save.
-- Check order: forbidden, no-manual, not-found, bad-assignment (a `once` row,
-- a null date, or a date the row does not apply on), changed, then the rules
-- of the new row (bad-assignment, bad-task, bad-employee), too-many.
-- The one-day row has its own id, so a tick already made on the repeating
-- task that day does not carry over to it.
create or replace function public.studio_ops_assign_override(
  p_slug text,
  p_id uuid,
  p_date date,
  p_assignment jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $fn$
declare
  v_slug text := btrim(coalesce(p_slug, ''));
  v_content jsonb;
  v_in jsonb;
  v_c jsonb;
  v_uid uuid := auth.uid();
  v_by text;
  v_row public.studio_ops_assignments%rowtype;
  v_new public.studio_ops_assignments%rowtype;
  v_employee uuid;
  v_has_if boolean := false;
  v_if timestamptz;
begin
  if not app_private.studio_ops_can_assign() then
    return jsonb_build_object('ok', false, 'reason', 'forbidden');
  end if;
  select m.content into v_content from public.studio_ops_manual m where m.slug = v_slug;
  if v_slug !~ '^[a-z0-9-]{3,40}$' or v_content is null then
    return jsonb_build_object('ok', false, 'reason', 'no-manual');
  end if;

  select a.* into v_row
  from public.studio_ops_assignments a
  where a.slug = v_slug and a.id = p_id
  for update;
  if not found then
    return jsonb_build_object('ok', false, 'reason', 'not-found');
  end if;
  if p_date is null or v_row.repeat = 'once'
     or not coalesce(app_private.studio_ops_applies(app_private.studio_ops_assignment_json(v_row), p_date), false)
     or jsonb_typeof(p_assignment) is distinct from 'object' then
    return jsonb_build_object('ok', false, 'reason', 'bad-assignment');
  end if;

  v_in := p_assignment;
  if v_in ? 'if_updated_at' and jsonb_typeof(v_in -> 'if_updated_at') <> 'null' then
    v_has_if := true;
    v_if := app_private.studio_ops_parse_stamp(v_in -> 'if_updated_at');
    if v_if is null then
      return jsonb_build_object('ok', false, 'reason', 'bad-assignment');
    end if;
  end if;
  if v_has_if and not app_private.studio_ops_same_stamp(v_row.updated_at, v_if) then
    return jsonb_build_object('ok', false, 'reason', 'changed',
                              'assignment', app_private.studio_ops_assignment_json(v_row));
  end if;

  v_in := (v_in - 'if_updated_at' - 'id' - 'weekdays' - 'starts_on' - 'ends_on' - 'skip_dates')
          || jsonb_build_object('repeat', 'once', 'on_date', to_char(p_date, 'YYYY-MM-DD'));
  v_c := app_private.studio_ops_clean_assignment(v_in, v_content);
  if not coalesce((v_c ->> 'ok')::boolean, false) then
    return jsonb_build_object('ok', false, 'reason', coalesce(v_c ->> 'reason', 'bad-assignment'));
  end if;

  v_employee := (v_c ->> 'employee_id')::uuid;
  if v_employee is not null and not exists (
    select 1 from public.timeclock_employees e
    where e.id = v_employee
      and e.deleted_at is null
      and e.profile_role in ('coordinator', 'both')
  ) then
    return jsonb_build_object('ok', false, 'reason', 'bad-employee');
  end if;

  if (select count(*) from public.studio_ops_assignments a where a.slug = v_slug) >= 300 then
    return jsonb_build_object('ok', false, 'reason', 'too-many');
  end if;

  select left(coalesce(nullif(btrim(p.full_name), ''), nullif(btrim(p.email), '')), 200)
  into v_by
  from public.profiles p
  where p.id = v_uid;

  insert into public.studio_ops_assignments as a
    (slug, task_id, text, shift, repeat, on_date, weekdays, starts_on, ends_on, skip_dates,
     at_time, note, employee_id, updated_by, updated_by_name)
  values
    (v_slug, v_c ->> 'task_id', v_c ->> 'text', v_c ->> 'shift', 'once',
     p_date, null, null, null, '{}'::date[],
     (v_c ->> 'at_time')::time, v_c ->> 'note', v_employee, v_uid, v_by)
  returning a.* into v_new;

  update public.studio_ops_assignments a
  set skip_dates = array(
        select s.x from (
          select distinct x
          from unnest(v_row.skip_dates || p_date) x
          order by x desc
          limit 60
        ) s
        order by s.x
      ),
      updated_at = greatest(clock_timestamp(), a.updated_at + interval '2 milliseconds'),
      updated_by = v_uid,
      updated_by_name = coalesce(v_by, a.updated_by_name)
  where a.id = v_row.id
  returning a.* into v_row;

  return jsonb_build_object(
    'ok', true,
    'assignment', app_private.studio_ops_assignment_json(v_new),
    'original', app_private.studio_ops_assignment_json(v_row)
  );
end;
$fn$;

-- 4) The assignable manual tasks, grouped ------------------------------------------

-- { ok: true, groups: [ { id, title, part, tasks: [ { id, text } ] } ] }: every
-- task a save accepts as task_id (app_private.studio_ops_tasks: checklist
-- tasks of any part, not `remind`, not `checklist: false`), grouped by its
-- tasks block, in the order the dashboard lists them. A task whose part is opening or closing has its
-- shift fixed by the part.
create or replace function public.studio_ops_assign_library(p_slug text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, extensions, pg_temp
as $fn$
declare
  v_slug text := btrim(coalesce(p_slug, ''));
  v_content jsonb;
  v_groups jsonb;
begin
  if not app_private.studio_ops_can_assign() then
    return jsonb_build_object('ok', false, 'reason', 'forbidden');
  end if;
  select m.content into v_content from public.studio_ops_manual m where m.slug = v_slug;
  if v_slug !~ '^[a-z0-9-]{3,40}$' or v_content is null then
    return jsonb_build_object('ok', false, 'reason', 'no-manual');
  end if;

  -- The order of the dashboard's "Pick from the manual" (groupLibrary in
  -- studioOps.js, checklistFrom in schema.js): by part, then the block's
  -- numeric `order` (blocks without one last), then document position.
  select coalesce(jsonb_agg(
           jsonb_build_object('id', g.group_id, 'title', g.group_title, 'part', g.part, 'tasks', g.tasks)
           order by array_position(array['opening', 'shift', 'cleaning', 'weekly', 'closing'], g.part),
                    g.blk_order asc nulls last, g.sec_ord, g.blk_ord), '[]'::jsonb)
  into v_groups
  from (
    select x.*,
           case when jsonb_typeof(x.blk -> 'order') = 'number' then (x.blk ->> 'order')::numeric end as blk_order
    from (
      select t.sec_ord, t.blk_ord,
             min(t.group_id) as group_id,
             min(t.group_title) as group_title,
             min(t.part) as part,
             jsonb_agg(jsonb_build_object('id', t.task_id, 'text', t.task_text) order by t.task_ord) as tasks,
             v_content -> 'sections' -> (t.sec_ord - 1)::int -> 'blocks' -> (t.blk_ord - 1)::int as blk
      from app_private.studio_ops_tasks(v_content) t
      group by t.sec_ord, t.blk_ord
    ) x
  ) g;

  return jsonb_build_object('ok', true, 'groups', v_groups);
end;
$fn$;

-- 5) Grants ----------------------------------------------------------------------

revoke all on function public.studio_ops_assign_list(text, date, date) from public, anon, authenticated, service_role;
revoke all on function public.studio_ops_assign_save(text, jsonb) from public, anon, authenticated, service_role;
revoke all on function public.studio_ops_assign_delete(text, uuid) from public, anon, authenticated, service_role;
revoke all on function public.studio_ops_assign_skip(text, uuid, date, boolean) from public, anon, authenticated, service_role;
revoke all on function public.studio_ops_assign_override(text, uuid, date, jsonb) from public, anon, authenticated, service_role;
revoke all on function public.studio_ops_assign_library(text) from public, anon, authenticated, service_role;

grant execute on function public.studio_ops_assign_list(text, date, date) to authenticated;
grant execute on function public.studio_ops_assign_save(text, jsonb) to authenticated;
grant execute on function public.studio_ops_assign_delete(text, uuid) to authenticated;
grant execute on function public.studio_ops_assign_skip(text, uuid, date, boolean) to authenticated;
grant execute on function public.studio_ops_assign_override(text, uuid, date, jsonb) to authenticated;
grant execute on function public.studio_ops_assign_library(text) to authenticated;

notify pgrst, 'reload schema';

-- Rollback (by hand): re-run the bodies of studio_ops_assign_list and
-- studio_ops_assign_save from 20261206170000 and of studio_ops_assign_delete
-- and studio_ops_assign_skip from 20261206150000, then
--   drop function if exists public.studio_ops_assign_override(text, uuid, date, jsonb);
--   drop function if exists public.studio_ops_assign_library(text);
--   drop function if exists app_private.studio_ops_parse_stamp(jsonb);
--   drop function if exists app_private.studio_ops_same_stamp(timestamptz, timestamptz);
--   drop function if exists app_private.studio_ops_can_assign();
--   notify pgrst, 'reload schema';
