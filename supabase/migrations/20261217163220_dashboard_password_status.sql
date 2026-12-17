-- Superseded the same day by 20261217163910_dashboard_password_set_flag,
-- which drops this function. Kept so local history matches the remote ledger.

create or replace function public.dashboard_users_without_password()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select u.id
  from auth.users u
  where coalesce(u.encrypted_password, '') = ''
$$;

revoke all on function public.dashboard_users_without_password() from public, anon, authenticated;
grant execute on function public.dashboard_users_without_password() to service_role;
