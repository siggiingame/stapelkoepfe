// Memory: Paare finden, bevor die Zeit abläuft. Jede Runde bringt mehr Karten.

import { INK, P, E, R, ink, line, flat, inside, at, cel, HEART, clamp, rand, pick, sprite, shuffle } from './kit.js';
import { FOOD } from '../food.js';
import { FUR, drawCapy, drawWear } from '../capy.js';
import { WEAR } from '../wear.js';
import { Actor } from '../actor.js';
import { ROOMS } from '../rooms.js';
import { play } from '../sound.js';

/** Spalten und Zeilen je Runde, einmal für hohe und einmal für breite Bildschirme. */
const FULL = 45, TALL = [[3, 2], [4, 3], [4, 4], [4, 5]], WIDE = [[3, 2], [6, 2], [8, 2], [10, 2]];
const HATS = ['yuzu', 'krone', 'frosch', 'party', 'pilz', 'cowboy', 'koch', 'pirat', 'zauber', 'stroh', 'ente', 'santa'];
/** Motive: Essen, Capybaras mit Fellfarben, Capybaras mit Hüten. */
const THEMES = [
  () => shuffle(Object.keys(FOOD)).map(id => c => { c.scale(0.78, 0.78); FOOD[id].draw(c); }),
  () => shuffle(Object.keys(FUR)).map(f => c => { c.translate(0, 72); c.scale(0.31, 0.31); drawCapy(c, { fur: f }, { open: 0.3 }); }),
  () => shuffle(HATS).map((id, i) => c => { c.translate(0, 79); c.scale(0.268, 0.268); drawCapy(c, { fur: ['klassisch', 'vanille', 'honig', 'nebel'][i % 4], outfit: { hat: id } }, {}); }),
];
const CARD = R(-41, -50, 82, 100, 15);

