-- Schedule builder: month-by-month class schedule plans for the new building.
--
-- The studio moved to its new building on 2026-11-16. Its two class rooms
-- are the La Villita Room (strength formats) and the Gage Park Room (flow
-- formats). This migration:
--   1. widens the room check constraints so 'La Villita Room' is allowed
--      while old rows that say 'Little Village Room' stay valid;
--   2. maps new event request locations to the La Villita Room;
--   3. adds schedule_plans (one per calendar month), class_formats,
--      studio_instructors and instructor_formats (who may teach what);
--   4. ties class_schedule_slots to a plan: a plan slot's effective window is
--      always its plan's month through the plan's ends_on (the day before the
--      next plan starts, open-ended for the latest plan);
--   5. closes out the old building's timetable on its last class day;
--   6. adds the plan RPCs (start, refill, delete), an add-only roster sync
--      from a MarianaTek upload, and a history stats RPC with a date floor.
--
-- Everything here is additive. Legacy slots keep their rows; they only get
-- an effective_until.

-- ---------------------------------------------------------------------------
-- 1. Room names: allow the new building's strength room.
-- ---------------------------------------------------------------------------
alter table public.class_schedule_slots
  drop constraint if exists class_schedule_slots_room_check;
alter table public.class_schedule_slots
  add constraint class_schedule_slots_room_check
  check (room in ('La Villita Room', 'Little Village Room', 'Gage Park Room', 'Cafe'));

alter table public.space_bookings
  drop constraint if exists space_bookings_space_check;
alter table public.space_bookings
  add constraint space_bookings_space_check
  check (space in ('La Villita Room', 'Little Village Room', 'Gage Park Room', 'Cafe'));

alter table public.slot_interest
  drop constraint if exists slot_interest_room_check;
alter table public.slot_interest
  add constraint slot_interest_room_check
  check (room in ('La Villita Room', 'Little Village Room', 'Gage Park Room', 'Cafe'));

-- ---------------------------------------------------------------------------
-- 2. Event request locations: "Little Village" on a new submission means the
-- new building's strength room, so every spelling lands on La Villita Room.
-- ---------------------------------------------------------------------------
create or replace function app_private.parse_event_request_rooms(p_location text)
returns table (rooms text[], other_location text)
language plpgsql
immutable
as $$
declare
  v_rooms text[] := '{}';
  v_other text[] := '{}';
  part text;
begin
  if coalesce(btrim(p_location), '') = '' then
    return query select '{}'::text[], null::text;
    return;
  end if;

  foreach part in array string_to_array(p_location, ',') loop
    part := btrim(part);
    if part = '' then
      continue;
    elsif lower(part) in ('little village room', 'little village', 'la villita room', 'la villita') then
      v_rooms := array_append(v_rooms, 'La Villita Room');
    elsif lower(part) in ('gage park room', 'gage park') then
      v_rooms := array_append(v_rooms, 'Gage Park Room');
    elsif lower(part) in ('cafe', 'café', 'studio kitchen', 'kitchen') then
      v_rooms := array_append(v_rooms, 'Cafe');
    else
      v_other := v_other || part;
    end if;
  end loop;

  return query select
    (select coalesce(array_agg(distinct r), '{}'::text[]) from unnest(v_rooms) r),
    nullif(array_to_string(v_other, ', '), '');
end;
$$;

