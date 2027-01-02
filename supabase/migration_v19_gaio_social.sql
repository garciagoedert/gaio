begin;
create table public.hub_posts(
 id uuid primary key default gen_random_uuid(),
 author uuid not null default auth.uid() references public.profiles on delete cascade,
 kind text not null check(kind in ('post','story','status','poll','event','group','forum','notice','wall','poke','game','video','call','watch','radio')),
 body text not null check(length(trim(body)) between 1 and 1200),
 details jsonb not null default '{}' check(jsonb_typeof(details)='object' and octet_length(details::text)<=3000),
 community uuid references public.servers on delete cascade,
 recipient uuid references public.profiles on delete cascade,
 created_at timestamptz not null default now(),
 expires_at timestamptz,
 check(num_nonnulls(community,recipient)<=1),
 check((kind in ('wall','poke'))=(recipient is not null)),
 check(kind not in ('game','video','call') or community is null),
 check(kind not in ('story','status','game','video','call','poke') or (expires_at is not null and expires_at<=created_at+interval '24 hours'))
);
create index hub_recent on public.hub_posts(created_at desc);
create index hub_author on public.hub_posts(author,created_at desc);
create table public.hub_replies(
 id uuid primary key default gen_random_uuid(),
 post uuid not null references public.hub_posts on delete cascade,
 author uuid not null default auth.uid() references public.profiles on delete cascade,
 kind text not null check(kind in ('like','comment','vote','join','thanks','solution')),
 body text not null default '' check(length(body)<=500),
 created_at timestamptz not null default now()
);
create unique index hub_once on public.hub_replies(post,author,kind) where kind<>'comment';
create index hub_thread on public.hub_replies(post,created_at);
alter table public.hub_posts enable row level security;
alter table public.hub_replies enable row level security;
revoke all on public.hub_posts,public.hub_replies from public,anon,authenticated;
grant select,delete on public.hub_posts,public.hub_replies to authenticated;
grant insert(kind,body,details,community,recipient,expires_at) on public.hub_posts to authenticated;
grant insert(post,kind,body) on public.hub_replies to authenticated;
create policy hub_read on public.hub_posts for select to authenticated using(
 (expires_at is null or expires_at>now()) and (
 author=auth.uid() or
 (community is not null and exists(select 1 from public.members m where m.server_id=community and m.user_id=auth.uid())) or
 (community is null and (recipient is null or recipient=auth.uid()) and exists(select 1 from public.friendships f where f.status='accepted' and ((f.requester_id=author and f.addressee_id=auth.uid()) or (f.addressee_id=author and f.requester_id=auth.uid()))))
 ));
create policy hub_write on public.hub_posts for insert to authenticated with check(
 author=auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid() and p.account_status='active')
 and (community is null or exists(select 1 from public.members m where m.server_id=community and m.user_id=auth.uid()))
 and (kind<>'notice' or exists(select 1 from public.servers s where s.id=community and s.owner_id=auth.uid()))
 and (recipient is null or exists(select 1 from public.friendships f where f.status='accepted' and ((f.requester_id=recipient and f.addressee_id=auth.uid()) or (f.addressee_id=recipient and f.requester_id=auth.uid()))))
);
create policy hub_remove on public.hub_posts for delete to authenticated using(author=auth.uid() or recipient=auth.uid() or exists(select 1 from public.servers s where s.id=community and s.owner_id=auth.uid()));
create policy thread_read on public.hub_replies for select to authenticated using(exists(select 1 from public.hub_posts p where p.id=post));
create policy thread_write on public.hub_replies for insert to authenticated with check(
 author=auth.uid() and exists(select 1 from public.profiles u where u.id=auth.uid() and u.account_status='active')
 and exists(select 1 from public.hub_posts p where p.id=post
 and (hub_replies.kind<>'solution' or p.author=auth.uid())
 and (hub_replies.kind<>'vote' or (p.kind='poll' and hub_replies.body in ('0','1'))))
);
create policy thread_remove on public.hub_replies for delete to authenticated using(author=auth.uid() or exists(select 1 from public.hub_posts p where p.id=post and p.author=auth.uid() and hub_replies.kind='comment'));
commit;
