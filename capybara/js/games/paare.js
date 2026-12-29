// Snackpaare: Zwei gleiche freie Snacks antippen, dann verschwinden sie. Frei ist ein Snack, wenn nichts darauf liegt und links oder rechts Platz ist.

import { R, at, cel } from './kit.js';
import { Stack, button, hit, say, play } from './stack.js';
import { foodThumb } from '../thumbs.js';
import { FOOD } from '../food.js';

class Play extends Stack {
  constructor(run) { super(run, 2, Object.keys(FOOD).map(id => foodThumb(id, 96)), ['#d9f2c8', '#fff1c8']); this.sel = null; this.mix = 2; this.btn = { x: 0, y: -run.bot - 50, w: 170, h: 50, text: 'Mischen (2)' }; }
  below() { return 110; }
  resize() { super.resize(); this.btn.y = -this.run.bot - 50; }
  moves() { const f = this.tiles.filter(t => !t.gone && this.free(t)), seen = new Set(); for (const t of f) { if (seen.has(t.kind)) return true; seen.add(t.kind); } return false; }
  down(x, y) {
    if (this.done) return;
    if (hit(this.btn, x, y)) { if (!this.mix) return play('no'); this.mix--; this.btn.text = `Mischen (${this.mix})`; this.reshuffle(this.run.seed + this.mix * 31 + this.left); if (this.sel) this.sel.sel = false; this.sel = null; return play('whoosh'); }
    const t = this.at(x, y); if (!t) return; if (!this.free(t)) { t.shake = 1; return play('no'); }
    if (!this.sel) { this.sel = t; t.sel = true; return play('tap'); }
    if (this.sel === t) { t.sel = false; this.sel = null; return; }
    if (this.sel.kind !== t.kind) { this.sel.sel = false; this.sel.shake = t.shake = 1; this.sel = null; return play('no'); }
    for (const q of [this.sel, t]) { q.gone = true; q.pop = 1; q.sel = false; const [px, py] = this.pos(q); this.run.fx.stars(px, py, 4, 70); }
    this.sel = null; this.left -= 2; play('star');
    if (!this.left) { this.done = true; this.run.solve(); }
    else if (!this.moves() && !this.mix) { this.done = true; play('over'); this.run.end(); }
  }
  draw(c) {
    this.drawTiles(c); button(c, this.btn, this.mix > 0);
    if (!this.moves() && !this.done) say(c, 'Kein Paar frei: Misch die Snacks!', 0, this.btn.y - 46, 20);
  }
}

export const paare = {
  name: 'Snackpaare', unit: 'Stufen', short: 'Finde gleiche Snacks!', lives: 0, timed: false, puzzle: true, Play,
  how: 'Tipp zwei gleiche Snacks an, dann verschwinden sie. Es geht nur mit Snacks, auf denen nichts liegt und die links oder rechts frei sind. Zweimal darfst du mischen.',
  thumb(c, w, h) {
    c.fillStyle = '#d9f2c8'; c.fillRect(0, 0, w, h);
    const tile = (x, y, id) => at(c, x, y, () => { cel(c, R(-24, -24, 48, 48, 10), '#fffaf0', '#e9d8b8', -2, -3, 3.5); c.scale(0.36, 0.36); FOOD[id].draw(c); });
    tile(56, 56, 'melone'); tile(100, 40, 'muffin'); tile(96, 70, 'eis'); tile(144, 56, 'melone');
  },
};
