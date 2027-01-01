-- Migration v7: Painel Admin (gestão de usuários), Pagamentos Plus e Webmail @gaio.app

alter table public.profiles
  add column if not exists account_status text not null default 'active' check (account_status in ('active', 'suspended', 'banned'));

drop policy if exists "profiles_update_admin" on public.profiles;
create policy "profiles_update_admin"
  on public.profiles for update
  to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.is_platform_admin = true
    )
  )
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.is_platform_admin = true
    )
  );

-- Tabela de pagamentos Gaio Plus
create table if not exists public.plus_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  plan text not null default 'plus' check (plan in ('plus')),
  amount_cents integer not null default 1490,
  currency text not null default 'BRL',
  status text not null default 'pending' check (status in ('paid', 'pending', 'failed', 'refunded')),
  provider text not null default 'manual',
  external_id text default '',
  notes text default '',
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_plus_payments_created on public.plus_payments(created_at desc);
create index if not exists idx_plus_payments_status on public.plus_payments(status);

alter table public.plus_payments enable row level security;
grant select, insert, update on public.plus_payments to authenticated;

drop policy if exists "plus_payments_select_own_or_admin" on public.plus_payments;
create policy "plus_payments_select_own_or_admin"
  on public.plus_payments for select
  to authenticated
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.is_platform_admin = true
    )
  );

drop policy if exists "plus_payments_insert_admin" on public.plus_payments;
create policy "plus_payments_insert_admin"
  on public.plus_payments for insert
  to authenticated
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.is_platform_admin = true
    )
  );

drop policy if exists "plus_payments_update_admin" on public.plus_payments;
create policy "plus_payments_update_admin"
  on public.plus_payments for update
  to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.is_platform_admin = true
    )
  );

-- Tabela de mensagens do Webmail @gaio.app
create table if not exists public.webmail_messages (
  id uuid primary key default gen_random_uuid(),
  folder text not null default 'inbox' check (folder in ('inbox', 'sent', 'drafts', 'archive', 'trash')),
  mailbox text not null default 'contato@gaio.app',
  from_address text not null,
  to_address text not null,
  cc_address text default '',
  subject text not null default '(Sem assunto)',
  body text not null default '',
  is_read boolean not null default false,
  is_starred boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_webmail_folder_created on public.webmail_messages(folder, created_at desc);

alter table public.webmail_messages enable row level security;
grant select, insert, update, delete on public.webmail_messages to authenticated;

drop policy if exists "webmail_admin_all" on public.webmail_messages;
create policy "webmail_admin_all"
  on public.webmail_messages for all
  to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.is_platform_admin = true
    )
  )
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.is_platform_admin = true
    )
  );
