-- LSP Posadas volunteer check-in, admin mode (Dec 19 2026).
--
-- A PIN-gated editor on /checkin: an admin can replace a volunteer's
-- stations, hours and check-in time. The PIN itself is NOT in this file or
-- anywhere in the repo: it is set with a one-off SQL that stores only a
-- bcrypt hash (extensions.crypt + gen_salt('bf')) in posada_vol_admin_pin.
-- The check happens only here in Postgres; the page sends the PIN with every
-- admin call.
--
-- Throttle: each wrong PIN is recorded in posada_vol_admin_attempts and costs
-- a short sleep; after 8 wrong PINs in 10 minutes every admin call answers
-- "throttled" until the window clears. Both tables: RLS on, no grants, no
-- policies (unreachable through the Data API).
-- Admin functions stop answering with the rest at 6 am Chicago, Dec 20 2026.
--
-- Teardown (in addition to the first migration's):
--   drop function public.posada_vol_admin_verify(text),
--     public.posada_vol_admin_update(text, uuid, jsonb, integer[], timestamptz),
--     public.posada_vol_admin_check(text);
--   drop table public.posada_vol_admin_attempts, public.posada_vol_admin_pin;

create table public.posada_vol_admin_pin (
  id smallint primary key default 1 check (id = 1),
  pin_hash text not null
);

create table public.posada_vol_admin_attempts (
  id bigint generated always as identity primary key,
  attempted_at timestamptz not null default now()
);
create index posada_vol_admin_attempts_at_idx on public.posada_vol_admin_attempts (attempted_at);

alter table public.posada_vol_admin_pin enable row level security;
alter table public.posada_vol_admin_attempts enable row level security;
revoke all on table public.posada_vol_admin_pin from anon, authenticated;
revoke all on table public.posada_vol_admin_attempts from anon, authenticated;
grant all on table public.posada_vol_admin_pin to service_role;
grant all on table public.posada_vol_admin_attempts to service_role;

-- 'ok' | 'bad_pin' | 'throttled' | 'closed'. Internal: not callable through the API.
create function public.posada_vol_admin_check(p_pin text)
returns text
language plpgsql
volatile
set search_path = public, extensions, pg_temp
as $$
declare
  v_hash text;
begin
  if not public.posada_vol_open() then
    return 'closed';
  end if;
  if (select count(*) from public.posada_vol_admin_attempts
       where attempted_at > now() - interval '10 minutes') >= 8 then
    return 'throttled';
  end if;
  select pin_hash into v_hash from public.posada_vol_admin_pin where id = 1;
  if v_hash is not null and p_pin is not null
     and char_length(p_pin) between 1 and 32
     and extensions.crypt(p_pin, v_hash) = v_hash then
    return 'ok';
  end if;
  insert into public.posada_vol_admin_attempts default values;
  perform pg_sleep(0.6);
  return 'bad_pin';
end;
$$;

revoke all on function public.posada_vol_admin_check(text) from public, anon, authenticated;

create function public.posada_vol_admin_verify(p_pin text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_check text := public.posada_vol_admin_check(p_pin);
begin
  if v_check <> 'ok' then
    return jsonb_build_object('ok', false, 'error', v_check);
  end if;
  return jsonb_build_object('ok', true);
end;
$$;

-- Replace one volunteer's stations, hours and check-in time (null = not checked in).
create function public.posada_vol_admin_update(
  p_pin text,
  p_id uuid,
  p_stations jsonb,
  p_hours integer[],
  p_checked_in_at timestamptz
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_check text := public.posada_vol_admin_check(p_pin);
  v_stations jsonb := '[]'::jsonb;
  v_el jsonb;
  v_station text;
  v_time text;
  v_hours smallint[];
  v_row public.posada_volunteer_checkins;
begin
  if v_check <> 'ok' then
    return jsonb_build_object('ok', false, 'error', v_check);
  end if;

  if p_stations is null or jsonb_typeof(p_stations) <> 'array' then
    return jsonb_build_object('ok', false, 'error', 'bad_stations');
  end if;
  if jsonb_array_length(p_stations) > 4 then
    return jsonb_build_object('ok', false, 'error', 'too_many_stations');
  end if;
  for v_el in select value from jsonb_array_elements(p_stations) loop
    if jsonb_typeof(v_el) <> 'object'
       or jsonb_typeof(v_el -> 'station') <> 'string'
       or jsonb_typeof(v_el -> 'time') <> 'string' then
      return jsonb_build_object('ok', false, 'error', 'bad_stations');
    end if;
    v_station := btrim(regexp_replace(v_el ->> 'station', '\s+', ' ', 'g'));
    v_time := btrim(regexp_replace(v_el ->> 'time', '\s+', ' ', 'g'));
    if char_length(v_station) not between 1 and 40 then
      return jsonb_build_object('ok', false, 'error', 'bad_station_name');
    end if;
    if char_length(v_time) not between 1 and 30 then
      return jsonb_build_object('ok', false, 'error', 'bad_station_time');
    end if;
    v_stations := v_stations || jsonb_build_array(
      jsonb_build_object('station', v_station, 'time', v_time));
  end loop;

  if p_hours is null or cardinality(p_hours) not between 1 and 5
     or exists (select 1 from unnest(p_hours) h where h is null or h not between 17 and 21) then
    return jsonb_build_object('ok', false, 'error', 'bad_hours');
  end if;
  select array_agg(distinct h::smallint order by h::smallint) into v_hours from unnest(p_hours) h;

  if p_checked_in_at is not null
     and (p_checked_in_at < timestamptz '2026-12-19 12:00:00-06'
          or p_checked_in_at >= timestamptz '2026-12-20 06:00:00-06') then
    return jsonb_build_object('ok', false, 'error', 'bad_time');
  end if;

  update public.posada_volunteer_checkins
     set stations = v_stations, hours = v_hours, checked_in_at = p_checked_in_at
   where id = p_id
  returning * into v_row;
  if v_row.id is null then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  return jsonb_build_object('ok', true, 'row', jsonb_build_object(
    'id', v_row.id,
    'display_name', public.posada_vol_display_name(v_row.full_name),
    'hours', v_row.hours,
    'spanish', v_row.spanish,
    'loteria', v_row.loteria,
    'walk_in', v_row.walk_in,
    'checked_in_at', v_row.checked_in_at,
    'stations', v_row.stations));
end;
$$;

revoke all on function public.posada_vol_admin_verify(text) from public;
revoke all on function public.posada_vol_admin_update(text, uuid, jsonb, integer[], timestamptz) from public;
grant execute on function public.posada_vol_admin_verify(text) to anon, authenticated, service_role;
grant execute on function public.posada_vol_admin_update(text, uuid, jsonb, integer[], timestamptz) to anon, authenticated, service_role;
