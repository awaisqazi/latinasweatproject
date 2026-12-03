-- Class requests without an email (December 2026).
--
-- The request form at /scheduleinterest no longer asks for an email: the
-- studio already has every instructor's email in MarianaTek. A person is now
-- known by their roster pick (p_instructor_id) or, when they are not on the
-- list, by the name they typed.
--
-- Builds on 20261204120000_class_requests.sql. Relaxing only:
--   1. class_requests.email may be null. The column, its check and the
--      unique (form_id, email) constraint stay; a null email passes both.
--   2. submit_class_request keeps its signature and answers, but p_email is
--      optional. A call that sends a valid email (the page deployed before
--      this one) still works and still replaces by email.
--
-- Nothing here changes or deletes existing rows. Safe to run twice.

-- ---------------------------------------------------------------------------
-- 1. Answers: one per person per form. A person is the roster person the
-- answer is linked to, or (no roster person) the typed name. Answers sent
-- with an email (older page) are still kept unique per (form_id, email).
-- ---------------------------------------------------------------------------
alter table public.class_requests alter column email drop not null;

-- ---------------------------------------------------------------------------
-- 2. Public: send (or replace) an answer.
-- p_slot_ids is the ranking, most wanted first. Duplicates keep their first
-- place; slots the form does not offer (or that are no longer active) are
-- dropped.
-- p_email is optional: null or empty means no email (stored as null). A
-- non-empty email must be valid, or the call answers invalid_input.
-- Roster link: p_instructor_id when it is an active roster person, else
-- (only when an email was sent) the roster person with that email, else the
-- one with that name (trimmed, inner spaces collapsed, any case), else none.
-- The answer this call replaces:
--   with an email     the answer on this form with that email;
--   without an email  the roster person's most recently updated answer on
--                     this form, or (no roster person) the answer on this
--                     form with no roster person and the same name (trimmed,
--                     inner spaces collapsed, any case).
-- A replaced answer gets the new name, wanted, notes and every pick; a link
-- set earlier is kept when the new answer matches nobody, and a stored email
-- is left as it is.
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

  if p_instructor_id is not null then
    select i.id into v_instructor
    from public.studio_instructors i
    where i.id = p_instructor_id and i.status = 'active';
  end if;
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
    -- Sent with an email (older page): same as before this migration.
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

notify pgrst, 'reload schema';
