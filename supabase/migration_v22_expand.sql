begin;
create table public.ga_records (
 id uuid primary key default gen_random_uuid(),
 actor uuid not null references public.profiles on delete cascade,
 kind text not null,
 scope text not null default '',
 data jsonb not null default '{}',
 ts timestamptz not null default now(),
 unique(actor,kind,scope)
);
create index ga_lookup on public.ga_records(kind,scope,ts);
alter table public.ga_records enable row level security;
revoke all on public.ga_records from public,authenticated,anon;

create function public.ga_friends(a uuid,b uuid) returns boolean language sql stable security definer set search_path=public,pg_temp as $$
select exists(select 1 from friendships where status='accepted' and (requester_id=a and addressee_id=b or requester_id=b and addressee_id=a))
$$;
revoke all on function public.ga_friends from public,authenticated,anon;

create function public.ga_card(page_type text,handle text,visit boolean default false) returns jsonb
language plpgsql security definer set search_path=public,pg_temp as $$
declare target uuid; info jsonb; cfg jsonb;
begin
 if page_type='u' then
  select p.id,r.data,jsonb_build_object('name',display_name,'handle',username,'avatar',avatar_url,'bio',bio) into target,cfg,info from profiles p join ga_records r on r.actor=p.id and r.kind='profile' where p.username=handle and account_status='active' and r.data->>'public'='true';
  if target is null then return null; end if;
  if visit and cfg->>'count'='true' and auth.uid() is not null and auth.uid()<>target then
   insert into ga_records(actor,kind,scope) values(auth.uid(),'visit',target::text) on conflict do nothing;
  end if;
  return info||jsonb_build_object('card',cfg-'library'-'rank','visits',case when cfg->>'count'='true' then (select count(*) from ga_records where kind='visit' and scope=target::text) end,
   'badges',case when cfg->>'badges'='true' then (select jsonb_agg(distinct data->>'name') from ga_records where actor=target and kind='award') end,
   'wall',(select jsonb_agg(jsonb_build_object('name',p.display_name,'text',r.data->>'text','type',r.data->>'type') order by r.ts desc) from ga_records r join profiles p on p.id=r.actor where r.kind='wall' and r.scope=target::text and r.data->>'ok'='true' and p.account_status='active'));
 elsif page_type='c' then
  select jsonb_build_object('name',s.name,'handle',slug,'avatar',icon_url,'bio',description,'category',s.category,'verified',exists(select 1 from ga_records where kind='verified' and scope=s.id::text),'card',jsonb_build_object('cover',coalesce(nullif(r.data->>'cover',''),s.banner_url),'color',accent_color,'rules',r.data->>'rules','welcome',r.data->>'welcome'),'members',(select count(*) from members where server_id=s.id)) into info from servers s left join ga_records r on r.scope=s.id::text and r.kind='config' and r.actor=s.owner_id where s.slug=handle and s.is_public;
  return info;
 end if;
 return null;
end$$;
grant execute on function public.ga_card to anon,authenticated;

