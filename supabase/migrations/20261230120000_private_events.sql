-- Private events: form requests, the events themselves, who teaches them, and
-- a record of every email sent to an instructor about one.
--
-- One flow, in the Private Events tab of Studio Spaces:
--   request received > review > assign an instructor > notify > done
--
--   private_event_requests     answers from the public /privateevents form,
--                              pushed by an Apps Script webhook. The client's
--                              name, email, phone and own words live only here.
--   private_events             the event staff are planning. It can start from
--                              a request or be typed in by hand.
--   private_event_instructors  who is on it, and what they answered.
--   private_event_notices      one row per email to an instructor: what it
--                              said, who sent it, and whether it went out.
--
-- Safety
--   - Every table has row level security and only the Studio Spaces module can
--     read it. Nobody writes to the tables directly: all changes go through
--     the functions below, which check the module themselves.
--   - What an instructor email may contain is one fixed list, in
--     app_private.private_event_email_details. The request's contact details,
--     the raw answers and the internal notes are not on it.
--   - Pay is not stored here. Do not add it.
--
-- Additive only: no existing table, function or row changes. To take it out,
-- drop the four tables and the functions named here, and delete the setting
-- 'private_event_request_secret'.

-- Shared secret the form's Apps Script must send (as for event_requests).
insert into app_private.settings (key, value)
select 'private_event_request_secret', gen_random_uuid()::text
where not exists (
  select 1 from app_private.settings where key = 'private_event_request_secret'
);

