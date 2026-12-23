-- AgencyX · Migration 4 · Módulo Produtos
-- Campos para promoções (preço "de/por" e unidade), limites do bucket de imagens e índices.

alter table public.products
  add column unit text check (unit is null or char_length(btrim(unit)) between 1 and 12),
  add column old_price numeric(12, 2) check (old_price is null or old_price >= 0);

-- Só imagens, até 10 MB por arquivo (também é validado no app).
update storage.buckets
set file_size_limit = 10485760,
    allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp']
where id = 'assets';

alter table public.assets
  add constraint assets_mime_check
  check (mime_type is null or mime_type in ('image/png', 'image/jpeg', 'image/webp'));

create index assets_product_idx on public.assets (product_id) where product_id is not null;
create index products_campaign_idx on public.products (campaign_id) where campaign_id is not null;