-- ---------------------------------------------------------------------------
-- 3. Plans: one per calendar month.
-- ---------------------------------------------------------------------------
create table if not exists public.schedule_plans (
  id uuid primary key default gen_random_uuid(),
  month date not null unique check (month = date_trunc('month', month)::date),
  status text not null default 'draft' check (status in ('draft', 'final')),
  source text not null default 'blank' check (source in ('upload', 'copy', 'blank')),
  source_note text check (source_note is null or char_length(source_note) <= 300),
  -- Maintained only by the plan RPCs: the day before the next plan's month,
  -- null while this is the latest plan.
  ends_on date,
  notes text check (notes is null or char_length(notes) <= 2000),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists schedule_plans_created_by_idx
  on public.schedule_plans (created_by);

drop trigger if exists set_schedule_plans_updated_at on public.schedule_plans;
create trigger set_schedule_plans_updated_at
before update on public.schedule_plans
for each row execute function public.set_updated_at();

alter table public.schedule_plans enable row level security;
revoke all on table public.schedule_plans from anon, authenticated;
grant select on table public.schedule_plans to authenticated;
-- Plans are created and deleted only through the RPCs below, and month /
-- ends_on / source are theirs to maintain, so clients may only edit these.
grant update (status, notes) on table public.schedule_plans to authenticated;
grant all on table public.schedule_plans to service_role;

drop policy if exists "Spaces module can read plans" on public.schedule_plans;
create policy "Spaces module can read plans"
on public.schedule_plans for select to authenticated
using ((select app_private.has_module('spaces')));

drop policy if exists "Spaces module can insert plans" on public.schedule_plans;
create policy "Spaces module can insert plans"
on public.schedule_plans for insert to authenticated
with check ((select app_private.has_module('spaces')));

drop policy if exists "Spaces module can update plans" on public.schedule_plans;
create policy "Spaces module can update plans"
on public.schedule_plans for update to authenticated
using ((select app_private.has_module('spaces')))
with check ((select app_private.has_module('spaces')));

drop policy if exists "Spaces module can delete plans" on public.schedule_plans;
create policy "Spaces module can delete plans"
on public.schedule_plans for delete to authenticated
using ((select app_private.has_module('spaces')));

-- ---------------------------------------------------------------------------
-- Class formats: each belongs to one class room.
-- ---------------------------------------------------------------------------
create table if not exists public.class_formats (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  short_name text check (short_name is null or char_length(btrim(short_name)) between 1 and 40),
  room text not null check (room in ('La Villita Room', 'Gage Park Room')),
  duration_minutes integer not null default 60 check (duration_minutes between 15 and 480),
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists class_formats_name_key
  on public.class_formats (lower(btrim(name)));

drop trigger if exists set_class_formats_updated_at on public.class_formats;
create trigger set_class_formats_updated_at
before update on public.class_formats
for each row execute function public.set_updated_at();

alter table public.class_formats enable row level security;
revoke all on table public.class_formats from anon, authenticated;
grant select, insert, update, delete on table public.class_formats to authenticated;
grant all on table public.class_formats to service_role;

drop policy if exists "Spaces module can read formats" on public.class_formats;
create policy "Spaces module can read formats"
on public.class_formats for select to authenticated
using ((select app_private.has_module('spaces')));

drop policy if exists "Spaces module can insert formats" on public.class_formats;
create policy "Spaces module can insert formats"
on public.class_formats for insert to authenticated
with check ((select app_private.has_module('spaces')));

drop policy if exists "Spaces module can update formats" on public.class_formats;
create policy "Spaces module can update formats"
on public.class_formats for update to authenticated
using ((select app_private.has_module('spaces')))
with check ((select app_private.has_module('spaces')));

drop policy if exists "Spaces module can delete formats" on public.class_formats;
create policy "Spaces module can delete formats"
on public.class_formats for delete to authenticated
using ((select app_private.has_module('spaces')));

-- ---------------------------------------------------------------------------
-- Instructors (the scheduling roster; names match MarianaTek's).
-- ---------------------------------------------------------------------------
create table if not exists public.studio_instructors (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  email text check (
    email is null
    or (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 254)
  ),
  phone text check (phone is null or char_length(phone) <= 40),
  status text not null default 'active' check (status in ('active', 'paused', 'former')),
  weekly_max integer check (weekly_max is null or weekly_max between 1 and 40),
  notes text check (notes is null or char_length(notes) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists studio_instructors_name_key
  on public.studio_instructors (lower(btrim(name)));

drop trigger if exists set_studio_instructors_updated_at on public.studio_instructors;
create trigger set_studio_instructors_updated_at
before update on public.studio_instructors
for each row execute function public.set_updated_at();

alter table public.studio_instructors enable row level security;
revoke all on table public.studio_instructors from anon, authenticated;
grant select, insert, update, delete on table public.studio_instructors to authenticated;
grant all on table public.studio_instructors to service_role;

drop policy if exists "Spaces module can read instructors" on public.studio_instructors;
create policy "Spaces module can read instructors"
on public.studio_instructors for select to authenticated
using ((select app_private.has_module('spaces')));

drop policy if exists "Spaces module can insert instructors" on public.studio_instructors;
create policy "Spaces module can insert instructors"
on public.studio_instructors for insert to authenticated
with check ((select app_private.has_module('spaces')));

drop policy if exists "Spaces module can update instructors" on public.studio_instructors;
create policy "Spaces module can update instructors"
on public.studio_instructors for update to authenticated
using ((select app_private.has_module('spaces')))
with check ((select app_private.has_module('spaces')));

drop policy if exists "Spaces module can delete instructors" on public.studio_instructors;
create policy "Spaces module can delete instructors"
on public.studio_instructors for delete to authenticated
using ((select app_private.has_module('spaces')));

-- ---------------------------------------------------------------------------
-- Eligibility: which formats each instructor is checked off to teach.
-- ---------------------------------------------------------------------------
create table if not exists public.instructor_formats (
  instructor_id uuid not null references public.studio_instructors(id) on delete cascade,
  format_id uuid not null references public.class_formats(id) on delete cascade,
  source text not null default 'manual' check (source in ('manual', 'upload')),
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  primary key (instructor_id, format_id)
);

create index if not exists instructor_formats_format_idx
  on public.instructor_formats (format_id);
create index if not exists instructor_formats_created_by_idx
  on public.instructor_formats (created_by);

alter table public.instructor_formats enable row level security;
revoke all on table public.instructor_formats from anon, authenticated;
grant select, insert, delete on table public.instructor_formats to authenticated;
grant all on table public.instructor_formats to service_role;

drop policy if exists "Spaces module can read eligibility" on public.instructor_formats;
create policy "Spaces module can read eligibility"
on public.instructor_formats for select to authenticated
using ((select app_private.has_module('spaces')));

drop policy if exists "Spaces module can insert eligibility" on public.instructor_formats;
create policy "Spaces module can insert eligibility"
on public.instructor_formats for insert to authenticated
with check ((select app_private.has_module('spaces')));

drop policy if exists "Spaces module can delete eligibility" on public.instructor_formats;
create policy "Spaces module can delete eligibility"
on public.instructor_formats for delete to authenticated
using ((select app_private.has_module('spaces')));

-- ---------------------------------------------------------------------------
-- 4. Slots belong to a plan. carried_* hold what the slot held in the
-- schedule the plan started from (null for slots added by hand later), so
-- the builder can show what changed and who held a slot last month.
-- ---------------------------------------------------------------------------
alter table public.class_schedule_slots
  add column if not exists plan_id uuid references public.schedule_plans(id) on delete cascade,
  add column if not exists carried_instructor text,
  add column if not exists carried_class_type text;

create index if not exists class_schedule_slots_plan_idx
  on public.class_schedule_slots (plan_id);

-- ---------------------------------------------------------------------------
-- 5. Close out the old building's timetable on its last class day
-- (2026-09-25). Shortening windows cannot create an overlap, so the overlap
-- trigger is paused for this one statement. No rows are deleted.
-- ---------------------------------------------------------------------------
alter table public.class_schedule_slots disable trigger prevent_class_slot_overlap;

update public.class_schedule_slots
set effective_until = date '2026-09-25'
where plan_id is null
  and effective_from <= date '2026-09-25'
  and (effective_until is null or effective_until > date '2026-09-25');

alter table public.class_schedule_slots enable trigger prevent_class_slot_overlap;

-- ---------------------------------------------------------------------------
-- 6. A plan slot's window is its plan's window, always. The trigger name
-- sorts before prevent_class_slot_overlap, so the overlap check sees the
-- final window (same-event triggers fire in name order).
-- ---------------------------------------------------------------------------
create or replace function app_private.apply_plan_window()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_month date;
  v_ends date;
begin
  if new.plan_id is null then
    return new;
  end if;

  select p.month, p.ends_on
    into v_month, v_ends
  from public.schedule_plans p
  where p.id = new.plan_id;

  if found then
    new.effective_from := v_month;
    new.effective_until := v_ends;
  end if;

  return new;
end;
$$;

drop trigger if exists apply_plan_window on public.class_schedule_slots;
create trigger apply_plan_window
before insert or update on public.class_schedule_slots
for each row execute function app_private.apply_plan_window();

-- ---------------------------------------------------------------------------
-- 7. Renames flow into plan slots (legacy slots keep their history).
-- Instructor cells may list several names ("A, B"); only the matching name
-- is replaced.
-- ---------------------------------------------------------------------------
create or replace function app_private.propagate_instructor_rename()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_old text := lower(btrim(old.name));
begin
  if old.name = new.name then
    return new;
  end if;

  update public.class_schedule_slots s
  set instructor = (
    select string_agg(
      case when lower(btrim(u.x)) = v_old then btrim(new.name) else btrim(u.x) end,
      ', ' order by u.ord)
    from unnest(string_to_array(s.instructor, ',')) with ordinality as u(x, ord)
  )
  where s.plan_id is not null
    and exists (
      select 1 from unnest(string_to_array(s.instructor, ',')) as e(x)
      where lower(btrim(e.x)) = v_old
    );

  update public.class_schedule_slots s
  set carried_instructor = (
    select string_agg(
      case when lower(btrim(u.x)) = v_old then btrim(new.name) else btrim(u.x) end,
      ', ' order by u.ord)
    from unnest(string_to_array(s.carried_instructor, ',')) with ordinality as u(x, ord)
  )
  where s.plan_id is not null
    and exists (
      select 1 from unnest(string_to_array(s.carried_instructor, ',')) as e(x)
      where lower(btrim(e.x)) = v_old
    );

  return new;
end;
$$;

drop trigger if exists propagate_instructor_rename on public.studio_instructors;
create trigger propagate_instructor_rename
after update of name on public.studio_instructors
for each row execute function app_private.propagate_instructor_rename();

create or replace function app_private.propagate_format_rename()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_old text := lower(btrim(old.name));
begin
  if old.name = new.name then
    return new;
  end if;

  update public.class_schedule_slots s
  set class_type = btrim(new.name)
  where s.plan_id is not null
    and lower(btrim(s.class_type)) = v_old;

  update public.class_schedule_slots s
  set carried_class_type = btrim(new.name)
  where s.plan_id is not null
    and lower(btrim(s.carried_class_type)) = v_old;

  return new;
end;
$$;

drop trigger if exists propagate_format_rename on public.class_formats;
create trigger propagate_format_rename
after update of name on public.class_formats
for each row execute function app_private.propagate_format_rename();

-- ---------------------------------------------------------------------------
-- 8. Plan RPCs.
-- ---------------------------------------------------------------------------

-- Shared filler for start/refill. Sources:
--   blank:  nothing;
--   copy:   the active slots of p_copy_from, or of the latest plan before
--           this plan's month;
--   upload: p_slots, a jsonb array of
--           {room, day_of_week, start_time 'HH:MM', duration_minutes?,
--            class_type, instructor?, notes?}.
-- Rows that collide or fail a check are reported in `skipped` instead of
-- failing the whole call. Returns {slots, skipped}.
create or replace function app_private.fill_schedule_plan(
  p_plan_id uuid,
  p_source text,
  p_slots jsonb,
  p_copy_from uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, app_private, pg_temp
as $$
declare
  v_month date;
  v_from uuid;
  v_inserted integer := 0;
  v_skipped jsonb := '[]'::jsonb;
  v_room text;
  v_type text;
  v_instructor text;
  slot jsonb;
begin
  select month into v_month from public.schedule_plans where id = p_plan_id;
  if not found then
    raise exception 'That plan no longer exists.' using errcode = 'P0002';
  end if;

  if p_source = 'blank' then
    null;

  elsif p_source = 'copy' then
    if p_copy_from is not null then
      select id into v_from from public.schedule_plans where id = p_copy_from;
      if not found then
        raise exception 'The plan to copy from no longer exists.' using errcode = 'P0002';
      end if;
    else
      select id into v_from
      from public.schedule_plans
      where month < v_month
      order by month desc
      limit 1;
    end if;

    if v_from is null then
      raise exception 'There is no earlier plan to copy.' using errcode = 'P0002';
    end if;
    if v_from = p_plan_id then
      raise exception 'A plan cannot copy itself.' using errcode = '22023';
    end if;

    for slot in
      select to_jsonb(s.*)
      from public.class_schedule_slots s
      where s.plan_id = v_from and s.active
      order by s.room, s.day_of_week, s.start_time
    loop
      begin
        insert into public.class_schedule_slots
          (plan_id, day_of_week, start_time, duration_minutes, class_type,
           instructor, room, active, notes, carried_instructor, carried_class_type,
           effective_from, created_by)
        values (
          p_plan_id,
          (slot ->> 'day_of_week')::smallint,
          (slot ->> 'start_time')::time,
          (slot ->> 'duration_minutes')::integer,
          slot ->> 'class_type',
          slot ->> 'instructor',
          slot ->> 'room',
          true,
          slot ->> 'notes',
          slot ->> 'instructor',
          slot ->> 'class_type',
          v_month,
          (select auth.uid())
        );
        v_inserted := v_inserted + 1;
      exception
        when sqlstate '23P01' then
          v_skipped := v_skipped || jsonb_build_object(
            'room', slot ->> 'room',
            'day_of_week', (slot ->> 'day_of_week')::integer,
            'start_time', left(slot ->> 'start_time', 5),
            'class_type', slot ->> 'class_type',
            'reason', sqlerrm);
      end;
    end loop;

  elsif p_source = 'upload' then
    if p_slots is null or jsonb_typeof(p_slots) <> 'array' then
      raise exception 'The upload has no slots to add.' using errcode = '22023';
    end if;
    if jsonb_array_length(p_slots) > 400 then
      raise exception 'An upload can hold at most 400 slots.' using errcode = '22023';
    end if;

    for slot in select * from jsonb_array_elements(p_slots) loop
      v_room := btrim(coalesce(slot ->> 'room', ''));
      v_type := btrim(coalesce(slot ->> 'class_type', ''));
      v_instructor := nullif(btrim(coalesce(slot ->> 'instructor', '')), '');

      if v_room not in ('La Villita Room', 'Gage Park Room') then
        v_skipped := v_skipped || jsonb_build_object(
          'room', slot ->> 'room',
          'day_of_week', slot -> 'day_of_week',
          'start_time', slot ->> 'start_time',
          'class_type', slot ->> 'class_type',
          'reason', 'Not a class room');
        continue;
      end if;

      begin
        insert into public.class_schedule_slots
          (plan_id, day_of_week, start_time, duration_minutes, class_type,
           instructor, room, active, notes, carried_instructor, carried_class_type,
           effective_from, created_by)
        values (
          p_plan_id,
          (slot ->> 'day_of_week')::smallint,
          (slot ->> 'start_time')::time,
          coalesce((slot ->> 'duration_minutes')::integer, 60),
          v_type,
          v_instructor,
          v_room,
          true,
          nullif(btrim(coalesce(slot ->> 'notes', '')), ''),
          v_instructor,
          v_type,
          v_month,
          (select auth.uid())
        );
        v_inserted := v_inserted + 1;
      exception
        when sqlstate '23P01' then
          v_skipped := v_skipped || jsonb_build_object(
            'room', v_room,
            'day_of_week', slot -> 'day_of_week',
            'start_time', slot ->> 'start_time',
            'class_type', v_type,
            'reason', sqlerrm);
        when check_violation or not_null_violation then
          v_skipped := v_skipped || jsonb_build_object(
            'room', v_room,
            'day_of_week', slot -> 'day_of_week',
            'start_time', slot ->> 'start_time',
            'class_type', v_type,
            'reason', 'A value is missing or out of range');
        when invalid_text_representation or invalid_datetime_format
             or datetime_field_overflow or numeric_value_out_of_range then
          v_skipped := v_skipped || jsonb_build_object(
            'room', v_room,
            'day_of_week', slot -> 'day_of_week',
            'start_time', slot ->> 'start_time',
            'class_type', v_type,
            'reason', 'Could not read the day or time');
      end;
    end loop;

  else
    raise exception 'Pick upload, copy or blank as the plan source.' using errcode = '22023';
  end if;

  return jsonb_build_object('slots', v_inserted, 'skipped', v_skipped);
end;
$$;

revoke all on function app_private.fill_schedule_plan(uuid, text, jsonb, uuid) from public, anon, authenticated;

-- Start the plan for a month. The previous plan (the latest one before this
-- month) now ends the day before; this plan ends the day before the next
-- later plan, or stays open-ended when it is the latest.
create or replace function public.start_schedule_plan(
  p_month date,
  p_source text,
  p_source_note text default null,
  p_slots jsonb default null,
  p_copy_from uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, app_private, pg_temp
as $$
declare
  v_month date;
  v_ends date;
  v_prev uuid;
  v_plan uuid;
  v_fill jsonb;
begin
  if not (select app_private.has_module('spaces')) then
    raise exception 'Spaces module access required.' using errcode = '42501';
  end if;

  if p_month is null then
    raise exception 'Pick a month for the plan.' using errcode = '22023';
  end if;
  if p_source is null or p_source not in ('upload', 'copy', 'blank') then
    raise exception 'Pick upload, copy or blank as the plan source.' using errcode = '22023';
  end if;

  v_month := date_trunc('month', p_month)::date;

  -- One plan change at a time keeps the month windows consistent.
  perform pg_advisory_xact_lock(hashtext('public.schedule_plans'));

  if exists (select 1 from public.schedule_plans where month = v_month) then
    raise exception 'A plan for % already exists.', to_char(v_month, 'Mon YYYY')
      using errcode = '23505';
  end if;

  select (min(month) - 1) into v_ends
  from public.schedule_plans
  where month > v_month;

  insert into public.schedule_plans (month, status, source, source_note, ends_on, created_by)
  values (
    v_month, 'draft', p_source,
    nullif(btrim(coalesce(p_source_note, '')), ''),
    v_ends,
    (select auth.uid())
  )
  returning id into v_plan;

  -- Shorten the previous plan before this plan's slots go in.
  select id into v_prev
  from public.schedule_plans
  where month < v_month
  order by month desc
  limit 1;

  if v_prev is not null then
    update public.schedule_plans set ends_on = v_month - 1 where id = v_prev;
    update public.class_schedule_slots
    set effective_until = v_month - 1
    where plan_id = v_prev;
  end if;

  v_fill := app_private.fill_schedule_plan(v_plan, p_source, p_slots, p_copy_from);

  return jsonb_build_object(
    'plan_id', v_plan,
    'month', v_month,
    'slots', v_fill -> 'slots',
    'skipped', v_fill -> 'skipped'
  );
end;
$$;

revoke all on function public.start_schedule_plan(date, text, text, jsonb, uuid) from public, anon;
grant execute on function public.start_schedule_plan(date, text, text, jsonb, uuid)
  to authenticated, service_role;

-- Empty a plan and fill it again (a new upload, a fresh copy, or blank).
create or replace function public.refill_schedule_plan(
  p_plan_id uuid,
  p_source text,
  p_source_note text default null,
  p_slots jsonb default null,
  p_copy_from uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, app_private, pg_temp
as $$
declare
  v_month date;
  v_fill jsonb;
begin
  if not (select app_private.has_module('spaces')) then
    raise exception 'Spaces module access required.' using errcode = '42501';
  end if;

  if p_source is null or p_source not in ('upload', 'copy', 'blank') then
    raise exception 'Pick upload, copy or blank as the plan source.' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtext('public.schedule_plans'));

  select month into v_month from public.schedule_plans where id = p_plan_id for update;
  if not found then
    raise exception 'That plan no longer exists.' using errcode = 'P0002';
  end if;

  delete from public.class_schedule_slots where plan_id = p_plan_id;

  update public.schedule_plans
  set source = p_source,
      source_note = nullif(btrim(coalesce(p_source_note, '')), '')
  where id = p_plan_id;

  v_fill := app_private.fill_schedule_plan(p_plan_id, p_source, p_slots, p_copy_from);

  return jsonb_build_object(
    'plan_id', p_plan_id,
    'month', v_month,
    'slots', v_fill -> 'slots',
    'skipped', v_fill -> 'skipped'
  );
end;
$$;

revoke all on function public.refill_schedule_plan(uuid, text, text, jsonb, uuid) from public, anon;
grant execute on function public.refill_schedule_plan(uuid, text, text, jsonb, uuid)
  to authenticated, service_role;

-- Delete a plan (its slots cascade) and stretch the previous plan back over
-- the gap: it now runs until the next later plan, or stays open-ended.
create or replace function public.delete_schedule_plan(p_plan_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, app_private, pg_temp
as $$
declare
  v_month date;
  v_count integer;
  v_prev uuid;
  v_prev_month date;
  v_ends date;
begin
  if not (select app_private.has_module('spaces')) then
    raise exception 'Spaces module access required.' using errcode = '42501';
  end if;

  perform pg_advisory_xact_lock(hashtext('public.schedule_plans'));

  select month into v_month from public.schedule_plans where id = p_plan_id for update;
  if not found then
    raise exception 'That plan no longer exists.' using errcode = 'P0002';
  end if;

  select count(*) into v_count from public.class_schedule_slots where plan_id = p_plan_id;

  delete from public.schedule_plans where id = p_plan_id;

  select id, month into v_prev, v_prev_month
  from public.schedule_plans
  where month < v_month
  order by month desc
  limit 1;

  if v_prev is not null then
    select (min(month) - 1) into v_ends
    from public.schedule_plans
    where month > v_prev_month;

    update public.schedule_plans set ends_on = v_ends where id = v_prev;
    update public.class_schedule_slots
    set effective_until = v_ends
    where plan_id = v_prev;
  end if;

  return jsonb_build_object('deleted', true, 'slots', v_count);
end;
$$;

revoke all on function public.delete_schedule_plan(uuid) from public, anon;
grant execute on function public.delete_schedule_plan(uuid) to authenticated, service_role;

-- Add-only roster sync from an upload: new formats, new instructors and the
-- format checks the upload proves. Never updates or removes anything.
--   p_formats:     [{name, room, short_name?, duration_minutes?}]
--   p_instructors: [{name, formats: [format names]}]
create or replace function public.sync_schedule_roster(p_formats jsonb, p_instructors jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, app_private, pg_temp
as $$
declare
  f jsonb;
  i jsonb;
  fname text;
  v_name text;
  v_room text;
  v_instructor uuid;
  v_rows integer;
  v_formats_added integer := 0;
  v_instructors_added integer := 0;
  v_checks_added integer := 0;
begin
  if not (select app_private.has_module('spaces')) then
    raise exception 'Spaces module access required.' using errcode = '42501';
  end if;

  p_formats := coalesce(p_formats, '[]'::jsonb);
  p_instructors := coalesce(p_instructors, '[]'::jsonb);
  if jsonb_typeof(p_formats) <> 'array' or jsonb_typeof(p_instructors) <> 'array' then
    raise exception 'The roster must be two lists.' using errcode = '22023';
  end if;
  if jsonb_array_length(p_formats) > 200 then
    raise exception 'A roster sync can add at most 200 formats.' using errcode = '22023';
  end if;
  if jsonb_array_length(p_instructors) > 500 then
    raise exception 'A roster sync can add at most 500 instructors.' using errcode = '22023';
  end if;

  for f in select * from jsonb_array_elements(p_formats) loop
    v_name := btrim(coalesce(f ->> 'name', ''));
    v_room := btrim(coalesce(f ->> 'room', ''));
    if v_name = '' or char_length(v_name) > 120
       or v_room not in ('La Villita Room', 'Gage Park Room') then
      continue;
    end if;

    insert into public.class_formats (name, short_name, room, duration_minutes)
    select
      v_name,
      case
        when char_length(btrim(coalesce(f ->> 'short_name', ''))) between 1 and 40
          then btrim(f ->> 'short_name')
      end,
      v_room,
      case
        when (f ->> 'duration_minutes') ~ '^\d{1,3}$'
             and (f ->> 'duration_minutes')::integer between 15 and 480
          then (f ->> 'duration_minutes')::integer
        else 60
      end
    where not exists (
      select 1 from public.class_formats c where lower(btrim(c.name)) = lower(v_name)
    )
    on conflict do nothing;
    get diagnostics v_rows = row_count;
    v_formats_added := v_formats_added + v_rows;
  end loop;

  for i in select * from jsonb_array_elements(p_instructors) loop
    v_name := btrim(coalesce(i ->> 'name', ''));
    if v_name = '' or char_length(v_name) > 120 then
      continue;
    end if;

    insert into public.studio_instructors (name)
    select v_name
    where not exists (
      select 1 from public.studio_instructors s where lower(btrim(s.name)) = lower(v_name)
    )
    on conflict do nothing;
    get diagnostics v_rows = row_count;
    v_instructors_added := v_instructors_added + v_rows;

    select id into v_instructor
    from public.studio_instructors
    where lower(btrim(name)) = lower(v_name);

    if v_instructor is null or jsonb_typeof(i -> 'formats') is distinct from 'array' then
      continue;
    end if;

    for fname in select jsonb_array_elements_text(i -> 'formats') loop
      insert into public.instructor_formats (instructor_id, format_id, source, created_by)
      select v_instructor, c.id, 'upload', (select auth.uid())
      from public.class_formats c
      where lower(btrim(c.name)) = lower(btrim(fname))
      on conflict do nothing;
      get diagnostics v_rows = row_count;
      v_checks_added := v_checks_added + v_rows;
    end loop;
  end loop;

  return jsonb_build_object(
    'formats_added', v_formats_added,
    'instructors_added', v_instructors_added,
    'checks_added', v_checks_added
  );
end;
$$;

revoke all on function public.sync_schedule_roster(jsonb, jsonb) from public, anon;
grant execute on function public.sync_schedule_roster(jsonb, jsonb) to authenticated, service_role;

-- History insights with an optional date floor (the three stats views have
-- none, and the new building's numbers should not mix with the old one's).
-- Same aggregation rules as class_history_*_stats.
create or replace function public.get_class_history_stats(p_since date default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, app_private, pg_temp
as $$
declare
  v_slots jsonb;
  v_types jsonb;
  v_instructors jsonb;
  v_instructor_types jsonb;
begin
  if not (select app_private.has_module('spaces')) then
    raise exception 'Spaces module access required.' using errcode = '42501';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
      'classroom', t.classroom,
      'day_of_week', t.day_of_week,
      'start_time', to_char(t.start_time, 'HH24:MI:SS'),
      'sessions', t.sessions,
      'avg_utilization', t.avg_utilization,
      'avg_checked_in', t.avg_checked_in,
      'last_session', t.last_session
    ) order by t.classroom, t.day_of_week, t.start_time), '[]'::jsonb)
    into v_slots
  from (
    select classroom, day_of_week, start_time,
           count(*) as sessions,
           round(avg(utilization), 1) as avg_utilization,
           round(avg(checked_in), 1) as avg_checked_in,
           max(session_date) as last_session
    from public.class_history
    where p_since is null or session_date >= p_since
    group by classroom, day_of_week, start_time
  ) t;

  select coalesce(jsonb_agg(jsonb_build_object(
      'class_type', t.class_type,
      'sessions', t.sessions,
      'avg_utilization', t.avg_utilization,
      'avg_checked_in', t.avg_checked_in,
      'first_session', t.first_session,
      'last_session', t.last_session
    ) order by t.class_type), '[]'::jsonb)
    into v_types
  from (
    select class_type,
           count(*) as sessions,
           round(avg(utilization), 1) as avg_utilization,
           round(avg(checked_in), 1) as avg_checked_in,
           min(session_date) as first_session,
           max(session_date) as last_session
    from public.class_history
    where p_since is null or session_date >= p_since
    group by class_type
  ) t;

  select coalesce(jsonb_agg(jsonb_build_object(
      'instructor', t.instructor,
      'sessions', t.sessions,
      'avg_utilization', t.avg_utilization,
      'avg_checked_in', t.avg_checked_in,
      'class_types', t.class_types,
      'last_session', t.last_session
    ) order by t.instructor), '[]'::jsonb)
    into v_instructors
  from (
    select btrim(instructor_name) as instructor,
           count(*) as sessions,
           round(avg(h.utilization), 1) as avg_utilization,
           round(avg(h.checked_in), 1) as avg_checked_in,
           count(distinct h.class_type) as class_types,
           max(h.session_date) as last_session
    from public.class_history h,
      unnest(string_to_array(h.instructors, ',')) as instructor_name
    where btrim(instructor_name) <> ''
      and (p_since is null or h.session_date >= p_since)
    group by btrim(instructor_name)
  ) t;

  select coalesce(jsonb_agg(jsonb_build_object(
      'instructor', t.instructor,
      'class_type', t.class_type,
      'sessions', t.sessions,
      'avg_utilization', t.avg_utilization,
      'avg_checked_in', t.avg_checked_in,
      'last_session', t.last_session
    ) order by t.instructor, t.class_type), '[]'::jsonb)
    into v_instructor_types
  from (
    select btrim(instructor_name) as instructor,
           h.class_type,
           count(*) as sessions,
           round(avg(h.utilization), 1) as avg_utilization,
           round(avg(h.checked_in), 1) as avg_checked_in,
           max(h.session_date) as last_session
    from public.class_history h,
      unnest(string_to_array(h.instructors, ',')) as instructor_name
    where btrim(instructor_name) <> ''
      and (p_since is null or h.session_date >= p_since)
    group by btrim(instructor_name), h.class_type
  ) t;

  return jsonb_build_object(
    'slots', v_slots,
    'types', v_types,
    'instructors', v_instructors,
    'instructor_types', v_instructor_types
  );
end;
$$;

revoke all on function public.get_class_history_stats(date) from public, anon;
grant execute on function public.get_class_history_stats(date) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 9. The older period flow (copy_schedule_to_period) must never touch plan
-- slots: their windows belong to their plans. Unchanged otherwise.
-- ---------------------------------------------------------------------------
create or replace function public.copy_schedule_to_period(p_new_start date)
returns jsonb
language plpgsql
security definer
set search_path = public, app_private, pg_temp
as $$
declare
  copied integer := 0;
  closed integer := 0;
begin
  if not (select app_private.has_module('spaces')) then
    raise exception 'Spaces module access required.' using errcode = '42501';
  end if;

  if p_new_start is null or p_new_start <= current_date - 365 then
    raise exception 'Pick a valid start date for the new period.';
  end if;

  -- End the current run of every legacy slot that would still be live on
  -- the new start date, the day before the new period begins.
  with affected as (
    update public.class_schedule_slots
    set effective_until = p_new_start - 1
    where active
      and plan_id is null
      and effective_from < p_new_start
      and (effective_until is null or effective_until >= p_new_start)
    returning id, day_of_week, start_time, duration_minutes, class_type,
              instructor, room, notes
  ), inserted as (
    insert into public.class_schedule_slots
      (day_of_week, start_time, duration_minutes, class_type, instructor,
       room, active, effective_from, notes, plan_id)
    select day_of_week, start_time, duration_minutes, class_type, instructor,
           room, true, p_new_start,
           'Copied from previous period', null
    from affected
    returning id
  )
  select (select count(*) from inserted), (select count(*) from affected)
    into copied, closed;

  return jsonb_build_object('copied', copied, 'closed', closed);
end;
$$;

revoke all on function public.copy_schedule_to_period(date) from public, anon;
grant execute on function public.copy_schedule_to_period(date) to authenticated, service_role;

notify pgrst, 'reload schema';
