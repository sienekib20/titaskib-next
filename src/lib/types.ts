export type Role = 'admin' | 'cd' | 'tester' | 'colaborador';

/** Perfis: tester e CD avaliam; só o admin administra e exporta. */
export const ROLES: Record<Role, string> = {
  admin: 'Administrador',
  cd: 'Chefe de Departamento',
  tester: 'Tester',
  colaborador: 'Colaborador',
};

export const canEvaluate = (role?: Role): boolean => role === 'admin' || role === 'cd' || role === 'tester';
export const canSeeAll = (role?: Role): boolean => canEvaluate(role);
export const canExport = (role?: Role): boolean => role === 'admin';
export type Status = 'pendente' | 'em_progresso' | 'concluido';

export const STATUSES: Record<Status, string> = {
  pendente: 'Pendente',
  em_progresso: 'Em Progresso',
  concluido: 'Concluído',
};

export interface User {
  id: number;
  username: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
  mustChange: boolean;
  passwordHash: string;   // PBKDF2 (ver lib/crypto.ts)
  invitedAt?: string;
  lastLoginAt?: string;
  createdAt: string;
}

export interface Task {
  id: number;
  userId: number;
  title: string;
  project: string;
  description: string;   // HTML já sanitizado
  status: Status;
  startDate: string | null;
  dueDate: string | null;
  nota: number | null;
  createdBy: number;
  createdAt: string;
  updatedAt: string;
}

export interface HistoryEntry {
  id: number;
  taskId: number;
  userId: number | null;
  action: 'criada' | 'estado' | 'editada' | 'evidencia' | 'avaliada';
  fromStatus?: Status | null;
  toStatus?: Status | null;
  note: string;
  createdAt: string;
}

export type EvidenceKind = 'link' | 'texto' | 'ficheiro';

export interface Evidence {
  id: number;
  taskId: number;
  userId: number | null;
  kind: EvidenceKind;
  label: string;
  content: string;       // link ou texto
  fileName?: string;
  fileSize?: number;
  mime?: string;
  blob?: Blob;           // guardado no IndexedDB
  createdAt: string;
}

export interface Filters {
  q: string;
  month: string;        // AAAA-MM
  userId: number | 0;
  status: Status | '';
  avaliacao: '' | 'com' | 'sem';
  from: string;
  to: string;
  registoFrom: string;
  registoTo: string;
  late: boolean;
}

export const EMPTY_FILTERS: Filters = {
  q: '', month: '', userId: 0, status: '', avaliacao: '',
  from: '', to: '', registoFrom: '', registoTo: '', late: false,
};

export const ALLOWED_UPLOADS: Record<string, string> = {
  pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg',
  gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  csv: 'text/csv', txt: 'text/plain',
};

export const MAX_UPLOAD = 20 * 1024 * 1024;
