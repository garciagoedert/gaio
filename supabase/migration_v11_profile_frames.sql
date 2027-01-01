-- Migration v11: Molduras estáticas e animadas de Avatar e Banner

alter table public.profiles
  add column if not exists avatar_frame text not null default '',
  add column if not exists banner_frame text not null default '';

insert into public.shop_items (slug, title, description, category, cost_xp, badge_label, sort_order)
values
  ('moldura-esmeralda', 'Moldura Esmeralda Gaio', 'Borda estática verde esmeralda com brilho suave no seu avatar.', 'moldura', 180, 'MOLDURA', 9),
  ('moldura-dourada', 'Moldura Dourada Minimalista', 'Anel dourado clássico ao redor da sua foto de perfil.', 'moldura', 240, 'MOLDURA', 10),
  ('moldura-aurora-animada', 'Moldura Aurora (Animada)', 'Borda com gradiente giratório azul, esmeralda e violeta.', 'moldura', 450, 'ANIMADA', 11),
  ('moldura-pulso-roxo', 'Moldura Pulso Roxo (Animada)', 'Aura elétrica violeta pulsando em volta do seu avatar.', 'moldura', 500, 'ANIMADA', 12),
  ('banner-neon-estatico', 'Moldura de Banner Neon', 'Borda luminosa azul e ciano para destacar seu banner.', 'banner', 260, 'BANNER', 13),
  ('banner-aurora-shimmer', 'Banner Aurora (Animado)', 'Efeito de luz fluida passando suavemente pelo seu banner.', 'banner', 600, 'ANIMADA', 14)
on conflict (slug) do nothing;
