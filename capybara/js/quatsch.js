// Quatsch-Capys: Ab und zu schaut ein schräger Besuch auf der Wiese vorbei. Antippen, dann kommt er ins Album.
// Alle tragen nur freie Felle, damit nichts Geheimes aus den Boxen verraten wird.

import { INK, P, E, R, ink, line, flat, inside, at, cel, HEART, starPath } from './pen.js';
import { drawCapy } from './capy.js';
import { FOOD } from './food.js';

const cap = (fur, outfit = {}) => ({ fur, outfit });
const toast = c => { const d = P('M-60 30 V-20 C-80 -30 -80 -70 -40 -72 C-20 -90 20 -90 40 -72 C80 -70 80 -30 60 -20 V30Z'); cel(c, d, '#f2c27a', '#d9a04e', -4, -4); inside(c, d, () => flat(c, P('M-48 24 V-16 C-64 -26 -62 -58 -34 -60 C-16 -74 16 -74 34 -60 C62 -58 64 -26 48 -16 V24Z'), '#fff2cf')); line(c, d, 5); flat(c, R(-20, -30, 40, 18, 6), '#ffd84a'); line(c, 'M-12 -24 h24', 2.5, '#e8b020'); };
const duck = (c, t) => { cel(c, P('M-150 20 C-150 -60 -60 -70 20 -50 C40 -120 140 -120 150 -60 C160 -30 120 -10 90 -14 C130 10 120 60 40 70 H-100 C-140 70 -150 50 -150 20Z'), '#ffd84a', '#f0b820', -6, -6); ink(c, P('M140 -70 C176 -72 196 -60 186 -48 C176 -40 156 -44 140 -48Z'), '#ff9640', 4); flat(c, E(118, -82, 8, 10), INK); flat(c, E(115, -86, 3), '#fff'); line(c, 'M-60 0 C-30 30 20 30 40 0', 5, '#f0b820'); };

