-- Migration v9: Sistema de Impulsos (Boost) nas Comunidades

alter table public.servers
  add column if not exists boost_count integer not null default 0,
  add column if not exists boost_level integer not null default 0;

create table if not exists public.community_boosts (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.servers(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  source text not null default 'xp' check (source in ('xp', 'plus', 'admin')),
  xp_spent integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_community_boosts_community on public.community_boosts(community_id, created_at desc);
create index if not exists idx_community_boosts_user on public.community_boosts(user_id, created_at desc);

alter table public.community_boosts enable row level security;
grant select, insert on public.community_boosts to authenticated;

drop policy if exists "community_boosts_select_all" on public.community_boosts;
create policy "community_boosts_select_all"
  on public.community_boosts for select
  to authenticated
  using (true);

drop policy if exists "community_boosts_insert_own" on public.community_boosts;
create policy "community_boosts_insert_own"
  on public.community_boosts for insert
  to authenticated
  with check (auth.uid() = user_id);

-- Função atômica para impulsionar uma comunidade (200 XP ou Gaio Plus)
create or replace function public.boost_community(
  p_community_id uuid,
  p_source text default 'xp'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_xp integer;
  v_is_plus boolean;
  v_cost integer := 200;
  v_new_count integer;
  v_new_level integer;
  v_recent_plus integer;
begin
  if v_uid is null then
    raise exception 'Usuário não autenticado';
  end if;

  if p_source = 'xp' then
    select coalesce(xp_balance, 0) into v_xp from public.profiles where id = v_uid for update;
    if v_xp < v_cost then
      raise exception 'XP insuficiente. Você precisa de % XP para impulsionar.', v_cost;
    end if;

    update public.profiles
      set xp_balance = v_xp - v_cost
      where id = v_uid;

    insert into public.xp_ledger (user_id, amount, reason, kind, ref_id)
    values (v_uid, -v_cost, 'Impulso em comunidade', 'purchase', p_community_id::text);

    insert into public.community_boosts (community_id, user_id, source, xp_spent)
    values (p_community_id, v_uid, 'xp', v_cost);

  elsif p_source = 'plus' then
    select coalesce(is_plus, false) into v_is_plus from public.profiles where id = v_uid;
    if not v_is_plus then
      raise exception 'Apenas assinantes Gaio Plus podem usar impulso gratuito.';
    end if;

    select count(*) into v_recent_plus
      from public.community_boosts
      where user_id = v_uid
        and source = 'plus'
        and created_at >= now() - interval '30 days';

    if v_recent_plus >= 1 then
      raise exception 'Você já usou seu impulso gratuito do Gaio Plus nos últimos 30 dias.';
    end if;

    insert into public.community_boosts (community_id, user_id, source, xp_spent)
    values (p_community_id, v_uid, 'plus', 0);
  elsif p_source = 'admin' then
    if not exists (
      select 1 from public.profiles
      where id = v_uid and is_platform_admin = true
    ) then
      raise exception 'Apenas administradores podem usar impulso infinito de admin.';
    end if;

    insert into public.community_boosts (community_id, user_id, source, xp_spent)
    values (p_community_id, v_uid, 'admin', 0);
  else
    raise exception 'Origem de impulso inválida';
  end if;

  select count(*) into v_new_count
    from public.community_boosts
    where community_id = p_community_id;

  v_new_level := case
    when v_new_count >= 5 then 2
    when v_new_count >= 2 then 1
    else 0
  end;

  update public.servers
    set boost_count = v_new_count,
        boost_level = v_new_level
    where id = p_community_id;

  return jsonb_build_object(
    'boost_count', v_new_count,
    'boost_level', v_new_level,
    'source', p_source
  );
end;
$$;

grant execute on function public.boost_community(uuid, text) to authenticated;
