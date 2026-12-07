# Studio operations manual (`/operations`) and shift checklist (`/checklist`)

Two unlisted pages for studio coordinators, leads and volunteers:

- `/operations` the full operations manual, readable on a phone, with a link to
  the source Google Doc.
- `/checklist` the same manual as a shift checklist a coordinator ticks through
  during a shift and signs off at the end. Staff read the submissions in the
  dashboard (`/admin#shift-checklists`, module `studio_ops`).

On top of the manual, a chair (a dashboard user holding `studio_ops`) picks the
tasks coordinators must focus on each day: the **assigned tasks**. Each
assigned task is one row with its own schedule (one day, some weekdays, or
every day; optional time, note, and opening or closing shift), so a chair can
assign, repeat, skip one day or remove a task without touching any other.
Coordinators see the assigned tasks first, tick them, and sign off before
clocking out; for
assigned tasks left unticked they are asked for a note saying why. Sign-off is
never blocked. A checklist run can be linked to the coordinator's open
time-clock punch, and the time-clock iPad can read today's assigned tasks and write the
sign-off at clock-out (see "Time Clock link").

No passcode: like `/inventory` and `/checkin`, these are codeless on purpose
(owner's rule for studio tools: easy to use beats deeply secure). Both pages are
noindex, out of the sitemap and disallowed in robots.txt.

## Privacy rule

This repo is PUBLIC. The manual names staff and describes how the building is
opened and locked, so its text is never committed:

- Both pages ship EMPTY. The manual is one JSON document in Supabase
  (`studio_ops_manual`), read at runtime through an RPC.
- The working copy lives in `private/ops-manual/content.json` (gitignored), the
  seed assignments in `private/ops-manual/assignments.json` (gitignored). Do not
  import them, and do not copy lines from them into tracked files. Tests and
  fixtures use invented text.
- Employee data from the time clock never reaches an anonymous caller beyond
  "first name, last initial" and a punch id (`on_shift` on the board, and
  `for_name` / `for_punches` on a task for one coordinator). No employee id,
  full name, email, PIN or RFID tag is in any anonymous answer.

## Pieces

| Piece | Path |
|---|---|
| Pages | `src/pages/operations.astro`, `src/pages/checklist.astro` |
| Apps and views | `src/components/opsManual/*.svelte`, `ops.css` |
| Client (schema, checklist maths, assigned tasks, RPC, local driver) | `src/lib/opsManual/*.js` |
| Tests | `node src/lib/opsManual/test/run.mjs`, `node src/lib/opsManual/test/api.test.mjs`, `node src/lib/dashboard/test/studioOps.test.mjs`, `node src/lib/dashboard/test/shiftTasks.test.mjs` |
| Schema, RPCs | `supabase/migrations/20261206150000_studio_ops.sql` (applied), then `supabase/migrations/20261206170000_studio_ops_person_tasks.sql` (tasks for one coordinator) |
| Content working copy (gitignored) | `private/ops-manual/content.json` |
| Seed assignments (gitignored) | `private/ops-manual/assignments.json` |
| Check, push, pull, status, assignments-push | `scripts/ops-manual.mjs` (seed checks and SQL in `scripts/ops-manual-assignments.mjs`) |
| Share cards | `scripts/render-operations-og.mjs` to `public/images/operations/` |
| Dashboard view | `src/components/admin/studioOps/*.svelte`, `src/lib/dashboard/studioOps.js`, `src/lib/dashboard/shiftTasks.js` (Shift Tasks view) |

## Content document

```
{
  "version": 1,
  "title": "Studio Operations Manual",
  "docUrl": "https://docs.google.com/document/d/…",   // optional, https only
  "notice": "…",                                       // optional line shown at the top of both pages
  "sections": [ Section ]
}

Section = { "id", "title", "audience"?, "blocks": [ Block ] }

Block =
  { "type": "p",       "text" }
| { "type": "note",    "text" }                        // set-apart line
| { "type": "heading", "text" }                        // sub-heading, gets an anchor
| { "type": "list",    "ordered"?: bool, "items": [ Item ] }
| { "type": "letter",  "title", "text" }               // multi-line template with a Copy button
| { "type": "tasks",   "id", "title", "part", "order"?: number, "items": [ Task ] }

Item = string | { "text", "items"?: [ Item ] }         // nesting up to 3 deep
Task = { "id", "text", "items"?: [ Item ],             // items = detail lines under the task
         "lead"?: true,                                 // shown as "lead" in guide and checklist
         "remind"?: true,                               // checklist shows it as a reminder line, no box
         "checklist"?: false }                          // guide only (used where two lists repeat a task)
```

- Ids (`section.id`, tasks `block.id`, `task.id`) match `^[a-z0-9][a-z0-9-]{1,59}$`
  and are unique across the whole document. Task ids key the saved ticks and
  the assignments, so they never change once live: retire a task by removing it,
  never reuse an id.
- `part` is one of `opening`, `shift`, `cleaning`, `weekly`, `closing`.
- Inline text: `**bold**` only. Bare emails and https URLs are linked by the
  renderer. Everything is rendered as text, never as HTML.
- Limits: 40 sections, 80 blocks per section, 60 tasks per block, 400 tasks in
  all, text 1,000 characters, letter 4,000, document 200 kB.

In the guide a `tasks` block reads as a titled list. In the checklist it is a
group of tick rows.

## Checklist rules

Parts, in this order, with these labels and scopes:

| part | label | shown | scope |
|---|---|---|---|
| `opening` | Opening | when the coordinator picked "I'm opening" | run |
| `shift` | During your shift | always | run |
| `cleaning` | Maintenance | always | day |
| `weekly` | This week | always | week |
| `closing` | Closing | when the coordinator picked "I'm closing" | run |

- Inside a part, groups (tasks blocks) sort by `order` then document position.
  A group without `order` sorts after every group that has one.
- Scope `run`: only this run's ticks count.
- Scope `day`: a task also counts as done when anyone ticked it today; the row
  says who and when ("Ana, 9:12 AM"). Scope `week`: the same across the current
  week, Monday to Sunday, with the weekday ("Ana, Tue").
- "Today" and the week are in America/Chicago, decided by the server.
- `remind` tasks and `checklist: false` tasks never count toward progress.
- The board's day and week lists come from every run of the slug, open or
  submitted, bucketed by the tick's own time. Every tick key is in them,
  assignment keys included. They can include this browser's own last
  save, so `taskDone` checks the run's own ticks first.
- To keep the board cheap, those lists read only runs whose `shift_date` is
  from 3 days before the window to 1 day after it, and only tick values in
  the stored shape (`2026-12-01T15:00:00.000Z`, a real date); anything else
  is skipped. Every write stores that shape, and a run's ticks fall inside
  that range (saves stop 36 hours after the start; a linked run is dated by
  its clock-in), so nothing a write can store is lost.
- The current content uses no `weekly` tasks; the part stays in the code.

## Assigned tasks

### Assignments

One row per assigned task, each with its own schedule. A stored assignment,
as every RPC answers it:

```
{ id: uuid,
  task_id: "<task id>" | null,       // a manual task, or
  text: "<1..200>" | null,           // the chair's own words (exactly one of the two)
  shift: "opening" | "closing" | null,   // null = every shift
  repeat: "once" | "weekly" | "daily",
  on_date: "YYYY-MM-DD" | null,      // once only
  weekdays: [ 1..7 ] | null,         // weekly only, ISO (1 = Monday), sorted, unique
  starts_on: "YYYY-MM-DD" | null,    // weekly and daily, optional
  ends_on: "YYYY-MM-DD" | null,      // weekly and daily, optional, >= starts_on
  skip_dates: [ "YYYY-MM-DD" ],      // weekly and daily, sorted, unique, at most 60
  at_time: "HH:MM" | null,
  note: "<1..80>" | null,
  employee_id: uuid | null,          // null = any coordinator; else only this one
  employee_name: "<full name>" | null,   // read-only, from the time clock
  created_at: "YYYY-MM-DDTHH:MM:SS.ffffffZ",   // fixed-width UTC, sorts as text
  updated_at, updated_by_name }
```

Rules on save (the server's `app_private.studio_ops_clean_assignment` and the
client's `validateAssignment(a, doc)` are the same):

- Allowed keys: `id`, `task_id`, `text`, `shift`, `repeat`, `on_date`,
  `weekdays`, `starts_on`, `ends_on`, `skip_dates`, `at_time`, `note`,
  `employee_id`. The read-only row keys `slug`, `created_at`, `updated_at`,
  `updated_by`, `updated_by_name`, `employee_name` are ignored, so a row read back can be sent as is. Any
  other key refuses.
- `id`, when given, is a UUID (any case; stored lower case). With an id the
  save replaces that row; without one it creates a row.
- Exactly one of `task_id` (matches the id pattern) and `text` (trimmed, 1 to
  200 characters).
- `shift` is null, `opening` or `closing`.
- `repeat` decides which fields are read; fields that do not belong to it are
  stored null (or `[]` for `skip_dates`) without being read:
  - `once`: `on_date`, a real calendar date.
  - `weekly`: `weekdays`, a non-empty array of integers 1 to 7 (stored sorted
    and unique), plus the optional fields of `daily`.
  - `daily`: optional `starts_on`, `ends_on` (real dates, `ends_on` not before
    `starts_on`) and `skip_dates` (real dates; stored sorted, unique, the
    newest 60).
- `at_time` is `HH:MM` or `HH:MM:SS` (00:00 to 23:59), stored as `HH:MM`.
- `note` is trimmed; empty is null; more than 80 characters refuses.
- `employee_id` is null or a UUID (any case; stored lower case). Missing is
  null, so a save with an id and no `employee_id` makes the task for any
  coordinator again (the save replaces the whole row).
- Any failure above answers `bad-assignment`. Checked last, and only against
  the slug's manual: a `task_id` must be an assignable task (a checklist task
  of any part; not `remind`; not `checklist: false`), else `bad-task`. When
  that task's part is `opening` or `closing`, `shift` is stored null (the part
  decides).
