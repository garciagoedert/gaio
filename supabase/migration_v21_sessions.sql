begin;
create table public.hub_rooms(
 device uuid primary key,
 member_id uuid not null default auth.uid() references public.profiles on delete cascade,
 server_id uuid not null references public.servers on delete cascade,
 room uuid not null,
 title text not null check(length(trim(title)) between 1 and 40),
 touched timestamptz not null default now()
);
create index hub_rooms_server on public.hub_rooms(server_id,touched);
create table public.hub_cinema(
 post uuid primary key references public.hub_posts on delete cascade,
 playing boolean not null,
 seconds double precision not null check(seconds between 0 and 604800),
 touched timestamptz not null default now()
);
create function public.hub_clock() returns trigger language plpgsql set search_path='' as $$
begin new.touched=clock_timestamp(); return new; end;
$$;
create trigger hub_rooms_clock before insert or update on public.hub_rooms for each row execute function public.hub_clock();
create trigger hub_cinema_clock before insert or update on public.hub_cinema for each row execute function public.hub_clock();
alter table public.hub_rooms enable row level security;
alter table public.hub_cinema enable row level security;
revoke all on public.hub_rooms,public.hub_cinema from anon,public,authenticated;
grant select,delete,insert(device,server_id,room,title),update(device,server_id,room,title) on public.hub_rooms to authenticated;
grant select,insert(post,playing,seconds),update(post,playing,seconds) on public.hub_cinema to authenticated;
create policy rooms_read on public.hub_rooms for select to authenticated using(
 (member_id=auth.uid() or touched>now()-interval '150 seconds') and exists(select 1 from public.members m where m.server_id=hub_rooms.server_id and m.user_id=auth.uid()));
create policy rooms_write on public.hub_rooms for all to authenticated using(member_id=auth.uid()) with check(member_id=auth.uid() and exists(select 1 from public.members m where m.server_id=hub_rooms.server_id and m.user_id=auth.uid()));
create policy cinema_read on public.hub_cinema for select to authenticated using(exists(select 1 from public.hub_posts p where p.id=post and p.kind='watch'));
create policy cinema_write on public.hub_cinema for all to authenticated using(exists(select 1 from public.hub_posts p where p.id=post and p.author=auth.uid() and p.kind='watch'));
alter publication supabase_realtime add table public.hub_cinema;
commit;
