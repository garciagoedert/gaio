begin;
alter table public.social_presence
  add column game text,
  add column game_since timestamptz,
  add column steam boolean not null default false,
  add column track text;

-- Keep social_tick for existing clients. Details use the same visibility and TTL as presence.
create function public.social_activity(d uuid,s text,c boolean,g text,started timestamptz,via_steam boolean,music text)
returns void language plpgsql security definer set search_path='' as $$
begin
  delete from public.social_presence where user_id=auth.uid() and seen_at < now()-interval '1 day';
  insert into public.social_presence(user_id,device,state,in_call,seen_at,game,game_since,steam,track)
  values(auth.uid(),d,s,c and s<>'offline',now(),
      case when s<>'offline' then nullif(left(trim(g),100),'') end,
      case when s<>'offline' and g is not null and started is not null
        then least(started,now()) end,
      (s<>'offline' and g is not null and coalesce(via_steam,false)),
      case when s<>'offline' then nullif(left(trim(music),100),'') end)
  on conflict(user_id,device) do update set
    state=excluded.state,in_call=excluded.in_call,seen_at=excluded.seen_at,
    game=excluded.game,game_since=excluded.game_since,steam=excluded.steam,track=excluded.track;
end;
$$;
revoke all on function public.social_activity(uuid,text,boolean,text,timestamptz,boolean,text) from public,anon;
grant execute on function public.social_activity(uuid,text,boolean,text,timestamptz,boolean,text) to authenticated;
commit;
