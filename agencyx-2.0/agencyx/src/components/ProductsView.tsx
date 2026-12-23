'use client';

import { useActionState, useEffect, useMemo, useState, useTransition } from 'react';
import { Modal } from './Modal';
import { ConfirmDialog } from './ConfirmDialog';
import { useToast } from './Toast';
import { PageHead } from './PageHead';
import { ImportProducts } from './ImportProducts';
import { createSupabaseBrowser } from '@/lib/supabase/client';
import { deleteAssetAction, deleteProductAction, registerAssetAction, saveProductAction } from '@/app/(app)/products/actions';
import { formatBRL } from '@/lib/products';
import { productCampaignName, type AssetRow, type ProductRow } from '@/lib/types';
import { ASSET_EXT, ASSET_MIME_TYPES, MAX_ASSET_BYTES } from '@/lib/validation';

type CampaignOption = { id: string; name: string };
type Editing = { mode: 'new' } | { mode: 'edit'; product: ProductRow } | null;
type Mime = (typeof ASSET_MIME_TYPES)[number];

const fmtPrice = (n: number | null) => (n === null ? '' : n.toFixed(2).replace('.', ','));

async function uploadImages(workspaceId: string, productId: string, files: File[], onProgress: (t: string) => void) {
  const supabase = createSupabaseBrowser();
  const failures: string[] = [];
  for (const [i, file] of files.entries()) {
    onProgress(`Enviando imagem ${i + 1} de ${files.length}…`);
    const mime = file.type as Mime;
    const path = `${workspaceId}/products/${productId}/${crypto.randomUUID()}.${ASSET_EXT[mime]}`;
    const { error } = await supabase.storage.from('assets').upload(path, file, { contentType: mime, upsert: false });
    if (error) {
      failures.push(`${file.name}: não foi possível enviar`);
      continue;
    }
    const res = await registerAssetAction({ productId, path, fileName: file.name, mime, size: file.size });
    if (!res.ok) failures.push(`${file.name}: ${res.error}`);
  }
  return failures;
}

