// Kistenpacker: Kisten auf das 8x8-Lager ziehen. Volle Reihen und Spalten werden abgeholt.

import { INK, R, E, flat, line, cel, at, clamp, backdrop, say, seeded } from './kit.js';
import { SHAPES, N, fits, place, kisteTray } from './levels.js';
import { play } from '../sound.js';

const WOOD = [['#e8b56a', '#c98a4a'], ['#ff9f8a', '#e0705a'], ['#8fd8a0', '#5fb070'], ['#8fc8ff', '#5a98d8'], ['#d8a8ff', '#a878d8'], ['#ffd86a', '#e0b030']];
function crate(c, x, y, z, k, a = 1) {
  const [base, shade] = WOOD[(k - 1) % WOOD.length]; c.save(); c.globalAlpha = a; const p = R(x + 1.5, y + 1.5, z - 3, z - 3, z * 0.18);
  cel(c, p, base, shade, -2, -3, 3); line(c, `M${x + z * 0.22} ${y + z * 0.3} H${x + z * 0.78} M${x + z * 0.22} ${y + z * 0.7} H${x + z * 0.78}`, 2.4, shade); c.restore();
}

const ease = t => 1 - Math.pow(1 - clamp(t), 3);
/** Kurzer Federschwung: schießt etwas über das Ziel und pendelt zurück. */
const spring = t => { t = clamp(t); return 1 + Math.sin(t * Math.PI) * 0.22 * (1 - t); };

