-- Shift checklist: a task can be for one specific coordinator.
-- Contract: src/lib/opsManual/README.md ("Assignments", "Server contract",
-- "Time Clock link"). Builds on 20261206150000_studio_ops.sql, which is
-- applied and is not edited.
--
-- public.studio_ops_assignments gets employee_id (null = any coordinator, the
-- behaviour so far). A person's assignment applies only to that person:
--   - the anonymous board lists it only while the employee has an open
--     coordinator punch (the on_shift rule), with for_name ("Ana R.") and
--     for_punches (that employee's open punch ids); items for anyone carry
--     for_name null and for_punches null. The employee id never leaves on an
--     anonymous path;
--   - a run counts it (snapshot credit, assigned record, assigned_count,
--     assigned_done, so the follow-through numbers too) only when the run's
--     employee_id is that employee, so only punch-linked runs ever get one;
--   - a tick on it from another run is dropped at save and submit, and never
--     credits it in the day lists (studio_ops_latest_ticks);
--   - the kiosk plan carries employee_id on every item (null for anyone), and
--     the kiosk sign-off ignores another person's keys in p_done.
--
-- Old clients keep working: every answer only gains keys, no signature
-- changes, and a caller that sends no employee_id gets exactly what it got
-- before. The client that is live while this applies ignores for_name and
-- for_punches, so it shows a person's item to everyone on the board until
-- the new client ships; nothing else changes for it.
--
-- Reads timeclock_employees and timeclock_punches, never writes them.

-- 1) The column -------------------------------------------------------------
-- on delete cascade: an employee hard-deleted from the time clock takes their
-- personal assignments with them (the kiosk deletes by tombstone, so only an
-- admin's hard delete does this).

alter table public.studio_ops_assignments
  add column if not exists employee_id uuid
  references public.timeclock_employees (id) on delete cascade;

create index if not exists studio_ops_assignments_employee_idx
  on public.studio_ops_assignments (employee_id)
  where employee_id is not null;

-- 2) Private helpers ---------------------------------------------------------

-- The latest tick per key for a slug between two Chicago dates (inclusive),
-- leaving out one run (null leaves none out). Unchanged from
-- 20261206150000 except the last condition: a tick on a person's assignment
-- counts only when the run that holds it is that person's, so a tick from
-- someone else (saved before the chair gave the task to one person) never
-- credits it.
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
  with pa as (
    select a.id::text as key, a.employee_id
    from public.studio_ops_assignments a
    where a.slug = p_slug and a.employee_id is not null
  )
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
    and not exists (
      select 1 from pa
      where pa.key = t.key and pa.employee_id is distinct from r.employee_id
    )
  order by t.key, t.at desc;
$fn$;

-- One assignment checked and normalised, mirrored by validateAssignment in
-- schema.js. As in 20261206150000, plus: `employee_id` is null or a UUID (any
-- case; answered lower case), else 'bad-assignment'; `employee_name` is one
-- more read-only key that is ignored. Whether the employee exists and is a
-- coordinator is checked by studio_ops_assign_save ('bad-employee').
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
  v_employee uuid;
begin
  if p is null or jsonb_typeof(p) <> 'object'
     or exists (select 1 from jsonb_object_keys(p) k
                where k not in ('id', 'task_id', 'text', 'shift', 'repeat', 'on_date', 'weekdays',
                                'starts_on', 'ends_on', 'skip_dates', 'at_time', 'note', 'employee_id',
                                'slug', 'created_at', 'updated_at', 'updated_by', 'updated_by_name',
                                'employee_name')) then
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

  -- Who it is for: null (any coordinator) or one employee's id.
  if coalesce(jsonb_typeof(p -> 'employee_id'), 'null') <> 'null' then
    if jsonb_typeof(p -> 'employee_id') <> 'string'
       or lower(p ->> 'employee_id') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      return v_bad;
    end if;
    v_employee := lower(p ->> 'employee_id')::uuid;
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
    'note', v_note,
    'employee_id', v_employee
  );
end;
$fn$;

