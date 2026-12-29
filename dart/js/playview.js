// Spielanzeige. Zeichnet nur, was im Modell steht. Dadurch sieht das zweite Gerät genau dasselbe.
import { h, ico, de, sheet } from './dom.js';
import { label } from './games.js';

/** Tasten zum Eingeben eines Pfeils. */
export function pad(give, { undo } = {}) {
  let m = 1; const box = h('div', { class: 'pad' }), names = ['Einfach', 'Doppel', 'Triple'];
  const tabs = names.map((t, i) => h('button', { class: `mult m${i + 1}`, 'aria-pressed': i === 0 ? 'true' : 'false', onclick: () => set(i + 1), text: t }));
  const set = v => { m = v; tabs.forEach((t, i) => t.setAttribute('aria-pressed', String(i + 1 === v))); box.dataset.m = v; nums.forEach((b, i) => { b.textContent = label({ n: i + 1, m }); }); };
  const put = d => { give(d); set(1); };
  const nums = Array.from({ length: 20 }, (_, i) => h('button', { text: i + 1, onclick: () => put({ n: i + 1, m }) }));
  box.append(h('div', { class: 'mults' }, tabs), h('div', { class: 'nums' }, nums, h('button', { class: 'g', text: '25', onclick: () => put({ n: 25, m: 1 }) }), h('button', { class: 'r', text: 'Bull', onclick: () => put({ n: 25, m: 2 }) }), h('button', { class: `wide${undo ? '' : ' full'}`, text: 'Daneben', onclick: () => put({ n: 0, m: 0 }) }), undo && h('button', { class: 'wide2', 'aria-label': 'Letzten Pfeil zurücknehmen', onclick: undo }, ico('undo'))));
  return box;
}

const MARK = ['', '╱', '╳', 'Ⓧ'];
function cricket(M) {
  return h('table', { class: 'cricket' }, h('tbody', {}, M.fields.map(f => h('tr', { class: M.players.every(p => p.marks[f] >= 3) ? 'shut' : '' }, h('th', { text: f === 25 ? 'Bull' : f }), M.players.map(p => h('td', { class: p.on ? 'on' : '', 'aria-label': `${p.name}: ${p.marks[f]} Treffer`, text: MARK[p.marks[f]] }))))));
}

/** act: { fix(i, d), next(), undo(), throw(d) } */
export function playview(M, act) {
  const few = M.players.length <= 2, V = M.visit;
  const panel = p => h('section', { class: `player${p.on ? ' on' : ''}${p.out ? ' out' : ''}${V.bust && p.on && M.wait ? ' bust' : ''}` },
    h('div', { class: 'who' }, h('b', { text: p.name }), p.sub && h('span', { text: p.sub })),
    h('div', { class: `main${p.main.length > 4 ? ' long' : ''}`, text: p.main }),
    h('dl', { class: 'avgs' }, h('div', {}, h('dt', { text: 'Ø Match' }), h('dd', { text: de(p.avg) })), h('div', {}, h('dt', { text: 'Ø Overall' }), h('dd', { text: p.over === null ? '–' : de(p.over) }))));
  const slot = i => { const d = V.darts[i]; return h('button', { class: `dart m${d?.m ?? 0}${d && !d.n ? ' miss' : ''}${d?.ask ? ' ask' : ''}${d ? '' : ' free'}`, disabled: !d, 'aria-label': d ? `Pfeil ${i + 1}: ${label(d)}. Ändern` : `Pfeil ${i + 1}`, onclick: () => sheet(`Pfeil ${i + 1} ändern`, close => [d.ask && h('p', { class: 'note', text: 'Der Pfeil steckt knapp am Draht. Bitte kurz nachsehen.' }), pad(x => { close(); act.fix(V.from + i, x); })].filter(Boolean)) }, d ? label(d) : ''); };
  const banner = V.bust ? 'Überworfen' : M.wait && V.set ? 'Satz gewonnen' : M.wait && V.leg ? 'Leg gewonnen' : '';
  return h('div', { class: `play${few ? ' few' : ''}${M.fields ? ' marks' : ''}${M.wait ? ' wait' : ''}` },
    h('div', { class: 'players' }, M.players.map(panel), M.fields && cricket(M)),
    h('div', { class: 'visit' },
      h('div', { class: 'darts' }, [0, 1, 2].map(slot), h('output', { class: V.bust ? 'sum bust' : 'sum', 'aria-label': 'Punkte dieser Aufnahme', text: V.darts.length ? V.points : '' })),
      h('p', { class: `hint${banner ? ' loud' : ''}`, text: banner || M.note || M.hint || '\u00a0' }),
      M.last && !M.wait && !V.darts.length && h('p', { class: 'last', text: `Zuletzt ${M.last}` })),
    M.wait && h('button', { class: 'btn next', onclick: act.next }, h('span', { text: 'Pfeile ziehen, dann geht es weiter' }), ico('right')));
}