create function public.ga_social(action text,p jsonb default '{}') returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare u uuid=auth.uid(); t uuid; k text; amount_x int; balance int; item shop_items%rowtype; d jsonb; obj ga_records%rowtype; dt date=(now() at time zone 'America/Sao_Paulo')::date;
begin
 if not exists(select 1 from profiles where id=u and account_status='active') then raise exception 'Conta indisponível'; end if;
 if octet_length(p::text)>950000 then raise exception 'Reduza as imagens'; end if;
 if action='home' then
  return jsonb_build_object('profile',(select data from ga_records where actor=u and kind='profile'),
    'wall',(select jsonb_agg(jsonb_build_object('id',r.id,'name',a.display_name,'data',r.data)) from ga_records r join profiles a on a.id=r.actor where r.scope=u::text and r.kind='wall'),
    'xp',(select xp_balance from profiles where id=u),
    'awards',(select jsonb_agg(distinct data->>'name') from ga_records where actor=u and kind='award'),
    'rep',(select count(distinct r.author) from hub_replies r join hub_posts h on h.id=r.post where h.author=u and r.author<>u and r.kind='thanks'),
    'gifts',(select jsonb_agg(jsonb_build_object('item',r.data->>'item','name',a.display_name)) from ga_records r join profiles a on a.id=r.actor where r.kind='gift' and r.data->>'to'=u::text),
    'games',(select jsonb_agg(game) from game_library where user_id=u),
    'best',(select jsonb_agg(x) from (select game,round(avg(rating),1) score,count(*) reviews from game_reviews group by game order by avg(rating) desc,count(*) desc limit 25)x));
 elsif action='profile' then
  if jsonb_typeof(p)<>'object' then raise exception 'Perfil inválido';end if;
  insert into ga_records(actor,kind,data) values(u,'profile',p) on conflict(actor,kind,scope) do update set data=excluded.data;
 elsif action='wall' then
  select id into t from profiles where username=p->>'handle' and account_status='active';
  if t is null or t=u or not exists(select 1 from ga_records where actor=t and kind='profile' and data->>'public'='true') or coalesce(length(trim(p->>'text')),0) not between 1 and 500 then raise exception 'Recado indisponível';end if;
  insert into ga_records(actor,kind,scope,data) values(u,'wall',t::text,jsonb_build_object('text',p->>'text','type',left(p->>'type',20),'ok',false)) on conflict(actor,kind,scope) do update set data=excluded.data,ts=now();
 elsif action='moderate' then
  if p->>'accept'='true' then update ga_records set data=data||'{"ok":true}' where id=(p->>'id')::uuid and scope=u::text and kind='wall';
  else delete from ga_records where id=(p->>'id')::uuid and scope=u::text and kind='wall'; end if;
 elsif action='compare' then
  t=(p->>'friend')::uuid;
  if not ga_friends(u,t) or not exists(select 1 from ga_records where actor=t and kind='profile' and data->>'library'='true') then raise exception 'Biblioteca não compartilhada'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('game',g.game,'match',exists(select 1 from game_library a where a.user_id=u and a.game=g.game and a.shelf is distinct from 'Quero jogar'))) from game_library g where g.user_id=t and g.shelf is distinct from 'Quero jogar'),'[]');
 elsif action='rank' then
  return coalesce((select jsonb_agg(x) from (select a.display_name as name,sum((r.data->>'points')::int) score from ga_records r join profiles a on a.id=r.actor where r.kind='award' and (a.id=u or exists(select 1 from ga_records m where m.kind='profile' and m.actor=a.id and m.data->>'rank'='true')) and r.ts>=case p->>'period' when 'week' then now()-interval '7 days' when 'month' then now()-interval '30 days' else '-infinity' end group by a.id order by score desc limit 50)x),'[]');
 elsif action='claim' then
  k=p->>'mission';
  if k='daily' then amount_x=5;
  elsif k='review' and exists(select 1 from game_reviews where user_id=u and (created_at at time zone 'America/Sao_Paulo')::date=dt) then amount_x=10;
  elsif k='event' and exists(select 1 from hub_posts where author=u and kind='event' and (created_at at time zone 'America/Sao_Paulo')::date=dt) then amount_x=10;
  else raise exception 'Missão ainda não concluída hoje';end if;
  insert into ga_records(actor,kind,scope,data) values(u,'award',dt::text||k,jsonb_build_object('name',case k when 'daily' then 'Presença' when 'review' then 'Crítica gamer' else 'Organização' end,'points',amount_x)) on conflict do nothing;
  if not found then raise exception 'Recompensa já recebida hoje';end if;
  update profiles set xp_balance=xp_balance+amount_x where id=u returning xp_balance into balance;
  insert into xp_ledger(user_id,amount,reason,kind,ref_id) values(u,amount_x,'Missão do Gaio','bonus',dt::text||k);
  return to_jsonb(balance);
 elsif action='buy' then
  t=coalesce((p->>'friend')::uuid,u);
  if t<>u and not ga_friends(u,t) then raise exception 'Escolha um amigo';end if;
  select * into item from shop_items where id=(p->>'item')::uuid and active and cost_xp>0;
  if not found or item.cost_xp is distinct from (p->>'cost')::int then raise exception 'Atualize a loja e confira o preço';end if;
  update profiles set xp_balance=xp_balance-item.cost_xp where id=u and xp_balance>=item.cost_xp returning xp_balance into balance;
  if not found then raise exception 'XP insuficiente';end if;
  if exists(select 1 from shop_redemptions where user_id=t and item_id=item.id and status='fulfilled') then raise exception 'Item já resgatado';end if;
  insert into shop_redemptions(user_id,item_id,cost_xp,status) values(t,item.id,item.cost_xp,'fulfilled');
  insert into xp_ledger(user_id,amount,reason,kind,ref_id) values(u,-item.cost_xp,case when t=u then 'Resgate: ' else 'Presente: ' end||item.title,'purchase',item.slug);
  if t<>u then insert into ga_records(actor,kind,scope,data) values(u,'gift',gen_random_uuid()::text,jsonb_build_object('to',t,'item',item.title));end if;
  return to_jsonb(balance);
 elsif action in ('reviews','like','comment') then
  t=(p->>'author')::uuid;k=t::text||':'||(p->>'game');
  if not exists(select 1 from game_reviews where user_id=t and game=p->>'game') then raise exception 'Avaliação indisponível';end if;
  if action='like' then
   delete from ga_records where actor=u and kind='like' and scope=k;
   if not found then insert into ga_records(actor,kind,scope) values(u,'like',k);end if;
  elsif action='comment' and length(trim(p->>'text')) between 1 and 400 then
   insert into ga_records(actor,kind,scope,data) values(u,'comment',gen_random_uuid()::text,jsonb_build_object('key',k,'text',p->>'text'));
  end if;
  return jsonb_build_object('likes',(select count(*) from ga_records where kind='like' and scope=k),'comments',(select jsonb_agg(jsonb_build_object('name',a.display_name,'text',r.data->>'text') order by r.ts) from ga_records r join profiles a on a.id=r.actor where r.kind='comment' and r.data->>'key'=k));
 elsif action='tournaments' then
  return coalesce((select jsonb_agg(x) from (select r.id,r.actor=u as mine,r.data,(select jsonb_agg(jsonb_build_object('id',a.id,'name',a.display_name) order by j.ts) from ga_records j join profiles a on a.id=j.actor where j.kind='signup' and j.scope=r.id::text) players from ga_records r where r.kind='cup' order by r.ts desc limit 40)x),'[]');
 elsif action='cup' and length(trim(p->>'name')) between 1 and 80 then
  insert into ga_records(actor,kind,scope,data) values(u,'cup',gen_random_uuid()::text,jsonb_build_object('name',p->>'name'));
 elsif action in ('signup','start','winner') then
  select * into obj from ga_records where id=(p->>'id')::uuid and kind='cup' for update;
  if not found then raise exception 'Torneio indisponível';end if;
  if action='signup' and not(obj.data?'round') then
   if (select count(*) from ga_records where kind='signup' and scope=obj.id::text)>=32 then raise exception 'Torneio lotado';end if;
   insert into ga_records(actor,kind,scope) values(u,'signup',obj.id::text) on conflict do nothing;
  elsif obj.actor=u and action='start' and not(obj.data?'round') then
   select jsonb_agg(actor order by random()) into d from ga_records where kind='signup' and scope=obj.id::text;
   if coalesce(jsonb_array_length(d),0)<2 then raise exception 'São necessários dois jogadores';end if;
   update ga_records set data=data||jsonb_build_object('round',d,'wins','{}'::jsonb,'history','[]'::jsonb) where id=obj.id;
  elsif obj.actor=u and action='winner' and obj.data->'round'=p->'round' and jsonb_array_length(obj.data->'round')>1 then
   t=(p->>'winner')::uuid;
   select ((ord-1)/2)::text into k from jsonb_array_elements_text(obj.data->'round') with ordinality x(v,ord) where v=t::text;
   if k is null or obj.data->'wins'?k then raise exception 'Resultado inválido';end if;
   d=jsonb_set(obj.data,array['wins',k],to_jsonb(t));
   if jsonb_array_length(d->'round')%2=1 then d=jsonb_set(d,array['wins',(jsonb_array_length(d->'round')/2)::text],d->'round'->-1);end if;
   if (select count(*) from jsonb_object_keys(d->'wins'))=(jsonb_array_length(d->'round')+1)/2 then
    d=d||jsonb_build_object('history',(d->'history')||jsonb_build_array(d->'round'),'round',(select jsonb_agg(value order by key::int) from jsonb_each(d->'wins')),'wins','{}'::jsonb);
   end if;
   update ga_records set data=d where id=obj.id;
  else raise exception 'Etapa encerrada';end if;
 else raise exception 'Ação indisponível';end if;
 return 'true';