-- One stored assignment as the RPCs answer it. As in 20261206150000, plus
-- employee_id and employee_name (the full name from the time clock, whatever
-- the employee's role is now; null for anyone). Only the dashboard RPCs answer
-- rows; on the board's path the rows feed the resolver, which keeps only
-- employee_id, and the board drops that too.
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
    'updated_by_name', a.updated_by_name,
    'employee_id', a.employee_id,
    'employee_name', case when a.employee_id is not null then (
      select app_private.studio_ops_full_name(e.first_name, e.last_name)
      from public.timeclock_employees e
      where e.id = a.employee_id
    ) end
  );
$fn$;

-- The resolver, mirrored exactly by resolveAssignments in schema.js. As in
-- 20261206150000, plus `employee_id` on every item (lower case, or null for
-- anyone). The order is unchanged.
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
           case when a.it ->> 'shift' in ('opening', 'closing') then a.it ->> 'shift' end as shift,
           case when jsonb_typeof(a.it -> 'employee_id') = 'string'
                     and lower(a.it ->> 'employee_id') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
                then lower(a.it ->> 'employee_id') end as emp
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
        'group_id', o.group_id, 'group_title', o.group_title, 'employee_id', o.emp)
    else
      jsonb_build_object(
        'key', o.it -> 'id', 'assignment_id', o.it -> 'id', 'task_id', null,
        'text', o.it -> 'text', 'note', o.note, 'time', o.tm, 'when', o.w,
        'repeat', o.it -> 'repeat', 'part', 'assigned', 'scope', 'day',
        'group_id', null, 'group_title', null, 'employee_id', o.emp)
    end
    order by case o.w when 'opening' then 0 when 'closing' then 2 else 1 end,
             o.tm asc nulls last,
             (o.m_task is null), o.sec_ord, o.blk_ord, o.task_ord,
             coalesce(o.it ->> 'created_at', '') collate "C",
             (o.it ->> 'id') collate "C"
  ), '[]'::jsonb)
  from o;
$fn$;

-- New: the resolved items that are for a given employee: every item for
-- anyone (employee_id null), plus that employee's own. With p_employee null
-- (a typed-name run) only the items for anyone. Order kept.
create or replace function app_private.studio_ops_for_employee(p_assigned jsonb, p_employee uuid)
returns jsonb
language sql
immutable
set search_path = public, pg_temp
as $fn$
  select coalesce(jsonb_agg(e.value order by e.ord), '[]'::jsonb)
  from jsonb_array_elements(
         case when jsonb_typeof(p_assigned) = 'array' then p_assigned else '[]'::jsonb end
       ) with ordinality e(value, ord)
  where jsonb_typeof(e.value -> 'employee_id') is distinct from 'string'
     or (p_employee is not null and lower(e.value ->> 'employee_id') = p_employee::text);
$fn$;

-- New: ticks without the keys of another person's assignments of the slug
-- (any date). p_employee is the run's employee (null for a typed-name run,
-- which then loses every person's key). Null ticks stay null.
create or replace function app_private.studio_ops_drop_foreign(p_slug text, p_ticks jsonb, p_employee uuid)
returns jsonb
language sql
stable
set search_path = public, pg_temp
as $fn$
  select p_ticks - coalesce((
    select array_agg(a.id::text)
    from public.studio_ops_assignments a
    where a.slug = p_slug
      and a.employee_id is not null
      and a.employee_id is distinct from p_employee
      and p_ticks ? a.id::text
  ), '{}'::text[]);
$fn$;

-- What a submitted run records about its assigned items. As in
-- 20261206150000, except that only the items for the run's employee count
-- (studio_ops_for_employee; a typed-name run gets the items for anyone), and
-- each entry also carries `employee_id` (null for anyone).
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
           app_private.studio_ops_for_employee(
             app_private.studio_ops_applicable(app_private.studio_ops_assigned(p_slug, p_date), p_parts),
             (select r.employee_id from public.studio_ops_runs r where r.id = p_run_id)
           )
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
      'done_by', case when x.own_at is null then x.other_name end,
      'employee_id', coalesce(x.it -> 'employee_id', 'null'::jsonb)
    )
    order by x.ord
  ), '[]'::jsonb)
  from x;
$fn$;

