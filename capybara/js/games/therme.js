// Endlos-Therme: Das Capy treibt auf einem Schwimmring durch eine alte, neblige Therme ohne Ende.
// Geheimnisvoll, nicht gruselig: Laternen, Bögen, leuchtende Perlen und ab und zu ein freundlicher Koi.

import { INK, P, E, R, ink, line, flat, inside, at, cel, clamp, lerp, rand, pick, sprite, say } from './kit.js';
import { drawCapy } from '../capy.js';
import { FOOD } from '../food.js';
import { play } from '../sound.js';

const HALLS = [
  { name: 'Mondbad', top: '#2f3f7a', water: '#4fb8c8', deep: '#2f8aa0', glow: '#fff3a8' },
  { name: 'Lotusgrotte', top: '#5a3f7a', water: '#6fc8b8', deep: '#3f9a8a', glow: '#ffc2e6' },
  { name: 'Sternenkuppel', top: '#1f2f5a', water: '#5aa8e0', deep: '#3a78b0', glow: '#c8f0ff' },
  { name: 'Dampfgarten', top: '#3a5a5a', water: '#7fd0c0', deep: '#4fa090', glow: '#d8ffb0' },
];
const METER = 50;

function ring(c, t) { cel(c, E(0, 0, 86, 34), '#ff8ac0', '#e06aa0', -4, -4); for (const a of [0.3, 1.9, 3.5, 5.1]) flat(c, E(Math.cos(a) * 70, Math.sin(a) * 26, 16, 12, a), '#fff'); flat(c, E(0, -4, 56, 18), 'rgba(0,0,0,.18)'); }
function stone(c) { cel(c, P('M-44 10 C-50 -20 -20 -40 6 -36 C36 -34 50 -12 44 10 C30 22 -30 22 -44 10Z'), '#9aa8b8', '#7a8898', -4, -4, 4.5); flat(c, E(-8, -22, 18, 6), '#fff', 0.35); for (const x of [-20, 16]) line(c, `M${x} 0 q6 -6 12 0`, 2.5, '#6a7888'); }
function vent(c, t) { ink(c, E(0, 0, 30, 12), '#3a5060', 3.5); for (let i = 0; i < 3; i++) { const k = (t * 1.4 + i / 3) % 1; flat(c, E(Math.sin(k * 6 + i) * 8, -k * 90, 16 + k * 18, 12 + k * 14), '#ffffff', 0.5 * (1 - k)); } }
function pearl(c, t, col) { flat(c, E(0, 0, 34), col, 0.25 + 0.15 * Math.sin(t * 4)); ink(c, E(0, 0, 16), '#fffaf0', 3); flat(c, E(-5, -5, 5), '#fff'); }
function lantern(c, t, col) { line(c, 'M0 -40 V-20', 3); cel(c, R(-14, -20, 28, 36, 8), col, '#e8c060', -2, -2, 3.5); flat(c, E(0, 0, 40), col, 0.18 + 0.08 * Math.sin(t * 3)); }
function koi(c, t) { const w = Math.sin(t * 6) * 0.25; at(c, 0, 0, () => { c.globalAlpha *= 0.55; flat(c, P(`M-40 0 C-20 -16 20 -14 34 0 C20 14 -20 16 -40 0Z`), '#ff9a5a'); flat(c, P(`M-40 0 L-62 ${-12 + w * 20} L-58 0 L-62 ${12 - w * 20}Z`), '#ff9a5a'); flat(c, E(8, -4, 8, 5), '#fff'); }); }

