// Gemeinsamer Unterbau für die Stapelrätsel: Kacheln liegen in Ebenen übereinander.

import { INK, R, E, flat, line, cel, clamp, button, hit, backdrop, say } from './kit.js';
import { stackLevel, isFree } from './levels.js';
import { seeded } from './kit.js';
import { play } from '../sound.js';

export class Stack {
  /** k: wie viele gleiche zusammengehören. pics: Liste von Bildern (Leinwänden) für die Sorten. */
  constructor(run, k, pics, colors) {
    this.run = run; this.k = k; this.pairs = k === 2; this.t = 0; this.colors = colors;
    const lv = stackLevel(run.seed, run.level, k, pics.length); this.tiles = lv.tiles.map(t => ({ ...t, pop: 0, shake: 0 })); this.pics = pics; this.left = this.tiles.length; this.done = false;
    this.layout();
  }
  layout() {
    const { run } = this, xs = this.tiles.map(t => t.x), ys = this.tiles.map(t => t.y), minX = Math.min(...xs), maxX = Math.max(...xs) + 2, minY = Math.min(...ys), maxY = Math.max(...ys) + 2;
    const room = run.h - run.top - run.bot - this.below(), z = Math.min(36, (run.fw - 24) / (maxX - minX), room / (maxY - minY + 1));
    this.z = z; this.ox = -((minX + maxX) / 2) * z; this.oy = -run.h + run.top + 10 + (room - (maxY - minY) * z) / 2 - minY * z;
  }
  below() { return 150; }
  resize() { this.layout(); }
  pos(t) { const d = t.l * this.z * 0.14; return [this.ox + (t.x + 1) * this.z - d, this.oy + (t.y + 1) * this.z - d]; }
  at(x, y) {
    let best = null; for (const t of this.tiles) { if (t.gone) continue; const [px, py] = this.pos(t); if (Math.abs(x - px) < this.z * 0.98 && Math.abs(y - py) < this.z * 0.98 && (!best || t.l > best.l)) best = t; } return best;
  }
  free(t) { return isFree(t, this.tiles, this.pairs); }
  paint(c) { backdrop(c, this.run, this.colors[0], this.colors[1]); }
  move() {}
  update(dt) { this.t += dt; for (const t of this.tiles) { t.pop = Math.max(0, t.pop - dt * 3); t.shake = Math.max(0, t.shake - dt * 3); } }
  tile(c, t, x, y, s = 1, alpha = 1) {
    const z = this.z * s, dim = !t.gone && !this.free(t);
    c.save(); c.globalAlpha = alpha; c.translate(x, y);
    flat(c, R(-z + 3, -z + 5, z * 2 - 2, z * 2 - 2, z * 0.4), INK, 0.25); cel(c, R(-z + 1, -z + 1, z * 2 - 2, z * 2 - 2, z * 0.4), t.sel ? '#fff2a8' : '#fffaf0', '#e9d8b8', -3, -4, 4);
    c.drawImage(this.pics[t.kind], -z * 0.82, -z * 0.82, z * 1.64, z * 1.64);
    if (dim) flat(c, R(-z + 1, -z + 1, z * 2 - 2, z * 2 - 2, z * 0.4), '#4a3a5a', 0.38);
    c.restore();
  }
  drawTiles(c) {
    for (const t of [...this.tiles].sort((a, b) => a.l - b.l || a.y - b.y || a.x - b.x)) {
      if (t.gone && t.pop <= 0) continue; const [x, y] = this.pos(t), sh = Math.sin(t.shake * 30) * 4 * t.shake;
      if (t.gone) this.tile(c, t, x, y, 1 + (1 - t.pop) * 0.4, t.pop); else this.tile(c, t, x + sh, y);
    }
  }
  /** Gibt jeder übrigen Kachel eine neue Sorte, so dass das Rätsel weiter lösbar bleibt. */
  reshuffle(seed) {
    const rest = this.tiles.filter(t => !t.gone), rnd = seeded(seed);
    for (let tries = 0; tries < 40; tries++) {
      const kinds = rest.map(t => t.kind), copy = rest.map(t => ({ ...t, gone: false })), order = []; let ok = true;
      while (copy.some(t => !t.gone)) { const free = copy.filter(t => !t.gone && isFree(t, copy, true)); if (free.length < 2) { ok = false; break; } const a = free.splice(Math.floor(rnd() * free.length), 1)[0], b = free[Math.floor(rnd() * free.length)]; a.gone = b.gone = true; order.push([copy.indexOf(a), copy.indexOf(b)]); }
      if (!ok) continue; const pool = []; for (let i = 0; i < kinds.length; i++) pool.push(kinds[i]);
      const byKind = {}; for (const q of pool) byKind[q] = (byKind[q] || 0) + 1; const pairs = []; for (const [q, n] of Object.entries(byKind)) for (let i = 0; i < n / 2; i++) pairs.push(+q);
      order.forEach(([a, b], i) => { rest[a].kind = rest[b].kind = pairs[i]; }); return true;
    }
    return false;
  }
}

export { button, hit, say, play };