revoke all on function app_private.studio_ops_latest_ticks(text, date, date, uuid) from public;
revoke all on function app_private.studio_ops_clean_assignment(jsonb, jsonb) from public;
revoke all on function app_private.studio_ops_assignment_json(public.studio_ops_assignments) from public;
revoke all on function app_private.studio_ops_resolve_assignments(jsonb, jsonb, date) from public;
revoke all on function app_private.studio_ops_for_employee(jsonb, uuid) from public;
revoke all on function app_private.studio_ops_drop_foreign(text, jsonb, uuid) from public;
revoke all on function app_private.studio_ops_assigned_record(text, date, text[], jsonb, uuid) from public;

-- 3) Public RPCs ---------------------------------------------------------------

-- As in 20261206150000, plus the person rule on `assigned`: a person's item
-- is listed only while that employee has an open coordinator punch (exactly
-- the punches on_shift lists), with for_name ("Ana R.", as on_shift names
-- them) and for_punches (their open punch ids, in on_shift order). Items for
-- anyone carry for_name and for_punches null. employee_id is taken off every
-- item: nothing about the employee beyond on_shift's short name and punch id
-- is returned.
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
  v_open jsonb;
  v_on_shift jsonb;
  v_assigned jsonb;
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

  -- The open coordinator punches, with the employee id for matching only.
  select coalesce(jsonb_agg(jsonb_build_object(
           'punch_id', p.id,
           'employee_id', p.employee_id,
           'name', app_private.studio_ops_short_name(e.first_name, e.last_name)
         ) order by p.clock_in_at, p.id), '[]'::jsonb)
  into v_open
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

  select coalesce(jsonb_agg(jsonb_build_object('punch_id', o.v -> 'punch_id', 'name', o.v -> 'name')
                            order by o.ord), '[]'::jsonb)
  into v_on_shift
  from jsonb_array_elements(v_open) with ordinality o(v, ord);

  select coalesce(jsonb_agg(
           (x.it - 'employee_id') || jsonb_build_object('for_name', y.fn, 'for_punches', y.fp)
           order by x.ord), '[]'::jsonb)
  into v_assigned
  from jsonb_array_elements(app_private.studio_ops_assigned(v_slug, v_today)) with ordinality x(it, ord)
  cross join lateral (
    select (array_agg(o.v ->> 'name' order by o.ord))[1] as fn,
           jsonb_agg(o.v -> 'punch_id' order by o.ord) as fp
    from jsonb_array_elements(v_open) with ordinality o(v, ord)
    where jsonb_typeof(x.it -> 'employee_id') = 'string'
      and o.v ->> 'employee_id' = x.it ->> 'employee_id'
  ) y
  where jsonb_typeof(x.it -> 'employee_id') is distinct from 'string'
     or y.fp is not null;

  return jsonb_build_object(
    'ok', true,
    'today', to_char(v_today, 'YYYY-MM-DD'),
    'week_start', to_char(v_week_start, 'YYYY-MM-DD'),
    'day', v_day,
    'week', v_week,
    'handoff', v_handoff,
    'assigned', v_assigned,
    'on_shift', v_on_shift
  );
end;
$fn$;

