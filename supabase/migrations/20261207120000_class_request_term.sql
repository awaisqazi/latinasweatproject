-- Class request forms for a whole term (December 2026).
--
-- A schedule can be set for more than one month at a time (January to
-- March, say), so instructors are asked to commit to it for that long. The
-- form keeps its plan (the first month); runs_through says which month the
-- schedule runs through.
--
-- Builds on 20261204120000_class_requests.sql and
-- 20261206120000_class_requests_no_email.sql. Additive only:
--   1. class_request_forms.runs_through date, nullable. Null means the
--      plan's month only. Set, it is the first day of the LAST month the
--      schedule covers: after the plan month, at most 11 months after it.
--   2. save_class_request_form takes p_runs_through (optional, last). The
--      old five-argument function is dropped so there is exactly one; a
--      caller that leaves the new argument out still works (the term is
--      then the plan's month only).
--   3. get_class_request_form adds runs_through to its form object. The
--      rest of its answer is unchanged.
-- submit_class_request is not changed. Nothing here changes or deletes
-- existing rows. Safe to run twice.

-- ---------------------------------------------------------------------------
-- 1. The term.
-- ---------------------------------------------------------------------------
alter table public.class_request_forms
  add column if not exists runs_through date;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'class_request_forms_runs_through_first_check'
      and conrelid = 'public.class_request_forms'::regclass
  ) then
    alter table public.class_request_forms
      add constraint class_request_forms_runs_through_first_check
      check (runs_through is null or extract(day from runs_through) = 1);
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- 2. Admin: create or update a plan's form.
-- p_slot_ids: the classes to offer. Only slots of this plan count; others
-- are ignored. Slots taken off the offer lose their picks on this form.
-- Null leaves the offer as it is (for closing or reopening).
-- p_status: 'open' | 'closed'; null keeps the current status ('open' for a
-- new form).
-- p_runs_through: the last month the schedule covers (any day in it). Null,
-- or the plan's own month, means the plan's month only (stored as null).
-- Before the plan month or more than 11 months after it is refused. Like
-- closes_on and message it is replaced on every call, so pass the current
-- value when only the status changes.
-- Returns the form row plus slot_count and answer_count.
-- ---------------------------------------------------------------------------
drop function if exists public.save_class_request_form(uuid, uuid[], date, text, text);