end$$;
revoke all on function public.ga_social from public,anon;
grant execute on function public.ga_social to authenticated;

create function public.ga_guard_profile() returns trigger language plpgsql set search_path=public,pg_temp as $$
begin
 if current_user in ('authenticated','anon') then
  if tg_op='INSERT' then new.xp_balance=0;new.is_platform_admin=false;new.account_status='active';new.plan='free';
  elsif new.xp_balance is distinct from old.xp_balance or new.is_platform_admin is distinct from old.is_platform_admin or new.account_status is distinct from old.account_status or new.plan is distinct from old.plan then
    if not exists(select 1 from profiles where id=auth.uid() and is_platform_admin and account_status='active') then raise exception 'Ação reservada';end if;
  end if;
 end if;
 return new;
end$$;
create trigger ga_profile_guard before insert or update on public.profiles for each row execute function public.ga_guard_profile();
revoke insert,update,delete on public.shop_redemptions,public.xp_ledger from authenticated,anon,public;

create function public.ga_leave() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
 delete from ga_records where actor=old.user_id and scope=old.server_id::text and kind in ('agree','manager');
 return old;
end$$;
create trigger ga_leave_cleanup after delete on public.members for each row execute function public.ga_leave();
create function public.ga_manager(s uuid,u uuid) returns boolean language sql stable security definer set search_path=public,pg_temp as $$
 select exists(select 1 from servers where id=s and owner_id=u) or exists(select 1 from ga_records r join members m on r.actor=m.user_id and m.server_id=s where r.kind='manager' and r.scope=s::text and r.actor=u)
