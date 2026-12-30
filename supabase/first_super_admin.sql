-- Run manually as the project owner after verifying the user's identity.
-- Replace both placeholders. Never commit a filled copy.
do $$
declare
  owner_id uuid := 'REPLACE_WITH_VERIFIED_AUTH_UUID';
  owner_email text := 'REPLACE_WITH_VERIFIED_EMAIL';
begin
  lock table public.profiles in share row exclusive mode;
  if exists(select from public.profiles where role='super_admin') then
    raise exception 'A super admin already exists';
  end if;
  update public.profiles p set role='super_admin'
  from auth.users u where u.id=owner_id and p.id=u.id
    and lower(u.email)=lower(owner_email) and u.email_confirmed_at is not null
    and p.email_verified and p.is_active and p.role='customer';
  if not found then raise exception 'Verified active customer not found'; end if;
end $$;
