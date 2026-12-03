-- Class requests: a request form per schedule plan, ranked answers from
-- instructors, and the admin calls that assign from them.
--
-- Builds on 20261203120000_schedule_builder.sql. One form per plan (a plan
-- is one month's weekly pattern). The manager picks which of the plan's
-- classes to offer; instructors open /scheduleinterest, pick the classes they
-- want and put them in order; the manager assigns from the ranked answers.
--
--   class_request_forms       one per plan: open/closed, last day, a note
--   class_request_form_slots  the plan slots the form offers
--   class_requests            one answer per person (email) per form
--   class_request_picks       an answer's slots, ranked (1 = most wanted)
--
-- Public RPCs (anon may call; they never raise for bad input, they answer
-- {ok:false, reason}): get_class_request_form, submit_class_request.
-- Admin RPCs (spaces module; raise 42501 without it): save_class_request_form,
-- assign_plan_slots, link_class_request.
--
-- Cascades: deleting a plan deletes its form (and everything under it).
-- Refilling a plan (refill_schedule_plan) deletes the plan's slots, which
-- removes them from the form's offer and from every answer's picks; the
-- answers themselves stay.
--
-- Additive only: nothing here changes or deletes existing rows.

-- ---------------------------------------------------------------------------
-- 1. Forms.
-- ---------------------------------------------------------------------------
create table if not exists public.class_request_forms (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null unique references public.schedule_plans(id) on delete cascade,
  status text not null default 'open' check (status in ('open', 'closed')),
  -- Last day answers are accepted (studio time, America/Chicago). Null: no
  -- end date, the form stays open until it is closed by hand.
  closes_on date,
  message text check (message is null or char_length(message) <= 600),
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists class_request_forms_created_by_idx
  on public.class_request_forms (created_by);

drop trigger if exists set_class_request_forms_updated_at on public.class_request_forms;
create trigger set_class_request_forms_updated_at
before update on public.class_request_forms
for each row execute function public.set_updated_at();

alter table public.class_request_forms enable row level security;
revoke all on table public.class_request_forms from anon, authenticated;
-- Writes go through save_class_request_form.
grant select on table public.class_request_forms to authenticated;
grant all on table public.class_request_forms to service_role;

drop policy if exists "Spaces module can read request forms" on public.class_request_forms;
create policy "Spaces module can read request forms"
on public.class_request_forms for select to authenticated
using ((select app_private.has_module('spaces')));

-- ---------------------------------------------------------------------------
-- 2. The classes a form offers.
-- ---------------------------------------------------------------------------
create table if not exists public.class_request_form_slots (
  form_id uuid not null references public.class_request_forms(id) on delete cascade,
  slot_id uuid not null references public.class_schedule_slots(id) on delete cascade,
  primary key (form_id, slot_id)
);

create index if not exists class_request_form_slots_slot_idx
  on public.class_request_form_slots (slot_id);

alter table public.class_request_form_slots enable row level security;
revoke all on table public.class_request_form_slots from anon, authenticated;
grant select on table public.class_request_form_slots to authenticated;
grant all on table public.class_request_form_slots to service_role;

drop policy if exists "Spaces module can read offered classes" on public.class_request_form_slots;
create policy "Spaces module can read offered classes"
on public.class_request_form_slots for select to authenticated
using ((select app_private.has_module('spaces')));

-- ---------------------------------------------------------------------------
-- 3. Answers: one per person (email) per form. Emails are stored lowercased,
-- so unique (form_id, email) is case-insensitive.
-- ---------------------------------------------------------------------------
create table if not exists public.class_requests (
  id uuid primary key default gen_random_uuid(),
  form_id uuid not null references public.class_request_forms(id) on delete cascade,
  instructor_id uuid references public.studio_instructors(id) on delete set null,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  email text not null check (
    email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
    and char_length(email) between 5 and 160
    and email = lower(email)
  ),
  wanted_per_week integer check (wanted_per_week is null or wanted_per_week between 1 and 20),
  notes text check (notes is null or char_length(notes) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint class_requests_form_email_key unique (form_id, email)
);

create index if not exists class_requests_instructor_idx
  on public.class_requests (instructor_id);

drop trigger if exists set_class_requests_updated_at on public.class_requests;
create trigger set_class_requests_updated_at
before update on public.class_requests
for each row execute function public.set_updated_at();

alter table public.class_requests enable row level security;
revoke all on table public.class_requests from anon, authenticated;
-- Answers arrive through submit_class_request and are linked to the roster
-- through link_class_request; admins may only read and remove them.
grant select, delete on table public.class_requests to authenticated;
grant all on table public.class_requests to service_role;

drop policy if exists "Spaces module can read class requests" on public.class_requests;
create policy "Spaces module can read class requests"
on public.class_requests for select to authenticated
using ((select app_private.has_module('spaces')));

drop policy if exists "Spaces module can delete class requests" on public.class_requests;
create policy "Spaces module can delete class requests"
on public.class_requests for delete to authenticated
using ((select app_private.has_module('spaces')));

-- ---------------------------------------------------------------------------
-- 4. Picks: an answer's classes in order (rank 1 = most wanted; gaps are
-- allowed, read them ordered by rank).
-- ---------------------------------------------------------------------------
create table if not exists public.class_request_picks (
  request_id uuid not null references public.class_requests(id) on delete cascade,
  slot_id uuid not null references public.class_schedule_slots(id) on delete cascade,
  rank integer not null check (rank between 1 and 100),
  primary key (request_id, slot_id)
);

create index if not exists class_request_picks_slot_idx
  on public.class_request_picks (slot_id);

alter table public.class_request_picks enable row level security;
revoke all on table public.class_request_picks from anon, authenticated;
grant select on table public.class_request_picks to authenticated;
grant all on table public.class_request_picks to service_role;

drop policy if exists "Spaces module can read class request picks" on public.class_request_picks;
create policy "Spaces module can read class request picks"
on public.class_request_picks for select to authenticated
using ((select app_private.has_module('spaces')));

-- ---------------------------------------------------------------------------
-- 5. Public: read the open form.
--   p_month 'YYYY-MM' (or 'YYYY-MM-DD'): that month's form.
--   null: the open form with the latest plan month that offers a class.
-- Open means status 'open' and (no closes_on, or Chicago today <= closes_on).
-- An open form that offers no active class right now answers none_open.
-- Answers
--   {ok:true, form:{id, month, closes_on, message},
--    slots:[{id, day_of_week, start_time 'HH:MM', duration_minutes,
--            class_type, room, instructor}],
--    people:[{id, name}]}                   active roster, nothing else
--   {ok:false, reason:'closed', month}     the month's form is not open
--   {ok:false, reason:'none_open'}         no such form / nothing open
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

    select f.id, f.status, f.closes_on, f.message, p.month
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
    select f.id, f.status, f.closes_on, f.message, p.month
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
      'message', v_form.message
    ),
    'slots', v_slots,
    'people', v_people
  );
