'use client';

import { useState } from 'react';
import { Icon } from './Icons';
import { Check, Switch } from './Form';
import { useConfirm } from './Confirm';
import { useStore } from '@/lib/store';
import { randomPassword } from '@/lib/crypto';
import { initials } from '@/lib/format';
import { ROLES, type Role, type User } from '@/lib/types';

const VAZIO = { id: 0, name: '', username: '', email: '', role: 'colaborador' as Role, active: true, password: '', invite: true };

export function UsersView() {
  const { users, tasks, saveUser, inviteUser, notify } = useStore();
  const confirmar = useConfirm();
  const [form, setForm] = useState(VAZIO);
  const [busy, setBusy] = useState(false);
  const [verSenha, setVerSenha] = useState(false);

  const gerarSenha = () => {
    const nova = randomPassword(12);
    setForm((f) => ({ ...f, password: nova }));
    setVerSenha(true);
    navigator.clipboard?.writeText(nova).then(
      () => notify('ok', 'Palavra-passe gerada e copiada.'),
      () => notify('ok', `Palavra-passe gerada: ${nova}`),
    );
  };

  const editar = (u: User) => setForm({
    id: u.id, name: u.name, username: u.username, email: u.email,
    role: u.role, active: u.active, password: '', invite: false,
  });

  const submeter = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const res = await saveUser({
      id: form.id || undefined, name: form.name, username: form.username, email: form.email,
      role: form.role, active: form.active,
      password: form.password || undefined, invite: form.invite,
    });
    setBusy(false);
    if (res.ok) { setForm(VAZIO); setVerSenha(false); }
  };

  return (
    <div className="grid gap-5 xl:grid-cols-3">
      <div className="overflow-x-auto rounded-box border border-nc-border xl:col-span-2">
        <table className="min-w-full text-sm">
          <thead className="bg-nc-bg text-xs uppercase tracking-wide text-nc-muted">
            <tr>
              <th className="px-4 py-3 text-left font-medium">Nome</th>
              <th className="px-4 py-3 text-left font-medium">Acesso</th>
              <th className="px-4 py-3 text-left font-medium">Email</th>
              <th className="px-4 py-3 text-left font-medium">Tarefas</th>
              <th className="px-4 py-3 text-left font-medium">Estado</th>
              <th className="px-4 py-3 text-right font-medium">Convite</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-nc-border">
            {users.map((u) => {
              const total = tasks.filter((t) => t.userId === u.id).length;
              const feitas = tasks.filter((t) => t.userId === u.id && t.status === 'concluido').length;
              return (
                <tr key={u.id} className="hover:bg-nc-light/40">
                  <td className="cursor-pointer px-4 py-3" onClick={() => editar(u)}>
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-nc-light text-xs font-bold text-nc-dark">
                        {initials(u.name)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-medium">{u.name}</p>
                        <p className="text-xs text-nc-muted">
                          {ROLES[u.role]}{u.mustChange ? ' · senha por definir' : ''}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-nc-muted">{u.username}</td>
                  <td className="px-4 py-3 text-nc-muted">{u.email || '—'}</td>
                  <td className="px-4 py-3 text-nc-muted">{feitas}/{total}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-pill px-2.5 py-1 text-xs ${
                      u.active ? 'bg-emerald-100 text-emerald-800' : 'bg-nc-bg text-nc-muted'}`}>
                      {u.active ? 'Activo' : 'Inactivo'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={async () => {
                      const ok = await confirmar({
                        titulo: u.invitedAt ? 'Reenviar convite' : 'Enviar convite',
                        mensagem: `Vai ser gerada uma nova palavra-passe temporária para ${u.name}`
                          + `${u.email ? ` e enviada para ${u.email}` : ''}. A anterior deixa de funcionar.`,
                        confirmar: u.invitedAt ? 'Reenviar' : 'Convidar',
                      });
                      if (ok) inviteUser(u.id);
                    }}
                      title={u.invitedAt ? `Último convite: ${u.invitedAt}` : 'Ainda sem convite enviado'}
                      className="inline-flex items-center gap-1.5 rounded-pill bg-nc-bg px-3 py-1.5 text-xs font-medium hover:bg-nc-border">
                      <Icon name="mail" className="h-4 w-4 text-nc-muted" />{u.invitedAt ? 'Reenviar' : 'Convidar'}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="border-t border-nc-border px-4 py-3 text-xs text-nc-muted">Clique no nome para editar.</p>
      </div>

      <form onSubmit={submeter} className="space-y-3 self-start rounded-box border border-nc-border p-5">
        <h3 className="text-sm font-semibold">{form.id ? `Editar ${form.name}` : 'Novo utilizador'}</h3>

        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-nc-muted">Nome completo</span>
          <input value={form.name} required onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="nc-input w-full px-3 py-2 text-sm" />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-nc-muted">Utilizador de acesso</span>
          <input value={form.username} required onChange={(e) => setForm({ ...form, username: e.target.value })}
            className="nc-input w-full px-3 py-2 text-sm" />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-nc-muted">Email</span>
          <input type="email" value={form.email} placeholder="nome@dominio.ao"
            onChange={(e) => setForm({ ...form, email: e.target.value })} className="nc-input w-full px-3 py-2 text-sm" />
        </label>
        <div>
          <span className="mb-1.5 block text-xs font-medium text-nc-muted">Palavra-passe temporária</span>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <input type={verSenha ? 'text' : 'password'} value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="deixe vazio para gerar"
                className="nc-input w-full px-3 py-2 pr-10 text-sm" />
              <button type="button" onClick={() => setVerSenha((v) => !v)}
                aria-label="Mostrar ou ocultar" tabIndex={-1}
                className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-nc-muted transition hover:bg-nc-bg">
                <Icon name={verSenha ? 'eyeOff' : 'eye'} className="h-4 w-4" />
              </button>
            </div>
            <button type="button" onClick={gerarSenha} title="Gerar e copiar"
              className="flex items-center gap-1.5 rounded-nc bg-nc-bg px-3 text-sm font-medium transition hover:bg-nc-border">
              <Icon name="refresh" className="h-4 w-4 text-nc-muted" /> Gerar
            </button>
          </div>
          <span className="mt-1 block text-xs text-nc-muted">Vazio gera uma automaticamente. É sempre trocada no 1.º acesso.</span>
        </div>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-nc-muted">Perfil</span>
          <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}
            className="nc-input w-full px-3 py-2 text-sm">
            {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <span className="mt-1 block text-xs text-nc-muted">
            Chefe de Departamento e Tester vêem as tarefas da equipa e avaliam;
            só o Administrador exporta relatórios.
          </span>
        </label>

        <div className="space-y-3 rounded-nc bg-nc-bg/60 p-3">
          <Switch checked={form.active} onChange={(v) => setForm({ ...form, active: v })}
            label="Conta activa" hint={form.active ? 'Pode entrar na plataforma' : 'Acesso suspenso'} />
          {!form.id && (
            <Check checked={form.invite} onChange={(v) => setForm({ ...form, invite: v })}
              label="Enviar convite por email"
              hint="Precisa de email preenchido e de envio configurado no servidor." />
          )}
        </div>

        <div className="flex gap-2 pt-1">
          <button disabled={busy} className="flex-1 rounded-pill bg-nc-primary px-4 py-2 text-sm font-semibold text-white hover:bg-nc-dark disabled:opacity-60">
            Guardar
          </button>
          <button type="button" onClick={() => { setForm(VAZIO); setVerSenha(false); }}
            className="rounded-pill bg-nc-bg px-4 py-2 text-sm font-medium hover:bg-nc-border">
            Limpar
          </button>
        </div>
      </form>
    </div>
  );
}
