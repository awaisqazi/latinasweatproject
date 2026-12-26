-- Compliance module: one private place for where the organization stands on its
-- filings, what has to be done by when, and the questions still open.
--
--   public.compliance_viewers        who may open the module, and how much of it
--   public.compliance_items          the to-do list, filings included
--   public.compliance_standing       where we stand, and the numbers to watch
--   public.compliance_questions      questions that need an answer from someone
--   public.compliance_transactions   bank lines that need a category or a reason
--   public.compliance_categories     the choices for a transaction's category
--
-- Access is narrower than any other module on purpose. Being an admin or a
-- superuser is not enough: a person needs a row in compliance_viewers.
--
--   access 'full'      everything. Given only with the service role (the SQL
--                      editor), never from the dashboard.
--   access 'answers'   only the questions and transactions marked shared, and
--                      only the answer fields on them. A person with full
--                      access adds and removes these people in the dashboard.
--
-- This repository is public. No finding, amount or name belongs in this file:
-- content is added directly in the database.
--
-- Additive only: six new tables, four new functions. Nothing existing changes.

-- ── Who can see it ─────────────────────────────────────────

create table if not exists public.compliance_viewers (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  access text not null default 'answers' check (access in ('full', 'answers')),
  created_at timestamptz not null default now()
);

create or replace function app_private.can_view_compliance()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $fn$
  select exists (
    select 1
    from public.compliance_viewers
    where profile_id = (select auth.uid())
      and access = 'full'
  );
$fn$;

create or replace function app_private.can_answer_compliance()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $fn$
  select exists (
    select 1
    from public.compliance_viewers
    where profile_id = (select auth.uid())
  );
$fn$;

revoke all on function app_private.can_view_compliance() from public, anon;
revoke all on function app_private.can_answer_compliance() from public, anon;
grant execute on function app_private.can_view_compliance() to authenticated, service_role;
grant execute on function app_private.can_answer_compliance() to authenticated, service_role;

alter table public.compliance_viewers enable row level security;
revoke all on table public.compliance_viewers from public, anon, authenticated;
-- No update: a person's level never changes from the dashboard.
grant select, insert, delete on table public.compliance_viewers to authenticated;
grant all on table public.compliance_viewers to service_role;

drop policy if exists "People can see their own compliance access" on public.compliance_viewers;
create policy "People can see their own compliance access"
on public.compliance_viewers for select to authenticated
using (profile_id = (select auth.uid()) or (select app_private.can_view_compliance()));

drop policy if exists "Full access can add people who answer" on public.compliance_viewers;
create policy "Full access can add people who answer"
on public.compliance_viewers for insert to authenticated
with check (access = 'answers' and (select app_private.can_view_compliance()));

drop policy if exists "Full access can remove people who answer" on public.compliance_viewers;
create policy "Full access can remove people who answer"
on public.compliance_viewers for delete to authenticated
using (access = 'answers' and (select app_private.can_view_compliance()));

-- ── To-do list ─────────────────────────────────────────────

create table if not exists public.compliance_items (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) > 0),
  area text not null default 'other'
    check (area in ('state_charity', 'irs', 'contractors', 'workers', 'books',
                    'board', 'related', 'licences', 'grants', 'records', 'other')),
  status text not null default 'todo'
    check (status in ('todo', 'in_progress', 'waiting', 'done', 'not_needed')),
  priority smallint not null default 2 check (priority between 1 and 3),
  due_date date,
  due_note text,
  owner text,
  why text,
  steps text,
  exposure text,
  evidence text,
  certainty text not null default 'confirmed'
    check (certainty in ('confirmed', 'likely', 'to_check')),
  source_label text,
  source_url text check (source_url is null or source_url ~* '^https://[^[:space:]]+$'),
  notes text,
  position integer not null default 0,
  completed_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists compliance_items_due_idx
  on public.compliance_items (status, due_date, priority, position);
create index if not exists compliance_items_created_by_idx on public.compliance_items (created_by);
create index if not exists compliance_items_updated_by_idx on public.compliance_items (updated_by);

-- ── Where we stand ─────────────────────────────────────────
-- A row with a value is a number to watch, against limit_value when there is
-- one. A row without a value is a yes-or-no requirement.

