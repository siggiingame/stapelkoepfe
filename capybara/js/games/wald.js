// Nacht im Wald: Zehn Nächte am Lagerfeuer. Sammel Holz und halt das Feuer am Leben, nicht zu klein und nicht zu wild.
// Jede Nacht weht mehr Wind. Nach der zehnten Nacht geht die Sonne auf.

import { INK, P, E, R, ink, line, flat, at, cel, starPath, clamp, lerp, rand, pick, say } from './kit.js';
import { drawCapy } from '../capy.js';
import { play } from '../sound.js';

export const NIGHTS = 10, NIGHT_SECS = 20;

function stick(c) { cel(c, R(-34, -7, 68, 14, 7), '#9a6a3a', '#7a4e2a', -2, -2, 4); line(c, 'M10 -6 l10 -12', 5); line(c, 'M10 -6 l10 -12', 2, '#9a6a3a'); ink(c, E(-32, 0, 5, 7), '#e8b56a', 2.5); }
function flame(c, k, t) {
  if (k <= 0.02) { for (let i = 0; i < 3; i++) flat(c, E(Math.sin(t * 2 + i) * 10, -20 - i * 20, 10 + i * 4), '#8a8a9a', 0.3); return; }
  const hgt = 40 + k * 150, w = 26 + k * 46;
  flat(c, E(0, -hgt * 0.4, w * 2.6, hgt * 0.9), '#ffb040', 0.12 + k * 0.1);
  for (const [s, col] of [[1, '#ff6a2a'], [0.72, '#ffb040'], [0.42, '#fff3a8']]) { const f = Math.sin(t * 9 + s * 5) * 8 * s; flat(c, P(`M${-w * s} 0 C${-w * s} ${-hgt * 0.4 * s} ${-w * 0.3 * s + f} ${-hgt * 0.7 * s} ${f} ${-hgt * s} C${w * 0.3 * s + f} ${-hgt * 0.7 * s} ${w * s} ${-hgt * 0.4 * s} ${w * s} 0Z`), col); }
}
function fireplace(c) { for (let a = 0; a < 7; a++) cel(c, E(Math.cos(a * 0.9) * 62, 6 + Math.sin(a * 0.9) * 10, 18, 12), '#a8a2b0', '#8a8494', -2, -2, 3.5); for (const r of [-0.4, 0.4]) at(c, 0, -4, () => stick(c), r, 1.2); }
function tree(c, s) { cel(c, R(-10, -40, 20, 40, 4), '#5a3a2a', '#3a2418', -2, -2, 3.5); for (let i = 0; i < 3; i++) cel(c, P(`M${-70 + i * 14} ${-30 - i * 50} L0 ${-120 - i * 50} L${70 - i * 14} ${-30 - i * 50}Z`), '#2f5a4a', '#1f4a3a', -3, -3, 4); }

