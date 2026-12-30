// Kroko-Ritt: Das Capy reitet auf einem gemütlichen Krokodil den Fluss hinab. Tippen lässt beide über Baumstämme springen.

import { GAME_FACTOR } from '../rewards.js';
import { INK, P, E, R, ink, line, flat, inside, at, cel, clamp, lerp, rand, pick, sprite, say } from './kit.js';
import { drawCapy } from '../capy.js';
import { FOOD } from '../food.js';
import { play } from '../sound.js';

const G = 2400, JUMP = 1000, METER = 60;
function croc(c, t) {
  const tail = Math.sin(t * 6) * 8;
  cel(c, P(`M-150 -10 C-190 -14 -230 ${-20 + tail} -260 ${-8 + tail} C-230 ${6 + tail} -190 10 -150 12Z`), '#5fb35a', '#3f8a43', -3, -3, 4.5);
  const body = P('M-160 10 C-170 -40 -100 -58 -20 -56 C60 -54 110 -46 130 -30 C170 -30 200 -26 214 -12 C222 -4 220 10 206 14 C150 22 -100 26 -160 10Z'); cel(c, body, '#6fc46a', '#4a9a4a', -6, -5);
  inside(c, body, () => { flat(c, P('M-150 8 C-60 22 120 20 210 10 L210 30 H-150Z'), '#d8f0a0'); for (let x = -120; x < 100; x += 34) flat(c, E(x, -50, 12, 7), '#4a9a4a'); });
  line(c, body, 5); cel(c, E(140, -42, 18, 15), '#6fc46a', '#4a9a4a', -2, -2, 4.5); flat(c, E(144, -44, 9, 10), '#fff'); flat(c, E(147, -44, 5, 7), INK);
  line(c, 'M160 -12 Q186 -4 212 -6', 3.5); for (let x = 166; x < 210; x += 12) ink(c, P(`M${x} -9 l4 6 l4 -6Z`), '#fff', 2.4);
  for (const x of [-90, 60]) cel(c, R(x - 12, 6, 24, 26, 10), '#5fb35a', '#3f8a43', -2, -2, 4);
}
function log(c) { cel(c, R(-46, -34, 92, 34, 16), '#a86a32', '#8a5226', -3, -3, 4.5); ink(c, E(-42, -17, 12, 16), '#e8b56a', 4); line(c, E(-42, -17, 6, 8), 2.5, '#a86a32'); line(c, 'M-10 -26 H24 M0 -12 H32', 3, '#8a5226'); }
function rock(c) { cel(c, P('M-38 0 C-40 -30 -16 -50 6 -46 C30 -42 42 -20 40 0Z'), '#a8a2b0', '#8a8494', -4, -4, 4.5); }

