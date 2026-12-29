// Eierklau: Gans Gerda brütet über einem Haufen bemalter Eier. Schnapp dir Eier, solange sie nicht hinschaut.
// Dreht sie sich um, Finger weg! Bemalte Eier kommen ins Album. Sonst gibt es nur Münzen.

import { INK, P, E, R, ink, line, flat, inside, at, cel, clamp, lerp, rand, pick, sprite, say } from './kit.js';
import { drawCapy } from '../capy.js';
import { drawEgg, EGG_IDS } from '../eggs.js';
import { play } from '../sound.js';

const NESTS = [[-140, -150], [-40, -120], [70, -165], [150, -110], [-100, -250], [30, -260], [130, -235]];

function goose(c, look, t, honk) {
  // look: 0 = schaut weg, 1 = schaut her. Dazwischen dreht sie den Kopf.
  const s = lerp(1, -1, clamp(look)), bob = Math.sin(t * 2) * 3;
  cel(c, P('M-90 0 C-110 -60 -60 -110 10 -100 C70 -96 100 -50 90 0 C60 20 -60 20 -90 0Z'), '#ffffff', '#e0e4ec', -6, -6);
  line(c, 'M-60 -40 Q-10 -10 50 -46', 4, '#c9ced8'); line(c, 'M-40 -20 Q0 0 40 -24', 4, '#c9ced8');
  at(c, 40 * s, -90 + bob, () => {
    cel(c, P('M-14 0 C-18 -60 -20 -110 0 -130 C24 -140 40 -126 36 -110 C30 -90 16 -60 14 0Z'), '#ffffff', '#e0e4ec', -3, -3);
    at(c, 10, -118, () => { c.scale(s < 0 ? -1 : 1, 1);
      ink(c, P(honk ? 'M14 -10 L52 -18 L50 -6 L18 0 L50 6 L52 18 L14 8Z' : 'M14 -8 C36 -10 54 -6 56 0 C54 6 36 8 14 6Z'), '#ff9640', 3.5);
      if (look > 0.6) { flat(c, E(4, -8, 6, 8), INK); flat(c, E(6, -10, 2.2), '#fff'); } else line(c, 'M-2 -8 Q4 -4 10 -8', 3);
    });
  });
  for (const x of [-30, 30]) ink(c, P(`M${x - 4} 8 V22 L${x - 16} 30 H${x + 16} L${x + 4} 22 V8Z`), '#ff9640', 3);
}
function nest(c) { flat(c, E(0, 6, 60, 18), INK, 0.15); cel(c, P('M-58 0 C-60 -24 60 -24 58 0 C50 16 -50 16 -58 0Z'), '#d9a86a', '#b8874a', -3, -3, 4); for (let x = -48; x < 50; x += 12) line(c, `M${x} -12 l8 14`, 2.5, '#a8743a'); }

