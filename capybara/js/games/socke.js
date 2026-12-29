// Riesensocke: Jede Woche taucht eine riesige, müffelnde Socke auf. Die ganze Bande wäscht sie gemeinsam sauber.

import { INK, P, E, R, ink, line, flat, inside, at, cel, starPath, clamp, rand, pick, sprite, say } from './kit.js';
import { drawCapy } from '../capy.js';
import { play } from '../sound.js';

export const SOCK_HP = 2400;
const TIME = 30;
function sock(c, t, hurt, dirt) {
  const w = Math.sin(t * 3) * 6;
  const p = P(`M-60 -200 C-62 -120 -64 -60 -70 -20 C-80 40 -40 80 20 80 C90 80 130 50 130 10 C130 -24 100 -40 60 -44 C58 -100 ${60 + w} -160 ${62 + w} -200Z`);
  cel(c, p, hurt ? '#ffd6d6' : '#f4f0e8', '#d8d0c0', -8, -6);
  inside(c, p, () => { for (const y of [-180, -150]) line(c, `M-80 ${y} H90`, 12, '#ff6f7f'); flat(c, E(70, 20, 40, 34), '#c8b8a0'); flat(c, E(-30, 40, 30, 22), '#c8b8a0'); for (const [x, y] of [[-20, -110], [30, -60], [-40, -20], [60, -10]]) flat(c, E(x, y, 16 * dirt + 2, 12 * dirt + 2), '#9a8a6a', 0.7 * dirt); });
  line(c, p, 5); cel(c, R(-72, -222, 146, 30, 12), '#ffffff', '#e0d8c8', -3, -3, 4.5);
  for (const s of [-1, 1]) { flat(c, E(s * 22 + 4, -120, 14, 16), '#fff'); flat(c, E(s * 22 + 6, -118, 7, 9), INK); line(c, `M${s * 22 - 10} -146 L${s * 22 + 16} ${-140 + s * 4}`, 5); }
  line(c, hurt ? 'M-12 -82 Q8 -96 28 -82' : 'M-14 -86 Q8 -70 30 -86', 5);
  for (const [x, y] of [[-80, -240], [90, -250], [10, -270]]) line(c, `M${x} ${y} q8 -12 0 -24 q-8 -12 0 -24`, 4, 'rgba(140,160,80,.6)');
}