$$;
revoke all on function public.ga_manager from public,authenticated,anon;
create function public.ga_server(action text,s uuid,p jsonb default '{}') returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare u uuid=auth.uid(); own uuid; boss boolean; admin boolean; cfg jsonb; rid uuid; t uuid; k text=s::text;
begin
 select is_platform_admin into admin from profiles where id=u and account_status='active';
 select owner_id into own from servers where id=s;
 if admin is null or own is null or octet_length(p::text)>240000 then raise exception 'Acesso inválido';end if;
 if action='verify' and admin then
   delete from ga_records where kind='verified' and scope=k;
   if p->>'on'='true' then insert into ga_records(actor,kind,scope) values(u,'verified',k);end if;
   return 'true';
 end if;
 if own<>u and not exists(select 1 from members where server_id=s and user_id=u) then raise exception 'Entre na comunidade';end if;
 boss=ga_manager(s,u);
 select data into cfg from ga_records where kind='config' and actor=own and scope=k;
 if action='allowed' then
  return to_jsonb(coalesce(cfg->>'rules','')='' or own=u or exists(select 1 from ga_records where actor=u and kind='agree' and scope=k and data->>'rules'=cfg->>'rules'));
 end if;
 if action='load' then
  return jsonb_build_object('owner',own=u,'manager',boss,'admin',admin,'verified',exists(select 1 from ga_records where kind='verified' and scope=k),'slug',(select slug from servers where id=s),
  'config',case when boss then cfg else cfg-'blocked'-'answer'-'trigger' end,
  'accepted',coalesce(cfg->>'rules','')='' or own=u or exists(select 1 from ga_records where actor=u and kind='agree' and scope=k and data->>'rules'=cfg->>'rules'),
  'tickets',(select jsonb_agg(x) from (select r.id,r.data,a.display_name as name from ga_records r join profiles a on a.id=r.actor where r.kind='ticket' and r.data->>'server'=k and (r.actor=u or boss) order by r.ts desc limit 60)x),
  'stats',case when boss then jsonb_build_object('members',(select count(*) from members where server_id=s),'new',(select count(*) from members where server_id=s and joined_at>now()-interval '7 days'),'messages',(select count(*) from messages m join channels c on c.id=m.channel_id where c.server_id=s and m.created_at>now()-interval '7 days'),'active',(select count(distinct m.author_id) from messages m join channels c on c.id=m.channel_id where c.server_id=s and m.created_at>now()-interval '7 days')) end,
  'logs',case when boss then (select jsonb_agg(x) from (select r.ts,r.data,a.display_name as name from ga_records r join profiles a on a.id=r.actor where r.kind='log' and r.data->>'server'=k order by ts desc limit 30)x) end,
  'roster',case when own=u then (select jsonb_agg(jsonb_build_object('id',a.id,'name',a.display_name,'role',m.role_id)) from members m join profiles a on a.id=m.user_id where m.server_id=s and m.user_id<>u) end,
  'roles',(select jsonb_agg(x) from (select id,name,color,is_admin,position from roles where server_id=s order by position desc)x));
 elsif action='config' and u=own then
  insert into ga_records(actor,kind,scope,data) values(u,'config',k,p) on conflict(actor,kind,scope) do update set data=excluded.data;

 elsif action='agree' then
  if coalesce(p->>'rules','')<>coalesce(cfg->>'rules','') then raise exception 'Confira as regras atualizadas';end if;
  insert into ga_records(actor,kind,scope,data) values(u,'agree',k,p) on conflict(actor,kind,scope) do update set data=excluded.data;
  return 'true';
 elsif action='ticket' and length(trim(p->>'text')) between 1 and 1000 then
  insert into ga_records(actor,kind,scope,data) values(u,'ticket',gen_random_uuid()::text,jsonb_build_object('server',s,'text',p->>'text'));return 'true';
 elsif action='resolve' and boss then
  update ga_records set data=data||jsonb_build_object('reply',left(p->>'text',1000)) where id=(p->>'id')::uuid and data->>'server'=k and kind='ticket';
 elsif action='role' and u=own and length(trim(p->>'name')) between 1 and 30 and p->>'color'~'^#[0-9a-fA-F]{6}$' then
  insert into roles(server_id,name,color,position,is_admin) values(s,p->>'name',p->>'color',greatest(1,least(99,(p->>'level')::int)),p->>'manager'='true');
 elsif action='assign' and u=own then
  t=(p->>'member')::uuid;rid=nullif(p->>'role','')::uuid;
  if t=own or (rid is not null and not exists(select 1 from roles where id=rid and server_id=s)) then raise exception 'Cargo inválido';end if;
  update members set role_id=rid where user_id=t and server_id=s;
  if not found then raise exception 'Membro ausente';end if;
  delete from ga_records where kind='manager' and actor=t and scope=k;
  if exists(select 1 from roles where id=rid and is_admin) then insert into ga_records(actor,kind,scope) values(t,'manager',k);end if;
 else raise exception 'Sem permissão';end if;
 insert into ga_records(actor,kind,scope,data) values(u,'log',gen_random_uuid()::text,jsonb_build_object('server',s,'action',action,'target',coalesce(p->>'member',p->>'name',p->>'id','')));
 return 'true';
