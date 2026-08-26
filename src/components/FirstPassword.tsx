'use client';

import { useEffect, useState } from 'react';
import { Icon } from './Icons';
import { useStore } from '@/lib/store';

/** Ecrã bloqueante: sem palavra-passe nova não se entra na aplicação. */
export function FirstPassword() {
  const { current, setFirstPassword, logout, flashes, dismiss } = useStore();
  const [novo, setNovo] = useState('');
  const [repetir, setRepetir] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.body.classList.add('plain');
    return () => document.body.classList.remove('plain');
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    await setFirstPassword(novo, repetir);
    setBusy(false);
  };

  return (
    <>
      <span className="lg-blob left-[-9rem] top-[-11rem] h-[26rem] w-[26rem] bg-[#b9c6f7] opacity-70" />
      <span className="lg-blob bottom-[-12rem] right-[-8rem] h-[28rem] w-[28rem] bg-[#bfe3f5] opacity-70" />

      <div className="flex min-h-screen items-center justify-center px-4 py-10">
        <div className="w-full max-w-[440px]">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-nc-light text-nc-primary">
              <Icon name="lock" className="h-7 w-7" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">Defina a sua palavra-passe</h1>
            <p className="mt-1 text-sm text-slate-500">
              Primeiro acesso de {current?.name} — a palavra-passe temporária tem de ser substituída.
            </p>
          </div>

          {flashes.map((f) => (
            <div key={f.id} onClick={() => dismiss(f.id)}
              className={`mb-4 cursor-pointer rounded-xl px-4 py-3 text-sm ${
                f.type === 'ok' ? 'bg-emerald-50 text-emerald-900' : 'bg-rose-50 text-rose-900'}`}>
              {f.message}
            </div>
          ))}

          <form onSubmit={submit} className="space-y-4 rounded-[24px] bg-white p-7 shadow-[0_30px_80px_-25px_rgba(31,45,96,.45)]">
            <label className="block">
              <span className="mb-2 block text-[13px] font-semibold text-slate-700">Nova palavra-passe</span>
              <input type="password" value={novo} onChange={(e) => setNovo(e.target.value)} required minLength={8} autoFocus
                autoComplete="new-password" placeholder="••••••••"
                className="w-full rounded-xl bg-[#f6f7fb] px-4 py-3 text-sm outline-none ring-1 ring-transparent transition placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-nc-primary/60" />
            </label>
            <label className="block">
              <span className="mb-2 block text-[13px] font-semibold text-slate-700">Repetir palavra-passe</span>
              <input type="password" value={repetir} onChange={(e) => setRepetir(e.target.value)} required minLength={8}
                autoComplete="new-password" placeholder="••••••••"
                className="w-full rounded-xl bg-[#f6f7fb] px-4 py-3 text-sm outline-none ring-1 ring-transparent transition placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-nc-primary/60" />
            </label>
            <p className="text-xs text-slate-400">Mínimo de 8 caracteres. Não pode ser igual à temporária.</p>
            <button disabled={busy}
              className="mt-1 w-full rounded-xl bg-nc-primary px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-nc-primary/25 transition hover:bg-nc-dark active:scale-[.99] disabled:opacity-60">
              Guardar e continuar
            </button>
          </form>

          <div className="mt-5 text-center">
            <button onClick={logout} className="text-xs text-slate-400 hover:text-slate-600 hover:underline">
              Terminar sessão
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
