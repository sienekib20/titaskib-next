'use client';

import { useEffect, useMemo, useState } from 'react';
import { Icon } from './Icons';
import { StatusPill } from './ui';
import { Check } from './Form';
import { NewTaskPanel } from './NewTaskPanel';
import { TaskPanel } from './TaskPanel';
import { ImportDialog } from './ImportDialog';
import { useStore } from '@/lib/store';
import { isLate, monthLabel, monthOptions, today } from '@/lib/format';
import { buildXlsx, downloadBlob } from '@/lib/xlsx';
import { toCsv } from '@/lib/csv';
import { readParam, writeParams } from '@/lib/url';
import { EMPTY_FILTERS, STATUSES, canExport, canSeeAll, type Filters, type Status, type Task } from '@/lib/types';

const PER_PAGE_OPTS = [15, 25, 50, 100];

export function TasksView() {
  const { current, users, tasks, evidence } = useStore();
  const [view, setViewState] = useState<'quadro' | 'tabela'>('tabela');
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(15);
  const [openTask, setOpenTaskState] = useState<number | null>(null);
  const [novaAberta, setNovaAberta] = useState(false);
  const [novaStatus, setNovaStatus] = useState<Status>('pendente');
  const [importar, setImportar] = useState(false);

  /* Visão e painel aberto ficam na URL: recarregar não perde o contexto. */
  useEffect(() => {
    if (readParam('view') === 'quadro') setViewState('quadro');
    const t = Number(readParam('t') ?? 0);
    if (t > 0) setOpenTaskState(t);
  }, []);

  const setView = (v: 'quadro' | 'tabela') => {
    setViewState(v);
    writeParams({ view: v === 'quadro' ? 'quadro' : null }, 'replace');
  };

  const setOpenTask = (id: number | null) => {
    setOpenTaskState(id);
    writeParams({ t: id ? String(id) : null }, 'replace');
  };

  const admin = current?.role === 'admin';
  const verTudo = canSeeAll(current?.role);      // admin, chefe de departamento e tester
  const podeExportar = canExport(current?.role); // relatórios: só o administrador
  const set = <K extends keyof Filters>(key: K, value: Filters[K]) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  };

  const filtradas = useMemo(() => {
    const q = filters.q.trim().toLowerCase();
    return tasks
      .filter((t) => (verTudo ? true : t.userId === current?.id))
      .filter((t) => (verTudo && filters.userId ? t.userId === filters.userId : true))
      .filter((t) => (filters.status ? t.status === filters.status : true))
      .filter((t) => (q ? `${t.title} ${t.project}`.toLowerCase().includes(q) : true))
      .filter((t) => (filters.month ? (t.dueDate ?? t.createdAt).slice(0, 7) === filters.month : true))
      .filter((t) => (filters.from ? (t.dueDate ?? '') >= filters.from : true))
      .filter((t) => (filters.to ? (t.dueDate ?? '') !== '' && (t.dueDate ?? '') <= filters.to : true))
      .filter((t) => (filters.registoFrom ? t.createdAt.slice(0, 10) >= filters.registoFrom : true))
      .filter((t) => (filters.registoTo ? t.createdAt.slice(0, 10) <= filters.registoTo : true))
      .filter((t) => (filters.late ? isLate(t) : true))
      .filter((t) => (filters.avaliacao === 'com' ? t.nota !== null : filters.avaliacao === 'sem' ? t.nota === null : true))
      .sort((a, b) => b.id - a.id);
  }, [tasks, filters, verTudo, current]);

  const total = filtradas.length;
  const pages = Math.max(1, Math.ceil(total / perPage));
  const pagina = Math.min(page, pages);
  const visiveis = view === 'quadro' ? filtradas : filtradas.slice((pagina - 1) * perPage, pagina * perPage);

  const contarEvidencias = (id: number) => evidence.filter((e) => e.taskId === id).length;
  const nomeDe = (id: number) => users.find((u) => u.id === id)?.name ?? '—';

  const linhasRelatorio = () =>
    filtradas.map((t) => [
      t.id, t.title, t.project, nomeDe(t.userId), STATUSES[t.status],
      t.startDate ?? '', t.dueDate ?? '', t.nota ?? '', contarEvidencias(t.id), t.createdAt, t.updatedAt,
    ]);

  const CABECALHO = ['ID', 'Assunto', 'Projecto', 'Colaborador', 'Estado', 'Início', 'Prazo', 'Nota', 'Evidências', 'Registada em', 'Actualizada em'];

  const exportar = (formato: 'xlsx' | 'csv') => {
    const stamp = today();
    if (formato === 'csv') downloadBlob(toCsv(CABECALHO, linhasRelatorio()), `titaskib-tarefas-${stamp}.csv`);
    else downloadBlob(buildXlsx(CABECALHO, linhasRelatorio()), `titaskib-tarefas-${stamp}.xlsx`);
  };

  const janela: number[] = [];
  for (let i = 1; i <= pages; i++) if (i === 1 || i === pages || Math.abs(i - pagina) <= 2) janela.push(i);

  return (
    <>
      <div className="mb-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-pill bg-nc-bg p-1">
            {(['quadro', 'tabela'] as const).map((v) => (
              <button key={v} onClick={() => setView(v)}
                className={`flex items-center gap-1.5 rounded-pill px-3.5 py-1.5 text-sm font-medium capitalize transition ${
                  view === v ? 'bg-white text-nc-primary shadow-sm' : 'text-nc-muted hover:text-nc-text'}`}>
                <Icon name={v === 'quadro' ? 'grid' : 'table'} className="h-[18px] w-[18px]" /> {v}
              </button>
            ))}
          </div>

          <select value={filters.month} onChange={(e) => set('month', e.target.value)} className="nc-input px-3 py-2 text-sm">
            <option value="">Todos os meses</option>
            {monthOptions().map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
          </select>

          <div className="relative min-w-[15rem] flex-1">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-nc-muted">
              <Icon name="search" className="h-[18px] w-[18px]" />
            </span>
            <input value={filters.q} onChange={(e) => set('q', e.target.value)} placeholder="Procurar assunto ou projecto..."
              className="nc-input w-full py-2 pl-10 pr-3 text-sm" />
          </div>

          {verTudo && (
            <select value={filters.userId} onChange={(e) => set('userId', Number(e.target.value))} className="nc-input px-3 py-2 text-sm">
              <option value={0}>Todos os colaboradores</option>
              {users.filter((u) => u.active).map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          )}

          <select value={filters.status} onChange={(e) => set('status', e.target.value as Status | '')} className="nc-input px-3 py-2 text-sm">
            <option value="">Todos os estados</option>
            {Object.entries(STATUSES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>

          <select value={filters.avaliacao} onChange={(e) => set('avaliacao', e.target.value as Filters['avaliacao'])} className="nc-input px-3 py-2 text-sm">
            <option value="">Avaliação: todas</option>
            <option value="com">Avaliação: avaliadas</option>
            <option value="sem">Avaliação: por avaliar</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <Check checked={filters.late} onChange={(v) => set('late', v)} label="Só atrasadas" />
          <div className="flex items-center gap-2">
            <span className="text-nc-muted">Prazo:</span>
            <input type="date" value={filters.from} onChange={(e) => set('from', e.target.value)} className="nc-input px-2 py-1.5 text-sm" />
            <span className="text-nc-muted">a</span>
            <input type="date" value={filters.to} onChange={(e) => set('to', e.target.value)} className="nc-input px-2 py-1.5 text-sm" />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-nc-muted">Registo:</span>
            <input type="date" value={filters.registoFrom} onChange={(e) => set('registoFrom', e.target.value)} className="nc-input px-2 py-1.5 text-sm" />
            <span className="text-nc-muted">a</span>
            <input type="date" value={filters.registoTo} onChange={(e) => set('registoTo', e.target.value)} className="nc-input px-2 py-1.5 text-sm" />
          </div>
          <button onClick={() => { setFilters(EMPTY_FILTERS); setPage(1); }} className="text-sm text-nc-primary hover:underline">
            Limpar filtros
          </button>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-nc-muted">
          {view === 'quadro' ? 'Quadro Kanban' : 'Lista'} · {total} tarefa{total === 1 ? '' : 's'}
          {filters.month ? ` em ${monthLabel(filters.month)}` : ''}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {admin && (
            <button onClick={() => setImportar(true)}
              className="flex items-center gap-1.5 rounded-pill bg-nc-bg px-4 py-2 text-sm font-medium transition hover:bg-nc-border">
              <Icon name="upload" className="h-[18px] w-[18px] text-nc-muted" /> Importar
            </button>
          )}
          {podeExportar && (
            <>
              <button onClick={() => exportar('xlsx')}
                className="flex items-center gap-1.5 rounded-pill bg-nc-bg px-4 py-2 text-sm font-medium transition hover:bg-nc-border">
                <Icon name="download" className="h-[18px] w-[18px] text-nc-muted" /> Exportar XLSX
              </button>
              <button onClick={() => exportar('csv')}
                className="flex items-center gap-1.5 rounded-pill bg-nc-bg px-4 py-2 text-sm font-medium transition hover:bg-nc-border">
                CSV
              </button>
            </>
          )}
          <button onClick={() => { setNovaStatus('pendente'); setNovaAberta(true); }}
            className="flex items-center gap-1.5 rounded-pill bg-nc-primary px-4 py-2 text-sm font-semibold text-white transition hover:bg-nc-dark">
            <Icon name="plus" className="h-[18px] w-[18px]" /> Nova tarefa
          </button>
        </div>
      </div>

      {view === 'quadro' ? (
        <div className="nc-stagger grid gap-4 md:grid-cols-3">
          {(Object.keys(STATUSES) as Status[]).map((status) => {
            const coluna = visiveis.filter((t) => t.status === status);
            return (
              <section key={status} className="rounded-box bg-nc-bg p-3">
                <header className="mb-3 flex items-center gap-2 px-1">
                  <h3 className="text-sm font-semibold">{STATUSES[status]}</h3>
                  <span className="rounded-pill bg-white px-2 py-0.5 text-xs font-medium text-nc-muted">{coluna.length}</span>
                  <button onClick={() => { setNovaStatus(status); setNovaAberta(true); }}
                    className="ml-auto flex items-center gap-1 text-xs font-medium text-nc-muted hover:text-nc-primary">
                    <Icon name="plus" className="h-4 w-4" /> Adicionar
                  </button>
                </header>
                <div className="space-y-3">
                  {coluna.map((t) => <Cartao key={t.id} task={t} dono={nomeDe(t.userId)} anexos={contarEvidencias(t.id)} onOpen={() => setOpenTask(t.id)} />)}
                  {!coluna.length && (
                    <p className="rounded-nc border border-dashed border-nc-line px-3 py-8 text-center text-xs text-nc-muted">Sem tarefas</p>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-box border border-nc-border">
            <table className="min-w-full text-sm">
              <thead className="bg-nc-bg text-xs uppercase tracking-wide text-nc-muted">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">ID</th>
                  <th className="px-4 py-3 text-left font-medium">Assunto</th>
                  <th className="px-4 py-3 text-left font-medium">Projecto</th>
                  {verTudo && <th className="px-4 py-3 text-left font-medium">Colaborador</th>}
                  <th className="px-4 py-3 text-left font-medium">Estado</th>
                  <th className="px-4 py-3 text-left font-medium">Início</th>
                  <th className="px-4 py-3 text-left font-medium">Prazo</th>
                  <th className="px-4 py-3 text-left font-medium">Nota</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-nc-border">
                {visiveis.map((t) => {
                  const late = isLate(t);
                  return (
                    <tr key={t.id} onClick={() => setOpenTask(t.id)} className="cursor-pointer transition hover:bg-nc-light/50">
                      <td className="px-4 py-3.5 font-medium text-nc-primary">{t.id}</td>
                      <td className="px-4 py-3.5">
                        {t.title}
                        {contarEvidencias(t.id) > 0 && (
                          <span className="ml-1.5 inline-flex items-center gap-0.5 align-middle text-xs text-nc-muted">
                            <Icon name="clip" className="h-3.5 w-3.5" />{contarEvidencias(t.id)}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-nc-muted">{t.project || '—'}</td>
                      {verTudo && <td className="px-4 py-3.5 text-nc-muted">{nomeDe(t.userId)}</td>}
                      <td className="px-4 py-3.5"><StatusPill status={t.status} late={late} /></td>
                      <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs text-nc-muted">{t.startDate || '—'}</td>
                      <td className={`whitespace-nowrap px-4 py-3.5 font-mono text-xs ${late ? 'text-rose-600' : 'text-nc-muted'}`}>{t.dueDate || '—'}</td>
                      <td className={`px-4 py-3.5 ${t.nota === null ? 'text-nc-muted' : 'font-semibold text-nc-dark'}`}>{t.nota ?? '—'}</td>
                    </tr>
                  );
                })}
                {!visiveis.length && (
                  <tr><td colSpan={verTudo ? 8 : 7} className="px-4 py-14 text-center text-nc-muted">
                    Nenhuma tarefa encontrada com estes filtros.
                  </td></tr>
                )}
              </tbody>
            </table>
          </div>

          <nav className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
            <div className="flex items-center gap-3">
              <p className="text-nc-muted">
                {total === 0 ? 0 : (pagina - 1) * perPage + 1}–{Math.min(total, pagina * perPage)} de {total} tarefas
              </p>
              <label className="flex items-center gap-1.5 text-nc-muted">
                <span className="hidden sm:inline">Por página:</span>
                <select value={perPage} onChange={(e) => { setPerPage(Number(e.target.value)); setPage(1); }}
                  className="nc-input px-2 py-1 text-sm">
                  {PER_PAGE_OPTS.map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </label>
            </div>
            {pages > 1 && (
              <div className="flex items-center gap-1">
                <button onClick={() => setPage(Math.max(1, pagina - 1))} disabled={pagina === 1}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-nc-muted transition hover:bg-nc-bg disabled:text-nc-line">‹</button>
                {janela.map((n, i) => (
                  <span key={n} className="flex items-center">
                    {i > 0 && n - janela[i - 1] > 1 && <span className="px-1 text-nc-muted">…</span>}
                    <button onClick={() => setPage(n)}
                      className={`flex h-8 min-w-[2rem] items-center justify-center rounded-full px-2 transition ${
                        n === pagina ? 'bg-nc-primary font-semibold text-white' : 'text-nc-text hover:bg-nc-bg'}`}>{n}</button>
                  </span>
                ))}
                <button onClick={() => setPage(Math.min(pages, pagina + 1))} disabled={pagina === pages}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-nc-muted transition hover:bg-nc-bg disabled:text-nc-line">›</button>
              </div>
            )}
          </nav>
        </>
      )}

      <NewTaskPanel open={novaAberta} status={novaStatus} onClose={() => setNovaAberta(false)} />
      <TaskPanel taskId={openTask} onClose={() => setOpenTask(null)} />
      <ImportDialog open={importar} onClose={() => setImportar(false)} />
    </>
  );
}

function Cartao({ task, dono, anexos, onOpen }: { task: Task; dono: string; anexos: number; onOpen: () => void }) {
  const late = isLate(task);
  return (
    <article onClick={onOpen}
      className="cursor-pointer rounded-box border border-nc-border bg-white p-4 transition hover:border-nc-primary hover:shadow-md">
      <div className="flex items-start justify-between gap-2">
        <span className="text-sm font-semibold text-nc-primary">#{task.id}</span>
        {task.project && <span className="max-w-[60%] truncate rounded-pill bg-nc-bg px-2.5 py-0.5 text-xs text-nc-muted">{task.project}</span>}
      </div>
      <h4 className="mt-2 text-sm font-medium leading-snug">{task.title}</h4>
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs">
        {(task.startDate || task.dueDate) && (
          <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-pill px-2 py-0.5 font-mono ${
            late ? 'bg-rose-100 text-rose-700' : 'bg-nc-bg text-nc-muted'}`}>
            <Icon name={task.dueDate ? 'clock' : 'start'} className="h-3.5 w-3.5" />
            {task.startDate && task.dueDate ? `${task.startDate} → ${task.dueDate}` : (task.dueDate || task.startDate)}
          </span>
        )}
        {anexos > 0 && (
          <span className="inline-flex items-center gap-1 rounded-pill bg-nc-bg px-2 py-0.5 text-nc-muted">
            <Icon name="clip" className="h-3.5 w-3.5" />{anexos}
          </span>
        )}
        {task.nota !== null && (
          <span className="rounded-pill bg-nc-light px-2 py-0.5 font-semibold text-nc-dark">Nota {task.nota}</span>
        )}
      </div>
      <p className="mt-3 border-t border-nc-border pt-2 text-xs text-nc-muted">{dono}</p>
    </article>
  );
}
