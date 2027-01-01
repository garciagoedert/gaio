-- Migration v13: Notificações em tempo real (DMs e menções @username)

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  from_user_id uuid references public.profiles(id) on delete set null,
  type text not null check (type in ('dm', 'mention', 'system')),
  title text not null,
  body text not null default '',
  server_id uuid references public.servers(id) on delete cascade,
  channel_id uuid references public.channels(id) on delete cascade,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user_created
  on public.notifications(user_id, created_at desc);

create index if not exists idx_notifications_user_unread
  on public.notifications(user_id, is_read)
  where is_read = false;

alter table public.notifications enable row level security;
grant select, insert, update, delete on public.notifications to authenticated;

drop policy if exists "notifications_select_own" on public.notifications;
create policy "notifications_select_own"
  on public.notifications for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "notifications_insert_auth" on public.notifications;
create policy "notifications_insert_auth"
  on public.notifications for insert
  to authenticated
  with check (auth.uid() = from_user_id or from_user_id is null);

drop policy if exists "notifications_update_own" on public.notifications;
create policy "notifications_update_own"
  on public.notifications for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "notifications_delete_own" on public.notifications;
create policy "notifications_delete_own"
  on public.notifications for delete
  to authenticated
  using (auth.uid() = user_id);

alter publication supabase_realtime add table public.notifications;
