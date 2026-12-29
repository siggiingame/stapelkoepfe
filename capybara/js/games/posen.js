// Pose nachmachen: Das Tanz-Capy zeigt eine Reihe von Posen. Mach sie in derselben Reihenfolge nach.
// Jede Runde kommt eine Pose dazu. Eigene Posen, keine bekannten Tänze.

import { INK, P, E, R, ink, line, flat, at, clamp, lerp, rand, pick, button, hit, say, backdrop } from './kit.js';
import { Actor } from '../actor.js';
import { play } from '../sound.js';

const MOVES = [
  { id: 'cheer', text: 'Jubeln', col: '#ffd84a' },
  { id: 'bow', text: 'Verbeugen', col: '#ffb3c8' },
  { id: 'flex', text: 'Muskeln', col: '#9be070' },
  { id: 'twirl', text: 'Drehen', col: '#9fd8ff' },
  { id: 'salute', text: 'Grüßen', col: '#c7b4ff' },
  { id: 'peek', text: 'Gucken', col: '#ffc28a' },
];

const still = a => { a.idleIn = 99; };

class Play {
  constructor(run) {
    this.run = run; this.t = 0; this.seq = []; this.step = 0; this.phase = 'pause'; this.wait = 1.2; this.left = 0; this.flash = null;
    const me = run.capy, teacher = { ...me, id: 'lehrer', name: 'Lehrer', fur: me.fur === 'nebel' ? 'vanille' : 'nebel', genes: undefined, form: undefined, outfit: { hat: 'zylinder', neck: 'fliege' }, sleeping: false, food: 100, fun: 100, clean: 100, energy: 100 };
    this.a = new Actor(teacher); this.b = new Actor({ ...me, sleeping: false, food: 100, fun: 100, clean: 100, energy: 100 }); still(this.a); still(this.b);
    this.grow();
  }
  get moves() { return MOVES.slice(0, this.seq.length >= 6 ? 6 : 4); }
  grow() { this.seq.push(pick(this.moves.length === 4 && this.seq.length >= 5 ? MOVES : this.moves).id); this.phase = 'pause'; this.wait = 1; this.step = 0; }
  get beat() { return Math.max(0.6, 1.05 - this.seq.length * 0.035); }
  buttons() {
    const { run } = this, list = this.moves, cols = list.length > 4 ? 3 : 2, w = Math.min(170, (run.fw - 40) / cols - 10), hgt = 58, y0 = -run.bot - 40 - (Math.ceil(list.length / cols) - 1) * (hgt + 12);
    return list.map((m, i) => ({ ...m, x: (i % cols - (cols - 1) / 2) * (w + 12), y: y0 + Math.floor(i / cols) * (hgt + 12), w, h: hgt }));
  }
  paint(c) { backdrop(c, this.run, '#ffd6ec', '#fff3c8'); }
  resize() {} move() {}
  down(x, y) {
    if (this.phase !== 'du') return; const b = this.buttons().find(q => hit(q, x, y)); if (!b) return;
    this.b.do(b.id); this.flash = { id: b.id, t: 0.25 };
    if (b.id !== this.seq[this.step]) { this.wrong(); return; }
    play('pop'); this.step++; this.left = 4;
    if (this.step >= this.seq.length) { this.run.add(1); play('yay'); this.run.fx.confetti(-120, 120, -this.run.h * 0.6, 24); this.run.fx.word(pick(['Super!', 'Genau so!', 'Perfekt!', 'Wow!']), 0, -this.run.h * 0.62, { size: 40 }); this.a.do('yay'); this.grow(); this.wait = 1.4; }
  }
  wrong() { play('hurt'); this.run.shake(8); this.b.do('no'); this.a.do('no'); this.run.fx.word('Ups!', 0, -this.run.h * 0.62, { size: 42, col: '#fff' }); this.phase = 'aus'; this.run.hurt(); }
  update(dt) {
    this.t += dt; still(this.a); still(this.b); this.a.update(dt); this.b.update(dt); if (this.flash) { this.flash.t -= dt; if (this.flash.t <= 0) this.flash = null; }
    if (this.phase === 'pause') { this.wait -= dt; if (this.wait <= 0) { this.phase = 'zeigen'; this.step = 0; this.wait = 0.2; } }
    else if (this.phase === 'zeigen') { this.wait -= dt; if (this.wait <= 0) { if (this.step < this.seq.length) { const id = this.seq[this.step]; this.a.do(id); this.flash = { id, t: this.beat * 0.6 }; play('tap'); this.step++; this.wait = this.beat; } else { this.phase = 'du'; this.step = 0; this.left = 5; } } }
    else if (this.phase === 'du') { this.left -= dt; if (this.left <= 0) this.wrong(); }
  }
  draw(c) {
    const { run } = this, ground = -run.bot - 40 - Math.ceil(this.moves.length / (this.moves.length > 4 ? 3 : 2)) * 70 - 20, z = Math.min(0.42, (run.fw / 2 - 20) / 300);
    flat(c, R(-run.w / 2, ground, run.w, 8), '#e8b0d0'); for (let x = -run.w / 2; x < run.w / 2; x += 60) flat(c, R(x, ground + 8, 30, 6), '#f4c8e0');
    for (const [a, x] of [[this.a, -run.fw / 4], [this.b, run.fw / 4]]) { a.x = x; a.y = ground; a.s = z; a.draw(c); }
    say(c, 'Lehrer', -run.fw / 4, ground + 28, 18); say(c, 'Du', run.fw / 4, ground + 28, 18);
    const top = -run.h + run.top + 30;
    say(c, this.phase === 'zeigen' ? 'Schau genau hin!' : this.phase === 'du' ? `Jetzt du! ${this.step}/${this.seq.length}` : this.phase === 'aus' ? 'Daneben!' : `Runde ${this.seq.length}`, 0, top, 26);
    if (this.phase === 'du') { const k = clamp(this.left / 5); flat(c, R(-80, top + 20, 160, 10, 5), 'rgba(59,35,23,.15)'); flat(c, R(-80, top + 20, 160 * k, 10, 5), k < 0.3 ? '#ff6f7a' : '#7ccf5f'); }
    for (const b of this.buttons()) { const lit = this.flash?.id === b.id; button(c, { ...b, col: lit ? '#ffffff' : b.col, y: b.y + (lit ? 3 : 0) }, this.phase === 'du' || lit); }
  }
}

export const posen = {
  name: 'Pose nachmachen', unit: 'Runden', short: 'Mach die Posen nach!', lives: 1, Play,
  how: 'Der Lehrer zeigt Posen. Tipp danach die Knöpfe in derselben Reihenfolge. Jede Runde kommt eine Pose dazu, später gibt es mehr Knöpfe.',
  thumb(c, w, h) {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffd6ec'); g.addColorStop(1, '#fff3c8'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (const [x, fur, act] of [[0.3, 'nebel', 'cheer'], [0.72, 'klassisch', 'flex']]) { const a = new Actor({ id: fur, fur, outfit: fur === 'nebel' ? { hat: 'zylinder' } : {}, food: 100, fun: 100, clean: 100, energy: 100, love: 0, born: 0 }); a.do(act); a.update(0.5); a.x = w * x; a.y = h - 6; a.s = 0.22; a.draw(c); }
  },
};
