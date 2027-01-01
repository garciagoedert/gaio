-- Migration v10: Categoria nas Comunidades (public.servers)

alter table public.servers
  add column if not exists category text not null default 'entretenimento';
