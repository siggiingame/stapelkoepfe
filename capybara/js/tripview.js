// Reisen im Familienfenster: losschicken, heimholen, Postkarten und Fundstücke.

import { INK, P, E, R, ink, line, flat, at, cel, starPath } from './pen.js';
import { drawCapy } from './capy.js';
import * as S from './state.js';
import * as V from './travel.js';
import { h, ico, money, pop, close, toast, banner } from './ui.js';
import * as T from './thumbs.js';
import { play } from './sound.js';

const hoursText = ms => { const m = Math.ceil(ms / 6e4), hh = Math.floor(m / 60), mm = m % 60; return hh ? `${hh} Std. ${mm ? `${mm} Min.` : ''}`.trim() : `${m} Min.`; };

/** Kleine Bilder der Fundstücke. */
function findArt(c, id) {
  const k = { muschel: ['#ffc2d0', '#e890a8'], moos: ['#8fd16a', '#5d8f43'], sand: ['#f5d38a', '#d8a84a'], feder: ['#bfe6ff', '#7fb8e0'], perle: ['#fff8f2', '#e2cfd8'], kristall: ['#c8a8ff', '#9a78e0'], lava: ['#ff7a4a', '#b8321c'], sternstaub: ['#ffe066', '#e8a317'] }[id];
  if (id === 'muschel') { cel(c, P('M0 22 L-24 -6 C-20 -22 20 -22 24 -6Z'), k[0], k[1], -2, -2, 4); line(c, 'M0 20 L-12 -14 M0 20 V-16 M0 20 L12 -14', 2.5, k[1]); }
  else if (id === 'feder') { cel(c, P('M-14 22 C-20 0 0 -24 18 -24 C18 0 4 18 -14 22Z'), k[0], k[1], -2, -2, 4); line(c, 'M-14 22 L12 -18', 2.5, k[1]); }
  else if (id === 'kristall') cel(c, P('M0 -26 L16 -6 L8 22 H-8 L-16 -6Z'), k[0], k[1], -2, -2, 4);
  else if (id === 'sternstaub') { cel(c, R(-14, -6, 28, 28, 8), '#ffffff', '#d8e4f5', -2, -2, 4); at(c, 0, 8, () => flat(c, starPath(9, 0.45), k[0])); cel(c, R(-10, -16, 20, 10, 3), '#c98a4a', '#a86a32', -1, -1, 3); }
  else if (id === 'sand') { cel(c, R(-16, -14, 32, 34, 8), k[0], k[1], -2, -2, 4); cel(c, R(-18, -20, 36, 10, 4), '#ff8fab', '#e0708a', -1, -1, 3); }
  else cel(c, E(0, 0, 20, id === 'moos' ? 16 : 20), k[0], k[1], -3, -3, 4);
}
export const findThumb = (id, w) => T.canvas(w, w, c => { c.translate(w / 2, w / 2); c.scale(w / 60, w / 60); findArt(c, id); });