class Play {
  constructor(run) {
    this.run = run; this.t = 0; this.x = this.tx = 0; this.dist = 0; this.speed = 190; this.things = []; this.gap = 0; this.hurtT = 0; this.glad = 0; this.decor = [];
    const s = run.u * run.d; this.pics = { stone: sprite(110, 70, s, stone, 55, 45), yuzu: sprite(70, 70, s, c => { c.scale(0.5, 0.5); FOOD.yuzu.draw(c); }) };
    for (let i = 0; i < 8; i++) this.decor.push({ y: -run.h + i * (run.h / 7), side: i % 2 ? 1 : -1, kind: pick(['bogen', 'saeule', 'laterne']) });
  }
  get hall() { return HALLS[Math.floor(this.dist / METER / 150) % HALLS.length]; }
  get cy() { return -this.run.bot - 150; }
  get lane() { return Math.min(this.run.fw / 2 - 60, 170); }
  paint() {}
  resize() { this.move(this.tx); }
  move(x) { this.tx = clamp(x, -this.lane, this.lane); }
  down(x) { this.move(x); }
  update(dt) {
    const { run } = this; this.t += dt; this.hurtT -= dt; this.glad -= dt; if (run.steer) this.move(this.tx + run.steer * 560 * dt);
    this.speed = Math.min(520, 190 + this.dist / METER * 0.9); const dy = this.speed * dt; this.dist += dy; run.set(Math.floor(this.dist / METER));
    this.x = lerp(this.x, this.tx, 1 - Math.pow(0.002, dt));
    for (const d of this.decor) { d.y += dy * 0.6; if (d.y > 40) { d.y -= run.h + 120; d.kind = pick(['bogen', 'saeule', 'laterne']); } }
    this.gap -= dy; if (this.gap <= 0) { this.gap = lerp(260, 150, Math.min(1, this.dist / METER / 600)) * rand(0.8, 1.2); this.spawn(); }
    for (const q of this.things) {
      q.y += dy; q.t += dt; if (q.kind === 'koi') { q.x += Math.sin(q.t * 1.3) * 40 * dt; continue; }
      if (!q.gone && Math.abs(q.y - this.cy) < 30 && Math.abs(q.x - this.x) < (q.kind === 'stone' ? 70 : q.kind === 'vent' ? 56 : 60)) {
        q.gone = true;
        if (q.kind === 'stone' || q.kind === 'vent') { if (this.hurtT <= 0) { this.hurtT = 1.2; play('hurt'); run.shake(8); run.fx.word(q.kind === 'vent' ? 'Pfff!' : 'Bonk!', this.x, this.cy - 120, { size: 36, col: '#fff' }); run.hurt(); } }
        else { const n = q.kind === 'pearl' ? 5 : 1; this.glad = 0.4; if (q.kind === 'pearl') { play('star'); run.fx.stars(q.x, q.y, 8, 120); run.bonus = Math.min(40, run.bonus + 1); } else play('pop'); run.fx.word(`+${n}`, q.x, q.y - 50, { size: 28, col: '#fff', life: 0.6, rot: 0 }); this.dist += n * 4; }
      }
    }
    this.things = this.things.filter(q => q.y < 120 && !(q.gone && q.kind !== 'koi'));
  }
  spawn() {
    const L = this.lane, r = Math.random(), far = Math.min(1, this.dist / METER / 500), y = -this.run.h - 60;
    if (r < 0.06) this.things.push({ kind: 'koi', x: rand(-L, L), y, t: 0 });
    else if (r < 0.38 + far * 0.18) { const x = rand(-L, L); this.things.push({ kind: Math.random() < 0.3 + far * 0.2 ? 'vent' : 'stone', x, y, t: 0 }); if (far > 0.5 && Math.random() < 0.35) this.things.push({ kind: 'stone', x: clamp(-x + rand(-40, 40), -L, L), y: y - 30, t: 0 }); }
    else this.things.push({ kind: Math.random() < 0.1 ? 'pearl' : 'yuzu', x: rand(-L, L), y, t: 0 });
  }
  draw(c) {
    const { run } = this, hl = this.hall, L = this.lane + 90, g = c.createLinearGradient(0, -run.h, 0, 0);
    g.addColorStop(0, hl.top); g.addColorStop(0.35, hl.deep); g.addColorStop(1, hl.water); c.fillStyle = g; c.fillRect(-run.w / 2, -run.h, run.w, run.h);
    // Wasserlinien
    c.save(); c.globalAlpha = 0.25; for (let i = 0; i < 12; i++) { const y = ((i * 90 + this.dist * 0.9) % (run.h + 90)) - run.h; line(c, `M${-L} ${y} q40 -8 80 0 t80 0 t80 0 t80 0`, 3, '#ffffff'); } c.restore();
    // Säulen, Bögen und Laternen am Rand
    for (const d of this.decor) { const x = d.side * (run.w / 2 - 26);
      if (d.kind === 'saeule') { cel(c, R(x - 24, d.y - 160, 48, 170, 10), '#d8d0e8', '#b8b0c8', -3, -3, 4); flat(c, R(x - 34, d.y - 172, 68, 18, 6), '#e8e0f0'); }
      else if (d.kind === 'bogen') { line(c, `M${x - 40} ${d.y} V${d.y - 120} Q${x} ${d.y - 190} ${x + 40} ${d.y - 120} V${d.y}`, 22, '#c8c0d8'); line(c, `M${x - 40} ${d.y} V${d.y - 120} Q${x} ${d.y - 190} ${x + 40} ${d.y - 120} V${d.y}`, 4, INK); }
      else at(c, x - d.side * 30, d.y - 80, () => lantern(c, this.t + d.y, hl.glow)); }
    // Nebel
    c.save(); for (let i = 0; i < 4; i++) { const y = -run.h * (0.25 + i * 0.18), x = Math.sin(this.t * 0.2 + i * 2) * 120; flat(c, E(x, y, run.w * 0.6, 40), '#ffffff', 0.08); } c.restore();
    for (const q of this.things) { if (q.kind === 'koi') at(c, q.x, q.y, () => koi(c, q.t), Math.PI / 2); }
    for (const q of this.things) { if (q.kind === 'stone') this.pics.stone.draw(c, q.x, q.y); else if (q.kind === 'vent') at(c, q.x, q.y, () => vent(c, q.t)); else if (q.kind === 'yuzu') this.pics.yuzu.draw(c, q.x, q.y + Math.sin(q.t * 3) * 4); else if (q.kind === 'pearl') at(c, q.x, q.y, () => pearl(c, q.t, hl.glow)); }
    const bob = Math.sin(this.t * 2.4) * 5, lean = clamp((this.tx - this.x) / 200, -0.2, 0.2), blink = this.hurtT > 0 && Math.floor(this.t * 12) % 2;
    if (!blink) at(c, this.x, this.cy + bob, () => { c.scale(0.5, 0.5); ring(c, this.t); at(c, 0, 0, () => drawCapy(c, { fur: run.capy.fur, genes: run.capy.genes, form: run.capy.form, outfit: { ...run.capy.outfit, back: undefined } }, { t: this.t, lean, eyes: this.hurtT > 0 ? 'dizzy' : this.glad > 0 ? 'happy' : 'open', lid: 0.2, open: this.glad > 0 ? 0.6 : 0.2, lookY: -0.6 }), 0, 0.82); flat(c, P('M-96 0 C-60 30 60 30 96 0 V40 H-96Z'), hl.water, 0.65); });
    say(c, hl.name, 0, -run.h + run.top + 26, 20, 'rgba(255,255,255,.75)');
  }
}

export const therme = {
  name: 'Endlos-Therme', unit: 'Meter', short: 'Treib durch die Therme!', lives: 3, Play,
  how: 'Zieh nach links und rechts. Sammle Yuzus und leuchtende Perlen, weich Steinen und Dampf aus. Die Therme hört nie auf, aber die Hallen ändern sich.',
  thumb(c, w, h) {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2f3f7a'); g.addColorStop(0.4, '#2f8aa0'); g.addColorStop(1, '#4fb8c8'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (const x of [14, w - 14]) at(c, x, h * 0.5, () => lantern(c, 1, '#fff3a8'), 0, 0.7); at(c, w * 0.64, h * 0.3, () => pearl(c, 1, '#fff3a8'), 0, 0.5);
    at(c, w / 2, h * 0.8, () => { ring(c, 0); at(c, 0, 0, () => drawCapy(c, { fur: 'klassisch', outfit: {} }, { eyes: 'happy', open: 0.4 }), 0, 0.82); flat(c, P('M-96 0 C-60 30 60 30 96 0 V40 H-96Z'), '#4fb8c8', 0.65); }, 0, 0.22);
  },
};
