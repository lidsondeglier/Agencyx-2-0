'use client';

import { useEffect, useState, useTransition } from 'react';
import { importLegacyAction } from '@/app/(app)/actions';
import { LEGACY_KEYS, parseLegacy, type LegacyPayload } from '@/lib/legacy';
import { useToast } from './Toast';

// Se este navegador ainda tem dados do protótipo 1.0 (localStorage), oferece levá-los para a conta online.
export function LegacyImport() {
  const [data, setData] = useState<LegacyPayload | null>(null);
  const [pending, start] = useTransition();
  const notify = useToast();

  useEffect(() => {
    try {
      if (localStorage.getItem(LEGACY_KEYS.imported)) return;
      const parsed = parseLegacy(localStorage.getItem(LEGACY_KEYS.clients), localStorage.getItem(LEGACY_KEYS.campaigns));
      if (parsed.clients.length || parsed.campaigns.length) setData(parsed);
    } catch {
      /* localStorage indisponível: nada a importar */
    }
  }, []);

  if (!data) return null;

  const dismiss = () => {
    try {
      localStorage.setItem(LEGACY_KEYS.imported, new Date().toISOString());
    } catch {}
    setData(null);
  };

  return (
    <div className="import-banner" role="region" aria-label="Importar dados antigos">
      <div>
        <b>Encontramos dados do AgencyX 1.0 neste navegador</b>
        <span>
          {data.clients.length} cliente(s) e {data.campaigns.length} campanha(s). Importe para a sua conta online; os dados originais não são apagados.
        </span>
      </div>
      <div className="row-actions">
        <button
          className="btn btn-primary btn-sm"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const result = await importLegacyAction(data);
              if (result.ok) {
                notify(result.info ?? 'Dados importados.');
                dismiss();
              } else {
                notify(result.error ?? 'Não foi possível importar.', 'error');
              }
            })
          }
        >
          {pending ? 'Importando…' : 'Importar agora'}
        </button>
        <button className="btn btn-secondary btn-sm" disabled={pending} onClick={dismiss}>
          Agora não
        </button>
      </div>
    </div>
  );
}
