-- LSP Posadas (Sat Dec 19 2026): volunteer check-in at the door, shown on
-- /checkin above the shift check-in (src/components/PosadaVolunteerCheckIn.svelte).
--
-- Temporary and self-contained. It does NOT touch shifts / shift_registrations
-- (no volunteer hours are counted, no emails fire). The roster (from the team's
-- Google Form) is loaded with a one-off insert that is NOT kept in the repo:
-- the repo is public and volunteer names stay in the database only.
--
-- Access: RLS on, zero grants and zero policies for anon/authenticated, so the
-- table is unreachable through the Data API. The page reaches it only through
-- the SECURITY DEFINER functions below (fixed search_path), which return the
-- display form of a name ("First L."), never the full name.
-- Every function stops answering after 6 am Chicago on Dec 20 2026.
--
-- Teardown when no longer wanted:
--   drop function public.posada_vol_list(), public.posada_vol_check_in(uuid),
--     public.posada_vol_undo(uuid), public.posada_vol_add_walk_in(text, integer[]),
--     public.posada_vol_open(), public.posada_vol_display_name(text);
--   drop table public.posada_volunteer_checkins;

create table public.posada_volunteer_checkins (
  id uuid primary key default gen_random_uuid(),
  full_name text not null
    check (char_length(full_name) between 1 and 80),
  -- Start hour (24 h, Chicago) of each one-hour shift: 17 = 5 to 6 pm ... 21 = 9 to 10 pm.
  hours smallint[] not null
    check (cardinality(hours) between 1 and 5 and hours <@ array[17, 18, 19, 20, 21]::smallint[]),
  spanish boolean not null default false,
  loteria boolean not null default false,
  walk_in boolean not null default false,
  checked_in_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.posada_volunteer_checkins enable row level security;
revoke all on table public.posada_volunteer_checkins from anon, authenticated;
grant all on table public.posada_volunteer_checkins to service_role;

-- Helpers (not callable through the API).
create function public.posada_vol_open()
returns boolean
language sql
stable
set search_path = public, pg_temp
as $$
  select now() < timestamptz '2026-12-20 06:00:00-06';
$$;

create function public.posada_vol_display_name(p_name text)
returns text
language sql
immutable
set search_path = public, pg_temp
as $$
  -- "Maria de la Cruz" -> "Maria C."; one word stays as is.
  with parts as (
    select regexp_split_to_array(btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g')), ' ') as w
  )
  select case
    when cardinality(w) <= 1 then w[1]
    else w[1] || ' ' || upper(left(w[cardinality(w)], 1)) || '.'
  end
  from parts;
$$;

revoke all on function public.posada_vol_open() from public, anon, authenticated;
revoke all on function public.posada_vol_display_name(text) from public, anon, authenticated;

-- Read: the roster in display form.
create function public.posada_vol_list()
returns table (
  id uuid,
  display_name text,
  hours smallint[],
  spanish boolean,
  loteria boolean,
  walk_in boolean,
  checked_in_at timestamptz
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select v.id, public.posada_vol_display_name(v.full_name), v.hours,
         v.spanish, v.loteria, v.walk_in, v.checked_in_at
  from public.posada_volunteer_checkins v
  where public.posada_vol_open()
  order by v.created_at;
$$;

-- Check in (keeps the first arrival time if tapped twice).
create function public.posada_vol_check_in(p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_at timestamptz;
begin
  if not public.posada_vol_open() then
    return jsonb_build_object('ok', false, 'error', 'closed');
  end if;
  update public.posada_volunteer_checkins
     set checked_in_at = coalesce(checked_in_at, now())
   where id = p_id
  returning checked_in_at into v_at;
  if v_at is null then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  return jsonb_build_object('ok', true, 'checked_in_at', v_at);
end;
$$;

-- Undo a check-in.
create function public.posada_vol_undo(p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_found uuid;
begin
  if not public.posada_vol_open() then
    return jsonb_build_object('ok', false, 'error', 'closed');
  end if;
  update public.posada_volunteer_checkins
     set checked_in_at = null
   where id = p_id
  returning id into v_found;
  if v_found is null then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  return jsonb_build_object('ok', true);
end;
$$;

-- Add a walk-in volunteer, checked in on arrival.
create function public.posada_vol_add_walk_in(p_name text, p_hours integer[])
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_name text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  v_hours smallint[];
  v_id uuid;
  v_at timestamptz;
begin
  if not public.posada_vol_open() then
    return jsonb_build_object('ok', false, 'error', 'closed');
  end if;
  if char_length(v_name) < 1 then
    return jsonb_build_object('ok', false, 'error', 'name_required');
  end if;
  if char_length(v_name) > 60 then
    return jsonb_build_object('ok', false, 'error', 'name_too_long');
  end if;
  select array_agg(distinct h::smallint order by h::smallint) into v_hours
    from unnest(coalesce(p_hours, '{}'::integer[])) h
   where h between 17 and 21;
  if v_hours is null or cardinality(v_hours) = 0
     or cardinality(coalesce(p_hours, '{}'::integer[])) > 5 then
    return jsonb_build_object('ok', false, 'error', 'hours_required');
  end if;
  if (select count(*) from public.posada_volunteer_checkins where walk_in) >= 40 then
    return jsonb_build_object('ok', false, 'error', 'too_many');
  end if;
  insert into public.posada_volunteer_checkins (full_name, hours, walk_in, checked_in_at)
  values (v_name, v_hours, true, now())
  returning id, checked_in_at into v_id, v_at;
  return jsonb_build_object('ok', true, 'id', v_id,
    'display_name', public.posada_vol_display_name(v_name),
    'hours', v_hours, 'checked_in_at', v_at);
end;
$$;

revoke all on function public.posada_vol_list() from public;
revoke all on function public.posada_vol_check_in(uuid) from public;
revoke all on function public.posada_vol_undo(uuid) from public;
revoke all on function public.posada_vol_add_walk_in(text, integer[]) from public;
grant execute on function public.posada_vol_list() to anon, authenticated, service_role;
grant execute on function public.posada_vol_check_in(uuid) to anon, authenticated, service_role;
grant execute on function public.posada_vol_undo(uuid) to anon, authenticated, service_role;
grant execute on function public.posada_vol_add_walk_in(text, integer[]) to anon, authenticated, service_role;
