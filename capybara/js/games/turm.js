// Capy-Turm: schaukelnde Capybaras im richtigen Moment fallen lassen und stapeln.

import { lookKey, lookFromKey } from '../genes.js';
import { INK, TAU, P, E, R, ink, line, flat, inside, at, cel, clamp, lerp, rand, pick, sprite, mix, shuffle } from './kit.js';
import { drawLoaf, FUR } from '../capy.js';
import { tree, bush, bloom } from '../rooms.js';
import { play } from '../sound.js';

const WIDE = 150, HIGH = 62, K = 0.76;
const SKY = [[0, '#58c1f2', '#dff6fb'], [12, '#5aa7ea', '#ffe3b8'], [24, '#7a68c9', '#ff9f8a'], [38, '#2b2f7a', '#8a5fb8'], [55, '#12143f', '#3a357f'], [80, '#0a0b2a', '#241f5c']];
const cloud = P('M-46 6 C-64 6 -64 -16 -46 -17 C-42 -36 -14 -38 -6 -24 C6 -38 34 -34 34 -17 C54 -20 62 6 44 7 Q0 14 -46 6Z');

class Play {
  constructor(run) {
    this.run = run; this.t = 0; this.cam = 0; this.pile = [{ x: 0, fur: lookKey(run.capy), face: 'open', base: true, tw: 0, flip: 1 }]; this.phase = 0; this.loose = null; this.lost = []; this.combo = 0; this.next = []; this.ready = 0; this.wob = 0; this.stars = Array.from({ length: 50 }, () => [Math.random(), Math.random(), rand(1, 3), rand(TAU)]); this.sky = [[-120, 3.2, 1.3, 7], [110, 6.4, 1, 11], [-60, 10, 1.6, 5], [140, 14, 1.2, 9], [-150, 19, 1, 8]].map(([x, y, s, v]) => ({ x, y, s, v }));
    const s = run.u * run.d * K; this.pics = {}; for (const f of Object.keys(FUR)) for (const [n, p] of [['open', { lookY: -0.2 }], ['happy', { eyes: 'happy', open: 0.45, blush: 1 }], ['wide', { eyes: 'wide', mouth: 'o' }]]) this.pics[`${f}-${n}`] = null; this.make = (f, n) => this.pics[`${f}-${n}`] ??= sprite(230, 140, s, c => drawLoaf(c, lookFromKey(f), { open: { lookY: 0.15 }, happy: { eyes: 'happy', open: 0.45, blush: 1 }, wide: { eyes: 'wide', mouth: 'o' }, calm: { lid: 1, squint: 0 } }[n]), 115, 126);
    this.hang();
  }
  get floor() { return -Math.max(60, this.run.bot + 40); }
  get n() { return this.pile.length - 1; }
  /** Bei den ersten Capybaras macht die eigene Bande mit, danach kommen Freunde. */
  hang() { if (!this.next.length) this.next = shuffle(Object.keys(FUR)); const own = this.run.band.filter(c => c.id !== this.run.capy.id)[this.n]; this.cur = { fur: own ? lookKey(own) : this.next.pop(), flip: Math.random() < 0.5 ? -1 : 1 }; this.phase = rand() < 0.5 ? 0 : Math.PI; this.ready = 0; }
  get speed() { return 1.7 + Math.min(1.9, this.n * 0.075); } get reach() { return Math.min(this.run.fw / 2 - 66, 112 + this.n * 3); }
  topY() { return this.floor - this.pile.length * HIGH + this.cam; }
  sway(i) { return Math.sin(this.t * 1.35) * Math.min(1, this.n / 14) * 15 * Math.pow((i + 1) / this.pile.length, 1.6) + Math.sin(this.t * 13) * this.wob * (i / this.pile.length) * 8; }
  hook() { const a = Math.sin(this.phase) * this.reach; return [a, -this.run.h + this.run.top + 78 + Math.abs(Math.sin(this.phase)) * -12]; }
  paint() {} move() {}
  down() { if (this.loose || this.ready < 0.12) return; const [x, y] = this.hook(); this.loose = { ...this.cur, x, y: y + HIGH + 16, v: 60 }; this.cur = null; play('whoosh'); }

