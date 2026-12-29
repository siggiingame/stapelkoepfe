// Snackwerkstatt: Zwei gleiche Snacks zusammenziehen, dann wird ein besserer daraus. Bestellungen liefern bringt Punkte.

import { INK, R, E, flat, line, cel, at, clamp, button, hit, backdrop, say, seeded } from './kit.js';
import { foodThumb } from '../thumbs.js';
import { FOOD } from '../food.js';
import { play } from '../sound.js';

export const CHAIN = ['gras', 'karotte', 'apfel', 'banane', 'melone', 'ananas', 'torte'];
const COLS = 5, ROWS = 5, START = 26, VALUE = [2, 5, 12, 28, 60, 130, 280];

class Play {
  constructor(run) {
    this.run = run; this.t = 0; this.rnd = seeded(Date.now() & 0xffff); this.cells = new Array(COLS * ROWS).fill(-1); this.boxes = START; this.drag = null; this.pop = new Map();
    this.pics = CHAIN.map(id => foodThumb(id, 96)); this.orders = [this.order(), this.order(), this.order()];
    for (let i = 0; i < 4; i++) this.spawn(); this.layout();
  }
  order() { const top = Math.max(...this.cells, 1); return { lv: clamp(Math.floor(this.rnd() * (top + 2)) + 1, 1, CHAIN.length - 1), pop: 1 }; }
  layout() {
    const { run } = this, room = run.h - run.top - run.bot - 40, z = Math.min(70, (run.fw - 20) / COLS, (room - 230) / ROWS);
    this.z = z; this.x0 = -COLS * z / 2; this.oy = -run.h + run.top + 74; this.y0 = this.oy + 62; this.btn = { x: 0, y: this.y0 + ROWS * z + 50, w: 220, h: 56, col: '#ffd86a', text: '' };
  }
  resize() { this.layout(); }
  spawn() { const free = this.cells.map((v, i) => v < 0 ? i : -1).filter(i => i >= 0); if (!free.length || !this.boxes) return false; const i = free[Math.floor(this.rnd() * free.length)]; this.cells[i] = this.rnd() < 0.15 ? 1 : 0; this.boxes--; this.pop.set(i, 1); return true; }
  cellAt(x, y) { const i = Math.floor((x - this.x0) / this.z), j = Math.floor((y - this.y0) / this.z); return i >= 0 && j >= 0 && i < COLS && j < ROWS ? j * COLS + i : -1; }
  orderAt(x, y) { return this.orders.findIndex((_, k) => Math.abs(x - this.ox(k)) < 58 && Math.abs(y - this.oy) < 40); }
  ox(k) { return (k - 1) * Math.min(130, this.run.fw / 3.1); }
  stuck() {
    if (this.boxes > 0 && this.cells.includes(-1)) return false; const n = {}; for (const v of this.cells) if (v >= 0) { n[v] = (n[v] || 0) + 1; if (n[v] > 1 && v < CHAIN.length - 1) return false; }
    return !this.orders.some(o => this.cells.includes(o.lv));
  }
  paint(c) { backdrop(c, this.run, '#fff0d4', '#ffd9c2'); }
  down(x, y) {
    if (this.over) return;
    if (hit(this.btn, x, y)) { if (this.spawn()) play('pop'); else play('no'); return this.end(); }
    const i = this.cellAt(x, y); if (i >= 0 && this.cells[i] >= 0) { this.drag = { i, lv: this.cells[i], x, y }; play('tap'); }
  }
  move(x, y) { if (this.drag) Object.assign(this.drag, { x, y }); }
  up(x, y) {
    const d = this.drag; this.drag = null; if (!d) return; const o = this.orderAt(x, y);
    if (o >= 0) { if (this.orders[o].lv !== d.lv) return play('no'); this.cells[d.i] = -1; this.run.add(VALUE[d.lv] * 2); this.boxes += 2 + d.lv; play('coin'); this.run.fx.stars(this.ox(o), this.oy, 8, 110); this.run.fx.word(`+${VALUE[d.lv] * 2}`, this.ox(o), this.oy - 40, { size: 30 }); this.orders[o] = this.order(); return this.end(); }
    const j = this.cellAt(x, y); if (j < 0 || j === d.i) return;
    if (this.cells[j] === d.lv && d.lv < CHAIN.length - 1) { this.cells[j] = d.lv + 1; this.cells[d.i] = -1; this.pop.set(j, 1); this.run.add(VALUE[d.lv]); play('star'); this.run.fx.stars(this.x0 + (j % COLS + 0.5) * this.z, this.y0 + (Math.floor(j / COLS) + 0.5) * this.z, 5, 80); }
    else if (this.cells[j] < 0) { this.cells[j] = d.lv; this.cells[d.i] = -1; play('tap'); } else { [this.cells[j], this.cells[d.i]] = [this.cells[d.i], this.cells[j]]; play('tap'); }
    this.end();
  }
  end() { if (!this.over && this.stuck()) { this.over = true; play('over'); this.run.fx.word('Keine Züge mehr', 0, -this.run.h / 2, { size: 38, life: 1.2 }); this.run.end(); } }
  update(dt) { this.t += dt; for (const [k, v] of this.pop) { if (v - dt * 4 <= 0) this.pop.delete(k); else this.pop.set(k, v - dt * 4); } for (const o of this.orders) o.pop = Math.max(0, o.pop - dt * 3); }
  draw(c) {
    const { z, x0, y0 } = this;
    this.orders.forEach((o, k) => at(c, this.ox(k), this.oy, () => { c.scale(1 + o.pop * 0.2, 1 + o.pop * 0.2); cel(c, R(-56, -38, 112, 76, 18), '#fffaf0', '#ecd9b6', -3, -4, 4.5); c.drawImage(this.pics[o.lv], -52, -34, 64, 64); say(c, `+${VALUE[o.lv] * 2}`, 28, 2, 20); }));
    say(c, 'Bestellungen', 0, this.oy - 56, 20);
    for (let i = 0; i < COLS * ROWS; i++) {
      const x = x0 + (i % COLS) * z, y = y0 + Math.floor(i / COLS) * z, lv = this.cells[i], p = this.pop.get(i) || 0;
      flat(c, R(x + 3, y + 3, z - 6, z - 6, z * 0.22), '#ffffff', 0.55); line(c, R(x + 3, y + 3, z - 6, z - 6, z * 0.22), 2.5, 'rgba(59,35,23,.25)');
      if (lv >= 0 && !(this.drag && this.drag.i === i)) { const s = 1 + Math.sin(p * Math.PI) * 0.2; c.drawImage(this.pics[lv], x + z / 2 - z * 0.42 * s, y + z / 2 - z * 0.42 * s, z * 0.84 * s, z * 0.84 * s); }
    }
    this.btn.text = this.boxes ? `Neue Kiste (${this.boxes})` : 'Keine Kisten mehr'; button(c, this.btn, this.boxes > 0 && this.cells.includes(-1));
    if (this.drag) c.drawImage(this.pics[this.drag.lv], this.drag.x - z * 0.5, this.drag.y - z * 0.8, z, z);
  }
}

export const werkstatt = {
  name: 'Snackwerkstatt', unit: 'Punkte', short: 'Mach aus zwei eins!', lives: 0, timed: false, Play,
  how: 'Zieh zwei gleiche Snacks aufeinander, dann wird ein besserer daraus. Zieh einen Snack auf eine passende Bestellung, das bringt Punkte und neue Kisten. Geht nichts mehr, ist die Runde vorbei.',
  thumb(c, w, h) {
    c.fillStyle = '#fff0d4'; c.fillRect(0, 0, w, h);
    const tile = (x, y, id, s = 0.34) => at(c, x, y, () => { cel(c, R(-24, -24, 48, 48, 10), '#ffffff', '#f0e2c8', -2, -2, 3); c.scale(s, s); FOOD[id].draw(c); });
    tile(46, 54, 'apfel'); tile(98, 54, 'apfel'); tile(152, 54, 'banane'); line(c, 'M64 54 H80', 4); line(c, 'M74 46 L82 54 L74 62', 4); line(c, 'M118 54 H132', 4); line(c, 'M126 46 L134 54 L126 62', 4);
  },
};
