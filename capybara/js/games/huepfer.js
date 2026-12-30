// Wolkenhüpfer: von Wolke zu Wolke immer höher springen.

import { GAME_FACTOR } from '../rewards.js';
import { INK, TAU, P, E, ink, line, flat, inside, at, cel, starPath, clamp, lerp, rand, pick, sprite, mix } from './kit.js';
import { FOOD } from '../food.js';
import { tree, bush, bloom } from '../rooms.js';
import { drawCapy } from '../capy.js';
import { play } from '../sound.js';
import { buzz } from '../haptic.js';

const G = 1500, JUMP = 890, SPRING = 1560, Z = 0.36, METER = 50;
/** Himmelsfarben nach Höhe in Metern: oben, unten. */
const SKY = [[0, '#58c1f2', '#dff6fb'], [90, '#4a9fe6', '#ffe3b8'], [180, '#7a68c9', '#ff9f8a'], [280, '#2b2f7a', '#8a5fb8'], [400, '#12143f', '#3a357f'], [600, '#0a0b2a', '#241f5c']];

const CLOUD = P('M-46 6 C-64 6 -64 -16 -46 -17 C-42 -36 -14 -38 -6 -24 C6 -38 34 -34 34 -17 C54 -20 62 6 44 7 Q0 14 -46 6Z');
const face = (c, sad) => { flat(c, E(-10, -9, 3, 3.6), INK); flat(c, E(10, -9, 3, 3.6), INK); line(c, sad ? 'M-4 0 Q0 -4 4 0' : 'M-4 -4 Q0 0 4 -4', 2.4); flat(c, E(-18, -3, 4, 2.6), '#ff9db0', 0.8); flat(c, E(18, -3, 4, 2.6), '#ff9db0', 0.8); };
const puff = (c, a, b, sad) => { cel(c, CLOUD, a, b, -4, -5, 4.6); face(c, sad); };
function shroom(c) { cel(c, P('M-9 0 L-7 -16 H7 L9 0Z'), '#fff1da', '#e4cda6', -2, 0, 4); cel(c, P('M-27 -13 C-27 -36 27 -36 27 -13 Q0 -5 -27 -13Z'), '#ff5d6c', '#d13a4c', -4, -3, 4.5); for (const [x, y, r] of [[-12, -21, 4.4], [4, -26, 5], [15, -17, 3.4]]) flat(c, E(x, y, r, r * 0.8), '#fff'); }

class Play {
  constructor(run) {
    this.run = run; this.x = this.tx = 0; this.y = 0; this.v = JUMP; this.cam = 0; this.max = 0; this.t = 0; this.top = 0; this.plats = []; this.yuzus = []; this.stars = Array.from({ length: 60 }, () => [Math.random(), Math.random(), rand(1, 3), rand(TAU)]); this.drift = Array.from({ length: 5 }, () => ({ x: rand(-260, 260), y: rand(1), s: rand(0.5, 1.1), v: rand(4, 12) })); this.squash = 0; this.sv = 0; this.spin = 0; this.fall = false;
    const s = run.u * run.d; this.pics = { cloud: sprite(140, 70, s, c => puff(c, '#ffffff', '#cfe6f6'), 70, 48), mover: sprite(140, 70, s, c => puff(c, '#ffd9ea', '#f3a9c8'), 70, 48), frail: sprite(140, 70, s, c => puff(c, '#c9d0de', '#99a3b8', true), 70, 48), yuzu: sprite(110, 110, s * 0.42, c => FOOD.yuzu.draw(c)), shroom: sprite(70, 50, s, shroom, 35, 44) };
    while (this.top < run.h + 260) this.grow();
  }
  get floor() { return -Math.max(70, this.run.bot + 46); }
  /** Setzt die nächste Wolke. Weiter oben werden die Abstände größer und die Wolken tückischer. */
  grow() {
    const k = clamp(this.top / 9000), half = this.run.fw / 2 - 56, last = this.plats[this.plats.length - 1], y = this.top + lerp(125, 215, k) * rand(0.88, 1.08); let kind = 'cloud'; const r = Math.random();
    if (y > 450) { if (r < 0.16 + k * 0.36) kind = 'mover'; else if (r < 0.26 + k * 0.6 && last?.kind !== 'frail') kind = 'frail'; }
    const p = { kind, x: last ? clamp(last.x + rand(-230, 230), -half, half) : rand(-half, half), y, w: 92, dir: Math.random() < 0.5 ? -1 : 1, sp: rand(70, 110) + k * 100, dip: 0 }; if (kind === 'cloud' && y > 400 && Math.random() < 0.05) p.spring = true;
    this.plats.push(p); this.top = y; if (!p.spring && Math.random() < 0.34) this.yuzus.push({ x: clamp(p.x + rand(-60, 60), -half, half), y: y + rand(66, 120), t: rand(6) });
  }
  paint() {} move(x) { this.tx = clamp(x, -this.run.fw / 2 + 30, this.run.fw / 2 - 30); } down(x) { this.move(x); } resize() { this.move(this.tx); }

