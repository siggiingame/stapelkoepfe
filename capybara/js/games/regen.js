// Obstregen: Mit dem Korb auf dem Kopf Obst fangen und Stinkesocken ausweichen.

import { INK, TAU, P, E, ink, line, flat, inside, at, cel, HEART, clamp, lerp, rand, pick, sprite } from './kit.js';
import { FOOD } from '../food.js';
import { ROOMS, PLACES, dayPart } from '../rooms.js';
import { drawCapy } from '../capy.js';
import { play } from '../sound.js';

const FRUIT = ['apfel', 'banane', 'beere', 'yuzu', 'karotte', 'apfel', 'banane', 'beere', 'mais', 'melone', 'ananas', 'kuerbis'];
const WORTH = { melone: 2, ananas: 2, kuerbis: 2 };
const PILE = [[-40, -64, -0.3], [2, -70, 0.1], [42, -64, 0.4], [-20, -88, 0.5], [22, -90, -0.4], [0, -106, 0.1]];

function drawSock(c) {
  const f = P('M-14 -34 H16 L15 4 C15 10 24 12 32 18 C40 25 34 36 22 36 H-4 C-14 36 -16 26 -15 14Z');
  cel(c, f, '#8fae6a', '#6c8b4a', -4, -4, 0); inside(c, f, () => { line(c, 'M-20 -14 H22 M-20 0 H22', 6, '#dfe9c9'); flat(c, E(26, 30, 14, 12), '#5d7a3e'); flat(c, E(-8, 30, 9, 10), '#5d7a3e'); }); line(c, f, 5);
  ink(c, P('M-17 -40 H19 V-28 H-17Z'), '#dfe9c9', 5); flat(c, E(-3, 12, 2.8, 3.4), INK); flat(c, E(8, 12, 2.8, 3.4), INK); line(c, 'M-2 22 Q2 17 7 21', 3); line(c, 'M-8 6 l7 3 M13 6 l-7 3', 3);
}
function drawFumes(c, t) { for (let i = 0; i < 3; i++) { const x = -20 + i * 20, k = Math.sin(t * 5 + i * 2) * 5; line(c, `M${x} -46 q${7 + k} -9 0 -17 q${-7 - k} -9 0 -17`, 4.5, 'rgba(120,170,60,.75)'); } }
const drawGold = c => { flat(c, E(0, 0, 52), '#fff3a8', 0.5); FOOD.yuzu.draw(c); for (const [x, y, s] of [[-34, -26, 9], [36, -14, 7], [26, 34, 8]]) at(c, x, y, () => ink(c, P('M0 -10 L3 -3 10 0 3 3 0 10 -3 3 -10 0 -3 -3Z'), '#fff', 2.4), 0, s / 9); };

const basket = items => ({ draw(c) {
  ink(c, E(0, -56, 84, 17), '#8a5a2e', 5); items.slice(-6).forEach((id, i) => at(c, PILE[i][0], PILE[i][1], () => FOOD[id].draw(c), PILE[i][2], 0.66));
  const p = P('M-84 -56 C-80 -20 -62 2 -52 5 Q0 18 52 5 C62 2 80 -20 84 -56 Q0 -26 -84 -56Z');
  cel(c, p, '#e8b06a', '#bf7f3f', -7, -5, 0); inside(c, p, () => { c.save(); c.globalAlpha *= 0.55; for (let y = -46; y < 16; y += 15) line(c, `M-90 ${y - 12} Q0 ${y + 14} 90 ${y - 12}`, 3.4, '#9a6430'); for (let x = -66; x < 70; x += 22) line(c, `M${x} -60 L${x * 0.72} 18`, 3.4, '#9a6430'); c.restore(); });
  line(c, p, 5.5); line(c, 'M-84 -56 Q0 -26 84 -56', 14); line(c, 'M-84 -56 Q0 -26 84 -56', 6, '#f6cd8f');
} });