/** Eine Postkarte vom Reiseziel, mit dem Capy, das dort war. */
export function postcard(dest, capy, w = 240) {
  const d = V.DESTS[dest], hh = Math.round(w * 0.66);
  return T.canvas(w, hh, c => {
    const z = w / 240; c.scale(z, z); const g = c.createLinearGradient(0, 0, 0, 160); g.addColorStop(0, d.sky[0]); g.addColorStop(1, d.sky[1]); c.fillStyle = g; c.fillRect(0, 0, 240, 160);
    if (dest === 'sterne') for (let i = 0; i < 30; i++) flat(c, E((i * 53) % 240, (i * 37) % 100, 1.6), '#fff6d8');
    if (dest === 'berg' || dest === 'eis' || dest === 'vulkan') { cel(c, P('M-10 130 L70 40 L150 130Z'), dest === 'vulkan' ? '#7a4a4a' : '#d8e4f5', dest === 'vulkan' ? '#5a3030' : '#b8c8e0', -3, -3, 3); cel(c, P('M90 130 L170 30 L260 130Z'), dest === 'eis' ? '#f4fbff' : '#c8d0e0', '#a8b8d0', -3, -3, 3); if (dest === 'vulkan') { flat(c, E(170, 34, 16, 8), '#ff7a4a'); for (const [x, y] of [[160, 18], [178, 10], [170, 0]]) flat(c, E(x, y, 6), '#ffd06a', 0.8); } }
    if (dest === 'strand' || dest === 'lagune') { flat(c, E(200, 30, 18), '#fff3a0'); for (let x = 0; x < 240; x += 30) line(c, `M${x} 104 q8 -6 16 0`, 2.5, '#ffffff'); }
    if (dest === 'wald') for (const x of [20, 60, 190, 224]) { cel(c, R(x - 5, 70, 10, 60, 3), '#a86a32', '#8a5226', -1, -1, 3); cel(c, E(x, 62, 24, 30), '#5fa856', '#3f8a43', -3, -3, 3); }
    if (dest === 'wueste') for (const x of [40, 200]) cel(c, P(`M${x - 8} 130 V70 Q${x} 60 ${x + 8} 70 V130Z M${x - 8} 96 H${x - 20} V80`), '#5fb35a', '#3f8a43', -2, -2, 3);
    c.fillStyle = d.ground; c.fillRect(0, 118, 240, 42);
    at(c, 120, 150, () => { c.scale(0.34, 0.34); drawCapy(c, { fur: capy?.fur || 'klassisch', genes: capy?.genes, form: capy?.form, outfit: capy?.outfit || {} }, { eyes: 'happy', open: 0.5 }); });
    flat(c, R(6, 6, 228, 148, 10), '#ffffff', 0); line(c, R(4, 4, 232, 152, 10), 6, '#fffaf0'); line(c, R(1.5, 1.5, 237, 157, 11), 3, INK);
    c.fillStyle = '#fffaf0'; c.font = '400 20px "Lilita One", sans-serif'; c.textAlign = 'left'; c.lineWidth = 5; c.strokeStyle = INK; c.strokeText(`Grüße aus: ${d.name}`, 14, 30); c.fillText(`Grüße aus: ${d.name}`, 14, 30);
  });
}

