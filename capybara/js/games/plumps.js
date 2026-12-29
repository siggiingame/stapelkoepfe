// Quell-Plumps: Kleine Capys plumpsen in die heiße Quelle. Zwei gleiche, die sich berühren, werden ein größeres.

import { INK, P, E, R, ink, line, flat, inside, at, cel, clamp, lerp, rand, sprite, say } from './kit.js';
import { coatOf } from '../coat.js';
import { play } from '../sound.js';

const FURS = ['vanille', 'honig', 'erdbeer', 'minze', 'himmel', 'klassisch', 'nebel', 'schoko', 'lavendel', 'galaxie'];
const RAD = FURS.map((_, i) => 17 + i * 8.5), VALUE = FURS.map((_, i) => (i + 1) * (i + 2) / 2), DROP = 5, G = 1500;

/** Ein rundes Capy, von vorne. r ist der Radius. */
function ball(c, fur, r, happy) {
  const f = coatOf({ fur }); c.scale(r / 50, r / 50);
  for (const s of [-1, 1]) cel(c, E(s * 30, -40, 11, 10), f.base, f.shade, -2, -2, 4);
  cel(c, E(0, 0, 50), f.base, f.shade, -6, -6, 5); flat(c, E(-14, -22, 14, 8, -0.5), '#fff', 0.35);
  cel(c, E(0, 14, 22, 15), f.light, f.shade, -2, -2, 3.5); flat(c, E(-7, 10, 3, 2.4), INK); flat(c, E(7, 10, 3, 2.4), INK);
  if (happy) line(c, 'M-24 -8 Q-17 -15 -10 -8 M10 -8 Q17 -15 24 -8', 4); else { flat(c, E(-17, -8, 6, 7), INK); flat(c, E(17, -8, 6, 7), INK); flat(c, E(-15, -11, 2.2), '#fff'); flat(c, E(19, -11, 2.2), '#fff'); }
  flat(c, E(-32, 8, 7, 4), '#ff9db0', 0.7); flat(c, E(32, 8, 7, 4), '#ff9db0', 0.7); line(c, 'M-5 24 Q0 28 5 24', 3);
}