function ProductForm({
  product,
  campaigns,
  workspaceId,
  onDone,
}: {
  product?: ProductRow;
  campaigns: CampaignOption[];
  workspaceId: string;
  onDone: () => void;
}) {
  const [state, action, pending] = useActionState(saveProductAction, {});
  const notify = useToast();
  const [files, setFiles] = useState<File[]>([]);
  const [existing, setExisting] = useState<AssetRow[]>(product?.assets ?? []);
  const [progress, setProgress] = useState('');
  const [removing, startRemoving] = useTransition();
  const [, startSubmit] = useTransition();
  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);

  // Depois de salvar os dados, envia as imagens escolhidas.
  useEffect(() => {
    if (!state.ok || !state.id) return;
    (async () => {
      const failures = files.length ? await uploadImages(workspaceId, state.id!, files, setProgress) : [];
      setProgress('');
      if (failures.length) notify(`Produto salvo, mas ${failures.length} imagem(ns) falharam: ${failures[0]}`, 'error');
      else notify(product ? 'Produto atualizado.' : 'Produto cadastrado.');
      onDone();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const pick = (list: FileList | null) => {
    if (!list) return;
    const accepted: File[] = [];
    for (const f of Array.from(list)) {
      if (!(ASSET_MIME_TYPES as readonly string[]).includes(f.type)) notify(`${f.name}: use PNG, JPG ou WebP.`, 'error');
      else if (f.size > MAX_ASSET_BYTES) notify(`${f.name}: passa de 10 MB.`, 'error');
      else accepted.push(f);
    }
    setFiles((prev) => [...prev, ...accepted].slice(0, 12));
  };

  const busy = pending || !!progress;

  return (
    <form onSubmit={(e) => { e.preventDefault(); const data = new FormData(e.currentTarget); startSubmit(() => action(data)); }}>
      {product && <input type="hidden" name="id" value={product.id} />}
      <div className="field">
        <label htmlFor="prod-name">Nome do produto *</label>
        <input id="prod-name" name="name" required maxLength={200} defaultValue={product?.name} placeholder="Ex.: Picanha Bovina" autoFocus />
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor="prod-price">Preço (R$)</label>
          <input id="prod-price" name="price" inputMode="decimal" defaultValue={fmtPrice(product?.price ?? null)} placeholder="59,90" />
        </div>
        <div className="field">
          <label htmlFor="prod-old">Preço "de" (R$)</label>
          <input id="prod-old" name="oldPrice" inputMode="decimal" defaultValue={fmtPrice(product?.old_price ?? null)} placeholder="69,90" />
        </div>
        <div className="field">
          <label htmlFor="prod-unit">Unidade</label>
          <input id="prod-unit" name="unit" maxLength={12} defaultValue={product?.unit ?? ''} placeholder="kg, un, cx" list="unit-list" />
          <datalist id="unit-list">
            {['un', 'kg', 'g', 'l', 'ml', 'cx', 'pct', 'dz'].map((u) => (
              <option key={u} value={u} />
            ))}
          </datalist>
        </div>
      </div>
      <div className="field">
        <label htmlFor="prod-campaign">Campanha (opcional)</label>
        <select id="prod-campaign" name="campaignId" defaultValue={product?.campaign_id ?? ''}>
          <option value="">Sem campanha</option>
          {campaigns.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor="prod-files">Imagens (PNG, JPG ou WebP, até 10 MB cada)</label>
        <label className="dropzone" htmlFor="prod-files">
          ＋ Escolher imagens
          <small>Você pode selecionar várias de uma vez</small>
        </label>
        <input id="prod-files" className="sr-only" type="file" multiple accept="image/png,image/jpeg,image/webp" onChange={(e) => { pick(e.target.files); e.target.value = ''; }} />
        {(existing.length > 0 || files.length > 0) && (
          <div className="thumbs">
            {existing.map((a) => (
              <div className="thumb" key={a.id}>
                {a.url ? <img src={a.url} alt={a.file_name} /> : <span aria-hidden="true">▧</span>}
                <button
                  type="button"
                  aria-label={`Remover ${a.file_name}`}
                  disabled={removing}
                  onClick={() =>
                    startRemoving(async () => {
                      const res = await deleteAssetAction(a.id);
                      if (res.ok) setExisting((cur) => cur.filter((x) => x.id !== a.id));
                      else notify(res.error ?? 'Não foi possível remover.', 'error');
                    })
                  }
                >
                  ×
                </button>
              </div>
            ))}
            {files.map((f, i) => (
              <div className="thumb new" key={`${f.name}-${i}`}>
                <img src={previews[i]} alt={f.name} />
                <button type="button" aria-label={`Tirar ${f.name}`} onClick={() => setFiles((cur) => cur.filter((_, j) => j !== i))}>
                  ×
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {state.error && (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      )}
      <div className="modal-actions">
        <button type="button" className="btn btn-secondary" onClick={onDone} disabled={busy}>
          Cancelar
        </button>
        <button className="btn btn-primary" type="submit" disabled={busy}>
          {progress || (pending ? 'Salvando…' : product ? 'Salvar alterações' : 'Salvar produto')}
        </button>
      </div>
    </form>
  );
}

function ProductCard({ product, onEdit, onDelete }: { product: ProductRow; onEdit: () => void; onDelete: () => void }) {
  const cover = product.assets.find((a) => a.url);
  const campaign = productCampaignName(product);
  const count = product.assets.length;
  return (
    <article className="product-card">
      <div className="product-cover">
        {cover ? <img src={cover.url!} alt={product.name} loading="lazy" /> : <span aria-hidden="true">▧</span>}
        {count > 1 && <em className="count">{count} imagens</em>}
      </div>
      <div className="product-body">
        <h3 title={product.name}>{product.name}</h3>
        <div className="price-line">
          {product.old_price !== null && <s>{formatBRL(product.old_price)}</s>}
          <strong>{formatBRL(product.price)}</strong>
          {product.unit && <span>/{product.unit}</span>}
        </div>
        {campaign && <span className="badge">{campaign}</span>}
        <div className="row-actions">
          <button className="btn btn-secondary btn-sm" onClick={onEdit}>
            Editar
          </button>
          <button className="btn btn-secondary btn-sm" onClick={onDelete}>
            Excluir
          </button>
        </div>
      </div>
    </article>
  );
}

export function ProductsView({
  products,
  campaigns,
  workspaceId,
}: {
  products: ProductRow[];
  campaigns: CampaignOption[];
  workspaceId: string;
}) {
  const [query, setQuery] = useState('');
  const [campaignFilter, setCampaignFilter] = useState('');
  const [editing, setEditing] = useState<Editing>(null);
  const [deleting, setDeleting] = useState<ProductRow | null>(null);
  const [importing, setImporting] = useState(false);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter(
      (p) =>
        (!q || p.name.toLowerCase().includes(q)) &&
        (!campaignFilter || (campaignFilter === 'none' ? !p.campaign_id : p.campaign_id === campaignFilter)),
    );
  }, [products, query, campaignFilter]);

  return (
    <section>
      <PageHead eyebrow="Catálogo promocional" title="Produtos" description="Produtos, imagens e preços vinculados às campanhas.">
        <div className="row-actions">
          <button className="btn btn-secondary" onClick={() => setImporting(true)}>
            ⇩ Importar lista de preços
          </button>
          <button className="btn btn-primary" onClick={() => setEditing({ mode: 'new' })}>
            ＋ Novo produto
          </button>
        </div>
      </PageHead>

      <div className="toolbar">
        <input className="search" type="search" aria-label="Buscar produto" placeholder="Buscar produto..." value={query} onChange={(e) => setQuery(e.target.value)} />
        <select className="filter" aria-label="Filtrar por campanha" value={campaignFilter} onChange={(e) => setCampaignFilter(e.target.value)}>
          <option value="">Todas as campanhas</option>
          <option value="none">Sem campanha</option>
          {campaigns.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {rows.length ? (
        <div className="product-grid">
          {rows.map((p) => (
            <ProductCard key={p.id} product={p} onEdit={() => setEditing({ mode: 'edit', product: p })} onDelete={() => setDeleting(p)} />
          ))}
        </div>
      ) : (
        <div className="panel">
          <div className="empty">
            <div className="glyph">▧</div>
            <b>{products.length ? 'Nenhum produto encontrado' : 'Nenhum produto cadastrado'}</b>
            {products.length ? 'Tente outro termo ou outro filtro.' : 'Cadastre um produto com fotos e preço, ou importe uma lista de preços inteira.'}
          </div>
        </div>
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.mode === 'edit' ? 'Editar produto' : 'Cadastrar produto'}>
        {editing && (
          <ProductForm
            key={editing.mode === 'edit' ? editing.product.id : 'new'}
            product={editing.mode === 'edit' ? editing.product : undefined}
            campaigns={campaigns}
            workspaceId={workspaceId}
            onDone={() => setEditing(null)}
          />
        )}
      </Modal>

      <Modal open={importing} onClose={() => setImporting(false)} title="Importar lista de preços" wide>
        {importing && <ImportProducts campaigns={campaigns} onDone={() => setImporting(false)} />}
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Excluir produto"
        message={`Deseja realmente excluir ${deleting?.name ?? 'este produto'} e as imagens dele? Esta ação não pode ser desfeita.`}
        confirmLabel="Excluir"
        successMessage="Produto excluído."
        action={() => deleteProductAction(deleting!.id)}
      />
    </section>
  );
}