class Play {
  constructor(run) {
    this.run = run; this.x = this.tx = 0; this.items = []; this.wait = 0.5; this.t = 0; this.pile = []; this.dizzy = 0; this.glad = 0; this.lastSock = 0; this.squash = 0; this.v = 0;
    const s = run.u * run.d * 0.56; this.pics = {}; for (const id of new Set(FRUIT)) this.pics[id] = sprite(116, 116, s * 1.05, c => FOOD[id].draw(c));
    this.pics.sock = sprite(100, 110, s * 1.05, drawSock); this.pics.gold = sprite(120, 120, s * 1.05, drawGold); this.pics.heart = sprite(110, 110, s, c => { c.scale(3.6, 3.6); ink(c, P(HEART), '#ff5d7e', 1.7); flat(c, E(-5, -5, 2.4, 1.8, -0.6), '#fff'); });
  }
  get ground() { return -Math.max(66, this.run.bot + 44); }
  get rim() { return this.ground - 0.5 * 352 - 16; }
  paint(c) { const { w, h } = this.run, z = 0.86; c.save(); c.translate(0, this.ground); c.scale(z, z); ROOMS.wiese.back(c, { l: -w / 2 / z, r: w / 2 / z, t: -(h + this.ground) / z, b: -this.ground / z + 4 }, { part: dayPart(new Date().getHours()) === 'night' ? 'evening' : dayPart(new Date().getHours()), place: PLACES[this.run.place] ? this.run.place : 'wiese' }); c.restore(); }
  move(x) { this.tx = clamp(x, -this.run.fw / 2 + 52, this.run.fw / 2 - 52); } down(x) { this.move(x); } resize() { this.move(this.tx); }

