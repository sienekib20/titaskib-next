/**
 * Estado de navegação na própria URL, para que recarregar a página
 * (ou usar as setas do browser) não perca o ecrã onde se estava.
 *
 *   ?v=utilizadores   ecrã actual
 *   ?view=quadro      visão das tarefas
 *   ?t=12             painel de detalhe aberto
 */
export function readParam(key: string): string | null {
  if (typeof window === 'undefined') return null;
  return new URLSearchParams(window.location.search).get(key);
}

export function writeParams(patch: Record<string, string | null>, modo: 'push' | 'replace' = 'push'): void {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  for (const [chave, valor] of Object.entries(patch)) {
    if (valor === null || valor === '') url.searchParams.delete(chave);
    else url.searchParams.set(chave, valor);
  }
  const destino = url.pathname + (url.searchParams.toString() ? `?${url.searchParams}` : '');
  if (modo === 'push') window.history.pushState({}, '', destino);
  else window.history.replaceState({}, '', destino);
}
