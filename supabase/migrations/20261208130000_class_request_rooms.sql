-- Class request rooms: people only pick times in rooms they can teach in
-- (December 2026).
--
-- The new building has two class rooms: the La Villita Room (strength and
-- sculpt formats) and the Gage Park Room (flow formats). On the request form
-- a roster person should only be offered times in a room they can teach in.
--
-- The rule. A roster person may teach in a room when EITHER
--   1. they are checked off (instructor_formats) for at least one format
--      whose home room (class_formats.room) is that room, OR
--   2. class_history shows at least one session they taught in that kind of
--      room: a session whose class type is a known format with that home
--      room, or whose recorded room is that room. The old building's
--      "Little Village Room" counts as the La Villita Room.
-- History names match roster names the same way the rest of the schedule
-- builder does: the instructors cell split on commas, each name trimmed,
-- inner spaces collapsed, any case (as get_class_history_stats splits it).
-- A person who qualifies for neither room has no information on file: they
-- are offered both rooms, so nobody is locked out of answering.
--
-- Builds on 20261204120000_class_requests.sql,
-- 20261206120000_class_requests_no_email.sql and
-- 20261207120000_class_request_term.sql. Additive only:
--   1. app_private.class_request_rooms(p_instructor_ids): the rooms each
--      roster person may teach in, one set-based query. Not callable by
--      anon, authenticated or public; the RPCs below call it.
--   2. get_class_request_form: each entry in people gains rooms (an array
--      of room names in studio order; empty means no information, offer
--      both). Nothing else in its answer changes.
--   3. submit_class_request: same signature and answers. When the person
--      was picked from the list (p_instructor_id, an active roster person)
--      and has at least one room on file, picks in other rooms are dropped
--      like un-offered ones (counted in dropped); none left answers
--      slots_unavailable. Typed names, answers sent with an email (the
--      older page) and people with nothing on file are not restricted.
--   4. get_instructor_history_rooms(): for the admin, the distinct
--      (instructor, class_type, classroom) triples in all of class_history
--      with their session counts, so the Studio Spaces screens can run the
--      same rule in the browser.
-- Nothing here changes or deletes existing rows. Safe to run twice.

-- ---------------------------------------------------------------------------
-- 1. The rule, for many people at once.
-- p_instructor_ids: the roster people to answer for; null means everyone.
-- Returns one row per roster person asked for (unknown ids are skipped):
--   instructor_id, rooms text[] ('La Villita Room' first, then
--   'Gage Park Room'; '{}' when nothing is on file).
-- ---------------------------------------------------------------------------
create or replace function app_private.class_request_rooms(p_instructor_ids uuid[] default null)
returns table (instructor_id uuid, rooms text[])
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  with people as (
    select i.id, lower(regexp_replace(btrim(i.name), '\s+', ' ', 'g')) as k
    from public.studio_instructors i
    where p_instructor_ids is null or i.id = any (p_instructor_ids)
  ),
  formats as (
    select lower(regexp_replace(btrim(f.name), '\s+', ' ', 'g')) as k, f.room
    from public.class_formats f
  ),
  -- Every (person, class type, room) taught, all time, one row each.
  taught as (
    select distinct
      lower(regexp_replace(btrim(n.x), '\s+', ' ', 'g')) as k,
      lower(regexp_replace(btrim(h.class_type), '\s+', ' ', 'g')) as t,
      lower(regexp_replace(btrim(h.classroom), '\s+', ' ', 'g')) as c
    from public.class_history h
    cross join lateral unnest(string_to_array(h.instructors, ',')) as n(x)
    where btrim(n.x) <> ''
  ),
  found as (
    -- 1. Checked off for a format of the room.
    select p.id, f.room
    from people p
    join public.instructor_formats l on l.instructor_id = p.id
    join public.class_formats f on f.id = l.format_id
    union
    -- 2a. Taught a format of the room.
    select p.id, f.room
    from people p
    join taught t on t.k = p.k
    join formats f on f.k = t.t
    union
    -- 2b. Taught in the room (the old Little Village Room is La Villita).
    select p.id,
      case
        when t.c in ('la villita room', 'la villita', 'little village room', 'little village') then 'La Villita Room'
        when t.c in ('gage park room', 'gage park') then 'Gage Park Room'
      end
    from people p
    join taught t on t.k = p.k
  )
  select p.id,
    array_remove(array[
      case when bool_or(fo.room = 'La Villita Room') then 'La Villita Room' end,
      case when bool_or(fo.room = 'Gage Park Room') then 'Gage Park Room' end
    ], null)
  from people p
  left join found fo on fo.id = p.id
  group by p.id;
