'use client';

import { useEffect, useRef, type ReactNode } from 'react';

// Usa o <dialog> nativo: foco preso dentro do modal, ESC fecha e leitores de tela entendem.
export function Modal({
  open,
  onClose,
  title,
  wide = false,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  wide?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  // Fechar por código dispara o evento "close" do navegador depois; esse eco não deve fechar um modal reaberto.
  const closedByCode = useRef(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) {
      closedByCode.current = true;
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="modal-dialog"
      aria-labelledby="modal-title"
      onClose={() => {
        if (closedByCode.current) {
          closedByCode.current = false;
          return;
        }
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      {open && (
        <div className={`modal${wide ? ' modal-wide' : ''}`}>
          <div className="modal-head">
            <h2 id="modal-title">{title}</h2>
            <button type="button" className="close" onClick={onClose} aria-label="Fechar">
              ×
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
