'use client';

import { useTransition } from 'react';
import { Modal } from './Modal';
import { useToast } from './Toast';
import type { ActionState } from '@/app/(app)/actions';

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  onClose,
  action,
  successMessage,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  onClose: () => void;
  action: () => Promise<ActionState>;
  successMessage: string;
}) {
  const [pending, start] = useTransition();
  const notify = useToast();

  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="modal-text">{message}</p>
      <div className="modal-actions">
        <button type="button" className="btn btn-secondary" onClick={onClose} disabled={pending}>
          Cancelar
        </button>
        <button
          type="button"
          className="btn btn-danger"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const result = await action();
              if (result.ok) notify(successMessage);
              else notify(result.error ?? 'Não foi possível excluir.', 'error');
              onClose();
            })
          }
        >
          {pending ? 'Excluindo…' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