create table if not exists public.compliance_standing (
  id uuid primary key default gen_random_uuid(),
  area text not null default 'other'
    check (area in ('state_charity', 'irs', 'contractors', 'workers', 'books',
                    'board', 'related', 'licences', 'grants', 'records', 'other')),
  title text not null check (char_length(btrim(title)) > 0),
  status text not null default 'unknown'
    check (status in ('good', 'partial', 'gap', 'unknown')),
  summary text,
  value numeric,
  limit_value numeric,
  limit_note text,
  unit text not null default 'usd' check (unit in ('usd', 'count')),
  as_of date,
  position integer not null default 0,
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists compliance_standing_order_idx
  on public.compliance_standing (area, position, title);
create index if not exists compliance_standing_created_by_idx on public.compliance_standing (created_by);
create index if not exists compliance_standing_updated_by_idx on public.compliance_standing (updated_by);

-- ── Questions ──────────────────────────────────────────────
-- choices: when set, the answer is picked from this list and answer_note holds
-- the details. When empty, the answer is written out. A question can belong to
-- a to-do, which then shows it.

create table if not exists public.compliance_questions (
  id uuid primary key default gen_random_uuid(),
  item_id uuid references public.compliance_items(id) on delete set null,
  area text not null default 'other'
    check (area in ('state_charity', 'irs', 'contractors', 'workers', 'books',
                    'board', 'related', 'licences', 'grants', 'records', 'other')),
  question text not null check (char_length(btrim(question)) > 0),
  context text,
  who_knows text,
  choices text[] check (choices is null or cardinality(choices) between 2 and 12),
  answer text check (answer is null or char_length(answer) <= 4000),
  answer_note text check (answer_note is null or char_length(answer_note) <= 4000),
  answered_by uuid references public.profiles(id) on delete set null,
  answered_at timestamptz,
  shared boolean not null default false,
  position integer not null default 0,
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists compliance_questions_item_idx on public.compliance_questions (item_id);
create index if not exists compliance_questions_order_idx on public.compliance_questions (position);
create index if not exists compliance_questions_answered_by_idx on public.compliance_questions (answered_by);
create index if not exists compliance_questions_created_by_idx on public.compliance_questions (created_by);
create index if not exists compliance_questions_updated_by_idx on public.compliance_questions (updated_by);

-- ── Transactions ───────────────────────────────────────────

create table if not exists public.compliance_categories (
  name text primary key check (char_length(btrim(name)) > 0),
  kind text not null default 'spending' check (kind in ('spending', 'income', 'neither')),
  hint text,
  position integer not null default 0
);

-- need: 'answer' nobody but us can say what it is, 'confirm' there is a good
-- guess, 'ready' the guess is safe. Nothing here is posted to the books: it is
-- the worksheet the books are posted from. posted_at says that was done.
create table if not exists public.compliance_transactions (
  id uuid primary key default gen_random_uuid(),
  source_ref text unique,
  item_id uuid references public.compliance_items(id) on delete set null,
  txn_date date not null,
  amount numeric(12,2) not null,
  payee text,
  description text,
  need text not null default 'answer' check (need in ('answer', 'confirm', 'ready')),
  reason text,
  suggested_category text,
  category text,
  purpose text check (purpose is null or char_length(purpose) <= 4000),
  receipt text not null default 'unknown' check (receipt in ('unknown', 'yes', 'no')),
  answered_by uuid references public.profiles(id) on delete set null,
  answered_at timestamptz,
  posted_at timestamptz,
  shared boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists compliance_transactions_order_idx
  on public.compliance_transactions (need, txn_date);
create index if not exists compliance_transactions_item_idx on public.compliance_transactions (item_id);
create index if not exists compliance_transactions_answered_by_idx on public.compliance_transactions (answered_by);
create index if not exists compliance_transactions_created_by_idx on public.compliance_transactions (created_by);
create index if not exists compliance_transactions_updated_by_idx on public.compliance_transactions (updated_by);

-- ── Triggers ───────────────────────────────────────────────
-- Who added and who last changed a row comes from the session, never from the
-- client. An item's completion time follows its status.

create or replace function app_private.compliance_stamp()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $fn$
declare
  v_uid uuid := (select auth.uid());
begin
  -- Deleting a profile clears the "by" columns through the foreign keys, which
  -- arrives here as an update made by another trigger. Let it through as it is.
  if tg_op = 'UPDATE' and pg_trigger_depth() > 1 then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if v_uid is not null then
      new.created_by := v_uid;
      new.updated_by := v_uid;
    end if;
  else
    new.created_by := old.created_by;
    new.created_at := old.created_at;
    if v_uid is not null then
      new.updated_by := v_uid;
    end if;
  end if;

  if tg_table_name = 'compliance_items' then
    if new.status in ('done', 'not_needed') then
      if tg_op = 'INSERT' or old.status not in ('done', 'not_needed') then
        new.completed_at := now();
      else
        new.completed_at := old.completed_at;
      end if;
    else
      new.completed_at := null;
    end if;
  end if;

  return new;
end;
$fn$;

-- Questions and transactions. The person and time of an answer come from the
-- session. Someone who may only answer cannot change anything but the answer:
-- the row is rebuilt from the old one with just those fields taken.

create or replace function app_private.compliance_answer_stamp()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $fn$
declare
  v_uid uuid := (select auth.uid());
  v_changed boolean;
  v_answered boolean;
  v_new record := new;
begin
  -- Deleting a profile clears the "by" columns through the foreign keys, which
  -- arrives here as an update made by another trigger. Let it through as it is.
  if tg_op = 'UPDATE' and pg_trigger_depth() > 1 then
    return new;
  end if;

  if tg_op = 'UPDATE' and v_uid is not null and not app_private.can_view_compliance() then
    new := old;
    if tg_table_name = 'compliance_questions' then
      new.answer := v_new.answer;
      new.answer_note := v_new.answer_note;
    else
      new.category := v_new.category;
      new.purpose := v_new.purpose;
      new.receipt := v_new.receipt;
    end if;
  end if;

  if tg_table_name = 'compliance_questions' then
    new.answer := nullif(btrim(new.answer), '');
    new.answer_note := nullif(btrim(new.answer_note), '');
    v_answered := new.answer is not null;
    v_changed := tg_op = 'INSERT'
      or (new.answer, new.answer_note) is distinct from (old.answer, old.answer_note);
  else
    new.category := nullif(btrim(new.category), '');
    new.purpose := nullif(btrim(new.purpose), '');
    v_answered := new.category is not null;
    v_changed := tg_op = 'INSERT'
      or (new.category, new.purpose, new.receipt) is distinct from (old.category, old.purpose, old.receipt);
  end if;

  if not v_answered then
    new.answered_by := null;
    new.answered_at := null;
  elsif v_changed then
    new.answered_by := v_uid;
    new.answered_at := now();
  else
    new.answered_by := old.answered_by;
    new.answered_at := old.answered_at;
  end if;

  return new;
end;
$fn$;

revoke all on function app_private.compliance_stamp() from public;
revoke all on function app_private.compliance_answer_stamp() from public;

-- ── Grants + RLS ───────────────────────────────────────────

do $do$
declare
  t text;
begin
  foreach t in array array['compliance_items', 'compliance_standing', 'compliance_questions', 'compliance_transactions'] loop
    -- Triggers run in name order: answers first, then the stamp.
    if t in ('compliance_questions', 'compliance_transactions') then
      execute format('drop trigger if exists %I on public.%I', t || '_answer', t);
      execute format('create trigger %I before insert or update on public.%I for each row execute function app_private.compliance_answer_stamp()', t || '_answer', t);
    end if;
    execute format('drop trigger if exists %I on public.%I', t || '_stamp', t);
    execute format('create trigger %I before insert or update on public.%I for each row execute function app_private.compliance_stamp()', t || '_stamp', t);
    execute format('drop trigger if exists %I on public.%I', 'set_' || t || '_updated_at', t);
    execute format('create trigger %I before update on public.%I for each row execute function public.set_updated_at()', 'set_' || t || '_updated_at', t);
  end loop;

  foreach t in array array['compliance_items', 'compliance_standing', 'compliance_questions', 'compliance_transactions', 'compliance_categories'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from public, anon, authenticated', t);
    execute format('grant select, insert, update, delete on table public.%I to authenticated', t);
    execute format('grant all on table public.%I to service_role', t);
    execute format('drop policy if exists %I on public.%I', 'Full access can use compliance', t);
    execute format('create policy %I on public.%I for all to authenticated using ((select app_private.can_view_compliance())) with check ((select app_private.can_view_compliance()))', 'Full access can use compliance', t);
  end loop;

  -- People who only answer: shared rows, read and update.
  foreach t in array array['compliance_questions', 'compliance_transactions'] loop
    execute format('drop policy if exists %I on public.%I', 'People who answer can read shared rows', t);
    execute format('create policy %I on public.%I for select to authenticated using (shared and (select app_private.can_answer_compliance()))', 'People who answer can read shared rows', t);
    execute format('drop policy if exists %I on public.%I', 'People who answer can answer shared rows', t);
    execute format('create policy %I on public.%I for update to authenticated using (shared and (select app_private.can_answer_compliance())) with check (shared and (select app_private.can_answer_compliance()))', 'People who answer can answer shared rows', t);
  end loop;
end;
$do$;

drop policy if exists "People who answer can read categories" on public.compliance_categories;
create policy "People who answer can read categories"
on public.compliance_categories for select to authenticated
using ((select app_private.can_answer_compliance()));