- Then, server only: a non-null `employee_id` must be a time clock employee
  that is not deleted and whose `profile_role` is `coordinator` or `both`,
  else `bad-employee`. Being inactive does not matter. Deleting the employee
  row deletes their assignments (on delete cascade). A row whose employee is
  later made an instructor stays, still for them.
- A stored manual assignment is not rechecked when the manual changes: the
  resolver skips what it cannot find.
- At most 300 assignments per slug (`too-many` on create).

### Applies on a date

`appliesOn(a, date)` and `app_private.studio_ops_applies`, for a Chicago date
D: `once` when `on_date = D`; `daily` and `weekly` when D is inside the
optional `starts_on` / `ends_on` bounds and not in `skip_dates`, and for
`weekly` when the ISO weekday of D is in `weekdays`.

### Resolved assigned list

One resolver (`app_private.studio_ops_resolve_assignments`, mirrored exactly
by `resolveAssignments(doc, assignments, date)`) turns the assignments that
apply on a date into:

```
{ key, assignment_id, task_id, text, note, time, when, repeat, part, scope,
  group_id, group_title, employee_id }
```

`employee_id` is the assignment's (lower case) or null. It is in the
dashboard's and the kiosk's lists only: the board replaces it (see "Board").

- `key` and `assignment_id` are the assignment id. `scope` is `day` for every
  item. `time` is `HH:MM` or null; `note` is null when there is none.
- A manual assignment resolves only while its task is assignable (first
  occurrence of the id in the document wins). `text`, `part`, `group_id` and
  `group_title` come from the manual. `when` is the task's part for an
  `opening` or `closing` task, else the assignment's `shift`.
- A custom assignment resolves to `part: "assigned"`, `task_id`, `group_id`
  and `group_title` null, `when` its `shift`.
- Assignments that do not resolve are skipped silently.
- Order: `when` opening, then null (every shift), then closing; then `time`
  ascending, no time last; then manual tasks in document order, custom after;
  then `created_at`, then `id` (both compared as plain text).
- The same task may be assigned more than once on a day (two rows); each is
  its own item with its own key.

### Applicability, done-ness

- Applicability to a run (`assignedFor(assigned, parts, punchId)` and
  `app_private.studio_ops_applicable`): an item whose `when` is null applies
  to every run; `opening` or `closing` only when the run's parts include it.
  An item without a `when` key (an older answer) falls back to its part.
- A task for one coordinator applies only to a run whose `employee_id` is
  theirs (server: `app_private.studio_ops_for_employee`). On the page the
  board item's `for_punches` stands in for the employee: it applies only when
  the run's punch id is in it (`forPunch`), so typed-name runs never see it.
  This holds for the snapshot, the assigned record, `assigned_count`,
  `assigned_done` and follow-through.
