'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { getContext } from '@/lib/data';
import { friendly } from '@/lib/db-errors';
import { logActivity } from '@/lib/activity';
import { ASSET_MIME_TYPES, MAX_ASSET_BYTES, idSchema, productSchema } from '@/lib/validation';
import { MAX_IMPORT_ROWS, MAX_PRICE } from '@/lib/products';

export type ProductActionState = { ok?: boolean; error?: string; info?: string; id?: string };

const refresh = () => {
  revalidatePath('/products');
  revalidatePath('/dashboard');
};

const optionalId = (v: FormDataEntryValue | null) => {
  const s = String(v ?? '').trim();
  if (!s) return null;
  const parsed = idSchema.safeParse(s);
  return parsed.success ? parsed.data : undefined;
};

/* ------------------------------ Produto ------------------------------ */

export async function saveProductAction(_prev: ProductActionState, formData: FormData): Promise<ProductActionState> {
  const id = optionalId(formData.get('id'));
  if (id === undefined) return { error: 'Cadastro inválido.' };

  const parsed = productSchema.safeParse({
    name: formData.get('name') ?? '',
    price: formData.get('price') ?? '',
    oldPrice: formData.get('oldPrice') ?? '',
    unit: formData.get('unit') ?? '',
    campaignId: formData.get('campaignId') ?? '',
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { supabase, workspaceId } = await getContext();
  if (!workspaceId) return { error: 'Sua conta não está vinculada a um workspace.' };

  if (parsed.data.campaignId) {
    const { data: campaign } = await supabase.from('campaigns').select('id').eq('id', parsed.data.campaignId).maybeSingle();
    if (!campaign) return { error: 'Campanha não encontrada. Selecione uma campanha válida.' };
  }

  const row = {
    name: parsed.data.name,
    price: parsed.data.price,
    old_price: parsed.data.oldPrice,
    unit: parsed.data.unit,
    campaign_id: parsed.data.campaignId,
  };

  if (id) {
    const { data, error } = await supabase.from('products').update(row).eq('id', id).select('id');
    if (error || !data?.length) return { error: friendly(error, 'Produto não encontrado.') };
    await logActivity(`Produto ${row.name} atualizado.`);
    refresh();
    return { ok: true, id };
  }

  const { data, error } = await supabase.from('products').insert({ ...row, workspace_id: workspaceId }).select('id').single();
  if (error || !data) return { error: friendly(error) };
  await logActivity(`Produto ${row.name} cadastrado.`);
  refresh();
  return { ok: true, id: data.id as string };
}

export async function deleteProductAction(id: string): Promise<ProductActionState> {
  if (!idSchema.safeParse(id).success) return { error: 'Cadastro inválido.' };
  const { supabase } = await getContext();

  const { data: product } = await supabase.from('products').select('name').eq('id', id).maybeSingle();
  if (!product) return { error: 'Produto não encontrado.' };

  // Remove as imagens do produto (linhas e arquivos) e depois o produto.
  const { data: assets, error: assetsError } = await supabase.from('assets').delete().eq('product_id', id).select('storage_path');
  if (assetsError) return { error: friendly(assetsError) };

  const { data, error } = await supabase.from('products').delete().eq('id', id).select('id');
  if (error || !data?.length) return { error: friendly(error, 'Produto não encontrado.') };

  const paths = (assets ?? []).map((a) => a.storage_path as string);
  if (paths.length) {
    const { error: storageError } = await supabase.storage.from('assets').remove(paths);
    if (storageError) console.error('[agencyx] arquivos órfãos no storage:', storageError.message);
  }

  await logActivity(`Produto ${product.name} excluído.`);
  refresh();
  return { ok: true };
}

/* ------------------------------ Imagens ------------------------------ */

const registerSchema = z.object({
  productId: z.string().uuid(),
  path: z.string().max(300),
  fileName: z.string().trim().min(1).max(255),
  mime: z.enum(ASSET_MIME_TYPES),
  size: z.number().int().min(0).max(MAX_ASSET_BYTES),
});

// O navegador envia o arquivo direto ao Storage; aqui só registramos e validamos o caminho.
export async function registerAssetAction(input: unknown): Promise<ProductActionState> {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) return { error: 'Imagem inválida (use PNG, JPG ou WebP de até 10 MB).' };
  const { productId, path, fileName, mime, size } = parsed.data;

  const { supabase, workspaceId } = await getContext();
  if (!workspaceId) return { error: 'Sua conta não está vinculada a um workspace.' };

  const expected = new RegExp(`^${workspaceId}/products/${productId}/[0-9a-f-]{36}\\.(png|jpg|webp)$`);
  if (!expected.test(path)) return { error: 'Caminho de arquivo inválido.' };

  const { data: product } = await supabase.from('products').select('id').eq('id', productId).maybeSingle();
  if (!product) {
    await supabase.storage.from('assets').remove([path]);
    return { error: 'Produto não encontrado.' };
  }

  const { error } = await supabase.from('assets').insert({
    workspace_id: workspaceId,
    product_id: productId,
    storage_path: path,
    file_name: fileName,
    mime_type: mime,
    size_bytes: size,
  });
  if (error) {
    await supabase.storage.from('assets').remove([path]);
    return { error: friendly(error) };
  }
  refresh();
  return { ok: true };
}

export async function deleteAssetAction(id: string): Promise<ProductActionState> {
  if (!idSchema.safeParse(id).success) return { error: 'Cadastro inválido.' };
  const { supabase } = await getContext();

  const { data, error } = await supabase.from('assets').delete().eq('id', id).select('storage_path');
  if (error || !data?.length) return { error: friendly(error, 'Imagem não encontrada.') };

  const { error: storageError } = await supabase.storage.from('assets').remove([data[0].storage_path as string]);
  if (storageError) console.error('[agencyx] arquivo órfão no storage:', storageError.message);
  refresh();
  return { ok: true };
}

/* ------------------------- Importar lista de preços ------------------------- */

const importSchema = z.object({
  campaignId: z.string().uuid().nullable(),
  rows: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(200),
        price: z.number().min(0).max(MAX_PRICE),
        unit: z.string().trim().min(1).max(12).nullable(),
      }),
    )
    .min(1, 'Nenhum produto válido para importar.')
    .max(MAX_IMPORT_ROWS, `Importe no máximo ${MAX_IMPORT_ROWS} produtos por vez.`),
});

export async function importProductsAction(input: unknown): Promise<ProductActionState> {
  const parsed = importSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Lista inválida.' };

  const { supabase, workspaceId } = await getContext();
  if (!workspaceId) return { error: 'Sua conta não está vinculada a um workspace.' };

  const { campaignId, rows } = parsed.data;
  if (campaignId) {
    const { data: campaign } = await supabase.from('campaigns').select('id').eq('id', campaignId).maybeSingle();
    if (!campaign) return { error: 'Campanha não encontrada.' };
  }

  const { error } = await supabase.from('products').insert(
    rows.map((r) => ({ workspace_id: workspaceId, name: r.name, price: r.price, unit: r.unit, campaign_id: campaignId })),
  );
  if (error) return { error: friendly(error) };

  await logActivity(`Lista de preços importada: ${rows.length} produto(s).`);
  refresh();
  return { ok: true, info: `${rows.length} produto(s) importados.` };
}
