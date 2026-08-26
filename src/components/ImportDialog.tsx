'use client';

import { useState } from 'react';
import { Dialog, FilePick } from './ui';
import { parseCsv } from '@/lib/csv';
import { useStore } from '@/lib/store';

export function ImportDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { importTasks, notify } = useStore();
  const [busy, setBusy] = useState(false);

  const receber = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setBusy(true);
    try {
      const rows = parseCsv(await file.text());
      if (!rows.length) notify('error', 'CSV vazio ou sem cabeçalho reconhecível.');
      else { await importTasks(rows); onClose(); }
    } catch {
      notify('error', 'Não foi possível ler o ficheiro.');
    }
    setBusy(false);
  };

  return (
    <Dialog open={open} onClose={onClose} title="Importar tarefas (CSV)">
      <div className="space-y-4">
        <p className="rounded-nc bg-nc-bg px-3 py-2.5 text-xs leading-relaxed text-nc-muted">
          Colunas reconhecidas: <code>assunto</code>, <code>projecto</code>, <code>descricao</code>,{' '}
          <code>estado</code>, <code>inicio</code>, <code>prazo</code> (AAAA-MM-DD),{' '}
          <code>colaborador</code> (utilizador ou nome). Separador <code>,</code> ou <code>;</code>.
        </p>
        <FilePick accept=".csv,text/csv" label={busy ? 'A importar…' : 'Escolher ficheiro CSV'} onPick={receber} />
      </div>
    </Dialog>
  );
}
