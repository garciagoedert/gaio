begin;
create table public.webmail_operators(user_id uuid primary key references auth.users(id) on delete cascade);
alter table public.webmail_operators enable row level security;
revoke all on public.webmail_operators from public,anon,authenticated;
grant select on public.webmail_operators to authenticated;
create policy operator_self on public.webmail_operators for select to authenticated using(user_id=auth.uid());
insert into public.webmail_operators select id from public.profiles where is_platform_admin and account_status='active' and username='garcia';
create policy operator_required on public.webmail_messages as restrictive for all to authenticated
using(exists(select 1 from public.webmail_operators where user_id=auth.uid()));
commit;