end;
$$;

revoke all on function public.get_class_request_form(text) from public, anon;
grant execute on function public.get_class_request_form(text) to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 6. Public: send (or replace) an answer.
-- p_slot_ids is the ranking, most wanted first. Duplicates keep their first
-- place; slots the form does not offer (or that are no longer active) are
-- dropped. A second answer with the same email replaces name, wanted,
-- notes and every pick. Roster link: p_instructor_id when it is an active
-- roster person, else the roster person with that email, else the one with
-- that name (trimmed, inner spaces collapsed, any case), else none. A link
-- set earlier (by hand or by a match) is kept when the new answer matches
-- nobody.
-- Answers
--   {ok:true, id, result:'inserted'|'updated', accepted:n, dropped:n}
--   {ok:false, reason: 'invalid_input' | 'none_open' | 'closed'
--                      | 'slots_unavailable' | 'form_full'}
-- ---------------------------------------------------------------------------
create or replace function public.submit_class_request(
  p_form_id uuid,
  p_name text,
  p_email text,
  p_slot_ids uuid[],
  p_wanted_per_week integer default null,
  p_notes text default null,
  p_instructor_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_today date := (now() at time zone 'America/Chicago')::date;
  clean_name text := regexp_replace(btrim(coalesce(p_name, '')), '\s+', ' ', 'g');
  clean_email text := lower(btrim(coalesce(p_email, '')));
  clean_notes text := nullif(btrim(coalesce(p_notes, '')), '');
  v_form record;
  v_requested integer;
  v_kept uuid[];
  v_kept_count integer;
  v_instructor uuid;
  v_id uuid;
  v_inserted boolean;
begin
  if p_form_id is null
    or char_length(clean_name) not between 1 and 80
    or clean_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
    or char_length(clean_email) not between 5 and 160
    or (p_wanted_per_week is not null and p_wanted_per_week not between 1 and 20)
    or (clean_notes is not null and char_length(clean_notes) > 500)
    or p_slot_ids is null
    or coalesce(array_length(p_slot_ids, 1), 0) = 0
    or array_length(p_slot_ids, 1) > 400
  then
    return jsonb_build_object('ok', false, 'reason', 'invalid_input');
  end if;

  select f.id, f.status, f.closes_on
    into v_form
  from public.class_request_forms f
  where f.id = p_form_id;

  if not found then
    return jsonb_build_object('ok', false, 'reason', 'none_open');
  end if;
  if v_form.status <> 'open' or (v_form.closes_on is not null and v_today > v_form.closes_on) then
    return jsonb_build_object('ok', false, 'reason', 'closed');
  end if;

  -- Distinct ids asked for, then the offered, active ones in first-seen order.
  select count(distinct u.x) into v_requested
  from unnest(p_slot_ids) as u(x)
  where u.x is not null;

  select coalesce(array_agg(d.x order by d.first_seen), '{}')
    into v_kept
  from (
    select u.x, min(u.ord) as first_seen
    from unnest(p_slot_ids) with ordinality as u(x, ord)
    where u.x is not null
    group by u.x
  ) d
  join public.class_request_form_slots fs on fs.form_id = v_form.id and fs.slot_id = d.x
  join public.class_schedule_slots s on s.id = d.x and s.active;

  v_kept_count := coalesce(array_length(v_kept, 1), 0);
  if v_kept_count = 0 then
    return jsonb_build_object(
      'ok', false,
      'reason', case when v_requested > 0 then 'slots_unavailable' else 'invalid_input' end
    );
  end if;
  if v_kept_count > 100 then
    return jsonb_build_object('ok', false, 'reason', 'invalid_input');
  end if;

  -- One writer per form at a time keeps the 300 ceiling honest.
  perform pg_advisory_xact_lock(hashtext('public.class_requests:' || v_form.id::text));

  if not exists (
       select 1 from public.class_requests r
       where r.form_id = v_form.id and r.email = clean_email)
     and (select count(*) from public.class_requests r where r.form_id = v_form.id) >= 300
  then
    return jsonb_build_object('ok', false, 'reason', 'form_full');
  end if;

  if p_instructor_id is not null then
    select i.id into v_instructor
    from public.studio_instructors i
    where i.id = p_instructor_id and i.status = 'active';
  end if;
  if v_instructor is null then
    select i.id into v_instructor
    from public.studio_instructors i
    where i.email is not null and lower(btrim(i.email)) = clean_email
    order by (i.status = 'active') desc, lower(i.name), i.id
    limit 1;
  end if;
  if v_instructor is null then
    select i.id into v_instructor
    from public.studio_instructors i
    where lower(regexp_replace(btrim(i.name), '\s+', ' ', 'g')) = lower(clean_name)
    order by (i.status = 'active') desc, i.id
    limit 1;
  end if;

  insert into public.class_requests (form_id, instructor_id, name, email, wanted_per_week, notes)
  values (v_form.id, v_instructor, clean_name, clean_email, p_wanted_per_week, clean_notes)
  on conflict on constraint class_requests_form_email_key
  do update set
    name = excluded.name,
    wanted_per_week = excluded.wanted_per_week,
    notes = excluded.notes,
    instructor_id = coalesce(excluded.instructor_id, public.class_requests.instructor_id)
  returning id, (xmax = 0) into v_id, v_inserted;

  delete from public.class_request_picks where request_id = v_id;
  insert into public.class_request_picks (request_id, slot_id, rank)
  select v_id, k.x, k.ord::integer
  from unnest(v_kept) with ordinality as k(x, ord);

  return jsonb_build_object(
    'ok', true,
    'id', v_id,
    'result', case when v_inserted then 'inserted' else 'updated' end,
    'accepted', v_kept_count,
    'dropped', v_requested - v_kept_count
  );
exception
  when check_violation or not_null_violation or string_data_right_truncation then
    return jsonb_build_object('ok', false, 'reason', 'invalid_input');
end;
$$;

revoke all on function public.submit_class_request(uuid, text, text, uuid[], integer, text, uuid) from public, anon;
grant execute on function public.submit_class_request(uuid, text, text, uuid[], integer, text, uuid)
  to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 7. Admin: create or update a plan's form.
-- p_slot_ids: the classes to offer. Only slots of this plan count; others
-- are ignored. Slots taken off the offer lose their picks on this form.
-- Null leaves the offer as it is (for closing or reopening).
-- p_status: 'open' | 'closed'; null keeps the current status ('open' for a
-- new form). Returns the form row plus slot_count and answer_count.
-- ---------------------------------------------------------------------------
create or replace function public.save_class_request_form(
  p_plan_id uuid,
  p_slot_ids uuid[],
  p_closes_on date,
  p_message text,
  p_status text
)
returns jsonb
language plpgsql
security definer
set search_path = public, app_private, pg_temp
as $$
declare
  v_message text := nullif(btrim(coalesce(p_message, '')), '');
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

  perform 1 from public.schedule_plans where id = p_plan_id for update;
  if not found then
    raise exception 'That plan no longer exists.' using errcode = 'P0002';
  end if;

  insert into public.class_request_forms (plan_id, status, closes_on, message)
  values (p_plan_id, coalesce(p_status, 'open'), p_closes_on, v_message)
  on conflict (plan_id) do update set
    status = coalesce(p_status, public.class_request_forms.status),
    closes_on = excluded.closes_on,
    message = excluded.message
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

revoke all on function public.save_class_request_form(uuid, uuid[], date, text, text) from public, anon;
grant execute on function public.save_class_request_form(uuid, uuid[], date, text, text)
  to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 8. Admin: set who teaches several of a plan's classes in one go.
-- p_assignments: [{slot_id, instructor}] (instructor null or '' clears).
-- All or nothing: every slot must belong to the plan, once. A final plan is
-- refused (55000). Returns [{slot_id, instructor}] with the PREVIOUS values,
-- in the order given, so one more call undoes it. Only the instructor column
-- changes, so the room overlap check is not involved.
-- ---------------------------------------------------------------------------
create or replace function public.assign_plan_slots(p_plan_id uuid, p_assignments jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, app_private, pg_temp
as $$
declare
  v_status text;
  v_count integer;
  v_distinct integer;
  v_matched integer;
  v_previous jsonb;
begin
  if not (select app_private.has_module('spaces')) then
    raise exception 'Spaces module access required.' using errcode = '42501';
  end if;

  if p_assignments is null or jsonb_typeof(p_assignments) <> 'array' then
    raise exception 'Send the assignments as a list.' using errcode = '22023';
  end if;
  v_count := jsonb_array_length(p_assignments);
  if v_count = 0 then
    return '[]'::jsonb;
  end if;
  if v_count > 400 then
    raise exception 'At most 400 classes can change at once.' using errcode = '22023';
  end if;

  if exists (
    select 1 from jsonb_array_elements(p_assignments) a(x)
    where jsonb_typeof(a.x) <> 'object'
       or coalesce(a.x ->> 'slot_id', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
       or (a.x ? 'instructor' and jsonb_typeof(a.x -> 'instructor') not in ('string', 'null'))
       or char_length(coalesce(a.x ->> 'instructor', '')) > 200
  ) then
    raise exception 'Each assignment needs a class and a name (or none).' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtext('public.schedule_plans'));

  select status into v_status from public.schedule_plans where id = p_plan_id for update;
  if not found then
    raise exception 'That plan no longer exists.' using errcode = 'P0002';
  end if;
  if v_status = 'final' then
    raise exception 'This plan is final. Move it back to draft to change who teaches.'
      using errcode = '55000';
  end if;

  select count(distinct (a.x ->> 'slot_id')::uuid) into v_distinct
  from jsonb_array_elements(p_assignments) a(x);
  if v_distinct <> v_count then
    raise exception 'A class is listed twice.' using errcode = '22023';
  end if;

  select count(*) into v_matched
  from jsonb_array_elements(p_assignments) a(x)
  join public.class_schedule_slots s
    on s.id = (a.x ->> 'slot_id')::uuid and s.plan_id = p_plan_id;
  if v_matched <> v_count then
    raise exception 'One of these classes is not on this plan any more. Reload and try again.'
      using errcode = '22023';
  end if;

  select jsonb_agg(jsonb_build_object('slot_id', s.id, 'instructor', s.instructor) order by a.ord)
    into v_previous
  from jsonb_array_elements(p_assignments) with ordinality a(x, ord)
  join public.class_schedule_slots s on s.id = (a.x ->> 'slot_id')::uuid;

  update public.class_schedule_slots s
  set instructor = nullif(btrim(coalesce(a.x ->> 'instructor', '')), '')
  from jsonb_array_elements(p_assignments) a(x)
  where s.id = (a.x ->> 'slot_id')::uuid
    and s.plan_id = p_plan_id
    and s.instructor is distinct from nullif(btrim(coalesce(a.x ->> 'instructor', '')), '');

  return v_previous;
end;
$$;

revoke all on function public.assign_plan_slots(uuid, jsonb) from public, anon;
grant execute on function public.assign_plan_slots(uuid, jsonb) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 9. Admin: link an answer to a roster person, or clear the link (null).
-- Returns the answer row.
-- ---------------------------------------------------------------------------
create or replace function public.link_class_request(p_request_id uuid, p_instructor_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, app_private, pg_temp
as $$
declare
  v_row public.class_requests;
begin
  if not (select app_private.has_module('spaces')) then
    raise exception 'Spaces module access required.' using errcode = '42501';
  end if;

  if p_instructor_id is not null
     and not exists (select 1 from public.studio_instructors where id = p_instructor_id) then
    raise exception 'That person is no longer on the instructor list.' using errcode = 'P0002';
  end if;

  update public.class_requests
  set instructor_id = p_instructor_id
  where id = p_request_id
  returning * into v_row;

  if not found then
    raise exception 'That answer no longer exists.' using errcode = 'P0002';
  end if;

  return to_jsonb(v_row);
end;
$$;

revoke all on function public.link_class_request(uuid, uuid) from public, anon;
grant execute on function public.link_class_request(uuid, uuid) to authenticated, service_role;

notify pgrst, 'reload schema';
