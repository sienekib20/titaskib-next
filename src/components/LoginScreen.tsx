'use client';

import { useEffect, useState } from 'react';
import { Icon } from './Icons';
import { useStore } from '@/lib/store';

/** Ecrã de entrada: painel ilustrado + formulário (mesmo desenho da versão PHP). */
export function LoginScreen({ convite, utilizador }: { convite?: boolean; utilizador?: string }) {
  const { login, flashes, dismiss } = useStore();
  const [username, setUsername] = useState(utilizador ?? '');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.body.classList.add('plain');
    return () => document.body.classList.remove('plain');
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    await login(username, password);
    setBusy(false);
  };

  return (
    <>
      <span className="lg-blob left-[-9rem] top-[-11rem] h-[26rem] w-[26rem] bg-[#b9c6f7] opacity-70" />
      <span className="lg-blob bottom-[-12rem] right-[-8rem] h-[28rem] w-[28rem] bg-[#bfe3f5] opacity-70" />

      <div className="flex min-h-screen items-center justify-center px-4 py-10">
        <div className="grid w-full max-w-5xl overflow-hidden rounded-[28px] bg-white shadow-[0_30px_80px_-25px_rgba(31,45,96,.45)] lg:grid-cols-2">

          <div className="relative hidden flex-col justify-between overflow-hidden p-10 lg:flex"
            style={{
              background:
                'radial-gradient(120% 90% at 0% 0%, #cfe6fb 0%, rgba(207,230,251,0) 55%),' +
                'radial-gradient(90% 80% at 100% 20%, #d9dcfb 0%, rgba(217,220,251,0) 60%),' +
                'radial-gradient(80% 70% at 20% 100%, #dbeafe 0%, rgba(219,234,254,0) 60%),' +
                'linear-gradient(135deg, #eef4ff 0%, #f7fbff 100%)',
            }}>
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-nc-primary text-base font-bold text-white">T</span>
              <span className="text-lg font-semibold text-slate-800">Titaskib</span>
            </div>

            <div className="max-w-[22rem]">
              <h2 className="text-[2rem] font-bold leading-tight tracking-tight text-slate-900">
                Rápido, organizado<br />e produtivo
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-slate-600">
                Registe o trabalho da equipa, acompanhe prazos e guarde as evidências
                de cada tarefa — tudo num só lugar.
              </p>
              <ul className="mt-7 space-y-3 text-sm text-slate-700">
                {[
                  ['grid', 'Quadro Kanban e tabela na mesma vista'],
                  ['clip', 'Evidências em link, imagem ou PDF'],
                  ['chart', 'Métricas e relatórios em XLSX'],
                ].map(([icon, texto]) => (
                  <li key={texto} className="flex items-center gap-2.5">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/80 text-nc-primary shadow-sm">
                      <Icon name={icon} className="h-3.5 w-3.5" />
                    </span>
                    {texto}
                  </li>
                ))}
              </ul>
            </div>

            <p className="flex items-center gap-1.5 text-xs text-slate-500">
              <Icon name="database" className="h-4 w-4" />
              Os dados ficam guardados neste browser
            </p>
          </div>

          <div className="p-8 sm:p-10 lg:p-12">
            <div className="mb-7 flex items-center gap-2.5 lg:hidden">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-nc-primary text-base font-bold text-white">T</span>
              <span className="text-lg font-semibold">Titaskib</span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {convite ? 'Aceitar convite' : 'Entrar'}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {convite
                ? 'Use a palavra-passe temporária que recebeu por email.'
                : 'Bem-vindo de volta. Introduza as suas credenciais.'}
            </p>

            {flashes.map((f) => (
              <div key={f.id} onClick={() => dismiss(f.id)}
                className={`mt-5 cursor-pointer rounded-xl px-4 py-3 text-sm ${
                  f.type === 'ok' ? 'bg-emerald-50 text-emerald-900' : 'bg-rose-50 text-rose-900'}`}>
                {f.message}
              </div>
            ))}

            {convite && (
              <div className="mt-5 flex items-start gap-2.5 rounded-xl bg-nc-light px-4 py-3 text-sm text-nc-dark">
                <Icon name="mail" className="mt-0.5 h-4 w-4 shrink-0" />
                <span>Convite válido. Depois de entrar ser-lhe-á pedida uma nova palavra-passe.</span>
              </div>
            )}

            <form onSubmit={submit} className="mt-6 space-y-5">
              <label className="block">
                <span className="mb-2 block text-[13px] font-semibold text-slate-700">Utilizador</span>
                <input value={username} onChange={(e) => setUsername(e.target.value)} required
                  autoComplete="username" placeholder="o.seu.utilizador" autoFocus={!utilizador}
                  className="w-full rounded-xl bg-[#f6f7fb] px-4 py-3 text-sm text-slate-800 outline-none ring-1 ring-transparent transition placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-nc-primary/60" />
              </label>

              <label className="block">
                <span className="mb-2 block text-[13px] font-semibold text-slate-700">Palavra-passe</span>
                <span className="relative block">
                  <input type={showPw ? 'text' : 'password'} value={password} required autoFocus={!!utilizador}
                    onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" placeholder="••••••••"
                    className="w-full rounded-xl bg-[#f6f7fb] px-4 py-3 pr-12 text-sm text-slate-800 outline-none ring-1 ring-transparent transition placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-nc-primary/60" />
                  <button type="button" onClick={() => setShowPw((v) => !v)}
                    aria-label="Mostrar ou ocultar palavra-passe"
                    className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-600">
                    <Icon name={showPw ? 'eyeOff' : 'eye'} className="h-[18px] w-[18px]" />
                  </button>
                </span>
                <span className="mt-2 block text-xs text-slate-400">
                  No primeiro acesso ser-lhe-á pedida uma palavra-passe nova.
                </span>
              </label>

              <button disabled={busy}
                className="w-full rounded-xl bg-nc-primary px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-nc-primary/25 transition hover:bg-nc-dark active:scale-[.99] disabled:opacity-60">
                {busy ? 'A entrar…' : convite ? 'Aceitar convite e entrar' : 'Entrar'}
              </button>
            </form>

            <p className="mt-7 text-center text-xs text-slate-400">
              Primeiro arranque? Entre com <b>admin</b> / <b>admin123</b>.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
