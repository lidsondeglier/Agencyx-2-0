-- AgencyX · Migration 2 · Row Level Security
-- Regra: tudo é negado por padrão; só membros do workspace acessam os dados dele.

create function public.is_workspace_member(ws uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.workspace_members
    where workspace_id = ws and user_id = auth.uid()
  )
$$;

create function public.workspace_role_of(ws uuid) returns public.workspace_role
language sql stable security definer set search_path = public as $$
  select role from public.workspace_members
  where workspace_id = ws and user_id = auth.uid()
$$;

revoke execute on function public.is_workspace_member(uuid), public.workspace_role_of(uuid) from public, anon;
grant execute on function public.is_workspace_member(uuid), public.workspace_role_of(uuid) to authenticated;

alter table public.workspaces enable row level security;
alter table public.profiles enable row level security;
alter table public.workspace_members enable row level security;
alter table public.clients enable row level security;
alter table public.campaigns enable row level security;
alter table public.activity_log enable row level security;

-- Privilégios: anon não acessa nada; authenticated só o que as políticas permitirem.
revoke all on all tables in schema public from anon, authenticated;
grant select, update on public.workspaces to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.workspace_members to authenticated;
grant select, insert, update, delete on public.clients, public.campaigns to authenticated;
grant select, insert on public.activity_log to authenticated;

-- workspaces
create policy workspaces_select on public.workspaces for select to authenticated
  using (public.is_workspace_member(id));
create policy workspaces_update on public.workspaces for update to authenticated
  using (public.workspace_role_of(id) in ('owner', 'admin'))
  with check (public.workspace_role_of(id) in ('owner', 'admin'));

-- profiles: o próprio perfil e o de colegas do mesmo workspace
create policy profiles_select on public.profiles for select to authenticated
  using (
    id = auth.uid()
    or exists (
      select 1 from public.workspace_members wm
      where wm.user_id = profiles.id and public.is_workspace_member(wm.workspace_id)
    )
  );
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- workspace_members: todos veem a equipe; só o owner gerencia
create policy members_select on public.workspace_members for select to authenticated
  using (public.is_workspace_member(workspace_id));
create policy members_insert on public.workspace_members for insert to authenticated
  with check (public.workspace_role_of(workspace_id) = 'owner');
create policy members_update on public.workspace_members for update to authenticated
  using (public.workspace_role_of(workspace_id) = 'owner')
  with check (public.workspace_role_of(workspace_id) = 'owner');
create policy members_delete on public.workspace_members for delete to authenticated
  using (public.workspace_role_of(workspace_id) = 'owner');

-- clients
create policy clients_select on public.clients for select to authenticated
  using (public.is_workspace_member(workspace_id));
create policy clients_insert on public.clients for insert to authenticated
  with check (public.is_workspace_member(workspace_id) and created_by = auth.uid());
create policy clients_update on public.clients for update to authenticated
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));
create policy clients_delete on public.clients for delete to authenticated
  using (public.is_workspace_member(workspace_id));

-- campaigns
create policy campaigns_select on public.campaigns for select to authenticated
  using (public.is_workspace_member(workspace_id));
create policy campaigns_insert on public.campaigns for insert to authenticated
  with check (public.is_workspace_member(workspace_id) and created_by = auth.uid());
create policy campaigns_update on public.campaigns for update to authenticated
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));
create policy campaigns_delete on public.campaigns for delete to authenticated
  using (public.is_workspace_member(workspace_id));

-- activity_log: só leitura e inserção (histórico não se edita nem apaga pelo app)
create policy activity_select on public.activity_log for select to authenticated
  using (public.is_workspace_member(workspace_id));
create policy activity_insert on public.activity_log for insert to authenticated
  with check (public.is_workspace_member(workspace_id) and user_id = auth.uid());
