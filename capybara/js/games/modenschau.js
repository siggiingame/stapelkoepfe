// Modenschau: Jede Woche ein neues Motto. Wähl für jeden Platz ein Teil, dann gibt die Jury Sterne.

import { INK, P, E, R, ink, line, flat, at, cel, starPath, clamp, rand, pick, button, hit, backdrop, say, seeded, shuffleWith } from './kit.js';
import { drawCapy, drawWear } from '../capy.js';
import { WEAR } from '../wear.js';
import { weekKey } from '../econ.js';
import { wearThumb } from '../thumbs.js';
import { play } from '../sound.js';

export const MOTTOS = [
  { name: 'Winterzauber', sets: ['winter', 'phoenix'], words: /mütze|schal|schnee|eis|winter|mantel/i },
  { name: 'Strandtag', sets: ['strand', 'sushi', 'taucher'], words: /stroh|sonne|blume|strand|bade|hawaii|taucher/i },
  { name: 'Großer Ball', sets: ['gala', 'zirkus', 'dracula', 'popstar'], words: /krone|perl|fliege|zylinder|gala|frack|glitzer/i },
  { name: 'Abenteuer', sets: ['robinhood', 'samurai', 'pixelritter', 'astro'], words: /hut|pirat|cowboy|helm|köcher|schwert/i },
  { name: 'Märchenwald', sets: ['alice', 'sternenmagier', 'mooshexe', 'trankbrauer'], words: /zauber|stern|moos|pilz|kräuter|blumen/i },
  { name: 'Heldentag', sets: ['kleinheld', 'megamampf', 'ninja', 'mecha', 'held', 'yuzustern'], words: /held|cape|umhang|maske|ninja/i },
  { name: 'Tierisch gut', sets: ['drache', 'bienenkoenigin', 'phoenix'], words: /frosch|ente|bien|drache|flügel|tier/i },
  { name: 'Zukunft', sets: ['mecha', 'disco', 'astro', 'uhrwerk'], words: /robo|astro|led|disco|zahnrad|wanne|düse/i },
];
/** Das Motto dieser Woche ist für alle gleich. */
export const mottoOf = now => { const k = weekKey(now), n = [...k].reduce((a, ch) => a * 31 + ch.charCodeAt(0) >>> 0, 7); return MOTTOS[n % MOTTOS.length]; };
export const fits = (m, w) => (w.set && m.sets.includes(w.set)) || m.words.test(w.name);
const SLOTS = [['hat', 'Kopf'], ['face', 'Gesicht'], ['body', 'Kleidung'], ['back', 'Rücken']], ROUNDS = 3, PICK = 3.2;