class Play {
  constructor(run) {
    this.run = run; this.t = 0; this.balls = []; this.aim = 0; this.wait = 0; this.danger = 0; this.best = 0; this.next = this.pickLv(); this.cur = this.pickLv();
    const s = run.u * run.d; this.pics = FURS.map((f, i) => [sprite(RAD[i] * 2 + 12, RAD[i] * 2 + 30, s, c => ball(c, f, RAD[i], false), RAD[i] + 6, RAD[i] + 22), sprite(RAD[i] * 2 + 12, RAD[i] * 2 + 30, s, c => ball(c, f, RAD[i], true), RAD[i] + 6, RAD[i] + 22)]);
    this.layout();
  }
  pickLv() { return Math.floor(Math.random() * Math.min(DROP, 3 + this.best)); }
  layout() { const { run } = this; this.hw = Math.min(run.fw / 2 - 14, 200); this.floor = -run.bot - 36; this.top = Math.max(-run.h + run.top + 120, this.floor - 560); this.line = this.top + 40; }
  resize() { this.layout(); for (const b of this.balls) b.x = clamp(b.x, -this.hw + b.r, this.hw - b.r); }
  paint(c) {
    const { run } = this, g = c.createLinearGradient(0, -run.h, 0, 0); g.addColorStop(0, '#cfeee8'); g.addColorStop(1, '#f7e6d0'); c.fillStyle = g; c.fillRect(-run.w / 2, -run.h, run.w, run.h);
    for (const [x, s] of [[-0.42, 1], [0.4, 0.8]]) at(c, x * run.w, this.top - 40, () => { cel(c, E(0, 0, 60, 34), '#a8a2b0', '#8a8494', -4, -4, 4.5); }, 0, s);
    const pool = R(-this.hw - 10, this.top, this.hw * 2 + 20, this.floor - this.top + 14, 30); cel(c, pool, '#7fd6e6', '#5ab8d0', 0, 0, 5);
    inside(c, pool, () => { c.globalAlpha = 0.25; for (let y = this.top + 30; y < this.floor; y += 38) line(c, `M${-this.hw} ${y} Q${-this.hw / 2} ${y - 8} 0 ${y} T${this.hw} ${y}`, 4, '#ffffff'); });
    for (let x = -this.hw - 20; x <= this.hw + 20; x += 30) cel(c, E(x, this.floor + 16, 19, 13), '#b0aab8', '#8a8494', -2, -2, 4);
  }
  move(x) { this.aim = clamp(x, -this.hw + RAD[this.cur], this.hw - RAD[this.cur]); }
  down(x) { this.move(x); }
  up(x) {
    if (this.wait > 0 || this.over) return; this.move(x); const lv = this.cur;
    this.balls.push({ x: this.aim, y: this.top + 10, vx: 0, vy: 0, lv, r: RAD[lv], age: 0, joy: 0 }); this.cur = this.next; this.next = this.pickLv(); this.wait = 0.45; play('jump');
  }
  update(dt) {
    this.t += dt; this.wait -= dt; const steps = 3, h = dt / steps;
    for (let s = 0; s < steps; s++) {
      for (const b of this.balls) { b.vy += G * h; b.vx *= Math.pow(0.4, h); b.vy *= Math.pow(0.7, h); b.x += b.vx * h; b.y += b.vy * h;
        if (b.y + b.r > this.floor) { b.y = this.floor - b.r; b.vy *= -0.15; b.vx *= 0.9; } if (b.x - b.r < -this.hw) { b.x = -this.hw + b.r; b.vx *= -0.3; } if (b.x + b.r > this.hw) { b.x = this.hw - b.r; b.vx *= -0.3; } }
      for (let i = 0; i < this.balls.length; i++) for (let j = i + 1; j < this.balls.length; j++) {
        const a = this.balls[i], b = this.balls[j]; if (a.gone || b.gone) continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01, o = a.r + b.r - d; if (o <= 0) continue;
        if (a.lv === b.lv) { this.merge(a, b); continue; }
        const nx = dx / d, ny = dy / d, ma = a.r * a.r, mb = b.r * b.r, k = o / (ma + mb); a.x -= nx * o * mb / (ma + mb); a.y -= ny * o * mb / (ma + mb); b.x += nx * o * ma / (ma + mb); b.y += ny * o * ma / (ma + mb);
        const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (rv < 0) { const imp = -rv * 1.1 / (1 / ma + 1 / mb); a.vx -= imp * nx / ma; a.vy -= imp * ny / ma; b.vx += imp * nx / mb; b.vy += imp * ny / mb; } void k;
      }
      this.balls = this.balls.filter(b => !b.gone);
    }
    for (const b of this.balls) { b.age += dt; b.joy = Math.max(0, b.joy - dt); }
    const high = this.balls.some(b => b.age > 1.2 && b.y - b.r < this.line && Math.abs(b.vy) < 120);
    this.danger = high ? this.danger + dt : Math.max(0, this.danger - dt * 2);
    if (this.danger > 1.3 && !this.over) { this.over = true; play('over'); this.run.fx.word('Die Quelle ist voll!', 0, -this.run.h / 2, { size: 38, life: 1.2 }); this.run.end(); }
  }
  merge(a, b) {
    a.gone = b.gone = true; const lv = a.lv + 1, x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
    if (lv < FURS.length) { this.balls.push({ x, y, vx: 0, vy: -120, lv, r: RAD[lv], age: 0.5, joy: 0.8 }); this.best = Math.max(this.best, lv); }
    else { this.run.fx.word('Riesen-Plumps!', x, y - 60, { size: 40 }); this.run.add(200); }
    this.run.add(VALUE[Math.min(lv, VALUE.length - 1)]); play(lv > 5 ? 'level' : 'star'); this.run.fx.stars(x, y, 6 + lv, 80 + lv * 10);
    if (lv >= 6) this.run.fx.word(lv >= 9 ? 'Galaktisch!' : 'Plumps!', x, y - 50, { size: 30 + lv * 2 });
  }
  draw(c) {
    const warn = this.danger > 0; c.save(); c.setLineDash([12, 10]); line(c, `M${-this.hw} ${this.line} H${this.hw}`, 4, warn && Math.sin(this.t * 14) > 0 ? '#ff5d6c' : 'rgba(255,255,255,.8)'); c.restore();
    for (const b of this.balls) this.pics[b.lv][b.joy > 0 ? 1 : 0].draw(c, b.x, b.y, Math.sin(b.age * 2 + b.lv) * 0.06);
    if (!this.over) { const r = RAD[this.cur], y = this.top - r - 8; c.save(); c.globalAlpha = 0.35; c.setLineDash([6, 10]); line(c, `M${this.aim} ${y + r} V${this.floor}`, 3, '#ffffff'); c.restore(); c.save(); c.globalAlpha = this.wait > 0 ? 0.5 : 1; this.pics[this.cur][0].draw(c, this.aim, y); c.restore(); }
    at(c, this.hw - 40, this.top - 96, () => { cel(c, E(0, 0, 32), '#fffaf0', '#ecd9b6', -2, -3, 4); this.pics[this.next][0].draw(c, 0, 0, 0, 22 / RAD[this.next]); }); say(c, 'Als Nächstes', this.hw - 40, this.top - 140, 16);
  }
}

export const plumps = {
  name: 'Quell-Plumps', unit: 'Punkte', short: 'Lass Capys verschmelzen!', lives: 0, timed: false, Play,
  how: 'Zieh nach links oder rechts und lass los: Ein Capy plumpst in die Quelle. Berühren sich zwei gleiche, werden sie ein größeres. Bleibt zu lange etwas über der Linie, ist die Runde vorbei.',
  thumb(c, w, h) {
    c.fillStyle = '#cfeee8'; c.fillRect(0, 0, w, h); cel(c, R(16, 30, w - 32, h - 34, 18), '#7fd6e6', '#5ab8d0', 0, 0, 4);
    for (const [x, y, i] of [[52, 78, 5], [100, 82, 3], [134, 80, 1], [80, 50, 2], [120, 48, 0]]) at(c, x, y, () => ball(c, FURS[i], RAD[i] * 0.9, i === 5));
  },
};
