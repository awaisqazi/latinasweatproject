-- Instructor superlatives (/superlatives and /admin#superlatives, Dec 29 2026).
--
-- Instructors nominate each other for the team bonding day. One ballot per
-- instructor. The superlatives themselves are copy, in src/data/superlatives.js;
-- the database stores only their keys.
--
-- Both ballot tables: RLS on, no grants, no policies. The only ways in are the
-- functions below.
--   Public (anon): superlatives_open_page   roster names and whether it is open
--                  superlatives_submit      send or replace one ballot
--   Dashboard:     superlatives_results, superlatives_set_open,
--                  superlatives_clear_ballot   (Sub Requests permission)
--
-- Who may change a ballot: the browser that sent it. It holds a random token and
-- only sha256(token) is stored. A second ballot under the same name from another
-- device is refused, and staff can clear the first one so that person can resend.
--
-- Results are totals. No function returns who picked whom.
--
-- Teardown, after the event:
--   drop function public.superlatives_open_page(), public.superlatives_submit(uuid, text, jsonb),
--     public.superlatives_results(), public.superlatives_set_open(boolean),
--     public.superlatives_clear_ballot(uuid);
--   drop table public.superlative_picks, public.superlative_ballots, public.superlative_settings;

create table public.superlative_settings (
  id smallint primary key default 1 check (id = 1),
  is_open boolean not null default true,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);
insert into public.superlative_settings default values;

create table public.superlative_ballots (
  nominator_id uuid primary key references public.studio_instructors (id) on delete cascade,
  token_hash bytea not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.superlative_picks (
  nominator_id uuid not null references public.superlative_ballots (nominator_id) on delete cascade,
  superlative text not null check (superlative ~ '^[a-z0-9-]{2,40}$'),
  nominee_id uuid not null references public.studio_instructors (id) on delete cascade,
  primary key (nominator_id, superlative)
);
create index superlative_picks_nominee_idx on public.superlative_picks (nominee_id);

alter table public.superlative_settings enable row level security;
alter table public.superlative_ballots enable row level security;
alter table public.superlative_picks enable row level security;
revoke all on table public.superlative_settings, public.superlative_ballots, public.superlative_picks
  from public, anon, authenticated;
grant all on table public.superlative_settings, public.superlative_ballots, public.superlative_picks
  to service_role;

-- Names only: the same names the public class schedule prints. Paused
-- instructors are still on the team; former ones are left out.
create function public.superlatives_open_page()
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'open', (select is_open from public.superlative_settings where id = 1),
    'people', coalesce((
      select jsonb_agg(jsonb_build_object('id', id, 'name', btrim(name)) order by lower(btrim(name)))
      from public.studio_instructors
      where status in ('active', 'paused')
    ), '[]'::jsonb)
  );
$$;

-- p_picks: {"<superlative key>": "<instructor id>", ...}. Replaces the whole ballot.
create function public.superlatives_submit(p_nominator uuid, p_token text, p_picks jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_hash bytea;
  v_saved bytea;
  v_count integer;
begin
  -- Locks the row so "stop nominations" and a ballot cannot cross.
  if (select is_open from public.superlative_settings where id = 1 for share) is not true then
    return jsonb_build_object('ok', false, 'reason', 'closed');
  end if;
  if coalesce(p_token, '') !~ '^[0-9a-f]{64}$'
     or p_picks is null or jsonb_typeof(p_picks) <> 'object' then
    return jsonb_build_object('ok', false, 'reason', 'invalid');
  end if;

  select count(*) into v_count from jsonb_object_keys(p_picks);
  if v_count < 1 or v_count > 40 then
    return jsonb_build_object('ok', false, 'reason', 'invalid');
  end if;

  if not exists (select 1 from public.studio_instructors
                 where id = p_nominator and status in ('active', 'paused')) then
    return jsonb_build_object('ok', false, 'reason', 'unknown-name');
  end if;
  -- Every key is well formed and every nominee is on the current roster.
  if exists (
    select 1 from jsonb_each_text(p_picks) p
    where p.key !~ '^[a-z0-9-]{2,40}$'
       or not exists (select 1 from public.studio_instructors i
                      where i.id::text = p.value and i.status in ('active', 'paused'))
  ) then
    return jsonb_build_object('ok', false, 'reason', 'invalid');
  end if;

  v_hash := extensions.digest(p_token, 'sha256');
  insert into public.superlative_ballots (nominator_id, token_hash)
  values (p_nominator, v_hash)
  on conflict (nominator_id) do update
    set updated_at = now()
    where superlative_ballots.token_hash = excluded.token_hash
  returning token_hash into v_saved;
  if v_saved is null then
    return jsonb_build_object('ok', false, 'reason', 'already-sent');
  end if;

  delete from public.superlative_picks where nominator_id = p_nominator;
  insert into public.superlative_picks (nominator_id, superlative, nominee_id)
  select p_nominator, p.key, p.value::uuid from jsonb_each_text(p_picks) p;

  return jsonb_build_object('ok', true, 'count', v_count);
end;
$$;

create function public.superlatives_results()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, app_private, pg_temp
as $$
begin
  if app_private.has_module('subs') is not true then
    raise exception 'You do not have access to the superlatives.' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'open', (select is_open from public.superlative_settings where id = 1),
    'people', coalesce((
      select jsonb_agg(jsonb_build_object('id', i.id, 'name', btrim(i.name), 'sent', b.updated_at)
                       order by lower(btrim(i.name)))
      from public.studio_instructors i
      left join public.superlative_ballots b on b.nominator_id = i.id
      where i.status in ('active', 'paused') or b.nominator_id is not null
    ), '[]'::jsonb),
    'totals', coalesce((
      select jsonb_agg(jsonb_build_object('superlative', t.superlative, 'name', t.name, 'count', t.n))
      from (
        select p.superlative, btrim(i.name) as name, count(*)::integer as n
        from public.superlative_picks p
        join public.studio_instructors i on i.id = p.nominee_id
        group by p.superlative, i.id, i.name
      ) t
    ), '[]'::jsonb)
  );
end;
$$;

create function public.superlatives_set_open(p_open boolean)
returns jsonb
language plpgsql
security definer
set search_path = public, app_private, pg_temp
as $$
begin
  if app_private.has_module('subs') is not true then
    raise exception 'You do not have access to the superlatives.' using errcode = '42501';
  end if;
  update public.superlative_settings
     set is_open = coalesce(p_open, is_open), updated_at = now(), updated_by = (select auth.uid())
   where id = 1;
  return jsonb_build_object('ok', true);
end;
$$;

create function public.superlatives_clear_ballot(p_nominator uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, app_private, pg_temp
as $$
begin
  if app_private.has_module('subs') is not true then
    raise exception 'You do not have access to the superlatives.' using errcode = '42501';
  end if;
  delete from public.superlative_ballots where nominator_id = p_nominator;
  return jsonb_build_object('ok', found);
end;
$$;

revoke all on function public.superlatives_open_page() from public, anon, authenticated;
revoke all on function public.superlatives_submit(uuid, text, jsonb) from public, anon, authenticated;
revoke all on function public.superlatives_results() from public, anon, authenticated;
revoke all on function public.superlatives_set_open(boolean) from public, anon, authenticated;
revoke all on function public.superlatives_clear_ballot(uuid) from public, anon, authenticated;

grant execute on function public.superlatives_open_page() to anon, authenticated;
grant execute on function public.superlatives_submit(uuid, text, jsonb) to anon, authenticated;
grant execute on function public.superlatives_results() to authenticated;
grant execute on function public.superlatives_set_open(boolean) to authenticated;
grant execute on function public.superlatives_clear_ballot(uuid) to authenticated;

notify pgrst, 'reload schema';
