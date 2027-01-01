-- Gaio — Migration v3: Personalização (ícone, banner) e RLS para Cargos (roles)
alter table public.servers
  add column if not exists icon_url text,
  add column if not exists banner_url text;

drop policy if exists "roles_select" on public.roles;
create policy "roles_select" on public.roles
  for select to authenticated using (true);

drop policy if exists "roles_insert_owner" on public.roles;
create policy "roles_insert_owner" on public.roles
  for insert to authenticated
  with check (
    exists (
      select 1 from public.servers s
      where s.id = server_id and s.owner_id = auth.uid()
    )
  );

drop policy if exists "roles_update_owner" on public.roles;
create policy "roles_update_owner" on public.roles
  for update to authenticated
  using (
    exists (
      select 1 from public.servers s
      where s.id = server_id and s.owner_id = auth.uid()
    )
  );

drop policy if exists "roles_delete_owner" on public.roles;
create policy "roles_delete_owner" on public.roles
  for delete to authenticated
  using (
    exists (
      select 1 from public.servers s
      where s.id = server_id and s.owner_id = auth.uid()
    )
  );