- A tick on another person's task key is dropped when a run is saved or
  submitted, and by the kiosk sign-off (`app_private.studio_ops_drop_foreign`,
  any of the slug's tasks for one coordinator, not only today's). Such a tick
  never credits the task in the day lists either (`studio_ops_latest_ticks`
  skips it, which also covers a tick stored before the task became someone's).
- Ticks on an assigned item are stored under its `key` (the assignment id; it
  matches the tick key pattern) in `ticks`, exactly like a task id.
- Done-ness for a run: the run's own tick on the key, else the latest tick on
  the key by any run of the slug that Chicago day.
- On the page: `assignedFor(board.assigned, parts, punchId)` then
  `assignedProgress(that, ticks, board, punchId)`; show the rest of the checklist with
  `restChecklist(checklist, that)` so a manual task is never shown twice.
- On `/checklist` the second line of an assigned row reads "Just for you"
  (a task for one coordinator), time, room (the group title of a maintenance
  task), note, joined with " · ".

## Server contract

Slugs: `studio` is the real manual and log. `studio-dev` is a throwaway copy for
browser testing (reached with DEV-only `?slug=studio-dev`). Test runs go to
`studio-dev` only.

Tables (RLS on; anon has no grants; reachable only through the RPCs, except the
dashboard policies noted below):

- `studio_ops_manual(slug pk, content jsonb, updated_at)`
- `studio_ops_manual_history(id, slug, content, content_updated_at, replaced_at)`
  every replaced document, filed by a trigger; newest 50 per slug
- `studio_ops_runs(id uuid pk, slug, shift_date date, coordinator_name, parts
  text[], ticks jsonb, handoff_note, staff_note, started_at, updated_at,
  submitted_at, snapshot jsonb, done_count int, task_count int, employee_id
  uuid, punch_id uuid, employee_name text, source text, skip_note text,
  assigned jsonb, assigned_count int, assigned_done int)`
  select and delete for `authenticated` where `app_private.has_module('studio_ops')`
  - `employee_id` references `timeclock_employees(id)` and `punch_id`
    references `timeclock_punches(id)`, both `on delete set null` (the kiosk
    upserts by its own ids and deletes by tombstone, so only an admin's hard
    delete clears a link; the run keeps its names).
  - one run per `(slug, punch_id)` (partial unique index).
  - `employee_name` is the full name from the time clock: dashboard only, no
    anon RPC returns it. `coordinator_name` of a linked run is "Ana R.".
  - `source` is `web` or `kiosk` (the run was created by the kiosk sign-off).
  - `skip_note`: why assigned tasks were left undone; trimmed, at most 1,500.
  - `assigned`, `assigned_count`, `assigned_done`: written at submit (below).
- `studio_ops_run_tokens(run_id pk, token_hash)` zero grants, zero policies
- `studio_ops_assignments(id uuid pk, slug, task_id text, text text, shift
  text, repeat text, on_date date, weekdays smallint[], starts_on date,
  ends_on date, skip_dates date[] default '{}', at_time time, note text,
  created_at, updated_at, updated_by uuid, updated_by_name text, employee_id
  uuid references timeclock_employees on delete cascade)`
  check constraints hold the shape in "Assignments" (task_id XOR text, text 1
  to 200, shift, the fields of each repeat, `ends_on >= starts_on`, at most 60
  skips, note 1 to 80); index on `slug`. Select for `authenticated` where
  `app_private.has_module('studio_ops')`; no direct writes (the RPCs below,
  and `assignments-push`). `updated_by_name` is the profile's `full_name`,
  else its email. The draft table `studio_ops_plans` and its functions are
  dropped by the migration.

`ticks` is `{ "<task id or assignment id>": "<ISO 8601 time>" }`.

### Public RPCs (anon and authenticated)

All `security definer`, locked `search_path`, all return `jsonb`, none raise on
bad input.

```
studio_ops_manual_get(p_slug text)
  ok   -> { ok: true, content, content_updated_at }
  fail -> { ok: false, reason: "no-manual" }

studio_ops_board(p_slug text)
  ok   -> { ok: true, today: "YYYY-MM-DD", week_start: "YYYY-MM-DD",
            day:  [ { task_id, name, at } ],     // latest tick per key today
            week: [ { task_id, name, at } ],     // latest tick per key this week
            handoff: [ { name, note, submitted_at } ],   // newest 3 notes, last 4 days
            assigned: [ Resolved without employee_id & { for_name, for_punches } ],
                                                 // today's resolved list, all parts
            on_shift: [ { punch_id, name } ] }   // name like "Ana R."
  fail -> { ok: false, reason: "no-manual" }

studio_ops_run_start(p_slug text, p_name text, p_parts text[], p_punch_id uuid default null)
  ok   -> { ok: true, run_id, token, shift_date, started_at }
  fail -> { ok: false, reason: "no-manual" | "bad-parts" | "bad-name" | "busy"
                              | "bad-punch" | "signed-off" | "in-use" }

studio_ops_run_save(p_run_id uuid, p_token text, p_ticks jsonb, p_parts text[],
                    p_handoff_note text, p_staff_note text, p_skip_note text default null)
  ok   -> { ok: true, saved_at }
  fail -> { ok: false, reason: "not-found" | "submitted" | "stale" | "bad-ticks" | "bad-parts" }

studio_ops_run_resume(p_run_id uuid, p_token text)
  ok   -> { ok: true, run: { run_id, name, parts, ticks, handoff_note,
                             staff_note, skip_note, linked: bool,
                             shift_date, started_at } }
  fail -> { ok: false, reason: "not-found" | "submitted" | "stale" }

studio_ops_run_submit(same parameters as save)
  ok   -> { ok: true, submitted_at, done_count, task_count,
            assigned_count, assigned_done }
  fail -> { ok: false, reason: "not-found" | "submitted" | "stale" | "bad-ticks" | "bad-parts" }
```

Rules:

- `p_name` is trimmed, 1 to 40 characters. `p_parts` is a subset of
  `{opening, closing}` (may be empty or null: a mid-day shift). It is stored
  de-duplicated in page order.
- `on_shift`: punches with `shift_role = 'coordinator'`, `clock_out_at` null,
  `deleted_at` null, the employee not deleted, `clock_in_at` within the last
  18 hours, and no SUBMITTED run of the slug linked to the punch; ordered by
  `clock_in_at`. `name` is the first name, a space, the last initial and a
  period ("Ana R."; just "Ana" with no last name; "Coordinator" with neither;
  at most 40 characters). Nothing else about the employee is returned.
- `assigned` on the board: each item without `employee_id`, plus `for_name`
  and `for_punches`, both null for a task for anyone. A task for one
  coordinator is listed only while that employee has an open coordinator
  punch by the `on_shift` rule; then `for_name` is their "Ana R." name and
  `for_punches` their punch ids in `on_shift` order. Order is unchanged.
- `run_start` with `p_punch_id`: the punch must be an open coordinator punch
  (not deleted, employee not deleted), else `bad-punch`. `p_name` is ignored;
  the run gets `punch_id`, `employee_id`, `employee_name` (full) and
  `coordinator_name` = "Ana R.". One run per punch, and its token is handed
  out once, to the caller that made the run: when the punch already has a
  SUBMITTED run the answer is `signed-off`, when it has an UNSUBMITTED one
  that a phone already holds the answer is `in-use`, and in both cases nothing
  changes (no token, no new hash, parts untouched). One exception, from
  migration `20261208160000`: an unsubmitted run that has no token yet was
  made by the iPad's mid-shift save (`studio_ops_kiosk_tick`), and the first
  phone to start on the punch takes it over. It gets `ok` with that run's id
  and a new token, the run's parts become the phone's, and the boxes ticked on
  the iPad stay ticked (see "Mid-shift saves from the iPad"). Two starts racing for one punch: the one whose
  insert loses answers `in-use` (or `signed-off` if the run is already
  submitted) and the winner's token stays valid. Check order: `no-manual`,
  `bad-parts`, then the punch (`bad-punch`, `signed-off`, `in-use`) or the
  name (`bad-name`, then `busy`).
- Without `p_punch_id` (or with null) the run is a typed-name run.
- The run token is 32 random bytes, hex; only its SHA-256 is stored. A wrong
  token answers `not-found`, the same as a missing run. No RPC ever returns a
  token except the start that made the run.
- `shift_date`: for a punch-linked run (web start or kiosk-created) the
  Chicago date of the punch's `clock_in_at`, so a shift that starts before
  midnight and signs off after it is filed on the day it started; for a run
  without a punch the Chicago date when it starts. The snapshot and the
  assigned record are always built for the run's `shift_date` (its day and
  week windows and which assignments apply), never for the date of the
  submit or sign-off.
- `busy`: only starts without a punch are capped, at 150 per slug and Chicago
  day (counting the slug's runs with no punch and that day's `shift_date`).
  The count and the insert run under a transaction-scoped advisory lock on
  the slug and day, so racing starts cannot pass the cap together.
  Punch-linked starts are never capped (they are bounded by one run per open
  punch), and neither is `studio_ops_kiosk_signoff`.
- Ticks: an object of at most 400 keys; keys match the id pattern; values are
  times. A value that does not parse, or is more than 5 minutes in the future,
  is stored as the server's `now()`. Ticks for ids the manual does not have are
  kept (the manual may have changed mid-shift) but never counted. Null ticks
  are `bad-ticks`. A value parses only when it looks like ISO 8601
  (`2026-12-01T15:00:00Z`, offsets and fractions allowed), so words Postgres
  would accept (`now`, `today`, `infinity`) become `now()` too. Stored values
  are always UTC with milliseconds: `2026-12-01T15:00:00.000Z`.
- Notes (`handoff_note`, `staff_note`, `skip_note`) are trimmed and cut at
  1,500 characters; empty is null. Save and submit replace all three every
  time (send what the page holds).
- `resume` answers `stale` when the run started more than 20 hours ago.
  `linked` is true when the run has a punch.
- `save` and `submit` answer `stale`, and change nothing, when the run
  started more than 36 hours ago (checked after `not-found` and `submitted`,
  before the ticks and parts).
- `submit` saves, stamps `submitted_at`, and writes `snapshot` from the manual
  as it stands: one entry per checklist task in the run's parts (`opening` and
  `closing` only when picked; `remind` and `checklist: false` left out):
  `{ part, group_id, group_title, task_id, text, lead, done_at, done_by }`.
  `done_at` is this run's own tick. A `cleaning` (day) or `weekly` (week) task
  with no own tick takes the latest tick by another run in that window, and
  `done_by` names who; `done_by` is null otherwise. So `done_count` matches
  what the checklist showed (`progressOf`), and the record still tells the two
  apart. `done_count` and `task_count` come from the snapshot, so a later
  manual edit never rewrites history.
- Snapshot crediting: the snapshot reads the run's ticks through
  `studio_ops_snapshot_ticks` (`snapshotTicks` in `schema.js`). For each
  APPLICABLE assigned manual task ticked under its assignment key, the task id
  gets the earliest such tick, unless the run already ticked the task id
  itself (that tick wins). So an assigned manual task ticked in the assigned
  list also counts as done in the checklist record. The stored `ticks` are
  not changed.
