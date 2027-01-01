-- Migration v8: Sistema de XP, Links de Convite e Lojinha de XP

alter table public.profiles
  add column if not exists xp_balance integer not null default 0,
  add column if not exists referral_code text unique;

create table if not exists public.xp_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount integer not null,
  reason text not null,
  kind text not null default 'referral' check (kind in ('referral', 'welcome', 'purchase', 'bonus', 'admin')),
  ref_id text default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_xp_ledger_user on public.xp_ledger(user_id, created_at desc);

alter table public.xp_ledger enable row level security;
grant select, insert on public.xp_ledger to authenticated;

drop policy if exists "xp_ledger_select_own_or_admin" on public.xp_ledger;
create policy "xp_ledger_select_own_or_admin"
  on public.xp_ledger for select
  to authenticated
  using (
    auth.uid() = user_id
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_platform_admin = true)
  );

drop policy if exists "xp_ledger_insert_own_or_admin" on public.xp_ledger;
create policy "xp_ledger_insert_own_or_admin"
  on public.xp_ledger for insert
  to authenticated
  with check (
    auth.uid() = user_id
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_platform_admin = true)
  );

create table if not exists public.referrals (
  id uuid primary key default gen_random_uuid(),
  inviter_id uuid not null references public.profiles(id) on delete cascade,
  invitee_id uuid references public.profiles(id) on delete set null,
  code text not null,
  status text not null default 'pending' check (status in ('pending', 'confirmed')),
  xp_awarded integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_referrals_inviter on public.referrals(inviter_id, created_at desc);

alter table public.referrals enable row level security;
grant select, insert, update on public.referrals to authenticated;

drop policy if exists "referrals_select_own_or_admin" on public.referrals;
create policy "referrals_select_own_or_admin"
  on public.referrals for select
  to authenticated
  using (
    auth.uid() = inviter_id
    or auth.uid() = invitee_id
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_platform_admin = true)
  );

create table if not exists public.shop_items (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text not null default '',
  category text not null default 'visual',
  cost_xp integer not null,
  badge_label text default '',
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.shop_items enable row level security;
grant select on public.shop_items to authenticated, anon;

drop policy if exists "shop_items_read_all" on public.shop_items;
create policy "shop_items_read_all"
  on public.shop_items for select
  using (active = true);

create table if not exists public.shop_redemptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  item_id uuid not null references public.shop_items(id) on delete restrict,
  cost_xp integer not null,
  status text not null default 'fulfilled' check (status in ('fulfilled', 'pending', 'cancelled')),
  created_at timestamptz not null default now()
);

create index if not exists idx_shop_redemptions_user on public.shop_redemptions(user_id, created_at desc);

alter table public.shop_redemptions enable row level security;
grant select, insert on public.shop_redemptions to authenticated;

drop policy if exists "shop_redemptions_select_own_or_admin" on public.shop_redemptions;
create policy "shop_redemptions_select_own_or_admin"
  on public.shop_redemptions for select
  to authenticated
  using (
    auth.uid() = user_id
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_platform_admin = true)
  );

drop policy if exists "shop_redemptions_insert_own" on public.shop_redemptions;
create policy "shop_redemptions_insert_own"
  on public.shop_redemptions for insert
  to authenticated
  with check (auth.uid() = user_id);

-- Catálogo inicial da Lojinha de XP
insert into public.shop_items (slug, title, description, category, cost_xp, badge_label, sort_order)
values
  ('fundos-call-exclusivos', 'Fundos exclusivos para call', 'Desbloqueie cenários especiais para usar com a câmera desligada.', 'visual', 150, 'VISUAL', 1),
  ('selo-pioneiro', 'Selo "Pioneiro" no perfil', 'Mostre que você ajudou a construir o Gaio desde o começo.', 'perfil', 250, 'EXCLUSIVO', 2),
  ('gaio-plus-7d', '7 dias de Gaio Plus', 'Experimente os recursos Plus por uma semana usando seu XP.', 'beneficio', 400, 'PLUS', 3),
  ('gaio-plus-30d', '30 dias de Gaio Plus', 'Um mês inteiro de Gaio Plus sem pagar nada em reais.', 'beneficio', 1200, 'POPULAR', 4)
on conflict (slug) do nothing;