end$$;
revoke all on function public.ga_server from public,anon;
grant execute on function public.ga_server to authenticated;

create function public.ga_filter() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare cfg jsonb; s uuid; own uuid;
begin
 select c.server_id,a.owner_id into s,own from channels c join servers a on a.id=c.server_id where c.id=new.channel_id;
 select data into cfg from ga_records where kind='config' and actor=own and scope=s::text;
 if new.author_id<>own and coalesce(cfg->>'rules','')<>'' and not exists(select 1 from ga_records where actor=new.author_id and kind='agree' and scope=s::text and data->>'rules'=cfg->>'rules') then raise exception 'Aceite as regras da comunidade antes de conversar';end if;
 if exists(select 1 from regexp_split_to_table(lower(cfg->>'blocked'),',') w where trim(w)<>'' and strpos(lower(new.content),trim(w))>0) then raise exception 'Mensagem bloqueada pelas regras da comunidade';end if;
 if tg_op='INSERT' then
  perform pg_advisory_xact_lock(hashtext(new.author_id::text));
  if (select count(*) from messages where author_id=new.author_id and channel_id=new.channel_id and created_at>now()-interval '10 seconds')>=8 or exists(select 1 from messages where author_id=new.author_id and channel_id=new.channel_id and created_at>now()-interval '8 seconds' and content=new.content and length(content)>8) then raise exception 'Aguarde uns segundos antes de repetir a mensagem';end if;
 end if;
 return new;
