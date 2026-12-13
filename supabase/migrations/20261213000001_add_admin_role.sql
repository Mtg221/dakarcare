-- Add 'admin' role to profiles, admin helper, RLS policies, and seed demo admin

alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check check (role in ('patient', 'doctor', 'admin'));

create or replace function private.is_admin()
returns boolean
language sql
security definer
stable
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

create policy "Admins can view all profiles"
  on public.profiles for select to authenticated
  using (private.is_admin());

create policy "Admins can view all appointments"
  on public.appointments for select to authenticated
  using (private.is_admin());

-- Seed Demo Admin user: admin@dakarcare.sn / Admin1234!
do $$
declare
  v_admin_id uuid := '22222222-2222-4222-8222-222222222200';
begin
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password,
    email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at, confirmation_token, email_change, email_change_token_new, recovery_token
  ) values (
    '00000000-0000-0000-0000-000000000000',
    v_admin_id, 'authenticated', 'authenticated',
    'admin@dakarcare.sn',
    extensions.crypt('Admin1234!', extensions.gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"],"role":"admin"}'::jsonb,
    '{"full_name":"Clinic Admin"}'::jsonb,
    now(), now(), '', '', '', ''
  ) on conflict (id) do nothing;

  insert into auth.identities (
    id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at
  ) values (
    v_admin_id, v_admin_id,
    jsonb_build_object('sub', v_admin_id::text, 'email', 'admin@dakarcare.sn'),
    'email', v_admin_id::text, now(), now(), now()
  ) on conflict do nothing;

  insert into public.profiles (id, full_name, email, role, doctor_id, neighborhood)
  values (v_admin_id, 'Clinic Admin', 'admin@dakarcare.sn', 'admin', null, 'Plateau, Dakar')
  on conflict (id) do nothing;
end $$;