- `submit` also writes `assigned`: one entry per APPLICABLE item of the
  resolved list for the run's `shift_date` (a task for one coordinator only
  on that person's run), in resolved order:
  `{ key, assignment_id, task_id, text, note, time, when, part, employee_id,
  done_at, done_by }`. `done_at` is the run's own tick on the key, else the latest
  tick on the key by another run of the slug on `shift_date`; `done_by` is
  null for the run's own tick and that other run's `coordinator_name`
  otherwise. `assigned_count` is its length, `assigned_done` the entries with
  a `done_at`.
- Handoff notes on the board: submitted runs with a non-empty note, submitted
  in the last 96 hours, newest 3.
- `handoff_note` is public (the next coordinator sees it on `/checklist`).
  `staff_note` and `skip_note` are only ever read in the dashboard.

### Dashboard RPCs (authenticated only, module `studio_ops`)

Each answers `{ ok: false, reason: "forbidden" }` when the caller does not hold
`studio_ops` (checked first). `anon` cannot execute them. The assign RPCs
(`assign_list`, `assign_save`, `assign_delete`, `assign_skip`,
`assign_override`, `assign_library`) also accept a caller holding `time_clock`:
see "Kiosk admin".

```
studio_ops_assign_list(p_slug text, p_from date, p_to date)
  ok   -> { ok: true, today: "YYYY-MM-DD",
            assignments: [ Assignment ],          // every row of the slug, oldest first
            days: { "YYYY-MM-DD": [ Resolved & { done: null | { name, at } } ] },
            coordinators: [ { id, name } ] }      // who a task can be for
  fail -> { ok: false, reason: "forbidden" | "no-manual" | "bad-range" }

studio_ops_assign_save(p_slug text, p_assignment jsonb, p_badge text default null)
  ok   -> { ok: true, assignment: Assignment }
  fail -> { ok: false, reason: "forbidden" | "no-manual" | "bad-assignment" | "bad-task"
                              | "bad-employee" | "not-found" | "too-many" }
        | { ok: false, reason: "changed", assignment: Assignment }   // the row as stored now

studio_ops_assign_delete(p_slug text, p_id uuid, p_badge text default null)
  ok   -> { ok: true }                         // also when there was nothing to remove
  fail -> { ok: false, reason: "forbidden" }

studio_ops_assign_skip(p_slug text, p_id uuid, p_date date, p_skip boolean,
                       p_badge text default null)
  ok   -> { ok: true, assignment: Assignment }
  fail -> { ok: false, reason: "forbidden" | "not-found" | "bad-assignment" }

// every write above, and assign_override, can also fail with
//   { ok: false, reason: "badge-required" | "not-editor" }   see "Badge to save"

studio_ops_followthrough(p_slug text, p_from date, p_to date)
  ok   -> { ok: true, rows: [ {
              punch_id, run_id, employee_id, name, shift_date, clock_in_at,
              clock_out_at, status: "signed-off" | "in-progress" | "none",
              source, assigned_count, assigned_done, has_skip_note } ] }
  fail -> { ok: false, reason: "forbidden" | "bad-range" }
```

- `assign_list`: `p_from` and `p_to` both set, `p_from <= p_to`, at most 62
  days inclusive, else `bad-range` (checked after `no-manual`). `days` has one
  key per date in range, each the resolved list for that date with `done`:
  the latest tick on the item's key by any run of the slug that date (`name`
  is the run's `coordinator_name`), or null. One call draws a week.
  `coordinators`: time clock employees that are active, not deleted and
  `coordinator` or `both`, sorted by name; `name` is the full name. A row
  whose employee is no longer one of them still lists, with its
  `employee_name`.
- `assign_save`: check order `forbidden`, `no-manual` (the slug has no
  manual), the rules in "Assignments" (`bad-assignment`, then `bad-task`,
  then `bad-employee`), then with an `id`: `not-found` when the slug has no such row (the row is
  replaced whole, `created_at` kept); without one: `too-many` when the slug
  already has 300. Stamps `updated_at`, `updated_by = auth.uid()` and
  `updated_by_name`. `p_assignment` may carry one key that is not a field of
  the row, `if_updated_at`: see "Kiosk admin".
- `assign_delete`: deletes the row of the slug with that id.
- `assign_skip`: `not-found` when the slug has no such row; `bad-assignment`
  for a `once` row or a null `p_date`. `p_skip` true (or null) adds the date
  to `skip_dates`, false removes it; the list stays sorted and unique, the
  newest 60. Stamps the update like `assign_save`.
- `followthrough`: `p_from <= p_to`, at most 120 days inclusive, else
  `bad-range`. One row per coordinator punch (`shift_role = 'coordinator'`,
  not deleted) whose Chicago clock-in date is in range, joined to its run for
  the slug by `punch_id`; plus every run of the slug with `shift_date` in range
  and no punch (typed-name runs, or a punch since deleted). For punch rows
  `name` is the employee's full name, `shift_date` the clock-in date; for
  run-only rows `name` is `employee_name`, else `coordinator_name`, and
  `clock_in_at`, `clock_out_at` are null. `status`: `signed-off` when the run
  is submitted, `in-progress` when a run exists but is not, `none` when the
  punch has no run (then `run_id`, `source` and the counts are null).
  Newest first: `shift_date`, then `clock_in_at`, then name. A `studio_ops`
  holder sees this without holding `time_clock`.

### Kiosk RPCs (authenticated only, module `time_clock`)

See "Time Clock link". Each answers `forbidden` without `time_clock`.

```
studio_ops_kiosk_plan(p_slug text)
  ok   -> { ok: true, today: "YYYY-MM-DD", assigned: [ Resolved ],
            day: [ { key, name, at } ],
            runs: [ { punch_id, parts, ticked: [ keys ], submitted_at,
                      ticks: { key: "<ISO time>" },      // the same keys, with times
                      kiosk_ticked: [ keys ] } ] }       // the ones ticked on the iPad
  fail -> { ok: false, reason: "forbidden" | "no-manual" }

studio_ops_kiosk_tick(p_slug text, p_punch_id uuid, p_done text[],
                      p_undone text[] default null, p_at timestamptz default null,
                      p_done_at jsonb default null)
  ok   -> { ok: true, run_id: uuid | null, submitted: bool,
            ticks: { key: "<ISO time>" }, kiosk_ticked: [ keys ] }
  fail -> { ok: false, reason: "forbidden" | "no-manual" | "bad-done" | "bad-punch" }

studio_ops_kiosk_signoff(p_slug text, p_punch_id uuid, p_opened boolean,
                         p_closing boolean, p_done text[], p_skip_note text,
                         p_at timestamptz, p_done_at jsonb default null)
  ok   -> { ok: true, run_id, assigned_count, assigned_done, already: bool }
  fail -> { ok: false, reason: "forbidden" | "no-manual" | "bad-done" | "bad-punch" }
```

- `p_done_at` (migration `20261208150000_studio_ops_kiosk_tick_times.sql`):
  `{ "<key of p_done>": "<ISO time>" }`, the time each box was ticked on the
  iPad. A key of `p_done` with a usable time (a timestamp, not before the
  clock-in less 5 minutes, not after the sign-off time `p_at`) is stamped with
  it; any other key of `p_done` gets `p_at`, as before. Keys that are not in
  `p_done` are ignored. A box already ticked (on the phone, or by an earlier
  sign-off) keeps the time it has. Not an object, or more than 400 keys:
  `bad-done`. Null or omitted: every new tick gets `p_at`. These times are
  what the dashboard's run drawer shows beside each task (`done_at`).

#### Mid-shift saves from the iPad

Migration `20261208160000_studio_ops_midshift_log_editors.sql`. A coordinator
who scans their badge mid-shift sees their list, ticks boxes and leaves again
without clocking out. `studio_ops_kiosk_tick` saves those ticks and does not
sign the shift off.

