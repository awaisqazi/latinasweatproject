-- Grant documents library: the standing documents every grant application
-- asks for (IRS letter, Form 990, budgets, board list, policies), kept where
-- the fundraising board can reach them from Fundraising > Grants > Documents.
--
--   public.fundraising_documents      one row per document
--   storage bucket fundraising-docs   private; holds the uploaded files
--
-- A document is an uploaded file (storage_path) or a link to a live file kept
-- elsewhere, such as a Google Sheet (external_url). It always has one of them.
--
-- Access: dashboard users with the fundraising module read, add and edit
-- documents and read and upload files. Only admins delete a row or a file;
-- everyone else archives instead. anon sees nothing. The bucket is private,
-- so a file is only ever reached through a short-lived signed URL made by a
-- signed-in user who passes the read policy.
--
-- Additive only: one new table, one new bucket, new policies. Nothing existing
-- is changed.

-- ── Table ────────────────────────────────────────────────

create table if not exists public.fundraising_documents (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) > 0),
  category text not null default 'other'
    check (category in ('legal', 'financial', 'governance', 'program', 'application', 'other')),
  description text,
  fiscal_year text,
  status text not null default 'current'
    check (status in ('current', 'needs_review', 'archived')),
  storage_path text,
  file_name text,
  mime_type text,
  size_bytes bigint check (size_bytes is null or size_bytes >= 0),
  external_url text,
  position integer not null default 0,
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint fundraising_documents_has_source
    check (storage_path is not null or external_url is not null),
  constraint fundraising_documents_url_https
    check (external_url is null or external_url ~* '^https://[^[:space:]]+$')
);

create unique index if not exists fundraising_documents_storage_path_uidx
  on public.fundraising_documents (storage_path)
  where storage_path is not null;

create index if not exists fundraising_documents_order_idx
  on public.fundraising_documents (category, position, title);

create index if not exists fundraising_documents_created_by_idx
  on public.fundraising_documents (created_by);
create index if not exists fundraising_documents_updated_by_idx
  on public.fundraising_documents (updated_by);

-- ── Triggers ───────────────────────────────────────────────
-- Who added and who last changed a document comes from the session, never
-- from the client.

create or replace function app_private.fundraising_documents_stamp()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $fn$
declare
  v_uid uuid := (select auth.uid());
begin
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
  return new;
end;
$fn$;

revoke all on function app_private.fundraising_documents_stamp() from public;

drop trigger if exists fundraising_documents_stamp on public.fundraising_documents;
create trigger fundraising_documents_stamp
before insert or update on public.fundraising_documents
for each row execute function app_private.fundraising_documents_stamp();

drop trigger if exists set_fundraising_documents_updated_at on public.fundraising_documents;
create trigger set_fundraising_documents_updated_at
before update on public.fundraising_documents
for each row execute function public.set_updated_at();

-- ── Grants + RLS ────────────────────────────────────────────────

alter table public.fundraising_documents enable row level security;

revoke all on table public.fundraising_documents from anon, authenticated;
grant select, insert, update, delete on table public.fundraising_documents to authenticated;
grant all on table public.fundraising_documents to service_role;

drop policy if exists "Fundraising module can read documents" on public.fundraising_documents;
create policy "Fundraising module can read documents"
on public.fundraising_documents for select to authenticated
using ((select app_private.has_module('fundraising')));

drop policy if exists "Fundraising module can add documents" on public.fundraising_documents;
create policy "Fundraising module can add documents"
on public.fundraising_documents for insert to authenticated
with check ((select app_private.has_module('fundraising')));

drop policy if exists "Fundraising module can edit documents" on public.fundraising_documents;
create policy "Fundraising module can edit documents"
on public.fundraising_documents for update to authenticated
using ((select app_private.has_module('fundraising')))
with check ((select app_private.has_module('fundraising')));

drop policy if exists "Admins can delete documents" on public.fundraising_documents;
create policy "Admins can delete documents"
on public.fundraising_documents for delete to authenticated
using ((select app_private.is_admin()));

-- ── Storage bucket ─────────────────────────────────────────────
-- Private. 25 MB per file. Office documents, PDFs, images and plain text.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'fundraising-docs',
  'fundraising-docs',
  false,
  26214400,
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'image/png',
    'image/jpeg',
    'text/csv',
    'text/plain'
  ]
)
on conflict (id) do nothing;

-- Files: read and upload with the fundraising module; delete is admin only.
-- No update policy on purpose: a replaced document is a new upload at a new
-- path, so nobody can overwrite a file in place.

drop policy if exists "Fundraising module can read grant documents" on storage.objects;
create policy "Fundraising module can read grant documents"
on storage.objects for select to authenticated
using (bucket_id = 'fundraising-docs' and (select app_private.has_module('fundraising')));

drop policy if exists "Fundraising module can upload grant documents" on storage.objects;
create policy "Fundraising module can upload grant documents"
on storage.objects for insert to authenticated
with check (bucket_id = 'fundraising-docs' and (select app_private.has_module('fundraising')));

drop policy if exists "Admins can delete grant documents" on storage.objects;
create policy "Admins can delete grant documents"
on storage.objects for delete to authenticated
using (bucket_id = 'fundraising-docs' and (select app_private.is_admin()));
