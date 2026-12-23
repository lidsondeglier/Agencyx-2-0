'use client';

import { useMemo, useState, useTransition } from 'react';
import { useToast } from './Toast';
import { importProductsAction } from '@/app/(app)/products/actions';
import { MAX_IMPORT_ROWS, formatBRL, parsePriceList } from '@/lib/products';

export function ImportProducts({ campaigns, onDone }: { campaigns: { id: string; name: string }[]; onDone: () => void }) {
  const [text, setText] = useState('');
  const [campaignId, setCampaignId] = useState('');
  const [error, setError] = useState('');
  const [pending, start] = useTransition();
  const notify = useToast();

  const rows = useMemo(() => parsePriceList(text), [text]);
  const valid = rows.filter((r) => !r.error);
  const invalid = rows.length - valid.length;
  const tooMany = valid.length > MAX_IMPORT_ROWS;

  const readFile = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 1024 * 1024) return setError('Arquivo muito grande (máximo 1 MB).');
    setError('');
    setText(await file.text());
  };

  const submit = () =>
    start(async () => {
      const res = await importProductsAction({
        campaignId: campaignId || null,
        rows: valid.map((r) => ({ name: r.name, price: r.price, unit: r.unit })),
      });
      if (res.ok) {
        notify(res.info ?? 'Produtos importados.');
        onDone();
      } else setError(res.error ?? 'Não foi possível importar.');
    });

  return (
    <div>
      <p className="modal-text">
        Cole sua lista (uma linha por produto) ou envie um arquivo <b>.csv</b> / <b>.txt</b>. Exemplos:
      </p>
      <pre className="import-example">{`Picanha;59,90;kg\nCerveja Lata 350ml - R$ 3,49\nArroz 5kg 24,90`}</pre>
      <div className="field">
        <label htmlFor="import-text">Lista de preços</label>
        <textarea id="import-text" className="import-text" rows={7} value={text} onChange={(e) => setText(e.target.value)} placeholder="Cole aqui..." />
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor="import-file">Ou envie um arquivo</label>
          <input id="import-file" type="file" accept=".csv,.txt,text/csv,text/plain" onChange={(e) => readFile(e.target.files?.[0])} />
        </div>
        <div className="field">
          <label htmlFor="import-campaign">Vincular à campanha (opcional)</label>
          <select id="import-campaign" value={campaignId} onChange={(e) => setCampaignId(e.target.value)}>
            <option value="">Sem campanha</option>
            {campaigns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {rows.length > 0 && (
        <>
          <p className="import-summary" role="status">
            <b>{valid.length}</b> produto(s) prontos para importar
            {invalid > 0 && (
              <>
                {' · '}
                <span className="bad">{invalid} linha(s) com problema (serão ignoradas)</span>
              </>
            )}
          </p>
          <div className="import-table table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Linha</th>
                  <th>Produto</th>
                  <th>Preço</th>
                  <th>Situação</th>
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, 150).map((r) => (
                  <tr key={r.line} className={r.error ? 'row-error' : undefined}>
                    <td>{r.line}</td>
                    <td>{r.name || '—'}</td>
                    <td>
                      {r.price === null ? '—' : formatBRL(r.price)}
                      {r.unit ? `/${r.unit}` : ''}
                    </td>
                    <td>{r.error ?? 'OK'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {rows.length > 150 && <p className="modal-text">Mostrando as 150 primeiras linhas.</p>}
        </>
      )}

      {tooMany && (
        <p className="form-error" role="alert">
          Máximo de {MAX_IMPORT_ROWS} produtos por importação. Divida a lista em partes.
        </p>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="modal-actions">
        <button type="button" className="btn btn-secondary" onClick={onDone} disabled={pending}>
          Cancelar
        </button>
        <button type="button" className="btn btn-primary" disabled={pending || !valid.length || tooMany} onClick={submit}>
          {pending ? 'Importando…' : `Importar ${valid.length} produto(s)`}
        </button>
      </div>
    </div>
  );
}
