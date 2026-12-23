\set ON_ERROR_STOP on
\set QUIET on
-- Usuários: A (owner), B (member, mesmo workspace), C (outro workspace/inquilino)
insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'a@agencyx.test'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'b@agencyx.test');

do $$
declare ws1 uuid; ws2 uuid; n int;
begin
  select id into ws1 from public.workspaces;
  assert (select count(*) from public.workspaces) = 1, 'primeiro usuario deve criar 1 workspace';
  assert (select role from public.workspace_members where user_id = 'aaaaaaaa-0000-0000-0000-000000000001') = 'owner', 'A deve ser owner';
  assert (select role from public.workspace_members where user_id = 'bbbbbbbb-0000-0000-0000-000000000002') = 'member', 'B deve ser member';
  assert (select count(*) from public.profiles) = 2, 'perfis criados';

  -- Usuário C em OUTRO workspace (simula outro inquilino)
  insert into auth.users (id, email) values ('cccccccc-0000-0000-0000-000000000003', 'c@outra.test');
  delete from public.workspace_members where user_id = 'cccccccc-0000-0000-0000-000000000003';
  insert into public.workspaces (name) values ('Outra agência') returning id into ws2;
  insert into public.workspace_members values (ws2, 'cccccccc-0000-0000-0000-000000000003', 'owner');
  perform set_config('test.ws1', ws1::text, false);
  perform set_config('test.ws2', ws2::text, false);
end $$;

-- Helper: executa SQL como um usuário e devolve o erro (ou null se deu certo)
create function pg_temp.try_as(uid text, stmt text) returns text language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', uid, true);
  set local role authenticated;
  begin
    execute stmt;
    reset role;
    return null;
  exception when others then
    reset role;
    return sqlstate || ': ' || sqlerrm;
  end;
end $$;
create function pg_temp.count_as(uid text, q text) returns bigint language plpgsql as $$
declare n bigint;
begin
  perform set_config('request.jwt.claim.sub', uid, true);
  set local role authenticated;
  execute 'select count(*) from (' || q || ') t' into n;
  reset role;
  return n;
end $$;

do $$
declare
  A text := 'aaaaaaaa-0000-0000-0000-000000000001';
  B text := 'bbbbbbbb-0000-0000-0000-000000000002';
  C text := 'cccccccc-0000-0000-0000-000000000003';
  ws1 text := current_setting('test.ws1');
  ws2 text := current_setting('test.ws2');
  err text; cid uuid;
