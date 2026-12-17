-- Dashboard invites: know whether a team account has actually chosen a
-- password. Opening an invite link confirms the email even if the person
-- never finishes, and accounts made with auth.admin.generateLink get a random
-- password hash, so neither confirmed_at nor encrypted_password can tell.
-- A trigger stamps app_metadata.password_set_at whenever the password
-- changes after the account exists. The marketing-users and dashboard-invite
-- edge functions read it (no stamp + invited = still needs to set up).

-- Replaces the short-lived function from 20261217163220 (applied, then found
-- not to work for generateLink accounts).
drop function if exists public.dashboard_users_without_password();

create or replace function app_private.stamp_password_set()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.raw_app_meta_data :=
    coalesce(new.raw_app_meta_data, '{}'::jsonb)
    || jsonb_build_object('password_set_at', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'));
  return new;
end;
$$;

revoke all on function app_private.stamp_password_set() from public, anon, authenticated;

drop trigger if exists stamp_password_set on auth.users;
create trigger stamp_password_set
  before update of encrypted_password on auth.users
  for each row
  when (old.encrypted_password is distinct from new.encrypted_password
        and coalesce(new.encrypted_password, '') <> '')
  execute function app_private.stamp_password_set();

-- Backfill: every account made before this change that has a password set it
-- itself (earlier invites went through inviteUserByEmail, which leaves it
-- empty). Accounts made today by generateLink are left out.
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
  || jsonb_build_object('password_set_at', to_char(coalesce(updated_at, now()) at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'))
where coalesce(encrypted_password, '') <> ''
  and created_at < '2026-12-17 16:00:00+00'
  and not (coalesce(raw_app_meta_data, '{}'::jsonb) ? 'password_set_at');
