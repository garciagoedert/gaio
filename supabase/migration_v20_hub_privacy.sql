begin;
alter policy friendships_insert_own on public.friendships with check(requester_id=auth.uid() and status='pending');
alter policy friendships_update_own on public.friendships using(addressee_id=auth.uid() and status='pending') with check(addressee_id=auth.uid() and status in ('accepted','declined'));
revoke update on public.friendships from authenticated,anon,public;
grant update(status) on public.friendships to authenticated;
alter table public.hub_posts add column photo text check(photo is null or (kind in ('post','story') and length(photo)<=150000 and photo like 'data:image/jpeg;base64,%'));
grant insert(photo) on public.hub_posts to authenticated;
create function public.hub_mutuals() returns table(peer uuid,total bigint)
language sql stable security definer set search_path='' as $$
with mine as (
 select distinct case when requester_id=auth.uid() then addressee_id else requester_id end as uid
 from public.friendships where status='accepted' and auth.uid() in (requester_id,addressee_id)
)
select a.uid,count(distinct b.uid) from public.friendships f
join mine a on a.uid in (f.requester_id,f.addressee_id)
join mine b on b.uid in (f.requester_id,f.addressee_id) and b.uid<>a.uid
where f.status='accepted' group by a.uid;
$$;
revoke all on function public.hub_mutuals() from public,anon;
grant execute on function public.hub_mutuals() to authenticated;
commit;