  update(dt) {
    const { run } = this; this.t += dt; if (run.steer) this.move(this.tx + run.steer * 560 * dt); this.sv += (-300 * this.squash - 14 * this.sv) * dt; this.squash += this.sv * dt; if (this.spin > 0) this.spin = Math.max(0, this.spin - dt * 1.5);
    this.x = lerp(this.x, this.tx, 1 - Math.pow(0.0006, dt)); const y0 = this.y; this.v -= G * dt; this.y += this.v * dt;
    for (const p of this.plats) { if (p.kind === 'mover') { p.x += p.dir * p.sp * dt; const m = run.fw / 2 - 54; if (Math.abs(p.x) > m) { p.x = clamp(p.x, -m, m); p.dir *= -1; } } p.dip *= Math.pow(0.002, dt); if (p.gone) p.gone += dt; }
    if (this.v < 0 && !this.fall) {
      if (this.y <= 0 && this.cam < 120) { this.y = 0; this.bounce(JUMP); }
      else for (const p of this.plats) if (!p.gone && y0 >= p.y - 2 && this.y <= p.y && Math.abs(this.x - p.x) < p.w / 2 + 14) { this.y = p.y; p.dip = 1; if (p.spring) { this.bounce(SPRING); this.spin = 1; play('boing'); buzz('big'); run.fx.word('Hui!', clamp(this.x, -120, 120), this.sy(p.y) - 150, { size: 42 }); } else { this.bounce(JUMP); buzz(p.kind === 'frail' ? 'place' : 'tap'); } if (p.kind === 'frail') { p.gone = 0.001; for (let i = 0; i < 5; i++) run.fx.add('puff', p.x + rand(-40, 40), this.sy(p.y) + rand(-6, 14), { life: 0.6, s: rand(10, 20), vy: 30 }); } break; }
    }
    for (const q of this.yuzus) if (!q.gone && Math.hypot(q.x - this.x, q.y - this.y - 62) < 58) { q.gone = true; run.bonus++; play('coin'); buzz('tap'); run.fx.stars(q.x, this.sy(q.y), 5, 80); run.fx.word(`+${GAME_FACTOR} Münzen`, clamp(q.x, -120, 120), this.sy(q.y) - 26, { size: 25, col: '#ffd23f', life: 0.7, rot: 0 }); }
    this.cam = Math.max(this.cam, this.y - run.h * 0.4); if (this.y > this.max) { this.max = this.y; run.set(Math.floor(this.max / METER)); }
    while (this.top < this.cam + run.h + 260) this.grow(); this.plats = this.plats.filter(p => p.y > this.cam - 160 && !(p.gone > 0.4)); this.yuzus = this.yuzus.filter(q => !q.gone && q.y > this.cam - 160);
    for (const d of this.drift) { d.x += d.v * dt; if (d.x > run.w / 2 + 90) d.x = -run.w / 2 - 90; }
    if (this.y < this.cam - 190 && !this.fall) { this.fall = true; play('over'); buzz('over'); run.end(); }
  }
  bounce(v) { this.v = v; this.sv -= 5; play('jump'); }
  sy(y) { return this.floor - (y - this.cam); }

