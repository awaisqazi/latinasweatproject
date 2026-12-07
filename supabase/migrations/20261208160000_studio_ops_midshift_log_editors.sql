-- Mid-shift saves from the iPad, a log of who changed the assigned tasks, and
-- the badges that may change them on the iPad.
-- Contract: src/lib/opsManual/README.md ("Kiosk RPCs", "Kiosk admin",
-- "Change log", "iPad editors").
-- Builds on 20261206150000, 20261206170000, 20261208140000 and 20261208150000,
-- which are applied and not edited.
--
--   1. A coordinator can tick boxes on the iPad during the shift and stay
--      clocked in: studio_ops_kiosk_tick saves ticks without signing off.
--      studio_ops_runs.kiosk_ticks remembers which boxes were ticked on the
--      iPad, so a save from the phone (which sends only its own ticks) no
--      longer drops them, and the iPad can untick its own. A phone can take
--      over a run the iPad made mid-shift. studio_ops_kiosk_signoff keeps its
--      signature and answers.
--   2. Every change to studio_ops_assignments is logged with who made it
--      (studio_ops_assignment_log, written by a trigger), and read with
--      studio_ops_assign_history.
--   3. A change made with only the time_clock module (the iPad) must carry the
--      badge of a person on the slug's editor list (studio_ops_editors). The
--      four write RPCs gain an optional last argument p_badge. A caller
--      holding studio_ops (the dashboard) needs none.
--
-- Clients that are live keep working: the dashboard holds studio_ops and
-- sends no badge; the phone's calls are unchanged; the iPad's sign-off is
-- unchanged.

-- 1) Ticks made on the iPad -------------------------------------------------------

alter table public.studio_ops_runs
  add column if not exists kiosk_ticks jsonb not null default '{}'::jsonb;

alter table public.studio_ops_runs
  drop constraint if exists studio_ops_runs_kiosk_ticks_check;
alter table public.studio_ops_runs
  add constraint studio_ops_runs_kiosk_ticks_check
    check (jsonb_typeof(kiosk_ticks) = 'object');

comment on column public.studio_ops_runs.kiosk_ticks is
  'The boxes of ticks that were ticked on the time clock iPad: { key: time }. A phone save keeps them.';

-- As in 20261206170000, plus: the iPad's ticks are laid under the phone's.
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
  -- The phone sends only what it ticked: boxes ticked on the iPad stay.
  v_ticks := v_run.kiosk_ticks || v_ticks;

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

-- As in 20261206150000, except that a run the iPad made for the punch (a
-- mid-shift save) and that no phone holds yet is taken over by this start: it
-- gets its token and the parts picked here. A run a phone already holds is
-- still 'in-use', a submitted one 'signed-off'.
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

    select r.id, r.submitted_at, r.started_at, r.shift_date
    into v_id, v_submitted, v_started, v_shift_date
    from public.studio_ops_runs r
    where r.slug = v_slug and r.punch_id = p_punch_id
    for update;
    if found then
      if v_submitted is not null then
        return jsonb_build_object('ok', false, 'reason', 'signed-off');
      end if;
      if exists (select 1 from public.studio_ops_run_tokens t where t.run_id = v_id) then
        return jsonb_build_object('ok', false, 'reason', 'in-use');
      end if;
      -- The iPad made this run (a mid-shift save) and no phone holds it yet:
      -- this phone takes it over, with the boxes ticked on the iPad kept.
      update public.studio_ops_runs
      set parts = v_parts, updated_at = now()
      where id = v_id;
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

