import type { Task } from './types';

export const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

export const today = () => new Date().toISOString().slice(0, 10);
export const nowStamp = () => new Date().toISOString().slice(0, 19).replace('T', ' ');

export function monthLabel(ym: string): string {
  const [year, month] = ym.split('-');
  return `${MESES[Number(month) - 1] ?? month} ${year}`;
}

export function monthOptions(): { value: string; label: string }[] {
  const base = new Date();
  base.setDate(1);
  const out: { value: string; label: string }[] = [];
  for (let i = 12; i >= -3; i--) {
    const d = new Date(base.getFullYear(), base.getMonth() - i, 1);
    const value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    out.push({ value, label: monthLabel(value) });
  }
  return out;
}

export function longDate(iso: string | null | undefined): string {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} de ${MESES[m - 1]} de ${y}`;
}

export const isLate = (task: Task): boolean =>
  task.status !== 'concluido' && !!task.dueDate && task.dueDate < today();

export function humanSize(bytes: number): string {
  if (bytes >= 1048576) return `${(bytes / 1048576).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '?') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}
