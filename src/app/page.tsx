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
import { ROLES, canSeeAll } from '@/lib/types';

export default function Home() {
  const { ready, current } = useStore();
  const [route, setRoute] = useState<Route>('tarefas');
  const [convite, setConvite] = useState<{ convite: boolean; utilizador: string }>({ convite: false, utilizador: '' });

  // Link do convite: /?convite=1&u=<utilizador>
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('convite')) {
      setConvite({ convite: true, utilizador: params.get('u') ?? '' });
    }
  }, []);

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <span className="nc-spin h-8 w-8 rounded-full border-2 border-white/30 border-t-white" />
      </div>
    );
  }

  if (!current) return <LoginScreen convite={convite.convite} utilizador={convite.utilizador} />;
  if (current.mustChange) return <FirstPassword />;

  const titulos: Record<Route, string> = {
    tarefas: current.role === 'admin'
      ? 'Todas as Tarefas'
      : canSeeAll(current.role) ? 'Tarefas da Equipa' : 'Minhas Tarefas',
    utilizadores: 'Utilizadores',
    metricas: 'Métricas',
    perfil: 'Perfil',
  };

  return (
    <AppShell route={route} setRoute={setRoute} title={titulos[route]}
      subtitle={route === 'perfil' ? `${current.username} · ${ROLES[current.role]}` : undefined}>
      {route === 'tarefas' && <TasksView />}
      {route === 'utilizadores' && current.role === 'admin' && <UsersView />}
      {route === 'metricas' && current.role === 'admin' && <MetricsView />}
      {route === 'perfil' && <ProfileView />}
    </AppShell>
  );
}
