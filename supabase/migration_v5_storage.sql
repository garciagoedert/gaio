-- Migration v5: Bucket público de mídia no Supabase Storage (gaio-media)

insert into storage.buckets (id, name, public)
values ('gaio-media', 'gaio-media', true)
on conflict (id) do update set public = true;

drop policy if exists "gaio_media_select_public" on storage.objects;
create policy "gaio_media_select_public"
  on storage.objects for select
  using (bucket_id = 'gaio-media');

drop policy if exists "gaio_media_insert_auth" on storage.objects;
create policy "gaio_media_insert_auth"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'gaio-media');

drop policy if exists "gaio_media_delete_auth" on storage.objects;
create policy "gaio_media_delete_auth"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'gaio-media' and auth.uid() = owner);
