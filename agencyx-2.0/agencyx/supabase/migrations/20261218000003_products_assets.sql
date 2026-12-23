-- AgencyX · Migration 3 · Estrutura para os próximos módulos (Produtos e Arquivos)
-- As tabelas já existem com RLS; a interface será conectada nas próximas etapas.

create table public.products (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  campaign_id uuid,
  name text not null check (char_length(btrim(name)) between 1 and 200),
  price numeric(12, 2) check (price is null or price >= 0),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, workspace_id),
  foreign key (campaign_id, workspace_id)
    references public.campaigns (id, workspace_id) on delete set null (campaign_id)
);
create index products_workspace_idx on public.products (workspace_id, created_at desc);
create trigger products_updated_at before update on public.products
  for each row execute function public.set_updated_at();

create table public.assets (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  campaign_id uuid,
  product_id uuid,
  storage_path text not null unique,
  file_name text not null check (char_length(file_name) <= 255),
  mime_type text,
  size_bytes bigint check (size_bytes is null or size_bytes >= 0),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (campaign_id, workspace_id)
    references public.campaigns (id, workspace_id) on delete set null (campaign_id),
  foreign key (product_id, workspace_id)
    references public.products (id, workspace_id) on delete set null (product_id)
);
create index assets_workspace_idx on public.assets (workspace_id, created_at desc);

alter table public.products enable row level security;
alter table public.assets enable row level security;
revoke all on public.products, public.assets from anon, authenticated;
grant select, insert, update, delete on public.products, public.assets to authenticated;

create policy products_select on public.products for select to authenticated
  using (public.is_workspace_member(workspace_id));
create policy products_insert on public.products for insert to authenticated
  with check (public.is_workspace_member(workspace_id) and created_by = auth.uid());
create policy products_update on public.products for update to authenticated
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));
create policy products_delete on public.products for delete to authenticated
  using (public.is_workspace_member(workspace_id));

create policy assets_select on public.assets for select to authenticated
  using (public.is_workspace_member(workspace_id));
create policy assets_insert on public.assets for insert to authenticated
  with check (public.is_workspace_member(workspace_id) and created_by = auth.uid());
create policy assets_update on public.assets for update to authenticated
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));
create policy assets_delete on public.assets for delete to authenticated
  using (public.is_workspace_member(workspace_id));

-- Storage: bucket privado "assets". Caminho obrigatório: <workspace_id>/<arquivo>
insert into storage.buckets (id, name, public)
values ('assets', 'assets', false)
on conflict (id) do nothing;

create function public.storage_workspace_access(object_name text) returns boolean
language sql stable security definer set search_path = public as $$
  select case
    when (storage.foldername(object_name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      then public.is_workspace_member(((storage.foldername(object_name))[1])::uuid)
    else false
  end
$$;
revoke execute on function public.storage_workspace_access(text) from public, anon;
grant execute on function public.storage_workspace_access(text) to authenticated;

create policy assets_bucket_select on storage.objects for select to authenticated
  using (bucket_id = 'assets' and public.storage_workspace_access(name));
create policy assets_bucket_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'assets' and public.storage_workspace_access(name));
create policy assets_bucket_update on storage.objects for update to authenticated
  using (bucket_id = 'assets' and public.storage_workspace_access(name))
  with check (bucket_id = 'assets' and public.storage_workspace_access(name));
create policy assets_bucket_delete on storage.objects for delete to authenticated
  using (bucket_id = 'assets' and public.storage_workspace_access(name));
