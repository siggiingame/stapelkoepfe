// Entenflucht: Jede Badeente schwimmt in ihre Blickrichtung los. Tipp sie in der richtigen Reihenfolge an.

import { INK, P, E, R, ink, line, flat, inside, at, cel, clamp, backdrop, say, board, sprite } from './kit.js';
import { pfeileLevel, clearPath, DIRS } from './levels.js';
import { play } from '../sound.js';

const TINTS = [['#ffd23f', '#e8a317'], ['#ff9fc0', '#e0709a'], ['#8fd8ff', '#4fa8d8'], ['#9be08a', '#5fb35a']];
/** Eine Ente von oben, sie schaut nach oben. */
function duck(c, [a, b]) {
  cel(c, E(0, 8, 24, 26), a, b, -4, -4); cel(c, E(0, -16, 15, 14), a, b, -3, -3);
  cel(c, P('M-8 -27 Q0 -42 8 -27 Q0 -24 -8 -27Z'), '#ff8a2b', '#d96a14', -1, -1, 3.5); flat(c, E(-7, -18, 2.6), INK); flat(c, E(7, -18, 2.6), INK);
  line(c, 'M-16 10 Q-10 22 -2 26 M16 10 Q10 22 2 26', 3, b);
}

class Play {
  constructor(run) {
    this.run = run; this.t = 0; const lv = pfeileLevel(run.seed, run.level); Object.assign(this, lv); this.left = this.grid.filter(d => d >= 0).length; this.gone = []; this.shake = new Map(); this.done = false;
    this.pics = TINTS.map(t => sprite(70, 80, run.u * run.d, c => duck(c, t))); this.layout();
  }
  layout() { this.b = board(this.run, this.cols, this.rows, 30, 62); }
  resize() { this.layout(); }
  paint(c) {
    const { run } = this, { z, x0, y0, cols, rows } = this.b; backdrop(c, run, '#a8e4f0', '#e6f7ff', 'rgba(255,255,255,.5)');
    cel(c, R(x0 - 12, y0 - 12, cols * z + 24, rows * z + 24, 26), '#6fd0ea', '#4fb3d8', 0, 0, 5);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) flat(c, E(x0 + (i + 0.5) * z, y0 + (j + 0.5) * z, z * 0.12), '#ffffff', 0.4);
  }
  cell(x, y) { const { z, x0, y0, cols, rows } = this.b, i = Math.floor((x - x0) / z), j = Math.floor((y - y0) / z); return i >= 0 && j >= 0 && i < cols && j < rows ? j * cols + i : -1; }
  move() {}
  down(x, y) {
    if (this.done) return; const k = this.cell(x, y); if (k < 0 || this.grid[k] < 0) return;
    const d = this.grid[k], i = k % this.cols, j = Math.floor(k / this.cols);
    if (!clearPath(this.grid, this.cols, this.rows, i, j, d)) { this.shake.set(k, 1); play('no'); this.run.hurt(); return; }
    this.grid[k] = -1; this.gone.push({ i, j, d, k, t: 0 }); this.left--; play('pop'); this.run.fx.stars(this.b.x0 + (i + 0.5) * this.b.z, this.b.y0 + (j + 0.5) * this.b.z, 4, 70);
    if (!this.left) { this.done = true; setTimeout(() => this.run.solve(), 500); }
  }
  update(dt) {
    this.t += dt; for (const g of this.gone) g.t += dt; this.gone = this.gone.filter(g => g.t < 1.2);
    for (const [k, v] of this.shake) { if (v - dt * 3 <= 0) this.shake.delete(k); else this.shake.set(k, v - dt * 3); }
  }
  draw(c) {
    const { z, x0, y0, cols } = this.b, s = z / 72;
    this.grid.forEach((d, k) => { if (d < 0) return; const i = k % cols, j = Math.floor(k / cols), sh = this.shake.get(k) || 0;
      this.pics[(i * 3 + j) % 4].draw(c, x0 + (i + 0.5) * z + Math.sin(sh * 30) * 4 * sh, y0 + (j + 0.5) * z + Math.sin(this.t * 2 + k) * 1.5, d * Math.PI / 2, s); });
    for (const g of this.gone) { const [dx, dy] = DIRS[g.d], m = g.t * g.t * 900 + g.t * 300; c.save(); c.globalAlpha = clamp(1.2 - g.t); this.pics[(g.i * 3 + g.j) % 4].draw(c, x0 + (g.i + 0.5) * z + dx * m, y0 + (g.j + 0.5) * z + dy * m, g.d * Math.PI / 2, s); c.restore(); }
    say(c, `Noch ${this.left} ${this.left === 1 ? 'Ente' : 'Enten'}`, 0, -this.run.bot - 30, 24);
  }
}

export const pfeile = {
  name: 'Entenflucht', unit: 'Stufen', short: 'Lass die Enten raus!', lives: 3, timed: false, puzzle: true, Play,
  how: 'Jede Ente schwimmt in die Richtung, in die sie schaut. Tipp sie nur an, wenn ihr Weg bis zum Rand frei ist. Stößt eine an, kostet das ein Herz.',
  thumb(c, w, h) {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#a8e4f0'); g.addColorStop(1, '#e6f7ff'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    [[50, 52, 1, 0], [100, 30, 0, 1], [100, 76, 2, 2], [148, 52, 3, 3]].forEach(([x, y, d, t]) => at(c, x, y, () => duck(c, TINTS[t]), d * Math.PI / 2, 0.6));
  },
};
