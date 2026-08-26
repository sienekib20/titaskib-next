'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Icon } from './Icons';
import { useStore } from '@/lib/store';
import { initials } from '@/lib/format';
import { ROLES, canSeeAll } from '@/lib/types';

export type Route = 'tarefas' | 'utilizadores' | 'metricas' | 'perfil';

export function AppShell({ route, setRoute, title, subtitle, actions, children }: {
  route: Route; setRoute: (r: Route) => void;
  title: string; subtitle?: string; actions?: ReactNode; children: ReactNode;
}) {
  const { current, users, tasks, logout, flashes, dismiss } = useStore();
  const [navOpen, setNavOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => { document.body.classList.remove('plain'); }, []);

  if (!current) return null;
  const admin = current.role === 'admin';

  const items: { key: Route; label: string; icon: string; count?: number }[] = admin
    ? [
        { key: 'tarefas', label: 'Todas as Tarefas', icon: 'tasks', count: tasks.length },
        { key: 'utilizadores', label: 'Utilizadores', icon: 'users', count: users.filter((u) => u.active).length },
        { key: 'metricas', label: 'Métricas', icon: 'chart' },
        { key: 'perfil', label: 'Perfil', icon: 'account' },
      ]
    : canSeeAll(current.role)
      ? [
          { key: 'tarefas', label: 'Tarefas da Equipa', icon: 'tasks', count: tasks.length },
          { key: 'perfil', label: 'Perfil', icon: 'account' },
        ]
      : [
          { key: 'tarefas', label: 'Minhas Tarefas', icon: 'tasks', count: tasks.filter((t) => t.userId === current.id).length },
          { key: 'perfil', label: 'Perfil', icon: 'account' },
        ];

  return (
    <>
      <header className="sticky top-0 z-40 flex h-12 items-center gap-1 px-2 text-white">
        <button onClick={() => setRoute('tarefas')} className="flex items-center gap-2 rounded-pill px-2 py-1 hover:bg-white/10">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-sm font-bold">T</span>
          <span className="hidden text-[15px] font-semibold sm:block">Titaskib</span>
        </button>

        <nav className="ml-2 flex items-center gap-1">
          {items.filter((i) => i.key !== 'perfil').map((item) => (
            <button key={item.key} onClick={() => setRoute(item.key)} title={item.label}
              className={`flex h-9 w-9 items-center justify-center rounded-full transition ${
                route === item.key ? 'bg-white/25' : 'hover:bg-white/15'}`}>
              <Icon name={item.icon} className="h-[22px] w-[22px]" />
            </button>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1">
          <span className="hidden text-xs text-white/80 md:block">{current.name}</span>
          <div className="relative">
            <button onClick={() => setMenuOpen((v) => !v)}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-xs font-bold hover:bg-white/30">
              {initials(current.name)}
            </button>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-0" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 z-10 mt-2 w-56 rounded-box bg-white py-2 text-nc-text shadow-2xl">
                  <div className="border-b border-nc-border px-4 pb-2">
                    <p className="truncate text-sm font-semibold">{current.name}</p>
                    <p className="truncate text-xs text-nc-muted">{ROLES[current.role]}</p>
                  </div>
                  <button onClick={() => { setRoute('perfil'); setMenuOpen(false); }}
                    className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-nc-bg">
                    <Icon name="account" className="h-5 w-5 text-nc-muted" /> Perfil
                  </button>
                  <button onClick={logout} className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-nc-bg">
                    <Icon name="logout" className="h-5 w-5 text-nc-muted" /> Terminar sessão
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      <div className="mx-1 mb-1 flex overflow-hidden rounded-box bg-white" style={{ height: 'calc(100vh - 3.25rem)' }}>
        <aside className={`${navOpen ? 'flex' : 'hidden'} w-[280px] shrink-0 flex-col overflow-y-auto border-r border-nc-border p-2 lg:flex`}>
          <p className="px-4 pb-1 pt-3 text-xs font-semibold uppercase tracking-wide text-nc-muted">Pessoal</p>
          {items.map((item) => {
            const active = route === item.key;
            return (
              <button key={item.key} onClick={() => { setRoute(item.key); setNavOpen(false); }}
                className={`mb-0.5 flex items-center gap-3 rounded-pill px-4 py-2.5 text-sm transition ${
                  active ? 'bg-nc-light font-semibold text-nc-dark' : 'text-nc-text hover:bg-nc-bg'}`}>
                <Icon name={item.icon} className={`h-5 w-5 ${active ? 'text-nc-primary' : 'text-nc-muted'}`} />
                <span className="flex-1 truncate text-left">{item.label}</span>
                {item.count !== undefined && <span className="text-xs text-nc-muted">{item.count}</span>}
              </button>
            );
          })}
          <div className="mt-auto flex items-center gap-1.5 px-4 py-3 text-[11px] text-nc-muted">
            <Icon name="database" className="h-3.5 w-3.5" /> Dados guardados neste browser
          </div>
        </aside>

        <main className="flex min-w-0 flex-1 flex-col overflow-y-auto">
          <div className="sticky top-0 z-20 border-b border-nc-border bg-white/95 px-4 py-3 backdrop-blur sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <button onClick={() => setNavOpen((v) => !v)}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-nc-muted hover:bg-nc-bg lg:hidden">
                  <Icon name="menu" />
                </button>
                <h1 className="truncate text-xl font-semibold leading-tight">
                  {title}
                  {subtitle && <span className="ml-1 text-sm font-normal text-nc-muted">{subtitle}</span>}
                </h1>
              </div>
              <div className="flex flex-wrap items-center gap-2">{actions}</div>
            </div>
          </div>

          <div className="flex-1 px-4 py-5 sm:px-6">
            {flashes.map((f) => (
              <div key={f.id} onClick={() => dismiss(f.id)}
                className={`mb-3 flex cursor-pointer items-start gap-2 rounded-nc px-4 py-3 text-sm ${
                  f.type === 'ok' ? 'bg-emerald-50 text-emerald-900' : 'bg-rose-50 text-rose-900'}`}>
                <Icon name={f.type === 'ok' ? 'check' : 'close'} className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{f.message}</span>
              </div>
            ))}
            {children}
          </div>
        </main>
      </div>
    </>
  );
}
