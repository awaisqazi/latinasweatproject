-- A fundraiser's "why" may be up to 400 characters when an admin sets it
-- (the public sign-up form and giving-signup still cap new sign-ups at 160).
-- Raised from 300 on 2026-12-01 so an instructor's 313-character why could
-- be stored verbatim.
alter table public.giving_fundraisers
  drop constraint if exists giving_fundraisers_why_check;
alter table public.giving_fundraisers
  add constraint giving_fundraisers_why_check
  check (why is null or char_length(why) <= 400);
