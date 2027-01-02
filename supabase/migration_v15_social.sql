begin;
alter table public.profiles add column if not exists bio text;
create table public.social_presence (
  user_id uuid references public.profiles(id) on delete cascade,
  device uuid,
  state text not null check(state in ('online','idle','dnd','offline','gaming')),
  in_call boolean not null,
  seen_at timestamptz not null default now(),
  primary key(user_id,device)
);
alter table public.social_presence enable row level security;
revoke all on public.social_presence from anon,authenticated;
grant select on public.social_presence to authenticated;
create policy social_peers on public.social_presence for select to authenticated using (
  seen_at > now()-interval '2 minutes' and (
    user_id=(select auth.uid()) or exists(
      select 1 from public.friendships f where f.status='accepted' and (
        (f.requester_id=(select auth.uid()) and f.addressee_id=social_presence.user_id) or
        (f.addressee_id=(select auth.uid()) and f.requester_id=social_presence.user_id)
      )
    ) or exists(
      select 1 from public.members a join public.members b using(server_id)
      where a.user_id=(select auth.uid()) and b.user_id=social_presence.user_id
    )
  )
);
create function public.social_tick(d uuid,s text,c boolean) returns void
language plpgsql security definer set search_path='' as $$
begin
  delete from public.social_presence where user_id=auth.uid() and seen_at < now()-interval '1 day';
  insert into public.social_presence values(auth.uid(),d,s,c and s<>'offline',now())
  on conflict(user_id,device) do update set state=excluded.state,in_call=excluded.in_call,seen_at=now();
end;
$$;
revoke all on function public.social_tick(uuid,text,boolean) from public,anon;
grant execute on function public.social_tick(uuid,text,boolean) to authenticated;
alter publication supabase_realtime add table public.social_presence;
commit;
