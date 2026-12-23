'use client';

import { useActionState, useEffect, useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Modal } from './Modal';
import { ConfirmDialog } from './ConfirmDialog';
import { useToast } from './Toast';
import { PageHead } from './PageHead';
import { formatDateClient } from './dates';
import { deleteCampaignAction, saveCampaignAction, setCampaignStatusAction } from '@/app/(app)/actions';
import { campaignClientName, type CampaignRow } from '@/lib/types';
import { CAMPAIGN_STATUSES, STATUS_CLASS, STATUS_LABEL, type CampaignStatus } from '@/lib/validation';

type ClientOption = { id: string; name: string };
type Editing = { mode: 'new' } | { mode: 'edit'; campaign: CampaignRow } | null;

function CampaignForm({ campaign, clients, onDone }: { campaign?: CampaignRow; clients: ClientOption[]; onDone: () => void }) {
  const [state, action, pending] = useActionState(saveCampaignAction, {});
  const notify = useToast();
  const [, startSubmit] = useTransition();

  useEffect(() => {
    if (state.ok) {
      notify(campaign ? 'Campanha atualizada.' : 'Campanha criada.');
      onDone();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <form onSubmit={(e) => { e.preventDefault(); const data = new FormData(e.currentTarget); startSubmit(() => action(data)); }}>
      {campaign && <input type="hidden" name="id" value={campaign.id} />}
      <div className="field">
        <label htmlFor="camp-name">Nome da campanha *</label>
        <input id="camp-name" name="name" required maxLength={160} defaultValue={campaign?.name} placeholder="Ex.: SHOW DE OFERTAS" autoFocus />
      </div>
      <div className="field">
        <label htmlFor="camp-client">Cliente *</label>
        <select id="camp-client" name="clientId" required defaultValue={campaign?.client_id ?? ''}>
          <option value="">Selecione um cliente</option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="camp-status">Status</label>
        <select id="camp-status" name="status" defaultValue={campaign?.status ?? 'draft'}>
          {CAMPAIGN_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="camp-note">Observação (opcional)</label>
        <input id="camp-note" name="note" maxLength={500} defaultValue={campaign?.note ?? ''} placeholder="Ex.: campanha de aniversário da loja" />
      </div>
      {state.error && (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      )}
      <div className="modal-actions">
        <button type="button" className="btn btn-secondary" onClick={onDone}>
          Cancelar
        </button>
        <button className="btn btn-primary" type="submit" disabled={pending}>
          {pending ? 'Salvando…' : campaign ? 'Salvar alterações' : 'Salvar cadastro'}
        </button>
      </div>
    </form>
  );
}

function StatusSelect({ campaign }: { campaign: CampaignRow }) {
  const [pending, start] = useTransition();
  const notify = useToast();
  return (
    <select
      className={`status-select`}
      aria-label={`Status da campanha ${campaign.name}`}
      value={campaign.status}
      disabled={pending}
      onChange={(e) =>
        start(async () => {
          const result = await setCampaignStatusAction(campaign.id, e.target.value as CampaignStatus);
          notify(result.ok ? 'Status atualizado.' : (result.error ?? 'Não foi possível atualizar.'), result.ok ? 'ok' : 'error');
        })
      }
    >
      {CAMPAIGN_STATUSES.map((s) => (
        <option key={s} value={s}>
          {STATUS_LABEL[s]}
        </option>
      ))}
    </select>
  );
}

export function CampaignsView({ campaigns, clients, openNew }: { campaigns: CampaignRow[]; clients: ClientOption[]; openNew: boolean }) {
  const router = useRouter();
  const notify = useToast();
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<Editing>(openNew && clients.length ? { mode: 'new' } : null);
  const [deleting, setDeleting] = useState<CampaignRow | null>(null);

  // Mesmo comportamento do protótipo: campanha exige ao menos um cliente.
  useEffect(() => {
    if (openNew && !clients.length) {
      notify('Cadastre um cliente antes de criar a campanha.', 'error');
      router.replace('/clients?new=1');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return campaigns.filter((c) => `${c.name} ${campaignClientName(c)}`.toLowerCase().includes(q));
  }, [campaigns, query]);

  const newCampaign = () => {
    if (!clients.length) {
      notify('Cadastre um cliente antes de criar a campanha.', 'error');
      router.push('/clients?new=1');
      return;
    }
    setEditing({ mode: 'new' });
  };

  const closeEditor = () => {
    setEditing(null);
    if (openNew) router.replace('/campaigns');
  };

  return (
    <section>
      <PageHead eyebrow="Planejamento criativo" title="Campanhas" description="Um espaço organizado para cada promoção e projeto.">
        <button className="btn btn-primary" onClick={newCampaign}>
          ＋ Nova campanha
        </button>
      </PageHead>
      <div className="toolbar">
        <input className="search" type="search" aria-label="Buscar campanha" placeholder="Buscar campanha..." value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Campanha</th>
              <th>Cliente</th>
              <th>Status</th>
              <th>Criada em</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {rows.length ? (
              rows.map((c) => (
                <tr key={c.id}>
                  <td>
                    <b>{c.name}</b>
                    <small>{c.note || 'Sem observações'}</small>
                  </td>
                  <td>{campaignClientName(c)}</td>
                  <td>
                    <StatusSelect campaign={c} />
                  </td>
                  <td>{formatDateClient(c.created_at)}</td>
                  <td>
                    <div className="row-actions">
                      <button className="btn btn-secondary btn-sm" onClick={() => setEditing({ mode: 'edit', campaign: c })}>
                        Editar
                      </button>
                      <button className="btn btn-secondary btn-sm" onClick={() => setDeleting(c)}>
                        Excluir
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5}>
                  <div className="empty">
                    <b>{campaigns.length ? 'Nenhuma campanha encontrada' : 'Nenhuma campanha criada'}</b>
                    {campaigns.length ? 'Tente outro termo de busca.' : 'Crie uma campanha para organizar sua próxima promoção.'}
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal open={!!editing} onClose={closeEditor} title={editing?.mode === 'edit' ? 'Editar campanha' : 'Criar nova campanha'}>
        {editing && <CampaignForm key={editing.mode === 'edit' ? editing.campaign.id : 'new'} campaign={editing.mode === 'edit' ? editing.campaign : undefined} clients={clients} onDone={closeEditor} />}
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Excluir campanha"
        message={`Deseja realmente excluir ${deleting?.name ?? 'esta campanha'}? Esta ação não pode ser desfeita.`}
        confirmLabel="Excluir"
        successMessage="Campanha excluída."
        action={() => deleteCampaignAction(deleting!.id)}
      />
    </section>
  );
}

export { STATUS_CLASS };
