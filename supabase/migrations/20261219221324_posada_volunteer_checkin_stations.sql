-- LSP Posadas volunteer check-in, v2 (Dec 19 2026): each volunteer's station
-- placements from the team's run of show, shown on /checkin.
--
-- Additive: a `stations` column (JSON array of {"station": "...", "time": "..."})
-- and posada_vol_list() recreated to also return it. The column and the
-- function swap ship in this one migration, so the live page never sees a
-- half-changed list. Placement data is loaded with a one-off update that is
-- NOT kept in the repo (volunteer names stay in the database only).
-- Signature of posada_vol_list() is unchanged (no arguments), so the teardown
-- SQL in 20261219215422_posada_volunteer_checkin.sql still applies.

alter table public.posada_volunteer_checkins
  add column stations jsonb not null default '[]'::jsonb
  constraint posada_volunteer_checkins_stations_is_array
    check (jsonb_typeof(stations) = 'array');

drop function public.posada_vol_list();

create function public.posada_vol_list()
returns table (
  id uuid,
  display_name text,
  hours smallint[],
  spanish boolean,
  loteria boolean,
  walk_in boolean,
  checked_in_at timestamptz,
  stations jsonb
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select v.id, public.posada_vol_display_name(v.full_name), v.hours,
         v.spanish, v.loteria, v.walk_in, v.checked_in_at, v.stations
  from public.posada_volunteer_checkins v
  where public.posada_vol_open()
  order by v.created_at;
$$;

revoke all on function public.posada_vol_list() from public;
grant execute on function public.posada_vol_list() to anon, authenticated, service_role;