- The punch, `p_done`, `p_at` and `p_done_at` follow the rules of the sign-off
  (same checks, same `bad-done` and `bad-punch`, another coordinator's task
  ignored, a box already ticked keeps its time). It never sets parts, a note
  or `submitted_at`.
- The run for the punch is found, or made when there is something to tick
  (`source 'kiosk'`, no parts). With nothing to tick and no run, none is made
  and the answer is `{ ok: true, run_id: null, submitted: false, ticks: {},
  kiosk_ticked: [] }`.
- `kiosk_ticks` on the run remembers which boxes the iPad ticked (the sign-off
  adds to it too). `p_undone` unticks a key only when it is in `kiosk_ticks`
  and the run is not signed off; any other key in `p_undone` is ignored, never
  an error. A key in both lists ends ticked. So the iPad can take back its own
  tick, and never a tick made on the phone.
- The answer is the run as stored after the save: every tick with its time
  (`ticks`), which of them the iPad may untick (`kiosk_ticked`), and whether
  the run is signed off. Sending the same save again changes nothing, so it
  can be queued offline and resent.
- After a sign-off a late save still lands: new ticks are added and the
  assigned record recounted (the snapshot is never rewritten), `p_undone` is
  ignored, `submitted` is true.
- Phone and iPad on one shift. A phone save (`run_save`, `run_submit`) sends
  the whole `ticks` object it knows; the server keeps every key of
  `kiosk_ticks` on top of it, so a phone that has not seen the iPad's ticks
  cannot drop them. A phone that starts on a punch whose run the iPad made
  takes that run over (see `run_start`). The phone's page shows the iPad's
  ticks the way it shows any tick made elsewhere, from the board.
- The dashboard needs nothing new: these runs are ordinary runs (in progress
  until the sign-off), their ticks carry times, and "Ticked so far" in the run
  drawer lists them.

### Kiosk admin (the same rows from the iPad)

Migration `20261208140000_studio_ops_kiosk_assign.sql`. The time clock iPad's
admin screen and the dashboard's Shift Tasks page read and write the same
`studio_ops_assignments` rows through the same RPCs, so each mirrors the other.
Nothing is copied: a change made on one shows on the other at its next read
(the dashboard reads again every 15 seconds while it is in front, and when it
comes back into view).

- **Who.** `assign_list`, `assign_save`, `assign_delete`, `assign_skip`,
  `assign_override`, `assign_library`, `assign_history` and `editor_check`
  answer for a caller holding `studio_ops` or `time_clock`
  (`app_private.studio_ops_can_assign()`); anyone else gets `forbidden`.
  `followthrough` and the editors list stay `studio_ops` only, the kiosk RPCs
  `time_clock` only.
- **Badge to save.** Migration `20261208160000`. The four writes
  (`assign_save`, `assign_delete`, `assign_skip`, `assign_override`) take a
  last argument `p_badge text default null`: the tag of the badge scanned to
  confirm the change. A caller holding `studio_ops` (the dashboard) needs
  none. A caller holding only `time_clock` (the iPad's account) must send the
  badge of someone on the slug's editors list, or nothing is written:
  no badge, or a blank one, is `badge-required`; a badge that is not an
  editor's is `not-editor`. A badge is an editor's when exactly one active,
  not deleted time clock employee has that tag (trimmed, compared exactly)
  and that employee is on the list. When a badge is sent, the change is
  stamped and logged under that person: `updated_by_name` is their full
  name. A `studio_ops` caller that sends a badge is held to the same check.
  Order: `forbidden`, then the badge (`badge-required`, or with a badge
  `no-manual` then `not-editor`), then the RPC's own checks. Reads take no
  badge.
- **Not overwriting each other.** `assign_save` takes an optional
  `if_updated_at` in `p_assignment`: the `updated_at` of the row as the caller
  loaded it (send the string back as received). It is read and removed before
  the rules of "Assignments" run, so it is the one extra key a save accepts.
  A value that is not a timestamp string is `bad-assignment`; null or absent
  means no check (last write wins, as before). With an `id`, when the stored
  row's `updated_at` is not that stamp (they differ by a millisecond or more),
  nothing is written and the answer is
  `{ ok: false, reason: "changed", assignment }` with the row as stored now.
  Order: `forbidden`, `no-manual`, a bad stamp, the assignment rules,
  `not-found`, `changed`. Without an `id` the stamp is ignored. Every change
  to a row (save, skip, override) moves its `updated_at` forward by at least
  2 ms, so a client that keeps dates to the millisecond can still send one
  back. `assign_skip` and `assign_delete` take no stamp: a skip only adds or
  removes one date, and a delete of a row already gone is `ok`.

```
studio_ops_assign_override(p_slug text, p_id uuid, p_date date, p_assignment jsonb,
                           p_badge text default null)
  ok   -> { ok: true, assignment: Assignment,     // the new one-day row
            original: Assignment }                // the repeating row, now skipping p_date
  fail -> { ok: false, reason: "forbidden" | "no-manual" | "not-found" | "bad-assignment"
                              | "bad-task" | "bad-employee" | "too-many" }
        | { ok: false, reason: "changed", assignment: Assignment }

studio_ops_assign_library(p_slug text)
  ok   -> { ok: true, groups: [ { id, title, part, tasks: [ { id, text } ] } ] }
  fail -> { ok: false, reason: "forbidden" | "no-manual" }
```

- `assign_override`: "change this task on this day only". The repeating row
  `p_id` gets `p_date` added to its `skip_dates`, and a `once` row on `p_date`
  is created from `p_assignment`, in one transaction (both or neither).
  `p_assignment` holds the fields of an assignment (`task_id` or `text`,
  `shift`, `at_time`, `note`, `employee_id`) under the rules of a save; its
  `id`, `repeat`, `on_date`, `weekdays`, `starts_on`, `ends_on` and
  `skip_dates` are ignored, and any other key is `bad-assignment`.
  `if_updated_at`, when given, is checked against the repeating row. Order:
  `forbidden`, `no-manual`, `not-found`, `bad-assignment` (a `once` row, a null
  date, a date the row does not apply on, or a payload that is not an object),
  a bad stamp, `changed`, the rules of the new row (`bad-assignment`,
  `bad-task`, `bad-employee`), `too-many`. The new row has its own id, so a
  tick already made on the repeating task that day does not carry to it.
  To undo: `assign_delete` the one-day row and `assign_skip(..., false)` the
  date.
- `assign_library`: every task a save accepts as `task_id` (any part; not
  `remind`, not `checklist: false`), grouped by its tasks block (`id` and
  `title` are the block's, `""` when it has none). Groups come in the order of
  the dashboard's "Pick from the manual": by part (opening, shift, cleaning,
  weekly, closing), then the block's numeric `order` (blocks without one
  last), then document position; tasks in block order. A task whose `part` is
  `opening` or `closing` has its shift fixed by the part. The same groups and
  tasks as `groupLibrary(doc)` in `src/lib/dashboard/studioOps.js`, for a
  client that does not read the manual document.
- "This day or every day" on a repeating task maps to: every day, `assign_save`
  with its `id` (or `assign_delete`); this day only, `assign_override` (or
  `assign_skip` to take it off that day). A `once` row has only "this day".

#### iPad editors

Table `studio_ops_editors (slug, employee_id, added_at, added_by,
added_by_name)`, one row per time clock employee whose badge may save a
change on the iPad, per slug. No direct access for any role; removing the
employee removes the row. Managed from the dashboard's Shift Tasks page.

```
studio_ops_editor_check(p_slug text, p_badge text)           // studio_ops or time_clock
  ok   -> { ok: true, id: uuid, name: "Full Name" }
  fail -> { ok: false, reason: "forbidden" | "not-editor" }

studio_ops_editors_list(p_slug text)                         // studio_ops only
studio_ops_editors_set(p_slug text, p_employee_id uuid, p_on boolean)
  ok   -> { ok: true,
            editors: [ { id, name, added_at, added_by_name } ],   // by name
            people:  [ { id, name } ] }       // every active employee, by name
  fail -> { ok: false, reason: "forbidden" | "no-manual" | "bad-employee" }
```

