-- Grant folders and key dates.
--
--   public.fundraising_grant_folders  one row per grant that has, or is
--                                     waiting for, a shared Drive folder
--   public.fundraising_dates          dated deadlines and events, for a grant
--                                     or for fundraising in general
--
-- How it runs: moving a grant to Viable (or straight to Drafted) adds a
-- 'requested' row here. A Google Apps Script running as the shared account
-- asks the grants-sync edge function for work every few minutes, makes the
-- folder from the team's templates, reports the links back, and keeps one
-- Google Calendar in step with these dates and the open checklist steps.
-- Code: scripts/google/grant-folders/ and supabase/functions/grants-sync/.
--
-- Access: dashboard users with the fundraising module read both tables, edit
-- dates, and ask for a folder through request_grant_folder(). Only the
-- service role (the edge function) writes folder links. anon sees nothing.
--
-- Additive only: two tables, two triggers on fundraising_prospects, functions.
-- It makes no folder by itself: grants that are already Viable get a row only
-- when someone asks for one.

-- ── Folders ──────────────────────────────────────────────
-- A separate table, so writing a link never changes the grant's updated_at
-- (the drawer uses it to notice two people editing at once).

create table if not exists public.fundraising_grant_folders (
  prospect_id uuid primary key references public.fundraising_prospects(id) on delete cascade,
  status text not null default 'requested'
    check (status in ('requested', 'ready', 'error')),
  folder_url text,
  files jsonb not null default '[]'::jsonb check (jsonb_typeof(files) = 'array'),
  error text,
  attempts integer not null default 0 check (attempts >= 0),
  requested_by uuid references public.profiles(id) on delete set null,
  requested_at timestamptz not null default now(),
  ready_at timestamptz,
  constraint fundraising_grant_folders_url_google
    check (folder_url is null or folder_url ~ '^https://drive\.google\.com/[^[:space:]]+$'),
  constraint fundraising_grant_folders_ready_has_url
    check (status <> 'ready' or folder_url is not null)
);

create index if not exists fundraising_grant_folders_requested_by_idx
  on public.fundraising_grant_folders (requested_by);

-- ── Dates ────────────────────────────────────────────────