  draw(c) {
    const { run } = this, { w, h } = run, m = this.cam / METER; let i = 0; while (i < SKY.length - 2 && m > SKY[i + 1][0]) i++; const [a, b] = [SKY[i], SKY[i + 1]], k = clamp((m - a[0]) / (b[0] - a[0])), g = c.createLinearGradient(0, -h, 0, 0); g.addColorStop(0, mix(a[1], b[1], k)); g.addColorStop(1, mix(a[2], b[2], k)); c.fillStyle = g; c.fillRect(-w / 2 - 20, -h - 20, w + 40, h + 40);
    const night = clamp((m - 170) / 130); if (night > 0) for (const [x, y, s, p] of this.stars) { const q = ((y * h + this.cam * 0.08) % h + h) % h; flat(c, E((x - 0.5) * w, q - h, s), '#fff6d8', night * (0.5 + 0.5 * Math.sin(this.t * 2 + p))); }
    if (m > 150) { const y = -h * 0.72 + (this.cam - 300 * METER) * 0.05; if (y < 90) at(c, w * 0.26, Math.max(-h * 0.8, y), () => { flat(c, E(0, 0, 74), '#fff3c4', 0.18); cel(c, E(0, 0, 50), '#ffefb0', '#f2cf74', -7, -6, 4.5, '#b98a2e'); for (const [x, q, r] of [[-20, -14, 8], [16, 14, 10], [-6, 24, 5]]) flat(c, E(x, q, r), '#f2cf74'); }); }
    for (const d of this.drift) { const q = ((d.y * (h + 200) + this.cam * 0.25 * d.s) % (h + 200)) - 100; c.save(); c.globalAlpha = 0.5 * (1 - night * 0.7); c.translate(d.x, q - h); c.scale(d.s * 1.5, d.s * 1.5); flat(c, CLOUD, '#fff'); c.restore(); }
    const f = this.sy(0); if (f < h) this.meadow(c, f);
    for (const p of this.plats) { const y = this.sy(p.y) + p.dip * 9; if (y < -h - 60 || y > 60) continue; const s = p.gone ? Math.max(0, 1 - p.gone / 0.4) : 1; c.save(); c.globalAlpha = s; this.pics[p.kind].draw(c, p.x, y + 17, 0, 1 + p.dip * 0.05, 1 - p.dip * 0.12); if (p.spring) this.pics.shroom.draw(c, p.x, y, 0, 1, 1 - p.dip * 0.4); c.restore(); }
    for (const q of this.yuzus) this.pics.yuzu.draw(c, q.x, this.sy(q.y) + Math.sin(this.t * 3 + q.t) * 5, Math.sin(this.t * 2 + q.t) * 0.2, 0.42);
    const up = this.v > 0, fear = this.fall || (this.v < -900), z = Z * (1 + 0);
    at(c, this.x, this.sy(this.y), () => { c.translate(0, -62); if (this.spin > 0) c.rotate((1 - this.spin) * TAU * (this.tx >= 0 ? 1 : -1)); c.translate(0, 62); c.scale(z, z); drawCapy(c, { fur: run.capy.fur, genes: run.capy.genes, form: run.capy.form, outfit: run.capy.outfit }, { t: this.t, sx: 1 - this.squash * 0.8, sy: 1 + this.squash, lean: clamp((this.tx - this.x) / 300, -0.2, 0.2), lookX: clamp((this.tx - this.x) / 90, -1, 1), lookY: up ? -0.7 : 0.5, eyes: fear ? 'wide' : up ? 'happy' : 'open', mouth: fear ? 'o' : 'smile', open: up ? 0.8 : 0.4, arm: up ? 2.5 : 1.35 + Math.sin(this.t * 26) * 0.22 }); });
  }
  meadow(c, y) { const w = this.run.w; let d = `M${-w / 2 - 20} ${y + 300} V${y - 6}`; for (let x = -w / 2 - 20; x < w / 2 + 30; x += 20) d += ` L${x} ${y - 4 + Math.sin(x / 60) * 7}`; const p = P(`${d} V${y + 300}Z`); c.save(); tree(c, -w / 2 + 54, y + 4, 0.8); bush(c, w / 2 - 50, y + 6, 1); flat(c, p, '#a6df72'); inside(c, p, () => flat(c, P(`M${-w} ${y + 40} Q0 ${y + 20} ${w} ${y + 40} V${y + 400} H${-w}Z`), '#7fce63')); line(c, p, 5); for (const [x, q, k] of [[-120, 30, '#ff8fab'], [60, 40, '#fff'], [140, 24, '#ffd23f']]) bloom(c, x, y + q, 0.8, k); c.restore(); }
}

export const huepfer = {
  name: 'Wolkenhüpfer', unit: 'm', suffix: ' m', short: 'Spring hoch hinauf!', lives: 0, Play,
  how: 'Zieh den Finger nach links und rechts und lande auf den Wolken. Graue halten nur einmal!',
  thumb(c, w, h) {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#58b4f0'); g.addColorStop(1, '#dff6fb'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    at(c, 40, 88, () => puff(c, '#ffffff', '#cfe6f6'), 0, 0.72); at(c, 148, 66, () => puff(c, '#ffd9ea', '#f3a9c8'), 0, 0.66); at(c, 92, 26, () => puff(c, '#c9d0de', '#99a3b8', true), 0, 0.5); at(c, 150, 24, () => FOOD.yuzu.draw(c), 0.2, 0.26); at(c, 24, 26, () => FOOD.yuzu.draw(c), -0.2, 0.26);
    at(c, 84, 92, () => drawCapy(c, { fur: 'honig', outfit: {} }, { eyes: 'happy', open: 0.8, arm: 2.5, lookY: -0.5 }), 0.06, 0.17);
  },
};