class Play {
  constructor(run) {
    this.run = run; this.t = 0; this.grid = new Array(N * N).fill(0); this.rnd = seeded(Date.now() & 0xffff); this.drag = null; this.combo = 0; this.placed = 0;
    // Animationen: frisch gesetzte Kisten, wegfliegende Kisten, Leuchtstreifen, zurückfliegende Teile, Füllstand des Fachs
    this.pops = new Map(); this.bursts = []; this.sweeps = []; this.back = null; this.lift = 0; this.dead = -1; this.preview = null;
    this.layout(); this.refill();
  }
  layout() {
    const { run } = this, room = run.h - run.top - run.bot - 30, z = Math.min(46, (run.fw - 20) / N, (room - 150) / N);
    this.z = z; this.x0 = -N * z / 2; this.y0 = -run.h + run.top + 10; this.ty = this.y0 + N * z + Math.min(110, (room - N * z) / 2 + 20);
  }
  resize() { this.layout(); }
  refill() { const hard = clamp(this.placed / 50); this.tray = kisteTray(this.grid, this.rnd, hard).map((s, i) => ({ s, k: 1 + ((s + i) % WOOD.length), i, born: this.t + i * 0.08 })); play('whoosh'); this.check(); }
  slotX(i) { return (i - 1) * this.run.fw / 3.1; }
  check() {
    if (this.tray.some(p => p && this.canPlace(SHAPES[p.s]))) return;
    // Das Spiel endet erst, wenn das Lager grau geworden ist, sonst bliebe das Bild mitten in der Animation stehen.
    this.over = true; this.dead = 0; play('over'); this.run.fx.word('Kein Platz mehr!', 0, -this.run.h / 2, { size: 40, life: 1.4 });
  }
  canPlace(shape) { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (fits(this.grid, shape, x, y)) return true; return false; }
  paint(c) { backdrop(c, this.run, '#ffe6c2', '#f5d0a8', 'rgba(255,255,255,.3)'); const { z, x0, y0 } = this; cel(c, R(x0 - 10, y0 - 10, N * z + 20, N * z + 20, 18), '#a86a32', '#8a5226', 0, 0, 5); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) flat(c, R(x0 + i * z + 2, y0 + j * z + 2, z - 4, z - 4, z * 0.16), (i + j) % 2 ? '#c98a4a' : '#bf8142'); }
  /** Wo das gezogene Teil landen würde. */
  target(d) { const sh = SHAPES[d.p.s], w = Math.max(...sh.map(q => q[0])) + 1, h = Math.max(...sh.map(q => q[1])) + 1; const gx = Math.round((d.x - this.x0) / this.z - w / 2), gy = Math.round((d.y - this.y0) / this.z - h / 2); return fits(this.grid, sh, gx, gy) ? [gx, gy] : null; }
  /** Welche Reihen und Spalten voll würden, wenn das Teil hier landet. Wird nur neu gerechnet, wenn sich das Ziel ändert. */
  ahead(d, at) {
    const key = at && `${d.p.s}:${at[0]}:${at[1]}`; if (this.preview?.key === key) return this.preview;
    let cells = new Set(); if (at) { const g = [...this.grid], r = place(g, SHAPES[d.p.s], at[0], at[1], d.p.k); for (const j of r.rows) for (let i = 0; i < N; i++) cells.add(j * N + i); for (const i of r.cols) for (let j = 0; j < N; j++) cells.add(j * N + i); }
    return (this.preview = { key, cells });
  }
  down(x, y) {
    if (this.over) return; const i = this.tray.findIndex((p, k) => p && Math.abs(x - this.slotX(k)) < this.run.fw / 6.5 && Math.abs(y - this.ty) < 70); if (i < 0) return;
    this.drag = { p: this.tray[i], i, x, y: y - this.z * 2.2, fx: this.slotX(i), fy: this.ty }; this.lift = 0; this.back = null; play('tap');
  }
  move(x, y) { if (this.drag) { this.drag.x = x; this.drag.y = y - this.z * 2.2; } }
  up() {
    const d = this.drag; this.drag = null; this.preview = null; if (!d || this.over) return; const at = this.target(d);
    if (!at) { this.back = { p: d.p, x: d.x, y: d.y, i: d.i, t: 0 }; return play('no'); }
    const sh = SHAPES[d.p.s], before = [...this.grid]; for (const [dx, dy] of sh) before[(at[1] + dy) * N + at[0] + dx] = d.p.k;
    const r = place(this.grid, sh, at[0], at[1], d.p.k); this.tray[d.i] = null; this.placed++;
    for (const [dx, dy] of sh) this.pops.set((at[1] + dy) * N + at[0] + dx, this.t);
    let pts = sh.length; play('pop');
    const cx = clamp(this.x0 + (at[0] + 1) * this.z, this.x0 + 40, -this.x0 - 40), cy = this.y0 + (at[1] + 0.5) * this.z;
    if (r.lines) {
      this.combo++; pts += r.lines * 10 * r.lines + (this.combo - 1) * 5;
      this.blast(before, r); play(r.lines > 1 ? 'yay' : 'star');
      if (r.lines > 1) this.run.shake(4 + r.lines * 2);
      const mid = this.y0 + N * this.z / 2;
      this.run.fx.word(r.lines > 2 ? 'Wahnsinn!' : r.lines > 1 ? 'Super!' : 'Abgeholt!', 0, mid - 30, { size: 30 + r.lines * 6, life: 0.9, burst: r.lines > 1 });
      if (this.combo > 1) this.run.fx.word(`Kombi x${this.combo}`, 0, mid + 30, { size: 30, col: '#ff8fc0', life: 0.9 });
      if (this.grid.every(v => !v)) { pts += 60; this.run.fx.word('Alles leer! +60', 0, mid + 80, { size: 34, col: '#8fd8ff', life: 1.2, burst: true }); this.run.fx.confetti(-this.run.w / 2, this.run.w / 2, -this.run.h + 60, 60); play('level'); }
    } else this.combo = 0;
    this.run.fx.word(`+${pts}`, cx, cy - 20, { size: 26, col: '#fffaf0', life: 0.7, rot: 0 });
    this.run.add(pts); if (this.tray.every(p => !p)) this.refill(); else this.check();
  }
  /** Volle Reihen leuchten auf, die Kisten springen heraus und drehen sich weg, von der Mitte der Linie nach außen. */
  blast(before, r) {
    const { z, x0, y0 } = this, hit = new Map();
    for (const j of r.rows) { this.sweeps.push({ row: j, t: 0 }); for (let i = 0; i < N; i++) hit.set(j * N + i, Math.abs(i - 3.5)); }
    for (const i of r.cols) { this.sweeps.push({ col: i, t: 0 }); for (let j = 0; j < N; j++) hit.set(j * N + i, Math.min(hit.get(j * N + i) ?? 9, Math.abs(j - 3.5))); }
    for (const [cell, dist] of hit) {
      const x = x0 + (cell % N + 0.5) * z, y = y0 + (Math.floor(cell / N) + 0.5) * z, side = (cell % N) < 4 ? -1 : 1;
      this.bursts.push({ x, y, k: before[cell], t: -dist * 0.035, vx: side * (60 + Math.random() * 140), vy: -260 - Math.random() * 160, rot: (Math.random() - 0.5) * 9 });
      this.pops.delete(cell);
    }
    setTimeout(() => { for (const b of this.bursts) if (b.t > 0 && b.t < 0.06) this.run.fx.stars(b.x, b.y, 3, 90); }, 60);
  }
  update(dt) {
    this.t += dt; this.lift = Math.min(1, this.lift + dt * 7);
    for (const b of this.bursts) { b.t += dt; if (b.t > 0) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 1400 * dt; } }
    this.bursts = this.bursts.filter(b => b.t < 0.9); this.sweeps = this.sweeps.filter(w => (w.t += dt) < 0.45);
    for (const [cell, t0] of this.pops) if (this.t - t0 > 0.4) this.pops.delete(cell);
    if (this.back && (this.back.t += dt) > 0.22) this.back = null;
    if (this.dead >= 0 && (this.dead += dt) > 1.1 && !this.run.over) this.run.end();
  }
  draw(c) {
    const { z, x0, y0 } = this, d = this.drag, spot = d && this.target(d), soon = d ? this.ahead(d, spot).cells : null;
    // Lager. Kisten, die gleich abgeholt würden, nehmen schon die Farbe des neuen Teils an und wippen.
    this.grid.forEach((k, i) => {
      if (!k) return; const x = x0 + (i % N) * z, y = y0 + Math.floor(i / N) * z, t0 = this.pops.get(i), grey = this.dead >= 0 && i / (N * N) < this.dead * 1.6;
      const s = t0 !== undefined ? spring((this.t - t0) / 0.4) : soon?.has(i) ? 1 + Math.sin(this.t * 14) * 0.04 : 1;
      at(c, x + z / 2, y + z / 2, () => { if (grey) { c.filter = 'grayscale(1) brightness(0.8)'; } crate(c, -z / 2, -z / 2, z, soon?.has(i) ? d.p.k : k); c.filter = 'none'; }, 0, s, s);
    });
    // Schatten des Teils, wo es landen würde
    if (spot) for (const [dx, dy] of SHAPES[d.p.s]) { const i = (spot[1] + dy) * N + spot[0] + dx; crate(c, x0 + (spot[0] + dx) * z, y0 + (spot[1] + dy) * z, z, d.p.k, soon.has(i) ? 0.8 : 0.4); }
    for (const w of this.sweeps) { const k = w.t / 0.45; c.save(); c.globalAlpha = (1 - k) * 0.9; c.fillStyle = '#fffbe0'; if (w.row !== undefined) c.fillRect(x0 - 6, y0 + (w.row + 0.5 - (1 - k) * 0.6) * z, N * z + 12, (1 - k) * 1.2 * z); else c.fillRect(x0 + (w.col + 0.5 - (1 - k) * 0.6) * z, y0 - 6, (1 - k) * 1.2 * z, N * z + 12); c.restore(); }
    for (const b of this.bursts) { if (b.t < 0) { crate(c, b.x - z / 2, b.y - z / 2, z, b.k); continue; } const s = Math.max(0.05, 1 - b.t * 1.1); at(c, b.x, b.y, () => crate(c, -z / 2, -z / 2, z, b.k, Math.min(1, 1.6 - b.t * 1.8)), b.rot * b.t, s, s); }
    // Fach mit den drei Teilen: neue schwingen herein, gesperrte sind blass
    this.tray.forEach((p, i) => {
      if (!p || p === d?.p) return; const k = ease((this.t - p.born) / 0.35); if (k <= 0) return;
      const ok = this.canPlace(SHAPES[p.s]), sc = z * 0.55 * spring((this.t - p.born) / 0.35);
      if (this.back?.p === p) { const q = ease(this.back.t / 0.22); return this.piece(c, p, this.back.x + (this.slotX(i) - this.back.x) * q, this.back.y + (this.ty - this.back.y) * q, z * (1 - 0.45 * q), 1); }
      this.piece(c, p, this.slotX(i), this.ty + (1 - k) * 60, sc, (ok ? 1 : 0.35) * k);
    });
    // Das gezogene Teil wächst beim Hochheben auf volle Größe und wirft einen Schatten
    if (d) { const zz = z * (0.55 + 0.45 * ease(this.lift)); c.save(); c.globalAlpha = 0.18; this.piece(c, d.p, d.x + 6, d.y + 10, zz, 1, '#3b2317'); c.restore(); this.piece(c, d.p, d.x, d.y, zz, 1); }
  }
  piece(c, p, cx, cy, z, a, shadow) { const sh = SHAPES[p.s], w = Math.max(...sh.map(q => q[0])) + 1, h = Math.max(...sh.map(q => q[1])) + 1; for (const [dx, dy] of sh) { const x = cx + (dx - w / 2) * z, y = cy + (dy - h / 2) * z; if (shadow) flat(c, R(x + 2, y + 2, z - 4, z - 4, z * 0.18), shadow); else crate(c, x, y, z, p.k, a); } }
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
