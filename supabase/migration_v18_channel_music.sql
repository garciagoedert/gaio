-- Música / live fixa 24/7 por canal (YouTube URL ou ID)
alter table if exists public.channels
  add column if not exists pinned_music_url text;