  update(dt) {
    const { run } = this; this.t += dt; this.ready += dt; this.phase += this.speed * dt; this.wob *= Math.pow(0.1, dt); for (const p of this.pile) p.tw *= Math.pow(0.004, dt);
    const want = Math.max(0, this.pile.length * HIGH - run.h * 0.4); this.cam = lerp(this.cam, want, 1 - Math.pow(0.02, dt));
    for (const d of this.sky) { d.x += d.v * dt; if (d.x > run.w / 2 + 100) d.x = -run.w / 2 - 100; }
    const l = this.loose; if (l) {
      l.v += 2100 * dt; l.y += l.v * dt; const top = this.topY(), i = this.pile.length - 1, tx = this.pile[i].x + this.sway(i);
      if (l.y >= top && !l.miss) {
        const dx = l.x - tx, off = Math.abs(dx);
        if (off < WIDE * 0.56) { const perfect = off < 11; if (perfect) this.combo++; else this.combo = 0; this.pile[i].face = 'happy'; this.pile[i].tw = 1; this.pile.push({ x: perfect ? this.pile[i].x : this.pile[i].x + dx, fur: l.fur, flip: l.flip, face: 'happy', tw: 1 }); this.loose = null; this.wob = Math.min(1, off / 60); run.add(1); play('land'); this.cheer(perfect, off, l.x, top); this.hang(); }
        else { l.miss = true; l.vx = Math.sign(dx) * 170; l.vr = Math.sign(dx) * 4; l.v = -260; l.rot = 0; play('hurt'); this.combo = 0; }
      } else if (l.miss) { l.x += l.vx * dt; l.rot += l.vr * dt; if (l.y > 160) { this.loose = null; run.fx.word('Ups!', clamp(l.x, -120, 120), -120, { size: 44, col: '#fff' }); run.shake(6); run.hurt(); if (!run.over) this.hang(); } }
    }
  }
  cheer(perfect, off, x, y) {
    const { run } = this; if (perfect) { run.fx.stars(x, y - 20, 12, 160); play(this.combo > 1 ? 'yay' : 'star'); if (this.combo > 1) { run.bonus += 1; run.fx.word(`Perfekt x${this.combo}`, 0, y - 110, { size: 44 }); } else run.fx.word('Perfekt!', 0, y - 110, { size: 46 }); } else if (off > WIDE * 0.42) run.fx.word(pick(['Puh!', 'Knapp!', 'Uff!']), 0, y - 110, { size: 40, col: '#fff' });
    for (let i = 0; i < 4; i++) run.fx.add('puff', x + (i < 2 ? -1 : 1) * rand(50, 80), y + rand(-2, 10), { life: 0.4, s: rand(6, 12), vx: (i < 2 ? -1 : 1) * 60 }); if (this.n % 10 === 0) { run.fx.confetti(-run.w / 2, run.w / 2, -run.h + 60, 40); play('yay'); run.fx.word(`${this.n} Stück!`, 0, y - 170, { size: 54, col: '#8fe3ff', life: 1.5 }); }
  }
  draw(c) {
    const { run } = this, { w, h } = run, m = this.cam / HIGH; let i = 0; while (i < SKY.length - 2 && m > SKY[i + 1][0]) i++; const a = SKY[i], b = SKY[i + 1], k = clamp((m - a[0]) / (b[0] - a[0])), g = c.createLinearGradient(0, -h, 0, 0); g.addColorStop(0, mix(a[1], b[1], k)); g.addColorStop(1, mix(a[2], b[2], k)); c.fillStyle = g; c.fillRect(-w / 2 - 20, -h - 20, w + 40, h + 40);
    const night = clamp((m - 24) / 16); if (night > 0) for (const [x, y, s, p] of this.stars) flat(c, E((x - 0.5) * w, ((y * h + this.cam * 0.1) % h) - h, s), '#fff6d8', night * (0.5 + 0.5 * Math.sin(this.t * 2 + p)));
    for (const d of this.sky) { const y = this.floor - d.y * 90 + this.cam * 0.5; at(c, d.x, y, () => { c.save(); c.globalAlpha = 0.85; flat(c, cloud, '#fff'); line(c, cloud, 3, 'rgba(90,130,170,.4)'); c.restore(); }, 0, d.s); }
    const f = this.floor + this.cam; if (f < 200) this.ground(c, f);
    // Der Turm, von unten nach oben
    this.pile.forEach((p, i) => { const y = this.floor - i * HIGH + this.cam; if (y < -h - 80 || y > 170) return; const top = i === this.pile.length - 1, danger = this.loose && !this.loose.miss && top; this.make(p.fur, danger ? 'wide' : p.tw > 0.2 || top ? 'happy' : 'open').draw(c, p.x + this.sway(i), y, this.sway(i) * 0.0025, K * p.flip * (1 + p.tw * 0.09), K * (1 - p.tw * 0.16)); });
    const l = this.loose; if (l) this.make(l.fur, 'wide').draw(c, l.x, l.y, l.rot || 0, K * l.flip * 0.97, K * 1.04);
    const [x, y] = this.hook(), ang = Math.sin(this.phase) * -0.12; line(c, `M${x * 0.35} ${-h - 10} L${x} ${y - 34}`, 9); line(c, `M${x * 0.35} ${-h - 10} L${x} ${y - 34}`, 3.6, '#f6cd8f');
    at(c, x, y, () => { line(c, `M0 -34 L-60 ${HIGH - 38} M0 -34 L60 ${HIGH - 38}`, 6); if (this.cur) this.make(this.cur.fur, 'open').draw(c, 0, HIGH + 12, 0, K * this.cur.flip, K); ink(c, E(0, -36, 11), '#ffd23f', 4.5); cel(c, R(-72, HIGH + 9, 144, 12, 6), '#e8b06a', '#bf7f3f', -3, -3, 4.5); line(c, `M-60 ${HIGH - 38} V${HIGH + 10} M60 ${HIGH - 38} V${HIGH + 10}`, 5); }, ang);
  }
  ground(c, y) { const w = this.run.w, p = P(`M${-w / 2 - 20} ${y - 8} Q0 ${y - 18} ${w / 2 + 20} ${y - 8} V${y + 400} H${-w / 2 - 20}Z`); tree(c, -w / 2 + 46, y - 2, 0.9); bush(c, w / 2 - 44, y, 1.1); flat(c, p, '#a6df72'); inside(c, p, () => flat(c, P(`M${-w} ${y + 34} Q0 ${y + 14} ${w} ${y + 34} V${y + 500} H${-w}Z`), '#7fce63')); line(c, p, 5); for (const [x, q, k] of [[-130, 24, '#ff8fab'], [120, 28, '#fff'], [160, 16, '#ffd23f']]) bloom(c, x, y + q, 0.8, k); flat(c, E(0, y + 1, 92, 9), INK, 0.2); }
}

export const turm = {
  name: 'Capy-Turm', unit: 'Capys', short: 'Stapel sie hoch!', lives: 3, Play,
  how: 'Tipp auf den Bildschirm, wenn das Capybara genau über dem Turm schaukelt.',
  thumb(c, w, h) {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#7a8be0'); g.addColorStop(1, '#ffc9a8'); c.fillStyle = g; c.fillRect(0, 0, w, h); at(c, 34, 40, () => flat(c, cloud, '#fff', 0.8), 0, 0.5); at(c, 152, 62, () => flat(c, cloud, '#fff', 0.8), 0, 0.42);
    ['schoko', 'erdbeer', 'klassisch'].forEach((f, i) => at(c, 88 + [0, 5, -4][i], 110 - i * 27, () => drawLoaf(c, f, i === 2 ? { eyes: 'happy', open: 0.5 } : {}), 0, 0.34 * (i === 1 ? -1 : 1), 0.34)); line(c, 'M108 -4 L118 4', 3); at(c, 122, 28, () => drawLoaf(c, 'minze', { eyes: 'wide', mouth: 'o' }), 0.1, 0.27);
  },
};