$$;

revoke all on function app_private.class_request_rooms(uuid[]) from public, anon, authenticated;
grant execute on function app_private.class_request_rooms(uuid[]) to service_role;

-- ---------------------------------------------------------------------------
-- 2. Public: read the open form. Same as 20261207120000_class_request_term.sql,
-- with rooms on each person.
--   p_month 'YYYY-MM' (or 'YYYY-MM-DD'): that month's form.
--   null: the open form with the latest plan month that offers a class.
-- Open means status 'open' and (no closes_on, or Chicago today <= closes_on).
-- An open form that offers no active class right now answers none_open.
-- Answers
--   {ok:true, form:{id, month, closes_on, message, runs_through},
--    slots:[{id, day_of_week, start_time 'HH:MM', duration_minutes,
--            class_type, room, instructor}],
--    people:[{id, name, rooms}]}            active roster; rooms as in
--                                           app_private.class_request_rooms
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

  select coalesce(jsonb_agg(jsonb_build_object(
      'id', i.id,
      'name', i.name,
      'rooms', to_jsonb(coalesce(r.rooms, '{}'::text[]))
    ) order by lower(i.name)), '[]'::jsonb)
    into v_people
  from public.studio_instructors i
  left join app_private.class_request_rooms(null) r on r.instructor_id = i.id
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

-- ---------------------------------------------------------------------------
-- 3. Public: send (or replace) an answer. Same as
-- 20261206120000_class_requests_no_email.sql, plus the room rule:
-- when p_instructor_id is an active roster person with at least one room on
-- file (app_private.class_request_rooms), picks in other rooms are dropped
-- like slots the form does not offer, and counted in dropped. If that
-- leaves none, the answer is slots_unavailable. A person found by email or
-- by name (not picked from the list), and a person with no room on file,
-- keep every offered pick.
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
  clean_email text := nullif(lower(btrim(coalesce(p_email, ''))), '');
  clean_notes text := nullif(btrim(coalesce(p_notes, '')), '');
  v_form record;
  v_requested integer;
  v_kept uuid[];
  v_kept_count integer;
  v_instructor uuid;
  v_picked uuid;
  v_rooms text[];
  v_existing uuid;
  v_id uuid;
  v_inserted boolean;
