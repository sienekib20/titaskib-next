'use client';

import { useEffect, useState } from 'react';
import { AppShell, type Route } from '@/components/AppShell';
import { FirstPassword } from '@/components/FirstPassword';
import { LoginScreen } from '@/components/LoginScreen';
import { MetricsView } from '@/components/MetricsView';
import { ProfileView } from '@/components/ProfileView';
import { TasksView } from '@/components/TasksView';
import { UsersView } from '@/components/UsersView';
import { useStore } from '@/lib/store';
import { readParam, writeParams } from '@/lib/url';
import { ROLES, canSeeAll } from '@/lib/types';

const ROTAS: Route[] = ['tarefas', 'utilizadores', 'metricas', 'perfil'];
const lerRota = (): Route => {
  const v = readParam('v');
  return v && (ROTAS as string[]).includes(v) ? (v as Route) : 'tarefas';
};

export default function Home() {
  const { ready, current } = useStore();
  const [route, setRoute] = useState<Route>('tarefas');
  const [convite, setConvite] = useState<{ convite: boolean; utilizador: string }>({ convite: false, utilizador: '' });

  useEffect(() => {
    // Link do convite: /?convite=1&u=<utilizador>
    if (readParam('convite')) setConvite({ convite: true, utilizador: readParam('u') ?? '' });

    // Recupera o ecrã da URL e acompanha as setas do browser.
    setRoute(lerRota());
    const aoVoltar = () => setRoute(lerRota());
    window.addEventListener('popstate', aoVoltar);
    return () => window.removeEventListener('popstate', aoVoltar);
  }, []);

  /* Muda de ecrã e deixa-o registado na URL. */
  const irPara = (destino: Route) => {
    setRoute(destino);
    writeParams({ v: destino, t: null, convite: null, u: null });
  };

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <span className="nc-spin h-8 w-8 rounded-full border-2 border-white/30 border-t-white" />
      </div>
    );
  }

  if (!current) return <LoginScreen convite={convite.convite} utilizador={convite.utilizador} />;
  if (current.mustChange) return <FirstPassword />;

  // Ecrãs de administração não existem para os outros perfis.
  const permitida: Route = (route === 'utilizadores' || route === 'metricas') && current.role !== 'admin'
    ? 'tarefas'
    : route;

  const titulos: Record<Route, string> = {
    tarefas: current.role === 'admin'
      ? 'Todas as Tarefas'
      : canSeeAll(current.role) ? 'Tarefas da Equipa' : 'Minhas Tarefas',
    utilizadores: 'Utilizadores',
    metricas: 'Métricas',
    perfil: 'Perfil',
  };

  return (
    <AppShell route={permitida} setRoute={irPara} title={titulos[permitida]}
      subtitle={permitida === 'perfil' ? `${current.username} · ${ROLES[current.role]}` : undefined}>
      {permitida === 'tarefas' && <TasksView />}
      {permitida === 'utilizadores' && current.role === 'admin' && <UsersView />}
      {permitida === 'metricas' && current.role === 'admin' && <MetricsView />}
      {permitida === 'perfil' && <ProfileView />}
    </AppShell>
  );
}