class Play {
  constructor(run) {
    this.run = run; this.t = 0; this.look = 0; this.state = 'weg'; this.timer = rand(2.2, 3.4); this.eggs = []; this.spawnIn = 0.2; this.honk = 0; this.got = 0; this.grab = 0;
    run.extra = { eggs: [] }; const s = run.u * run.d; this.pics = { plain: sprite(100, 120, s * 0.5, c => drawEgg(c)), nest: sprite(130, 50, s * 0.62, nest, 65, 30) };
    for (const id of EGG_IDS) this.pics[id] = sprite(100, 120, s * 0.5, c => drawEgg(c, id));
  }
  get k() { return Math.min(1, this.t / 60); }
  paint(c) {
    const { run } = this, g = c.createLinearGradient(0, -run.h, 0, 0); g.addColorStop(0, '#bfe9ff'); g.addColorStop(0.45, '#eaf8ff'); g.addColorStop(0.46, '#9fd67a'); g.addColorStop(1, '#6fb55a'); c.fillStyle = g; c.fillRect(-run.w / 2, -run.h, run.w, run.h);
    at(c, -run.w / 2 + 70, -run.h * 0.55, () => { cel(c, P('M-60 0 V-80 L0 -130 L60 -80 V0Z'), '#ff9a7a', '#e07a5a', -4, -4); ink(c, R(-16, -50, 32, 50, 6), '#7a4a2a', 4); });
    for (let x = -run.w / 2; x < run.w / 2; x += 46) line(c, `M${x} ${-run.h * 0.54} v-40 M${x - 23} ${-run.h * 0.54 - 26} h46`, 6, '#c98a5a');
    for (const [x, y] of NESTS) this.pics.nest.draw(c, x, y);
  }
  resize() {}
  move() {}
  down(x, y) {
    const e = this.eggs.filter(q => !q.gone).sort((a, b) => Math.hypot(a.x - x, a.y - 30 - y) - Math.hypot(b.x - x, b.y - 30 - y))[0];
    if (!e || Math.hypot(e.x - x, e.y - 30 - y) > 60) return;
    if (this.look > 0.5) { this.caught(e); return; }
    e.gone = true; e.fly = 0; this.grab = 0.3; this.got++;
    if (e.id) { this.run.extra.eggs.push(e.id); const n = e.id === 'gold' ? 10 : 4; this.run.add(n); play('star'); this.run.fx.stars(e.x, e.y - 30, 10, 140); this.run.fx.word(`+${n}`, e.x, e.y - 80, { size: 36 }); }
    else { this.run.add(1); play('pop'); this.run.fx.word('+1', e.x, e.y - 70, { size: 28, col: '#fff', life: 0.5, rot: 0 }); }
    this.flying = [...(this.flying || []), { x: e.x, y: e.y - 30, id: e.id, k: 0 }];
  }
  caught(e) { this.honk = 0.9; play('hurt'); this.run.shake(10); this.run.fx.word('Schnatter!', 90, -this.run.h * 0.62, { size: 40, col: '#fff' }); e.gone = true; this.run.hurt(); }
  update(dt) {
    const { run } = this, k = this.k; this.t += dt; this.honk -= dt; this.grab -= dt; this.timer -= dt;
    // Gerda: schaut weg, wird misstrauisch (zuckt), dreht sich, schaut, dreht zurück
    if (this.timer <= 0) {
      if (this.state === 'weg') { this.state = 'zuck'; this.timer = lerp(0.75, 0.38, k); play('tap'); }
      else if (this.state === 'zuck') { this.state = Math.random() < 0.18 + k * 0.1 ? 'weg' : 'dreh'; this.timer = this.state === 'weg' ? rand(1, 2.4) : 0.18; }
      else if (this.state === 'dreh') { this.state = 'guck'; this.timer = rand(1, 1.8 + k); }
      else { this.state = 'weg'; this.timer = rand(lerp(2.6, 1.3, k), lerp(3.8, 2.2, k)); }
    }
    this.look = lerp(this.look, this.state === 'dreh' || this.state === 'guck' ? 1 : this.state === 'zuck' ? 0.25 : 0, Math.min(1, dt * 14));
    // Neue Eier legen
    this.spawnIn -= dt; const live = this.eggs.filter(e => !e.gone);
    if (this.spawnIn <= 0 && live.length < 4 + Math.round(k * 2)) { this.spawnIn = lerp(1, 0.55, k); const free = NESTS.filter(([x, y]) => !live.some(e => e.x === x && e.y === y)); if (free.length) { const [x, y] = pick(free), r = Math.random(); this.eggs.push({ x, y, id: r < 0.012 ? 'gold' : r < 0.1 ? pick(EGG_IDS.filter(i => i !== 'gold')) : null, t: 0, life: lerp(7, 4, k) }); } }
    for (const e of this.eggs) { e.t += dt; if (!e.gone && e.t > e.life) { e.gone = true; run.fx.add('puff', e.x, e.y - 20, { life: 0.5, s: 14 }); } }
    this.eggs = this.eggs.filter(e => !e.gone || e.t < 0);
    for (const f of this.flying || []) f.k += dt * 2.2; this.flying = (this.flying || []).filter(f => f.k < 1);
  }
  draw(c) {
    const { run } = this, gx = Math.min(run.w / 2 - 110, 120), gy = -run.h * 0.47;
    for (const e of this.eggs) if (!e.gone) { const pop = Math.min(1, e.t * 5), wob = e.t > e.life - 1.2 ? Math.sin(e.t * 30) * 0.12 : 0; this.pics[e.id || 'plain'].draw(c, e.x, e.y - 30 * pop, wob, 0.5 * pop); }
    at(c, gx, gy, () => goose(c, this.look, this.t, this.honk > 0), 0, 0.8);
    if (this.state === 'zuck') say(c, '!', gx + 30, gy - 160, 40, '#ff5d5d');
    const bx = -run.w / 2 + 90, by = -run.bot - 40;
    at(c, bx, by, () => drawCapy(c, { fur: run.capy.fur, genes: run.capy.genes, form: run.capy.form, outfit: run.capy.outfit }, { t: this.t, eyes: this.honk > 0 ? 'dizzy' : this.grab > 0 ? 'happy' : 'open', open: this.grab > 0 ? 0.7 : 0.25, lookX: 0.6, lookY: -0.4, arm: this.grab > 0 ? 2.4 : 0.6 }), 0, 0.3);
    for (const f of this.flying || []) { const x = lerp(f.x, bx, f.k), y = lerp(f.y, by - 60, f.k) - Math.sin(f.k * Math.PI) * 120; this.pics[f.id || 'plain'].draw(c, x, y, f.k * 6, 0.45 * (1 - f.k * 0.5)); }
  }
}

export const eierklau = {
  name: 'Eierklau', unit: 'Punkte', short: 'Schnapp die Eier!', lives: 3, Play,
  how: 'Tipp auf Eier, solange Gans Gerda wegschaut. Zuckt sie, aufpassen! Schaut sie her, Finger weg. Bemalte Eier kommen ins Album.',
  thumb(c, w, h) {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#bfe9ff'); g.addColorStop(0.5, '#eaf8ff'); g.addColorStop(0.51, '#9fd67a'); g.addColorStop(1, '#6fb55a'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    at(c, w * 0.72, h * 0.86, () => goose(c, 0, 0, false), 0, 0.42); for (const [x, id] of [[0.18, 'streifen'], [0.34, null], [0.5, 'herz']]) at(c, w * x, h * 0.78, () => drawEgg(c, id), 0, 0.3);
  },
};
