'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Toaster, toast } from 'sonner';
import { hashPassword, randomPassword, verifyPassword } from './crypto';
import * as db from './db';
import { nowStamp } from './format';
import { sanitizeHtml } from './sanitize';
import {
  ALLOWED_UPLOADS, MAX_UPLOAD, ROLES, canEvaluate,
  type Evidence, type HistoryEntry, type Role, type Status, type Task, type User,
} from './types';

const SESSION_KEY = 'titaskib.session';

export interface Flash { id: number; type: 'ok' | 'error'; message: string }

interface StoreValue {
  ready: boolean;
  users: User[];
  tasks: Task[];
  history: HistoryEntry[];
  evidence: Evidence[];
  current: User | null;
  flashes: Flash[];
  notify: (type: Flash['type'], message: string, copiar?: string) => void;
  dismiss: (id: number) => void;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
  setFirstPassword: (novo: string, repetir: string) => Promise<boolean>;
  changePassword: (actual: string, novo: string) => Promise<boolean>;
  createTask: (input: NewTaskInput) => Promise<Task | null>;
  updateTask: (id: number, patch: Partial<Task>) => Promise<void>;
  setStatus: (id: number, status: Status, note: string) => Promise<void>;
  deleteTask: (id: number) => Promise<void>;
  evaluateTask: (id: number, nota: number | null, parecer: string) => Promise<void>;
  canWrite: (task: Task) => boolean;
  addEvidence: (taskId: number, input: NewEvidenceInput) => Promise<void>;
  deleteEvidence: (id: number) => Promise<void>;
  saveUser: (input: SaveUserInput) => Promise<{ ok: boolean; tempPassword?: string }>;
  inviteUser: (userId: number) => Promise<void>;
  importTasks: (rows: Record<string, string>[]) => Promise<void>;
  restore: (payload: unknown) => Promise<void>;
  snapshot: () => Promise<db.Snapshot>;
}

export interface NewTaskInput {
  title: string; project: string; description: string; status: Status;
  startDate: string | null; dueDate: string | null; userId?: number;
  evidence?: string; files?: File[];
}

export interface NewEvidenceInput {
  kind: Evidence['kind']; content?: string; label?: string; file?: File;
}

export interface SaveUserInput {
  id?: number; name: string; username: string; email: string;
  role: Role; active: boolean; password?: string; invite?: boolean;
}

const StoreContext = createContext<StoreValue | null>(null);