-- The iPad's write, shared by the sign-off (p_submit true) and the mid-shift
-- save (p_submit false). As studio_ops_kiosk_signoff in 20261208150000, plus
-- kiosk_ticks, p_undone and the non-submitting path.
create or replace function app_private.studio_ops_kiosk_write(
  p_slug text,
  p_punch_id uuid,
  p_opened boolean,
  p_closing boolean,
  p_done text[],
  p_undone text[],
  p_skip_note text,
  p_at timestamptz,
  p_done_at jsonb,
  p_submit boolean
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
  v_submit boolean := coalesce(p_submit, true);
  v_kiosk jsonb;
  v_tick text;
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
  if coalesce(cardinality(p_undone), 0) > 400
     or exists (select 1 from unnest(coalesce(p_undone, '{}'::text[])) k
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
  -- A mid-shift save never says which shift it is: that is told at sign-off.
  v_flags := case when v_submit then array_remove(array[
    case when coalesce(p_opened, false) then 'opening' end,
    case when coalesce(p_closing, false) then 'closing' end
  ], null) else '{}'::text[] end;

  -- Every check runs before a run is made, so a refused call leaves nothing.
  -- A second pass covers a run another call made in between.
  for v_pass in 1..2 loop
    select r.* into v_run
    from public.studio_ops_runs r
    where r.slug = v_slug and r.punch_id = p_punch_id
    for update;
    v_found := found;

    v_ticks := case when v_found then v_run.ticks else '{}'::jsonb end;
    v_kiosk := case when v_found then v_run.kiosk_ticks else '{}'::jsonb end;
    -- A box ticked on the iPad can be unticked on the iPad, until the sign-off.
    if v_found and v_run.submitted_at is null then
      foreach v_key in array coalesce(p_undone, '{}'::text[]) loop
        if v_kiosk ? v_key then
          v_ticks := v_ticks - v_key;
          v_kiosk := v_kiosk - v_key;
        end if;
      end loop;
    end if;
    foreach v_key in array v_done loop
      if not (v_ticks ? v_key) then
        -- The time the box was ticked on the iPad, when it sent a usable one
        -- (during this shift, not after the sign-off); else the sign-off time.
        v_tick_at := case when jsonb_typeof(p_done_at) = 'object'
                          then app_private.studio_ops_parse_stamp(p_done_at -> v_key) end;
        v_tick := case when v_tick_at is not null
                            and v_tick_at <= v_at
                            and v_tick_at >= v_clock_in - interval '5 minutes'
                       then to_char(v_tick_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
                       else v_at_text end;
        v_ticks := v_ticks || jsonb_build_object(v_key, v_tick);
        v_kiosk := v_kiosk || jsonb_build_object(v_key, v_tick);
      end if;
    end loop;
    if (select count(*) from jsonb_object_keys(v_ticks)) > 400 then
      return jsonb_build_object('ok', false, 'reason', 'bad-done');
    end if;

    exit when v_found;

    -- A mid-shift save with nothing ticked makes no run.
    if not v_submit and coalesce(cardinality(v_done), 0) = 0 then
      return jsonb_build_object('ok', true, 'run_id', null, 'submitted', false,
                                'ticks', '{}'::jsonb, 'kiosk_ticked', '[]'::jsonb);
    end if;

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

  if not v_submit then
    -- Save and stay clocked in: the ticks only. Parts, notes and the
    -- sign-off are left as they are.
    if v_ticks is distinct from v_run.ticks or v_kiosk is distinct from v_run.kiosk_ticks then
      update public.studio_ops_runs
      set ticks = v_ticks,
          kiosk_ticks = v_kiosk,
          updated_at = now()
      where id = v_run.id
      returning * into v_run;
      if v_already then
        -- A save that syncs after the sign-off still counts in its record.
        update public.studio_ops_runs
        set assigned = app_private.studio_ops_assigned_record(v_run.slug, v_run.shift_date, v_run.parts, v_ticks, v_run.id)
        where id = v_run.id
        returning * into v_run;
        update public.studio_ops_runs
        set assigned_count = jsonb_array_length(v_run.assigned),
            assigned_done = (select count(*) from jsonb_array_elements(v_run.assigned) s
                             where jsonb_typeof(s -> 'done_at') = 'string')
        where id = v_run.id
        returning * into v_run;
      end if;
    end if;
    return jsonb_build_object(
      'ok', true,
      'run_id', v_run.id,
      'submitted', v_already,
      'ticks', v_run.ticks,
      'kiosk_ticked', coalesce((select jsonb_agg(k order by k) from jsonb_object_keys(v_run.kiosk_ticks) k), '[]'::jsonb)
    );
  end if;

  v_parts := app_private.studio_ops_clean_parts(v_run.parts || v_flags);
  v_changed := v_parts is distinct from v_run.parts or v_ticks is distinct from v_run.ticks;
  if v_note is not null and v_note is distinct from v_run.skip_note then
    v_changed := true;
  else
    v_note := v_run.skip_note;
  end if;

  if not v_already then
    update public.studio_ops_runs set skip_note = v_note, kiosk_ticks = v_kiosk where id = v_run.id;
    v_run := app_private.studio_ops_run_finish(v_run.id, v_ticks, v_parts, now());
  elsif v_changed then
    update public.studio_ops_runs
    set ticks = v_ticks,
        kiosk_ticks = v_kiosk,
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

revoke all on function app_private.studio_ops_kiosk_write(text, uuid, boolean, boolean, text[], text[], text, timestamptz, jsonb, boolean) from public;

-- The sign-off: signature and answers as in 20261208150000.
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
begin
  return app_private.studio_ops_kiosk_write(
    p_slug, p_punch_id, p_opened, p_closing, p_done, null, p_skip_note, p_at, p_done_at, true
  );
end;
$fn$;

-- Save and stay clocked in. Keyed on the punch, idempotent (the iPad may send
-- it again, or after the sign-off). Finds or makes the punch's run, ticks the
-- keys of p_done that are not ticked yet (times as in the sign-off: p_done_at
-- per key, else p_at), unticks the keys of p_undone that were ticked on the
-- iPad, and does not sign off. Parts and notes are not touched; a run it
-- makes has no parts until the sign-off (or a phone) says them.
--   ok   -> { ok: true, run_id | null, submitted: bool,
--             ticks: { key: time }, kiosk_ticked: [ keys ] }
--   fail -> { ok: false, reason: 'forbidden' | 'no-manual' | 'bad-done' | 'bad-punch' }
-- No run and nothing in p_done: makes none (run_id null). On a run already
-- signed off: p_done still adds ticks (and its assigned record is recounted),
-- p_undone is ignored.
create or replace function public.studio_ops_kiosk_tick(
  p_slug text,
  p_punch_id uuid,
  p_done text[],
  p_undone text[] default null,
  p_at timestamptz default null,
  p_done_at jsonb default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $fn$
begin
  return app_private.studio_ops_kiosk_write(
    p_slug, p_punch_id, false, false, p_done, p_undone, null, p_at, p_done_at, false
  );
end;
$fn$;

-- As in 20261206150000, plus per run `ticks` ({ key: time }, every box ticked
-- on it, wherever) and `kiosk_ticked` (the keys the iPad may untick).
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
           'submitted_at', r.submitted_at,
           'ticks', r.ticks,
           'kiosk_ticked', coalesce((select jsonb_agg(k order by k) from jsonb_object_keys(r.kiosk_ticks) k), '[]'::jsonb)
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

-- 2) Who changed the assigned tasks ---------------------------------------------

create table if not exists public.studio_ops_assignment_log (
  id bigint generated always as identity primary key,
  slug text not null,
  assignment_id uuid not null,
  op text not null,
  at timestamptz not null default clock_timestamp(),
  via text not null,
  actor_id uuid,
  actor_name text,
  editor_id uuid,
  editor_name text,
  before jsonb,
  after jsonb,
  constraint studio_ops_assignment_log_op_check check (op in ('insert', 'update', 'delete')),
  constraint studio_ops_assignment_log_via_check check (via in ('web', 'kiosk', 'system'))
);

comment on table public.studio_ops_assignment_log is
  'One row per change to studio_ops_assignments. via web: actor is the dashboard account. via kiosk: editor is the time clock employee whose badge was scanned, actor the iPad''s account. via system: no signed-in account (a script).';

create index if not exists studio_ops_assignment_log_slug_idx
  on public.studio_ops_assignment_log (slug, id desc);

alter table public.studio_ops_assignment_log enable row level security;
revoke all on table public.studio_ops_assignment_log from public, anon, authenticated, service_role;

create or replace function app_private.studio_ops_log_assignment()
returns trigger
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $fn$
declare
  v_uid uuid := auth.uid();
  v_editor uuid;
  v_editor_name text := nullif(current_setting('studio_ops.editor_name', true), '');
  v_name text;
  v_before jsonb;
  v_after jsonb;
begin
  begin
    v_editor := nullif(current_setting('studio_ops.editor_id', true), '')::uuid;
  exception when others then
    v_editor := null;
  end;
  if tg_op <> 'INSERT' then
    v_before := app_private.studio_ops_assignment_json(old) - 'updated_at' - 'updated_by_name';
  end if;
  if tg_op <> 'DELETE' then
    v_after := app_private.studio_ops_assignment_json(new) - 'updated_at' - 'updated_by_name';
  end if;
  if tg_op = 'UPDATE' and v_before = v_after then
    return null;
  end if;
  if v_uid is not null then
    select left(coalesce(nullif(btrim(p.full_name), ''), nullif(btrim(p.email), '')), 200)
    into v_name
    from public.profiles p
    where p.id = v_uid;
  end if;
  insert into public.studio_ops_assignment_log
    (slug, assignment_id, op, via, actor_id, actor_name, editor_id, editor_name, before, after)
  values
    (coalesce(new.slug, old.slug), coalesce(new.id, old.id), lower(tg_op),
     case when v_editor is not null then 'kiosk' when v_uid is null then 'system' else 'web' end,
     v_uid, v_name, v_editor, case when v_editor is not null then v_editor_name end,
     v_before, v_after);
  return null;
end;
$fn$;

revoke all on function app_private.studio_ops_log_assignment() from public;

drop trigger if exists studio_ops_assignments_log on public.studio_ops_assignments;
create trigger studio_ops_assignments_log
  after insert or update or delete on public.studio_ops_assignments
  for each row execute function app_private.studio_ops_log_assignment();

-- 3) Who may change them on the iPad --------------------------------------------

create table if not exists public.studio_ops_editors (
  slug text not null,
  employee_id uuid not null references public.timeclock_employees (id) on delete cascade,
  added_at timestamptz not null default now(),
  added_by uuid,
  added_by_name text,
  primary key (slug, employee_id)
);

comment on table public.studio_ops_editors is
  'The time clock employees whose badge may save a change to the assigned tasks on the iPad, per slug. Managed in the dashboard (Shift Tasks).';

alter table public.studio_ops_editors enable row level security;
revoke all on table public.studio_ops_editors from public, anon, authenticated, service_role;

-- The editor a badge belongs to: an active, not deleted time clock employee
-- with exactly that tag who is on the slug's list. No row otherwise.
create or replace function app_private.studio_ops_badge_editor(p_slug text, p_badge text)
returns table (id uuid, name text)
language sql
stable
security definer
set search_path = public, pg_temp
as $fn$
  select e.id, coalesce(app_private.studio_ops_full_name(e.first_name, e.last_name), 'Someone')
  from public.timeclock_employees e
  join public.studio_ops_editors d on d.employee_id = e.id and d.slug = p_slug
  where btrim(coalesce(p_badge, '')) <> ''
    and e.rfid_tag = btrim(p_badge)
    and e.is_active
    and e.deleted_at is null
    and (select count(*) from public.timeclock_employees x
         where x.rfid_tag = e.rfid_tag and x.deleted_at is null) = 1;
$fn$;

revoke all on function app_private.studio_ops_badge_editor(text, text) from public;

-- May this caller change the assigned tasks, and in whose name?
--   holds studio_ops, no badge  -> { ok: true }                 (the dashboard)
--   a badge of an editor        -> { ok: true, id, name }       (also for a studio_ops holder)
--   a badge that is not one     -> { ok: false, reason: 'not-editor' }
--   a badge, no such manual     -> { ok: false, reason: 'no-manual' }
--   only time_clock, no badge   -> { ok: false, reason: 'badge-required' }
--   neither module              -> { ok: false, reason: 'forbidden' }
-- Sets studio_ops.editor_id and studio_ops.editor_name for this transaction,
-- which the log trigger reads.
create or replace function app_private.studio_ops_write_gate(p_slug text, p_badge text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $fn$
declare
  v_ops boolean := coalesce(app_private.has_module('studio_ops'), false);
  v_id uuid;
  v_name text;
begin
  perform set_config('studio_ops.editor_id', '', true);
  perform set_config('studio_ops.editor_name', '', true);
  if not v_ops and not coalesce(app_private.has_module('time_clock'), false) then
    return jsonb_build_object('ok', false, 'reason', 'forbidden');
  end if;
  if btrim(coalesce(p_badge, '')) = '' then
    if v_ops then
      return jsonb_build_object('ok', true);
    end if;
    return jsonb_build_object('ok', false, 'reason', 'badge-required');
  end if;
  if not exists (select 1 from public.studio_ops_manual m where m.slug = p_slug) then
    return jsonb_build_object('ok', false, 'reason', 'no-manual');
  end if;
  select b.id, b.name into v_id, v_name
  from app_private.studio_ops_badge_editor(p_slug, p_badge) b;
  if v_id is null then
    return jsonb_build_object('ok', false, 'reason', 'not-editor');
  end if;
  perform set_config('studio_ops.editor_id', v_id::text, true);
  perform set_config('studio_ops.editor_name', v_name, true);
  return jsonb_build_object('ok', true, 'id', v_id, 'name', v_name);
end;
$fn$;

revoke all on function app_private.studio_ops_write_gate(text, text) from public;

-- The four write RPCs, as in 20261208140000 except: p_badge and the gate above
-- in place of the module check, and a change saved with a badge is stamped
-- with that person's name. The old signatures go, so each name has one form.
drop function if exists public.studio_ops_assign_save(text, jsonb);
drop function if exists public.studio_ops_assign_delete(text, uuid);
drop function if exists public.studio_ops_assign_skip(text, uuid, date, boolean);
drop function if exists public.studio_ops_assign_override(text, uuid, date, jsonb);

create or replace function public.studio_ops_assign_save(p_slug text, p_assignment jsonb, p_badge text default null)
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
  v_gate jsonb;
begin
  v_gate := app_private.studio_ops_write_gate(btrim(coalesce(p_slug, '')), p_badge);
  if not coalesce((v_gate ->> 'ok')::boolean, false) then
    return jsonb_build_object('ok', false, 'reason', coalesce(v_gate ->> 'reason', 'forbidden'));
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
  -- A change saved with a badge on the iPad carries that person's name.
  v_by := coalesce(v_gate ->> 'name', v_by);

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

create or replace function public.studio_ops_assign_delete(p_slug text, p_id uuid, p_badge text default null)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $fn$
declare
  v_gate jsonb;
begin
  v_gate := app_private.studio_ops_write_gate(btrim(coalesce(p_slug, '')), p_badge);
  if not coalesce((v_gate ->> 'ok')::boolean, false) then
    return jsonb_build_object('ok', false, 'reason', coalesce(v_gate ->> 'reason', 'forbidden'));
  end if;
  delete from public.studio_ops_assignments
  where slug = btrim(coalesce(p_slug, '')) and id = p_id;
  return jsonb_build_object('ok', true);
end;
$fn$;

create or replace function public.studio_ops_assign_skip(p_slug text, p_id uuid, p_date date, p_skip boolean, p_badge text default null)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $fn$
declare
  v_row public.studio_ops_assignments%rowtype;
  v_uid uuid := auth.uid();
  v_gate jsonb;
begin
  v_gate := app_private.studio_ops_write_gate(btrim(coalesce(p_slug, '')), p_badge);
  if not coalesce((v_gate ->> 'ok')::boolean, false) then
    return jsonb_build_object('ok', false, 'reason', coalesce(v_gate ->> 'reason', 'forbidden'));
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
        v_gate ->> 'name',
        (select left(coalesce(nullif(btrim(p.full_name), ''), nullif(btrim(p.email), '')), 200)
         from public.profiles p where p.id = v_uid),
        a.updated_by_name)
  where a.id = v_row.id
  returning a.* into v_row;

  return jsonb_build_object('ok', true, 'assignment', app_private.studio_ops_assignment_json(v_row));
end;
$fn$;

create or replace function public.studio_ops_assign_override(
  p_slug text,
  p_id uuid,
  p_date date,
  p_assignment jsonb,
  p_badge text default null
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
  v_gate jsonb;
begin
  v_gate := app_private.studio_ops_write_gate(btrim(coalesce(p_slug, '')), p_badge);
  if not coalesce((v_gate ->> 'ok')::boolean, false) then
    return jsonb_build_object('ok', false, 'reason', coalesce(v_gate ->> 'reason', 'forbidden'));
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
  v_by := coalesce(v_gate ->> 'name', v_by);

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

-- Is this badge an editor of the slug? For the iPad, before it lets someone
-- save. { ok: true, id, name } | { ok: false, reason: 'forbidden' | 'not-editor' }
create or replace function public.studio_ops_editor_check(p_slug text, p_badge text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, extensions, pg_temp
as $fn$
declare
  v_id uuid;
  v_name text;
begin
  if not app_private.studio_ops_can_assign() then
    return jsonb_build_object('ok', false, 'reason', 'forbidden');
  end if;
  select b.id, b.name into v_id, v_name
  from app_private.studio_ops_badge_editor(btrim(coalesce(p_slug, '')), p_badge) b;
  if v_id is null then
    return jsonb_build_object('ok', false, 'reason', 'not-editor');
  end if;
  return jsonb_build_object('ok', true, 'id', v_id, 'name', v_name);
end;
$fn$;

-- The slug's editors, and the people who can be made one (active, not deleted
-- time clock employees). Dashboard only.
--   { ok: true, editors: [ { id, name, added_at, added_by_name } ], people: [ { id, name } ] }
create or replace function public.studio_ops_editors_list(p_slug text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, extensions, pg_temp
as $fn$
declare
  v_slug text := btrim(coalesce(p_slug, ''));
begin
  if not coalesce(app_private.has_module('studio_ops'), false) then
    return jsonb_build_object('ok', false, 'reason', 'forbidden');
  end if;
  if v_slug !~ '^[a-z0-9-]{3,40}$'
     or not exists (select 1 from public.studio_ops_manual m where m.slug = v_slug) then
    return jsonb_build_object('ok', false, 'reason', 'no-manual');
  end if;
  return jsonb_build_object(
    'ok', true,
    'editors', (
      select coalesce(jsonb_agg(jsonb_build_object(
               'id', e.id,
               'name', coalesce(app_private.studio_ops_full_name(e.first_name, e.last_name), 'Someone'),
               'added_at', d.added_at,
               'added_by_name', d.added_by_name)
             order by lower(coalesce(app_private.studio_ops_full_name(e.first_name, e.last_name), '')), e.id), '[]'::jsonb)
      from public.studio_ops_editors d
      join public.timeclock_employees e on e.id = d.employee_id
      where d.slug = v_slug and e.deleted_at is null
    ),
    'people', (
      select coalesce(jsonb_agg(jsonb_build_object(
               'id', e.id,
               'name', coalesce(app_private.studio_ops_full_name(e.first_name, e.last_name), 'Someone'))
             order by lower(coalesce(app_private.studio_ops_full_name(e.first_name, e.last_name), '')), e.id), '[]'::jsonb)
      from public.timeclock_employees e
      where e.is_active and e.deleted_at is null
    )
  );
end;
$fn$;

-- Puts a person on the slug's editor list (p_on true or null) or takes them
-- off (false). Dashboard only. Answers like studio_ops_editors_list.
--   fail -> 'forbidden' | 'no-manual' | 'bad-employee' (not an active employee)
create or replace function public.studio_ops_editors_set(p_slug text, p_employee_id uuid, p_on boolean)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $fn$
declare
  v_slug text := btrim(coalesce(p_slug, ''));
  v_uid uuid := auth.uid();
begin
  if not coalesce(app_private.has_module('studio_ops'), false) then
    return jsonb_build_object('ok', false, 'reason', 'forbidden');
  end if;
  if v_slug !~ '^[a-z0-9-]{3,40}$'
     or not exists (select 1 from public.studio_ops_manual m where m.slug = v_slug) then
    return jsonb_build_object('ok', false, 'reason', 'no-manual');
  end if;
  if coalesce(p_on, true) then
    if not exists (select 1 from public.timeclock_employees e
                   where e.id = p_employee_id and e.is_active and e.deleted_at is null) then
      return jsonb_build_object('ok', false, 'reason', 'bad-employee');
    end if;
    insert into public.studio_ops_editors (slug, employee_id, added_by, added_by_name)
    values (v_slug, p_employee_id, v_uid,
            (select left(coalesce(nullif(btrim(p.full_name), ''), nullif(btrim(p.email), '')), 200)
             from public.profiles p where p.id = v_uid))
    on conflict (slug, employee_id) do nothing;
  else
    delete from public.studio_ops_editors d
    where d.slug = v_slug and d.employee_id = p_employee_id;
  end if;
  return public.studio_ops_editors_list(v_slug);
end;
$fn$;

-- The log, newest first. For the dashboard and the iPad's admin screen.
--   { ok: true, entries: [ { id, at, by, via, action, title, dates, before, after } ] }
-- by: the badge holder's name (via 'kiosk'), else the dashboard account's
-- name, else null. action: 'added' | 'removed' | 'changed' | 'skipped' |
-- 'unskipped' (the last two: only skip_dates changed; `dates` lists the dates
-- added or taken back). title: the task's own words, or the manual task's
-- text as the manual has it now, or null. before / after: the assignment
-- without updated_at and updated_by_name (null before an add, after a
-- removal). p_limit 1 to 200 (default 100); p_before: only entries with a
-- smaller id (for the next page).
create or replace function public.studio_ops_assign_history(
  p_slug text,
  p_limit integer default 100,
  p_before bigint default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, extensions, pg_temp
as $fn$
declare
  v_slug text := btrim(coalesce(p_slug, ''));
  v_content jsonb;
  v_limit integer := least(greatest(coalesce(p_limit, 100), 1), 200);
  v_entries jsonb;
begin
  if not app_private.studio_ops_can_assign() then
    return jsonb_build_object('ok', false, 'reason', 'forbidden');
  end if;
  select m.content into v_content from public.studio_ops_manual m where m.slug = v_slug;
  if v_slug !~ '^[a-z0-9-]{3,40}$' or v_content is null then
    return jsonb_build_object('ok', false, 'reason', 'no-manual');
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
           'id', x.id,
           'at', x.at,
           'by', coalesce(x.editor_name, x.actor_name),
           'via', x.via,
           'action', x.action,
           'title', coalesce(
             nullif(x.cur ->> 'text', ''),
             (select t.task_text from app_private.studio_ops_tasks(v_content) t
              where t.task_id = x.cur ->> 'task_id'
              order by t.sec_ord, t.blk_ord, t.task_ord limit 1)),
           'dates', x.dates,
           'before', x.before,
           'after', x.after)
         order by x.id desc), '[]'::jsonb)
  into v_entries
  from (
    select l.*,
           coalesce(l.after, l.before) as cur,
           case
             when l.op = 'insert' then 'added'
             when l.op = 'delete' then 'removed'
             when (l.before - 'skip_dates') = (l.after - 'skip_dates')
               then case when jsonb_array_length(coalesce(l.after -> 'skip_dates', '[]'::jsonb))
                              >= jsonb_array_length(coalesce(l.before -> 'skip_dates', '[]'::jsonb))
                         then 'skipped' else 'unskipped' end
             else 'changed'
           end as action,
           case
             when l.op = 'update' and (l.before - 'skip_dates') = (l.after - 'skip_dates') then (
               select coalesce(jsonb_agg(d order by d), '[]'::jsonb)
               from (
                 select a.d from jsonb_array_elements_text(coalesce(l.after -> 'skip_dates', '[]'::jsonb)) a(d)
                 where not coalesce(l.before -> 'skip_dates', '[]'::jsonb) ? a.d
                 union
                 select b.d from jsonb_array_elements_text(coalesce(l.before -> 'skip_dates', '[]'::jsonb)) b(d)
                 where not coalesce(l.after -> 'skip_dates', '[]'::jsonb) ? b.d
               ) s
             )
             else '[]'::jsonb
           end as dates
    from public.studio_ops_assignment_log l
    where l.slug = v_slug
      and (p_before is null or l.id < p_before)
    order by l.id desc
    limit v_limit
  ) x;

  return jsonb_build_object('ok', true, 'entries', v_entries);
end;
$fn$;

-- 4) Grants ------------------------------------------------------------------------

revoke all on function public.studio_ops_run_start(text, text, text[], uuid) from public, anon, authenticated, service_role;
grant execute on function public.studio_ops_run_start(text, text, text[], uuid) to anon, authenticated;

revoke all on function public.studio_ops_kiosk_plan(text) from public, anon, authenticated, service_role;
revoke all on function public.studio_ops_kiosk_signoff(text, uuid, boolean, boolean, text[], text, timestamptz, jsonb) from public, anon, authenticated, service_role;
revoke all on function public.studio_ops_kiosk_tick(text, uuid, text[], text[], timestamptz, jsonb) from public, anon, authenticated, service_role;
revoke all on function public.studio_ops_assign_save(text, jsonb, text) from public, anon, authenticated, service_role;
revoke all on function public.studio_ops_assign_delete(text, uuid, text) from public, anon, authenticated, service_role;
revoke all on function public.studio_ops_assign_skip(text, uuid, date, boolean, text) from public, anon, authenticated, service_role;
revoke all on function public.studio_ops_assign_override(text, uuid, date, jsonb, text) from public, anon, authenticated, service_role;
revoke all on function public.studio_ops_editor_check(text, text) from public, anon, authenticated, service_role;
revoke all on function public.studio_ops_editors_list(text) from public, anon, authenticated, service_role;
revoke all on function public.studio_ops_editors_set(text, uuid, boolean) from public, anon, authenticated, service_role;
revoke all on function public.studio_ops_assign_history(text, integer, bigint) from public, anon, authenticated, service_role;

grant execute on function public.studio_ops_kiosk_plan(text) to authenticated;
grant execute on function public.studio_ops_kiosk_signoff(text, uuid, boolean, boolean, text[], text, timestamptz, jsonb) to authenticated;
grant execute on function public.studio_ops_kiosk_tick(text, uuid, text[], text[], timestamptz, jsonb) to authenticated;
grant execute on function public.studio_ops_assign_save(text, jsonb, text) to authenticated;
grant execute on function public.studio_ops_assign_delete(text, uuid, text) to authenticated;
grant execute on function public.studio_ops_assign_skip(text, uuid, date, boolean, text) to authenticated;
grant execute on function public.studio_ops_assign_override(text, uuid, date, jsonb, text) to authenticated;
grant execute on function public.studio_ops_editor_check(text, text) to authenticated;
grant execute on function public.studio_ops_editors_list(text) to authenticated;
grant execute on function public.studio_ops_editors_set(text, uuid, boolean) to authenticated;
grant execute on function public.studio_ops_assign_history(text, integer, bigint) to authenticated;

notify pgrst, 'reload schema';

-- Rollback (by hand): re-run the bodies of studio_ops_run_write (20261206170000),
-- studio_ops_run_start and studio_ops_kiosk_plan (20261206150000),
-- studio_ops_kiosk_signoff (20261208150000) and the four assign write RPCs
-- (20261208140000, after dropping their 3- and 5-argument forms), then
--   drop trigger if exists studio_ops_assignments_log on public.studio_ops_assignments;
--   drop function if exists public.studio_ops_kiosk_tick(text, uuid, text[], text[], timestamptz, jsonb);
--   drop function if exists public.studio_ops_editor_check(text, text);
--   drop function if exists public.studio_ops_editors_list(text);
--   drop function if exists public.studio_ops_editors_set(text, uuid, boolean);
--   drop function if exists public.studio_ops_assign_history(text, integer, bigint);
--   drop function if exists app_private.studio_ops_kiosk_write(text, uuid, boolean, boolean, text[], text[], text, timestamptz, jsonb, boolean);
--   drop function if exists app_private.studio_ops_write_gate(text, text);
--   drop function if exists app_private.studio_ops_badge_editor(text, text);
--   drop function if exists app_private.studio_ops_log_assignment();
--   drop table if exists public.studio_ops_editors;
--   drop table if exists public.studio_ops_assignment_log;
--   alter table public.studio_ops_runs drop column if exists kiosk_ticks;
--   notify pgrst, 'reload schema';