class Play {
  constructor(run) {
    this.run = run; this.t = 0; this.left = TIME; const b = run.ctx.boss?.() || { hp: SOCK_HP, max: SOCK_HP }; this.hp = b.hp; this.max = b.max; this.dmg = 0; this.hurt = 0; this.spots = []; this.spotT = 1; this.bubbles = []; this.throwT = 0;
    this.band = (run.band || [run.capy]).slice(0, 6); this.x = 0; this.vx = 80;
  }
  get cy() { return -this.run.bot - 260; }
  paint(c) { const { run } = this, g = c.createLinearGradient(0, -run.h, 0, 0); g.addColorStop(0, '#d8ecff'); g.addColorStop(1, '#bfe6d8'); c.fillStyle = g; c.fillRect(-run.w / 2, -run.h, run.w, run.h); c.fillStyle = '#9fd0b0'; c.fillRect(-run.w / 2, -run.bot - 110, run.w, run.bot + 110); }
  move() {}
  down(x, y) {
    if (this.over) return; const s = this.spots.find(q => Math.hypot(q.x + this.x - x, q.y + this.cy - y) < 40);
    if (s) { s.gone = true; this.hit(12, x, y, true); return; }
    if (Math.abs(x - this.x) < 110 && y > this.cy - 230 && y < this.cy + 90) this.hit(2, x, y);
  }
  hit(n, x, y, big) {
    this.dmg += n; this.hp = Math.max(0, this.hp - n); this.hurt = 0.2; this.run.set(this.dmg); play(big ? 'star' : 'pop'); this.run.fx.stars(x, y, big ? 8 : 3, big ? 120 : 60); if (big) this.run.fx.word(`-${n}`, x, y - 30, { size: 34 });
    if (!this.hp && !this.over) { this.over = true; play('level'); this.run.fx.word('Blitzsauber!', 0, -this.run.h / 2, { size: 48, life: 1.4 }); this.run.fx.confetti(-this.run.w / 2, this.run.w / 2, -this.run.h + 60, 70); this.run.end(); }
  }
  update(dt) {
    const { run } = this; this.t += dt; this.hurt = Math.max(0, this.hurt - dt); this.left -= dt; run.time(this.left / TIME);
    const edge = run.fw / 2 - 120; this.x += this.vx * dt; if (Math.abs(this.x) > edge) { this.x = clamp(this.x, -edge, edge); this.vx *= -1; } this.vx = Math.sign(this.vx) * (80 + (1 - this.hp / this.max) * 120);
    this.spotT -= dt; if (this.spotT <= 0) { this.spotT = rand(0.7, 1.3); this.spots.push({ x: rand(-50, 80), y: rand(-190, 40), t: 0 }); }
    for (const s of this.spots) s.t += dt; this.spots = this.spots.filter(s => !s.gone && s.t < 1.6);
    // Jedes Capy der Bande wirft Seifenblasen. Je größer die Bande, desto mehr.
    this.throwT -= dt; if (this.throwT <= 0) { this.throwT = 1.6 / this.band.length; const i = Math.floor(rand(this.band.length)); this.bubbles.push({ x: this.bx(i), y: -run.bot - 90, tx: this.x + rand(-40, 60), ty: this.cy + rand(-160, 20), t: 0 }); }
    for (const b of this.bubbles) { b.t += dt * 1.6; if (b.t >= 1 && !b.done) { b.done = true; this.hit(1, b.tx, b.ty); } } this.bubbles = this.bubbles.filter(b => b.t < 1.1);
    if (this.left <= 0 && !this.over) { this.over = true; play('yay'); this.run.end(); }
  }
  bx(i) { const n = this.band.length; return (i - (n - 1) / 2) * Math.min(70, (this.run.fw - 40) / n); }
  draw(c) {
    const { run } = this, top = -run.h + run.top;
    cel(c, R(-run.fw / 2 + 20, top + 6, run.fw - 40, 20, 10), '#ffffff', '#e0e0e0', 0, 0, 4); flat(c, R(-run.fw / 2 + 22, top + 8, (run.fw - 44) * this.hp / this.max, 16, 8), '#ff6f7f'); say(c, `Riesensocke: noch ${this.hp} Schmutzpunkte`, 0, top + 46, 18);
    at(c, this.x, this.cy + Math.sin(this.t * 4) * 6, () => { c.scale(0.9, 0.9); sock(c, this.t, this.hurt > 0, this.hp / this.max); });
    for (const s of this.spots) { const k = Math.min(1, s.t * 4) * (s.t > 1.2 ? (1.6 - s.t) / 0.4 : 1); at(c, s.x + this.x, s.y + this.cy, () => { flat(c, E(0, 0, 34), '#fff6a0', 0.5); ink(c, starPath(22, 0.5), '#ffd23f', 4); }, this.t * 2, k); }
    for (const b of this.bubbles) { const k = Math.min(1, b.t), x = b.x + (b.tx - b.x) * k, y = b.y + (b.ty - b.y) * k - Math.sin(k * Math.PI) * 120; flat(c, E(x, y, 12), '#bfefff', 0.7); line(c, E(x, y, 12), 2.5, '#ffffff'); }
    this.band.forEach((cp, i) => at(c, this.bx(i), -run.bot - 46, () => { c.scale(0.2, 0.2); drawCapy(c, { fur: cp.fur, genes: cp.genes, form: cp.form, hero: cp.hero, outfit: cp.outfit }, { eyes: 'happy', open: 0.5, t: this.t + i }); }));
  }
}

export const socke = {
  name: 'Riesensocke', unit: 'Schmutzpunkte', short: 'Wascht die Wochensocke!', lives: 0, timed: true, Play,
  how: 'Eine Riesensocke müffelt durch die Wiese. Tipp sie an, um sie zu schrubben, und erwisch die leuchtenden Sterne für viel mehr. Deine ganze Bande hilft mit Seifenblasen. Die Socke bleibt die ganze Woche: Jede Runde macht sie sauberer.',
  thumb(c, w, h) { c.fillStyle = '#d8ecff'; c.fillRect(0, 0, w, h); c.fillStyle = '#9fd0b0'; c.fillRect(0, 86, w, 20); at(c, 96, 88, () => sock(c, 0, false, 0.8), 0, 0.3); for (const [x, y] of [[40, 60], [150, 40]]) { flat(c, E(x, y, 9), '#bfefff', 0.8); line(c, E(x, y, 9), 2, '#fff'); } },
};