create table if not exists public.fundraising_dates (
  id uuid primary key default gen_random_uuid(),
  prospect_id uuid references public.fundraising_prospects(id) on delete cascade,
  happens_on date not null,
  label text not null check (char_length(btrim(label)) between 1 and 200),
  kind text not null default 'deadline'
    check (kind in ('deadline', 'opens', 'session', 'decision', 'report', 'event', 'team')),
  certainty text not null default 'confirmed'
    check (certainty in ('confirmed', 'expected')),
  notes text check (notes is null or char_length(notes) <= 2000),
  source_url text
    check (source_url is null or source_url ~* '^https://[^[:space:]]+$'),
  done boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists fundraising_dates_once_uidx
  on public.fundraising_dates (prospect_id, happens_on, lower(btrim(label))) nulls not distinct;
create index if not exists fundraising_dates_day_idx on public.fundraising_dates (happens_on);
create index if not exists fundraising_dates_created_by_idx on public.fundraising_dates (created_by);
create index if not exists fundraising_dates_updated_by_idx on public.fundraising_dates (updated_by);

create or replace function app_private.fundraising_dates_stamp()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $fn$
declare
  v_uid uuid := (select auth.uid());
begin
  new.label := btrim(new.label);
  if tg_op = 'INSERT' then
    if v_uid is not null then
      new.created_by := v_uid;
      new.updated_by := v_uid;
    end if;
  else
    -- A deleted profile clears created_by through its foreign key.
    if pg_trigger_depth() <= 1 then
      new.created_by := old.created_by;
    end if;
    new.created_at := old.created_at;
    if v_uid is not null then
      new.updated_by := v_uid;
    end if;
  end if;
  return new;
end;
$fn$;

revoke all on function app_private.fundraising_dates_stamp() from public;

drop trigger if exists fundraising_dates_stamp on public.fundraising_dates;
create trigger fundraising_dates_stamp
before insert or update on public.fundraising_dates
for each row execute function app_private.fundraising_dates_stamp();

drop trigger if exists set_fundraising_dates_updated_at on public.fundraising_dates;
create trigger set_fundraising_dates_updated_at
before update on public.fundraising_dates
for each row execute function public.set_updated_at();

-- ── Grants + RLS ─────────────────────────────────────────

alter table public.fundraising_grant_folders enable row level security;
alter table public.fundraising_dates enable row level security;

revoke all on table public.fundraising_grant_folders from anon, authenticated;
grant select on table public.fundraising_grant_folders to authenticated;
grant all on table public.fundraising_grant_folders to service_role;

revoke all on table public.fundraising_dates from anon, authenticated;
grant select, insert, update, delete on table public.fundraising_dates to authenticated;
grant all on table public.fundraising_dates to service_role;

drop policy if exists "Fundraising module can read grant folders" on public.fundraising_grant_folders;
create policy "Fundraising module can read grant folders"
on public.fundraising_grant_folders for select to authenticated
using ((select app_private.has_module('fundraising')));

drop policy if exists "Fundraising module can read dates" on public.fundraising_dates;
create policy "Fundraising module can read dates"
on public.fundraising_dates for select to authenticated
using ((select app_private.has_module('fundraising')));

drop policy if exists "Fundraising module can add dates" on public.fundraising_dates;
create policy "Fundraising module can add dates"
on public.fundraising_dates for insert to authenticated
with check ((select app_private.has_module('fundraising')));

drop policy if exists "Fundraising module can edit dates" on public.fundraising_dates;
create policy "Fundraising module can edit dates"
on public.fundraising_dates for update to authenticated
using ((select app_private.has_module('fundraising')))
with check ((select app_private.has_module('fundraising')));

drop policy if exists "Fundraising module can delete dates" on public.fundraising_dates;
create policy "Fundraising module can delete dates"
on public.fundraising_dates for delete to authenticated
using ((select app_private.has_module('fundraising')));

-- ── A checklist for every Viable grant ────────────────────
-- A grant that turns Viable with fewer than five steps gets the standard ones,
-- counted back from its next deadline (squeezed when the deadline is close).
-- "Due Jan 8, 2027." at the start of a detail is how the dashboard, the shared
-- checklist and the calendar all read a step's date.

create or replace function app_private.standard_grant_steps(p_deadline date, p_today date)
returns jsonb
language sql
immutable
set search_path = pg_temp
as $fn$
  select jsonb_agg(jsonb_build_object(
    'step', s.step,
    'detail', coalesce('Due ' || to_char(
      p_deadline - ceil(s.days_before * least(1, greatest(p_deadline - p_today, 0) / 47.0))::integer,
      'FMMon FMDD, YYYY') || '. ', '') || s.detail,
    'done', false, 'done_at', null) order by s.n)
  from (values
    (1, 42, 'Decide go or no-go', 'Read the guidelines from start to finish and confirm every eligibility rule. Name one owner and one reviewer. Done when the decision is logged on the grant.'),
    (2, 38, 'Ask the program contact one question', 'A short email or call before a first application. Done when the answer is in the contact log.'),
    (3, 35, 'Open the portal and copy every question', 'Create or find the account under the shared email. Paste each question and its length limit into the application draft.'),
    (4, 28, 'Write the first draft', 'Start from the text already in the application draft and answer the funder''s own questions. Mark any missing number instead of guessing it.'),
    (5, 24, 'Build the request budget', 'Fill in the Budget tab and check that it matches the story in the draft.'),
    (6, 21, 'Collect the attachments', 'Copy each required file into the Attachments folder and tick it in the Attachments tab.'),
    (7, 14, 'Second reader reviews', 'Someone who did not write it reads it against the guidelines.'),
    (8, 9, 'Executive Director approves', 'Done when she approves the text, the budget and the amount in writing.'),
    (9, 5, 'Submit and save the confirmation', 'Submit five days early. Save the confirmation and the final text in the Final as submitted folder, and move the grant to Submitted.'),
    (10, 0, 'Put the decision and report dates on the calendar', 'Add them under Key dates on the grant, so they reach the shared calendar.')
  ) as s(n, days_before, step, detail);
$fn$;

revoke all on function app_private.standard_grant_steps(date, date) from public;

create or replace function app_private.fill_grant_steps()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare
  v_plan jsonb := case when jsonb_typeof(new.engagement_plan) = 'array' then new.engagement_plan else '[]'::jsonb end;
  v_today date := (now() at time zone 'America/Chicago')::date;
  v_deadline date;
begin
  if new.stage = 'Viable'
     and (tg_op = 'INSERT' or new.stage is distinct from old.stage)
     and jsonb_array_length(v_plan) < 5 then
    select min(d.happens_on) into v_deadline
    from public.fundraising_dates d
    where d.prospect_id = new.id and d.kind = 'deadline' and not d.done and d.happens_on > v_today;

    new.engagement_plan := v_plan || coalesce((
      select jsonb_agg(s.value order by s.ordinality)
      from jsonb_array_elements(app_private.standard_grant_steps(v_deadline, v_today)) with ordinality as s(value, ordinality)
      where not exists (
        select 1 from jsonb_array_elements(v_plan) as p(value)
        where lower(p.value ->> 'step') = lower(s.value ->> 'step'))
    ), '[]'::jsonb);
  end if;
  return new;
end;
$fn$;

revoke all on function app_private.fill_grant_steps() from public;

drop trigger if exists fill_grant_steps on public.fundraising_prospects;
create trigger fill_grant_steps
before insert or update of stage on public.fundraising_prospects
for each row execute function app_private.fill_grant_steps();

-- ── Asking for a folder ──────────────────────────────────

create or replace function app_private.request_folder_when_viable()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
begin
  if new.stage in ('Viable', 'Drafted')
     and (tg_op = 'INSERT' or new.stage is distinct from old.stage) then
    insert into public.fundraising_grant_folders (prospect_id, requested_by)
    values (new.id, (select auth.uid()))
    on conflict (prospect_id) do nothing;
  end if;
  return null;
end;
$fn$;

revoke all on function app_private.request_folder_when_viable() from public;

drop trigger if exists request_folder_when_viable on public.fundraising_prospects;
create trigger request_folder_when_viable
after insert or update of stage on public.fundraising_prospects
for each row execute function app_private.request_folder_when_viable();

-- The button in the drawer: a folder for a grant in any phase, or another try
-- after an error. A folder that is ready is left alone.
create or replace function public.request_grant_folder(p_prospect uuid)
returns public.fundraising_grant_folders
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare
  v_row public.fundraising_grant_folders;
begin
  if not (select app_private.has_module('fundraising')) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;

  insert into public.fundraising_grant_folders as f (prospect_id, requested_by)
  values (p_prospect, (select auth.uid()))
  on conflict (prospect_id) do update
    set status = 'requested', error = null, attempts = 0,
        requested_at = now(), requested_by = excluded.requested_by
    where f.status = 'error';

  select * into v_row from public.fundraising_grant_folders where prospect_id = p_prospect;
  return v_row;
end;
$fn$;

revoke all on function public.request_grant_folder(uuid) from public, anon;
grant execute on function public.request_grant_folder(uuid) to authenticated;

-- Where the calendar and the main folder are, for the links in the dashboard.
create or replace function public.grant_workspace_links()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $fn$
begin
  if not (select app_private.has_module('fundraising')) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'calendar_id', (select value from app_private.settings where key = 'grants_calendar_id'),
    'folder_url', (select value from app_private.settings where key = 'grants_root_folder_url')
  );