export function useStore(): StoreValue {
  const value = useContext(StoreContext);
  if (!value) throw new Error('useStore fora do StoreProvider');
  return value;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [evidence, setEvidence] = useState<Evidence[]>([]);
  const [currentId, setCurrentId] = useState<number | null>(null);
  const [flashes, setFlashes] = useState<Flash[]>([]);

  /* Mensagens ao utilizador via sonner (toasts), com cópia rápida quando útil. */
  const notify = useCallback((type: Flash['type'], message: string, copiar?: string) => {
    const opcoes = copiar
      ? {
          duration: 20000,
          action: {
            label: 'Copiar',
            onClick: () => { navigator.clipboard?.writeText(copiar); toast.success('Copiado.'); },
          },
        }
      : { duration: type === 'ok' ? 4000 : 9000 };
    if (type === 'ok') toast.success(message, opcoes);
    else toast.error(message, opcoes);
  }, []);

  const dismiss = useCallback((id: number) => setFlashes((l) => l.filter((f) => f.id !== id)), []);

  const refresh = useCallback(async () => {
    const snap = await db.loadAll();
    setUsers(snap.users);
    setTasks(snap.tasks);
    setHistory(snap.history);
    setEvidence(snap.evidence);
    return snap;
  }, []);

  /* Arranque: cria o administrador inicial se a base estiver vazia. */
  useEffect(() => {
    (async () => {
      const snap = await db.loadAll();
      if (!snap.users.length) {
        const admin: Omit<User, 'id'> = {
          username: 'admin', name: 'Administrador', email: '', role: 'admin',
          active: true, mustChange: true, createdAt: nowStamp(),
          passwordHash: await hashPassword('admin123'),
        };
        await db.insert<User>('users', admin);
      }
      await refresh();
      const saved = Number(localStorage.getItem(SESSION_KEY) ?? 0);
      if (saved) setCurrentId(saved);
      setReady(true);
    })();
  }, [refresh]);

  const current = useMemo(
    () => users.find((u) => u.id === currentId && u.active) ?? null,
    [users, currentId],
  );

  const logHistory = useCallback(async (entry: Omit<HistoryEntry, 'id'>) => {
    await db.insert<HistoryEntry>('history', entry);
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    const user = users.find((u) => u.username.toLowerCase() === username.trim().toLowerCase() && u.active);
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      notify('error', 'Credenciais inválidas.');
      return false;
    }
    const updated: User = { ...user, lastLoginAt: nowStamp() };
    await db.put('users', updated);
    localStorage.setItem(SESSION_KEY, String(user.id));
    setCurrentId(user.id);
    await refresh();
    return true;
  }, [users, notify, refresh]);

  const logout = useCallback(() => {
    localStorage.removeItem(SESSION_KEY);
    setCurrentId(null);
  }, []);

  const setFirstPassword = useCallback(async (novo: string, repetir: string) => {
    if (!current) return false;
    if (novo.length < 8) { notify('error', 'A palavra-passe deve ter pelo menos 8 caracteres.'); return false; }
    if (novo !== repetir) { notify('error', 'As palavras-passe não coincidem.'); return false; }
    if (await verifyPassword(novo, current.passwordHash)) {
      notify('error', 'Escolha uma palavra-passe diferente da temporária.');
      return false;
    }
    await db.put('users', { ...current, passwordHash: await hashPassword(novo), mustChange: false });
    await refresh();
    notify('ok', 'Palavra-passe definida. Bem-vindo ao Titaskib.');
    return true;
  }, [current, notify, refresh]);

  const changePassword = useCallback(async (actual: string, novo: string) => {
    if (!current) return false;
    if (!(await verifyPassword(actual, current.passwordHash))) {
      notify('error', 'Palavra-passe actual incorrecta.');
      return false;
    }
    if (novo.length < 8) { notify('error', 'A nova palavra-passe deve ter pelo menos 8 caracteres.'); return false; }
    await db.put('users', { ...current, passwordHash: await hashPassword(novo), mustChange: false });
    await refresh();
    notify('ok', 'Palavra-passe alterada.');
    return true;
  }, [current, notify, refresh]);

  const storeFile = useCallback(async (taskId: number, file: File) => {
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (!(ext in ALLOWED_UPLOADS)) {
      notify('error', `Tipo de ficheiro não permitido (${ext}). Aceites: ${Object.keys(ALLOWED_UPLOADS).join(', ')}.`);
      return false;
    }
    if (file.size > MAX_UPLOAD) { notify('error', 'Ficheiro demasiado grande (máx. 20 MB).'); return false; }

    await db.insert<Evidence>('evidence', {
      taskId, userId: current?.id ?? null, kind: 'ficheiro', label: '', content: '',
      fileName: file.name.slice(0, 180), fileSize: file.size,
      mime: file.type || ALLOWED_UPLOADS[ext], blob: file, createdAt: nowStamp(),
    });
    await logHistory({
      taskId, userId: current?.id ?? null, action: 'evidencia',
      note: `Ficheiro anexado: ${file.name}`, createdAt: nowStamp(),
    });
    return true;
  }, [current, notify, logHistory]);

  const createTask = useCallback(async (input: NewTaskInput) => {
    if (!current) return null;
    if (!input.title.trim()) { notify('error', 'A designação da tarefa é obrigatória.'); return null; }
    if (input.startDate && input.dueDate && input.startDate > input.dueDate) {
      notify('error', 'A data de início não pode ser posterior ao prazo.');
      return null;
    }

    const ownerId = current.role === 'admin' && input.userId ? input.userId : current.id;
    const task = await db.insert<Task>('tasks', {
      userId: ownerId, title: input.title.trim(), project: input.project.trim(),
      description: sanitizeHtml(input.description), status: input.status,
      startDate: input.startDate, dueDate: input.dueDate, nota: null,
      createdBy: current.id, createdAt: nowStamp(), updatedAt: nowStamp(),
    });

    await logHistory({
      taskId: task.id, userId: current.id, action: 'criada',
      toStatus: input.status, note: 'Tarefa registada', createdAt: nowStamp(),
    });

    const link = input.evidence?.trim();
    if (link) {
      await db.insert<Evidence>('evidence', {
        taskId: task.id, userId: current.id,
        kind: /^https?:\/\//i.test(link) ? 'link' : 'texto',
        label: '', content: link, createdAt: nowStamp(),
      });
    }
    for (const file of input.files ?? []) await storeFile(task.id, file);

    await refresh();
    notify('ok', `Tarefa #${task.id} criada.`);
    return task;
  }, [current, notify, refresh, logHistory, storeFile]);

  /** Editar, mudar estado ou anexar: só o dono da tarefa ou o administrador. */
  const canWrite = useCallback(
    (task: Task) => !!current && (current.role === 'admin' || task.userId === current.id),
    [current],
  );

  const evaluateTask = useCallback(async (id: number, nota: number | null, parecer: string) => {
    const task = tasks.find((t) => t.id === id);
    if (!task || !current) return;
    if (!canEvaluate(current.role)) {
      notify('error', 'Só o administrador, o chefe de departamento ou o tester podem avaliar.');
      return;
    }
    const limitada = nota === null ? null : Math.max(0, Math.min(20, Math.round(nota)));
    await db.put('tasks', { ...task, nota: limitada, updatedAt: nowStamp() });
    await logHistory({
      taskId: id, userId: current.id, action: 'avaliada',
      note: `Avaliação (${ROLES[current.role]}): nota ${limitada ?? '—'}${parecer ? ` — ${parecer}` : ''}`,
      createdAt: nowStamp(),
    });
    await refresh();
    notify('ok', `Tarefa #${id} avaliada.`);
  }, [tasks, current, notify, refresh, logHistory]);

  const updateTask = useCallback(async (id: number, patch: Partial<Task>) => {
    const task = tasks.find((t) => t.id === id);
    if (!task || !current) return;
    if (!canWrite(task)) {
      notify('error', 'Esta tarefa pertence a outro colaborador. Pode avaliá-la, mas não editá-la.');
      return;
    }
    const startDate = patch.startDate ?? task.startDate;
    const dueDate = patch.dueDate ?? task.dueDate;
    if (startDate && dueDate && startDate > dueDate) {
      notify('error', 'A data de início não pode ser posterior ao prazo.');
      return;
    }

    const next: Task = {
      ...task, ...patch,
      description: patch.description !== undefined ? sanitizeHtml(patch.description) : task.description,
      nota: task.nota,                       // a nota só muda em evaluateTask
      updatedAt: nowStamp(),
    };
    await db.put('tasks', next);
    await logHistory({
      taskId: id, userId: current.id, action: 'editada',
      note: 'Detalhes actualizados', createdAt: nowStamp(),
    });
    await refresh();
    notify('ok', `Tarefa #${id} actualizada.`);
  }, [tasks, current, notify, refresh, logHistory, canWrite]);

  const setStatus = useCallback(async (id: number, status: Status, note: string) => {
    const task = tasks.find((t) => t.id === id);
    if (!task || !current || task.status === status) return;
    if (!canWrite(task)) {
      notify('error', 'Só o dono da tarefa (ou o administrador) muda o estado.');
      return;
    }
    await db.put('tasks', { ...task, status, updatedAt: nowStamp() });
    await logHistory({
      taskId: id, userId: current.id, action: 'estado',
      fromStatus: task.status, toStatus: status, note, createdAt: nowStamp(),
    });
    await refresh();
    notify('ok', `Estado da tarefa #${id} actualizado.`);
  }, [tasks, current, notify, refresh, logHistory, canWrite]);

  const deleteTask = useCallback(async (id: number) => {
    for (const item of evidence.filter((e) => e.taskId === id)) await db.remove('evidence', item.id);
    for (const item of history.filter((h) => h.taskId === id)) await db.remove('history', item.id);
    await db.remove('tasks', id);
    await refresh();
    notify('ok', `Tarefa #${id} eliminada.`);
  }, [evidence, history, refresh, notify]);

  const addEvidence = useCallback(async (taskId: number, input: NewEvidenceInput) => {
    const alvo = tasks.find((t) => t.id === taskId);
    if (alvo && !canWrite(alvo)) {
      notify('error', 'Só o dono da tarefa (ou o administrador) anexa evidências.');
      return;
    }
    if (input.kind === 'ficheiro') {
      if (!input.file) { notify('error', 'Seleccione um ficheiro.'); return; }
      if (!(await storeFile(taskId, input.file))) return;
    } else {
      const content = (input.content ?? '').trim();
      if (!content) { notify('error', 'Indique o conteúdo da evidência.'); return; }
      if (input.kind === 'link' && !/^https?:\/\//i.test(content)) {
        notify('error', 'Os links devem começar por http:// ou https://');
        return;
      }
      await db.insert<Evidence>('evidence', {
        taskId, userId: current?.id ?? null, kind: input.kind,
        label: input.label ?? '', content, createdAt: nowStamp(),
      });
      await logHistory({
        taskId, userId: current?.id ?? null, action: 'evidencia',
        note: 'Evidência anexada', createdAt: nowStamp(),
      });
    }

    const task = tasks.find((t) => t.id === taskId);
    if (task) await db.put('tasks', { ...task, updatedAt: nowStamp() });
    await refresh();
    notify('ok', `Evidência anexada à tarefa #${taskId}.`);
  }, [current, tasks, notify, refresh, logHistory, storeFile, canWrite]);

  const deleteEvidence = useCallback(async (id: number) => {
    const item = evidence.find((e) => e.id === id);
    if (!item) return;
    await db.remove('evidence', id);
    await logHistory({
      taskId: item.taskId, userId: current?.id ?? null, action: 'evidencia',
      note: `Evidência removida${item.fileName ? `: ${item.fileName}` : ''}`, createdAt: nowStamp(),
    });
    await refresh();
    notify('ok', 'Evidência removida.');
  }, [evidence, current, refresh, notify, logHistory]);

  const saveUser = useCallback(async (input: SaveUserInput) => {
    const username = input.username.trim();
    const name = input.name.trim();
    if (!username || !name) { notify('error', 'Nome e utilizador são obrigatórios.'); return { ok: false }; }

    const duplicate = users.find((u) => u.username.toLowerCase() === username.toLowerCase() && u.id !== input.id);
    if (duplicate) { notify('error', 'Já existe um utilizador com esse nome de acesso.'); return { ok: false }; }

    if (input.id) {
      const existing = users.find((u) => u.id === input.id);
      if (!existing) return { ok: false };
      const patch: User = { ...existing, username, name, email: input.email.trim(), role: input.role, active: input.active };
      if (input.password) {
        patch.passwordHash = await hashPassword(input.password);
        patch.mustChange = true;
      }
      await db.put('users', patch);
      await refresh();
      notify('ok', 'Utilizador actualizado.');
      return { ok: true };
    }

    const tempPassword = input.password?.trim() || randomPassword();
    if (tempPassword.length < 8) { notify('error', 'A palavra-passe deve ter pelo menos 8 caracteres.'); return { ok: false }; }

    const created = await db.insert<User>('users', {
      username, name, email: input.email.trim(), role: input.role, active: input.active,
      mustChange: true, passwordHash: await hashPassword(tempPassword), createdAt: nowStamp(),
    });
    await refresh();
    notify('ok', `Utilizador criado. Palavra-passe temporária: ${tempPassword}`);

    if (input.invite && input.email.trim()) {
      await sendInvite(created, tempPassword, notify);
      await db.put('users', { ...created, invitedAt: nowStamp() });
      await refresh();
    }
    return { ok: true, tempPassword };
  }, [users, notify, refresh]);

  const inviteUser = useCallback(async (userId: number) => {
    const user = users.find((u) => u.id === userId);
    if (!user) return;
    if (!user.email.trim()) { notify('error', `Defina primeiro o email de ${user.name}.`); return; }

    const tempPassword = randomPassword();
    const updated: User = { ...user, passwordHash: await hashPassword(tempPassword), mustChange: true, invitedAt: nowStamp() };
    await db.put('users', updated);
    await refresh();
    await sendInvite(updated, tempPassword, notify);
  }, [users, notify, refresh]);

  const importTasks = useCallback(async (rows: Record<string, string>[]) => {
    if (!current) return;
    let criadas = 0;
    const mapa: Record<string, Status> = {
      pendente: 'pendente', 'em progresso': 'em_progresso', em_progresso: 'em_progresso',
      'em execução': 'em_progresso', concluido: 'concluido', 'concluído': 'concluido',
    };

    for (const row of rows) {
      const title = (row.assunto || row.titulo || row['título'] || '').trim();
      if (!title) continue;
      const owner = users.find(
        (u) => u.username.toLowerCase() === (row.colaborador ?? '').toLowerCase()
          || u.name.toLowerCase() === (row.colaborador ?? '').toLowerCase(),
      );
      const task = await db.insert<Task>('tasks', {
        userId: owner?.id ?? current.id, title,
        project: (row.projecto || row.projeto || '').trim(),
        description: (row.descricao || row['descrição'] || '').trim(),
        status: mapa[(row.estado ?? '').toLowerCase()] ?? 'pendente',
        startDate: row.inicio || row['início'] || null,
        dueDate: row.prazo || null, nota: null,
        createdBy: current.id, createdAt: nowStamp(), updatedAt: nowStamp(),
      });
      await logHistory({
        taskId: task.id, userId: current.id, action: 'criada',
        note: 'Importada de CSV', createdAt: nowStamp(),
      });
      criadas++;
    }
    await refresh();
    notify('ok', `${criadas} tarefa(s) importada(s).`);
  }, [current, users, refresh, notify, logHistory]);

  const restore = useCallback(async (payload: unknown) => {
    const data = payload as Partial<db.Snapshot>;
    if (!data || !Array.isArray(data.users)) { notify('error', 'Ficheiro de cópia inválido.'); return; }
    await db.wipe();
    for (const user of data.users) await db.put('users', user);
    for (const task of data.tasks ?? []) await db.put('tasks', task);
    for (const entry of data.history ?? []) await db.put('history', entry);
    for (const item of data.evidence ?? []) await db.put('evidence', item);
    await refresh();
    notify('ok', 'Cópia de segurança restaurada.');
  }, [refresh, notify]);

  const snapshot = useCallback(() => db.loadAll(), []);

  const value: StoreValue = {
    ready, users, tasks, history, evidence, current, flashes, notify, dismiss,
    login, logout, setFirstPassword, changePassword,
    createTask, updateTask, setStatus, deleteTask, evaluateTask, canWrite,
    addEvidence, deleteEvidence, saveUser, inviteUser, importTasks, restore, snapshot,
  };

  return (
    <StoreContext.Provider value={value}>
      {children}
      <Toaster position="top-center" richColors closeButton
        toastOptions={{ style: { fontFamily: 'var(--font-mona), system-ui, sans-serif' } }} />
    </StoreContext.Provider>
  );
}

/** Envia o convite pela rota serverless (Resend). Sem chave, explica o que falta. */
async function sendInvite(
  user: User,
  password: string,
  notify: (t: Flash['type'], m: string, copiar?: string) => void,
) {
  const manual = (motivo: string, link?: string) => {
    const url = link ?? `${window.location.origin}/?convite=1&u=${encodeURIComponent(user.username)}`;
    // Sem email, entrega-se o convite à mão: um clique copia tudo o que o colega precisa.
    notify(
      'error',
      `${motivo} Entregue o convite manualmente — o botão copia o link e a palavra-passe.`,
      `${url}\nUtilizador: ${user.username}\nPalavra-passe temporária: ${password}`,
    );
  };

  try {
    const res = await fetch('/api/invite', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: user.email, name: user.name, username: user.username,
        password, origin: window.location.origin,
      }),
    });
    const body = (await res.json()) as { ok?: boolean; message?: string; link?: string; via?: string };
    if (res.ok && body.ok) notify('ok', `Convite enviado para ${user.email} (${body.via ?? 'email'}).`);
    else manual(body.message ?? 'Não foi possível enviar o email.', body.link);
  } catch {
    manual('Não foi possível contactar o serviço de email.');
  }
}
