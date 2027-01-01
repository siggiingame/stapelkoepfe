// Capy-Dame: das grüne Brett und die runden Steine mit Capybara-Gesichtern.
//
// Auswählen, Ziehen, Markieren und die Ablage kommen vom Feldbrett. Hier steht, was Dame besonders macht: Pflicht zum
// Schlagen, mehrere Sprünge hintereinander und die Krone.

import { Feldbrett, RIM, FONT, dice, flower, spring } from './schach.js';
import { ease } from './basis.js';
import { INK, E, R, ink, line, flat, inside, at, cel, clamp, lerp, rand } from '../../pen.js';
import { drawCapy } from '../../capy.js';
import { WEAR } from '../../wear.js';
import { play } from '../../sound.js';
import { buzz } from '../../haptic.js';
import { SEATS, mark } from '../art.js';
import { legal } from '../regeln/dame.js';

const FUR = ['klassisch', 'himmel'], POSES = { '': {}, zu: { eyes: 'closed' }, froh: { eyes: 'happy', open: 0.55 }, wirr: { eyes: 'squeeze', mouth: 'o' }, traurig: { mouth: 'sad', brow: -1.2, lid: 0.25 } };
/** Krone ohne Ohren zu verdecken, etwas größer als im Schrank, damit sie auch klein auffällt. */
const KRONE = { slot: 'hat', draw(c, t) { c.save(); c.translate(0, 16); c.scale(1.22, 1.22); WEAR.krone.draw(c, t); c.restore(); } };
/** Ein Stein von Platz `seat`. z ist die Feldgröße, der Nullpunkt die Feldmitte. Damen sind zwei Steine hoch. */
export function stein(c, seat, queen, z, pose = {}) {
  const S = SEATS[seat]; c.save(); c.scale(z / 100, z / 100); const up = queen ? 9 : 0; flat(c, E(0, 12, 42, 36), INK, 0.2);
  for (const y of queen ? [8, 8 - up] : [7]) { ink(c, E(0, y, 40, 37), S.dark, 4.4); }
  c.translate(0, -up); cel(c, E(0, 0, 40, 37), S.col, S.dark, -4, -4, 4.4); for (let i = 0; i < 12; i++) at(c, 0, 0, () => line(c, 'M0 -36.5 V-32.5', 3, '#fff6dc'), i / 12 * Math.PI * 2 + 0.26); ink(c, E(0, 0, 30, 28), S.pale, 3.2);
  c.save(); c.beginPath(); c.rect(-60, -90, 120, 92); c.ellipse(0, 0, 29.6, 27.6, 0, 0, Math.PI); c.clip(); c.translate(0, 56); c.scale(0.225, 0.225); drawCapy(c, { fur: FUR[seat], outfit: {} }, { eyes: 'open', open: 0.3, ...(queen ? { topper: KRONE } : {}), ...pose }); c.restore();
  c.save(); c.translate(27, 23); ink(c, E(0, 0, 9.5), '#fffaf0', 3); mark(c, seat, 0.52); c.restore(); c.restore();
}

const COL = { light: '#fff3d3', dark: '#86c46c', rim: '#c98a4f', shade: '#a0672f', ink: '#fff0d2' };
/** Ein Feld: hell aus Sand, dunkel aus Gras mit ein paar Halmen. */
function patch(c, x, y, z, dark, n) {
  c.fillStyle = dark ? COL.dark : COL.light; c.fillRect(x, y, z, z); if (!dark) return; for (let k = 0; k < 3; k++) { const a = x + z * (0.16 + dice(n * 3 + k) * 0.68), b = y + z * (0.22 + dice(n * 5 + k) * 0.66); line(c, `M${a - z * 0.05} ${b - z * 0.07} L${a} ${b} L${a + z * 0.05} ${b - z * 0.07}`, Math.max(1, z * 0.03), '#6bae52'); }
}

