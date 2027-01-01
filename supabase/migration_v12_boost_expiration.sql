-- Migration v12: Expiração de 30 dias para Impulsos (Boost)

alter table public.community_boosts
  add column if not exists expires_at timestamptz not null default (now() + interval '30 days');

update public.community_boosts
  set expires_at = created_at + interval '30 days'
  where expires_at is null;

create index if not exists idx_community_boosts_active
  on public.community_boosts(community_id, expires_at);

-- Atualiza função RPC para contabilizar apenas boosts ativos (não expirados)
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
  v_expires_at timestamptz := now() + interval '30 days';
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
    values (v_uid, -v_cost, 'Impulso em comunidade (30 dias)', 'purchase', p_community_id::text);

    insert into public.community_boosts (community_id, user_id, source, xp_spent, expires_at)
    values (p_community_id, v_uid, 'xp', v_cost, v_expires_at);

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

    insert into public.community_boosts (community_id, user_id, source, xp_spent, expires_at)
    values (p_community_id, v_uid, 'plus', 0, v_expires_at);

  elsif p_source = 'admin' then
    if not exists (
      select 1 from public.profiles
      where id = v_uid and is_platform_admin = true
    ) then
      raise exception 'Apenas administradores podem usar impulso infinito de admin.';
    end if;

    insert into public.community_boosts (community_id, user_id, source, xp_spent, expires_at)
    values (p_community_id, v_uid, 'admin', 0, v_expires_at);
  else
    raise exception 'Origem de impulso inválida';
  end if;

  select count(*) into v_new_count
    from public.community_boosts
    where community_id = p_community_id
      and expires_at > now();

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
    'source', p_source,
    'expires_at', v_expires_at
  );
end;
$$;

grant execute on function public.boost_community(uuid, text) to authenticated;
