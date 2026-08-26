'use client';

import type { ReactNode } from 'react';
import { Icon } from './Icons';

/** Caixa de selecção com marca desenhada (substitui o checkbox do sistema). */
export function Check({ checked, onChange, label, hint }: {
  checked: boolean; onChange: (v: boolean) => void; label: ReactNode; hint?: string;
}) {
  return (
    <label className="flex cursor-pointer select-none items-start gap-2.5 text-sm">
      <span className="relative mt-[1px] flex h-[18px] w-[18px] shrink-0 items-center justify-center">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
        <span className={`flex h-[18px] w-[18px] items-center justify-center rounded-[5px] border-2 transition-all duration-150 ${
          checked ? 'border-nc-primary bg-nc-primary' : 'border-nc-line bg-white hover:border-nc-muted'
        } peer-focus-visible:ring-2 peer-focus-visible:ring-nc-primary/40 peer-focus-visible:ring-offset-2`}>
          <Icon name="check" className={`h-3 w-3 text-white transition-transform duration-150 ${
            checked ? 'scale-100' : 'scale-0'}`} />
        </span>
      </span>
      <span className="leading-tight">
        {label}
        {hint && <span className="mt-0.5 block text-xs text-nc-muted">{hint}</span>}
      </span>
    </label>
  );
}

/** Interruptor para estados binários com peso (activo/inactivo). */
export function Switch({ checked, onChange, label, hint }: {
  checked: boolean; onChange: (v: boolean) => void; label: ReactNode; hint?: string;
}) {
  return (
    <label className="flex cursor-pointer select-none items-center justify-between gap-3 text-sm">
      <span className="leading-tight">
        {label}
        {hint && <span className="mt-0.5 block text-xs text-nc-muted">{hint}</span>}
      </span>
      <span className="relative inline-flex shrink-0">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
        <span className={`flex h-6 w-11 items-center rounded-full p-[3px] transition-colors duration-200 ${
          checked ? 'bg-nc-primary' : 'bg-nc-line'
        } peer-focus-visible:ring-2 peer-focus-visible:ring-nc-primary/40 peer-focus-visible:ring-offset-2`}>
          <span className={`h-[18px] w-[18px] rounded-full bg-white shadow transition-transform duration-200 ${
            checked ? 'translate-x-5' : 'translate-x-0'}`} />
        </span>
      </span>
    </label>
  );
}