- `editor_check` lets the iPad say "this badge cannot change the list" as
  soon as it is scanned, before the person edits anything. It writes nothing.
  The write still checks the badge again.
- `editors_set`: `p_on` true (or null) adds the employee, false removes them;
  adding one already there, or removing one who is not, is `ok`. Only an
  active, not deleted employee can be added, else `bad-employee`. Any role
  (instructor, coordinator, both) can be an editor. A change takes effect on
  the next save.

#### Change log

Table `studio_ops_assignment_log`, written by a trigger on
`studio_ops_assignments`, so every insert, update and delete of a row is
kept whatever made it: the dashboard, the iPad, or a script. One row per
change with the time, the signed-in account (`actor_id`, `actor_name`), the
badge holder when a badge confirmed it (`editor_id`, `editor_name`), `via`
(`web` for a signed-in account without a badge, `kiosk` with a badge, `system`
with no account), and the row before and after (without `updated_at` and
`updated_by_name`). An update that changes nothing else is not logged. No
direct access for any role; rows are never removed with their assignment.

```
studio_ops_assign_history(p_slug text, p_limit integer default 100,
                          p_before bigint default null)      // studio_ops or time_clock
  ok   -> { ok: true, entries: [ {
              id, at, by: "Full Name" | null, via: "web" | "kiosk" | "system",
              action: "added" | "removed" | "changed" | "skipped" | "unskipped",
              title: string, dates: [ "YYYY-MM-DD" ],
              before: Assignment | null, after: Assignment | null } ] }
  fail -> { ok: false, reason: "forbidden" | "no-manual" }
```

- Newest first. `p_limit` 1 to 200 (out of range is clamped, null is 100).
  `p_before`: only entries with a smaller `id`, to page back.
- `by` is the badge holder when there was one, else the account's name, else
  null. `title` is the task's own words, or the manual task's text as it reads
  now. `action` is `skipped` or `unskipped` when the only difference is dates
  added to or taken off `skip_dates` (`dates` lists them), else `changed`.
  "This day only" on a repeating task shows as two entries: the new one-day
  task `added`, and the repeating one `skipped` for that date.

### Grants and module

Public RPCs: `anon, authenticated`. Dashboard and kiosk RPCs: `authenticated`
only. Holders of `studio_ops` read and delete `studio_ops_runs` and read
`studio_ops_assignments` directly under RLS. Adding the module key touches four
places: the `profile_modules_module_check` constraint, `MODULES` in
`src/lib/dashboard/modules.js`, `navItems` in `DashboardApp.svelte`, and
`MODULE_KEYS` in `supabase/functions/marketing-users/index.ts` (which then needs
a redeploy).

## Time Clock link