begin
  if p_form_id is null
    or char_length(clean_name) not between 1 and 80
    or (clean_email is not null and (
          clean_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
          or char_length(clean_email) not between 5 and 160))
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

  -- The room rule, for a person picked from the list.
  if p_instructor_id is not null then
    select i.id into v_picked
    from public.studio_instructors i
    where i.id = p_instructor_id and i.status = 'active';
  end if;
  if v_picked is not null then
    select r.rooms into v_rooms
    from app_private.class_request_rooms(array[v_picked]) r;
    if coalesce(array_length(v_rooms, 1), 0) > 0 then
      select coalesce(array_agg(k.x order by k.ord), '{}')
        into v_kept
      from unnest(v_kept) with ordinality as k(x, ord)
      join public.class_schedule_slots s on s.id = k.x
      where s.room = any (v_rooms);
    end if;
  end if;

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

  -- One writer per form at a time keeps the 300 ceiling honest and keeps
  -- two answers from the same person from both inserting.
  perform pg_advisory_xact_lock(hashtext('public.class_requests:' || v_form.id::text));

  v_instructor := v_picked;
  if v_instructor is null and clean_email is not null then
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

  -- The answer this call replaces, if any.
  if clean_email is not null then
    select r.id into v_existing
    from public.class_requests r
    where r.form_id = v_form.id and r.email = clean_email;
  elsif v_instructor is not null then
    select r.id into v_existing
    from public.class_requests r
    where r.form_id = v_form.id and r.instructor_id = v_instructor
    order by r.updated_at desc, r.created_at desc, r.id
    limit 1;
  else
    select r.id into v_existing
    from public.class_requests r
    where r.form_id = v_form.id
      and r.instructor_id is null
      and lower(regexp_replace(btrim(r.name), '\s+', ' ', 'g')) = lower(clean_name)
    order by r.updated_at desc, r.created_at desc, r.id
    limit 1;
  end if;

  if v_existing is null
     and (select count(*) from public.class_requests r where r.form_id = v_form.id) >= 300
  then
    return jsonb_build_object('ok', false, 'reason', 'form_full');
  end if;

  if clean_email is not null then
    -- Sent with an email (older page): same as before.
    insert into public.class_requests (form_id, instructor_id, name, email, wanted_per_week, notes)
    values (v_form.id, v_instructor, clean_name, clean_email, p_wanted_per_week, clean_notes)
    on conflict on constraint class_requests_form_email_key
    do update set
      name = excluded.name,
      wanted_per_week = excluded.wanted_per_week,
      notes = excluded.notes,
      instructor_id = coalesce(excluded.instructor_id, public.class_requests.instructor_id)
    returning id, (xmax = 0) into v_id, v_inserted;
  elsif v_existing is not null then
    update public.class_requests r
    set name = clean_name,
        wanted_per_week = p_wanted_per_week,
        notes = clean_notes,
        instructor_id = coalesce(v_instructor, r.instructor_id)
    where r.id = v_existing
    returning r.id into v_id;
    v_inserted := false;
  else
    insert into public.class_requests (form_id, instructor_id, name, email, wanted_per_week, notes)
    values (v_form.id, v_instructor, clean_name, null, p_wanted_per_week, clean_notes)
    returning id into v_id;
    v_inserted := true;
  end if;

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
-- 4. Admin: what the rule reads from class_history, for the browser.
-- One row per distinct (instructor name, class type, classroom) in all of
-- class_history, the instructors cell split on commas and each name
-- trimmed (as get_class_history_stats splits it). Names, class types and
-- rooms are as written; the browser matches them through nameKey().
-- Returns jsonb [{instructor, class_type, classroom, sessions}].
-- ---------------------------------------------------------------------------
create or replace function public.get_instructor_history_rooms()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, app_private, pg_temp
as $$
declare
  v_rows jsonb;
begin
  if not (select app_private.has_module('spaces')) then
    raise exception 'Spaces module access required.' using errcode = '42501';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
      'instructor', t.instructor,
      'class_type', t.class_type,
      'classroom', t.classroom,
      'sessions', t.sessions
    ) order by t.instructor, t.class_type, t.classroom), '[]'::jsonb)
    into v_rows
  from (
    select btrim(n.x) as instructor,
           btrim(h.class_type) as class_type,
           btrim(h.classroom) as classroom,
           count(*) as sessions
    from public.class_history h
    cross join lateral unnest(string_to_array(h.instructors, ',')) as n(x)
    where btrim(n.x) <> ''
    group by btrim(n.x), btrim(h.class_type), btrim(h.classroom)
  ) t;

  return v_rows;
end;
$$;

revoke all on function public.get_instructor_history_rooms() from public, anon;
grant execute on function public.get_instructor_history_rooms() to authenticated, service_role;

notify pgrst, 'reload schema';
