import type { Evidence, HistoryEntry, Task, User } from './types';

/**
 * Persistência 100% no browser (IndexedDB) — sem base de dados externa.
 * Os ficheiros de evidência são guardados como Blob no próprio registo.
 */
const DB_NAME = 'titaskib';
const DB_VERSION = 1;

export type StoreName = 'users' | 'tasks' | 'history' | 'evidence' | 'meta';

let dbPromise: Promise<IDBDatabase> | null = null;

export function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('users')) {
        db.createObjectStore('users', { keyPath: 'id', autoIncrement: true });
      }
      if (!db.objectStoreNames.contains('tasks')) {
        const tasks = db.createObjectStore('tasks', { keyPath: 'id', autoIncrement: true });
        tasks.createIndex('by_user', 'userId');
      }
      if (!db.objectStoreNames.contains('history')) {
        const history = db.createObjectStore('history', { keyPath: 'id', autoIncrement: true });
        history.createIndex('by_task', 'taskId');
      }
      if (!db.objectStoreNames.contains('evidence')) {
        const evidence = db.createObjectStore('evidence', { keyPath: 'id', autoIncrement: true });
        evidence.createIndex('by_task', 'taskId');
      }
      if (!db.objectStoreNames.contains('meta')) {
        db.createObjectStore('meta', { keyPath: 'key' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

  return dbPromise;
}

function run<T>(store: StoreName, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(store, mode);
        const request = fn(tx.objectStore(store));
        request.onsuccess = () => resolve(request.result as T);
        request.onerror = () => reject(request.error);
      }),
  );
}

export const getAll = <T>(store: StoreName) => run<T[]>(store, 'readonly', (s) => s.getAll());
export const put = <T>(store: StoreName, value: T) => run<IDBValidKey>(store, 'readwrite', (s) => s.put(value as never));
export const add = <T>(store: StoreName, value: T) => run<IDBValidKey>(store, 'readwrite', (s) => s.add(value as never));
export const remove = (store: StoreName, key: IDBValidKey) => run<undefined>(store, 'readwrite', (s) => s.delete(key));
export const clearStore = (store: StoreName) => run<undefined>(store, 'readwrite', (s) => s.clear());

/** Insere gerando o id (autoIncrement) e devolve o registo completo. */
export async function insert<T extends { id: number }>(store: StoreName, value: Omit<T, 'id'>): Promise<T> {
  const key = await add(store, value as unknown as T);
  return { ...(value as object), id: Number(key) } as T;
}

export interface Snapshot {
  users: User[];
  tasks: Task[];
  history: HistoryEntry[];
  evidence: Evidence[];
}

export async function loadAll(): Promise<Snapshot> {
  const [users, tasks, history, evidence] = await Promise.all([
    getAll<User>('users'),
    getAll<Task>('tasks'),
    getAll<HistoryEntry>('history'),
    getAll<Evidence>('evidence'),
  ]);
  return { users, tasks, history, evidence };
}

export async function wipe(): Promise<void> {
  await Promise.all([clearStore('users'), clearStore('tasks'), clearStore('history'), clearStore('evidence')]);
}
