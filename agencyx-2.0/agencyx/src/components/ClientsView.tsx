'use client';

import { useActionState, useEffect, useTransition, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Modal } from './Modal';
import { ConfirmDialog } from './ConfirmDialog';
import { useToast } from './Toast';
import { PageHead } from './PageHead';
import { formatDateClient } from './dates';
import { deleteClientAction, saveClientAction } from '@/app/(app)/actions';
import type { ClientRow } from '@/lib/types';

type Editing = { mode: 'new' } | { mode: 'edit'; client: ClientRow } | null;

function ClientForm({ client, onDone }: { client?: ClientRow; onDone: () => void }) {
  const [state, action, pending] = useActionState(saveClientAction, {});
  const notify = useToast();
  const [, startSubmit] = useTransition();

  useEffect(() => {
    if (state.ok) {
      notify(client ? 'Cliente atualizado.' : 'Cliente cadastrado.');
      onDone();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <form onSubmit={(e) => { e.preventDefault(); const data = new FormData(e.currentTarget); startSubmit(() => action(data)); }}>
      {client && <input type="hidden" name="id" value={client.id} />}
      <div className="field">
        <label htmlFor="client-name">Nome da empresa *</label>
        <input id="client-name" name="name" required maxLength={160} defaultValue={client?.name} placeholder="Ex.: Farma Junior Popular" autoFocus />
      </div>
      <div className="field">
        <label htmlFor="client-contact">Responsável ou contato</label>
        <input id="client-contact" name="contact" maxLength={240} defaultValue={client?.contact ?? ''} placeholder="Nome, telefone ou e-mail" />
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
          {pending ? 'Salvando…' : client ? 'Salvar alterações' : 'Salvar cadastro'}
        </button>
      </div>
    </form>
  );
}

export function ClientsView({ clients, openNew }: { clients: ClientRow[]; openNew: boolean }) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<Editing>(openNew ? { mode: 'new' } : null);
  const [deleting, setDeleting] = useState<ClientRow | null>(null);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return clients.filter((c) => `${c.name} ${c.contact ?? ''}`.toLowerCase().includes(q));
  }, [clients, query]);

  const closeEditor = () => {
    setEditing(null);
    if (openNew) router.replace('/clients'); // limpa o ?new=1
  };

  return (
    <section>
      <PageHead eyebrow="Relacionamento" title="Clientes" description="Gerencie as empresas atendidas pela sua agência.">
        <button className="btn btn-primary" onClick={() => setEditing({ mode: 'new' })}>
          ＋ Novo cliente
        </button>
      </PageHead>
      <div className="toolbar">
        <input className="search" type="search" aria-label="Buscar cliente" placeholder="Buscar cliente..." value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Cliente</th>
              <th>Contato</th>
              <th>Cadastro</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {rows.length ? (
              rows.map((c) => {
                const count = c.campaigns?.[0]?.count ?? 0;
                return (
                  <tr key={c.id}>
                    <td>
                      <b>{c.name}</b>
                      <small>{count === 1 ? '1 campanha' : `${count} campanhas`}</small>
                    </td>
                    <td>{c.contact || '—'}</td>
                    <td>{formatDateClient(c.created_at)}</td>
                    <td>
                      <div className="row-actions">
                        <button className="btn btn-secondary btn-sm" onClick={() => setEditing({ mode: 'edit', client: c })}>
                          Editar
                        </button>
                        <button className="btn btn-secondary btn-sm" onClick={() => setDeleting(c)}>
                          Excluir
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={4}>
                  <div className="empty">
                    <b>{clients.length ? 'Nenhum cliente encontrado' : 'Nenhum cliente cadastrado'}</b>
                    {clients.length ? 'Tente outro termo de busca.' : 'Cadastre seu primeiro cliente para começar.'}
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal open={!!editing} onClose={closeEditor} title={editing?.mode === 'edit' ? 'Editar cliente' : 'Cadastrar novo cliente'}>
        {editing && <ClientForm key={editing.mode === 'edit' ? editing.client.id : 'new'} client={editing.mode === 'edit' ? editing.client : undefined} onDone={closeEditor} />}
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Excluir cliente"
        message={`Deseja realmente excluir ${deleting?.name ?? 'este cliente'}? Esta ação não pode ser desfeita.`}
        confirmLabel="Excluir"
        successMessage="Cliente excluído."
        action={() => deleteClientAction(deleting!.id)}
      />
    </section>
  );
}
