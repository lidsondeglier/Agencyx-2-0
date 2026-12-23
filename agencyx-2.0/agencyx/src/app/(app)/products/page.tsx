import { ProductsView } from '@/components/ProductsView';
import { getContext } from '@/lib/data';
import type { ProductRow } from '@/lib/types';

export const metadata = { title: 'Produtos — AgencyX' };

export default async function ProductsPage() {
  const { supabase, workspaceId } = await getContext();

  const [products, campaigns] = await Promise.all([
    supabase
      .from('products')
      .select('id, name, price, old_price, unit, campaign_id, created_at, campaigns(name), assets(id, storage_path, file_name, created_at)')
      .order('created_at', { ascending: false })
      .order('created_at', { referencedTable: 'assets', ascending: true }),
    supabase.from('campaigns').select('id, name').order('name'),
  ]);
  if (products.error) throw new Error(products.error.message);
  if (campaigns.error) throw new Error(campaigns.error.message);

  const rows = (products.data ?? []) as unknown as ProductRow[];

  // O bucket é privado: gera endereços temporários (1 h) só para quem está logado.
  const paths = rows.flatMap((p) => p.assets.map((a) => a.storage_path));
  const urlByPath = new Map<string, string>();
  if (paths.length) {
    const { data, error } = await supabase.storage.from('assets').createSignedUrls(paths, 3600);
    if (error) console.error('[agencyx] não foi possível assinar as imagens:', error.message);
    data?.forEach((d) => d.path && d.signedUrl && urlByPath.set(d.path, d.signedUrl));
  }
  rows.forEach((p) => p.assets.forEach((a) => (a.url = urlByPath.get(a.storage_path) ?? null)));

  return (
    <ProductsView
      products={rows}
      campaigns={(campaigns.data ?? []) as { id: string; name: string }[]}
      workspaceId={workspaceId!}
    />
  );
}
