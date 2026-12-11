-- Remote Push Notification tokens (one active Expo Push Token per user)
create table if not exists public.push_tokens (
  user_id uuid primary key references auth.users(id) on delete cascade,
  token text not null,
  platform text not null check (platform in ('ios', 'android', 'web')),
  updated_at timestamptz not null default now()
);

alter table public.push_tokens enable row level security;
grant select, insert, update, delete on public.push_tokens to authenticated;

create policy "Users can view own push token"
  on public.push_tokens for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can register own push token"
  on public.push_tokens for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update own push token"
  on public.push_tokens for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete own push token"
  on public.push_tokens for delete to authenticated
  using ((select auth.uid()) = user_id);