export class Brett extends Feldbrett {
  get times() { return { zieh: e => e.cap >= 0 ? 0.44 : this.hand?.at === e.from ? 0.12 : 0.18 + Math.abs((e.from >> 3) - (e.to >> 3)) * 0.05, weggeschnappt: 0.22, weg: 0.3 }; }
  get rest() { return 2000; }
  paint(c, p, z, pose) { stein(c, this.owner(p), Math.abs(p) === 2, z, POSES[pose]); }
  /** In der Ablage liegen nur einfache Steine, egal was sie vorher waren. */
  gone(st) { return [1, -1].flatMap(w => Array(Math.max(0, 12 - st.b.filter(p => p * w > 0).length)).fill(w)); }
  get chain() { const { st } = this; return st.chain >= 0 && st.turn === this.seat && !this.busy ? st.chain : -1; }
  /** Muss gerade geschlagen werden? Nach einem Schlag geht es immer weiter. */
  get must() { const { st } = this; if (st.over || !this.ready) return false; const m = legal(st)[0]; return m !== undefined && this.over1(m) >= 0; }
  /** Über welchen Stein springt dieser Zug? -1: keiner. */
  over1(m) { const a = m & 63, b = m >> 6 & 63, n = Math.abs((a >> 3) - (b >> 3)), x = Math.sign((b & 7) - (a & 7)), y = Math.sign((b >> 3) - (a >> 3)); for (let i = 1; i < n; i++) if (this.st.b[a + i * (x + 8 * y)]) return a + i * (x + 8 * y); return -1; }
  strikes() { return false; }

  floor(c) {
    const { X, Y, z, flip } = this, r = RIM * z, B = 8 * z, p = R(X - r, Y - r, B + 2 * r, B + 2 * r, 0.42 * z), lw = clamp(z * 0.085, 3, 5); flat(c, R(X - r, Y - r + 3 + z * 0.04, B + 2 * r, B + 2 * r, 0.42 * z), INK, 0.24); cel(c, p, COL.rim, COL.shade, -z * 0.05, -z * 0.07, 0);
    inside(c, p, () => { c.globalAlpha = 0.3; for (let k = 0; k < 5; k++) for (const s of [0, 1]) { const o = (0.08 + 0.05 * k) * z, a = dice(k + s * 9) * B * 0.7; line(c, `M${X + a} ${s ? Y + B + o : Y - r + o} h${B * 0.2}`, Math.max(1, z * 0.025), '#8a5a2f'); } c.globalAlpha = 1; }); line(c, p, lw);
    for (let i = 0; i < 64; i++) { const [x, y] = this.pos(i); patch(c, x - z / 2, y - z / 2, z, ((i & 7) + (i >> 3)) % 2 === 0, i); } line(c, R(X, Y, B, B, 1), Math.max(2, lw * 0.62));
    c.fillStyle = COL.ink; c.font = FONT(clamp(z * 0.24, 8.5, 20)); c.textAlign = 'center'; c.textBaseline = 'middle'; for (let k = 0; k < 8; k++) { const f = flip ? 7 - k : k; c.fillText('abcdefgh'[f], X + (k + 0.5) * z, Y + B + r * 0.55); c.fillText(flip ? k + 1 : 8 - k, X - r * 0.52, Y + (k + 0.53) * z); }
    const s = clamp(z / 46, 0.62, 1.4); flower(c, X + B + r * 0.45, Y - r * 0.5, '#fff', s); flower(c, X - r * 0.5, Y + B + r * 0.5, '#ff9fbd', s * 0.9);
  }

  /* ---------- Steine ---------- */

  stand(i, p) {
    const q = super.stand(i, p), { st, t, z, ended } = this, seat = this.owner(p); if (st.taken.includes(i)) { q.pose = 'wirr'; q.a = 0.62; q.x += Math.sin(t * 26 + i) * 0.012 * z; return q; } if (!ended) return q;
    if (seat === ended.winner || ended.winner < 0) { const k = t - ended.t - 0.2 - dice(i) * 0.3; if (k > 0) { q.up = Math.abs(Math.sin(k * 5.2)) * 0.2 * z; q.pose = 'froh'; } } else q.pose = 'traurig'; return q;
  }
  marks(c) {
    const { t, z, options } = this; if (this.chain >= 0 && this.sel < 0 && !this.grab) { this.sel = this.chain; this.selAt = t; }
    // Schlagpflicht: Alle Steine, die springen können, stehen auf einem leuchtenden Feld.
    if (options.length && this.must) for (const i of new Set(options.map(m => m & 63))) this.tile(c, i, '#ffb84d', 0.5 + 0.22 * Math.sin(t * 5)); super.marks(c);
    if (this.sel >= 0) for (const m of options) if ((m & 63) === this.sel) { const at = this.over1(m); if (at >= 0) { const [x, y] = this.pos(at), e = E(x, y, z * 0.46); line(c, e, z * 0.13 + 2); line(c, e, z * 0.13 - 2, '#ff6b57'); } }
  }
  moving(list) {
    super.moving(list); const { act: e, z } = this; if (e?.k !== 'zieh') return; const k = this.part, [x1, y1] = this.pos(e.to), m = ease(k), x = lerp(e.x0, x1, m), y = lerp(e.y0, y1, m);
    if (e.cap >= 0 && k > 0.5 && !e.hit) { e.hit = true; this.bumps.set(e.cap, { t: this.t }); play('schlag'); buzz('clear'); }
    list.push({ p: e.p, x, y, up: e.cap >= 0 ? Math.sin(k * Math.PI) * 0.62 * z : e.hand ? 0 : Math.sin(k * Math.PI) * 0.06 * z, key: 1e5, pose: e.cap >= 0 ? 'froh' : '' });
  }
  deny(i) { super.deny(i); if (this.must && this.t - (this.told || -9) > 1.2) { this.told = this.t; this.shout(this.chain >= 0 ? 'Spring weiter!' : 'Erst schlagen!', i, { size: clamp(this.z * 0.56, 19, 36), col: '#ffd23f' }); } }

