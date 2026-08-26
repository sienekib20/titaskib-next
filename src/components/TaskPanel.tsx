'use client';

import { useEffect, useMemo, useState } from 'react';
import { Icon } from './Icons';
import { DateField, FilePick, RichEditor, SidePanel } from './ui';
import { useConfirm } from './Confirm';
import { useStore } from '@/lib/store';
import { humanSize, isLate } from '@/lib/format';
import { ALLOWED_UPLOADS, ROLES, STATUSES, canEvaluate, type Evidence, type Status } from '@/lib/types';

const ACCEPT = Object.keys(ALLOWED_UPLOADS).map((e) => `.${e}`).join(',');

const PILL: Record<Status, string> = {
  pendente: 'bg-nc-bg text-nc-muted',
  em_progresso: 'bg-amber-100 text-amber-800',
  concluido: 'bg-emerald-100 text-emerald-800',
};

export function TaskPanel({ taskId, onClose }: { taskId: number | null; onClose: () => void }) {
  const store = useStore();
  const confirmar = useConfirm();
  const task = store.tasks.find((t) => t.id === taskId) ?? null;
  const admin = store.current?.role === 'admin';

  const [nota, setNota] = useState('');
  const [form, setForm] = useState({ title: '', project: '', startDate: '', dueDate: '', userId: 0, description: '' });
  const [estadoNota, setEstadoNota] = useState('');
  const [novaEvidencia, setNovaEvidencia] = useState({ kind: 'link' as Evidence['kind'], content: '' });
  const [parecer, setParecer] = useState('');

  useEffect(() => {
    if (!task) return;
    setForm({
      title: task.title, project: task.project,
      startDate: task.startDate ?? '', dueDate: task.dueDate ?? '',
      userId: task.userId, description: task.description,
    });
    setNota(task.nota === null ? '' : String(task.nota));
    setEstadoNota('');
  }, [task?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const evidencias = useMemo(
    () => store.evidence.filter((e) => e.taskId === taskId).sort((a, b) => b.id - a.id),
    [store.evidence, taskId],
  );
  const historico = useMemo(
    () => store.history.filter((h) => h.taskId === taskId).sort((a, b) => b.id - a.id),
    [store.history, taskId],
  );

  if (!task) return <SidePanel open={false} onClose={onClose} header={null}><span /></SidePanel>;

  const dono = store.users.find((u) => u.id === task.userId)?.name ?? '—';
  const late = isLate(task);
  const podeEditar = store.canWrite(task);          // dono da tarefa ou administrador
  const podeAvaliar = canEvaluate(store.current?.role);

  return (
    <SidePanel open={taskId !== null} onClose={onClose}
      header={
        <>
          <p className="text-xs font-medium uppercase tracking-wide text-nc-muted">
            Tarefa #{task.id}{task.nota !== null ? ` · nota ${task.nota}` : ''}
          </p>
          <h2 className="mt-0.5 text-lg font-semibold leading-snug">{task.title}</h2>
          <p className="mt-1 text-sm text-nc-muted">{task.project || 'Sem projecto'} · {dono}</p>
        </>
      }>
      <div className="nc-fade-up">
        <section className="mb-6">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-nc-muted">Estado</h3>
          {podeEditar ? (
            <>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(STATUSES) as Status[]).map((s) => (
                  <button key={s} onClick={() => store.setStatus(task.id, s, estadoNota)}
                    className={`rounded-pill px-3.5 py-1.5 text-xs font-semibold transition ${
                      task.status === s ? PILL[s] : 'bg-white text-nc-muted ring-1 ring-inset ring-nc-line hover:bg-nc-bg'}`}>
                    {STATUSES[s]}
                  </button>
                ))}
              </div>
              <input value={estadoNota} onChange={(e) => setEstadoNota(e.target.value)}
                placeholder="Nota sobre a alteração (opcional)" className="nc-input mt-2 w-full px-3 py-2 text-sm" />
            </>
          ) : (
            <span className={`inline-flex items-center rounded-pill px-3 py-1.5 text-xs font-semibold ${PILL[task.status]}`}>
              {STATUSES[task.status]}
            </span>
          )}
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-nc-muted">
            <span>Início: <span className="font-medium text-nc-text">{task.startDate || '—'}</span></span>
            <span>Prazo: <span className={`font-medium ${late ? 'text-rose-600' : 'text-nc-text'}`}>{task.dueDate || 'sem prazo'}</span></span>
            <span>Nota: <span className="font-medium text-nc-text">{task.nota === null ? '— por avaliar' : `${task.nota}/20`}</span></span>
          </p>
        </section>

        {podeAvaliar && (
          <section className="mb-6">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-nc-muted">Avaliação</h3>
            <form className="space-y-3 rounded-box border border-nc-border bg-nc-light/40 p-4"
              onSubmit={(e) => {
                e.preventDefault();
                store.evaluateTask(task.id, nota === '' ? null : Number(nota), parecer);
                setParecer('');
              }}>
              <div className="grid gap-3 sm:grid-cols-[8rem_1fr]">
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium">Nota (0–20)</span>
                  <input type="number" min={0} max={20} value={nota} placeholder="—"
                    onChange={(e) => setNota(e.target.value)} className="nc-input w-full px-3 py-2 text-sm" />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium">Parecer / reporte</span>
                  <input value={parecer} onChange={(e) => setParecer(e.target.value)}
                    placeholder="O que foi verificado, o que falta corrigir..."
                    className="nc-input w-full px-3 py-2 text-sm" />
                </label>
              </div>
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs text-nc-muted">
                  Fica no histórico como {ROLES[store.current!.role]}.
                </p>
                <button className="rounded-pill bg-nc-dark px-5 py-2 text-sm font-semibold text-white hover:bg-nc-primary">
                  Registar avaliação
                </button>
              </div>
            </form>
          </section>
        )}

        <section className="mb-6">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-nc-muted">Detalhes</h3>
          {!podeEditar ? (
            <div className="rounded-box border border-nc-border p-4">
              <p className="text-sm text-nc-muted">
                Tarefa de <span className="font-medium text-nc-text">{dono}</span> — em modo de leitura.
                Como {ROLES[store.current!.role]} pode avaliá-la acima.
              </p>
              <div className="mt-3 text-sm" dangerouslySetInnerHTML={{ __html: task.description || '<span class="text-nc-muted">Sem descrição.</span>' }} />
            </div>
          ) : (
          <form className="space-y-3 rounded-box border border-nc-border p-4"
            onSubmit={(e) => {
              e.preventDefault();
              store.updateTask(task.id, {
                title: form.title, project: form.project, description: form.description,
                startDate: form.startDate || null, dueDate: form.dueDate || null,
                userId: admin ? form.userId : task.userId,
              });
            }}>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium">Designação</span>
              <input value={form.title} required onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="nc-input w-full px-3 py-2 text-sm" />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium">Projecto</span>
              <input value={form.project} onChange={(e) => setForm({ ...form, project: e.target.value })}
                className="nc-input w-full px-3 py-2 text-sm" />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <DateField label="Data de início" value={form.startDate} onChange={(v) => setForm({ ...form, startDate: v })} />
              <DateField label="Prazo" value={form.dueDate} onChange={(v) => setForm({ ...form, dueDate: v })} />
            </div>
            {admin && (
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium">Colaborador</span>
                <select value={form.userId} onChange={(e) => setForm({ ...form, userId: Number(e.target.value) })}
                  className="nc-input w-full px-3 py-2 text-sm">
                  {store.users.filter((u) => u.active).map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
              </label>
            )}
            <div>
              <span className="mb-1.5 block text-sm font-medium">Descrição</span>
              <RichEditor value={form.description} onChange={(html) => setForm({ ...form, description: html })}
                placeholder="Descreva o trabalho realizado..." />
            </div>
            <div className="flex justify-end">
              <button className="rounded-pill bg-nc-primary px-5 py-2 text-sm font-semibold text-white hover:bg-nc-dark">
                Guardar alterações
              </button>
            </div>
          </form>
          )}
        </section>

        <section className="mb-6">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-nc-muted">Evidências</h3>
          <ul className="nc-stagger mb-3 space-y-2">
            {evidencias.map((e) => <ItemEvidencia key={e.id} evidencia={e} podeRemover={podeEditar}
              onRemove={async () => {
                const ok = await confirmar({
                  titulo: 'Remover evidência?',
                  mensagem: e.kind === 'ficheiro'
                    ? `O ficheiro "${e.fileName}" é apagado definitivamente.`
                    : 'A evidência é removida da tarefa.',
                  confirmar: 'Remover', perigo: true,
                });
                if (ok) store.deleteEvidence(e.id);
              }}
              autor={store.users.find((u) => u.id === e.userId)?.name ?? '—'} />)}
            {!evidencias.length && (
              <li className="rounded-nc border border-dashed border-nc-line px-3 py-6 text-center text-sm text-nc-muted">
                Sem evidências anexadas.
              </li>
            )}
          </ul>

          {podeEditar && (<>
          <form className="mb-2 flex flex-wrap items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              store.addEvidence(task.id, { kind: novaEvidencia.kind, content: novaEvidencia.content });
              setNovaEvidencia({ ...novaEvidencia, content: '' });
            }}>
            <select value={novaEvidencia.kind} onChange={(e) => setNovaEvidencia({ ...novaEvidencia, kind: e.target.value as Evidence['kind'] })}
              className="nc-input px-2 py-2 text-sm">
              <option value="link">Link</option>
              <option value="texto">Texto</option>
            </select>
            <input value={novaEvidencia.content} required placeholder="https://... ou descrição da evidência"
              onChange={(e) => setNovaEvidencia({ ...novaEvidencia, content: e.target.value })}
              className="nc-input min-w-[12rem] flex-1 px-3 py-2 text-sm" />
            <button className="rounded-pill bg-nc-bg px-4 py-2 text-sm font-medium hover:bg-nc-border">Adicionar</button>
          </form>

          <FilePick accept={ACCEPT} label="Carregar imagem, PDF ou documento"
            onPick={(files) => files.forEach((file) => store.addEvidence(task.id, { kind: 'ficheiro', file }))} />
          <p className="mt-1 text-xs text-nc-muted">Até 20 MB por ficheiro.</p>
          </>)}
        </section>

        <section>
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-nc-muted">Histórico</h3>
          <ul className="space-y-3 border-l border-nc-border pl-2">
            {historico.map((h) => (
              <li key={h.id} className="relative pl-5">
                <span className="absolute left-0 top-[7px] h-2 w-2 rounded-full bg-nc-primary" />
                <p className="text-sm">
                  {h.action === 'estado'
                    ? <>Estado: {STATUSES[h.fromStatus as Status] ?? '—'} → <span className="font-semibold">{STATUSES[h.toStatus as Status]}</span>
                        {h.note && <span className="text-nc-muted"> — {h.note}</span>}</>
                    : h.note}
                </p>
                <p className="text-xs text-nc-muted">
                  {store.users.find((u) => u.id === h.userId)?.name ?? 'sistema'} · {h.createdAt}
                </p>
              </li>
            ))}
            {!historico.length && <li className="text-sm text-nc-muted">Sem histórico.</li>}
          </ul>

          {admin && (
            <button className="pt-3 text-xs font-medium text-rose-600 hover:underline"
              onClick={async () => {
                const ok = await confirmar({
                  titulo: `Eliminar a tarefa #${task.id}?`,
                  mensagem: 'A tarefa, o histórico e as evidências anexadas são apagados definitivamente.',
                  confirmar: 'Eliminar', perigo: true,
                });
                if (ok) { store.deleteTask(task.id); onClose(); }
              }}>
              Eliminar tarefa
            </button>
          )}
        </section>
      </div>
    </SidePanel>
  );
}