  update(dt) {
    const { run } = this; this.t += dt; const k = Math.min(1, this.t / 80); if (run.steer) this.move(this.tx + run.steer * 620 * dt);
    this.x = lerp(this.x, this.tx, 1 - Math.pow(0.00012, dt)); this.dizzy -= dt; this.glad -= dt; this.v += (-300 * this.squash - 15 * this.v) * dt; this.squash += this.v * dt;
    this.wait -= dt; if (this.wait <= 0) { this.wait = lerp(0.92, 0.33, k) * rand(0.8, 1.2); this.spawn(k); }
    const rim = this.rim;
    for (const i of this.items) {
      const y0 = i.y; i.y += i.vy * dt; i.rot += i.vr * dt; i.t += dt;
      if (y0 < rim + 26 && i.y > rim - 10 && Math.abs(i.x - this.x) < (i.kind === 'sock' ? 46 : 60)) { i.gone = true; this.take(i); }
      else if (i.y > this.ground - 4) { i.gone = true; if (i.kind === 'food') { run.fx.crumbs(i.x, this.ground - 8, FOOD[i.id].crumb, 6); } else run.fx.add('puff', i.x, this.ground - 12, { life: 0.5, s: 14 }); }
    }
    this.items = this.items.filter(i => !i.gone);
  }
  spawn(k) {
    const { run } = this, r = Math.random(), half = run.fw / 2 - 40; let kind = 'food'; const sock = lerp(0.12, 0.36, k);
    if (this.t > 5 && r < sock && this.lastSock < 2) kind = 'sock'; else if (r > 0.955) kind = 'gold'; else if (r > 0.925 && run.lives < 3) kind = 'heart'; this.lastSock = kind === 'sock' ? this.lastSock + 1 : 0;
    this.items.push({ kind, id: pick(FRUIT), x: clamp(this.x + rand(-250, 250), -half, half), y: -run.h - 40, vy: lerp(200, 455, k) * rand(0.92, 1.12), rot: rand(-0.3, 0.3), vr: rand(-1.4, 1.4), t: rand(5) });
  }
  take(i) {
    const { run } = this, y = this.rim;
    if (i.kind === 'sock') { this.dizzy = 0.9; this.pile = []; run.shake(9); play('hurt'); run.fx.word('Igitt!', clamp(this.x, -110, 110), y - 60, { size: 42, col: '#b7e07a' }); for (let n = 0; n < 6; n++) run.fx.add('puff', this.x + rand(-40, 40), y + rand(-20, 20), { life: 0.7, s: 16, vy: -40 }); run.hurt(); return; }
    this.v += 3.4; this.glad = 0.45;
    if (i.kind === 'heart') { run.heal(); play('heart'); run.fx.hearts(this.x, y - 20, 4); return; }
    const n = i.kind === 'gold' ? 5 : WORTH[i.id] || 1; this.pile.push(i.kind === 'gold' ? 'yuzu' : i.id); if (this.pile.length > 6) this.pile.shift(); run.add(n);
    if (i.kind === 'gold') { play('star'); run.fx.stars(this.x, y - 10, 10, 120); run.fx.word('+5', this.x, y - 54, { size: 44 }); } else { play('pop'); run.fx.word(`+${n}`, i.x, y - 40, { size: n > 1 ? 34 : 27, col: '#fff', life: 0.55, rot: 0 }); }
  }
  draw(c) {
    const g = this.ground, { run } = this;
    for (const i of this.items) { const near = clamp((i.y + run.h) / (run.h + g)); flat(c, E(i.x, g + 4, 12 + near * 14, 4 + near * 2), INK, 0.08 + near * 0.12); }
    const next = this.items.filter(i => i.y < this.rim).sort((a, b) => b.y - a.y)[0], z = 0.5, lean = clamp((this.tx - this.x) / 260, -0.16, 0.16), run2 = Math.min(1, Math.abs(this.tx - this.x) / 50);
    flat(c, E(this.x, g + 4, 68, 9), INK, 0.2);
    at(c, this.x, g, () => { c.scale(z, z); drawCapy(c, { fur: run.capy.fur, genes: run.capy.genes, form: run.capy.form, outfit: { ...run.capy.outfit, hat: undefined } }, { t: this.t, topper: basket(this.pile), lean, sx: 1 - this.squash * 0.8, sy: 1 + this.squash, hop: run2 * Math.abs(Math.sin(this.t * 17)) * 16,
      lookX: next ? clamp((next.x - this.x) / 130, -1, 1) : 0, lookY: -0.75, eyes: this.dizzy > 0 ? 'dizzy' : this.glad > 0 ? 'happy' : 'open', mouth: this.dizzy > 0 ? 'sad' : 'smile', open: this.dizzy > 0 ? 0 : this.glad > 0 ? 0.8 : 0.32, arm: 0.5 + run2 * Math.sin(this.t * 17) * 0.35 }); });
    for (const i of this.items) { if (i.kind === 'sock') at(c, i.x, i.y, () => { c.scale(0.56, 0.56); drawFumes(c, i.t); }); this.pics[i.kind === 'food' ? i.id : i.kind].draw(c, i.x, i.y, i.kind === 'heart' ? 0 : i.rot, i.kind === 'gold' ? 0.56 + Math.sin(i.t * 8) * 0.03 : 0.56); }
  }
}

export const regen = {
  name: 'Obstregen', unit: 'Punkte', short: 'Fang das Obst!', lives: 3, Play,
  how: 'Zieh dein Capybara hin und her und fang das Obst. Aber keine Stinkesocken!',
  thumb(c, w, h) {
    c.save(); c.translate(w / 2, h + 10); c.scale(0.36, 0.36); ROOMS.wiese.back(c, { l: -w / 0.72, r: w / 0.72, t: -(h + 10) / 0.36, b: 10 }, { part: 'day', place: 'wiese' });
    at(c, -40, 4, () => drawCapy(c, { fur: 'klassisch', outfit: {} }, { topper: basket(['apfel', 'yuzu', 'banane']), eyes: 'happy', open: 0.6, lookY: -0.4 }), 0, 0.5);
    for (const [id, x, y, r] of [['beere', 60, -210, 0.3], ['melone', -170, -190, -0.3], ['ananas', 170, -130, 0.4]]) at(c, x, y, () => FOOD[id].draw(c), r, 0.74); at(c, 130, -240, () => drawSock(c), 0.3, 0.66); c.restore();
  },
};