export function tripView(app, s, redraw, state) {
  const now = Date.now(), out = [];
  // Unterwegs
  out.push(h('h3', { text: `Unterwegs (${(s.trips || []).length} von ${V.maxTrips(s)})` }));
  if (!s.trips?.length) out.push(h('p', { class: 'note', text: 'Gerade ist niemand auf Reisen. Schick ein Capybara los: Es bringt eine Postkarte und Fundstücke mit.' }));
  (s.trips || []).forEach((t, i) => {
    const left = V.tripLeft(t, now), d = V.DESTS[t.dest];
    out.push(h('div', { class: 'tripcard' }, T.portrait(document.createElement('canvas'), t.capy, 58, { open: 0.3 }), h('div', {}, h('b', { text: `${t.capy.name}: ${d.name}` }), h('small', { text: left ? `Kommt in ${hoursText(left)} zurück` : 'Ist wieder da!' }),
      h('i', { class: 'meter' }, h('em', { style: `width:${Math.round(100 * (1 - left / (t.end - t.start)))}%` }))),
      left ? null : h('button', { class: 'btn small green', onclick: () => welcome(app, s, i, redraw) }, 'Abholen')));
  });
  // Losschicken
  const free = S.everyone(s).filter(c => S.growth(c).name !== 'Baby');
  if ((s.trips || []).length < V.maxTrips(s)) {
    out.push(h('h3', { text: 'Wer soll verreisen?' }));
    if (!state.pick || !free.some(c => c.id === state.pick)) state.pick = free.find(c => c.id !== s.active)?.id || free[0]?.id;
    out.push(h('div', { class: 'pickrow', role: 'group', 'aria-label': 'Reisende' }, free.map(c => h('button', { class: `pickcap${state.pick === c.id ? ' on' : ''}`, 'aria-pressed': state.pick === c.id ? 'true' : 'false', onclick: () => { play('tap'); state.pick = c.id; redraw(); } }, T.portrait(document.createElement('canvas'), c, 52, { open: 0.3 }), h('span', { text: c.name })))));
    out.push(h('div', { class: 'dests' }, Object.entries(V.DESTS).map(([id, d]) => {
      const can = V.canTravel(s, state.pick, id, now), lock = s.level < d.need;
      return h('button', { class: `dest${lock ? ' locked' : ''}`, 'aria-label': `${d.name}, ${d.hours} Stunden${lock ? `, ab Stufe ${d.need}` : ''}`, onclick: () => {
        if (!can.ok) { play('no'); return toast(can.why, 'lock'); }
        const c = S.find(s, state.pick); V.startTrip(s, state.pick, id, Date.now()); play('whoosh'); toast(`${c.name} reist nach ${d.name}. Bis bald!`, 'star', 2600); app.done(); app.stage.seat?.(true); redraw();
      } }, postcard(id, lock ? null : S.find(s, state.pick), 120), h('b', { text: d.name }), h('small', {}, lock ? ico('lock') : null, lock ? `Ab Stufe ${d.need}` : `${d.hours} Stunden`));
    })));
  }
  // Fundstücke
  const finds = Object.entries(s.finds || {});
  out.push(h('h3', { text: 'Fundstücke' }));
  out.push(finds.length ? h('div', { class: 'finds' }, finds.map(([id, n]) => h('div', { class: 'find' }, findThumb(id, 46), h('b', { text: `${V.FINDS[id].name} ×${n}` }),
    h('button', { class: 'btn small pale', 'aria-disabled': n < V.TRADE ? 'true' : null, 'aria-label': `Drei ${V.FINDS[id].name} gegen ${V.FINDS[id].coins} Münzen tauschen`, onclick: () => { const r = V.trade(s, id); if (!r.ok) { play('no'); return toast(`Du brauchst ${V.TRADE} gleiche.`, 'lock'); } play('buy'); app.pay(); app.done(); redraw(); } }, `3 → `, money(V.FINDS[id].coins)))))
    : h('p', { class: 'note', text: 'Noch keine. Jede Reise bringt zwei Fundstücke mit.' }));
  return out;
}

function welcome(app, s, i, redraw) {
  const r = V.finishTrip(s, i, Date.now()); if (!r.ok) return; play('yay');
  pop('Wieder da', [h('h2', { text: `${r.capy.name} ist zurück!` }), h('div', { class: 'welcome' }, postcard(r.dest, r.capy, 220), h('div', {}, h('p', { text: r.fresh ? 'Eine neue Postkarte fürs Album!' : 'Noch eine Postkarte fürs Album.' }),
    h('div', { class: 'finds two' }, r.finds.map(id => h('div', { class: 'find' }, findThumb(id, 40), h('b', { text: V.FINDS[id].name })))),
    h('p', { class: 'note', text: r.home ? 'Es ist wieder zu Hause.' : 'Zu Hause ist alles voll, es grast jetzt auf der Weide.' }))),
    h('div', { class: 'row' }, h('button', { class: 'btn green', onclick: () => { close(); app.done(r); redraw(); } }, 'Schön!'))], { locked: true });
}

/** Postkarten im Album. */
export function cardsView(s) {
  const ids = Object.keys(V.DESTS), got = ids.filter(id => s.cards?.[id]).length;
  return [h('h3', { text: `Postkarten (${got} von ${ids.length})` }), h('div', { class: 'cards' }, ids.map(id => h('div', { class: `acell${s.cards?.[id] ? '' : ' unknown'}` }, postcard(id, null, 110), h('small', { text: s.cards?.[id] ? V.DESTS[id].name : '???' }))))];
}
