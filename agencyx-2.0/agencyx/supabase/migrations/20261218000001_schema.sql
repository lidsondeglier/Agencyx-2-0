-- AgencyX · Migration 1 · Estrutura principal
-- Modelo: cada registro pertence a um workspace; usuários acessam via workspace_members.

create type public.workspace_role as enum ('owner', 'admin', 'member');
create type public.campaign_status as enum ('draft', 'in_production', 'done');

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text check (full_name is null or char_length(full_name) <= 160),
  created_at timestamptz not null default now()
);

create table public.workspace_members (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.workspace_role not null default 'member',
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);
create index workspace_members_user_idx on public.workspace_members (user_id);

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 160),
  contact text check (contact is null or char_length(contact) <= 240),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, workspace_id)
);
create index clients_workspace_idx on public.clients (workspace_id, created_at desc);

create table public.campaigns (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  client_id uuid not null,
  name text not null check (char_length(btrim(name)) between 1 and 160),
  note text check (note is null or char_length(note) <= 500),
  status public.campaign_status not null default 'draft',
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, workspace_id),
  -- O cliente precisa ser do mesmo workspace da campanha.
  -- RESTRICT: um cliente com campanhas não pode ser excluído por engano.
  foreign key (client_id, workspace_id)
    references public.clients (id, workspace_id) on delete restrict
);
create index campaigns_workspace_idx on public.campaigns (workspace_id, created_at desc);
create index campaigns_client_idx on public.campaigns (client_id);

create table public.activity_log (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid default auth.uid() references auth.users (id) on delete set null,
  message text not null check (char_length(message) between 1 and 300),
  created_at timestamptz not null default now()
);
create index activity_workspace_idx on public.activity_log (workspace_id, created_at desc);

-- updated_at automático
create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = clock_timestamp();
  return new;
end $$;

create trigger clients_updated_at before update on public.clients
  for each row execute function public.set_updated_at();
create trigger campaigns_updated_at before update on public.campaigns
  for each row execute function public.set_updated_at();

-- Novo usuário (criado por convite): cria o perfil e o coloca no workspace.
-- O primeiro usuário cria o workspace e vira owner; os seguintes entram como member.
-- (Para multi-agência no futuro, troque esta regra por convite com workspace_id.)
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  ws uuid;
begin
  insert into public.profiles (id, full_name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)), 160));

  select id into ws from public.workspaces order by created_at asc limit 1;
  if ws is null then
    insert into public.workspaces (name) values ('Minha agência') returning id into ws;
    insert into public.workspace_members (workspace_id, user_id, role) values (ws, new.id, 'owner');
  else
    insert into public.workspace_members (workspace_id, user_id, role) values (ws, new.id, 'member');
  end if;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

revoke execute on function public.handle_new_user() from public, anon, authenticated;