  /* ---------- Züge ---------- */

  apply(e) {
    const { st, z } = this; if (e.k === 'weggeschnappt') { const b = st.b.slice(); for (const q of e.list) { this.pop(q.at, Math.sign(q.p), 'wirr'); b[q.at] = 0; } play('pop'); this.st = { ...st, b, taken: [] }; if (e.list.length > 1) this.shout(['', '', 'Zweifach!', 'Dreifach!'][e.list.length] || 'Kapybastisch!', this.st.last?.to ?? e.list[0].at, { life: 1.3 }); return; }
    if (e.k !== 'zieh') return; const b = st.b.slice(), w = Math.sign(e.p); b[e.from] = 0; b[e.to] = e.crown ? 2 * w : e.p; this.st = { ...st, b, chain: -1, taken: e.cap >= 0 ? [...st.taken, e.cap] : st.taken, last: { from: st.taken.length ? st.last.from : e.from, to: e.to } }; this.bumps.set(e.to, { t: this.t }); play('holz');
    if (e.crown) { const [x, y] = this.pos(e.to); play('krone'); buzz('big'); this.fx.stars(x, y - 0.2 * z, 12, z * 1.7); for (let i = 0; i < 7; i++) this.fx.add('spark', x + rand(-0.6, 0.6) * z, y + rand(-0.8, 0.4) * z, { life: rand(0.4, 0.9), s: z / 40, vr: 2 }); this.shout('Dame!', e.to); }
  }
  finish(st) { if (st.winner < 0) this.fx.hearts(this.w / 2, this.h / 2, 5); }
  after(st) { super.after(st); this.k.setAttribute('aria-label', `Damebrett. ${[0, 1].map(s => `${SEATS[s].name}: ${this.count(st, s)}`).join('. ')}.`); }

  /* ---------- Texte ---------- */

  count(st, seat) { const w = seat === st.white ? 1 : -1, n = st.b.filter((p, i) => p * w > 0 && !st.taken.includes(i)), q = n.filter(p => Math.abs(p) === 2).length, m = n.length - q; return [m || !q ? `${m} ${m === 1 ? 'Stein' : 'Steine'}` : '', q ? `${q} ${q === 1 ? 'Dame' : 'Damen'}` : ''].filter(Boolean).join(', '); }
  note(seat) { return this.ready ? this.count(this.st, seat) : ''; }
  say(mine, name) { if (!this.ready || this.st.over || !mine || this.st.offer >= 0) return ''; return this.chain >= 0 ? 'Spring gleich noch einmal!' : this.must ? 'Du musst schlagen!' : ''; }
}

export function thumb(c, w, h) {
  const z = h * 0.56; c.save(); c.translate(w * 0.5, h * 0.55); c.rotate(-0.08); for (let y = -2; y < 2; y++) for (let x = -4; x < 4; x++) patch(c, x * z, y * z, z, (x + y) % 2 === 0, x + y * 8 + 40); c.restore();
  const put = (x, y, s, seat, queen, pose) => { c.save(); c.translate(w * x, h * y); stein(c, seat, queen, h * s, pose); c.restore(); };
  put(0.2, 0.36, 0.56, 1, false); put(0.83, 0.34, 0.56, 1, false); put(0.5, 0.6, 0.86, 0, true, { eyes: 'happy', open: 0.5 }); put(0.17, 0.82, 0.54, 0, false); put(0.85, 0.8, 0.54, 0, false);
}