For whoever writes the Swift side of the time-clock iPad. The kiosk already
signs in as an `authenticated` user holding `time_clock` and syncs
`timeclock_employees` and `timeclock_punches` (ids are the kiosk's own UUIDs).
Use slug `studio` (or `studio-dev` for tests).

1. Plan: call `studio_ops_kiosk_plan` when the app starts, at each coordinator
   clock-in, and every few minutes while online; cache the answer for offline
   use. `assigned` is today's resolved list (every item, including tasks for
   one coordinator whether or not they are clocked in; show one whose `when`
   is `opening` only to someone who opened and `closing` only to someone
   closing, and show an item only when its `employee_id` is null or equals
   the punch's employee; `time` and `note` may be shown with it); `day` is who
   already did what today, by key; `runs` tells
   what each linked run has ticked so far and whether it is signed off.
2. At clock-out of a COORDINATOR punch, show the applicable assigned tasks,
   let them tick what they did, and if any stay unticked ask for a short note
   (never block clock-out). Then call:

   ```
   studio_ops_kiosk_signoff(
     p_slug      => 'studio',
     p_punch_id  => <the punch's id>,
     p_opened    => <true if they opened>,
     p_closing   => <true if they closed>,
     p_done      => <keys they ticked: the items' `key`, an assignment id>,
     p_skip_note => <their note, or null>,
     p_at        => <when they signed off, device time>)
   ```

   Queue it when offline and send it later: it is idempotent and keyed on the
   punch, so resending the same call is harmless (`already: true`, nothing
   rewritten).
3. Rules the server applies:
   - The punch must exist, be a coordinator punch and not be deleted; open or
     already closed both work (the punch may have synced first). Else
     `bad-punch`, which will not get better on retry: drop it.
   - `p_done`: at most 400 keys, each matching `^[a-z0-9][a-z0-9-]{1,59}$`,
     else `bad-done` (also when the run would end up with more than 400 ticks).
     A well-formed key of a task for another coordinator is ignored, never
     an error, and is not counted.
     Every check runs before a run is created, so a refused call leaves
     nothing behind and changes nothing.
   - `p_at` null, or more than 5 minutes in the future, becomes the server's
     now. A new run gets `shift_date` = the Chicago date of the punch's
     `clock_in_at`, so a late sync, or a shift that ran past midnight, is
     still filed on the day it started.
   - The run for `(slug, punch)` is found or created (`source 'kiosk'`, names
     from the employee). Parts become the union of what the run had and the
     flags. Every key in `p_done` not already ticked is ticked at `p_at`;
     existing ticks (for example from the web checklist on a phone) are kept.
     A non-empty `p_skip_note` replaces the stored note.
   - A run not yet submitted is submitted (snapshot, assigned record, counts),
     `already: false`. A run already submitted (`already: true`) is updated and
     its assigned record and counts recomputed only when new ticks, new parts
     or a new note arrived; its snapshot is never rewritten.
4. A coordinator who used `/checklist` on a phone and linked it to the same
   punch already has a run; the kiosk sign-off merges into it and submits it.
   After that, the phone's next save answers `submitted` and the board drops
   the punch from `on_shift`.

## Client API (`src/lib/opsManual/`)

- `schema.js`
  - `validateManual(doc) -> { ok, errors[], warnings[] }` (the limits and id
    rules above; warnings are unknown keys and HTML-looking text, never fatal)
  - `checklistFrom(doc, parts) -> [ { part, label, scope, groups: [ { id,
    title, tasks: [ { id, text, items, lead, remind } ] } ] } ]` (parts and
    groups left empty are dropped)
  - `progressOf(checklist, ticks, board) -> { done, total, byPart: { <part>:
    { done, total } } }`
  - `taskDone(task, scope, ticks, board) -> null | { at, name, mine }` (for
    the "Ana, 9:12 AM" line)
  - `validateAssignment(a, doc?) -> { ok, assignment, errors[], reason }`
    (`assignment` normalised as stored, without the read-only keys; `reason`
    null, `"bad-assignment"` or `"bad-task"`; the task check runs only with
    `doc`)
  - `cleanDate(value) -> "YYYY-MM-DD" | null`, `isoDow(date) -> 1..7 | 0`
  - `assignableTasks(doc) -> Map<task id, { text, part, group_id,
    group_title, pos }>` (`pos` = document order)
  - `appliesOn(assignment, date) -> boolean`
  - `resolveAssignments(doc, assignments, date) -> [ Resolved ]` (same output
    and order as the server)
  - `assignedFor(assigned, parts, punchId?) -> [ Resolved ]` (the
    applicability filter; a board item with `for_punches` applies only when
    `punchId` is in it)
  - `forPunch(item, punchId)`, `forEmployee(assigned, employeeId)` (the same
    rule on a board item and on a resolved item)
  - `assignedProgress(assigned, ticks, board, punchId?) -> { done, total, open: [
    Resolved ], rows: [ { ...Resolved, done: null | { at, name, mine } } ] }`
  - `restChecklist(checklist, assigned) -> checklist` (assigned task ids
    removed, empty groups and parts dropped; reminders stay)
  - `snapshotTicks(ticks, assigned) -> ticks` (snapshot crediting, above)
  - `describeRepeat(assignment) -> "This day only" | "Every day" | "Every
    weekday" | "Every Monday and Friday"`, plus " from Dec 8" and " until Dec
    20" when bounded
  - `formatTime("14:30") -> "2:30 PM"` (`""` for anything else),
    `joinWords(list)`
  - constants `PARTS`, `PART_LABELS`, `PART_SCOPES`, `PICKABLE_PARTS`, `ID_RE`,
    `LIMITS`, `ASSIGNED_PART` (`"assigned"`), `ASSIGN_SHIFTS`, `REPEATS`,
    `UUID_RE`, `ASSIGN_LIMITS` (`{ text: 200, note: 80, skips: 60, perSlug:
    300, rangeDays: 62 }`)
- `text.js` `segments(text) -> [ { kind: "plain"|"bold", text } | { kind:
  "link", text, href, bold, external } ]` and `plain(text)`. Render each
  segment as a text node (or an `<a>` for links); never `{@html}`.
- `remote.js` `fetchManual()`, `fetchBoard()`, `startRun({ name, parts,
  punchId })`, `saveRun({ ticks, parts, handoffNote, staffNote, skipNote })`,
  `resumeRun()`, `resumeLinked(punchId)`, `submitRun({ ...same as save })`,
  plus `storedRun()`, `clearRun()`, `punchRun(punchId)`, `savedName()`,
  `saveName(name)`, `rememberedMe()`, `rememberMe(name)`, `opsSlug()`, `localMode()`, `localDriverClient()`.
  Answers come back exactly as the RPCs give them (snake_case). Nothing
  throws: a dead network, a timeout (12 s) or a reason the RPC does not list
  is `{ ok: false, reason: "network" }`, missing config `{ ok: false, reason:
  "config" }`, and a run call with no stored run `{ ok: false, reason:
  "no-run" }`. `startRun` with a `punchId` that is not a UUID answers
  `bad-punch` without calling. The current run's id and token live in
  localStorage under `lsp.opsManual.<slug>.run`; the coordinator's name under
  `lsp.opsManual.name`. `startRun` stores both on success (an empty name is
  not stored). The stored run also keeps `punch_id` (null for a typed-name
  run), so a reload knows which punch the run belongs to. Run calls take `{
  runId, token }` to override the stored run.
- Who this phone remembers, `lsp.opsManual.<slug>.me`: `{ name, at }`.
  `/checklist` writes it (`rememberMe`) when a run is started or resumed by
  tapping a name, and when a typed-name run starts. `rememberedMe()` answers
  the name, or "" and removes the entry when it is older than 120 days or
  malformed. `clearRun()` does not touch it, and there is no control to
  forget it: tapping another name replaces it. When exactly one `on_shift`
  name matches it, the start screen reads "Welcome back, Ana R." with "Tap
  your name to start today's checklist.", that person's button first, then
  "Not you? Pick your name." (only when others are on shift) and the other
  names. Otherwise the screen is unchanged. Nothing starts on its own. "I'm
  not on this list" fills the name field with it.
- The punch map, `lsp.opsManual.<slug>.punchRuns`: `{ "<punch id>": {
  run_id, token, started_at } }`, every linked run this device started (the
  server hands that token out once). A successful linked `startRun` writes
  its entry. Entries whose `started_at` is more than 36 hours old are pruned
  on every read, and only the newest 10 are kept. `clearRun()` ("Start over",
  leaving the run) does not touch it. `punchRun(punchId)` reads an entry;
  `resumeLinked(punchId)` resumes with its token (`no-run` without an entry)
  and on success makes it the current run.
- Dead runs: any answer that means the run is dead (`not-found`,
  `submitted`, `stale` from save, resume or submit), and a successful submit,
  forget that run: as the current run when it is the current one, and its
  punch map entry. Other answers keep both.
- On `/checklist`, tapping a name (or a shift choice on the `?punch=` deep
  link) whose punch is in the map resumes that run instead of starting, and
  an opening or closing choice made on the start screen is applied through
  the next save. When `startRun` answers `in-use` the start screen says
  "Ana R. already has a checklist open on another phone. Carry on there.
  If that phone is gone, tap I'm not on this list and type your name." and the list
  stays usable for anyone else; there is no way to take the run over.
  `stale` on a save or submit returns to the start screen with "That
  checklist was from an earlier shift, so it has closed. Start a new one
  below."
- The work behind `remote.js` is in `api.js` (calls, reasons, storage; takes the
  client as an argument so tests can fake it) and `localDriver.js` (the
  `?local=1` stand-in).
- DEV only (each branch guarded on `import.meta.env.DEV` so a production build
  drops it): `?slug=studio-dev` picks the dev slug; `?local=1` uses the local
  driver (below).

### Local driver (`?local=1`)

- Reads the manual from `/private/ops-manual/content.json` and the seed
  assignments from `/private/ops-manual/assignments.json`; uses slug
  `local-preview`.
- Answers every RPC in this file (public, dashboard and kiosk) with the same
  shapes and reasons as the server. `localDriverClient()` returns it, so the
  dashboard can pass it to the `studioOps.js` assignment calls; its `rpc()`
  result can be awaited directly or through `.abortSignal()`.
- Runs live in localStorage under `lsp.opsManual.local.runs`; assignments
  under `lsp.opsManual.local.assignments` (`{ <slug>: [ Assignment ] }`).
  Until the first edit of a slug its seed rows stand in, each checked like a
  save, with fixed ids (`seedAssignmentId(n)` =
  `00000000-5eed-4000-8000-<n, 12 digits>`, n from 1 in file order) and
  `created_at` `2026-01-01T00:00:00.<n, 6 digits>Z`, so ticks on them survive
  a reload. The first edit stores the whole list. `reset(slug)` forgets the
  slug's runs and assignment edits.
- The time clock is faked by `LOCAL_PUNCHES`: two invented coordinators, "Test
  Ana R." and "Test Beto M.", with fixed punch ids, clocked in 3 and 2 hours
  before now and never clocked out. Every caller holds both modules. Its
  employees are one coordinator per punch's employee (or `employees`), so
  `bad-employee`, `coordinators` and the person rules match the server.
  `/checklist?local=1` and the dashboard preview (`practice: true`) add one
  invented task for Test Beto M. only (`PRACTICE_PERSONAL`). The
  driver and the punch map share one browser's localStorage, so to see
  `in-use` start a linked run, then remove
  `lsp.opsManual.local-preview.punchRuns` (the "other phone" has no token)
  and tap the same name again.
- Exports for tests: `createLocalDriver({ loadContent, loadAssignments?,
  storage, now?, punches?, modules?, employees?, practice? })`,
  `LOCAL_PUNCHES`, `PRACTICE_PERSONAL`, `seedAssignmentId`,
  `shortName`, `fullName`, `isoWeekday`, `chicagoDate`, `weekStartOf`,
  `normalizeTick`, `cleanParts`, `cleanTicks`, `cleanNote`, `buildSnapshot`,
  `buildAssignedRecord`, `assignedDone`.

### Seed file (`private/ops-manual/assignments.json`)

A JSON array of at most 300 assignments in the shape of "Assignments",
without `id` (the database makes ids) and without the read-only keys. File
order is kept as `created_at` order. Each entry is checked with
`validateAssignment(a, content)`, so a `task_id` must be assignable in
`content.json`. An optional `employee_id` (a time clock employee's uuid)
makes it a task for that coordinator; the push does not check the role, and
the database refuses an id that does not exist.

## Dashboard helpers (`src/lib/dashboard/studioOps.js`)

Nothing throws; every data call answers `{ ..., error }` with `error` a plain
sentence or null.

- `loadRuns(supabase, { slug, sinceDate }) -> { rows, error }` (columns
  `RUN_COLUMNS`, now with `employee_id, punch_id, employee_name, source,
  skip_note, assigned_count, assigned_done`)
- `loadSnapshot(supabase, id) -> { snapshot, assigned, error }`
- `deleteRun(supabase, id) -> { error }`
- `loadManual(supabase, slug) -> { content, error }`
- `loadAssignments(supabase, { slug, from, to }) -> { today, assignments,
  days: { "YYYY-MM-DD": [ item ] }, coordinators: [ { id, name } ], error,
  reason? }` (`studio_ops_assign_list`)
- `saveAssignment(supabase, { slug, assignment, ifUpdatedAt }) -> {
  assignment | null, error, reason? }` (creates without `id`, replaces with
  it; `ifUpdatedAt` is sent as `if_updated_at`, and reason `changed` means
  someone else changed the row first)
- `deleteAssignment(supabase, { slug, id }) -> { error, reason? }`
- `skipAssignment(supabase, { slug, id, date, skip = true }) -> {
  assignment | null, error, reason? }`
- Each assignment reason gets its own sentence in `error` (`bad-assignment`,
  `bad-task`, `bad-employee`, `not-found`, `too-many`, `bad-range`, and
  `badge-required`, `not-editor`, which the website never meets because it
  sends no badge); other reasons read as in every dashboard call.
- `loadHistory(supabase, { slug, limit = 50, before = null }) -> { entries,
  error, reason? }` (`studio_ops_assign_history`; `HISTORY_PAGE` is 50;
  `before` is the smallest entry id already shown)
- `loadEditors(supabase, { slug }) -> { editors, people, error, reason? }`
  and `setEditor(supabase, { slug, employeeId, on = true })` (same answer,
  the lists after the change) for `studio_ops_editors_list` and
  `studio_ops_editors_set`; `bad-employee` reads "That person is no longer on
  the time clock, so they cannot be given access."
- `describeChange(entry, { today, coordinators, doc? })` in `shiftTasks.js`
  turns one log entry into `{ who, verb, title, rest, sentence, details,
  when, where }` for the "Changes" tab (`ChangeHistory.svelte`); the "iPad
  access" tab is `IpadEditors.svelte`.
- `loadFollowthrough(supabase, { slug, from, to }) -> { rows, error }`
- `groupLibrary(doc) -> [ { id, title, part, label, tasks: [ { id, text,
  items } ] } ]` (assignable tasks by tasks block, checklist order, all parts)
- `summariseFollowthrough(rows) -> [ { key, name, shifts, signedOff,
  withOpen, unexplained, noSignoff } ]` (`withOpen`: signed-off shifts that
  left assigned tasks undone; `unexplained`: those without a note; sorted by
  `unexplained`, then `noSignoff`, both descending, then name)
- `weekOf(dateStr) -> [ 7 × "YYYY-MM-DD" ]` (Monday first)
- `whenLabel(when)` ("Opening shift", "Closing shift", else ""), plus
  the existing readers and formatters (`groupSnapshot`, `doneLine`,
  `tableRow`, `summarize`, Chicago time helpers).
- The Shift Tasks view's pure helpers (week strip, library ticks and skips,
  the editor form and its problems, the Repeating tab's groups, the wording)
  are in `src/lib/dashboard/shiftTasks.js`, tested by
  `test/shiftTasks.test.mjs`.

## Proof without production

The migration was exercised in PGlite (in-memory Postgres, not in the repo) with
stubbed Supabase roles, `auth.uid()`, `app_private.has_module`, the
`profile_modules` constraint, `profiles`, and `timeclock_employees` /
`timeclock_punches` with their real columns (283 checks). Covered: the
original paths (manual get, start/save/resume/submit, wrong tokens, double
submit, bad ticks and parts, history), the migration applying twice (and
dropping the draft plans table), forbidden callers and anon denied on
dashboard and kiosk RPCs, every bad-assignment and bad-task shape with the
client validator agreeing, normalisation (weekdays, skips, time, note,
fields of other repeats dropped, opening and closing tasks losing `shift`),
update and `not-found`, `too-many` at 300, `bad-range` and the list's day
order, the resolver's order (when, time, document order, created_at) and
skipped tasks, skip and bring back (`bad-assignment` on a once, the 60 cap),
delete, board `assigned` and `on_shift` (name format, order, no employee
data, closed / deleted / instructor / stale / signed-off punches left out),
punch-linked start, `in-use` on a second start and on the insert-conflict
path (driven by switching the pre-check off in a copy of the function) with
the first token still resuming and saving and no token or note ever in a
refused answer, `signed-off`, `bad-punch`, the cap (150 unlinked starts,
older days, linked starts and the kiosk exempt; the advisory lock is
checked to be in place, since one connection cannot race it), `shift_date` from the
clock-in for a shift that starts before midnight (web and kiosk) with the
snapshot, assigned record and day-scope credit resolved for that date and
followthrough agreeing, `stale` on save and submit changing nothing,
`latest_ticks` equal to the old parser version on 80 seeded runs over 56
windows and malformed legacy values skipped without raising, kiosk
`bad-done` leaving no run and no change,
submit writing `assigned` with separate ticks per assignment and `done_by`,
snapshot crediting, opening and closing applicability, kiosk plan, kiosk
sign-off creating a run, merging into a web run, idempotent repeats, late
ticks and notes, clamped and late-synced `p_at`, followthrough rows
(signed-off, in-progress, none, typed-name), a manual edit removing an
assigned task, table privileges (anon cannot read assignments, runs or
employee tables; module-less users see no assignments; nobody writes them
directly), the real content and seed resolved by both resolvers for 14 days
and found equal, and the `assignments-push` statement (refusal, `--force`,
order kept). The same behaviour runs against the local driver in
`test/api.test.mjs`.

`20261206170000_studio_ops_person_tasks.sql` was applied on top of that
migration (twice, to prove it reruns) and every case above was run again,
with exact-shape checks widened only by the new keys (364 checks in all).
Added: `bad-employee` (unknown, deleted, instructor; inactive allowed) and
its place in the check order, the `coordinators` list, the board listing a
person's task only while they have an open coordinator punch, no
`employee`, `rfid`, `pin` or `email` text in any anonymous answer (board,
start, resume, save, submit), counts for the person's run, another person's
run and a typed-name run (assigned record, counts, snapshot credit,
follow-through), another person's tick dropped on save and submit and never
crediting the day lists (also a tick stored before the task became
someone's), the kiosk plan's `employee_id` and a kiosk sign-off ignoring
another person's key while `bad-done` is unchanged, an old client's save
(no `employee_id`) making the task for anyone again, the cascade when an
employee row is deleted, order unchanged, and the new private helpers denied
to `anon` and `authenticated`.

## Editing the manual and the seed assignments

```
node scripts/ops-manual.mjs check                     # validate content.json, and assignments.json against it
node scripts/ops-manual.mjs status     [--slug s]     # what is live, when it changed
node scripts/ops-manual.mjs push       [--slug s]     # replace the live document (history keeps the old one)
node scripts/ops-manual.mjs pull       [--slug s]     # rebuild the working copy from live
node scripts/ops-manual.mjs assignments-push [--slug s] [--force]   # store the seed assignments
```

`push` upserts the row directly through the Management API (no owner-only
function); the trigger files the old document. It prints section and task ids
added, removed and edited, never text. `pull` copies a differing
`content.json` to `content.before-pull.json` before overwriting it. Slugs are
limited to `studio` and `studio-dev`.

`check` also validates `assignments.json` (when present): a JSON array, at
most 300, no `id`, every entry through `validateAssignment` with the content
(so every `task_id` is assignable). It prints the count by repeat, how many
assignable tasks are used, and the count per repeat in words ("Every day",
"Every Monday and Friday"), never task text. `assignments-push` runs the
check, then refuses when the slug already has any assignment, because those
may hold a chair's edits; `--force` deletes them first. It inserts every
entry in one statement with `created_at` in file order and `updated_by_name
= 'ops-manual script'`, and prints the counts by repeat.

Preview first with `astro dev` and `/operations/?local=1`. A content edit needs
only a `push`, never a deploy. The Google Doc is the staff's own copy: when it
changes, bring the change into `content.json` and push. Removing a task an
assignment uses is safe: the resolver skips it, and `check` reports it so the seed
can be fixed.
