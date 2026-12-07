-- Adjusting a plan while its request form is live (December 2026).
--
-- The manager adds classes to a plan while instructors are still answering
-- its request form, and wants the new times on the form straight away.
-- Until now a new class stayed off the form until the offer was saved again
-- in the request form drawer.
--
-- Builds on 20261204120000_class_requests.sql and
-- 20261207120000_class_request_term.sql. Additive only:
--   1. A trigger on class_schedule_slots puts new classes on their plan's
--      form (any status) when the form follows a rule the manager picked:
--        every class   the form offers every other active class of the
--                      plan: the new active class joins it;
--        open slots    the form offers exactly the plan's other open (no
--                      instructor) active classes: a new open class joins.
--      Either rule needs the form to offer at least one class now. A form
--      that offers nothing (its plan was filled again) or a hand-picked
--      list is left alone. Classes inserted by one statement are judged
--      together, so a batch insert behaves like one class at a time.
--   2. add_class_request_form_slots(p_plan_id, p_slot_ids): an admin call
--      that only ever ADDS active classes of the plan to the plan's form.
--      It never takes a class off and never touches answers.
-- Nothing here changes or deletes existing rows. Safe to run twice.

-- ---------------------------------------------------------------------------
-- 1. New classes join the form on their own.
-- ---------------------------------------------------------------------------
create or replace function app_private.add_new_slots_to_request_form()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_plan record;
  v_offered integer;
  v_missing integer;
  v_open_offered integer;
  v_open_missing integer;
begin
  for v_plan in
    select distinct n.plan_id, f.id as form_id
    from new_slots n
    join public.class_request_forms f on f.plan_id = n.plan_id
    where n.plan_id is not null and n.active
  loop
    -- The form's offer as it was before this statement: classes it offers
    -- that are active, among the plan's classes other than the new ones.
    select count(*) into v_offered
    from public.class_request_form_slots fs
    join public.class_schedule_slots s on s.id = fs.slot_id and s.active
    where fs.form_id = v_plan.form_id
      and not exists (select 1 from new_slots n where n.id = s.id);

    if v_offered = 0 then
      continue;
    end if;

    -- Active classes of the plan (not new) that the form does not offer.
    select count(*) into v_missing
    from public.class_schedule_slots s
    where s.plan_id = v_plan.plan_id
      and s.active
      and not exists (select 1 from new_slots n where n.id = s.id)
      and not exists (
        select 1 from public.class_request_form_slots fs
        where fs.form_id = v_plan.form_id and fs.slot_id = s.id
      );

    if v_missing = 0 then
      -- Every class: every new active class joins.
      insert into public.class_request_form_slots (form_id, slot_id)
      select v_plan.form_id, n.id
      from new_slots n
      where n.plan_id = v_plan.plan_id and n.active
      on conflict do nothing;
      continue;
    end if;

    -- Open slots: the offer is exactly the other open active classes.
    select count(*) into v_open_offered
    from public.class_request_form_slots fs
    join public.class_schedule_slots s on s.id = fs.slot_id and s.active
    where fs.form_id = v_plan.form_id
      and not exists (select 1 from new_slots n where n.id = s.id)
      and nullif(btrim(coalesce(s.instructor, '')), '') is null;

    select count(*) into v_open_missing
    from public.class_schedule_slots s
    where s.plan_id = v_plan.plan_id
      and s.active
      and nullif(btrim(coalesce(s.instructor, '')), '') is null
      and not exists (select 1 from new_slots n where n.id = s.id)
      and not exists (
        select 1 from public.class_request_form_slots fs
        where fs.form_id = v_plan.form_id and fs.slot_id = s.id
      );

    if v_open_offered = v_offered and v_open_missing = 0 then
      insert into public.class_request_form_slots (form_id, slot_id)
      select v_plan.form_id, n.id
      from new_slots n
      where n.plan_id = v_plan.plan_id
        and n.active
        and nullif(btrim(coalesce(n.instructor, '')), '') is null
      on conflict do nothing;
    end if;
    -- Otherwise the form is a hand-picked list: leave it alone.
  end loop;

  return null;
end;
$$;

revoke all on function app_private.add_new_slots_to_request_form() from public, anon, authenticated;

drop trigger if exists add_new_slots_to_request_form on public.class_schedule_slots;
create trigger add_new_slots_to_request_form
after insert on public.class_schedule_slots
referencing new table as new_slots
for each statement execute function app_private.add_new_slots_to_request_form();

-- ---------------------------------------------------------------------------
-- 2. Admin: put classes on a plan's form without touching the rest.
-- p_slot_ids: classes to add. Only active classes of this plan count; the
-- rest (other plans, removed, switched off, null) are ignored. Classes the
-- form offers already stay as they are. Nothing is ever taken off, and no
-- answer or pick changes.
-- Returns {ok: true, added: n (newly on the form), slot_count: n (offered
-- now, in all)}. A plan without a request form raises P0002.
-- ---------------------------------------------------------------------------
create or replace function public.add_class_request_form_slots(p_plan_id uuid, p_slot_ids uuid[])
returns jsonb
language plpgsql
security definer
set search_path = public, app_private, pg_temp
as $$
declare
  v_form_id uuid;
  v_added integer;
begin
  if not (select app_private.has_module('spaces')) then
    raise exception 'Spaces module access required.' using errcode = '42501';
  end if;

  perform 1 from public.schedule_plans where id = p_plan_id;
  if not found then
    raise exception 'That plan no longer exists.' using errcode = 'P0002';
  end if;

  select f.id into v_form_id
  from public.class_request_forms f
  where f.plan_id = p_plan_id
  for update;
  if not found then
    raise exception 'This plan has no request form yet. Create the form first.' using errcode = 'P0002';
  end if;

  if p_slot_ids is not null and coalesce(array_length(p_slot_ids, 1), 0) > 400 then
    raise exception 'At most 400 classes can be added at once.' using errcode = '22023';
  end if;

  insert into public.class_request_form_slots (form_id, slot_id)
  select v_form_id, s.id
  from public.class_schedule_slots s
  where s.plan_id = p_plan_id
    and s.active
    and s.id = any (coalesce(p_slot_ids, '{}'::uuid[]))
  on conflict do nothing;
  get diagnostics v_added = row_count;

  return jsonb_build_object(
    'ok', true,
    'added', v_added,
    'slot_count', (select count(*) from public.class_request_form_slots where form_id = v_form_id)
  );
end;
$$;

revoke all on function public.add_class_request_form_slots(uuid, uuid[]) from public, anon;
grant execute on function public.add_class_request_form_slots(uuid, uuid[])
  to authenticated, service_role;

notify pgrst, 'reload schema';
