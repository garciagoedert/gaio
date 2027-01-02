begin;
create table public.game_library (
 user_id uuid default auth.uid() references public.profiles(id) on delete cascade,
 game text check(length(game) between 1 and 100),
 shelf text check(shelf in ('Quero jogar','Jogando','Zerei','Parei')),
 favorite boolean not null default false,
 primary key(user_id,game)
);
create table public.game_reviews (
 user_id uuid default auth.uid() references public.profiles(id) on delete cascade,
 game text check(length(game) between 1 and 100),
 rating smallint not null check(rating between 1 and 5),
 body text not null check(length(trim(body)) between 1 and 1200),
 created_at timestamptz not null default now(),
 primary key(user_id,game)
);
create index game_reviews_game on public.game_reviews(game,created_at desc);
alter table public.game_library enable row level security;
alter table public.game_reviews enable row level security;
revoke all on public.game_library, public.game_reviews from public,anon,authenticated;
grant select,insert,update,delete on public.game_library, public.game_reviews to authenticated;
create policy own_collection on public.game_library for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy own_reviews on public.game_reviews for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy read_reviews on public.game_reviews for select to authenticated using(true);
commit;