-- ---------------------------------------------------------------------------
-- 1. Requests from the form. Date, guest count and time are free text on the
-- form, so they are kept exactly as written and never turned into dates here:
-- staff confirm the real date and time when they review.
-- ---------------------------------------------------------------------------
create table if not exists public.private_event_requests (
  id uuid primary key default gen_random_uuid(),
  response_id text not null unique check (char_length(btrim(response_id)) between 1 and 300),
  submitted_at timestamptz not null default now(),
  contact_name text,
  email text,
  phone text,
  organization text,
  event_type text,
  date_text text,
  guests_text text,
  time_text text,
  setting_text text,
  catering_text text,
  notes text,
  heard_text text,
  -- Every answer by question title, so a question added to the form later is
  -- not lost.
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'new'
    check (status in ('new', 'approved', 'declined', 'withdrawn')),
  needs_instructor boolean,
  decided_by uuid references public.profiles(id) on delete set null,
  decided_by_name text,
  decided_at timestamptz,
  decision_note text check (decision_note is null or char_length(decision_note) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint private_event_requests_needs_check
    check (status <> 'approved' or needs_instructor is not null)
);

create index if not exists private_event_requests_status_idx
  on public.private_event_requests (status, submitted_at desc);
create index if not exists private_event_requests_decided_by_idx
  on public.private_event_requests (decided_by);

-- ---------------------------------------------------------------------------
-- 2. Events.
-- ---------------------------------------------------------------------------
create table if not exists public.private_events (
  id uuid primary key default gen_random_uuid(),
  request_id uuid unique references public.private_event_requests(id) on delete set null,
  event_name text not null check (char_length(btrim(event_name)) between 1 and 200),
  -- Studio time (America/Chicago), like class_schedule_slots. A request can be
  -- approved before the client has settled on a date, and a past event can be
  -- logged when nobody knows the time, so these may be empty. Nobody can be put
  -- on an upcoming event before the date, start, length and place are known.
  event_date date,
  start_time time,
  duration_minutes integer check (duration_minutes between 10 and 720),
  format_name text check (format_name is null or char_length(btrim(format_name)) between 1 and 120),
  place text
    check (place in ('La Villita Room', 'Gage Park Room', 'Event space', 'Off site')),
  address text check (address is null or char_length(address) <= 300),
  travel_minutes integer not null default 0 check (travel_minutes between 0 and 300),
  -- Handbook: there 15 minutes before and 15 minutes after.
  arrive_minutes integer not null default 15 check (arrive_minutes between 0 and 240),
  stay_minutes integer not null default 15 check (stay_minutes between 0 and 240),
  -- Who the group is, to find someone who has taught a group like it.
  audience text[] not null default '{}'
    check (audience <@ array['beginners', 'kids', 'seniors', 'chair', 'spanish']::text[]),
  -- The group joined a class that was already on the schedule. That hour is in
  -- the class history, so it is not counted again as a private event, and the
  -- class is not a conflict with it.
  in_class boolean not null default false,
  -- 0: only the space, no instructor.
  instructors_needed smallint not null default 1 check (instructors_needed between 0 and 10),
  headcount integer check (headcount is null or headcount between 1 and 10000),
  status text not null default 'planning'
    check (status in ('planning', 'confirmed', 'done', 'cancelled')),
  bring text check (bring is null or char_length(bring) <= 1000),
  note_to_instructor text check (note_to_instructor is null or char_length(note_to_instructor) <= 2000),
  internal_notes text check (internal_notes is null or char_length(internal_notes) <= 4000),
  -- Goes up with every edit, so two people cannot overwrite each other.
  version integer not null default 1,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint private_events_travel_check check (place = 'Off site' or travel_minutes = 0),
  constraint private_events_date_check check (
    status in ('planning', 'cancelled')
    or (status = 'done' and event_date is not null)
    or (event_date is not null and start_time is not null and duration_minutes is not null and place is not null)
  ),
  -- A group in a regular class: the instructor comes and goes as they always do.
  constraint private_events_in_class_check
    check (not in_class or (place in ('La Villita Room', 'Gage Park Room') and arrive_minutes = 0 and stay_minutes = 0))
);

create index if not exists private_events_date_idx on public.private_events (event_date, status);
create index if not exists private_events_created_by_idx on public.private_events (created_by);

create table if not exists public.private_event_instructors (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.private_events(id) on delete cascade,
  -- Null for someone who is not on the roster (or was deleted from it): the
  -- name stays.
  instructor_id uuid references public.studio_instructors(id) on delete set null,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  position smallint not null default 0,
  reply text not null default 'waiting' check (reply in ('waiting', 'accepted', 'declined')),
  reply_at timestamptz,
  reply_by_name text,
  -- What a no was for. After the event moves they can be asked again.
  no_date date,
  no_start time,
  -- Being picked is not the same as having taught. Set when the event is
  -- marked done: true taught, false did not, null nobody has said. A done
  -- event with no "true" has an unknown teacher.
  taught boolean,
  created_at timestamptz not null default now(),
  unique (event_id, instructor_id)
);

create index if not exists private_event_instructors_instructor_idx
  on public.private_event_instructors (instructor_id);

create table if not exists public.private_event_notices (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.private_events(id) on delete cascade,
  instructor_id uuid references public.studio_instructors(id) on delete set null,
  instructor_name text not null,
  email text,
  kind text not null check (kind in ('assign', 'update', 'cancel')),
  -- sending: handed to the mailer, no answer yet
  -- sent:    the mailer said it went out
  -- failed:  it did not go out
  -- unknown: the mailer never answered, so someone has to look
  -- by_hand: no email. Staff told them by text, by phone or in person
  -- undone:  was by_hand, pressed by mistake. Kept, and counts for nothing
  status text not null default 'sending' check (status in ('sending', 'sent', 'failed', 'unknown', 'by_hand', 'undone')),
  details jsonb not null,
  error text,
  sent_by uuid references public.profiles(id) on delete set null,
  sent_by_name text,
  created_at timestamptz not null default now(),
  finished_at timestamptz,
  constraint private_event_notices_email_check
    check (status in ('by_hand', 'undone') or email is not null)
);

create index if not exists private_event_notices_event_idx
  on public.private_event_notices (event_id, instructor_id, created_at desc);
create index if not exists private_event_notices_instructor_idx
  on public.private_event_notices (instructor_id);
create index if not exists private_event_notices_sent_by_idx
  on public.private_event_notices (sent_by);

drop trigger if exists set_private_event_requests_updated_at on public.private_event_requests;
create trigger set_private_event_requests_updated_at
before update on public.private_event_requests
for each row execute function public.set_updated_at();

drop trigger if exists set_private_events_updated_at on public.private_events;
create trigger set_private_events_updated_at
before update on public.private_events
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 3. Access: the Studio Spaces module reads, nobody writes directly. Supabase
-- grants new tables to anon by default, so every role is revoked by name.
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'private_event_requests', 'private_events', 'private_event_instructors', 'private_event_notices'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from public, anon, authenticated', t);
    execute format('grant select on table public.%I to authenticated', t);
    execute format('grant all on table public.%I to service_role', t);
    execute format('drop policy if exists "Spaces module can read" on public.%I', t);
    execute format(
      'create policy "Spaces module can read" on public.%I for select to authenticated using ((select app_private.has_module(''spaces'')))',
      t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- 4. Small helpers (not callable by clients).
-- ---------------------------------------------------------------------------
create or replace function app_private.require_spaces()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not coalesce((select app_private.has_module('spaces')), false) then
    raise exception 'Spaces module access required.' using errcode = '42501';
  end if;
end;
$$;

create or replace function app_private.profile_name(p_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(nullif(btrim(p.full_name), ''), p.email) from public.profiles p where p.id = p_id;
$$;

-- What an instructor email is made of. ONLY what is listed here can reach an
-- instructor. Never add the request, its contact details, or internal_notes.
create or replace function app_private.private_event_email_details(p_event_id uuid, p_instructor_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'event_name', btrim(e.event_name),
    'date', to_char(e.event_date, 'YYYY-MM-DD'),
    'start', to_char(e.start_time, 'HH24:MI'),
    'minutes', e.duration_minutes,
    'arrive_minutes', e.arrive_minutes,
    'stay_minutes', e.stay_minutes,
    'audience', to_jsonb(e.audience),
    'in_class', e.in_class,
    'format', nullif(btrim(e.format_name), ''),
    'place', e.place,
    'address', case when e.place = 'Off site' then nullif(btrim(e.address), '') end,
    'guests', e.headcount,
    'bring', nullif(btrim(e.bring), ''),
    'note', nullif(btrim(e.note_to_instructor), ''),
    'with', coalesce((
      select jsonb_agg(i.name order by i.position, i.name)
      from public.private_event_instructors i
      where i.event_id = e.id
        and i.reply <> 'declined'
        and i.instructor_id is distinct from p_instructor_id
    ), '[]'::jsonb)
  )
  from public.private_events e
  where e.id = p_event_id;
$$;

-- The same details without differences in spacing, to compare two versions: a
-- line break moved in the note is not news. changedDetails() does the same.
create or replace function app_private.private_event_plain_details(p_details jsonb)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select coalesce(jsonb_object_agg(d.key, case
    when jsonb_typeof(d.value) = 'string'
      then to_jsonb(btrim(regexp_replace(d.value #>> '{}', '[ \t\n\r\f\v\u00A0]+', ' ', 'g')))
    else d.value end), '{}'::jsonb)
  from jsonb_each(p_details) d;
$$;

-- Which email, if any, this person is due. src/lib/dashboard/privateEventFlow.js
-- (noticeState) shows the same answer on screen; this one decides.
create or replace function app_private.private_event_notice_state(p_event_id uuid, p_instructor_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  e public.private_events;
  v_row public.private_event_instructors;
  v_person public.studio_instructors;
  v_last public.private_event_notices;
  v_mail public.private_event_notices;
  v_previous jsonb;
  v_open public.private_event_notices;
  v_details jsonb;
  v_kind text;
  v_reason text;
  v_told boolean;
  v_active boolean;
  v_phone text;
  v_email text;
  v_leak boolean := false;
  v_needs text[] := '{}';
begin
  select * into e from public.private_events where id = p_event_id;
  if not found then
    raise exception 'This event is gone. Someone may have deleted it.' using errcode = 'P0002';
  end if;
  select * into v_person from public.studio_instructors where id = p_instructor_id;
  if not found then
    raise exception 'This person is not on the instructor list.' using errcode = 'P0002';
  end if;
  select * into v_row from public.private_event_instructors
  where event_id = p_event_id and instructor_id = p_instructor_id;

  select * into v_last from public.private_event_notices
  where event_id = p_event_id and instructor_id = p_instructor_id and status in ('sent', 'by_hand')
  order by created_at desc limit 1;

  -- The last email, when staff told them something themselves after it.
  select * into v_mail from public.private_event_notices
  where event_id = p_event_id and instructor_id = p_instructor_id and status = 'sent'
  order by created_at desc limit 1;

  -- An email nobody can vouch for: still going out, or never answered.
  select * into v_open from public.private_event_notices
  where event_id = p_event_id and instructor_id = p_instructor_id and status in ('sending', 'unknown')
  order by created_at desc limit 1;

  v_details := app_private.private_event_email_details(p_event_id, p_instructor_id);
  v_told := coalesce(v_last.kind in ('assign', 'update'), false);
  v_active := v_row.id is not null and v_row.reply <> 'declined' and e.status in ('planning', 'confirmed');

  if e.event_date < (now() at time zone 'America/Chicago')::date or e.status = 'done' then
    v_reason := 'past';
  elsif v_active and not v_told then
    v_kind := 'assign';
  elsif v_active and app_private.private_event_plain_details(v_last.details)
      is distinct from app_private.private_event_plain_details(v_details) then
    v_kind := 'update';
    v_previous := v_last.details;
  elsif v_active and v_last.status = 'by_hand' and coalesce(v_mail.kind, 'cancel') = 'cancel' then
    -- 'told_by_hand': nothing is due, but the details can still be emailed too.
    v_kind := 'assign';
    v_reason := 'told_by_hand';
  elsif v_active and v_last.status = 'by_hand' and app_private.private_event_plain_details(v_mail.details)
      is distinct from app_private.private_event_plain_details(v_details) then
    v_kind := 'update';
    v_reason := 'told_by_hand';
    v_previous := v_mail.details;
  elsif v_active then
    v_reason := 'already_sent';
  elsif v_told and coalesce(v_row.reply, '') <> 'declined' then
    -- They were told to come and now they are not needed: repeat what they
    -- were told, not what the event says today.
    v_kind := 'cancel';
    v_details := v_last.details;
  elsif not v_active and v_last.kind = 'cancel' and v_last.status = 'by_hand'
      and coalesce(v_row.reply, '') <> 'declined' then
    v_kind := 'cancel';
    v_reason := 'told_by_hand';
    v_details := v_last.details;
  else
    v_reason := 'not_assigned';
  end if;

  -- The client's phone or email typed into a field the instructor can see.
  if e.request_id is not null and v_kind is not null then
    select regexp_replace(coalesce(r.phone, ''), '\D', '', 'g'), lower(btrim(coalesce(r.email, '')))
      into v_phone, v_email
    from public.private_event_requests r where r.id = e.request_id;
    select coalesce(bool_or(
        (char_length(v_phone) >= 7
          and position(right(v_phone, 10) in regexp_replace(f.x, '\D', '', 'g')) > 0)
        or (v_email <> '' and position(v_email in lower(f.x)) > 0)
      ), false)
      into v_leak
    from (values (v_details ->> 'event_name'), (v_details ->> 'address'),
                 (v_details ->> 'bring'), (v_details ->> 'note')) as f(x)
    where f.x is not null;
  end if;

  -- An email cannot go out without these. 'when' is the date, start, length or
  -- place, which an event approved early may not have yet.
  if v_kind in ('assign', 'update') then
    if e.event_date is null or e.start_time is null or e.duration_minutes is null or e.place is null then
      v_needs := v_needs || 'when'::text;
    end if;
    if e.place = 'Off site' and v_details ->> 'address' is null then v_needs := v_needs || 'address'::text; end if;
    if v_details ->> 'format' is null then v_needs := v_needs || 'format'::text; end if;
  end if;

  return jsonb_build_object(
    'kind', v_kind,
    'reason', v_reason,
    'needs', to_jsonb(v_needs),
    'details', v_details,
    -- What they were told last time, so an update can say what changed.
    'previous', v_previous,
    'cause', case when v_kind = 'cancel' then
      case when e.status = 'cancelled' then 'event_cancelled' else 'not_needed' end end,
    'ask', v_kind in ('assign', 'update') and v_row.reply = 'waiting',
    'to', nullif(btrim(v_person.email), ''),
    'name', v_person.name,
    'instructor_status', v_person.status,
    'contact_leak', v_leak,
    'open_notice', case when v_open.id is not null then jsonb_build_object(
      'id', v_open.id,
      'state', case when v_open.status = 'sending' and v_open.created_at > now() - interval '3 minutes'
        then 'sending' else 'unknown' end,
      'created_at', v_open.created_at) end
  );
end;
$$;

-- Planning becomes confirmed when enough people said yes, and goes back when
-- that stops being true. An event that is only the space stays in planning.
-- Done and cancelled are set by staff only.
create or replace function app_private.sync_private_event_status(p_event_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.private_events e
  set status = s.next
  from (
    select x.id,
      case when (
        select count(*) from public.private_event_instructors i
        where i.event_id = x.id and i.reply = 'accepted'
      ) >= x.instructors_needed
        and x.instructors_needed > 0
        and x.event_date is not null and x.start_time is not null
        and x.duration_minutes is not null and x.place is not null
      then 'confirmed' else 'planning' end as next
    from public.private_events x
    where x.id = p_event_id and x.status in ('planning', 'confirmed')
  ) s
  where e.id = s.id and e.status <> s.next;
end;
$$;

-- Back to planning. After a cancellation every earlier yes is void, because
-- people were told not to come.
create or replace function app_private.reopen_private_event(p_event_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.private_event_instructors i
  set reply = 'waiting', reply_at = null, reply_by_name = null
  from public.private_events e
  where e.id = p_event_id and i.event_id = e.id and e.status = 'cancelled' and i.reply = 'accepted';
  update public.private_event_instructors set taught = null
  where event_id = p_event_id and taught is not null;
  update public.private_events set status = 'planning'
  where id = p_event_id and status in ('done', 'cancelled');
end;
$$;

-- Inserts (p_id null) or updates one event and, when p_people is given, who is
-- on it. The callers below check access, lock the row and check the version.
create or replace function app_private.write_private_event(
  p_id uuid,
  p_event jsonb,
  p_people jsonb,
  p_request_id uuid,
  -- What has to be filled in: 'plan' everything the check and the email need,
  -- 'log' (a past event) the date and place, 'draft' (an approval) the name.
  p_need text default 'plan'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid := p_id;
  v_old public.private_events;
  v_new public.private_events;
  v_place text := nullif(p_event ->> 'place', '');
  v_needed smallint := coalesce((p_event ->> 'instructors_needed')::smallint, 1);
  v_item jsonb;
  v_pos integer := 0;
  v_iid uuid;
  v_name text;
  v_row_id uuid;
  v_keep uuid[] := '{}';
  v_seen uuid[] := '{}';
  v_audience text[];
  v_in_class boolean := coalesce((p_event ->> 'in_class')::boolean, false);
begin
  if jsonb_typeof(p_event) is distinct from 'object' then
    raise exception 'The event details are missing.' using errcode = '22023';
  end if;
  if coalesce(btrim(p_event ->> 'event_name'), '') = '' then
    raise exception 'Add a name for the event.' using errcode = '22023';
  end if;
  if p_need <> 'draft' and coalesce(p_event ->> 'event_date', '') = '' then
    raise exception 'Add the date.' using errcode = '22023';
  end if;
  if p_need = 'plan' and coalesce(p_event ->> 'start_time', '') = '' then
    raise exception 'Add the start time.' using errcode = '22023';
  end if;
  if p_need = 'plan' and coalesce(p_event ->> 'duration_minutes', '') = '' then
    raise exception 'Add the length.' using errcode = '22023';
  end if;
  if coalesce(v_place, '') = '' and (p_need <> 'draft' or v_needed = 0) then
    raise exception 'Pick a place.' using errcode = '22023';
  end if;
  select coalesce(array_agg(distinct x order by x), '{}') into v_audience
  from jsonb_array_elements_text(
    case when jsonb_typeof(p_event -> 'audience') = 'array' then p_event -> 'audience' else '[]'::jsonb end
  ) as t(x);

  if v_id is null then
    insert into public.private_events (
      request_id, event_name, event_date, start_time, duration_minutes, format_name, place,
      address, travel_minutes, arrive_minutes, stay_minutes, audience, in_class,
      instructors_needed, headcount,
      bring, note_to_instructor, internal_notes, created_by
    ) values (
      p_request_id,
      btrim(p_event ->> 'event_name'),
      nullif(p_event ->> 'event_date', '')::date,
      nullif(p_event ->> 'start_time', '')::time,
      nullif(p_event ->> 'duration_minutes', '')::integer,
      nullif(btrim(p_event ->> 'format_name'), ''),
      v_place,
      nullif(btrim(p_event ->> 'address'), ''),
      case when v_place = 'Off site' then coalesce((p_event ->> 'travel_minutes')::integer, 45) else 0 end,
      case when v_in_class then 0 else coalesce((p_event ->> 'arrive_minutes')::integer, 15) end,
      case when v_in_class then 0 else coalesce((p_event ->> 'stay_minutes')::integer, 15) end,
      v_audience,
      v_in_class,
      v_needed,
      (p_event ->> 'headcount')::integer,
      nullif(btrim(p_event ->> 'bring'), ''),
      nullif(btrim(p_event ->> 'note_to_instructor'), ''),
      nullif(btrim(p_event ->> 'internal_notes'), ''),
      (select auth.uid())
    )
    returning id into v_id;
  else
    select * into v_old from public.private_events where id = v_id;
    if v_old.status = 'done'
       and (p_event ->> 'event_date')::date > (now() at time zone 'America/Chicago')::date then
      raise exception 'This event is marked done. Open it again before you move it to a later date.' using errcode = 'P0001';
    end if;
    update public.private_events set
      event_name = btrim(p_event ->> 'event_name'),
      event_date = nullif(p_event ->> 'event_date', '')::date,
      start_time = nullif(p_event ->> 'start_time', '')::time,
      duration_minutes = nullif(p_event ->> 'duration_minutes', '')::integer,
      format_name = nullif(btrim(p_event ->> 'format_name'), ''),
      place = v_place,
      address = nullif(btrim(p_event ->> 'address'), ''),
      travel_minutes = case when v_place = 'Off site' then coalesce((p_event ->> 'travel_minutes')::integer, 45) else 0 end,
      arrive_minutes = case when v_in_class then 0 else coalesce((p_event ->> 'arrive_minutes')::integer, 15) end,
      stay_minutes = case when v_in_class then 0 else coalesce((p_event ->> 'stay_minutes')::integer, 15) end,
      audience = v_audience,
      in_class = v_in_class,
      instructors_needed = v_needed,
      headcount = (p_event ->> 'headcount')::integer,
      bring = nullif(btrim(p_event ->> 'bring'), ''),
      note_to_instructor = nullif(btrim(p_event ->> 'note_to_instructor'), ''),
      internal_notes = nullif(btrim(p_event ->> 'internal_notes'), ''),
      version = version + 1
    where id = v_id
    returning * into v_new;

    -- A yes was for the old date, time, place or format. Ask again.
    if v_old.status in ('planning', 'confirmed') and (
      v_new.event_date, v_new.start_time, v_new.duration_minutes, v_new.place, v_new.format_name
    ) is distinct from (
      v_old.event_date, v_old.start_time, v_old.duration_minutes, v_old.place, v_old.format_name
    ) then
      update public.private_event_instructors
      set reply = 'waiting', reply_at = null, reply_by_name = null
      where event_id = v_id and reply = 'accepted';
    end if;
    -- A no stays on file after a move, with the date and time it was for
    -- (no_date, no_start). Without the row, someone who was emailed and said no
    -- would look like someone who still has to be told it is cancelled.
  end if;

  if v_needed = 0 then
    if jsonb_typeof(p_people) = 'array' and jsonb_array_length(p_people) > 0 then
      raise exception 'This event is only the space, so nobody can be put on it. Choose 1 or 2 instructors first.' using errcode = '22023';
    end if;
    -- Anyone left from before it became only the space comes off, and is owed
    -- a cancellation if they were told.
    p_people := '[]'::jsonb;
  end if;
  if p_people is not null then
    if jsonb_typeof(p_people) <> 'array' or jsonb_array_length(p_people) > 10 then
      raise exception 'Pick up to 10 people.' using errcode = '22023';
    end if;
    for v_item in select x from jsonb_array_elements(p_people) as t(x) loop
      v_iid := nullif(v_item ->> 'instructor_id', '')::uuid;
      v_name := btrim(v_item ->> 'name');
      if v_iid is not null then
        select s.name into v_name from public.studio_instructors s where s.id = v_iid;
        if v_iid = any (v_seen) then
          raise exception '% is picked twice. Take one off and save again.', v_name using errcode = '22023';
        end if;
        v_seen := v_seen || v_iid;
        if v_name is null then
          raise exception 'One of these people is no longer on the instructor list. Pick again.' using errcode = 'P0002';
        end if;
      end if;
      if coalesce(v_name, '') = '' then
        raise exception 'Add a name for each person.' using errcode = '22023';
      end if;

      v_row_id := null;
      select i.id into v_row_id from public.private_event_instructors i
      where i.event_id = v_id
        and i.id <> all (v_keep)
        and (i.instructor_id = v_iid
          or (v_iid is null and i.instructor_id is null and lower(btrim(i.name)) = lower(v_name)))
      limit 1;
      if v_row_id is null then
        insert into public.private_event_instructors (event_id, instructor_id, name, position, taught)
        values (v_id, v_iid, v_name, v_pos, (v_item ->> 'taught')::boolean)
        returning id into v_row_id;
      else
        -- Picking someone who said no earlier asks them again.
        update public.private_event_instructors
        set name = v_name,
            position = v_pos,
            taught = case when v_item ? 'taught' then (v_item ->> 'taught')::boolean else taught end,
            reply = case when reply = 'declined' then 'waiting' else reply end,
            reply_at = case when reply = 'declined' then null else reply_at end,
            reply_by_name = case when reply = 'declined' then null else reply_by_name end,
            no_date = null,
            no_start = null
        where id = v_row_id;
      end if;
      v_keep := v_keep || v_row_id;
      v_pos := v_pos + 1;
    end loop;

    -- People taken off. A no stays on file so they are not asked twice.
    delete from public.private_event_instructors
    where event_id = v_id and reply <> 'declined' and id <> all (v_keep);
  end if;

  perform app_private.sync_private_event_status(v_id);
  return v_id;
end;
$$;

-- Locks an event and refuses when someone else changed it since it was read.
create or replace function app_private.lock_private_event(p_id uuid, p_version integer)
returns public.private_events
language plpgsql
security definer
set search_path = ''
as $$
declare
  e public.private_events;
begin
  select * into e from public.private_events where id = p_id for update;
  if not found then
    raise exception 'This event is gone. Someone may have deleted it.' using errcode = 'P0002';
  end if;
  if p_version is null or e.version <> p_version then
    raise exception 'Someone else changed this event while you had it open. Load the latest version, then make your change again.'
      using errcode = 'PT409';
  end if;
  return e;
end;
$$;

revoke all on function app_private.require_spaces() from public, anon, authenticated;
revoke all on function app_private.profile_name(uuid) from public, anon, authenticated;
revoke all on function app_private.private_event_email_details(uuid, uuid) from public, anon, authenticated;
revoke all on function app_private.private_event_plain_details(jsonb) from public, anon, authenticated;
revoke all on function app_private.private_event_notice_state(uuid, uuid) from public, anon, authenticated;
revoke all on function app_private.sync_private_event_status(uuid) from public, anon, authenticated;
revoke all on function app_private.reopen_private_event(uuid) from public, anon, authenticated;
revoke all on function app_private.write_private_event(uuid, jsonb, jsonb, uuid, text) from public, anon, authenticated;
revoke all on function app_private.lock_private_event(uuid, integer) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 5. Intake, called by the form's Apps Script with the shared secret. Safe to
-- run again for the same response: a new row is refreshed, a decided one is
-- never touched.
-- ---------------------------------------------------------------------------
create or replace function public.submit_private_event_request(
  p_secret text,
  p_response_id text,
  p_submitted_at timestamptz default now(),
  p_answers jsonb default '{}'::jsonb,
  p_payload jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_secret text;
  v_id uuid;
  v_status text;
  a jsonb := coalesce(p_answers, '{}'::jsonb);
begin
  select s.value into v_secret from app_private.settings s where s.key = 'private_event_request_secret';
  if v_secret is null or p_secret is null or p_secret <> v_secret then
    raise exception 'Invalid private event request secret.' using errcode = '42501';
  end if;
  if coalesce(btrim(p_response_id), '') = '' then
    raise exception 'A response id is required.' using errcode = '22023';
  end if;

  insert into public.private_event_requests as r (
    response_id, submitted_at, contact_name, email, phone, organization, event_type,
    date_text, guests_text, time_text, setting_text, catering_text, notes, heard_text, payload
  ) values (
    btrim(p_response_id),
    coalesce(p_submitted_at, now()),
    nullif(left(btrim(a ->> 'name'), 200), ''),
    nullif(left(btrim(a ->> 'email'), 320), ''),
    nullif(left(btrim(a ->> 'phone'), 60), ''),
    nullif(left(btrim(a ->> 'organization'), 300), ''),
    nullif(left(btrim(a ->> 'event_type'), 4000), ''),
    nullif(left(btrim(a ->> 'date'), 1000), ''),
    nullif(left(btrim(a ->> 'guests'), 1000), ''),
    nullif(left(btrim(a ->> 'time'), 1000), ''),
    nullif(left(btrim(a ->> 'setting'), 1000), ''),
    nullif(left(btrim(a ->> 'catering'), 1000), ''),
    nullif(left(btrim(a ->> 'notes'), 8000), ''),
    nullif(left(btrim(a ->> 'heard'), 1000), ''),
    coalesce(p_payload, '{}'::jsonb)
  )
  on conflict (response_id) do update set
    submitted_at = excluded.submitted_at,
    contact_name = excluded.contact_name,
    email = excluded.email,
    phone = excluded.phone,
    organization = excluded.organization,
    event_type = excluded.event_type,
    date_text = excluded.date_text,
    guests_text = excluded.guests_text,
    time_text = excluded.time_text,
    setting_text = excluded.setting_text,
    catering_text = excluded.catering_text,
    notes = excluded.notes,
    heard_text = excluded.heard_text,
    payload = excluded.payload
  where r.status = 'new'
  returning r.id, case when r.xmax = 0 then 'inserted' else 'updated' end into v_id, v_status;

  if v_id is null then
    select r.id into v_id from public.private_event_requests r where r.response_id = btrim(p_response_id);
    v_status := 'skipped_already_decided';
  end if;
  return jsonb_build_object('ok', true, 'id', v_id, 'result', v_status);
end;
$$;

-- ---------------------------------------------------------------------------
-- 6. Review. Nothing here writes to the client.
--   approve   needs p_needs_instructor and creates the event. The date and
--             start may still be empty. False makes it an event with no
--             instructor (instructors_needed 0), which needs a place. An event
--             left from an earlier approval is used again, and p_event_version
--             has to match it
--   decline   from new
--   withdraw  the client pulled out: from new or approved, and cancels the
--             event if it is still being planned
--   reopen    back to new
-- ---------------------------------------------------------------------------
create or replace function public.decide_private_event_request(
  p_id uuid,
  p_action text,
  p_note text default null,
  p_needs_instructor boolean default null,
  p_event jsonb default null,
  p_event_version integer default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.private_event_requests;
  e public.private_events;
  v_status text;
  v_event_id uuid;
  v_event jsonb;
  v_needs boolean;
begin
  perform app_private.require_spaces();
  select * into r from public.private_event_requests where id = p_id for update;
  if not found then
    raise exception 'This request is gone.' using errcode = 'P0002';
  end if;
  select * into e from public.private_events where request_id = p_id for update;
  v_needs := r.needs_instructor;
  v_event_id := e.id;

  if p_action = 'approve' or p_action = 'decline' then
    if r.status <> 'new' then
      raise exception 'Someone already answered this request. Load the latest version.' using errcode = 'PT409';
    end if;
  end if;

  if p_action = 'approve' then
    if p_needs_instructor is null then
      raise exception 'Say whether this event needs an instructor.' using errcode = '22023';
    end if;
    v_status := 'approved';
    v_needs := p_needs_instructor;
    if p_event is not null or p_needs_instructor then
      v_event := coalesce(p_event, '{}'::jsonb) || case when p_needs_instructor then '{}'::jsonb else '{"instructors_needed": 0}'::jsonb end;
      if e.id is not null then
        -- Opened again after a cancellation: use the same event, unless
        -- someone changed it since this person loaded it.
        perform app_private.lock_private_event(e.id, p_event_version);
        perform app_private.reopen_private_event(e.id);
        v_event_id := app_private.write_private_event(e.id, v_event, case when p_needs_instructor then null else '[]'::jsonb end, p_id, 'draft');
      else
        v_event_id := app_private.write_private_event(null, v_event, null, p_id, 'draft');
      end if;
    end if;
  elsif p_action = 'decline' then
    v_status := 'declined';
  elsif p_action = 'withdraw' then
    if r.status not in ('new', 'approved') then
      raise exception 'This request is already closed.' using errcode = 'PT409';
    end if;
    v_status := 'withdrawn';
    update public.private_events set status = 'cancelled', version = version + 1
    where request_id = p_id and status in ('planning', 'confirmed');
  elsif p_action = 'reopen' then
    if r.status = 'new' then
      raise exception 'This request is already open.' using errcode = 'PT409';
    end if;
    if e.id is not null and e.status <> 'cancelled' then
      raise exception 'This request already has an event. Change the event, or cancel it first.' using errcode = 'P0001';
    end if;
    update public.private_event_requests set
      status = 'new', needs_instructor = null, decided_by = null, decided_by_name = null,
      decided_at = null, decision_note = null
    where id = p_id;
    return jsonb_build_object('ok', true, 'status', 'new', 'event_id', v_event_id);
  else
    raise exception 'Unknown action.' using errcode = '22023';
  end if;

  update public.private_event_requests set
    status = v_status,
    needs_instructor = v_needs,
    decided_by = (select auth.uid()),
    decided_by_name = app_private.profile_name((select auth.uid())),
    decided_at = now(),
    decision_note = nullif(btrim(coalesce(p_note, '')), '')
  where id = p_id;
  return jsonb_build_object('ok', true, 'status', v_status, 'event_id', v_event_id);
end;
$$;

-- ---------------------------------------------------------------------------
-- 7. Events.
-- ---------------------------------------------------------------------------
-- p_people: [{ "instructor_id": uuid or null, "name": text, "taught": bool or
-- null }], or null to leave who is on it alone. An empty list is allowed: the
-- log takes events whose teacher nobody remembers.
create or replace function public.save_private_event(
  p_event jsonb,
  p_people jsonb default null,
  p_id uuid default null,
  p_version integer default null,
  p_done boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  e public.private_events;
  v_id uuid;
begin
  perform app_private.require_spaces();
  if p_id is not null then
    e := app_private.lock_private_event(p_id, p_version);
  end if;
  v_id := app_private.write_private_event(p_id, p_event, p_people, null, case
    when p_done or e.status = 'done' then 'log'
    when p_event ->> 'instructors_needed' = '0' then 'draft'
    else 'plan' end);
  -- Logging an event that already happened.
  if p_done then
    select * into e from public.private_events where id = v_id;
    if e.event_date > (now() at time zone 'America/Chicago')::date then
      raise exception 'This event has not happened yet, so it cannot be marked done.' using errcode = 'P0001';
    end if;
    update public.private_events set status = 'done' where id = v_id;
  end if;
  select * into e from public.private_events where id = v_id;
  return jsonb_build_object('ok', true, 'id', e.id, 'version', e.version, 'status', e.status);
end;
$$;

-- p_status: done, cancelled, or planning (open it again).
-- p_taught, with done: the private_event_instructors ids of who taught. Null
-- means nobody knows, and the event counts as nobody's experience.
create or replace function public.set_private_event_status(
  p_id uuid,
  p_status text,
  p_version integer,
  p_taught uuid[] default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  e public.private_events;
  v_request text;
begin
  perform app_private.require_spaces();
  e := app_private.lock_private_event(p_id, p_version);
  if p_status = 'done' then
    if e.status = 'cancelled' then
      raise exception 'This event was cancelled. Open it again first.' using errcode = 'P0001';
    end if;
    if e.event_date is null then
      raise exception 'Add the date first.' using errcode = 'P0001';
    end if;
    if e.event_date > (now() at time zone 'America/Chicago')::date then
      raise exception 'This event has not happened yet, so it cannot be marked done.' using errcode = 'P0001';
    end if;
  elsif p_status = 'planning' then
    select r.status into v_request from public.private_event_requests r where r.id = e.request_id;
    if v_request = 'new' then
      raise exception 'The client''s request is back in review. Approve it there, and this event opens again.' using errcode = 'P0001';
    elsif v_request in ('withdrawn', 'declined') then
      raise exception 'The client''s request is closed. Open the request again first.' using errcode = 'P0001';
    end if;
  elsif p_status is distinct from 'cancelled' then
    raise exception 'Unknown status.' using errcode = '22023';
  end if;
  if p_status = 'planning' then
    perform app_private.reopen_private_event(p_id);
    update public.private_events set version = version + 1 where id = p_id;
  else
    update public.private_events set status = p_status, version = version + 1 where id = p_id;
  end if;
  if p_status = 'done' then
    update public.private_event_instructors
    set taught = case when p_taught is null then null else id = any (p_taught) end
    where event_id = p_id;
  end if;
  perform app_private.sync_private_event_status(p_id);
  select * into e from public.private_events where id = p_id;
  return jsonb_build_object('ok', true, 'id', e.id, 'version', e.version, 'status', e.status);
end;
$$;

-- What the instructor answered, typed in by staff.
create or replace function public.set_private_event_reply(p_event_id uuid, p_person_id uuid, p_reply text, p_version integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  e public.private_events;
begin
  perform app_private.require_spaces();
  e := app_private.lock_private_event(p_event_id, p_version);
  if e.status not in ('planning', 'confirmed') then
    raise exception 'This event is closed. Open it again to change an answer.' using errcode = 'P0001';
  end if;
  if p_reply is null or p_reply not in ('waiting', 'accepted', 'declined') then
    raise exception 'Unknown answer.' using errcode = '22023';
  end if;
  update public.private_event_instructors set
    reply = p_reply,
    reply_at = case when p_reply = 'waiting' then null else now() end,
    reply_by_name = case when p_reply = 'waiting' then null else app_private.profile_name((select auth.uid())) end,
    no_date = case when p_reply = 'declined' then e.event_date end,
    no_start = case when p_reply = 'declined' then e.start_time end
  where id = p_person_id and event_id = p_event_id;
  if not found then
    raise exception 'This person is no longer on the event.' using errcode = 'P0002';
  end if;
  update public.private_events set version = version + 1 where id = p_event_id;
  perform app_private.sync_private_event_status(p_event_id);
  select * into e from public.private_events where id = p_event_id;
  return jsonb_build_object('ok', true, 'id', e.id, 'version', e.version, 'status', e.status);
end;
$$;

-- Deleting is for mistakes. An event someone was emailed about has to be
-- cancelled first, and while it is still ahead everyone who was told to come
-- has to know it is cancelled, so nobody turns up to a deleted event.
create or replace function public.delete_private_event(p_id uuid, p_version integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  e public.private_events;
  v_name text;
begin
  perform app_private.require_spaces();
  e := app_private.lock_private_event(p_id, p_version);
  if e.status = 'cancelled' then
    select min(s.v ->> 'name') into v_name
    from (
      select app_private.private_event_notice_state(p_id, x.instructor_id) as v
      from (
        select distinct n.instructor_id from public.private_event_notices n
        where n.event_id = p_id and n.instructor_id is not null
      ) x
    ) s
    where s.v ->> 'reason' is distinct from 'past'
      and ((s.v ->> 'kind' = 'cancel' and s.v ->> 'reason' is distinct from 'told_by_hand')
        or jsonb_typeof(s.v -> 'open_notice') = 'object');
    if v_name is not null then
      raise exception '% has not been told this event is cancelled. Tell them first.', v_name using errcode = 'P0001';
    end if;
  end if;
  if e.status in ('planning', 'confirmed') then
    if exists (
      select 1 from public.private_event_notices n where n.event_id = p_id and n.status not in ('failed', 'undone')
    ) then
      raise exception 'An instructor was told about this event. Cancel it first, so they can be told.' using errcode = 'P0001';
    end if;
    -- Still being planned: the client's request goes back to review.
    update public.private_event_requests set
      status = 'new', needs_instructor = null, decided_by = null, decided_by_name = null,
      decided_at = null, decision_note = null
    where id = e.request_id and status = 'approved';
  end if;
  delete from public.private_events where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id);
end;
$$;

-- ---------------------------------------------------------------------------
-- 8. Emails to instructors. The edge function private-event-notify uses these:
--   prepare  as the signed-in person (this is the access check)
--   claim    as the service role, just before the mailer is called
--   finish   as the service role, with what the mailer said
-- claim locks the event, so two clicks or two people cannot send twice.
-- ---------------------------------------------------------------------------
create or replace function public.private_event_notice_prepare(p_event_id uuid, p_instructor_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform app_private.require_spaces();
  return app_private.private_event_notice_state(p_event_id, p_instructor_id);
end;
$$;

create or replace function public.private_event_notice_claim(
  p_event_id uuid,
  p_instructor_id uuid,
  p_user uuid,
  p_seen jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  s jsonb;
  v_id uuid;
begin
  perform 1 from public.private_events where id = p_event_id for update;
  s := app_private.private_event_notice_state(p_event_id, p_instructor_id);
  if s ->> 'kind' is null then
    raise exception '%', case s ->> 'reason'
      when 'already_sent' then 'They already have these details. Nothing was sent.'
      when 'past' then 'This event is over, so nothing was sent.'
      else 'They are not on this event any more. Nothing was sent.' end
      using errcode = 'PT409';
  end if;
  if s -> 'open_notice' is not null and jsonb_typeof(s -> 'open_notice') = 'object' then
    raise exception '%', case s -> 'open_notice' ->> 'state'
      when 'sending' then 'An email to this person is going out right now. Nothing more was sent.'
      else 'We cannot tell if the last email went out. Say whether it did before sending another.' end
      using errcode = 'PT409';
  end if;
  if s ->> 'to' is null then
    raise exception 'There is no email on file for this person. Nothing was sent.' using errcode = 'P0001';
  end if;
  if (s ->> 'contact_leak')::boolean then
    raise exception 'The client''s phone number or email is in something the instructor would see. Take it out first. Nothing was sent.' using errcode = 'P0001';
  end if;
  if s -> 'needs' ? 'when' then
    raise exception 'This event still needs its date, start time, length or place. Nothing was sent.' using errcode = 'P0001';
  end if;
  if s -> 'needs' ? 'address' then
    raise exception 'This event is off site and has no address yet. Add it before you email anyone. Nothing was sent.' using errcode = 'P0001';
  end if;
  if s -> 'needs' ? 'format' then
    raise exception 'This event has no format yet. Pick one before you email anyone. Nothing was sent.' using errcode = 'P0001';
  end if;
  -- Send only what the person saw in the preview.
  if p_seen is null
     or p_seen -> 'kind' is distinct from s -> 'kind'
     or p_seen -> 'details' is distinct from s -> 'details'
     or p_seen -> 'to' is distinct from s -> 'to'
     or p_seen -> 'ask' is distinct from s -> 'ask'
     or p_seen -> 'cause' is distinct from s -> 'cause' then
    raise exception 'The event changed after you opened this preview. Look at the new preview. Nothing was sent.' using errcode = 'PT409';
  end if;

  insert into public.private_event_notices (
    event_id, instructor_id, instructor_name, email, kind, details, sent_by, sent_by_name
  ) values (
    p_event_id, p_instructor_id, s ->> 'name', s ->> 'to', s ->> 'kind', s -> 'details',
    p_user, app_private.profile_name(p_user)
  )
  returning id into v_id;
  return s || jsonb_build_object('notice_id', v_id);
end;
$$;

create or replace function public.private_event_notice_finish(p_notice_id uuid, p_status text, p_error text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event uuid;
begin
  if p_status is null or p_status not in ('sent', 'failed', 'unknown') then
    raise exception 'Unknown status.' using errcode = '22023';
  end if;
  update public.private_event_notices
  set status = p_status, error = left(p_error, 500), finished_at = now()
  where id = p_notice_id and status in ('sending', 'unknown')
  returning event_id into v_event;
  -- Wakes up other open dashboards (no version change: nothing was edited).
  update public.private_events set updated_at = now() where id = v_event;
  return jsonb_build_object('ok', v_event is not null);
end;
$$;

-- Staff looked in the Sent folder and say whether an unclear email went out.
create or replace function public.resolve_private_event_notice(p_notice_id uuid, p_sent boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event uuid;
begin
  perform app_private.require_spaces();
  if p_sent is null then
    raise exception 'Say whether it was sent.' using errcode = '22023';
  end if;
  update public.private_event_notices
  set status = case when p_sent then 'sent' else 'failed' end,
      error = case when p_sent then null else 'Checked by hand: it did not go out.' end,
      finished_at = now()
  where id = p_notice_id
    and (status = 'unknown' or (status = 'sending' and created_at <= now() - interval '3 minutes'))
  returning event_id into v_event;
  if v_event is null then
    raise exception 'This email is already settled. Load the latest version.' using errcode = 'PT409';
  end if;
  update public.private_events set updated_at = now() where id = v_event;
  return jsonb_build_object('ok', true);
end;
$$;

-- "I told them myself": by text, by phone or in person, instead of an email.
-- Kept in the record like one, so later changes and a cancellation are due to
-- them too. p_version: they told them about the event as this screen shows it.
create or replace function public.mark_private_event_told(p_event_id uuid, p_instructor_id uuid, p_version integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  s jsonb;
begin
  perform app_private.require_spaces();
  perform app_private.lock_private_event(p_event_id, p_version);
  s := app_private.private_event_notice_state(p_event_id, p_instructor_id);
  if jsonb_typeof(s -> 'open_notice') = 'object' then
    raise exception 'Say whether the last email went out first.' using errcode = 'PT409';
  end if;
  if s ->> 'kind' is null or s ->> 'reason' = 'told_by_hand' then
    raise exception 'There is nothing to tell this person any more. Load the latest version.' using errcode = 'PT409';
  end if;
  if s -> 'needs' ? 'when' then
    raise exception 'Add the date, start time, length and place first.' using errcode = 'P0001';
  end if;
  if s -> 'needs' ? 'format' then
    raise exception 'Pick the format first, so they know what they would teach.' using errcode = 'P0001';
  end if;
  insert into public.private_event_notices (
    event_id, instructor_id, instructor_name, kind, status, details, sent_by, sent_by_name, finished_at
  ) values (
    p_event_id, p_instructor_id, s ->> 'name', s ->> 'kind', 'by_hand', s -> 'details',
    (select auth.uid()), app_private.profile_name((select auth.uid())), now()
  );
  update public.private_events set updated_at = now() where id = p_event_id;
  return jsonb_build_object('ok', true);
end;
$$;

-- Takes back an "I told them myself" that was a mistake. Only the last thing
-- they were told can be taken back, and the row stays as 'undone'.
create or replace function public.undo_private_event_told(p_notice_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  n public.private_event_notices;
begin
  perform app_private.require_spaces();
  select * into n from public.private_event_notices where id = p_notice_id;
  perform 1 from public.private_events where id = n.event_id for update;
  select * into n from public.private_event_notices where id = p_notice_id;
  if n.id is null or n.status <> 'by_hand' or exists (
    select 1 from public.private_event_notices x
    where x.event_id = n.event_id and x.instructor_id = n.instructor_id and x.id <> n.id
      and x.status not in ('failed', 'undone') and x.created_at >= n.created_at
  ) then
    raise exception 'Something newer is on file for this person, so this cannot be undone. Load the latest version.' using errcode = 'PT409';
  end if;
  update public.private_event_notices set status = 'undone', finished_at = now() where id = n.id;
  update public.private_events set updated_at = now() where id = n.event_id;
  return jsonb_build_object('ok', true);
end;
$$;

-- Class counts per instructor cell and class type, for "Who to ask first":
-- all time, and in the last 12 weeks that had classes. A week with no class
-- in the history is skipped, so a closed studio does not count against anyone.
-- instructors is the cell as uploaded; the screen splits it into names.
create or replace function public.get_private_event_class_counts()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'America/Chicago')::date;
  v_since date;
  v_weeks integer;
  v_through date;
  v_rows jsonb;
begin
  perform app_private.require_spaces();
  select min(w.week), count(*) into v_since, v_weeks
  from (
    select distinct date_trunc('week', h.session_date::timestamp)::date as week
    from public.class_history h
    where h.session_date <= v_today
    order by 1 desc
    limit 12
  ) w;
  select max(h.session_date) into v_through from public.class_history h where h.session_date <= v_today;
  select coalesce(jsonb_agg(jsonb_build_object(
      'instructor', t.instructors,
      'class_type', t.class_type,
      'sessions', t.sessions,
      'recent', t.recent,
      'avg_checked_in', t.avg_checked_in
    ) order by t.instructors, t.class_type), '[]'::jsonb)
    into v_rows
  from (
    select btrim(h.instructors) as instructors,
           btrim(h.class_type) as class_type,
           count(*) as sessions,
           count(*) filter (where h.session_date >= v_since) as recent,
           round(avg(h.checked_in), 1) as avg_checked_in
    from public.class_history h
    where h.session_date <= v_today and btrim(h.instructors) <> ''
    group by btrim(h.instructors), btrim(h.class_type)
  ) t;
  return jsonb_build_object('since', v_since, 'through', v_through, 'weeks', v_weeks, 'rows', v_rows);
end;
$$;

-- ---------------------------------------------------------------------------
-- 9. Who may call what. Revoked from public and anon by name first.
-- ---------------------------------------------------------------------------
revoke all on function public.submit_private_event_request(text, text, timestamptz, jsonb, jsonb) from public, anon, authenticated;
-- The Apps Script has only the publishable key; the secret is the gate.
grant execute on function public.submit_private_event_request(text, text, timestamptz, jsonb, jsonb) to anon, service_role;

revoke all on function public.decide_private_event_request(uuid, text, text, boolean, jsonb, integer) from public, anon;
revoke all on function public.save_private_event(jsonb, jsonb, uuid, integer, boolean) from public, anon;
revoke all on function public.set_private_event_status(uuid, text, integer, uuid[]) from public, anon;
revoke all on function public.set_private_event_reply(uuid, uuid, text, integer) from public, anon;
revoke all on function public.delete_private_event(uuid, integer) from public, anon;
revoke all on function public.private_event_notice_prepare(uuid, uuid) from public, anon;
revoke all on function public.resolve_private_event_notice(uuid, boolean) from public, anon;
revoke all on function public.mark_private_event_told(uuid, uuid, integer) from public, anon;
revoke all on function public.undo_private_event_told(uuid) from public, anon;
revoke all on function public.get_private_event_class_counts() from public, anon;
grant execute on function public.decide_private_event_request(uuid, text, text, boolean, jsonb, integer) to authenticated;
grant execute on function public.save_private_event(jsonb, jsonb, uuid, integer, boolean) to authenticated;
grant execute on function public.set_private_event_status(uuid, text, integer, uuid[]) to authenticated;
grant execute on function public.set_private_event_reply(uuid, uuid, text, integer) to authenticated;
grant execute on function public.delete_private_event(uuid, integer) to authenticated;
grant execute on function public.private_event_notice_prepare(uuid, uuid) to authenticated;
grant execute on function public.resolve_private_event_notice(uuid, boolean) to authenticated;
grant execute on function public.mark_private_event_told(uuid, uuid, integer) to authenticated;
grant execute on function public.undo_private_event_told(uuid) to authenticated;
grant execute on function public.get_private_event_class_counts() to authenticated;

revoke all on function public.private_event_notice_claim(uuid, uuid, uuid, jsonb) from public, anon, authenticated;
revoke all on function public.private_event_notice_finish(uuid, text, text) from public, anon, authenticated;
grant execute on function public.private_event_notice_claim(uuid, uuid, uuid, jsonb) to service_role;
grant execute on function public.private_event_notice_finish(uuid, text, text) to service_role;

-- ---------------------------------------------------------------------------
-- 10. Live updates for open dashboards (row level security still applies).
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array['private_event_requests', 'private_events'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

notify pgrst, 'reload schema';