function ItemEvidencia({ evidencia, autor, podeRemover, onRemove }: {
  evidencia: Evidence; autor: string; podeRemover: boolean; onRemove: () => void;
}) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (evidencia.kind !== 'ficheiro' || !evidencia.blob) return;
    const objectUrl = URL.createObjectURL(evidencia.blob);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [evidencia]);

  const imagem = evidencia.mime?.startsWith('image/') && evidencia.mime !== 'image/svg+xml';

  return (
    <li className="flex items-start gap-3 rounded-nc border border-nc-border p-3">
      {evidencia.kind === 'ficheiro' && imagem && url ? (
        <a href={url} target="_blank" rel="noopener noreferrer">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt={evidencia.fileName ?? ''} className="h-14 w-14 rounded-nc border border-nc-border object-cover" />
        </a>
      ) : (
        <span className="flex h-14 w-14 items-center justify-center rounded-nc bg-nc-bg text-nc-muted">
          <Icon name={evidencia.kind === 'ficheiro' ? 'file' : 'clip'} className="h-6 w-6" />
        </span>
      )}

      <div className="min-w-0 flex-1">
        {evidencia.kind === 'ficheiro' ? (
          <>
            <a href={url ?? '#'} download={evidencia.fileName} target="_blank" rel="noopener noreferrer"
              className="break-all text-sm font-medium text-nc-primary hover:underline">{evidencia.fileName}</a>
            <p className="text-xs text-nc-muted">
              {humanSize(evidencia.fileSize ?? 0)}{evidencia.mime === 'application/pdf' ? ' · PDF' : ''}
            </p>
          </>
        ) : evidencia.kind === 'link' ? (
          <a href={evidencia.content} target="_blank" rel="noopener noreferrer"
            className="break-all text-sm font-medium text-nc-primary hover:underline">{evidencia.label || evidencia.content}</a>
        ) : (
          <p className="whitespace-pre-wrap text-sm">{evidencia.content}</p>
        )}
        <p className="mt-1 text-xs text-nc-muted">{autor} · {evidencia.createdAt}</p>
      </div>

      {podeRemover && (
        <button title="Remover" onClick={onRemove}
          className="flex h-8 w-8 items-center justify-center rounded-full text-nc-muted hover:bg-rose-50 hover:text-rose-600">
          <Icon name="trash" className="h-4 w-4" />
        </button>
      )}
    </li>
  );
}