end$$;
create trigger ga_chat_guard before insert or update of content on public.messages for each row execute function public.ga_filter();

create function public.ga_chat(action text,peer uuid,dm boolean,p jsonb default '{}') returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare u uuid=auth.uid(); s uuid; k text; m uuid; a uuid; v text=p->>'value'; manager boolean=false; cfg jsonb; mid text; answer text;
begin
 if not exists(select 1 from profiles where id=u and account_status='active') or peer is null or octet_length(p::text)>460000 then raise exception 'Acesso inválido';end if;
 if dm then
  if not ga_friends(u,peer) then raise exception 'Amizade necessária';end if;
  k=least(u,peer)::text||':'||greatest(u,peer)::text;
 else
  select server_id into s from channels where id=peer;
  if not exists(select 1 from members where server_id=s and user_id=u) and not exists(select 1 from servers where id=s and owner_id=u) then raise exception 'Entre na comunidade';end if;
  manager=ga_manager(s,u);k=peer::text;
  select r.data into cfg from ga_records r join servers b on b.owner_id=r.actor where r.kind='config' and r.scope=s::text and b.id=s;
 end if;
 if action='state' then
  return jsonb_build_object('manager',manager,'welcome',cfg->>'welcome',
    'activity',(select jsonb_agg(jsonb_build_object('kind',r.kind,'name',b.display_name,'ts',r.ts)) from ga_records r join profiles b on b.id=r.actor where r.scope=k and r.actor<>u and ((r.kind='typing' and r.ts>now()-interval '5 seconds') or (dm and r.kind='read'))),
    'marks',(select jsonb_agg(jsonb_build_object('kind',r.kind,'id',r.data->>'id','value',r.data->>'value','mine',r.actor=u,'name',b.display_name)) from ga_records r join profiles b on b.id=r.actor where r.data->>'chat'=k and r.kind in ('emoji','pin','vote','save','reply','auto') and (r.kind<>'save' or r.actor=u)),
    'short',(select jsonb_agg(jsonb_build_object('id',r.id,'name',b.display_name,'body',r.data->>'value','until',r.ts+interval '5 minutes') order by r.ts) from ga_records r join profiles b on b.id=r.actor where r.kind='short' and r.data->>'chat'=k and r.ts>now()-interval '5 minutes'));
 elsif action in ('typing','read') then
  insert into ga_records(actor,kind,scope) values(u,action,k) on conflict(actor,kind,scope) do update set ts=now();return 'true';
 elsif action='short' then
  if length(trim(v)) not between 1 and 500 then raise exception 'Mensagem inválida';end if;
  if not dm then
   if coalesce(cfg->>'rules','')<>'' and not exists(select 1 from servers where id=s and owner_id=u) and not exists(select 1 from ga_records where actor=u and kind='agree' and scope=s::text and data->>'rules'=cfg->>'rules') then raise exception 'Aceite as regras';end if;
   if exists(select 1 from regexp_split_to_table(lower(cfg->>'blocked'),',') w where trim(w)<>'' and strpos(lower(v),trim(w))>0) then raise exception 'Mensagem bloqueada';end if;
  end if;
  if (select count(*) from ga_records where actor=u and kind='short' and ts>now()-interval '10 seconds')>=6 then raise exception 'Aguarde alguns segundos';end if;
  delete from ga_records where actor=u and kind='short' and ts<=now()-interval '5 minutes';
  insert into ga_records(actor,kind,scope,data) values(u,'short',gen_random_uuid()::text,jsonb_build_object('chat',k,'value',v));return 'true';
 elsif action='send' then
  if coalesce(length(trim(v)),0) not between 1 and 440000 then raise exception 'Mensagem inválida';end if;
  if dm then insert into direct_messages(sender_id,receiver_id,content) values(u,peer,v) returning id into m;
  else insert into messages(channel_id,author_id,content) values(peer,u,v) returning id into m;end if;
  if not dm and p->>'event' is not null then
    if (p->>'event')::timestamptz<=now() or length(v)>1200 then raise exception 'Evento inválido';end if;
    insert into hub_posts(author,community,kind,body,details) values(u,s,'event',v,jsonb_build_object('when',p->>'event'));
  end if;
  if p->>'reply' is not null and (dm and exists(select 1 from direct_messages where id=(p->>'reply')::uuid and sender_id in (u,peer) and receiver_id in (u,peer)) or not dm and exists(select 1 from messages where id=(p->>'reply')::uuid and channel_id=peer)) then
   insert into ga_records(actor,kind,scope,data) values(u,'reply',m::text,jsonb_build_object('chat',k,'id',m,'value',p->>'reply'));
  end if;
  if not dm and trim(coalesce(cfg->>'trigger',''))<>'' and lower(trim(v))=lower(trim(cfg->>'trigger')) then
    insert into ga_records(actor,kind,scope,data) values(u,'auto',m::text,jsonb_build_object('chat',k,'id',m,'value',left(cfg->>'answer',300)));
  end if;
  return to_jsonb(m);
 end if;
 m=(p->>'id')::uuid;mid=m::text;
 if dm then select sender_id into a from direct_messages where id=m and sender_id in (u,peer) and receiver_id in (u,peer);
 else select author_id into a from messages where id=m and channel_id=peer;end if;
 if a is null then raise exception 'Mensagem não encontrada';end if;
 if action='edit' and a=u and length(trim(v)) between 1 and 4000 then
  if dm then update direct_messages set content=v where id=m;
  else update messages set content=v,edited_at=now() where id=m;end if;
 elsif action in ('emoji','save','vote','pin') and (action<>'pin' or dm or manager) then
  if action in ('vote','emoji') then
   update ga_records set data=jsonb_set(data,'{value}',to_jsonb(left(v,24))) where kind=action and actor=u and scope=mid and data->>'value'<>v;
   if found then return 'true';end if;
  end if;
  if action='pin' then delete from ga_records where kind='pin' and scope=mid;
  else delete from ga_records where kind=action and actor=u and scope=mid;end if;
  if not found then insert into ga_records(actor,kind,scope,data) values(u,action,mid,jsonb_build_object('chat',k,'id',m,'value',left(v,24)));end if;
 else raise exception 'Sem permissão';end if;
 return 'true';
end$$;
revoke all on function public.ga_chat from public,anon;
grant execute on function public.ga_chat to authenticated;
commit;
