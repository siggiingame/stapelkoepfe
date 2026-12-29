// Gezeichnete Dartscheibe als SVG, optional mit Treffern.
import { ORDER, R } from './vision/board.js';
const NS = 'http://www.w3.org/2000/svg', el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); p?.append(e); return e; };
const xy = (r, a) => `${(Math.sin(a) * r).toFixed(2)} ${(-Math.cos(a) * r).toFixed(2)}`;
export function dartboard({ hits = [], box = '-226 -226 452 452', label = 'Dartscheibe', numbers = true, size = 5 } = {}) {
  const s = el('svg', { viewBox: box, class: 'board', role: 'img', 'aria-label': label }); el('circle', { r: 225, class: 'b-rim' }, s);
  const st = Math.PI / 10;
  ORDER.forEach((n, i) => {
    const a = (i - 0.5) * st, b = a + st, ring = (r0, r1, c) => el('path', { d: `M${xy(r0, a)}L${xy(r1, a)}A${r1} ${r1} 0 0 1 ${xy(r1, b)}L${xy(r0, b)}A${r0} ${r0} 0 0 0 ${xy(r0, a)}`, class: c }, s), even = i % 2 === 0;
    ring(R.outer, R.tripleIn, even ? 'b-black' : 'b-white'); ring(R.triple, R.doubleIn, even ? 'b-black' : 'b-white'); ring(R.tripleIn, R.triple, even ? 'b-red' : 'b-green'); ring(R.doubleIn, R.double, even ? 'b-red' : 'b-green');
    if (numbers) { const [x, y] = xy(196, i * st).split(' '); el('text', { x, y, class: 'b-num' }, s).textContent = n; }
  });
  el('circle', { r: R.outer, class: 'b-green' }, s); el('circle', { r: R.bull, class: 'b-red' }, s);
  for (const d of hits) el('circle', { cx: d.x, cy: d.y, r: size, class: 'b-hit' }, s);
  return s;
}