export const QUATSCH = {
  toast: { name: 'Toast-Capy', text: 'Ich bin heute Frühstück.', draw(c, t) { drawCapy(c, cap('honig'), { t, topper: { draw: c2 => at(c2, 0, -20, () => toast(c2), 0.1) }, eyes: 'happy', open: 0.4 }); } },
  turm: { name: 'Capy-Turm', text: 'Wir sind drei, aber einer ist groß.', draw(c, t) {
    for (const [i, fur] of [[0, 'schoko'], [1, 'vanille'], [2, 'klassisch']]) at(c, Math.sin(t * 2 + i) * 6, -i * 150, () => drawCapy(c, cap(fur), { t: t + i, eyes: i === 2 ? 'happy' : 'open', open: 0.3, lookX: i % 2 ? 0.4 : -0.4 }), 0, 0.58 - i * 0.08);
  } },
  winzling: { name: 'Winzling mit Riesenhut', text: 'Der Hut ist geliehen.', draw(c, t) { at(c, 0, 0, () => drawCapy(c, cap('nebel', { hat: 'zylinder' }), { t, open: 0.5, eyes: 'happy' }), 0, 0.5); } },
  melone: { name: 'Melonenhelm', text: 'Sicherheit geht vor. Und Snacks.', draw(c, t) { drawCapy(c, cap('klassisch'), { t, topper: { draw: c2 => { const d = P('M-110 30 C-110 -60 -60 -100 0 -100 C60 -100 110 -60 110 30Z'); cel(c2, d, '#ff6f7a', '#e0505c', -6, -4); inside(c2, d, () => { for (const [x, y] of [[-50, -30], [-10, -60], [30, -20], [60, -50], [-70, 0], [10, 0]]) flat(c2, E(x, y, 4, 7, 0.3), INK); }); line(c2, d, 5); line(c2, 'M-116 30 H116', 16); line(c2, 'M-116 30 H116', 10, '#6fcf6a'); } }, open: 0.3 }); } },
  ente: { name: 'Enten-Kapitän', text: 'Volle Fahrt voraus!', draw(c, t) { at(c, 0, Math.sin(t * 2) * 6, () => { at(c, 0, 40, () => duck(c, t), Math.sin(t * 1.5) * 0.05, 1.1); at(c, -20, -20, () => drawCapy(c, cap('vanille', { hat: 'pirat' }), { t, arm: 2.2, eyes: 'happy', open: 0.5 }), 0, 0.8); }); } },
  karton: { name: 'Karton-Capy', text: 'Ich wohne jetzt hier.', draw(c, t) {
    at(c, 0, -60 - Math.max(0, Math.sin(t * 1.4)) * 50, () => drawCapy(c, cap('schoko'), { t, open: 0.3, lookX: Math.sin(t) * 0.6 }), 0, 0.9);
    cel(c, P('M-150 0 V-150 H150 V0Z'), '#d9a86a', '#b8874a', -6, -6); line(c, 'M-150 -150 L-190 -190 M150 -150 L190 -190', 7); cel(c, P('M-150 -150 L-196 -196 L-120 -210 L-80 -150Z'), '#e6bb80', '#c99a5c', -3, -3); line(c, 'M-60 -80 h60 M-60 -60 h40', 5, '#9a6c34');
  } },
  ballon: { name: 'Ballon-Capy', text: 'Ich hab mich verflogen.', draw(c, t) {
    const y = -60 + Math.sin(t * 1.6) * 20; for (const [x, col] of [[-90, '#ff8ac0'], [0, '#7ad0ff'], [90, '#ffd84a']]) { line(c, `M${x * 0.5} ${y - 300} L0 ${y - 120}`, 2.5); ink(c, E(x, y - 420 + Math.abs(x) * 0.3, 60, 72), col, 4); flat(c, E(x - 20, y - 446 + Math.abs(x) * 0.3, 14, 20, -0.4), '#fff', 0.6); }
    at(c, 0, y, () => drawCapy(c, cap('honig'), { t, arm: 2.6, open: 0.7, eyes: 'happy', hop: 0 }), Math.sin(t) * 0.06, 0.8);
  } },
  schnurrbart: { name: 'Herr Schnurrbart', text: 'Sehr erfreut, sehr erfreut.', draw(c, t) { drawCapy(c, cap('nebel', { hat: 'zylinder', neck: 'fliege' }), { t, open: 0, mouth: 'smile', lookX: 0.2 }); at(c, 0, -170, () => { const m = P('M0 -4 C-20 -20 -60 -18 -90 4 C-70 0 -50 10 -30 10 C-16 10 -6 4 0 0 C6 4 16 10 30 10 C50 10 70 0 90 4 C60 -18 20 -20 0 -4Z'); ink(c, m, '#4a2e1c', 3.5); }, Math.sin(t * 3) * 0.05); } },
  kopfstand: { name: 'Kopfstand-Capy', text: 'Von hier sieht alles anders aus.', draw(c, t) { at(c, 0, -400, () => drawCapy(c, cap('klassisch'), { t, eyes: 'happy', open: 0.4, arm: 3 }), Math.PI + Math.sin(t * 2) * 0.06, 1); } },
  wolke: { name: 'Wolken-Capy', text: 'Ich regne gleich. Vor Freude.', draw(c, t) {
    at(c, 0, Math.sin(t * 1.4) * 10, () => { c.globalAlpha *= 0.95; drawCapy(c, { fur: 'nebel', outfit: {} }, { t, eyes: 'happy', open: 0.4 }); for (let i = 0; i < 7; i++) at(c, -120 + i * 40, -60 - Math.sin(i * 1.7) * 30, () => { ink(c, E(0, 0, 36, 28), '#ffffff', 3); }); }); for (let i = 0; i < 4; i++) { const k = (t * 0.8 + i / 4) % 1; at(c, -90 + i * 60, -20 + k * 60, () => flat(c, P('M0 -10 C5 -2 8 5 0 10 C-8 5 -5 -2 0 -10Z'), '#7ad0ff', 1 - k)); }
  } },
  yuzubad: { name: 'Yuzu-Badegast', text: 'Ich bade nur in Tassen.', draw(c, t) {
    const cup = P('M-170 -120 H170 C170 20 110 60 0 60 C-110 60 -170 20 -170 -120Z'); at(c, 0, -60, () => drawCapy(c, cap('honig'), { t, topper: FOOD.yuzu, eyes: 'happy', lid: 0.4, open: 0.2 }), 0, 0.82);
    cel(c, cup, '#f4f1ff', '#cfc6ef', -6, -6); flat(c, P('M-160 -120 H160 C160 -110 120 -100 0 -100 C-120 -100 -160 -110 -160 -120Z'), '#9fd8ff', 0.8); line(c, 'M170 -90 C230 -90 230 0 160 0', 14); line(c, 'M170 -90 C230 -90 230 0 160 0', 8, '#f4f1ff');
    for (let i = 0; i < 3; i++) { const k = (t * 0.5 + i / 3) % 1; line(c, `M${-60 + i * 60} ${-140 - k * 80} q10 -12 0 -24 q-10 -12 0 -24`, 4, `rgba(255,255,255,${0.7 * (1 - k)})`); }
  } },
  doppel: { name: 'Doppelgänger', text: 'Wer ist hier der Spiegel?', draw(c, t) { for (const s of [-1, 1]) at(c, s * 110, 0, () => { c.scale(s, 1); drawCapy(c, cap('vanille', { neck: 'fliege' }), { t, arm: 1.6 + Math.sin(t * 3) * 0.6, lookX: 0.6, open: 0.4 }); }, 0, 0.72); } },
};
export const QUATSCH_IDS = Object.keys(QUATSCH);

/** Zeichnet einen Besuch: kleiner Hüpfer und ein Kringel, damit man ihn bemerkt. Nullpunkt unten in der Mitte. */
export function drawVisitor(c, id, t, mark = true) {
  const q = QUATSCH[id]; if (!q) return; flat(c, E(0, 8, 130, 18), INK, 0.16);
  at(c, 0, -Math.abs(Math.sin(t * 2.4)) * 14, () => q.draw(c, t));
  if (mark) at(c, 120, -330 + Math.sin(t * 3) * 6, () => { ink(c, E(0, 0, 26), '#fff', 3.5); c.font = '400 32px "Lilita One", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = INK; c.fillText('?', 0, 2); });
}