end;
$fn$;

revoke all on function public.grant_workspace_links() from public, anon;
grant execute on function public.grant_workspace_links() to authenticated;

-- ── For the edge function only (service role) ────────────

-- Which Google account and which script may connect. Neither is a secret:
-- the edge function checks a token signed by Google against them.
create or replace function public.grant_sync_config()
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $fn$
  select jsonb_build_object(
    'email', (select value from app_private.settings where key = 'grants_sync_email'),
    'audience', (select value from app_private.settings where key = 'grants_sync_audience')
  );
$fn$;

-- Everything the script needs in one read. Declined grants are left out.
create or replace function public.grant_sync_feed()
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $fn$
  select jsonb_build_object(
    'prospects', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.id, 'name', p.name, 'kind', p.kind, 'stage', p.stage,
        'website', p.website, 'geography', p.geography, 'focus_areas', p.focus_areas,
        'typical_grant_range', p.typical_grant_range, 'suggested_ask', p.suggested_ask,
        'ask_amount', p.ask_amount, 'application_process', p.application_process,
        'deadlines', p.deadlines, 'contact_info', p.contact_info, 'key_people', p.key_people,
        'recent_relevant_giving', p.recent_relevant_giving, 'fit_rationale', p.fit_rationale,
        'next_action', p.next_action, 'next_action_date', p.next_action_date,
        'plan', case when jsonb_typeof(p.engagement_plan) = 'array' then p.engagement_plan else '[]'::jsonb end,
        'owner', coalesce(nullif(btrim(o.full_name), ''), o.email),
        'folder', case when f.prospect_id is null then null else jsonb_build_object(
          'status', f.status, 'url', f.folder_url, 'files', f.files, 'attempts', f.attempts) end
      ) order by p.name)
      from public.fundraising_prospects p
      left join public.profiles o on o.id = p.owner_id
      left join public.fundraising_grant_folders f on f.prospect_id = p.id
      where p.stage <> 'Declined'
        and (f.prospect_id is not null or p.stage <> 'Prospecting')
    ), '[]'::jsonb),
    'dates', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', d.id, 'prospect_id', d.prospect_id, 'funder', p.name,
        'happens_on', d.happens_on, 'label', d.label, 'kind', d.kind,
        'certainty', d.certainty, 'notes', d.notes, 'source_url', d.source_url, 'done', d.done
      ) order by d.happens_on, d.label)
      from public.fundraising_dates d
      left join public.fundraising_prospects p on p.id = d.prospect_id
      where p.id is null or p.stage <> 'Declined'
    ), '[]'::jsonb),
    'documents', coalesce((
      select jsonb_agg(jsonb_build_object('title', t.title, 'category', t.category, 'status', t.status)
        order by t.category, t.position, t.title)
      from public.fundraising_documents t where t.status <> 'archived'
    ), '[]'::jsonb)
  );