class Play {
  constructor(run) {
    this.run = run; this.t = 0; this.fire = 0.6; this.night = 1; this.clock = 0; this.sticks = []; this.spawnIn = 0.5; this.gust = 0; this.gustIn = rand(5, 8); this.rain = 0; this.held = 0; this.happy = 0; this.dawn = 0; this.done = false;
    this.flies = Array.from({ length: 10 }, () => ({ x: rand(-200, 200), y: rand(-500, -150), p: rand(6) }));
  }
  get ground() { return -this.run.bot - 120; }
  get burn() { return 0.04 + this.night * 0.006 + (this.gust > 0 ? 0.1 : 0) + (this.rain > 0 ? 0.05 : 0); }
  paint() {}
  resize() {} move() {}
  down(x, y) {
    const s = this.sticks.find(q => Math.hypot(q.x - x, q.y - y) < 54 && !q.gone); if (!s) return;
    s.gone = true; play('pop'); this.fire = Math.min(1.25, this.fire + 0.18); this.held = 0.3;
    this.run.fx.add('ember', 0, this.ground - 40, { vx: rand(-60, 60), vy: -160, life: 1, s: 6 });
    if (this.fire > 1) { this.run.fx.word('Zu wild!', 0, this.ground - 230, { size: 34, col: '#ffb040' }); play('hurt'); this.run.shake(4); }
  }
  update(dt) {
    const { run } = this; this.t += dt; this.held -= dt; this.happy -= dt;
    if (this.done) { this.dawn = Math.min(1, this.dawn + dt * 0.8); this.doneT = (this.doneT || 0) + dt; if (this.doneT >= 1.8) run.end(); return; }
    this.clock += dt; this.gust -= dt; this.rain -= dt; this.gustIn -= dt;
    if (this.gustIn <= 0) { this.gustIn = rand(lerp(7, 3.5, this.night / NIGHTS), lerp(10, 6, this.night / NIGHTS)); if (this.night >= 4 && Math.random() < 0.35) { this.rain = 3; run.fx.word('Nieselregen', 0, -run.h * 0.7, { size: 26, col: '#bfe6ff' }); } else { this.gust = 1.6; run.fx.word('Wind!', 0, -run.h * 0.7, { size: 30, col: '#fff' }); play('tap'); } }
    // Zu wild brennt es schneller runter und frisst Holz, zu klein geht es aus.
    this.fire -= this.burn * dt * (this.fire > 1 ? 2.4 : 1);
    if (this.fire <= 0) { this.fire = 0; play('over'); run.fx.word('Aus...', 0, this.ground - 150, { size: 44, col: '#c8d0e0' }); run.end(); return; }
    this.spawnIn -= dt; if (this.spawnIn <= 0 && this.sticks.filter(s => !s.gone).length < 4) { this.spawnIn = lerp(0.9, 1.4, this.night / NIGHTS) * rand(0.8, 1.2); const side = Math.random() < 0.5 ? -1 : 1; this.sticks.push({ x: side * rand(90, Math.min(190, run.fw / 2 - 30)), y: this.ground + rand(-260, -20), r: rand(-0.6, 0.6), t: 0, life: rand(4, 6) }); }
    for (const s of this.sticks) { s.t += dt; if (s.t > s.life) s.gone = true; } this.sticks = this.sticks.filter(s => !s.gone);
    if (this.clock >= NIGHT_SECS) {
      this.clock = 0; run.add(1); this.happy = 1.5; play('level'); run.fx.confetti(-120, 120, -run.h * 0.7, 20);
      if (this.night >= NIGHTS) { this.done = true; run.bonus = Math.min(40, run.bonus + 30); run.fx.word('Die Sonne geht auf!', 0, -run.h * 0.62, { size: 36 }); }
      else { this.night++; run.fx.word(`Nacht ${this.night}`, 0, -run.h * 0.62, { size: 44 }); }
    }
  }
  draw(c) {
    const { run } = this, g0 = this.ground, d = this.dawn, sky = c.createLinearGradient(0, -run.h, 0, 0);
    sky.addColorStop(0, d ? `rgb(${lerp(20, 255, d)},${lerp(24, 190, d)},${lerp(60, 150, d)})` : '#141838'); sky.addColorStop(1, d ? `rgb(${lerp(40, 255, d)},${lerp(50, 230, d)},${lerp(80, 190, d)})` : '#2a3058'); c.fillStyle = sky; c.fillRect(-run.w / 2, -run.h, run.w, run.h);
    if (!d) for (let i = 0; i < 30; i++) at(c, -run.w / 2 + ((i * 97) % 100) / 100 * run.w, -run.h + 40 + ((i * 53) % 100) / 100 * run.h * 0.5, () => flat(c, starPath(3 + (i % 3), 0.42), '#fff3a8', 0.4 + 0.4 * Math.sin(this.t * 1.5 + i)));
    at(c, run.w / 2 - 70, -run.h + run.top + 70, () => { flat(c, E(0, 0, 34), d ? '#fff3a8' : '#f4f1d8'); if (!d) flat(c, E(12, -6, 30), '#141838'); });
    for (let i = 0; i < 7; i++) at(c, -run.w / 2 + i * run.w / 6, g0 - 20 - (i % 2) * 20, () => tree(c), 0, 0.9 + (i % 3) * 0.2);
    flat(c, R(-run.w / 2, g0 - 10, run.w, -g0 + 10), d ? '#6fb55a' : '#1f3a30');
    const k = clamp(this.fire / 1.1), light = c.createRadialGradient(0, g0 - 40, 10, 0, g0 - 40, 260 + k * 160); light.addColorStop(0, `rgba(255,190,90,${0.35 * k})`); light.addColorStop(1, 'rgba(255,190,90,0)'); c.fillStyle = light; c.fillRect(-run.w / 2, -run.h, run.w, run.h);
    if (!d) for (const f of this.flies) { const a = 0.5 + 0.5 * Math.sin(this.t * 3 + f.p); flat(c, E(f.x + Math.sin(this.t * 0.7 + f.p) * 30, f.y + Math.cos(this.t * 0.9 + f.p) * 20, 4), '#fff6a0', a); }
    at(c, 0, g0, () => { fireplace(c); flame(c, Math.min(1.25, this.fire), this.t); });
    if (this.gust > 0) for (let i = 0; i < 4; i++) line(c, `M${-run.w / 2 + ((this.t * 400 + i * 120) % (run.w + 100))} ${-run.h * (0.3 + i * 0.1)} q40 -10 80 0`, 3, 'rgba(255,255,255,.4)');
    if (this.rain > 0) for (let i = 0; i < 30; i++) { const x = -run.w / 2 + ((i * 41 + this.t * 60) % run.w), y = -run.h + ((i * 89 + this.t * 700) % run.h); line(c, `M${x} ${y} l-4 14`, 2, 'rgba(190,230,255,.6)'); }
    for (const s of this.sticks) at(c, s.x, s.y, () => { flat(c, E(0, 0, 50, 26), '#fff6a0', 0.12 + 0.08 * Math.sin(this.t * 6)); stick(c); }, s.r + (s.t > s.life - 1 ? Math.sin(s.t * 30) * 0.1 : 0), Math.min(1, s.t * 5));
    at(c, -Math.min(130, run.fw / 2 - 70), g0 + 10, () => drawCapy(c, { fur: run.capy.fur, genes: run.capy.genes, form: run.capy.form, outfit: run.capy.outfit }, { t: this.t, eyes: this.happy > 0 || d ? 'happy' : this.fire < 0.25 ? 'wide' : 'open', mouth: this.fire < 0.25 ? 'o' : 'smile', open: this.held > 0 ? 0.6 : 0.2, lookX: 0.7, lookY: 0.2, arm: this.held > 0 ? 2 : 0.4 }), 0, 0.32);
    // Anzeige: Feuer und Nacht
    const top = -run.h + run.top + 20, bw = Math.min(260, run.fw - 80); say(c, d ? 'Geschafft!' : `Nacht ${this.night} von ${NIGHTS}`, 0, top, 24, '#fff');
    flat(c, R(-bw / 2, top + 22, bw, 14, 7), 'rgba(255,255,255,.2)'); flat(c, R(-bw / 2 + bw * 0.18, top + 22, bw * (0.91 - 0.18), 14, 0), 'rgba(124,207,95,.35)'); flat(c, R(-bw / 2, top + 22, bw * clamp(this.fire / 1.25), 14, 7), this.fire > 1 ? '#ff6a2a' : this.fire < 0.25 ? '#c8d0e0' : '#ffb040');
    flat(c, R(-bw / 2, top + 42, bw * clamp(this.clock / NIGHT_SECS), 5, 3), '#fff3a8', 0.7);
  }
}

export const wald = {
  name: 'Nacht im Wald', unit: 'Nächte', short: 'Halt das Lagerfeuer an!', lives: 0, Play,
  how: 'Tipp auf Holz, das am Rand auftaucht, und leg es ins Feuer. Nicht zu klein, sonst geht es aus. Nicht zu wild, sonst brennt es schneller ab. Schaffst du zehn Nächte?',
  thumb(c, w, h) {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#141838'); g.addColorStop(1, '#2a3058'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) at(c, i * w / 3, h * 0.72, () => tree(c), 0, 0.4); flat(c, R(0, h * 0.72, w, h), '#1f3a30');
    at(c, w * 0.6, h * 0.86, () => { fireplace(c); flame(c, 0.8, 1); }, 0, 0.32); at(c, w * 0.26, h * 0.98, () => drawCapy(c, { fur: 'klassisch', outfit: {} }, { eyes: 'happy', open: 0.3, lookX: 0.7 }), 0, 0.2);
  },
};
