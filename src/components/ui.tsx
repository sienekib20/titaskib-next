'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from './Icons';
import { STATUSES, type Status } from '@/lib/types';

/* ---------------- Painel lateral animado ---------------- */
export function SidePanel({ open, onClose, width = 'max-w-[720px]', header, children }: {
  open: boolean; onClose: () => void; width?: string; header: ReactNode; children: ReactNode;
}) {
  const [mounted, setMounted] = useState(open);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (open) {
      setMounted(true);
      const id = requestAnimationFrame(() => requestAnimationFrame(() => setVisible(true)));
      return () => cancelAnimationFrame(id);
    }
    setVisible(false);
    const id = setTimeout(() => setMounted(false), 320);
    return () => clearTimeout(id);
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    if (open) window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!mounted) return null;

  return (
    <div className={`fixed inset-0 z-50 ${visible ? 'is-open' : ''}`}>
      <div className="nc-overlay absolute inset-0 bg-black/40" onClick={onClose} />
      <div className={`nc-panel absolute inset-y-0 right-0 flex w-full ${width} flex-col bg-white shadow-2xl`}>
        <div className="flex items-start justify-between gap-4 border-b border-nc-border px-6 py-4">
          <div className="min-w-0">{header}</div>
          <button onClick={onClose} aria-label="Fechar"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-nc-muted hover:bg-nc-bg">
            <Icon name="close" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

/* ---------------- Diálogo central animado ---------------- */
export function Dialog({ open, onClose, title, children }: {
  open: boolean; onClose: () => void; title: string; children: ReactNode;
}) {
  const [mounted, setMounted] = useState(open);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (open) {
      setMounted(true);
      const id = requestAnimationFrame(() => requestAnimationFrame(() => setVisible(true)));
      return () => cancelAnimationFrame(id);
    }
    setVisible(false);
    const id = setTimeout(() => setMounted(false), 260);
    return () => clearTimeout(id);
  }, [open]);

  if (!mounted) return null;

  return (
    <div className={`fixed inset-0 z-50 ${visible ? 'is-open' : ''}`}>
      <div className="nc-overlay absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="nc-dialog absolute left-1/2 top-1/2 w-[92%] max-w-md rounded-box bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold">{title}</h2>
          <button onClick={onClose} aria-label="Fechar"
            className="flex h-9 w-9 items-center justify-center rounded-full text-nc-muted hover:bg-nc-bg">
            <Icon name="close" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* ---------------- Etiqueta de estado ---------------- */
const PILL: Record<Status, string> = {
  pendente: 'bg-nc-bg text-nc-muted',
  em_progresso: 'bg-amber-100 text-amber-800',
  concluido: 'bg-emerald-100 text-emerald-800',
};

export function StatusPill({ status, late }: { status: Status; late?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span className={`inline-flex items-center rounded-pill px-2.5 py-1 text-xs font-medium ${PILL[status]}`}>
        {STATUSES[status]}
      </span>
      {late && (
        <span className="inline-flex items-center rounded-pill bg-rose-100 px-2 py-1 text-xs font-medium text-rose-700">
          Atrasada
        </span>
      )}
    </span>
  );
}

/* ---------------- Campo de data ---------------- */
export function DateField({ label, value, onChange, min }: {
  label: string; value: string; onChange: (v: string) => void; min?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      <input type="date" value={value} min={min} onChange={(e) => onChange(e.target.value)}
        className="nc-input w-full px-3 py-2 text-sm" />
    </label>
  );
}

/* ---------------- Mini-editor de texto ---------------- */
const COMMANDS = [
  { cmd: 'bold', icon: 'bold', title: 'Negrito' },
  { cmd: 'italic', icon: 'italic', title: 'Itálico' },
  { cmd: 'underline', icon: 'underline', title: 'Sublinhado' },
  { cmd: 'sep', icon: '', title: '' },
  { cmd: 'insertUnorderedList', icon: 'ul', title: 'Lista com marcas' },
  { cmd: 'insertOrderedList', icon: 'ol', title: 'Lista numerada' },
  { cmd: 'createLink', icon: 'link', title: 'Inserir ligação' },
  { cmd: 'removeFormat', icon: 'clear', title: 'Limpar formatação' },
];

export function RichEditor({ value, onChange, placeholder }: {
  value: string; onChange: (html: string) => void; placeholder?: string;
}) {
  const bodyRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<Record<string, boolean>>({});

  // Só escreve no DOM quando o valor externo diverge (evita saltar o cursor).
  useEffect(() => {
    const el = bodyRef.current;
    if (el && el.innerHTML !== value) el.innerHTML = value;
  }, [value]);

  const refresh = () => {
    const state: Record<string, boolean> = {};
    for (const c of ['bold', 'italic', 'underline', 'insertUnorderedList', 'insertOrderedList']) {
      try { state[c] = document.queryCommandState(c); } catch { state[c] = false; }
    }
    setActive(state);
  };

  const exec = (cmd: string) => {
    if (cmd === 'createLink') {
      const url = window.prompt('Endereço da ligação (https://...)');
      if (url && /^https?:\/\//i.test(url)) document.execCommand('createLink', false, url);
    } else {
      document.execCommand(cmd, false);
    }
    bodyRef.current?.focus();
    onChange(bodyRef.current?.innerHTML ?? '');
    refresh();
  };

  return (
    <div className="nc-editor">
      <div className="nc-editor-bar">
        {COMMANDS.map((c, i) =>
          c.cmd === 'sep'
            ? <span key={i} className="nc-editor-sep" />
            : (
              <button key={c.cmd} type="button" title={c.title} aria-label={c.title}
                data-active={active[c.cmd] ? 'true' : 'false'}
                onMouseDown={(e) => e.preventDefault()} onClick={() => exec(c.cmd)}>
                <Icon name={c.icon} className="h-[18px] w-[18px]" />
              </button>
            ))}
      </div>
      <div ref={bodyRef} contentEditable role="textbox" aria-multiline suppressContentEditableWarning
        className="nc-editor-body" data-placeholder={placeholder}
        onInput={() => onChange(bodyRef.current?.innerHTML ?? '')}
        onKeyUp={refresh} onMouseUp={refresh}
        onPaste={(e) => {                       // cola sempre como texto simples
          e.preventDefault();
          const texto = e.clipboardData.getData('text/plain');
          document.execCommand('insertText', false, texto);
        }} />
    </div>
  );
}

/* ---------------- Botão de carregar ficheiro ---------------- */
export function FilePick({ accept, multiple, label, onPick }: {
  accept: string; multiple?: boolean; label: string; onPick: (files: File[]) => void;
}) {
  const [texto, setTexto] = useState(label);
  return (
    <label className="flex cursor-pointer items-center gap-2 rounded-nc border-2 border-dashed border-nc-line px-3 py-3 text-sm text-nc-muted transition hover:border-nc-primary hover:text-nc-primary">
      <Icon name="upload" />
      <span>{texto}</span>
      <input type="file" accept={accept} multiple={multiple} className="hidden"
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          if (!files.length) return;
          setTexto(files.length > 1 ? `${files.length} ficheiros seleccionados` : files[0].name);
          onPick(files);
        }} />
    </label>
  );
}
