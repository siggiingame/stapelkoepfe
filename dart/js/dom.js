// Kleine Helfer zum Bauen der Oberfläche. Text kommt immer als Text an, nie als HTML.
export function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (v === undefined || v === null || v === false) continue; if (k === 'text') e.textContent = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v === true) e.setAttribute(k, ''); else e.setAttribute(k, v); }
  e.append(...kids.flat(3).filter(k => k !== null && k !== undefined && k !== false)); return e;
}
const PATHS = {
  back: 'M15 5l-7 7 7 7', close: 'M6 6l12 12M18 6L6 18', undo: 'M9 5L4 10l5 5M4 10h10a5 5 0 010 10h-3', cam: 'M3 8h4l2-3h6l2 3h4v11H3zM12 17a4 4 0 100-8 4 4 0 000 8z', keys: 'M4 4h4v4H4zM10 4h4v4h-4zM16 4h4v4h-4zM4 10h4v4H4zM10 10h4v4h-4zM16 10h4v4h-4zM4 16h4v4H4zM10 16h4v4h-4zM16 16h4v4h-4z',
  delete: 'M9 6h11v12H9l-6-6zM12 10l4 4M16 10l-4 4', tv: 'M3 5h18v12H3zM8 21h8', link: 'M3 5h13v9H3zM6 18h7M18 9h4v10h-6v-2', sound: 'M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 010 6M18.500 6a8 8 0 010 12', mute: 'M4 9v6h4l5 4V5L8 9zM16 9l5 6M21 9l-5 6', plus: 'M12 5v14M5 12h14', chart: 'M5 20V10M12 20V4M19 20v-7', gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9.500a2.500 2.500 0 100-5 2.500 2.500 0 000 5zM9 19.500a2.500 2.500 0 100-5 2.500 2.500 0 000 5z', trash: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13', edit: 'M4 20l1-4L16 5l3 3L8 19z', right: 'M9 5l7 7-7 7', share: 'M12 15V3M8 7l4-4 4 4M6 11H5v10h14V11h-1', addbox: 'M4 4h16v16H4zM12 8v8M8 12h8', dots: 'M5 12h.01M12 12h.01M19 12h.01', heart: 'M5 12l5 5 9-10',
};
export function ico(name) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(s.namespaceURI, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ico'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', PATHS[name]); s.append(p); return s; }
export const de = (v, digits = 1) => v.toFixed(digits).replace('.', ',');

/** Fenster von unten. Liefert eine Funktion zum Schließen. */
export function sheet(title, build, onclose) {
  const before = document.activeElement, d = h('dialog', { class: 'sheet', 'aria-label': title }); let open = true;
  const close = () => { if (!open) return; open = false; d.close(); d.remove(); before?.focus?.(); onclose?.(); };
  d.append(h('header', {}, h('h2', { text: title }), h('button', { class: 'round', 'aria-label': 'Schließen', onclick: close }, ico('close'))), ...[build(close)].flat());
  d.addEventListener('cancel', e => { e.preventDefault(); close(); }); d.addEventListener('click', e => { if (e.target === d) close(); }); document.body.append(d); d.showModal(); return close;
}
let late; export function toast(text) { const t = document.getElementById('toast'); t.textContent = text; t.hidden = false; clearTimeout(late); late = setTimeout(() => { t.hidden = true; }, 3800); }
