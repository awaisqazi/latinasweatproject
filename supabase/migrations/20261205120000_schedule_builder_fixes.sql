-- Schedule builder fixes (found in stress testing, December 2026).
--
-- 1. The room overlap check compared (start, start + duration) with OVERLAPS
--    on time values. time + interval wraps at midnight, so a class that runs
--    past midnight (11:30 PM for 60 minutes ends at 00:30) became the range
--    00:30 to 11:30 PM after OVERLAPS swapped the ends, and refused every
--    other class in that room on that day. The check now compares minutes
--    since midnight, which do not wrap. Same rule otherwise: same room, same
--    day, both active, effective windows that meet.
--
-- Replaces app_private.prevent_class_slot_overlap() from
-- 20260611120000_studio_scheduling.sql. The trigger itself is unchanged.
-- Nothing else changes and no rows are touched.

create or replace function app_private.prevent_class_slot_overlap()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
declare
  conflicting record;
  v_start numeric := extract(epoch from new.start_time) / 60;
  v_end numeric := extract(epoch from new.start_time) / 60 + new.duration_minutes;
begin
  if tg_op = 'UPDATE'
     and new.day_of_week = old.day_of_week
     and new.start_time = old.start_time
     and new.duration_minutes = old.duration_minutes
     and new.room = old.room
     and new.active = old.active
     and new.effective_from = old.effective_from
     and new.effective_until is not distinct from old.effective_until then
    return new;
  end if;

  if not new.active then
    return new;
  end if;

  select s.class_type, s.start_time, s.duration_minutes
    into conflicting
  from public.class_schedule_slots s
  where s.id <> new.id
    and s.active
    and s.room = new.room
    and s.day_of_week = new.day_of_week
    and extract(epoch from s.start_time) / 60 < v_end
    and v_start < extract(epoch from s.start_time) / 60 + s.duration_minutes
    and daterange(s.effective_from, s.effective_until, '[]')
        && daterange(new.effective_from, new.effective_until, '[]')
  limit 1;

  if found then
    raise exception
      '% already holds % at % for % minutes on that day',
      new.room, conflicting.class_type,
      to_char(conflicting.start_time, 'HH12:MI AM'), conflicting.duration_minutes
      using errcode = '23P01';
  end if;

  return new;
end;
$$;

notify pgrst, 'reload schema';