class Play {
  constructor(run) {
    this.run = run; this.t = 0; this.y = 0; this.v = 0; this.jumps = 0; this.dist = 0; this.speed = 300; this.things = []; this.gap = 600; this.safe = 0; this.waves = Array.from({ length: 14 }, () => [rand(), rand(0.6, 1.2)]);
    const s = run.u * run.d; this.pics = { log: sprite(100, 46, s, log, 50, 40), rock: sprite(90, 56, s, rock, 45, 52), yuzu: sprite(70, 70, s, c => { c.scale(0.5, 0.5); FOOD.yuzu.draw(c); }) };
  }
  get water() { return -this.run.bot - 120; }
  get cx() { return -this.run.w / 2 + Math.min(150, this.run.w * 0.28); }
  paint(c) {
    const { run } = this, g = c.createLinearGradient(0, -run.h, 0, 0); g.addColorStop(0, '#9fdcf5'); g.addColorStop(0.55, '#e6f7ff'); g.addColorStop(0.56, '#7fc46a'); g.addColorStop(1, '#5fa856'); c.fillStyle = g; c.fillRect(-run.w / 2, -run.h, run.w, run.h);
    for (const [x, y, s] of [[-0.3, 0.2, 1], [0.25, 0.12, 0.8], [0.4, 0.3, 0.6]]) at(c, x * run.w, -run.h + y * run.h + run.top, () => { flat(c, E(0, 0, 60, 22), '#ffffff', 0.85); flat(c, E(-24, -14, 30, 20), '#ffffff', 0.85); flat(c, E(22, -10, 26, 18), '#ffffff', 0.85); }, 0, s);
  }
  move() {}
  down() { if (this.jumps < 2 && !this.over) { this.v = this.jumps ? JUMP * 0.7 : JUMP; this.jumps++; play('jump'); } }
  spawn() {
    const k = clamp(this.dist / 4000), x = this.run.w / 2 + 80, r = Math.random();
    if (r < 0.55) this.things.push({ kind: 'log', x, y: 0, w: 70 }); else if (r < 0.8) this.things.push({ kind: 'rock', x, y: 0, w: 56 }); else { this.things.push({ kind: 'log', x, y: 0, w: 70 }); this.things.push({ kind: 'log', x: x + 90, y: 0, w: 70 }); }
    if (Math.random() < 0.45) this.things.push({ kind: 'yuzu', x: x + rand(-60, 60), y: rand(150, 280) });
    this.gap = rand(lerp(470, 300, k), lerp(720, 460, k));
  }
  update(dt) {
    const { run } = this; this.t += dt; this.speed = Math.min(820, 360 + this.dist * 0.085); const dx = this.speed * dt; this.dist += dx; this.gap -= dx; if (this.gap <= 0) this.spawn();
    this.v -= G * dt; this.y = Math.max(0, this.y + this.v * dt); if (this.y === 0) { this.v = 0; this.jumps = 0; } this.safe = Math.max(0, this.safe - dt);
    for (const q of this.things) {
      q.x -= dx; if (q.gone) continue; const d = Math.abs(q.x - (this.cx + 14));
      if (q.kind === 'yuzu') { if (Math.abs(q.x - this.cx) < 70 && Math.abs(q.y - (this.y + 110)) < 70) { q.gone = true; run.bonus++; play('coin'); run.fx.word(`+${GAME_FACTOR} Münzen`, q.x, this.water - q.y - 40, { size: 26 }); } continue; }
      if (d < q.w / 2 + 70 && this.y < (q.kind === 'rock' ? 44 : 30) && !this.safe) { q.gone = true; this.safe = 1.4; play('no'); run.shake(8); run.hurt(); }
    }
    this.things = this.things.filter(q => q.x > -run.w / 2 - 120); run.set(Math.floor(this.dist / METER));
  }
  draw(c) {
    const { run } = this, wy = this.water;
    c.fillStyle = '#4fb3d8'; c.fillRect(-run.w / 2, wy - 10, run.w, -wy + 10); c.fillStyle = '#6fd0ea'; c.fillRect(-run.w / 2, wy - 10, run.w, 26);
    for (const [p, s] of this.waves) { const x = ((p * run.w * 2 - this.dist * 0.8 * s) % (run.w + 100) + run.w + 100) % (run.w + 100) - run.w / 2 - 50; line(c, `M${x} ${wy + 40 * s} q14 -8 28 0`, 3.5, '#ffffff'); }
    for (const q of this.things) { if (q.gone && q.kind === 'yuzu') continue; c.save(); if (q.gone) c.globalAlpha = 0.4; if (q.kind === 'yuzu') this.pics.yuzu.draw(c, q.x, wy - q.y + Math.sin(this.t * 4 + q.x) * 6); else this.pics[q.kind].draw(c, q.x, wy + 8); c.restore(); }
    const blink = this.safe > 0 && Math.sin(this.t * 30) > 0; c.save(); if (blink) c.globalAlpha = 0.5;
    at(c, this.cx, wy - this.y + Math.sin(this.t * 5) * 3, () => { c.scale(0.5, 0.5); c.rotate(this.y > 0 ? -0.08 : 0); croc(c, this.t);
      at(c, -10, -48, () => { c.scale(0.62, 0.62); drawCapy(c, { fur: run.capy.fur, genes: run.capy.genes, form: run.capy.form, hero: run.capy.hero, outfit: run.capy.outfit }, { eyes: this.y > 40 ? 'happy' : undefined, open: this.y > 0 ? 0.6 : 0.2, arms: this.y > 0 ? 1 : 0 }); }); });
    c.restore();
  }
}

export const kroko = {
  name: 'Kroko-Ritt', unit: 'Meter', short: 'Reite den Fluss hinab!', lives: 2, timed: false, Play,
  how: 'Tipp, um über Baumstämme und Steine zu springen. Zweimal tippen springt doppelt hoch. Yuzus bringen Münzen. Jeder Zusammenstoß kostet ein Herz.',
  thumb(c, w, h) {
    c.fillStyle = '#9fdcf5'; c.fillRect(0, 0, w, h); c.fillStyle = '#4fb3d8'; c.fillRect(0, 74, w, 30); c.fillStyle = '#6fd0ea'; c.fillRect(0, 70, w, 10);
    at(c, 64, 80, () => { c.scale(0.24, 0.24); croc(c, 0); at(c, -10, -48, () => { c.scale(0.62, 0.62); drawCapy(c, { fur: 'honig' }, { eyes: 'happy', open: 0.6 }); }); });
    at(c, 150, 84, () => log(c), 0, 0.5);
  },
};
