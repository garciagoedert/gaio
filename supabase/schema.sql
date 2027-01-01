-- Gaio — Esquema Relacional Postgres (Supabase + Realtime)
-- Evolução do modelo JSONB único do Nyzoren Web para suportar
-- múltiplos servidores, canais de texto/voz, cargos, mensagens e presença em tempo real.

create extension if not exists "pgcrypto";

-- 1. Perfis de usuário (espelha auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  display_name text not null,
  avatar_url text,
  status text not null default 'online' check (status in ('online', 'idle', 'dnd', 'offline')),
  custom_status text,
  created_at timestamptz not null default now()
);

-- 2. Servidores (Comunidades)
create table if not exists public.servers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  icon_text text not null,
  accent_color text not null default '#00C853',
  owner_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- 3. Cargos (Roles)
create table if not exists public.roles (
  id uuid primary key default gen_random_uuid(),
  server_id uuid not null references public.servers(id) on delete cascade,
  name text not null,
  color text not null default '#FACC15',
  position int not null default 0,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

-- 4. Membros do servidor
create table if not exists public.members (
  server_id uuid not null references public.servers(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  nickname text,
  role_id uuid references public.roles(id) on delete set null,
  joined_at timestamptz not null default now(),
  primary key (server_id, user_id)
);

-- 5. Canais (texto, voz, palco/watch party)
create table if not exists public.channels (
  id uuid primary key default gen_random_uuid(),
  server_id uuid not null references public.servers(id) on delete cascade,
  category text not null default 'GERAL',
  name text not null,
  type text not null check (type in ('text', 'voice', 'stage')),
  topic text,
  position int not null default 0,
  livekit_room text generated always as ('gaio-' || id::text) stored,
  created_at timestamptz not null default now()
);

-- 6. Mensagens (com suporte a reply e anexo)
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  channel_id uuid not null references public.channels(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  content text not null,
  reply_to_id uuid references public.messages(id) on delete set null,
  edited_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_messages_channel_created
  on public.messages (channel_id, created_at desc);

-- 7. Estado de voz em tempo real (substitui voiceMemberRoom do Nyzoren Web)
create table if not exists public.voice_states (
  user_id uuid not null references public.profiles(id) on delete cascade,
  server_id uuid not null references public.servers(id) on delete cascade,
  channel_id uuid not null references public.channels(id) on delete cascade,
  is_muted boolean not null default false,
  is_deafened boolean not null default false,
  is_video_on boolean not null default false,
  is_screen_sharing boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, server_id)
);

-- RLS básico (habilitado por padrão)
alter table public.profiles enable row level security;
alter table public.servers enable row level security;
alter table public.roles enable row level security;
alter table public.members enable row level security;
alter table public.channels enable row level security;
alter table public.messages enable row level security;
alter table public.voice_states enable row level security;

-- Habilitar Realtime nas tabelas de baixa latência
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.voice_states;
alter publication supabase_realtime add table public.channels;
