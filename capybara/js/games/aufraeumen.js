// Aufräumen: Freie Sachen in die Spielkiste tippen. Drei gleiche in der Kiste räumen sich weg.

import { INK, R, E, flat, line, cel, at } from './kit.js';
import { Stack, say, play } from './stack.js';
import { wearThumb } from '../thumbs.js';
import { drawWear } from '../capy.js';
import { WEAR } from '../wear.js';

const TOYS = ['muetze', 'krone', 'frosch', 'party', 'pilz', 'cowboy', 'koch', 'pirat', 'zauber', 'stroh', 'ente', 'fliege', 'sonne', 'herz', 'schal', 'glocke'];
const BOX = 7;

class Play extends Stack {
  constructor(run) { super(run, 3, TOYS.filter(id => WEAR[id]).map(id => wearThumb(id, 96)), ['#ffe2b8', '#ffd0dc']); this.box = []; }
  below() { return 190; }
  slot(i) { const w = Math.min(54, (this.run.fw - 30) / BOX); return [(i - (BOX - 1) / 2) * w, -this.run.bot - 70, w]; }
  down(x, y) {
    if (this.done) return; const t = this.at(x, y); if (!t) return;
    if (!this.free(t)) { t.shake = 1; return play('no'); }
    t.gone = true; t.pop = 1; this.left--; play('pop');
    const same = this.box.filter(q => q.kind === t.kind && !q.out); let at = this.box.length; if (same.length) at = this.box.indexOf(same[same.length - 1]) + 1;
    const item = { kind: t.kind, t: 0 }; this.box.splice(at, 0, item);
    if (same.length === 2) {
      // Drei gleiche: Sie zählen sofort nicht mehr, verschwinden aber erst nach einem kurzen Blick.
      for (const q of [...same, item]) q.out = true;
      setTimeout(() => { this.box = this.box.filter(q => !q.out || q.kind !== t.kind); play('star'); const [sx, sy] = this.slot(at); this.run.fx.stars(sx, sy, 8, 100); }, 260);
      if (!this.left && this.box.every(q => q.out)) { this.done = true; setTimeout(() => this.run.solve(), 300); }
    } else if (this.box.filter(q => !q.out).length >= BOX) { this.done = true; play('over'); this.run.end(); }
  }
  update(dt) { super.update(dt); for (const q of this.box) q.t += dt; }
  draw(c) {
    this.drawTiles(c); const [, y, w] = this.slot(0);
    cel(c, R(-(BOX * w) / 2 - 12, y - w / 2 - 12, BOX * w + 24, w + 24, 18), '#c98a4a', '#a86a32', 0, 0, 5);
    for (let i = 0; i < BOX; i++) { const [sx] = this.slot(i); flat(c, R(sx - w / 2 + 3, y - w / 2 + 3, w - 6, w - 6, 10), '#8a5a2a', 0.5); }
    this.box.forEach((q, i) => { const [sx] = this.slot(i), s = Math.min(1, q.t * 6); c.drawImage(this.pics[q.kind], sx - w * 0.42 * s, y - w * 0.42 * s, w * 0.84 * s, w * 0.84 * s); });
    say(c, 'Spielkiste', 0, y - w / 2 - 28, 20);
  }
}

export const aufraeumen = {
  name: 'Aufräumen', unit: 'Stufen', short: 'Räum das Spielzimmer auf!', lives: 0, timed: false, puzzle: true, Play,
  how: 'Tipp Sachen an, auf denen nichts mehr liegt. Sie kommen in die Spielkiste. Drei gleiche räumen sich weg. Ist die Kiste mit sieben Sachen voll, ist die Runde vorbei.',
  thumb(c, w, h) {
    c.fillStyle = '#ffe2b8'; c.fillRect(0, 0, w, h);
    const tile = (x, y, id) => at(c, x, y, () => { cel(c, R(-24, -24, 48, 48, 10), '#fffaf0', '#e9d8b8', -2, -3, 3.5); c.scale(0.2, 0.2); c.translate(0, 60); drawWear(c, WEAR[id]); });
    tile(50, 44, 'krone'); tile(90, 36, 'frosch'); tile(130, 44, 'krone'); tile(70, 70, 'party'); tile(110, 70, 'krone');
  },
};
