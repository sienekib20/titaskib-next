'use client';

import { useState } from 'react';
import { Icon } from './Icons';
import { FilePick } from './ui';
import { useConfirm } from './Confirm';
import { useStore } from '@/lib/store';
import { initials } from '@/lib/format';
import { downloadBlob } from '@/lib/xlsx';

/**
 * Perfil + cópia de segurança. Como os dados vivem no browser, o ficheiro
 * JSON é a forma de os levar para outro computador.
 */
export function ProfileView() {
  const { current, changePassword, snapshot, restore, notify } = useStore();
  const confirmar = useConfirm();
  const [actual, setActual] = useState('');
  const [novo, setNovo] = useState('');
  const [busy, setBusy] = useState(false);

  if (!current) return null;

  const exportarCopia = async () => {
    const dados = await snapshot();
    const evidencias = await Promise.all(dados.evidence.map(async (e) => ({
      ...e,
      blob: undefined,
      dataUrl: e.blob ? await blobParaDataUrl(e.blob) : undefined,
    })));
    const payload = JSON.stringify({ ...dados, evidence: evidencias, exportedAt: new Date().toISOString() });
    downloadBlob(new Blob([payload], { type: 'application/json' }), `titaskib-copia-${new Date().toISOString().slice(0, 10)}.json`);
  };

  const importarCopia = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    const ok = await confirmar({
      titulo: 'Restaurar cópia de segurança?',
      mensagem: 'Todos os utilizadores, tarefas e ficheiros guardados neste browser são substituídos pelos da cópia.',
      confirmar: 'Restaurar', perigo: true,
    });
    if (!ok) return;
    try {
      const parsed = JSON.parse(await file.text());
      parsed.evidence = await Promise.all((parsed.evidence ?? []).map(async (e: Record<string, unknown>) => ({
        ...e,
        blob: e.dataUrl ? await dataUrlParaBlob(e.dataUrl as string) : undefined,
        dataUrl: undefined,
      })));
      await restore(parsed);
    } catch {
      notify('error', 'Não foi possível ler a cópia de segurança.');
    }
  };

  return (
    <div className="grid max-w-4xl gap-5 md:grid-cols-2">
      <div className="rounded-box border border-nc-border p-5">
        <div className="mb-4 flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-nc-light text-sm font-bold text-nc-dark">
            {initials(current.name)}
          </span>
          <div className="min-w-0">
            <p className="truncate font-semibold">{current.name}</p>
            <p className="truncate text-sm text-nc-muted">{current.email || 'sem email definido'}</p>
          </div>
        </div>
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between"><dt className="text-nc-muted">Utilizador</dt><dd>{current.username}</dd></div>
          <div className="flex justify-between"><dt className="text-nc-muted">Perfil</dt><dd className="capitalize">{current.role}</dd></div>
          <div className="flex justify-between"><dt className="text-nc-muted">Conta criada</dt><dd>{current.createdAt}</dd></div>
          <div className="flex justify-between"><dt className="text-nc-muted">Último acesso</dt><dd>{current.lastLoginAt ?? '—'}</dd></div>
        </dl>
      </div>

      <form className="space-y-3 self-start rounded-box border border-nc-border p-5"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          if (await changePassword(actual, novo)) { setActual(''); setNovo(''); }
          setBusy(false);
        }}>
        <h3 className="text-sm font-semibold">Alterar palavra-passe</h3>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-nc-muted">Palavra-passe actual</span>
          <input type="password" value={actual} required autoComplete="current-password"
            onChange={(e) => setActual(e.target.value)} className="nc-input w-full px-3 py-2 text-sm" />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-nc-muted">Nova palavra-passe</span>
          <input type="password" value={novo} required minLength={8} autoComplete="new-password"
            onChange={(e) => setNovo(e.target.value)} className="nc-input w-full px-3 py-2 text-sm" />
        </label>
        <button disabled={busy} className="rounded-pill bg-nc-primary px-5 py-2 text-sm font-semibold text-white hover:bg-nc-dark disabled:opacity-60">
          Guardar
        </button>
      </form>

      <div className="rounded-box border border-nc-border p-5 md:col-span-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <Icon name="database" className="h-4 w-4 text-nc-muted" /> Cópia de segurança
        </h3>
        <p className="mt-1 text-sm text-nc-muted">
          Os dados (utilizadores, tarefas, histórico e ficheiros) vivem neste browser. Exporte o
          ficheiro JSON para guardar ou para continuar noutro computador.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button onClick={exportarCopia}
            className="flex items-center gap-1.5 rounded-pill bg-nc-bg px-4 py-2 text-sm font-medium hover:bg-nc-border">
            <Icon name="download" className="h-[18px] w-[18px] text-nc-muted" /> Exportar cópia
          </button>
          <div className="min-w-[16rem] flex-1">
            <FilePick accept=".json,application/json" label="Restaurar a partir de um ficheiro" onPick={importarCopia} />
          </div>
        </div>
      </div>
    </div>
  );
}

const blobParaDataUrl = (blob: Blob): Promise<string> =>
  new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(blob);
  });

const dataUrlParaBlob = async (dataUrl: string): Promise<Blob> => (await fetch(dataUrl)).blob();
