'use client';

import { useEffect, useState } from 'react';
import { DateField, FilePick, RichEditor, SidePanel } from './ui';
import { useStore } from '@/lib/store';
import { today } from '@/lib/format';
import { ALLOWED_UPLOADS, STATUSES, type Status } from '@/lib/types';

const ACCEPT = Object.keys(ALLOWED_UPLOADS).map((e) => `.${e}`).join(',');

export function NewTaskPanel({ open, status, onClose }: { open: boolean; status: Status; onClose: () => void }) {
  const { current, users, createTask } = useStore();
  const [title, setTitle] = useState('');
  const [project, setProject] = useState('');
  const [owner, setOwner] = useState<number>(current?.id ?? 0);
  const [startDate, setStartDate] = useState(today());
  const [dueDate, setDueDate] = useState('');
  const [estado, setEstado] = useState<Status>(status);
  const [description, setDescription] = useState('');
  const [evidence, setEvidence] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (open) { setEstado(status); setOwner(current?.id ?? 0); } }, [open, status, current]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const criada = await createTask({
      title, project, description, status: estado,
      startDate: startDate || null, dueDate: dueDate || null,
      userId: owner || undefined, evidence, files,
    });
    setBusy(false);
    if (!criada) return;
    setTitle(''); setProject(''); setDescription(''); setEvidence('');
    setFiles([]); setDueDate(''); setStartDate(today());
    onClose();
  };

  return (
    <SidePanel open={open} onClose={onClose} width="max-w-[480px]"
      header={<h2 className="text-base font-semibold">Nova tarefa</h2>}>
      <form onSubmit={submit} className="space-y-4">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium">Designação da tarefa</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} required
            placeholder="Ex.: Elaboração do relatório mensal" className="nc-input w-full px-3 py-2.5 text-sm" />
        </label>

        <label className="block">
          <span className="mb-1.5 block text-sm font-medium">Projecto</span>
          <input value={project} onChange={(e) => setProject(e.target.value)} placeholder="Nome do Projecto"
            className="nc-input w-full px-3 py-2.5 text-sm" />
        </label>

        {current?.role === 'admin' && (
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">Colaborador</span>
            <select value={owner} onChange={(e) => setOwner(Number(e.target.value))} className="nc-input w-full px-3 py-2.5 text-sm">
              {users.filter((u) => u.active).map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </label>
        )}

        <div className="grid grid-cols-2 gap-3">
          <DateField label="Data de início" value={startDate} onChange={setStartDate} />
          <DateField label="Prazo" value={dueDate} onChange={setDueDate} min={startDate || undefined} />
        </div>

        <label className="block">
          <span className="mb-1.5 block text-sm font-medium">Estado declarado</span>
          <select value={estado} onChange={(e) => setEstado(e.target.value as Status)} className="nc-input w-full px-3 py-2.5 text-sm">
            {Object.entries(STATUSES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>

        <div>
          <span className="mb-1.5 block text-sm font-medium">Descrição da tarefa</span>
          <RichEditor value={description} onChange={setDescription} placeholder="Descreva o trabalho realizado..." />
        </div>

        <div>
          <span className="mb-1.5 block text-sm font-medium">
            Evidência <span className="font-normal text-nc-muted">(opcional)</span>
          </span>
          <input value={evidence} onChange={(e) => setEvidence(e.target.value)} placeholder="https://... ou uma nota curta"
            className="nc-input mb-2 w-full px-3 py-2.5 text-sm" />
          <FilePick accept={ACCEPT} multiple label="Carregar do computador" onPick={setFiles} />
          <p className="mt-1 text-xs text-nc-muted">Imagens, PDF e documentos — até 20 MB cada.</p>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="rounded-pill px-4 py-2 text-sm font-medium text-nc-muted hover:bg-nc-bg">
            Cancelar
          </button>
          <button disabled={busy} className="rounded-pill bg-nc-primary px-5 py-2 text-sm font-semibold text-white hover:bg-nc-dark disabled:opacity-60">
            {busy ? 'A guardar…' : 'Adicionar tarefa'}
          </button>
        </div>
      </form>
    </SidePanel>
  );
}
