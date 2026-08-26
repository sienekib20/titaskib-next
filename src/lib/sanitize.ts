/** Allowlist para o HTML do mini-editor (mesma política da versão PHP). */
const ALLOWED: Record<string, string[]> = {
  p: [], br: [], b: [], strong: [], i: [], em: [], u: [],
  ul: [], ol: [], li: [], div: [], span: [], a: ['href'],
};

export function sanitizeHtml(html: string): string {
  const trimmed = html.trim();
  if (!trimmed) return '';
  if (typeof DOMParser === 'undefined') return trimmed.replace(/<[^>]*>/g, '');

  const doc = new DOMParser().parseFromString(`<div id="raiz">${trimmed}</div>`, 'text/html');
  const root = doc.getElementById('raiz');
  if (!root) return '';

  const walk = (node: Element) => {
    [...node.children].forEach(walk);

    const tag = node.tagName.toLowerCase();
    if (!(tag in ALLOWED)) {
      if (['script', 'style', 'iframe', 'object', 'embed'].includes(tag)) node.remove();
      else node.replaceWith(...node.childNodes);
      return;
    }

    [...node.attributes].forEach((attr) => {
      if (!ALLOWED[tag].includes(attr.name.toLowerCase())) node.removeAttribute(attr.name);
    });

    if (tag === 'a') {
      const href = node.getAttribute('href') ?? '';
      if (!/^(https?:\/\/|mailto:)/i.test(href)) node.removeAttribute('href');
      else {
        node.setAttribute('target', '_blank');
        node.setAttribute('rel', 'noopener noreferrer');
      }
    }
  };

  [...root.children].forEach(walk);
  return root.innerHTML.trim();
}

export function htmlToText(html: string): string {
  if (!html) return '';
  if (typeof DOMParser === 'undefined') return html.replace(/<[^>]*>/g, ' ');
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return (doc.body.textContent ?? '').replace(/\s+/g, ' ').trim();
}