class Play {
  constructor(run) { this.run = run; this.t = 0; this.left = FULL; this.level = 0; this.actor = new Actor(run.capy); this.actor.s = 0.62; this.open = []; this.setup(); }
  get deck() { return -this.run.bot; }
  /** Wie viele Karten es gibt, wie groß sie sind und wo jede liegt. */
  grid() {
    const { run } = this, wide = run.w > run.h * 1.2, [cols, rows] = (wide ? WIDE : TALL)[Math.min(this.level, TALL.length - 1)], room = run.h - run.top - run.bot - 150, z = Math.min(1.24, ((wide ? run.w - 130 : run.fw) - 24) / (cols * 92), room / (rows * 110)), y0 = -run.h + run.top + 10 + (room - rows * 110 * z) / 2;
    return { pairs: cols * rows / 2, z, spot: i => ({ z, x: ((i % cols) - (cols - 1) / 2) * 92 * z, y: y0 + (Math.floor(i / cols) + 0.5) * 110 * z }) };
  }
  resize() { const { spot } = this.grid(); this.cards.forEach((k, i) => Object.assign(k, spot(i))); }
  setup() {
    const { run } = this, { pairs: n, z, spot } = this.grid(), late = this.level ? 0.75 : 0, art = THEMES[this.level % THEMES.length]().slice(0, n), s = run.u * run.d * z;
    const back = sprite(96, 114, s, c => { flat(c, R(-39, -45, 82, 100, 15), INK, 0.22); cel(c, CARD, '#ff9f4a', '#e87f25', -4, -4, 5); c.save(); inside(c, CARD, () => { for (let y = -44; y < 60; y += 22) for (let x = -40; x < 50; x += 20) flat(c, E(x + (Math.round(y / 22) % 2) * 10, y, 3.2), '#ffc27d'); }); c.restore(); ink(c, E(0, 0, 25), '#fff1da', 4.5); flat(c, E(0, 6, 10, 8), '#a4693f'); for (const [x, y] of [[-13, -2], [13, -2], [-5, -11], [5, -11]]) flat(c, E(x, y, 4, 5), '#a4693f'); });
    const front = d => sprite(96, 114, s, c => { flat(c, R(-39, -45, 82, 100, 15), INK, 0.22); cel(c, CARD, '#fffaf0', '#ecd9b6', -4, -4, 0); c.save(); inside(c, CARD, () => d(c)); c.restore(); line(c, CARD, 5); });
    const cards = shuffle(art.flatMap((d, i) => { const f = front(d); return [{ id: i, front: f }, { id: i, front: f }]; }));
    this.cards = cards.map((k, i) => ({ ...k, back, ...spot(i), flip: 1, want: 1, pop: 0, shake: 0, delay: late + i * 0.035, on: 0 })); this.open = []; this.peek = 1.5 + n * 0.12 + late; this.wait = 0; this.found = 0;
    if (this.level) run.fx.word(`Runde ${this.level + 1}`, 0, -run.h / 2, { size: 58, life: 0.95 });
  }
  paint(c) { const { w, h } = this.run, z = 0.9; c.save(); c.translate(0, -90); c.scale(z, z); ROOMS.schrank.back(c, { l: -w / 2 / z, r: w / 2 / z, t: -(h - 90) / z, b: 104 / z }, { part: 'day' }); c.restore(); c.fillStyle = 'rgba(255,226,234,.62)'; c.fillRect(-w / 2, -h, w, h); }
  move() {}
  down(x, y) {
    this.actor.lookAt(x, y, 1); if (this.peek > 0 || this.wait > 0 || this.open.length > 1) return; const k = this.cards.find(q => !q.done && q.want === 0 && Math.abs(q.x - x) < 45 * q.z && Math.abs(q.y - y) < 54 * q.z); if (!k) return;
    k.want = 1; this.open.push(k); play('flip'); if (this.open.length < 2) return; const [a, b] = this.open;
    if (a.id === b.id) { this.wait = 0.32; this.hit = true; } else { this.wait = 0.85; this.hit = false; }
  }
  update(dt) {
    const { run } = this; this.t += dt; this.actor.y = this.deck + 104; this.actor.x = 0; this.actor.update(dt); for (const k of this.cards) { k.on = Math.min(1, k.on + (k.delay > 0 ? 0 : dt * 5)); k.delay -= dt; const d = dt * 7; k.flip += clamp(k.want - k.flip, -d, d); k.pop = Math.max(0, k.pop - dt * 2.6); k.shake = Math.max(0, k.shake - dt * 2.4); }
    if (this.peek > 0) { this.peek -= dt; if (this.peek <= 0) { for (const k of this.cards) k.want = 0; play('flip'); } return; }
    if (this.wait > 0) { this.wait -= dt; if (this.wait <= 0) this.settle(); }
    if (this.clear) { this.clear -= dt; if (this.clear <= 0) { this.clear = 0; this.level++; this.setup(); } return; }
    this.left -= dt * (1 + this.level * 0.12); run.time(this.left / FULL); if (this.left <= 0) { play('over'); this.actor.do('hungry'); for (const k of this.cards) k.want = 1; run.end(); }
  }
  settle() {
    const { run } = this, [a, b] = this.open; this.open = [];
    if (!this.hit) { a.want = b.want = 0; a.shake = b.shake = 1; play('no'); this.actor.do('no'); return; }
    a.done = b.done = true; a.pop = b.pop = 1; this.found++; this.left = Math.min(FULL, this.left + 4.5); run.add(1); play('star'); this.actor.do(pick(['yay', 'giggle', 'love'])); for (const k of [a, b]) run.fx.stars(k.x, k.y, 6, 110);
    if (this.found === this.cards.length / 2) { this.clear = 1.1; this.left = Math.min(FULL, this.left + 8); play('yay'); run.fx.confetti(-run.w / 2, run.w / 2, -run.h + 80, 50); run.fx.word('Alle gefunden!', 0, -run.h / 2, { size: 46, life: 1.1 }); }
  }
  draw(c) {
    this.actor.draw(c, { shadow: false });
    for (const k of this.cards) { const q = Math.cos(k.flip * Math.PI), s = k.z * (0.6 + 0.4 * k.on) * (1 + Math.sin(k.pop * Math.PI) * 0.13), x = k.x + Math.sin(k.shake * 26) * 5 * k.shake; c.save(); c.globalAlpha = k.on * (k.done && !k.pop ? 0.42 : 1); (q < 0 ? k.front : k.back).draw(c, x, k.y, 0, s * Math.max(0.02, Math.abs(q)), s); c.restore(); }
  }
}

export const memo = {
  name: 'Memory', unit: 'Paare', short: 'Finde die Paare!', lives: 0, timed: true, Play,
  how: 'Merk dir die Karten und deck immer zwei gleiche auf. Jedes Paar bringt mehr Zeit.',
  thumb(c, w, h) {
    c.fillStyle = '#ffc9d6'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd8e1'; for (let x = 0; x < w; x += 28) c.fillRect(x, 0, 14, h);
    const card = (x, y, r, d) => at(c, x, y, () => { flat(c, R(-38, -44, 82, 100, 15), INK, 0.2); if (d) { cel(c, CARD, '#fffaf0', '#ecd9b6', -4, -4, 0); inside(c, CARD, () => { c.save(); d(c); c.restore(); }); line(c, CARD, 5); } else { cel(c, CARD, '#ff9f4a', '#e87f25', -4, -4, 5); ink(c, E(0, 0, 25), '#fff1da', 4.5); flat(c, E(0, 6, 10, 8), '#a4693f'); for (const [a, b] of [[-13, -2], [13, -2], [-5, -11], [5, -11]]) flat(c, E(a, b, 4, 5), '#a4693f'); } }, r, 0.72);
    const cap = q => { q.translate(0, 72); q.scale(0.31, 0.31); drawCapy(q, { fur: 'erdbeer' }, { eyes: 'happy', open: 0.5 }); }; card(34, 54, -0.12); card(90, 50, 0.03, cap); card(146, 54, 0.13, cap);
  },
};
