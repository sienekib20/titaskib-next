'use client';

import { useMemo } from 'react';
import { useStore } from '@/lib/store';
import { isLate } from '@/lib/format';
import type { Status } from '@/lib/types';

export function MetricsView() {
  const { tasks, users } = useStore();

  const dados = useMemo(() => {
    const porEstado = (s: Status) => tasks.filter((t) => t.status === s).length;
    const total = tasks.length;
    const feitas = porEstado('concluido');
    const avaliadas = tasks.filter((t) => t.nota !== null);
    const semana = tasks.filter((t) => Date.parse(t.createdAt.replace(' ', 'T')) >= Date.now() - 7 * 864e5).length;

    const porUtilizador = users.filter((u) => u.active).map((u) => {
      const minhas = tasks.filter((t) => t.userId === u.id);
      const notas = minhas.filter((t) => t.nota !== null);
      return {
        name: u.name, total: minhas.length,
        progresso: minhas.filter((t) => t.status === 'em_progresso').length,
        feitas: minhas.filter((t) => t.status === 'concluido').length,
        atrasadas: minhas.filter(isLate).length,
        media: notas.length ? (notas.reduce((s, t) => s + (t.nota ?? 0), 0) / notas.length).toFixed(1) : null,
      };
    }).sort((a, b) => b.total - a.total);

    const projectos = new Map<string, { total: number; feitas: number }>();
    tasks.forEach((t) => {
      const key = t.project || '(sem projecto)';
      const cur = projectos.get(key) ?? { total: 0, feitas: 0 };
      cur.total++;
      if (t.status === 'concluido') cur.feitas++;
      projectos.set(key, cur);
    });

    return {
      total, feitas, semana,
      pendentes: porEstado('pendente'), progresso: porEstado('em_progresso'),
      atrasadas: tasks.filter(isLate).length,
      taxa: total ? Math.round((feitas * 100) / total) : 0,
      media: avaliadas.length ? (avaliadas.reduce((s, t) => s + (t.nota ?? 0), 0) / avaliadas.length).toFixed(1) : null,
      porUtilizador,
      porProjecto: [...projectos.entries()].map(([project, v]) => ({ project, ...v })).sort((a, b) => b.total - a.total).slice(0, 10),
    };
  }, [tasks, users]);

  const cartoes = [
    ['Total de tarefas', dados.total, 'text-nc-text'],
    ['Pendentes', dados.pendentes, 'text-nc-muted'],
    ['Em progresso', dados.progresso, 'text-amber-600'],
    ['Concluídas', dados.feitas, 'text-emerald-600'],
    ['Atrasadas', dados.atrasadas, 'text-rose-600'],
  ] as const;

  return (
    <>
      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {cartoes.map(([label, valor, cor]) => (
          <div key={label} className="rounded-box border border-nc-border p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-nc-muted">{label}</p>
            <p className={`mt-1 text-2xl font-semibold ${cor}`}>{valor}</p>
          </div>
        ))}
      </div>

      <div className="mb-5 grid gap-4 lg:grid-cols-3">
        <div className="rounded-box border border-nc-border p-5 lg:col-span-2">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="font-medium">Taxa de conclusão</span>
            <span className="font-semibold">{dados.taxa}%</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-pill bg-nc-bg">
            <div className="h-full rounded-pill bg-nc-primary transition-all duration-500" style={{ width: `${dados.taxa}%` }} />
          </div>
          <p className="mt-3 text-xs text-nc-muted">{dados.semana} tarefa(s) registada(s) nos últimos 7 dias.</p>
        </div>
        <div className="rounded-box border border-nc-border p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-nc-muted">Nota média</p>
          <p className="mt-1 text-2xl font-semibold text-nc-dark">
            {dados.media ?? '—'}<span className="text-base font-normal text-nc-muted">/20</span>
          </p>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="overflow-x-auto rounded-box border border-nc-border">
          <h3 className="border-b border-nc-border px-4 py-3 text-sm font-semibold">Por colaborador</h3>
          <table className="min-w-full text-sm">
            <thead className="bg-nc-bg text-xs uppercase tracking-wide text-nc-muted">
              <tr>{['Colaborador', 'Total', 'Em prog.', 'Concl.', 'Atras.', 'Nota'].map((h) => (
                <th key={h} className="px-4 py-2.5 text-left font-medium">{h}</th>))}
              </tr>
            </thead>
            <tbody className="divide-y divide-nc-border">
              {dados.porUtilizador.map((r) => (
                <tr key={r.name}>
                  <td className="px-4 py-2.5 font-medium">{r.name}</td>
                  <td className="px-4 py-2.5 text-nc-muted">{r.total}</td>
                  <td className="px-4 py-2.5 text-amber-600">{r.progresso}</td>
                  <td className="px-4 py-2.5 text-emerald-600">{r.feitas}</td>
                  <td className="px-4 py-2.5 text-rose-600">{r.atrasadas}</td>
                  <td className="px-4 py-2.5 text-nc-muted">{r.media ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="overflow-x-auto rounded-box border border-nc-border">
          <h3 className="border-b border-nc-border px-4 py-3 text-sm font-semibold">Por projecto</h3>
          <table className="min-w-full text-sm">
            <thead className="bg-nc-bg text-xs uppercase tracking-wide text-nc-muted">
              <tr>{['Projecto', 'Total', 'Concluídas'].map((h) => (
                <th key={h} className="px-4 py-2.5 text-left font-medium">{h}</th>))}
              </tr>
            </thead>
            <tbody className="divide-y divide-nc-border">
              {dados.porProjecto.map((r) => (
                <tr key={r.project}>
                  <td className="px-4 py-2.5">{r.project}</td>
                  <td className="px-4 py-2.5 text-nc-muted">{r.total}</td>
                  <td className="px-4 py-2.5 text-emerald-600">{r.feitas}</td>
                </tr>
              ))}
              {!dados.porProjecto.length && (
                <tr><td colSpan={3} className="px-4 py-10 text-center text-nc-muted">Ainda sem dados.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
