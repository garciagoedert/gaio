-- Gaio — Migration v2: Comunidades públicas (Explorar), convites por @username e RLS
-- Execute no SQL Editor do Supabase (projeto gaio).

-- 1. Campos de descoberta e convite em servers
alter table public.servers
  add column if not exists is_public boolean not null default false,
  add column if not exists description text not null default '',
  add column if not exists invite_code text unique default substr(encode(gen_random_bytes(6), 'hex'), 1, 8);

update public.servers
set invite_code = substr(encode(gen_random_bytes(6), 'hex'), 1, 8)
where invite_code is null;

-- 2. Tabela de convites por @username
create table if not exists public.server_invites (
  id uuid primary key default gen_random_uuid(),
  server_id uuid not null references public.servers(id) on delete cascade,
  inviter_id uuid not null references public.profiles(id) on delete cascade,
  invitee_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  unique (server_id, invitee_id)
);

alter table public.server_invites enable row level security;

-- 3. Políticas RLS
-- Profiles: usuários autenticados podem ver perfis (para @username e membros) e editar o próprio
drop policy if exists "profiles_select_auth" on public.profiles;
create policy "profiles_select_auth" on public.profiles
  for select to authenticated using (true);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated using (auth.uid() = id);

-- Servers: visíveis se públicos, dono ou membro
drop policy if exists "servers_select" on public.servers;
create policy "servers_select" on public.servers
  for select to authenticated
  using (
    is_public = true
    or owner_id = auth.uid()
    or exists (
      select 1 from public.members m
      where m.server_id = servers.id and m.user_id = auth.uid()
    )
  );

drop policy if exists "servers_insert" on public.servers;
create policy "servers_insert" on public.servers
  for insert to authenticated with check (owner_id = auth.uid());

drop policy if exists "servers_update_owner" on public.servers;
create policy "servers_update_owner" on public.servers
  for update to authenticated using (owner_id = auth.uid());

-- Members: ler membros de servidores acessíveis; entrar em público, ser dono ou ter convite pendente
drop policy if exists "members_select" on public.members;
create policy "members_select" on public.members
  for select to authenticated using (true);

drop policy if exists "members_insert" on public.members;
create policy "members_insert" on public.members
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and (
      exists (select 1 from public.servers s where s.id = server_id and (s.is_public = true or s.owner_id = auth.uid()))
      or exists (select 1 from public.server_invites i where i.server_id = server_id and i.invitee_id = auth.uid())
    )
  );

drop policy if exists "members_delete_self" on public.members;
create policy "members_delete_self" on public.members
  for delete to authenticated using (user_id = auth.uid());

-- Channels: ler e criar em servidores onde o usuário é membro ou dono
drop policy if exists "channels_select" on public.channels;
create policy "channels_select" on public.channels
  for select to authenticated
  using (
    exists (select 1 from public.servers s where s.id = server_id and (s.is_public = true or s.owner_id = auth.uid()))
    or exists (select 1 from public.members m where m.server_id = server_id and m.user_id = auth.uid())
  );

drop policy if exists "channels_insert" on public.channels;
create policy "channels_insert" on public.channels
  for insert to authenticated
  with check (
    exists (select 1 from public.servers s where s.id = server_id and s.owner_id = auth.uid())
    or exists (select 1 from public.members m where m.server_id = server_id and m.user_id = auth.uid())
  );

-- Messages: ler, enviar e apagar própria mensagem em canais acessíveis
drop policy if exists "messages_select" on public.messages;
create policy "messages_select" on public.messages
  for select to authenticated
  using (
    exists (
      select 1 from public.channels c
      where c.id = channel_id and (
        exists (select 1 from public.members m where m.server_id = c.server_id and m.user_id = auth.uid())
        or exists (select 1 from public.servers s where s.id = c.server_id and s.owner_id = auth.uid())
      )
    )
  );

drop policy if exists "messages_insert" on public.messages;
create policy "messages_insert" on public.messages
  for insert to authenticated
  with check (
    author_id = auth.uid()
    and exists (
      select 1 from public.channels c
      where c.id = channel_id and (
        exists (select 1 from public.members m where m.server_id = c.server_id and m.user_id = auth.uid())
        or exists (select 1 from public.servers s where s.id = c.server_id and s.owner_id = auth.uid())
      )
    )
  );

drop policy if exists "messages_delete_own" on public.messages;
create policy "messages_delete_own" on public.messages
  for delete to authenticated using (author_id = auth.uid());

-- Server Invites: ver convites enviados ou recebidos; criar se membro/dono; atualizar se convidado
drop policy if exists "invites_select" on public.server_invites;
create policy "invites_select" on public.server_invites
  for select to authenticated
  using (invitee_id = auth.uid() or inviter_id = auth.uid());

drop policy if exists "invites_insert" on public.server_invites;
create policy "invites_insert" on public.server_invites
  for insert to authenticated
  with check (
    inviter_id = auth.uid()
    and (
      exists (select 1 from public.members m where m.server_id = server_id and m.user_id = auth.uid())
      or exists (select 1 from public.servers s where s.id = server_id and s.owner_id = auth.uid())
    )
  );

drop policy if exists "invites_update_invitee" on public.server_invites;
create policy "invites_update_invitee" on public.server_invites
  for update to authenticated using (invitee_id = auth.uid());

-- 4. Realtime (idempotente)
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'server_invites'
  ) then
    alter publication supabase_realtime add table public.server_invites;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'servers'
  ) then
    alter publication supabase_realtime add table public.servers;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'members'
  ) then
    alter publication supabase_realtime add table public.members;
  end if;
end $$;
