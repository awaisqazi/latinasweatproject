# 05. Grant documents library: backend contract

Migration (production, ledgered 2026-11-30): `supabase/migrations/20261130120000_fundraising_documents.sql`.

The standing documents every grant application asks for (IRS letter, Form 990, budgets, board list,
policies), reachable from Fundraising > Grants > Documents.

## Table `public.fundraising_documents`

| column | type | notes |
| --- | --- | --- |
| `id` | uuid | primary key |
| `title` | text, required | what a person would call it: "2025 Form 990" |
| `category` | text | one of `legal`, `financial`, `governance`, `program`, `application`, `other` (default) |
| `description` | text, null | one or two sentences: what it is and when to send it |
| `fiscal_year` | text, null | free text: "FY2025", "2027" |
| `status` | text | `current` (default), `needs_review`, `archived` |
| `storage_path` | text, null | object name inside bucket `fundraising-docs` (unique) |
| `file_name` | text, null | original file name, used for the download |
| `mime_type` | text, null | |
| `size_bytes` | bigint, null | |
| `external_url` | text, null | `https://` only, no spaces; for live files kept elsewhere (a Google Sheet) |
| `position` | integer | manual order inside a category, default 0 |
| `created_by`, `updated_by` | uuid, null | stamped from the session by a trigger; the client cannot set them |
| `created_at`, `updated_at` | timestamptz | |

A row must have `storage_path` or `external_url` (check constraint `fundraising_documents_has_source`).
Order for display: `category`, `position`, `title`.

## Bucket `fundraising-docs`

Private. 25 MB per file. Allowed types: PDF, Word, Excel, PowerPoint, PNG, JPEG, CSV, plain text.
A file is opened with a short-lived signed URL:

```js
const { data, error } = await supabase.storage
  .from("fundraising-docs")
  .createSignedUrl(doc.storage_path, 120, { download: doc.file_name || true });
```

Upload to a fresh path every time (there is no update policy, so `upsert` is refused):

```js
const path = `${crypto.randomUUID()}/${safeName}`;   // safeName: letters, digits, dot, dash, underscore
await supabase.storage.from("fundraising-docs").upload(path, file, { contentType: file.type, upsert: false });
```

Replacing a document's file = upload the new file at a new path, then update the row's
`storage_path`, `file_name`, `mime_type`, `size_bytes`. The old object stays until an admin removes it.

## Who can do what

| action | who |
| --- | --- |
| read rows, open files | dashboard users with the `fundraising` module (admins included) |
| add a row, upload a file, edit a row | the same |
| delete a row, delete a file | admins only (`app_private.is_admin()`, which today means superuser) |
| anything | nobody else; `anon` has no grant on the table |

Because delete is admin-only, the UI offers **Archive** (set `status = 'archived'`) to everyone and
shows **Delete** only when the viewer is a superuser. A delete by anyone else matches zero rows and
returns no error, so never show it to them.

If an upload succeeds and the row insert then fails, a non-admin cannot remove the orphaned file.
Tell the person the save failed and leave it; an admin can clear it later.
