// Kistenpacker: Kisten auf das 8x8-Lager ziehen. Volle Reihen und Spalten werden abgeholt.

import { INK, R, E, flat, line, cel, at, clamp, backdrop, say, seeded } from './kit.js';
import { SHAPES, N, fits, place, kisteTray } from './levels.js';
import { play } from '../sound.js';

const WOOD = [['#e8b56a', '#c98a4a'], ['#ff9f8a', '#e0705a'], ['#8fd8a0', '#5fb070'], ['#8fc8ff', '#5a98d8'], ['#d8a8ff', '#a878d8'], ['#ffd86a', '#e0b030']];
function crate(c, x, y, z, k, a = 1) {
  const [base, shade] = WOOD[(k - 1) % WOOD.length]; c.save(); c.globalAlpha = a; const p = R(x + 1.5, y + 1.5, z - 3, z - 3, z * 0.18);
  cel(c, p, base, shade, -2, -3, 3); line(c, `M${x + z * 0.22} ${y + z * 0.3} H${x + z * 0.78} M${x + z * 0.22} ${y + z * 0.7} H${x + z * 0.78}`, 2.4, shade); c.restore();
}

class Play {
  constructor(run) {
    this.run = run; this.t = 0; this.grid = new Array(N * N).fill(0); this.rnd = seeded(Date.now() & 0xffff); this.drag = null; this.flash = []; this.combo = 0; this.placed = 0;
    this.layout(); this.refill();
  }
  layout() {
    const { run } = this, room = run.h - run.top - run.bot - 30, z = Math.min(46, (run.fw - 20) / N, (room - 150) / N);
    this.z = z; this.x0 = -N * z / 2; this.y0 = -run.h + run.top + 10; this.ty = this.y0 + N * z + Math.min(110, (room - N * z) / 2 + 20);
  }
  resize() { this.layout(); }
  refill() { const hard = clamp(this.placed / 120); this.tray = kisteTray(this.grid, this.rnd, hard).map((s, i) => ({ s, k: 1 + ((s + i) % WOOD.length), i })); this.check(); }
  slotX(i) { return (i - 1) * this.run.fw / 3.1; }
  check() { if (!this.tray.some(p => p && this.canPlace(SHAPES[p.s]))) { this.over = true; play('over'); this.run.fx.word('Kein Platz mehr!', 0, -this.run.h / 2, { size: 40, life: 1.2 }); this.run.end(); } }
  canPlace(shape) { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (fits(this.grid, shape, x, y)) return true; return false; }
  paint(c) { backdrop(c, this.run, '#ffe6c2', '#f5d0a8', 'rgba(255,255,255,.3)'); const { z, x0, y0 } = this; cel(c, R(x0 - 10, y0 - 10, N * z + 20, N * z + 20, 18), '#a86a32', '#8a5226', 0, 0, 5); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) flat(c, R(x0 + i * z + 2, y0 + j * z + 2, z - 4, z - 4, z * 0.16), (i + j) % 2 ? '#c98a4a' : '#bf8142'); }
  /** Wo das gezogene Teil landen würde. */
  target(d) { const sh = SHAPES[d.p.s], w = Math.max(...sh.map(q => q[0])) + 1, h = Math.max(...sh.map(q => q[1])) + 1; const gx = Math.round((d.x - this.x0) / this.z - w / 2), gy = Math.round((d.y - this.y0) / this.z - h / 2); return fits(this.grid, sh, gx, gy) ? [gx, gy] : null; }
  down(x, y) {
    if (this.over) return; const i = this.tray.findIndex((p, k) => p && Math.abs(x - this.slotX(k)) < this.run.fw / 6.5 && Math.abs(y - this.ty) < 70); if (i < 0) return;
    this.drag = { p: this.tray[i], i, x, y: y - this.z * 2.2, fx: x, fy: y }; play('tap');
  }
  move(x, y) { if (this.drag) { this.drag.x = x; this.drag.y = y - this.z * 2.2; } }
  up() {
    const d = this.drag; this.drag = null; if (!d || this.over) return; const at = this.target(d); if (!at) return play('no');
    const r = place(this.grid, SHAPES[d.p.s], at[0], at[1], d.p.k); this.tray[d.i] = null; this.placed++;
    let pts = SHAPES[d.p.s].length; play('pop');
    if (r.lines) { this.combo++; pts += r.lines * 10 * r.lines + (this.combo - 1) * 5; play('star'); for (const j of r.rows) this.flash.push({ row: j, t: 0.5 }); for (const i of r.cols) this.flash.push({ col: i, t: 0.5 }); this.run.fx.word(r.lines > 1 ? `${r.lines} auf einmal!` : 'Abgeholt!', 0, this.y0 + N * this.z / 2, { size: 34, life: 0.8 }); }
    else this.combo = 0;
    this.run.add(pts); if (this.tray.every(p => !p)) this.refill(); else this.check();
  }
  update(dt) { this.t += dt; this.flash = this.flash.filter(f => (f.t -= dt) > 0); }
  draw(c) {
    const { z, x0, y0 } = this;
    this.grid.forEach((k, i) => { if (k) crate(c, x0 + (i % N) * z, y0 + Math.floor(i / N) * z, z, k); });
    for (const f of this.flash) { c.save(); c.globalAlpha = f.t * 1.6; c.fillStyle = '#fff6c0'; if (f.row !== undefined) c.fillRect(x0, y0 + f.row * z, N * z, z); else c.fillRect(x0 + f.col * z, y0, z, N * z); c.restore(); }
    const d = this.drag, at = d && this.target(d);
    if (at) for (const [dx, dy] of SHAPES[d.p.s]) crate(c, x0 + (at[0] + dx) * z, y0 + (at[1] + dy) * z, z, d.p.k, 0.35);
    this.tray.forEach((p, i) => { if (!p || p === d?.p) return; this.piece(c, p, this.slotX(i), this.ty, z * 0.55, this.canPlace(SHAPES[p.s]) ? 1 : 0.35); });
    if (d) this.piece(c, d.p, d.x, d.y, z, 1);
  }
  piece(c, p, cx, cy, z, a) { const sh = SHAPES[p.s], w = Math.max(...sh.map(q => q[0])) + 1, h = Math.max(...sh.map(q => q[1])) + 1; for (const [dx, dy] of sh) crate(c, cx + (dx - w / 2) * z, cy + (dy - h / 2) * z, z, p.k, a); }
}

export const kiste = {
  name: 'Kistenpacker', unit: 'Punkte', short: 'Pack das Lager voll!', lives: 0, timed: false, Play,
  how: 'Zieh die Kisten aufs Lager. Ist eine Reihe oder Spalte voll, wird sie abgeholt. Passt keine Kiste mehr hinein, ist die Runde vorbei.',
  thumb(c, w, h) {
    c.fillStyle = '#ffe6c2'; c.fillRect(0, 0, w, h); const z = 18, x0 = 26, y0 = 14;
    cel(c, R(x0 - 4, y0 - 4, 8 * z + 8, 4 * z + 8, 8), '#a86a32', '#8a5226', 0, 0, 3);
    [[0, 3, 1], [1, 3, 1], [2, 3, 2], [3, 3, 2], [4, 3, 3], [5, 3, 3], [6, 3, 4], [0, 2, 1], [1, 2, 5], [5, 2, 6], [7, 2, 2], [3, 1, 3], [4, 1, 3], [4, 0, 3]].forEach(([i, j, k]) => crate(c, x0 + i * z, y0 + j * z, z, k));
    for (const [i, j] of [[7, 3]]) crate(c, x0 + i * z, y0 + j * z - 10, z, 5);
  },
};