-- As in 20261206150000, except that the snapshot credit reads only the items
-- for the run's employee (studio_ops_for_employee).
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
  -- task in the snapshot too (studio_ops_snapshot_ticks), when the item is
  -- for this run's coordinator.
  v_snapshot := app_private.studio_ops_snapshot(
    v_run.slug, coalesce(v_content, '{}'::jsonb), p_parts,
    app_private.studio_ops_snapshot_ticks(
      p_ticks,
      app_private.studio_ops_for_employee(
        app_private.studio_ops_applicable(app_private.studio_ops_assigned(v_run.slug, v_run.shift_date), p_parts),
        v_run.employee_id
      )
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

-- As in 20261206150000, except that ticks on another person's assignment are
-- dropped (studio_ops_drop_foreign) before they are stored; the save does not
-- fail for them.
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
  -- A person's task is ticked only by that person.
  v_ticks := app_private.studio_ops_drop_foreign(v_run.slug, v_ticks, v_run.employee_id);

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

-- 4) Dashboard RPCs (authenticated, module studio_ops) ------------------------

-- As in 20261206150000, plus `coordinators`: every active, not deleted time
-- clock employee whose profile_role is coordinator or both, as { id, name }
-- (full name), sorted by name. Rows and day items carry employee_id (rows
-- also employee_name) through the helpers above.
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

-- As in 20261206150000, plus employee_id: when given it must be a time clock
-- employee that is not deleted and whose profile_role is coordinator or both,
-- else 'bad-employee' (checked after bad-assignment and bad-task, before
-- not-found and too-many). Without it the row is for any coordinator; a save
-- with an id replaces the row whole, employee_id included.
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
  v_employee uuid;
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

-- 5) Kiosk RPCs (authenticated, module time_clock) ----------------------------
-- studio_ops_kiosk_plan is unchanged: its `assigned` items carry employee_id
-- through the resolver (null for anyone; a person's items are listed whether
-- or not they are clocked in, the iPad filters by the punch's employee), and
-- its `day` list goes through studio_ops_latest_ticks.

-- As in 20261206150000, except that keys in p_done that are another person's
-- assignment of the slug are ignored (checked after bad-done and bad-punch;
-- the call does not fail for them), and the assigned record counts only the
-- items for the punch's employee (studio_ops_assigned_record).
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
  v_done text[];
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

  -- Another person's task is not this coordinator's to tick: leave it out.
  v_done := array(
    select k
    from unnest(coalesce(p_done, '{}'::text[])) with ordinality u(k, ord)
    where not exists (
      select 1 from public.studio_ops_assignments a
      where a.slug = v_slug
        and a.employee_id is not null
        and a.employee_id is distinct from v_employee_id
        and a.id::text = u.k
    )
    order by u.ord
  );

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
    foreach v_key in array v_done loop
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

-- 6) Function grants -----------------------------------------------------------
-- create or replace keeps a function's privileges; these restate them for the
-- replaced RPCs, exactly as 20261206150000 set them.

revoke all on function public.studio_ops_board(text) from public, anon, authenticated, service_role;
revoke all on function public.studio_ops_assign_list(text, date, date) from public, anon, authenticated, service_role;
revoke all on function public.studio_ops_assign_save(text, jsonb) from public, anon, authenticated, service_role;
revoke all on function public.studio_ops_kiosk_signoff(text, uuid, boolean, boolean, text[], text, timestamptz) from public, anon, authenticated, service_role;

grant execute on function public.studio_ops_board(text) to anon, authenticated;
grant execute on function public.studio_ops_assign_list(text, date, date) to authenticated;
grant execute on function public.studio_ops_assign_save(text, jsonb) to authenticated;
grant execute on function public.studio_ops_kiosk_signoff(text, uuid, boolean, boolean, text[], text, timestamptz) to authenticated;

notify pgrst, 'reload schema';

-- Rollback (run by hand, in this order) -----------------------------------------
-- 1. Optional: personal assignments would become tasks for everyone once the
--    column is gone, so remove them first if that is not wanted:
--      delete from public.studio_ops_assignments where employee_id is not null;
-- 2. Re-run, from 20261206150000_studio_ops.sql, the create or replace of:
--      app_private.studio_ops_latest_ticks(text, date, date, uuid)
--      app_private.studio_ops_clean_assignment(jsonb, jsonb)
--      app_private.studio_ops_assignment_json(public.studio_ops_assignments)
--      app_private.studio_ops_resolve_assignments(jsonb, jsonb, date)
--      app_private.studio_ops_assigned_record(text, date, text[], jsonb, uuid)
--      app_private.studio_ops_run_finish(uuid, jsonb, text[], timestamptz)
--      app_private.studio_ops_run_write(uuid, text, jsonb, text[], text, text, text, boolean)
--      public.studio_ops_board(text)
--      public.studio_ops_assign_list(text, date, date)
--      public.studio_ops_assign_save(text, jsonb)
--      public.studio_ops_kiosk_signoff(text, uuid, boolean, boolean, text[], text, timestamptz)
--    (create or replace keeps each one's grants).
-- 3. drop function if exists app_private.studio_ops_drop_foreign(text, jsonb, uuid);
--    drop function if exists app_private.studio_ops_for_employee(jsonb, uuid);
-- 4. drop index if exists public.studio_ops_assignments_employee_idx;
--    alter table public.studio_ops_assignments drop column if exists employee_id;
-- 5. notify pgrst, 'reload schema';
