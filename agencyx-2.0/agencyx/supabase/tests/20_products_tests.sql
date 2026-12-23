\set ON_ERROR_STOP on
\set QUIET on
-- Roda depois de 10_rls_tests.sql (reaproveita usuários e workspaces).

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

do $$
declare
  A text := 'aaaaaaaa-0000-0000-0000-000000000001';
  C text := 'cccccccc-0000-0000-0000-000000000003';
  ws1 text := (select workspace_id::text from public.workspace_members where user_id = A::uuid);
  ws2 text := (select workspace_id::text from public.workspace_members where user_id = C::uuid);
  pid uuid; pid2 uuid; camp2 uuid; err text;
begin
  -- Bucket: só imagens e até 10 MB
  assert (select file_size_limit from storage.buckets where id = 'assets') = 10485760, 'limite de tamanho do bucket';
  assert (select allowed_mime_types from storage.buckets where id = 'assets') = array['image/png','image/jpeg','image/webp'], 'tipos permitidos do bucket';

  -- Produto válido com preço "de/por" e unidade
  err := pg_temp.try_as(A, format($f$insert into public.products (workspace_id, name, price, old_price, unit) values (%L, 'Picanha', 59.90, 69.90, 'kg')$f$, ws1));
  assert err is null, '1 falhou: ' || coalesce(err, '');
  select id into pid from public.products where name = 'Picanha' and workspace_id = ws1::uuid;

  -- Limites dos campos
  err := pg_temp.try_as(A, format($f$insert into public.products (workspace_id, name, unit) values (%L, 'X', 'unidade-muito-longa')$f$, ws1));
  assert err like '23514%', '2 unidade longa deveria falhar: ' || coalesce(err, 'sem erro');
  err := pg_temp.try_as(A, format($f$insert into public.products (workspace_id, name, old_price) values (%L, 'X', -3)$f$, ws1));
  assert err like '23514%', '3 preço "de" negativo deveria falhar';
  err := pg_temp.try_as(A, format($f$insert into public.products (workspace_id, name) values (%L, '   ')$f$, ws1));
  assert err like '23514%', '4 nome em branco deveria falhar';

  -- Campanha de outra agência não pode ser vinculada ao produto
  insert into public.clients (workspace_id, name, created_by) values (ws2::uuid, 'Cliente C', C::uuid);
  insert into public.campaigns (workspace_id, client_id, name, created_by)
    values (ws2::uuid, (select id from public.clients where name = 'Cliente C'), 'Camp C', C::uuid) returning id into camp2;
  err := pg_temp.try_as(A, format($f$insert into public.products (workspace_id, name, campaign_id) values (%L, 'Cruzado', %L)$f$, ws1, camp2));
  assert err like '23503%', '5 vínculo com campanha de outra agência deveria falhar: ' || coalesce(err, 'sem erro');

  -- Imagens (assets): só PNG/JPG/WebP; produto e workspace precisam bater
  err := pg_temp.try_as(A, format($f$insert into public.assets (workspace_id, product_id, storage_path, file_name, mime_type, size_bytes)
    values (%L, %L, %L, 'foto.png', 'image/png', 1000)$f$, ws1, pid, ws1 || '/products/' || pid || '/a.png'));
  assert err is null, '6 falhou: ' || coalesce(err, '');
  err := pg_temp.try_as(A, format($f$insert into public.assets (workspace_id, product_id, storage_path, file_name, mime_type, size_bytes)
    values (%L, %L, %L, 'doc.pdf', 'application/pdf', 1000)$f$, ws1, pid, ws1 || '/products/' || pid || '/b.pdf'));
  assert err like '23514%', '7 PDF deveria ser recusado: ' || coalesce(err, 'sem erro');
  err := pg_temp.try_as(A, format($f$insert into public.assets (workspace_id, product_id, storage_path, file_name, mime_type, size_bytes)
    values (%L, %L, %L, 'x.png', 'image/png', -1)$f$, ws1, pid, ws1 || '/products/' || pid || '/c.png'));
  assert err like '23514%', '8 tamanho negativo deveria falhar';
  insert into public.products (workspace_id, name, created_by) values (ws2::uuid, 'Produto de C', C::uuid) returning id into pid2;
  err := pg_temp.try_as(A, format($f$insert into public.assets (workspace_id, product_id, storage_path, file_name, mime_type)
    values (%L, %L, %L, 'x.png', 'image/png')$f$, ws1, pid2, ws1 || '/products/' || pid2 || '/d.png'));
  assert err like '23503%', '9 imagem em produto de outra agência deveria falhar: ' || coalesce(err, 'sem erro');

  -- Excluir o produto: as linhas de imagem ficam sem produto (o app apaga antes), nunca vazam
  assert (select count(*) from public.assets where product_id = pid) = 1, '10 imagem vinculada';

  raise notice 'TESTES DE PRODUTOS PASSARAM';
end $$;