create or replace function public.save_class_request_form(
  p_plan_id uuid,
  p_slot_ids uuid[],
  p_closes_on date,
  p_message text,
  p_status text,
  p_runs_through date default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, app_private, pg_temp
as $$
declare
  v_message text := nullif(btrim(coalesce(p_message, '')), '');
  v_month date;
  v_through date := date_trunc('month', p_runs_through::timestamp)::date;
  v_form public.class_request_forms;
begin
  if not (select app_private.has_module('spaces')) then
    raise exception 'Spaces module access required.' using errcode = '42501';
  end if;

  if p_status is not null and p_status not in ('open', 'closed') then
    raise exception 'Pick open or closed for the form.' using errcode = '22023';
  end if;
  if v_message is not null and char_length(v_message) > 600 then
    raise exception 'Keep the note to 600 characters or fewer.' using errcode = '22023';
  end if;

  select p.month into v_month from public.schedule_plans p where p.id = p_plan_id for update;
  if not found then
    raise exception 'That plan no longer exists.' using errcode = 'P0002';
  end if;

  if v_through is not null then
    if v_through < v_month or v_through > (v_month + interval '11 months')::date then
      raise exception 'Pick an end month from the plan''s month to 11 months after it.' using errcode = '22023';
    end if;
    if v_through = v_month then
      v_through := null;
    end if;
  end if;

  insert into public.class_request_forms (plan_id, status, closes_on, message, runs_through)
  values (p_plan_id, coalesce(p_status, 'open'), p_closes_on, v_message, v_through)
  on conflict (plan_id) do update set
    status = coalesce(p_status, public.class_request_forms.status),
    closes_on = excluded.closes_on,
    message = excluded.message,
    runs_through = excluded.runs_through
  returning * into v_form;

  if p_slot_ids is not null then
    -- A null inside the list would make "not (slot = any (list))" null for
    -- every other slot, so nothing would be taken off the offer.
    p_slot_ids := array_remove(p_slot_ids, null);

    delete from public.class_request_form_slots fs
    where fs.form_id = v_form.id
      and not (fs.slot_id = any (p_slot_ids));

    insert into public.class_request_form_slots (form_id, slot_id)
    select v_form.id, s.id
    from public.class_schedule_slots s
    where s.plan_id = p_plan_id
      and s.id = any (p_slot_ids)
    on conflict do nothing;

    delete from public.class_request_picks pk
    using public.class_requests r
    where r.id = pk.request_id
      and r.form_id = v_form.id
      and not exists (
        select 1 from public.class_request_form_slots fs
        where fs.form_id = v_form.id and fs.slot_id = pk.slot_id
      );
  end if;

  return to_jsonb(v_form) || jsonb_build_object(
    'slot_count', (select count(*) from public.class_request_form_slots where form_id = v_form.id),
    'answer_count', (select count(*) from public.class_requests where form_id = v_form.id)
  );
end;
$$;

revoke all on function public.save_class_request_form(uuid, uuid[], date, text, text, date) from public, anon;
grant execute on function public.save_class_request_form(uuid, uuid[], date, text, text, date)
  to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 3. Public: read the open form. Same as before, with runs_through in the
-- form object.
--   p_month 'YYYY-MM' (or 'YYYY-MM-DD'): that month's form.
--   null: the open form with the latest plan month that offers a class.
-- Open means status 'open' and (no closes_on, or Chicago today <= closes_on).
-- An open form that offers no active class right now answers none_open.
-- Answers
--   {ok:true, form:{id, month, closes_on, message, runs_through},
--    slots:[{id, day_of_week, start_time 'HH:MM', duration_minutes,
--            class_type, room, instructor}],
--    people:[{id, name}]}                   active roster, nothing else
--   {ok:false, reason:'closed', month}     the month's form is not open
--   {ok:false, reason:'none_open'}         no such form / nothing open
-- runs_through is null for a one-month form, else the first day of the
-- last month the schedule covers.
-- ---------------------------------------------------------------------------
create or replace function public.get_class_request_form(p_month text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_today date := (now() at time zone 'America/Chicago')::date;
  v_month date;
  v_form record;
  v_slots jsonb;
  v_people jsonb;
begin
  if p_month is not null and btrim(p_month) <> '' then
    if btrim(p_month) !~ '^[0-9]{4}-(0[1-9]|1[0-2])(-[0-9]{2})?$' then
      return jsonb_build_object('ok', false, 'reason', 'none_open');
    end if;
    v_month := (left(btrim(p_month), 7) || '-01')::date;

    select f.id, f.status, f.closes_on, f.message, f.runs_through, p.month
      into v_form
    from public.class_request_forms f
    join public.schedule_plans p on p.id = f.plan_id
    where p.month = v_month;

    if not found then
      return jsonb_build_object('ok', false, 'reason', 'none_open');
    end if;
    if v_form.status <> 'open' or (v_form.closes_on is not null and v_today > v_form.closes_on) then
      return jsonb_build_object('ok', false, 'reason', 'closed', 'month', v_form.month);
    end if;
  else
    select f.id, f.status, f.closes_on, f.message, f.runs_through, p.month
      into v_form
    from public.class_request_forms f
    join public.schedule_plans p on p.id = f.plan_id
    where f.status = 'open'
      and (f.closes_on is null or v_today <= f.closes_on)
      and exists (
        select 1
        from public.class_request_form_slots fs
        join public.class_schedule_slots s on s.id = fs.slot_id
        where fs.form_id = f.id and s.active
      )
    order by p.month desc
    limit 1;

    if not found then
      return jsonb_build_object('ok', false, 'reason', 'none_open');
    end if;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
      'id', s.id,
      'day_of_week', s.day_of_week,
      'start_time', to_char(s.start_time, 'HH24:MI'),
      'duration_minutes', s.duration_minutes,
      'class_type', s.class_type,
      'room', s.room,
      'instructor', s.instructor
    ) order by (s.day_of_week + 6) % 7, s.start_time, s.room), '[]'::jsonb)
    into v_slots
  from public.class_request_form_slots fs
  join public.class_schedule_slots s on s.id = fs.slot_id
  where fs.form_id = v_form.id
    and s.active;

  -- An open form that offers no classes right now (its plan was filled again)
  -- reads as nothing open, not as an empty list to pick from.
  if jsonb_array_length(v_slots) = 0 then
    return jsonb_build_object('ok', false, 'reason', 'none_open');
  end if;

  select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'name', i.name)
      order by lower(i.name)), '[]'::jsonb)
    into v_people
  from public.studio_instructors i
  where i.status = 'active';

  return jsonb_build_object(
    'ok', true,
    'form', jsonb_build_object(
      'id', v_form.id,
      'month', v_form.month,
      'closes_on', v_form.closes_on,
      'message', v_form.message,
      'runs_through', v_form.runs_through
    ),
    'slots', v_slots,
    'people', v_people
  );
end;
$$;

revoke all on function public.get_class_request_form(text) from public, anon;
grant execute on function public.get_class_request_form(text) to anon, authenticated, service_role;

notify pgrst, 'reload schema';
