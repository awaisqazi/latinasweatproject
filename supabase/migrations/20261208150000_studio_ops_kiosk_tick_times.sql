-- The iPad sends the time each box was ticked.
-- Contract: src/lib/opsManual/README.md ("Kiosk RPCs", "Time Clock link").
-- Builds on 20261206170000_studio_ops_person_tasks.sql and
-- 20261208140000_studio_ops_kiosk_assign.sql (for studio_ops_parse_stamp).
--
-- Until now a sign-off from the time clock iPad stamped every box it ticked
-- with the sign-off time, so the history showed one time for all of them.
-- studio_ops_kiosk_signoff gains an optional last argument:
--   p_done_at jsonb default null   { "<key of p_done>": "<ISO time>" }
-- A key of p_done with a usable time there (a timestamp, not before the
-- clock-in less 5 minutes, not after the sign-off time) is stamped with it;
-- any other key gets the sign-off time, as before. Boxes already ticked (on
-- the phone, or by an earlier sign-off) keep their time. Not an object, or
-- more than 400 keys: 'bad-done'. Keys that are not in p_done are ignored.
-- A caller that omits the argument gets the old behaviour exactly.
--
-- Applied to production on 2026-12-07 (ledger version 20261208150000).

drop function if exists public.studio_ops_kiosk_signoff(text, uuid, boolean, boolean, text[], text, timestamptz);

create or replace function public.studio_ops_kiosk_signoff(
  p_slug text,
  p_punch_id uuid,
  p_opened boolean,
  p_closing boolean,
  p_done text[],
  p_skip_note text,
  p_at timestamptz,
  p_done_at jsonb default null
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
  v_tick_at timestamptz;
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
  if p_done_at is not null and jsonb_typeof(p_done_at) <> 'null' then
    -- Two steps: the keys of a value that is not an object cannot be counted.
    if jsonb_typeof(p_done_at) <> 'object' then
      return jsonb_build_object('ok', false, 'reason', 'bad-done');
    end if;
    if (select count(*) from jsonb_object_keys(p_done_at)) > 400 then
      return jsonb_build_object('ok', false, 'reason', 'bad-done');
    end if;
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
        -- The time the box was ticked on the iPad, when it sent a usable one
        -- (during this shift, not after the sign-off); else the sign-off time.
        v_tick_at := case when jsonb_typeof(p_done_at) = 'object'
                          then app_private.studio_ops_parse_stamp(p_done_at -> v_key) end;
        v_ticks := v_ticks || jsonb_build_object(v_key,
          case when v_tick_at is not null
                    and v_tick_at <= v_at
                    and v_tick_at >= v_clock_in - interval '5 minutes'
               then to_char(v_tick_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
               else v_at_text end);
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

revoke all on function public.studio_ops_kiosk_signoff(text, uuid, boolean, boolean, text[], text, timestamptz, jsonb) from public, anon, authenticated, service_role;
grant execute on function public.studio_ops_kiosk_signoff(text, uuid, boolean, boolean, text[], text, timestamptz, jsonb) to authenticated;

notify pgrst, 'reload schema';

-- Rollback (by hand):
--   drop function if exists public.studio_ops_kiosk_signoff(text, uuid, boolean, boolean, text[], text, timestamptz, jsonb);
--   then re-run the body, revoke and grant of studio_ops_kiosk_signoff from
--   20261206170000_studio_ops_person_tasks.sql, and
--   notify pgrst, 'reload schema';