class Play {
  constructor(run) {
    this.run = run; this.t = 0; this.motto = mottoOf(Date.now()); this.rnd = seeded(Date.now() & 0xffff); this.round = 0; this.total = 0; this.newRound(); this.layout();
  }
  newRound() { this.slot = 0; this.outfit = {}; this.walk = 0; this.stars = null; this.deal(); }
  /** Drei Teile zur Auswahl. Mindestens eins passt zum Motto. */
  deal() {
    const [slot] = SLOTS[this.slot], all = Object.values(WEAR).filter(w => w.slot === slot), good = all.filter(w => fits(this.motto, w)), bad = all.filter(w => !fits(this.motto, w));
    const pickOne = l => l[Math.floor(this.rnd() * l.length)];
    const list = [good.length ? pickOne(good) : pickOne(all)]; while (list.length < 3) { const w = this.rnd() < 0.12 && good.length ? pickOne(good) : pickOne(bad.length ? bad : all); if (!list.includes(w)) list.push(w); }
    this.cards = shuffleWith(list, this.rnd).map(w => ({ w, pic: wearThumb(w.id, 96), pop: 1 })); this.clock = PICK;
  }
  layout() { const { run } = this; this.cy = -run.bot - 90; this.cw = Math.min(118, (run.fw - 30) / 3); }
  resize() { this.layout(); }
  paint(c) { backdrop(c, this.run, '#ffd6e8', '#e8d6ff'); const { run } = this; cel(c, R(-run.w / 2 - 10, -run.bot - 200, run.w + 20, 40, 0), '#c98a4a', '#a86a32', 0, 0, 5); }
  move() {}
  down(x, y) {
    if (this.stars || this.walk) return;
    const i = this.cards.findIndex((k, n) => Math.abs(x - (n - 1) * this.cw) < this.cw / 2 && Math.abs(y - this.cy) < this.cw / 2 + 10); if (i < 0) return; this.choose(i);
  }
  /** Nimmt eine Karte. Läuft die Zeit ab, nimmt das Capy irgendeine. */
  choose(i) {
    const w = this.cards[i].w; this.outfit[w.slot] = w.id; play('pop'); this.run.fx.stars((i - 1) * this.cw, this.cy, 5, 80);
    if (++this.slot < SLOTS.length) this.deal(); else { this.cards = []; this.walk = 0.01; play('whoosh'); }
  }
  judge() {
    const items = Object.values(this.outfit).map(id => WEAR[id]), hits = items.filter(w => fits(this.motto, w)).length;
    const n = clamp(hits + (hits === SLOTS.length ? 1 : 0), 1, 5); this.stars = { n, t: 0 }; this.total += n; this.run.set(this.total); play(n >= 4 ? 'level' : 'yay');
    if (n === 5) this.run.fx.confetti(-this.run.w / 2, this.run.w / 2, -this.run.h + 60, 50);
  }
  update(dt) {
    this.t += dt; for (const k of this.cards) k.pop = Math.max(0, k.pop - dt * 4);
    if (this.cards.length && !this.walk && !this.stars) { this.clock -= dt; this.run.time(Math.max(0, this.clock / PICK)); if (this.clock <= 0) { play('no'); this.choose(Math.floor(this.rnd() * this.cards.length)); } }
    if (this.walk) { this.walk += dt; if (this.walk > 2.2 && !this.stars) this.judge(); }
    if (this.stars) { this.stars.t += dt; if (this.stars.t > 2.2) { if (++this.round >= ROUNDS) { this.stars = null; this.walk = 0; this.run.end(); } else this.newRound(); } }
  }
  draw(c) {
    const { run } = this, top = -run.h + run.top;
    say(c, `Motto der Woche: ${this.motto.name}`, 0, top + 18, 24); say(c, `Runde ${Math.min(this.round + 1, ROUNDS)} von ${ROUNDS}`, 0, top + 48, 18, '#7a5a6a');
    const walking = this.walk > 0 && !this.stars, x = walking ? Math.sin(this.walk * 2.2) * run.fw * 0.25 : 0, z = Math.min(0.62, (run.h - run.top - run.bot - 330) / 360);
    at(c, x, -run.bot - 200 - (walking ? Math.abs(Math.sin(this.walk * 9)) * 8 : 0), () => { c.scale(z, z); drawCapy(c, { fur: run.capy.fur, genes: run.capy.genes, form: run.capy.form, outfit: this.outfit }, { eyes: this.stars ? 'happy' : undefined, open: this.stars ? 0.6 : 0.25, t: this.t }); });
    if (this.cards.length) { say(c, `Wähl: ${SLOTS[this.slot][1]}`, 0, this.cy - this.cw / 2 - 26, 22);
      this.cards.forEach((k, n) => at(c, (n - 1) * this.cw, this.cy, () => { const s = 1 - k.pop * 0.3; c.scale(s, s); cel(c, R(-this.cw / 2 + 6, -this.cw / 2 + 6, this.cw - 12, this.cw - 12, 18), '#fffaf0', '#ecd9b6', -3, -4, 4.5); c.drawImage(k.pic, -this.cw / 2 + 14, -this.cw / 2 + 12, this.cw - 28, this.cw - 28); })); }
    if (this.stars) { const s = this.stars; for (let i = 0; i < 5; i++) { const on = i < s.n && s.t > 0.3 + i * 0.25; at(c, (i - 2) * 50, top + 110, () => { ink(c, starPath(20, 0.48), on ? '#ffd23f' : '#ffffff', 4); }, 0, on ? 1 + Math.max(0, 0.4 - (s.t - 0.3 - i * 0.25)) : 0.8); } say(c, ['Na ja', 'Ganz nett', 'Schick!', 'Toll!', 'Umwerfend!'][s.n - 1], 0, top + 156, 26); }
  }
}

export const modenschau = {
  name: 'Modenschau', unit: 'Sterne', short: 'Lauf über den Laufsteg!', lives: 0, timed: true, Play,
  how: 'Jede Woche gibt es ein neues Motto. Wähl für Kopf, Gesicht, Kleidung und Rücken je ein Teil. Was zum Motto passt, bringt der Jury mehr Sterne. Für jede Wahl hast du nur ein paar Sekunden. Drei Runden, höchstens 15 Sterne.',
  thumb(c, w, h) {
    c.fillStyle = '#ffd6e8'; c.fillRect(0, 0, w, h); c.fillStyle = '#c98a4a'; c.fillRect(0, 88, w, 16);
    at(c, 90, 92, () => { c.scale(0.26, 0.26); drawCapy(c, { fur: 'erdbeer', outfit: { hat: 'krone', neck: 'perlen' } }, { eyes: 'happy', open: 0.5 }); });
    for (let i = 0; i < 3; i++) at(c, 30 + i * 18 + (i > 1 ? 100 : 0), 26, () => ink(c, starPath(9, 0.48), '#ffd23f', 2.5));
  },
};