$fn$;

create or replace function public.grant_sync_folder_result(
  p_prospect uuid, p_ok boolean, p_folder_url text, p_files jsonb, p_error text)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
begin
  if p_ok then
    update public.fundraising_grant_folders
    set status = 'ready', folder_url = p_folder_url, files = coalesce(p_files, '[]'::jsonb),
        error = null, ready_at = coalesce(ready_at, now())
    where prospect_id = p_prospect;
  else
    update public.fundraising_grant_folders
    set status = 'error', error = left(coalesce(p_error, 'Unknown error'), 500), attempts = attempts + 1
    where prospect_id = p_prospect and status <> 'ready';
  end if;
  return found;
end;
$fn$;

-- A box ticked in the shared checklist, written to the grant's own checklist.
-- Returns false when the step is gone or already in that state.
create or replace function public.grant_sync_tick(p_prospect uuid, p_step text, p_done boolean)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare
  v_plan jsonb;
  v_next jsonb;
begin
  select engagement_plan into v_plan
  from public.fundraising_prospects where id = p_prospect for update;
  if v_plan is null or jsonb_typeof(v_plan) <> 'array' then
    return false;
  end if;

  select jsonb_agg(
    case when s.value ->> 'step' = p_step
      then s.value || jsonb_build_object('done', p_done,
        'done_at', case when p_done then to_jsonb(now()) else 'null'::jsonb end)
      else s.value end
    order by s.ordinality)
  into v_next
  from jsonb_array_elements(v_plan) with ordinality as s(value, ordinality)
  ;

  if not exists (
    select 1 from jsonb_array_elements(v_plan) as s(value)
    where s.value ->> 'step' = p_step
      and coalesce((s.value ->> 'done')::boolean, false) is distinct from p_done
  ) then
    return false;
  end if;

  update public.fundraising_prospects set engagement_plan = v_next where id = p_prospect;
  return true;
end;
$fn$;

create or replace function public.grant_sync_save_links(p_calendar_id text, p_folder_url text)
returns void
language sql
security definer
set search_path = public, pg_temp
as $fn$
  insert into app_private.settings (key, value)
  select k, v from (values ('grants_calendar_id', p_calendar_id), ('grants_root_folder_url', p_folder_url)) as t(k, v)
  where v is not null
  on conflict (key) do update set value = excluded.value;
$fn$;

revoke all on function public.grant_sync_config() from public, anon, authenticated;
revoke all on function public.grant_sync_feed() from public, anon, authenticated;
revoke all on function public.grant_sync_folder_result(uuid, boolean, text, jsonb, text) from public, anon, authenticated;
revoke all on function public.grant_sync_tick(uuid, text, boolean) from public, anon, authenticated;
revoke all on function public.grant_sync_save_links(text, text) from public, anon, authenticated;
grant execute on function public.grant_sync_config() to service_role;
grant execute on function public.grant_sync_feed() to service_role;
grant execute on function public.grant_sync_folder_result(uuid, boolean, text, jsonb, text) to service_role;
grant execute on function public.grant_sync_tick(uuid, text, boolean) to service_role;
grant execute on function public.grant_sync_save_links(text, text) to service_role;
