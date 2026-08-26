'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { Icon } from './Icons';

interface Pedido {
  titulo: string;
  mensagem: string;
  confirmar?: string;
  perigo?: boolean;
  resolver: (ok: boolean) => void;
}

const ConfirmContext = createContext<((p: Omit<Pedido, 'resolver'>) => Promise<boolean>) | null>(null);

/** Substitui window.confirm por um diálogo animado, coerente com o resto da interface. */
export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error('useConfirm fora do ConfirmProvider');
  return ctx;
}

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [pedido, setPedido] = useState<Pedido | null>(null);
  const [visivel, setVisivel] = useState(false);

  const confirmar = useCallback(
    (p: Omit<Pedido, 'resolver'>) => new Promise<boolean>((resolver) => setPedido({ ...p, resolver })),
    [],
  );

  useEffect(() => {
    if (!pedido) { setVisivel(false); return; }
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setVisivel(true)));
    return () => cancelAnimationFrame(id);
  }, [pedido]);

  const fechar = (ok: boolean) => {
    pedido?.resolver(ok);
    setVisivel(false);
    setTimeout(() => setPedido(null), 220);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!pedido) return;
      if (e.key === 'Escape') fechar(false);
      if (e.key === 'Enter') fechar(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <ConfirmContext.Provider value={confirmar}>
      {children}
      {pedido && (
        <div className={`fixed inset-0 z-[60] ${visivel ? 'is-open' : ''}`}>
          <div className="nc-overlay absolute inset-0 bg-black/40" onClick={() => fechar(false)} />
          <div className="nc-dialog absolute left-1/2 top-1/2 w-[92%] max-w-sm rounded-box bg-white p-6 shadow-2xl">
            <div className="flex items-start gap-3">
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                pedido.perigo ? 'bg-rose-100 text-rose-600' : 'bg-nc-light text-nc-primary'}`}>
                <Icon name={pedido.perigo ? 'trash' : 'check'} className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <h2 className="text-base font-semibold">{pedido.titulo}</h2>
                <p className="mt-1 text-sm text-nc-muted">{pedido.mensagem}</p>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button onClick={() => fechar(false)}
                className="rounded-pill px-4 py-2 text-sm font-medium text-nc-muted transition hover:bg-nc-bg">
                Cancelar
              </button>
              <button autoFocus onClick={() => fechar(true)}
                className={`rounded-pill px-5 py-2 text-sm font-semibold text-white transition ${
                  pedido.perigo ? 'bg-rose-600 hover:bg-rose-700' : 'bg-nc-primary hover:bg-nc-dark'}`}>
                {pedido.confirmar ?? 'Confirmar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}