begin
  -- 1. A cria cliente no próprio workspace
  err := pg_temp.try_as(A, format($f$insert into public.clients (workspace_id, name, contact) values (%L, 'Cliente A1', 'x@y.z')$f$, ws1));
  assert err is null, '1 falhou: ' || coalesce(err, '');

  -- 2. A NÃO cria cliente no workspace alheio
  err := pg_temp.try_as(A, format($f$insert into public.clients (workspace_id, name) values (%L, 'Invasão')$f$, ws2));
  assert err like '42501%', '2 deveria bloquear (RLS): ' || coalesce(err, 'sem erro');

  -- 3. Não dá para forjar created_by
  err := pg_temp.try_as(A, format($f$insert into public.clients (workspace_id, name, created_by) values (%L, 'Forjado', %L)$f$, ws1, B));
  assert err like '42501%', '3 deveria bloquear created_by forjado: ' || coalesce(err, 'sem erro');

  -- 4. B (member) enxerga e edita o cliente do mesmo workspace
  assert pg_temp.count_as(B, 'select 1 from public.clients') = 1, '4a B deve ver 1 cliente';
  err := pg_temp.try_as(B, $f$update public.clients set name = 'Cliente A1 editado'$f$);
  assert err is null, '4b falhou: ' || coalesce(err, '');
  assert (select name from public.clients) = 'Cliente A1 editado', '4c edição não persistiu';
  assert (select updated_at > created_at from public.clients), '4d updated_at não mudou';

  -- 5. C (outro inquilino) não vê nada do workspace 1
  assert pg_temp.count_as(C, 'select 1 from public.clients') = 0, '5a C não deve ver clientes';
  assert pg_temp.count_as(C, 'select 1 from public.profiles') = 1, '5b C só vê o próprio perfil';
  assert pg_temp.count_as(C, 'select 1 from public.workspaces') = 1, '5c C só vê o próprio workspace';
  assert pg_temp.count_as(C, 'select 1 from public.workspace_members') = 1, '5d C só vê a própria equipe';
  err := pg_temp.try_as(C, $f$update public.clients set name = 'hack'$f$);
  assert (select name from public.clients) = 'Cliente A1 editado', '5e C alterou dado alheio!';
  err := pg_temp.try_as(C, $f$delete from public.clients$f$);
  assert (select count(*) from public.clients) = 1, '5f C apagou dado alheio!';

  -- 6. A vê o perfil do colega B; C não vê A
  assert pg_temp.count_as(A, 'select 1 from public.profiles') = 2, '6a A vê A e B';

  -- 7. Campanha: precisa de cliente do MESMO workspace
  select id into cid from public.clients limit 1;
  err := pg_temp.try_as(A, format($f$insert into public.campaigns (workspace_id, client_id, name) values (%L, %L, 'Camp 1')$f$, ws1, cid));
  assert err is null, '7a falhou: ' || coalesce(err, '');
  err := pg_temp.try_as(C, format($f$insert into public.campaigns (workspace_id, client_id, name) values (%L, %L, 'Cruzada')$f$, ws2, cid));
  assert err is not null, '7b campanha ligada a cliente de outro workspace deveria falhar';

  -- 8. Cliente com campanhas não pode ser excluído (RESTRICT)
  err := pg_temp.try_as(A, $f$delete from public.clients$f$);
  assert err like '23503%', '8 deveria restringir exclusão: ' || coalesce(err, 'sem erro');

  -- 9. Status da campanha e edição
  err := pg_temp.try_as(B, $f$update public.campaigns set status = 'in_production'$f$);
  assert err is null, '9a falhou: ' || coalesce(err, '');
  err := pg_temp.try_as(B, $f$update public.campaigns set status = 'invalido'$f$);
  assert err is not null, '9b status inválido deveria falhar';

  -- 10. Equipe: member não gerencia membros nem altera o workspace
  err := pg_temp.try_as(B, format($f$insert into public.workspace_members values (%L, %L, 'owner')$f$, ws1, C));
  assert err like '42501%', '10a member não pode adicionar membros: ' || coalesce(err, 'sem erro');
  err := pg_temp.try_as(B, $f$update public.workspace_members set role = 'owner' where user_id = 'bbbbbbbb-0000-0000-0000-000000000002'$f$);
  assert (select role from public.workspace_members where user_id = B::uuid) = 'member', '10b B escalou privilégio!';
  err := pg_temp.try_as(B, $f$update public.workspaces set name = 'Sequestro'$f$);
  assert (select name from public.workspaces where id = ws1::uuid) = 'Minha agência', '10c B renomeou o workspace!';
  err := pg_temp.try_as(A, $f$update public.workspaces set name = 'AgencyX Studio'$f$);
  assert (select name from public.workspaces where id = ws1::uuid) = 'AgencyX Studio', '10d owner deveria renomear';

  -- 11. Histórico de atividade: grava, lê, mas não edita nem apaga
  err := pg_temp.try_as(A, format($f$insert into public.activity_log (workspace_id, message) values (%L, 'Cliente criado')$f$, ws1));
  assert err is null, '11a falhou: ' || coalesce(err, '');
  err := pg_temp.try_as(A, $f$update public.activity_log set message = 'x'$f$);
  assert err like '42501%', '11b ninguém edita histórico: ' || coalesce(err, 'sem erro');
  err := pg_temp.try_as(A, $f$delete from public.activity_log$f$);
  assert err like '42501%', '11c ninguém apaga histórico';
  assert pg_temp.count_as(C, 'select 1 from public.activity_log') = 0, '11d C não vê atividade alheia';

  -- 12. Sem login (anon e sem sub) não acessa nada
  set local role anon;
  begin
    perform 1 from public.clients;
    assert false, '12a anon leu clients';
  exception when insufficient_privilege then null;
  end;
  reset role;
  assert pg_temp.count_as('', 'select 1 from public.clients') = 0, '12b sem sessão não vê dados';

  -- 13. Funções internas não são chamáveis por anon
  set local role anon;
  begin
    perform public.is_workspace_member(ws1::uuid);
    assert false, '13 anon executou função interna';
  exception when insufficient_privilege then null;
  end;
  reset role;

  -- 14. Storage: caminho <workspace>/<arquivo>
  err := pg_temp.try_as(A, format($f$insert into storage.objects (bucket_id, name) values ('assets', %L)$f$, ws1 || '/logo.png'));
  assert err is null, '14a falhou: ' || coalesce(err, '');
  err := pg_temp.try_as(A, format($f$insert into storage.objects (bucket_id, name) values ('assets', %L)$f$, ws2 || '/invasao.png'));
  assert err like '42501%', '14b upload em pasta alheia deveria falhar: ' || coalesce(err, 'sem erro');
  err := pg_temp.try_as(A, $f$insert into storage.objects (bucket_id, name) values ('assets', 'qualquer-coisa/x.png')$f$);
  assert err like '42501%', '14c caminho fora do padrão deveria falhar: ' || coalesce(err, 'sem erro');
  assert pg_temp.count_as(B, 'select 1 from storage.objects') = 1, '14d B vê arquivo do workspace';
  assert pg_temp.count_as(C, 'select 1 from storage.objects') = 0, '14e C não vê arquivo alheio';

  -- 15. Produtos e arquivos seguem a mesma regra
  err := pg_temp.try_as(A, format($f$insert into public.products (workspace_id, name, price) values (%L, 'Picanha', 59.90)$f$, ws1));
  assert err is null, '15a falhou: ' || coalesce(err, '');
  err := pg_temp.try_as(A, format($f$insert into public.products (workspace_id, name, price) values (%L, 'Barato', -1)$f$, ws1));
  assert err is not null, '15b preço negativo deveria falhar';
  assert pg_temp.count_as(C, 'select 1 from public.products') = 0, '15c C não vê produtos alheios';

  raise notice 'TODOS OS TESTES DE RLS PASSARAM';
end $$;
