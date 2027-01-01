// Die begehbare Welt: Boden, Landschaft, Figuren, Wetter und Licht. Weiß nichts von Menüs, meldet nur, was angetippt wird.

import { INK, TAU, P, E, R, ink, line, flat, at, glow, clamp, lerp, HEART } from '../pen.js';
import { drawCapy } from '../capy.js';
import { drawTier, muetze } from './tiere.js';
import { ding, gebaeude, deko, fund, pflanze, LEBT } from './bilder.js';
import { FELD, B, karte, stelle, nahFrei, weg, BRUECKEN, FEST } from './karten.js';
import { FELDER } from './spiel.js';
import { BAU, QUELLE } from './waren.js';
import { LEUTE, PLAUSCH, EREIGNISSE } from './leute.js';
import { uhr, tagNr, wetter, wuerfel, herzStufe } from './stand.js';
import { pace } from '../pace.js';

const TEMPO = 185, GR = 0.265, BLOCK = 8, BP = BLOCK * FELD, NACHWUCHS = 80e3, RAND = 14;
/** Wohin man kommt, wenn man einen besonderen Ort verlässt. In Feldern. */
export const EINGANG = { irrwald: [18, 41.2], meer: [35.2, 72.3], hoehle: [42, 14.8], nebel: [65, 72], palmen: [65, 72], eis: [65, 72] };
const TOR = { irrwald: 'insel:18,40.9', meer: 'insel:35.6,72.4', hoehle: 'insel:42,14.6', nebel: 'insel:65.2,72.6', palmen: 'insel:65.2,72.6', eis: 'insel:65.2,72.6' };
/** Halbe Breite, Höhe und Tiefe der Zeichnungen */
const BOX = { tier: [190, 430, 40], capy: [205, 470, 40], herzbaum: [340, 620, 60], fall: [270, 320, 80], gipfel: [270, 380, 60], baum: [150, 290, 30], tanne: [110, 270, 30], palme: [210, 340, 30], haus: [200, 320, 50], buehne: [230, 320, 50], markt: [230, 230, 50], baumhaus: [210, 430, 50], mine: [230, 270, 60], turm: [170, 540, 50], boot: [160, 270, 50], pavillon: [160, 310, 50], glocke: [110, 220, 50], wetter: [90, 280, 30], zelt: [140, 230, 40], ausgang: [100, 170, 30], leiter: [130, 210, 40], bootda: [160, 270, 50], schaukel: [110, 180, 30], rutsche: [120, 180, 30] };
const FARBE = { [B.sand]: '#ffe6b3', [B.gras]: '#a9e088', [B.wald]: '#8bd07c', [B.fels]: '#cfd3dc', [B.blumen]: '#bdea94', [B.schnee]: '#f3f8ff', [B.weg]: '#f2d29a', [B.platz]: '#f4dfc2', [B.acker]: '#b57c50', [B.wasser]: '#7cd8f3', [B.warm]: '#9cefe0', [B.holz]: '#dcaa6c', [B.hoehle]: '#9a95b8', [B.grund]: '#e8dcb0', [B.diele]: '#e9bf86' };
const OHNE_SCHIRM = new Set(['pip', 'oskar', 'fridolin', 'carlos', 'schnappi', 'elli', 'pepe']), EULEN = new Set(['uhu', 'rocky', 'bella']);
const fmod = (a, b) => ((a % b) + b) % b;

/** Bilder werden einmal gezeichnet und dann nur noch kopiert. */
class Lager {
  constructor(max) { this.m = new Map(); this.max = max; }
  hol(key, w, hoch, runter, s, fn) { let b = this.m.get(key); if (b) { this.m.delete(key); this.m.set(key, b); return b; } const k = document.createElement('canvas'); k.width = Math.max(2, Math.ceil(w * 2 * s)); k.height = Math.max(2, Math.ceil((hoch + runter) * s)); const c = k.getContext('2d'); c.scale(s, s); c.translate(w, hoch); fn(c); b = { k, w, hoch, b: w * 2, h: hoch + runter }; this.m.set(key, b); if (this.m.size > this.max) { const alt = this.m.keys().next().value, a = this.m.get(alt); a.k.width = a.k.height = 0; this.m.delete(alt); } return b; }
  leer() { for (const b of this.m.values()) b.k.width = b.k.height = 0; this.m.clear(); }
}

/** Eine Fläche aus Feldern mit runden Ecken. ja(x, y) sagt, ob das Feld dazugehört. */
function flaeche(x0, y0, x1, y1, ja) {
  const p = new Path2D(), r = FELD * 0.5;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const X = x * FELD, Y = y * FELD, l = ja(x - 1, y), o = ja(x, y - 1), q = ja(x + 1, y), u = ja(x, y + 1);
    if (ja(x, y)) { p.roundRect(X - 0.4, Y - 0.4, FELD + 0.8, FELD + 0.8, [l || o ? 0 : r, q || o ? 0 : r, q || u ? 0 : r, l || u ? 0 : r]); continue; }
    if (l && o && ja(x - 1, y - 1)) { p.moveTo(X - 1, Y - 1); p.lineTo(X + r, Y - 1); p.quadraticCurveTo(X, Y, X - 1, Y + r); p.closePath(); } if (q && o && ja(x + 1, y - 1)) { p.moveTo(X + FELD + 1, Y - 1); p.lineTo(X + FELD + 1, Y + r); p.quadraticCurveTo(X + FELD, Y, X + r, Y - 1); p.closePath(); }
    if (l && u && ja(x - 1, y + 1)) { p.moveTo(X - 1, Y + FELD + 1); p.lineTo(X - 1, Y + r); p.quadraticCurveTo(X, Y + FELD, X + r, Y + FELD + 1); p.closePath(); } if (q && u && ja(x + 1, y + 1)) { p.moveTo(X + FELD + 1, Y + FELD + 1); p.lineTo(X + r, Y + FELD + 1); p.quadraticCurveTo(X + FELD, Y + FELD, X + FELD + 1, Y + r); p.closePath(); }
  } return p;
}

export class Welt {
  /** tu: { aktion(ziel), ruhe(), schritt(), karte(id) } */
  constructor(canvas, spiel, look, tu) {
    this.k = canvas; this.c = canvas.getContext('2d', { alpha: false }); this.s = spiel; this.look = look; this.tu = tu; this.t = 0; this.andere = new Map(); this.leute = new Map(); this.weg = new Map(); this.leer = new Map(); this.wolken = [];
    this.bilder = new Lager(300); this.boden = new Lager(20); this.teile = []; this.spuren = []; this.flug = []; this.ich = { x: 0, y: 0, pfad: null, dx: 0, geh: 0, phase: 0, blick: 0, emote: null, traegt: null }; this.kam = { x: 0, y: 0 }; this.tasten = new Set(); this.wunsch = null; this.folgt = null; this.ziele = []; this.z = 1; this.an = false; this.eingabe(); this.resize();
  }

  /* ---------- Karte ---------- */

  betritt(id, x, y) {
    this.m = karte(id); this.id = id; this.boden.leer(); this.neu(); const f = nahFrei(this.m, this.frei, x ?? this.m.start[0], y ?? this.m.start[1], 14); this.ich.x = x ?? this.m.start[0]; this.ich.y = y ?? this.m.start[1]; if (f && !this.fest(this.ich.x, this.ich.y)) { this.ich.x = (f[0] + 0.5) * FELD; this.ich.y = (f[1] + 0.5) * FELD; }
    this.ich.pfad = null; this.wunsch = null; this.spuren.length = 0; this.teile.length = 0; this.flug.length = 0; this.resize(); this.kamera(1); this.tu.karte?.(id);
  }
  /** Etwas auf der Insel hat sich geändert: Wege, Gebäude, Boden. */
  neu() {
    const s = this.s, sig = JSON.stringify([this.id, this.m.zonen.map(z => z && s.offen(z)), Object.keys(BAU).map(b => s.gebaut(b)), s.leute.map(w => s.hausVon(w))]); this.deko = s.deko.filter(d => d.m === this.id);
    if (sig === this.sig) return; if (this.sig && this.sig !== sig) this.boden.leer(); this.sig = sig; this.frei = s.begehbar(this.id); this.stand = (this.stand || 0) + 1; this.weg.clear();
    this.haeuser = s.gebaeude(this.id).filter(g => g.offen && !(g.r === 0 && g.art === 'pfosten' && g.steht)).map(g => ({ ...g, def: BAU[g.bau] })); this.wolkig();
  }
  wolkig() { this.zu = null; if (this.id !== 'insel') return; const m = this.m, zu = new Uint8Array(m.w * m.h); let da = false; for (let i = 0; i < zu.length; i++) if (m.g[i] !== B.meer && !this.s.offen(m.zonen[m.zone[i]])) { zu[i] = 1; da = true; } this.zu = da ? zu : null; }
  fest(x, y) { const cx = Math.floor(x / FELD), cy = Math.floor(y / FELD); return cx >= 0 && cy >= 0 && cx < this.m.w && cy < this.m.h && !!this.frei[cy * this.m.w + cx]; }
  resize() {
    const w = this.k.clientWidth || 300, h = this.k.clientHeight || 300; this.W = w; this.H = h; const d = Math.min(2, devicePixelRatio || 1, pace.quality); this.d = d; if (this.k.width !== Math.round(w * d) || this.k.height !== Math.round(h * d)) { this.k.width = Math.round(w * d); this.k.height = Math.round(h * d); }
    const z = this.m?.innen ? clamp(Math.min(w / 590, h / 600), 0.6, 1.7) : clamp(Math.sqrt(w * h) / 640, 0.82, 1.55); if (z !== this.z) { this.z = z; this.boden.leer(); this.bilder.leer(); } this.kamera(1);
  }
  kamera(k) {
    const m = this.m; if (!m) return; const vw = this.W / this.z, vh = this.H / this.z, mw = m.w * FELD, mh = m.h * FELD, zx = mw < vw ? mw / 2 : clamp(this.ich.x, vw / 2, mw - vw / 2), zy = m.innen ? mh / 2 : mh < vh ? mh / 2 : clamp(this.ich.y - 30, vh / 2, mh - vh / 2);
    if (this.schau) { this.kam.x = lerp(this.kam.x, this.schau[0], 0.06); this.kam.y = lerp(this.kam.y, this.schau[1], 0.06); return; } this.kam.x = lerp(this.kam.x, zx, k); this.kam.y = lerp(this.kam.y, zy, k);
  }
  aufWelt(px, py) { return [(px - this.W / 2) / this.z + this.kam.x, (py - this.H / 2) / this.z + this.kam.y]; }
  aufBild(x, y) { return [(x - this.kam.x) * this.z + this.W / 2, (y - this.kam.y) * this.z + this.H / 2]; }

  /* ---------- Eingabe ---------- */

  eingabe() {
    const k = this.k, ort = e => { const r = k.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    k.addEventListener('pointerdown', e => { if (this.gesperrt) return; e.preventDefault(); k.setPointerCapture?.(e.pointerId); const [x, y] = ort(e); this.zeiger = { x, y, x0: x, y0: y, t: this.t, zieht: false }; });
    k.addEventListener('pointermove', e => { const z = this.zeiger; if (!z) return; [z.x, z.y] = ort(e); if (!z.zieht && Math.hypot(z.x - z.x0, z.y - z.y0) > 16) { z.zieht = true; this.wunsch = null; this.ich.pfad = null; } });
    const los = e => { const z = this.zeiger; this.zeiger = null; if (!z || e.type === 'pointercancel' || this.gesperrt) return; if (!z.zieht && !z.lief) this.tipp(...this.aufWelt(z.x0, z.y0)); }; k.addEventListener('pointerup', los); k.addEventListener('pointercancel', los);
    this.taste = e => { if (this.gesperrt || /INPUT|TEXTAREA/.test(e.target.tagName)) return; const r = { ArrowUp: 'o', w: 'o', ArrowDown: 'u', s: 'u', ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r' }[e.key]; if (r) { e.preventDefault(); e.type === 'keydown' ? this.tasten.add(r) : this.tasten.delete(r); } else if (e.type === 'keydown' && (e.key === ' ' || e.key === 'Enter') && e.target.tagName !== 'BUTTON') { e.preventDefault(); const n = this.nah(); if (n) this.tu.aktion(n); } };
    addEventListener('keydown', this.taste); addEventListener('keyup', this.taste);
  }
  weg_() { removeEventListener('keydown', this.taste); removeEventListener('keyup', this.taste); this.bilder.leer(); this.boden.leer(); this.an = false; }
  tipp(x, y) {
    if (this.tu.setzen?.(x, y)) return; let best = null, d = 1e9; for (const o of this.dinge()) { const [w, hoch] = o.mass || [34, 60], dx = Math.abs(x - o.x), dy = o.y - y; if (dx > w + 8 || dy < -24 || dy > hoch + 8) continue; const q = dx + Math.abs(dy - hoch * 0.4) * 0.6 - (o.vor || 0); if (q < d) { d = q; best = o; } }
    this.flug.push({ x, y, t: this.t, art: 'tipp' }); if (best) { if (this.reicht(best)) return this.tu.aktion(best); this.wunsch = best; this.geh(best.hx ?? best.x, best.hy ?? best.y + 26); } else { this.wunsch = null; this.geh(x, y); }
  }
  geh(x, y) { const w = weg(this.m, this.frei, this.ich.x, this.ich.y, x, y); this.ich.pfad = w.length ? w : null; this.ich.emote = null; this.tu.geht?.(); }
  reicht(o) { return Math.hypot((o.hx ?? o.x) - this.ich.x, (o.hy ?? o.y) - this.ich.y) < (o.weit || 78); }

  /* ---------- Was es hier gibt ---------- */

  da(d) { const t = this.leer.get(d.id); return !t || Date.now() - t > NACHWUCHS; }
  pflueck(id) { this.leer.set(id, Date.now()); }
  /** Alles, womit man in der Nähe etwas tun kann. vor = Vorrang. */
  dinge() {
    const out = []; for (const z of this.ziele) out.push({ ...z, vor: 40 }); for (const n of this.leute.values()) if (n.da) out.push({ art: 'leute', wer: n.wer, x: n.x, y: n.y, mass: [34, 84], vor: 20 + (this.tu.wichtig?.(n.wer) ? 30 : 0), weit: 88 });
    for (const [pk, a] of this.andere) if (a.m === this.id) out.push({ art: 'andere', pk, x: a.x, y: a.y, mass: [34, 84], vor: 12, weit: 90 });
    for (const g of this.haeuser || []) out.push({ art: 'haus', g, x: g.x, y: g.y, hx: g.bau === 'boot' ? g.x - 96 : g.x, hy: g.y + (g.bau === 'boot' ? -40 : 34), mass: [Math.max(40, g.r), g.steht ? 130 : 80], weit: 84, vor: -10 }); if (this.gast) return out.filter(o => o.art !== 'ziel');
    if (this.id === 'insel' && this.s.offen('hof') && this.s.gebaut('hof')) FELDER.forEach(([x, y], i) => out.push({ art: 'feld', i, x: (x + 0.5) * FELD, y: (y + 0.5) * FELD, mass: [28, 30], weit: 62 }));
    const [cx, cy] = [this.ich.x, this.ich.y], W = this.W / this.z, H = this.H / this.z; for (const d of this.sicht(this.m.dinge, cx, cy, W, H)) if (d.nach) out.push({ art: 'tor', nach: d.nach, x: d.x, y: d.y, hy: d.y + 24, mass: [50, 90], weit: 80, vor: 5 }); else if (QUELLE[d.k] && this.da(d) && this.erreichbar(d)) out.push({ art: 'quelle', d, x: d.x, y: d.y, mass: [40, ['baum', 'tanne', 'palme'].includes(d.k) ? 120 : 50], weit: 70, vor: -6 }); else if (['bank', 'schaukel', 'rutsche', 'fernrohr', 'brunnen', 'herzbaum'].includes(d.k) && this.erreichbar(d)) out.push({ art: 'sache', d, x: d.x, y: d.y, hy: d.k === 'herzbaum' ? d.y + 40 : d.y, mass: [d.k === 'herzbaum' ? 100 : 48, d.k === 'herzbaum' ? 220 : 60], weit: d.k === 'herzbaum' ? 92 : 78, vor: -8 });
    for (const d of this.deko) out.push({ art: 'deko', d, x: d.x, y: d.y, mass: [36, 50], weit: 70, vor: -12 }); return out;
  }
  erreichbar(d) { return this.id !== 'insel' || this.s.offen(this.m.zonen[this.m.zone[Math.floor(d.y / FELD) * this.m.w + Math.floor(d.x / FELD)]]); }
  sicht(list, x, y, W, H) { return list.filter(d => Math.abs(d.x - x) < W * 0.5 + 180 && d.y > y - H * 0.5 - 120 && d.y < y + H * 0.5 + 330); }
  nah() { let best = null, d = 1e9; for (const o of this.dinge()) { if (!this.reicht(o)) continue; const q = Math.hypot((o.hx ?? o.x) - this.ich.x, (o.hy ?? o.y) - this.ich.y) - (o.vor || 0) * 2; if (q < d) { d = q; best = o; } } return best; }
  /** Wo muss man hin, wenn das Ziel auf einer anderen Karte liegt? */
  richtung(ort) { const [m, x, y] = Array.isArray(ort) ? ort : stelle(ort); if (m === this.id) return [x, y]; if (this.id !== 'insel') { const a = this.m.dinge.find(d => d.nach); return a ? [a.x, a.y] : null; } const t = TOR[m]; return t ? stelle(t).slice(1) : null; }
  quelleVon(i) { let best = null, d = 1e9; for (const q of this.m.dinge) if (QUELLE[q.k]?.[0] === i && this.da(q) && this.erreichbar(q)) { const e = Math.hypot(q.x - this.ich.x, q.y - this.ich.y); if (e < d) { d = e; best = q; } } return best; }

  /* ---------- Bewohner: Tagesablauf ---------- */

  /** Wo ist jemand zu dieser Stunde? Beide Spieler rechnen dasselbe aus. */
  plan(wer, std, tag) {
    const s = this.s, l = LEUTE[wer], w = k => wuerfel(`${wer}${tag}${k}`), ok = o => s.betretbar(o), heim = `insel:${l.haus[0]},${l.haus[1] + 0.9}`, eule = EULEN.has(wer) ? 4 : 0, h = fmod(std - eule - w('j') * 0.6, 24), arbeit = ok(l.arbeit) ? l.arbeit : 'dorf+1,2';
    if (h >= 22 || h < 6.4) return { k: 'schlaf', ort: heim, tu: 'schlaf' }; if (h < 7.6) return { k: 'frueh', ort: heim, tu: 'isst' }; if (h < 11.8) return { k: 'vor', ort: arbeit, tu: 'arbeit' };
    if (h < 13) return { k: 'mittag', ort: ok('restaurant') && s.gebaut('restaurant') ? `restaurant+${(w('a') * 6 - 3).toFixed(1)},${(1.8 + w('b') * 1.6).toFixed(1)}` : `dorf+${(w('a') * 5 - 2.5).toFixed(1)},${(2 + w('b') * 2).toFixed(1)}`, tu: 'isst' }; if (h < 16) return { k: 'nach', ort: arbeit, tu: 'arbeit' };
    if (h < 18.5) { const f = s.leute.filter(x => x !== wer), q = w('q'), o = [['strand+1,0', 'sitzt'], ['see+4.2,1', 'angelt'], ['markt+0,2.6', 'kauft'], ['garten+0,2', 'riecht'], ['spielplatz+0,1', 'spielt']].filter(([x]) => ok(x)); if (q < 0.35 && f.length) { const g = f[Math.floor(w('g') * f.length)]; return { k: 'besuch', ort: `insel:${LEUTE[g].haus[0] + 1},${LEUTE[g].haus[1] + 1.2}`, tu: 'plaudert' }; } const [x, tu] = o[Math.floor(w('o') * o.length)] || ['dorf+2,3', 'sitzt'], m = /^(\w+)\+(-?[\d.]+),(-?[\d.]+)/.exec(x); return { k: 'frei', ort: `${m[1]}+${(+m[2] + w('x') * 3 - 1.5).toFixed(1)},${(+m[3] + w('y') * 2 - 1).toFixed(1)}`, tu }; }
    return { k: 'abend', ort: ok('fest') && s.gebaut('buehne') && w('p') < 0.6 ? `fest+${(w('a') * 6 - 3).toFixed(1)},${(1 + w('b') * 2.5).toFixed(1)}` : `dorf+${(w('a') * 6 - 3).toFixed(1)},${(1.6 + w('b') * 2.2).toFixed(1)}`, tu: 'feiert' };
  }
  ereignis(now = Date.now()) { const i = Math.floor(now / 150e3), e = EREIGNISSE[Math.floor(wuerfel(`e${i}`) * EREIGNISSE.length)]; return fmod(now, 150e3) < 120e3 && this.s.da(e[0]) && this.s.betretbar(e[1]) ? e : null; }
  menschen(dt) {
    const s = this.s, now = Date.now(), std = uhr(s.st, now), tag = tagNr(s.st, now), ev = this.ereignis(now); let rechne = 2;
    for (const wer of s.leute) {
      let n = this.leute.get(wer); if (!n) this.leute.set(wer, n = { wer, x: 0, y: 0, geh: 0, phase: wuerfel(wer) * 6, blick: 0, da: false, neu: true }); const l = LEUTE[wer];
      if (this.folgt === wer) { const d = Math.hypot(this.ich.x - n.x, this.ich.y - n.y); if (!n.da || d > 900) { n.x = this.ich.x - 50; n.y = this.ich.y - 10; } n.da = true; n.tu = 'folgt'; if (d > 74) { const v = Math.min(TEMPO * 1.05, d * 2.4) * dt; n.blick = Math.sign(this.ich.x - n.x); n.x += (this.ich.x - n.x) / d * v; n.y += (this.ich.y - n.y) / d * v; n.geh = 1; } else n.geh = Math.max(0, n.geh - dt * 5); n.phase += dt * n.geh; n.key = 'folgt'; continue; }
      const noetig = this.tu.wichtig?.(wer), e = !noetig && ev?.[0] === wer ? ev : null, p = noetig ? { k: 'q', ort: s.treff(wer), tu: 'wartet' } : e ? { k: `e${Math.floor(now / 150e3)}`, ort: e[1], tu: 'ereignis' } : this.plan(wer, std, tag); n.ev = e; n.tu = p.tu;
      const key = `${p.k}${p.ort}${this.id}${this.stand}`; if (n.key !== key) { // Das Ziel hat gewechselt: erst kommt der Weg dorthin.
        if (rechne-- <= 0) continue; const [m, zx, zy] = stelle(p.ort), hier = m === this.id, streu = noetig || e ? 0 : 26, gx = zx + (wuerfel(`${wer}x`) - 0.5) * streu, gy = zy + (wuerfel(`${wer}y`) - 0.5) * streu, schlaeft = p.tu === 'schlaf', drin = schlaeft && s.hausVon(wer);
        n.key = key; if (drin) { n.da = this.id === `i:h_${wer}`; n.pfad = null; if (n.da) { n.x = 3.2 * FELD; n.y = 5 * FELD; } n.neu = false; continue; } if (!hier) { n.da = false; n.pfad = null; continue; }
        const f = nahFrei(this.m, this.frei, gx, gy, 5) || nahFrei(this.m, this.frei, gx, gy, 20), ziel = this.fest(gx, gy) ? [gx, gy] : f ? [(f[0] + 0.5) * FELD, (f[1] + 0.5) * FELD] : [gx, gy]; if (!n.da || n.neu) { [n.x, n.y] = ziel; n.pfad = null; } else { const w = weg(this.m, this.frei, n.x, n.y, ...ziel); n.pfad = w.length ? w : null; } n.da = true; n.neu = false;
      }
      if (!n.da) continue; if (n.pfad?.length) { const [zx, zy] = n.pfad[0], d = Math.hypot(zx - n.x, zy - n.y), v = 92 * dt; if (Math.abs(zx - n.x) > 2) n.blick = lerp(n.blick, Math.sign(zx - n.x), 0.2); if (d <= v) { n.x = zx; n.y = zy; n.pfad.shift(); } else { n.x += (zx - n.x) / d * v; n.y += (zy - n.y) / d * v; } n.geh = Math.min(1, n.geh + dt * 5); } else { n.geh = Math.max(0, n.geh - dt * 5); n.pfad = null; const nahe = Math.hypot(this.ich.x - n.x, this.ich.y - n.y) < 150; n.blick = lerp(n.blick, nahe ? clamp((this.ich.x - n.x) / 60, -1, 1) : Math.sin(this.t * 0.4 + n.phase), 0.06); } n.phase += dt * (0.2 + n.geh);
    }
    for (const wer of this.leute.keys()) if (!s.da(wer)) this.leute.delete(wer); this.plaudern();
  }
  plaudern() {
    const i = Math.floor(this.t / 2.6); if (i === this.plausch?.i) return; this.plausch = { i }; if (i % 5 > 2) return; const nahe = (a, b) => { const x = this.leute.get(a), y = this.leute.get(b); return x?.da && y?.da && !x.pfad && !y.pfad && Math.hypot(x.x - y.x, x.y - y.y) < 170 && Math.hypot(x.x - this.ich.x, x.y - this.ich.y) < 420; };
    const runde = Math.floor(i / 5), paare = PLAUSCH.filter(([a, b]) => nahe(a, b)), [a, b, t1, t2] = paare[runde % paare.length] || []; if (!a || i % 5 === 2) return; this.sag(i % 5 ? b : a, i % 5 ? t2 : t1, 2.5);
  }
  sag(wer, text, dauer = 3) { const n = this.leute.get(wer); if (n) n.sagt = { text, bis: this.t + dauer }; }

  /* ---------- Ablauf ---------- */

  takt(dt) {
    if (!this.m) return; this.t += dt; const i = this.ich; let vx = 0, vy = 0; const z = this.zeiger;
    if (z && !this.gesperrt && (z.zieht || this.t - z.t > 0.3)) { z.lief = true; const [px, py] = this.aufBild(i.x, i.y - 20); vx = z.x - px; vy = z.y - py; if (Math.hypot(vx, vy) < 16) vx = vy = 0; i.pfad = null; this.wunsch = null; }
    if (this.tasten.size && !this.gesperrt) { vx = this.tasten.has('r') - this.tasten.has('l'); vy = this.tasten.has('u') - this.tasten.has('o'); i.pfad = null; this.wunsch = null; }
    let l = Math.hypot(vx, vy), v = TEMPO * dt * (i.traegt ? 0.78 : 1); if (i.pfad?.length) { let rest = v; while (rest > 0 && i.pfad?.length) { const [zx, zy] = i.pfad[0], d = Math.hypot(zx - i.x, zy - i.y); vx = zx - i.x; if (d <= rest) { i.x = zx; i.y = zy; i.pfad.shift(); rest -= d; if (!i.pfad.length) i.pfad = null; } else { i.x += (zx - i.x) / d * rest; i.y += (zy - i.y) / d * rest; rest = 0; } if (this.wunsch && this.reicht(this.wunsch)) { i.pfad = null; const w = this.wunsch; this.wunsch = null; this.tu.aktion(w); } } l = 1; }
    else if (l > 0) { i.emote = null; const nx = i.x + vx / l * v, ny = i.y + vy / l * v; if (this.fest(nx, ny)) { i.x = nx; i.y = ny; } else if (this.fest(nx, i.y)) i.x = nx; else if (this.fest(i.x, ny)) i.y = ny; else l = 0; this.tu.geht?.(); }
    if (this.wunsch && !i.pfad && !this.zeiger) { const w = this.wunsch; this.wunsch = null; if (Math.hypot(w.x - i.x, w.y - i.y) < 130) this.tu.aktion(w); }
    i.geh = clamp(i.geh + (l > 0 ? dt * 7 : -dt * 7)); i.phase += dt * i.geh; if (Math.abs(vx) > 1 && l > 0) i.blick = lerp(i.blick, Math.sign(vx), 0.2); else if (!l) i.blick = lerp(i.blick, 0, 0.05);
    if (i.geh > 0.5 && (this.spur = (this.spur || 0) + dt) > 0.17) { this.spur = 0; this.seite = -(this.seite || 1); const b = this.m.at(Math.floor(i.x / FELD), Math.floor(i.y / FELD)); if (b === B.sand || b === B.schnee || b === B.acker || b === B.grund) { this.spuren.push([i.x + this.seite * 8, i.y, this.t]); if (this.spuren.length > 60) this.spuren.shift(); } this.tu.schritt?.(b); }
    for (const a of this.andere.values()) { if (a.zx === undefined) continue; const d = Math.hypot(a.zx - a.x, a.zy - a.y); if (d > 500 || a.sofort) { a.x = a.zx; a.y = a.zy; a.sofort = false; } else if (d > 3) { const q = Math.min(d, Math.max(TEMPO, d * 1.1) * dt); a.blick = lerp(a.blick || 0, Math.sign(a.zx - a.x), 0.2); a.x += (a.zx - a.x) / d * q; a.y += (a.zy - a.y) / d * q; a.geh = Math.min(1, (a.geh || 0) + dt * 7); } else a.geh = Math.max(0, (a.geh || 0) - dt * 6); a.phase = (a.phase || 0) + dt * (a.geh || 0); }
    this.menschen(dt); this.kamera(1 - Math.exp(-dt * 6)); this.male(dt);
  }
  get nacht() { if (this.id === 'hoehle') return 0.35; if (this.id !== 'insel' && this.m.drin) return this.m.innen ? this.nachtRoh * 0.6 : 0; return this.nachtRoh; }
  get nachtRoh() { const h = uhr(this.s.st); return h >= 21.5 || h < 5.3 ? 1 : h > 19.5 ? (h - 19.5) / 2 : h < 7 ? 1 - (h - 5.3) / 1.7 : 0; }
  get wetter() { return this.m.drin ? 'drin' : this.sturm ? 'sturm' : this.id === 'eis' ? 'schnee' : this.id === 'nebel' ? 'nebel' : wetter(); }

  /* ---------- Zeichnen ---------- */

  male(dt) {
    const c = this.c, { z, d, W, H } = this, m = this.m, t = this.t, nacht = this.nacht, wet = this.wetter; this.env = { t, nacht, winter: wet === 'schnee' ? 1 : 0, bluete: this.s.get('g:bluehend') ? 4 : this.s.get('g:bluete3') ? 3 : this.s.get('g:bluete2') ? 2 : this.s.get('g:bluete1') ? 1 : 0 };
    const vw = W / z, vh = H / z, x0 = this.kam.x - vw / 2, y0 = this.kam.y - vh / 2; c.setTransform(d, 0, 0, d, 0, 0); c.fillStyle = m.drin ? { hoehle: '#5d5878', irrwald: '#4c9a58', meer: '#3f9fc4' }[this.id] || '#7a5a48' : this.id === 'eis' ? '#8fd3ea' : '#74cdee'; c.fillRect(0, 0, W, H); c.scale(z, z); c.translate(-x0, -y0);
    if (!m.drin) this.see(c, x0, y0, vw, vh, t); const bx0 = Math.floor(x0 / BP), by0 = Math.floor(y0 / BP), s = z * d, kueste = [];
    for (let by = Math.max(0, by0); by * BP < y0 + vh && by * BLOCK < m.h; by++) for (let bx = Math.max(0, bx0); bx * BP < x0 + vw && bx * BLOCK < m.w; bx++) kueste.push([bx * BP, by * BP, this.boden.hol(`${bx},${by}`, BP / 2 + 2, 2, BP + 2, s, k => { k.translate(-(bx + 0.5) * BP, -by * BP); k.canvas.land = this.grund(k, bx, by); })]);
    if (!m.drin) { const puls = 7 + Math.sin(t * 1.3) * 5; for (const [X, Y, b] of kueste) if (b.k.land) { c.save(); c.beginPath(); c.rect(X, Y, BP, BP); c.clip(); c.lineJoin = 'round'; c.strokeStyle = '#ffffff'; c.globalAlpha = 0.5; c.lineWidth = 16 + puls * 2.4; c.stroke(b.k.land); c.globalAlpha = 0.85; c.strokeStyle = '#d6f5ff'; c.lineWidth = 15 + puls; c.stroke(b.k.land); c.restore(); } }
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); for (const [X, Y, b] of kueste) { c.drawImage(b.k, Math.round((X - 2 - x0) * s), Math.round((Y - 2 - y0) * s)); } c.restore();
    for (const [x, y, t0] of this.spuren) { const a = 1 - (t - t0) / 7; if (a > 0) flat(c, E(x, y, 5, 3.6), '#8a5a34', a * 0.35); }
    if (this.id === 'insel') this.felder(c); this.koerper(c, x0, y0, vw, vh); this.wolkendecke(c, x0, y0, vw, vh); this.luft(c, x0, y0, vw, vh, dt); c.setTransform(d, 0, 0, d, 0, 0); this.licht(c, x0, y0); c.setTransform(d * z, 0, 0, d * z, -x0 * d * z, -y0 * d * z); this.zeichen(c); c.setTransform(d, 0, 0, d, 0, 0); this.pfeil(c);
  }
  see(c, x0, y0, vw, vh, t) { const g = 130; c.lineCap = 'round'; for (let y = Math.floor(y0 / g); y * g < y0 + vh; y++) for (let x = Math.floor(x0 / g); x * g < x0 + vw + g; x++) { const r = wuerfel(`${x},${y}`), X = x * g + r * 80 + Math.sin(t * 0.5 + r * 9) * 12, Y = y * g + fmod(r * 7, 1) * 90, a = 0.25 + 0.3 * Math.sin(t * 0.9 + r * 20); if (a > 0.05) { c.globalAlpha = a; c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.moveTo(X, Y); c.quadraticCurveTo(X + 9, Y - 9, X + 18, Y); c.quadraticCurveTo(X + 27, Y - 9, X + 36, Y); c.stroke(); c.globalAlpha = 1; } } }

  /** Zeichnet ein Stück Boden und liefert den Umriss des Landes, falls Küste dabei ist. */
  grund(c, bx, by) {
    const m = this.m, x0 = bx * BLOCK, y0 = by * BLOCK, x1 = x0 + BLOCK - 1, y1 = y0 + BLOCK - 1, L = (ja, r = 2) => flaeche(x0 - r, y0 - r, x1 + r, y1 + r, ja), is = (...b) => { const s = new Set(b); return (x, y) => s.has(m.at(x, y)); }, r = k => wuerfel(`${this.id}${k}`);
    c.lineJoin = c.lineCap = 'round'; c.save(); c.beginPath(); c.rect(x0 * FELD - 2, y0 * FELD - 2, BP + 4, BP + 4); c.clip();
    if (m.innen) { this.zimmer(c); c.restore(); return null; }
    if (m.drin) this.waende(c, x0, y0, x1, y1); let land = null, kueste = false; const hohl = m.drin ? is(B.wand, B.hecke) : is(B.meer); for (let y = y0 - 2; y <= y1 + 2 && !kueste; y++) for (let x = x0 - 2; x <= x1 + 2; x++) if (hohl(x, y)) { kueste = true; break; }
    const alle = (x, y) => !hohl(x, y), boden = L(alle); if (kueste) { land = boden; if (m.drin) { c.save(); c.translate(0, -16); c.fillStyle = { hoehle: '#48435f', irrwald: '#347a44', meer: '#2f83a8' }[this.id]; c.strokeStyle = INK; c.lineWidth = 10; c.stroke(boden); c.fill(boden); c.restore(); } c.strokeStyle = INK; c.lineWidth = 9; c.stroke(boden); }
    c.fillStyle = m.drin ? FARBE[this.id === 'hoehle' ? B.hoehle : this.id === 'meer' ? B.grund : B.wald] : FARBE[B.sand]; c.fill(boden); const saum = (flaeche, ja, f, dick) => { c.save(); c.clip(flaeche); c.strokeStyle = f; c.lineWidth = dick; c.stroke(L(ja)); c.restore(); }; if (!m.drin && kueste) saum(boden, hohl, '#efcf95', 22);
    const schicht = (ja, f, rand, dick) => { const p = L(ja); if (rand) { c.strokeStyle = rand; c.lineWidth = dick; c.stroke(p); } c.fillStyle = f; c.fill(p); return p; };
    if (!m.drin) {
      const gr = [B.gras, B.wald, B.fels, B.blumen, B.acker, B.platz, B.wasser, B.warm, B.schnee], weg = (x, y) => { const b = m.at(x, y); if (b !== B.weg) return false; for (const [a, d] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (m.at(x + a, y + d) === B.sand) return false; return true; }, g = is(...gr); schicht((x, y) => g(x, y) || weg(x, y), FARBE[this.id === 'eis' ? B.schnee : B.gras], this.id === 'eis' ? '#c9d9e8' : '#86c466', 8);
      schicht(is(B.wald), FARBE[B.wald], '#7bc06d', 5); schicht(is(B.blumen), FARBE[B.blumen], '#9ed67a', 5); schicht(is(B.fels), FARBE[B.fels], '#aeb4c0', 6);
    }
    this.krume(c, x0, y0, r); if (!m.drin) {
      schicht(is(B.weg, B.platz, B.holz), FARBE[B.weg], '#cfa566', 7); const pl = schicht(is(B.platz), FARBE[B.platz], '#b98f5e', 7); c.save(); c.clip(pl); for (let y = y0 * 2 - 1; y <= y1 * 2 + 2; y++) for (let x = x0 * 2 - 1; x <= x1 * 2 + 2; x++) { if (!is(B.platz)(x >> 1, y >> 1)) continue; const q = R(x * 25 + (y % 2) * 12 + 2, y * 25 + 2, 21, 21, 8); flat(c, q, r(`${x},${y}`) < 0.3 ? '#ffe9cc' : '#ecd0aa'); line(c, q, 2, '#d1ab7c'); } c.restore();
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (m.at(x, y) === B.acker) { const q = R(x * FELD + 3, y * FELD + 5, 44, 40, 11); ink(c, q, '#a8704a', 4.5); line(c, `M${x * FELD + 11} ${y * FELD + 17} h28 M${x * FELD + 11} ${y * FELD + 26} h28 M${x * FELD + 11} ${y * FELD + 35} h28`, 4, '#8a5636'); }
      const wa = L(is(B.wasser)), wm = L(is(B.warm)); c.lineWidth = 9; c.strokeStyle = INK; c.stroke(wa); c.fillStyle = FARBE[B.wasser]; c.fill(wa); saum(wa, (x, y) => m.at(x, y) !== B.wasser, '#b9f0fb', 18); c.lineWidth = 9; c.strokeStyle = INK; c.stroke(wm); c.fillStyle = FARBE[B.warm]; c.fill(wm); saum(wm, (x, y) => m.at(x, y) !== B.warm, '#d8fff6', 18);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (m.at(x, y) === B.wasser && r(`w${x},${y}`) < 0.3) line(c, `M${x * FELD + 8} ${y * FELD + 25} q8 -7 16 0 q8 -7 16 0`, 4, '#ffffffcc');
      const h = L(is(B.holz)); c.lineWidth = 9; c.strokeStyle = INK; c.stroke(h); c.fillStyle = FARBE[B.holz]; c.fill(h); for (let y = y0 - 1; y <= y1 + 1; y++) for (let x = x0 - 1; x <= x1 + 1; x++) if (m.at(x, y) === B.holz) { line(c, `M${x * FELD} ${y * FELD + 16} H${(x + 1) * FELD} M${x * FELD} ${y * FELD + 33} H${(x + 1) * FELD} M${x * FELD} ${y * FELD + 50} H${(x + 1) * FELD}`, 3, '#a8743c'); flat(c, E(x * FELD + 8, y * FELD + 8, 2), '#8a5a2c'); }
      if (this.id === 'insel') for (const [id, [x, y, a, b]] of Object.entries(BRUECKEN)) if (this.s.gebaut(id)) { const quer = a > b, X = (x - a) * FELD, Y = (y - b) * FELD, w = a * 2 * FELD, hh = b * 2 * FELD, q = R(X, Y, w, hh, 8); ink(c, q, '#dcaa6c', 7); let p = ''; if (quer) for (let i = 18; i < w; i += 18) p += `M${X + i} ${Y} v${hh} `; else for (let i = 18; i < hh; i += 18) p += `M${X} ${Y + i} h${w} `; line(c, p, 3, '#a8743c'); for (const e of [0, 1]) { const g = quer ? R(X - 4, Y + e * hh - 7, w + 8, 13, 6) : R(X + e * w - 7, Y - 4, 13, hh + 8, 6); ink(c, g, '#c98d52', 5); } }
    }
    c.restore(); return m.drin ? null : land;
  }
  /** Kleinkram auf dem Boden: Halme, Kiesel, Blütchen. */
  krume(c, x0, y0, r) {
    const m = this.m; for (let y = y0; y < y0 + BLOCK; y++) for (let x = x0; x < x0 + BLOCK; x++) { const q = r(`k${x},${y}`), X = x * FELD + 8 + fmod(q * 97, 1) * 34, Y = y * FELD + 10 + fmod(q * 31, 1) * 32, b = m.at(x, y); if (b === B.gras || b === B.blumen || b === B.wald) { const f = b === B.wald ? '#6fb765' : '#86c866'; if (q < 0.36) line(c, `M${X - 6} ${Y} q1 -7 -3 -11 M${X} ${Y} q0 -9 1 -14 M${X + 6} ${Y} q0 -7 5 -10`, 3.4, f); else if (q < 0.48 || (b === B.blumen && q < 0.85)) { const g = ['#fff', '#ffd76a', '#ff9ec2', '#c7b0ff'][Math.floor(q * 400) % 4]; for (let i = 0; i < 5; i++) flat(c, E(X + Math.cos(i * 1.257) * 4.4, Y + Math.sin(i * 1.257) * 4.4, 3.4), g); flat(c, E(X, Y, 2.8), '#ffb02e'); } }
      else if (b === B.sand || b === B.grund) { if (q < 0.3) { flat(c, E(X, Y, 2.4), '#dcb777'); flat(c, E(X + 12, Y + 6, 1.8), '#dcb777'); flat(c, E(X - 8, Y + 9, 1.8), '#dcb777'); } else if (q < 0.4) line(c, `M${X - 12} ${Y} q8 -6 16 0 q6 -5 12 0`, 3, '#eccb90'); } else if (b === B.fels || b === B.hoehle) { const f = b === B.fels ? '#aab1be' : '#7d789d'; if (q < 0.2) line(c, `M${X - 8} ${Y} l8 -5 l6 6`, 3.4, f); else if (q < 0.34) { flat(c, E(X, Y, 6, 4), f); flat(c, E(X + 10, Y + 4, 3.4, 2.6), f); } } else if (b === B.schnee && q < 0.3) line(c, `M${X - 10} ${Y} q9 -6 20 0`, 3.4, '#cfdfee'); else if (b === B.weg && q < 0.25) { flat(c, E(X, Y, 4.4, 3), '#d9b377'); flat(c, E(X + 11, Y + 5, 2.6, 2), '#d9b377'); } }
  }
  waende(c, x0, y0, x1, y1) { const id = this.id, [a, b, d] = { hoehle: ['#6c6688', '#544f6e', '#837da3'], irrwald: ['#5fb765', '#3f9450', '#8bd984'], meer: ['#4fb0d3', '#3a93b8', '#7cd0ea'] }[id] || ['#8a6a56', '#73543f', '#a88670']; c.fillStyle = b; c.fillRect(x0 * FELD, y0 * FELD, BP, BP); for (let y = y0 - 1; y <= y1 + 1; y++) for (let x = x0 - 1; x <= x1 + 1; x++) { const q = wuerfel(`v${x},${y}`), X = x * FELD + 25 + q * 14, Y = y * FELD + 25 + fmod(q * 13, 1) * 14; flat(c, E(X, Y, 30, 25), a); flat(c, E(X - 8, Y - 9, 13, 7, -0.3), d, 0.8); if (q > 0.7) line(c, `M${X + 4} ${Y + 12} q9 3 14 -6`, 4, b); } }
  zimmer(c) {
    const id = this.id.slice(2), w = this.m.w * FELD, h = this.m.h * FELD, hue = wuerfel(id), wand = ['#ffe3c4', '#e3f2ff', '#ffe4ec', '#e9f6d9', '#f0e6ff'][Math.floor(hue * 5)], strich = ['#f6cfa0', '#c5e2f7', '#f8c6d5', '#cfe6b2', '#d9c8f5'][Math.floor(hue * 5)]; c.fillStyle = '#6b4a38'; c.fillRect(0, 0, w, h); const wa = R(44, 34, w - 88, 130, 12), bo = R(44, 150, w - 88, h - 200, 10); ink(c, wa, wand, 10); for (let x = 74; x < w - 60; x += 46) line(c, `M${x} 42 V146`, 14, strich);
    ink(c, R(280, 490, 90, 60, 8), '#c98d52', 9); ink(c, bo, '#e9bf86', 10); c.save(); c.clip(bo); for (let y = 176; y < h; y += 27) { line(c, `M40 ${y} H${w}`, 3.4, '#c9975a'); for (let x = 90 + (y % 2) * 70; x < w; x += 150) line(c, `M${x + (y % 54 ? 0 : 60)} ${y - 27} v27`, 3.4, '#c9975a'); } c.fillStyle = '#3b231722'; c.fillRect(0, 150, w, 16); c.restore(); line(c, `M50 158 H${w - 50}`, 14); line(c, `M50 158 H${w - 50}`, 6, '#c98d52'); for (const x of [170, w - 170]) { const f = R(x - 42, 58, 84, 66, 12); ink(c, f, this.nachtRoh > 0.5 ? '#4a5596' : '#bfeaf6', 7); line(c, `M${x} 60 V122 M${x - 40} 91 H${x + 40}`, 5); }
  }
  felder(c) { if (!this.s.gebaut('hof')) return; FELDER.forEach(([x, y], i) => { const f = this.s.feld(i); if (!f) return; const X = (x + 0.5) * FELD, Y = (y + 0.5) * FELD; if (f.nass) flat(c, R(X - 22, Y - 20, 44, 40, 11), '#5a3420', 0.3); at(c, X, Y + 14, () => pflanze(c, f.art, f.t), 0, 0.5); }); }

  /* ---------- Figuren und Dinge, nach Tiefe sortiert ---------- */

  sprite(c, key, art, x, y, s, fn, schief = 0, groesse = 1) { const [w, ho, ru] = BOX[art] || [110, 190, 40], q = this.z * this.d * s, b = this.bilder.hol(key, w, ho, ru, q, fn); c.save(); c.translate(x, y); if (schief) c.transform(1, 0, schief, 1, 0, 0); if (groesse !== 1) c.scale(groesse, groesse); c.drawImage(b.k, -w * s, -ho * s, b.b * s, b.h * s); c.restore(); }
  koerper(c, x0, y0, vw, vh) {
    const t = this.t, env = this.env, list = [], W = this.wetter, wind = W === 'wind' || W === 'sturm' ? 3 : 1, n = env.winter, hell = env.nacht > 0.3 ? 1 : 0;
    for (const d of this.sicht(this.m.dinge, this.kam.x, this.kam.y, vw, vh)) { const q = QUELLE[d.k]; let g = 1; if (!this.erreichbar(d)) continue; if (q && !['baum', 'tanne', 'palme', 'findling'].includes(d.k)) { const l = this.leer.get(d.id); if (l) { const a = Date.now() - l - NACHWUCHS; if (a < 0) continue; g = clamp(a / 500); } } list.push([d.y, () => { const w = this.ruettel?.id === d.id ? Math.sin(t * 40) * 0.1 * clamp(1 - (t - this.ruettel.t) * 2) : 0; if (d.k === 'dampf') return; if (LEBT.has(d.k)) return at(c, d.x, d.y, () => ding(c, d.k, d.v, env), 0, 0.5); const s = ['baum', 'tanne', 'palme', 'strauch', 'faser', 'schilf', 'blume'].includes(d.k) ? Math.sin(t * 1.3 * wind + d.x * 0.02) * 0.018 * wind : 0; this.sprite(c, `${d.k}${d.v || 0}${n}`, d.k, d.x, d.y, 0.5, k => ding(k, d.k, d.v, env), s + w, g); }]); }
    for (const g of this.haeuser) { if (Math.abs(g.x - this.kam.x) > vw / 2 + 220 || g.y < y0 - 60 || g.y > y0 + vh + 300) continue; list.push([g.y, () => { const lebt = g.steht && LEBT.has(g.art); if (lebt) at(c, g.x, g.y, () => gebaeude(c, g, env), 0, 0.5); else this.sprite(c, `g${g.bau || g.haus}${g.steht ? 1 : 0}${n}${hell}`, g.haus ? 'haus' : g.art, g.x, g.y, 0.5, k => gebaeude(k, g, { ...env, nacht: hell })); if (g.steht && !this.zu?.[0] && (g.art === 'haus') && Math.random() < 0.05) this.teile.push({ x: g.x + (g.haus ? 30 : 39), y: g.y - (g.haus ? 118 : 150), vx: 8 + Math.random() * 8, vy: -24, r: 5, t: 0, ende: 2.6, art: 'rauch' }); }]); }
    for (const d of this.deko) { const teppich = ['teppich', 'decke'].includes(d.a); list.push([teppich ? d.y - 60 : d.y, () => { if (this.zeigt === d.id) c.globalAlpha = 0.5; LEBT.has(d.a) ? at(c, d.x, d.y, () => deko(c, d.a, env), 0, 0.5) : this.sprite(c, `d${d.a}${hell}`, d.a, d.x, d.y, 0.5, k => deko(k, d.a, { ...env, nacht: hell })); c.globalAlpha = 1; }]); }
    for (const e of this.fest_ || []) list.push([e.y, () => at(c, e.x, e.y, () => deko(c, e.a, env), 0, 0.5)]); if (this.setzt) { const s = this.setzt; list.push([s.y, () => { c.globalAlpha = 0.75; at(c, s.x, s.y, () => deko(c, s.a, env), 0, 0.5); c.globalAlpha = 1; flat(c, E(s.x, s.y, 40, 14), s.ok ? '#7ccf5f' : '#ff6f6f', 0.45); }]); }
    for (const z of this.ziele) if (z.bild) list.push([z.y, () => { const h = Math.abs(Math.sin(t * 2.2)) * 5; flat(c, E(z.x, z.y + 2, 20, 6), '#2d4a2a', 0.2); at(c, z.x, z.y - 22 - h, () => fund(c, z.bild, t), 0, 0.5); if (Math.random() < 0.06) this.teile.push({ x: z.x + Math.random() * 50 - 25, y: z.y - Math.random() * 46, vx: 0, vy: -12, r: 4, t: 0, ende: 0.8, art: 'funkel' }); }]);
    for (const q of this.leute.values()) if (q.da) list.push([q.y, () => this.tier(c, q)]); for (const a of this.andere.values()) if (a.m === this.id) list.push([a.y, () => this.capy(c, a, a.look, a)]); if (this.baby) list.push([this.baby.y, () => this.kind(c)]); list.push([this.ich.y + 0.1, () => this.capy(c, this.ich, this.look, this.ich)]);
    list.sort((a, b) => a[0] - b[0]); for (const e of list) e[1]();
  }
  tier(c, n) {
    const t = this.t, ev = n.ev, schlaf = n.tu === 'schlaf' || (ev && n.wer === 'bao'), kopf = ev && n.wer === 'banani', ph = n.geh > 0.3 ? Math.floor(fmod(n.phase * 11, TAU) / TAU * 8) : -1, blinz = fmod(t + n.phase * 3, 3.7) < 0.13, b = Math.round(n.blick), froh = n.froh > t, redet = n.sagt && n.sagt.bis > t && fmod(t, 0.34) < 0.17, x = n.x, y = n.y, pose = { geh: ph < 0 ? 0 : 1, t: ph < 0 ? 0.28 : ph / 8 * TAU / 11, lookX: b, lid: blinz ? 1 : 0, eyes: schlaf ? 'closed' : froh ? 'happy' : 'open', open: redet ? 0.6 : 0, brow: n.wer === 'carlos' && ev ? 1 : 0 };
    flat(c, E(x, y + 1, 27, 9), '#2d4a2a', 0.22); const bob = ph < 0 ? 1 + Math.sin(t * 2.1 + n.phase) * 0.012 : 1, key = `t${n.wer}${ph}${b}${pose.lid}${pose.eyes}${pose.open}`; c.save(); c.translate(x, y); if (kopf) { c.translate(0, -84); c.scale(1, -1); } else if (schlaf || (ev && n.wer === 'pepe')) { c.translate(26, -4); c.rotate(-1.45); } else if (froh) c.translate(0, -Math.abs(Math.sin(t * 7)) * 12); c.scale(1, bob); this.sprite(c, key, 'tier', 0, 0, GR, k => drawTier(k, n.wer, pose)); c.restore();
    if (this.wetter === 'regen' && !OHNE_SCHIRM.has(n.wer) && !schlaf) this.schirm(c, x + 15, y - 50, wuerfel(n.wer)); if (schlaf) this.zzz(c, x + 6, y - 50); else if (n.tu === 'isst' && ph < 0 && fmod(t + n.phase, 5) < 2) at(c, x + 18, y - 26, () => fund(c, n.wer === 'pip' ? 'korb' : 'beere', t), 0, 0.22); if (n.tu === 'angelt' && ph < 0) { line(c, `M${x + 14} ${y - 26} L${x + 44} ${y - 66} Q${x + 60} ${y - 40} ${x + 62} ${y - 6 + Math.sin(t * 2) * 3}`, 3); }
  }
  zzz(c, x, y) { for (let i = 0; i < 3; i++) { const a = fmod(this.t * 0.5 + i / 3, 1); c.globalAlpha = 1 - a; c.font = `900 ${10 + a * 10}px system-ui`; c.lineWidth = 4; c.strokeStyle = INK; c.fillStyle = '#fff'; c.strokeText('z', x + a * 26, y - a * 34); c.fillText('z', x + a * 26, y - a * 34); } c.globalAlpha = 1; }
  schirm(c, x, y, f) { line(c, `M${x} ${y + 24} V${y - 40}`, 4); ink(c, P(`M${Math.round(x) - 40} ${Math.round(y) - 36} q40 -46 80 0 q-10 -8 -20 0 q-10 -8 -20 0 q-10 -8 -20 0 q-10 -8 -20 0Z`), ['#ff8fa0', '#7fb5ee', '#ffd76a', '#a5dd8a'][Math.floor(f * 4)], 3); }
  capy(c, f, look, o) {
    const t = this.t, ph = f.geh > 0.3 ? Math.floor(fmod(f.phase * 11, TAU) / TAU * 8) : -1, b = Math.round(f.blick || 0), e = o.emote, blinz = fmod(t + (o === this.ich ? 0 : 1.7), 4.1) < 0.14, schlaf = e === 'schlaf', x = f.x, y = f.y, st = ph < 0 ? 0 : Math.sin(ph / 8 * TAU); let hop = 0, dreh = 0, arm = 0; if (e === 'tanz') { hop = Math.abs(Math.sin(t * 6)) * 12; dreh = Math.sin(t * 6) * 0.14; arm = 1; } else if (e === 'jubel') { hop = Math.abs(Math.sin(t * 8)) * 18; arm = 1; } else if (e === 'wink') arm = Math.sin(t * 10) > 0 ? 1 : 2;
    const mu = o.muetze || null, pose = { step: st, lean: st * 0.05, lookX: b * 0.9, lookY: 0.1, lid: blinz ? 1 : 0, eyes: schlaf ? 'closed' : e === 'kuss' || e === 'herz' ? 'heart' : e === 'tanz' || e === 'jubel' || e === 'kuschel' ? 'happy' : 'open', open: e === 'jubel' ? 0.7 : 0.1, hold: f.traegt ? 1 : 0, ...(arm ? { armR: arm === 2 ? -2.7 : -2.3, armL: e === 'wink' ? null : -2.3 } : {}), ...(mu ? { topper: muetze(mu) } : {}) }; o.key ??= JSON.stringify([look.fur, look.outfit, look.form, look.genes, look.mix]); o.nr ??= `c${wuerfel(o.key)}`;
    flat(c, E(x, y + 1, 33, 10), '#2d4a2a', 0.22); c.save(); c.translate(x, y - hop - Math.abs(st) * 3); c.rotate(dreh); if (e === 'sitz') c.scale(1.04, 0.92); else if (ph < 0) c.scale(1, 1 + Math.sin(t * 2) * 0.012); this.sprite(c, `${o.nr}${ph}${b}${pose.lid}${pose.eyes}${pose.open}${pose.hold}${arm}${e === 'wink' ? 'w' : ''}${mu || ''}`, 'capy', 0, 0, GR, k => drawCapy(k, look, pose)); if (f.traegt) at(c, 0, -106, () => fund(c, f.traegt, t), 0, 0.6); c.restore();
    if (this.wetter === 'regen') this.schirm(c, x - 16, y - 66, 0.3); if (schlaf) this.zzz(c, x + 10, y - 70); if ((e === 'kuss' || e === 'herz' || e === 'kuschel') && Math.random() < 0.08) this.teile.push({ x: x + Math.random() * 40 - 20, y: y - 80, vx: Math.random() * 20 - 10, vy: -34, r: 9, t: 0, ende: 1.6, art: 'herz' });
  }
  kind(c) { const b = this.baby, hop = Math.abs(Math.sin(this.t * 9)) * 7 * (b.geh || 0); flat(c, E(b.x, b.y + 1, 15, 5), '#2d4a2a', 0.22); at(c, b.x, b.y - 17 - hop, () => fund(c, 'baby', this.t), 0, 0.46); }
  kleines(dt) { if (!this.s.get('g:baby') || this.id.startsWith('i:h_')) { this.baby = null; return; } const b = this.baby ??= { x: this.ich.x + 40, y: this.ich.y + 10 }, zu = uhr(this.s.st) > 21 || uhr(this.s.st) < 6.5, d = Math.hypot(this.ich.x - b.x, this.ich.y - b.y); if (d > 800) { b.x = this.ich.x + 40; b.y = this.ich.y; } if (d > 62 && !zu) { const v = Math.min(200, d * 2.6) * dt; b.x += (this.ich.x - b.x) / d * v; b.y += (this.ich.y - b.y) / d * v; b.geh = 1; } else b.geh = Math.max(0, (b.geh || 0) - dt * 4); }

  /* ---------- Himmel, Wetter, Licht ---------- */

  wolkendecke(c, x0, y0, vw, vh) {
    if (!this.zu) return; const m = this.m, t = this.t, hin = []; for (let y = Math.max(0, Math.floor(y0 / FELD) - 1); y <= Math.min(m.h - 1, (y0 + vh) / FELD + 1); y++) for (let x = Math.max(0, Math.floor(x0 / FELD) - 1); x <= Math.min(m.w - 1, (x0 + vw) / FELD + 1); x++) if (this.zu[y * m.w + x] && (x + y) % 2 === 0) { const q = wuerfel(`o${x},${y}`); hin.push([x * FELD + 25 + Math.sin(t * 0.4 + q * 9) * 7, y * FELD + 20 + Math.cos(t * 0.33 + q * 7) * 5, 53 + q * 11, [[2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, 1], [1, -1], [-1, -1]].every(([a, b]) => { const X = x + a, Y = y + b; return X < 0 || Y < 0 || X >= m.w || Y >= m.h || this.zu[Y * m.w + X]; }) ? 1 : 0]); }
    const p = this.puff ??= { a: this.ball(INK), b: this.ball('#dfe9f7'), c: this.ball('#ffffff') }; for (const [x, y, r] of hin) c.drawImage(p.a, x - r - 4, y - r - 4, r * 2 + 8, r * 2 + 8); for (const [x, y, r] of hin) c.drawImage(p.b, x - r, y - r, r * 2, r * 2); for (const [x, y, r, innen] of hin) if (innen) c.drawImage(p.c, x - r, y - r, r * 2, r * 2); else c.drawImage(p.c, x - r * 0.86, y - r * 0.98, r * 1.6, r * 1.5);
  }
  ball(f) { const k = document.createElement('canvas'); k.width = k.height = 128; const c = k.getContext('2d'); c.fillStyle = f; c.beginPath(); c.arc(64, 64, 63, 0, TAU); c.fill(); return k; }
  luft(c, x0, y0, vw, vh, dt) {
    const t = this.t, w = this.wetter, N = pace.quality < 2 ? 0.5 : 1, zu = (x, y) => this.zu?.[Math.floor(y / FELD) * this.m.w + Math.floor(x / FELD)]; this.kleines(dt);
    if (this.id === 'insel' || this.id === 'palmen') { const tag = this.nacht < 0.4, n = tag ? (w === 'sonne' || w === 'wind' ? 7 : 0) : w === 'regen' ? 0 : 16; for (let i = 0; i < n * N; i++) { const q = wuerfel(`f${i}`), X = x0 + fmod(q * 4000 + t * (tag ? 16 : 7) + Math.sin(t * 0.7 + i) * 60 - x0 * 0.9, vw), Y = y0 + fmod(q * 9000 + Math.sin(t * 0.9 + i * 2) * 50 - y0 * 0.9, vh); if (zu(X, Y)) continue; if (tag) { const f = Math.abs(Math.sin(t * 11 + i)), g = ['#ff9ed1', '#ffd76a', '#9ad0f5', '#fff'][i % 4]; for (const s of [-1, 1]) at(c, X, Y, () => { c.scale(s * (0.3 + f * 0.7), 1); ink(c, P('M0 0 C4 -12 15 -13 15 -5 C15 2 6 3 0 2 C6 3 11 9 7 12 C3 14 0 7 0 3Z'), g, 2.4); }); line(c, `M${X} ${Y - 3} v8`, 2.6); } else this.lichter.push([X, Y, 15 + 7 * Math.sin(t * 3 + i * 5), '#eaff8a', 0.9]); } }
    if (this.id === 'meer') for (let i = 0; i < 14; i++) { const q = wuerfel(`b${i}`), X = x0 + fmod(q * 3000 - x0, vw), Y = y0 + vh - fmod(t * (30 + q * 30) + q * 900 + y0, vh); c.globalAlpha = 0.7; ink(c, E(X + Math.sin(t * 2 + i) * 6, Y, 4 + q * 5), '#dff7ff', 2.4); c.globalAlpha = 1; }
    for (const d of this.m.dinge) if (d.k === 'dampf' && Math.random() < 0.06 && this.erreichbar(d)) this.teile.push({ x: d.x + Math.random() * 90 - 45, y: d.y + Math.random() * 60, vx: 4, vy: -20, r: 12, t: 0, ende: 3, art: 'rauch' });
    for (const p of this.teile) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; const a = 1 - p.t / p.ende; if (a <= 0) continue; if (p.art === 'rauch') flat(c, E(p.x, p.y, p.r + p.t * 7), '#ffffff', a * 0.6); else if (p.art === 'herz') at(c, p.x, p.y, () => { c.globalAlpha = Math.min(1, a * 2); ink(c, P(HEART), '#ff5d7e', 3); c.globalAlpha = 1; }, Math.sin(t * 3 + p.x) * 0.2, p.r / 9); else if (p.art === 'funkel') { c.globalAlpha = a; line(c, `M${p.x - p.r} ${p.y} h${p.r * 2} M${p.x} ${p.y - p.r} v${p.r * 2}`, 2.6, '#fff6b0'); c.globalAlpha = 1; } else if (p.art === 'ware') { p.vy += 220 * dt; at(c, p.x, p.y, () => { c.globalAlpha = Math.min(1, a * 3); fund(c, p.i, t); c.globalAlpha = 1; }, 0, 0.42); } else if (p.art === 'rakete') { if (!p.knall && p.t > p.ende * 0.45) { p.knall = 1; p.vx = p.vy = 0; } if (!p.knall) flat(c, E(p.x, p.y, 4), p.f); else { const g = (p.t / p.ende - 0.45) * 190; for (let i = 0; i < 14; i++) { const w = i / 14 * TAU; c.globalAlpha = Math.min(1, a * 2); flat(c, E(p.x + Math.cos(w) * g, p.y + Math.sin(w) * g + g * 0.2, 5), i % 2 ? p.f : '#fff6b0', Math.min(1, a * 2)); } c.globalAlpha = 1; } } }
    this.teile = this.teile.filter(p => p.t < p.ende); this.flug = this.flug.filter(f => t - f.t < 0.5); for (const f of this.flug) { const a = (t - f.t) * 2; c.globalAlpha = 1 - a; line(c, E(f.x, f.y, 8 + a * 22, 4 + a * 11), 4, '#fff'); c.globalAlpha = 1; }
    if (w === 'regen' || w === 'sturm') { c.globalAlpha = 0.6; c.strokeStyle = '#d5f0ff'; c.lineWidth = 3; c.beginPath(); const sch = w === 'sturm' ? 26 : 8; for (let i = 0; i < (w === 'sturm' ? 130 : 80) * N; i++) { const q = wuerfel(`r${i}`), X = x0 + fmod(q * 9000 - t * sch * 14, vw), Y = y0 + fmod(q * 77777 + t * 760, vh); c.moveTo(X, Y); c.lineTo(X - sch * 0.6, Y + 20); } c.stroke(); for (let i = 0; i < 14 * N; i++) { const q = wuerfel(`p${i}${Math.floor(t * 3 + i * 0.3)}`), a = fmod(t * 3 + i * 0.3, 1); c.globalAlpha = (1 - a) * 0.7; line(c, E(x0 + q * vw, y0 + fmod(q * 99, 1) * vh, 4 + a * 10, 2 + a * 4), 2.4, '#fff'); } c.globalAlpha = 1; }
    if (w === 'schnee') for (let i = 0; i < 60 * N; i++) { const q = wuerfel(`s${i}`), X = x0 + fmod(q * 9000 + Math.sin(t + i) * 26 - x0, vw), Y = y0 + fmod(q * 77777 + t * (40 + q * 40) - y0, vh); flat(c, E(X, Y, 2.6 + q * 3), '#fff', 0.95); } if (w === 'wind' || w === 'sturm') for (let i = 0; i < 10 * N; i++) { const q = wuerfel(`l${i}`), X = x0 + fmod(q * 9000 + t * (170 + q * 90) - x0, vw + 60) - 30, Y = y0 + fmod(q * 7777 + Math.sin(t * 2 + i) * 40 - y0, vh); at(c, X, Y, () => ink(c, P('M-7 0 Q0 -7 8 0 Q0 7 -7 0Z'), i % 3 ? '#8ad97a' : '#ffb3c8', 2), t * 4 + i); }
    if (w === 'nebel') for (let i = 0; i < 9; i++) { const q = wuerfel(`n${i}`), X = x0 + fmod(q * 5000 + t * 12 - x0, vw + 300) - 150, Y = y0 + fmod(q * 9999 - y0, vh); c.globalAlpha = 0.2; c.drawImage((this.puff ??= { a: this.ball(INK), b: this.ball('#dfe9f7'), c: this.ball('#ffffff') }).c, X - 130, Y - 50, 260, 100); c.globalAlpha = 1; }
  }
  lichter = [];
  licht(c, x0, y0) {
    const n = this.nacht, h = uhr(this.s.st), z = this.z, sturm = this.sturm; if (!this.m.drin && (h > 18.6 && h < 21)) { c.globalAlpha = Math.sin((h - 18.6) / 2.4 * Math.PI) * 0.2; c.fillStyle = '#ff9a5a'; c.fillRect(0, 0, this.W, this.H); c.globalAlpha = 1; } if (this.id === 'meer') { c.globalAlpha = 0.2; c.fillStyle = '#1f7fc0'; c.fillRect(0, 0, this.W, this.H); c.globalAlpha = 1; } const k = sturm ? Math.max(n, 0.45) : n; if (k > 0.02) { c.globalAlpha = k * 0.5; c.fillStyle = '#1f2a6b'; c.fillRect(0, 0, this.W, this.H); c.globalAlpha = 1; }
    const P_ = (x, y, r, f, a) => { const X = (x - x0) * z, Y = (y - y0) * z; if (X < -r * z || Y < -r * z || X > this.W + r * z || Y > this.H + r * z) return; const g = this.schein(f); c.globalAlpha = a; c.drawImage(g, X - r * z, Y - r * z, r * 2 * z, r * 2 * z); }; c.globalCompositeOperation = 'lighter';
    if (k > 0.25) { for (const g of this.haeuser) if (g.steht) { if (g.art === 'haus' || g.art === 'baumhaus') for (const s of [-1, 1]) P_(g.x + s * (g.haus ? 33 : 44), g.y - (g.haus ? 34 : g.art === 'baumhaus' ? 110 : 43), 46, '#ffd36a', k * 0.5); if (g.art === 'feuer') P_(g.x, g.y - 20, 150 + Math.sin(this.t * 8) * 6, '#ff9a4a', k * 0.5); if (g.art === 'buehne') P_(g.x, g.y - 80, 170, '#ffd36a', k * 0.4); if (g.art === 'turm') P_(g.x, g.y - 215, 190, '#fff3b0', k * 0.6); } for (const d of this.deko) if (['laterne', 'lampe', 'kristall', 'herzlicht', 'ofen'].includes(d.a)) P_(d.x, d.y - 60, 120, d.a === 'herzlicht' ? '#ff9ec2' : '#ffd36a', k * 0.45); P_(this.ich.x, this.ich.y - 30, 120, '#8f9fd0', k * 0.25); }
    if (this.id === 'hoehle') for (const d of this.sicht(this.m.dinge, this.kam.x, this.kam.y, this.W / z, this.H / z)) if (d.k === 'kristall' && this.da(d)) P_(d.x, d.y - 24, 80, '#9fd8ff', 0.3); if (this.env.bluete && this.id === 'insel') P_(48 * FELD, 32 * FELD - 130, 230, '#ff8fb8', (0.1 + k * 0.3) * this.env.bluete / 4); for (const [x, y, r, f, a] of this.lichter) P_(x, y, r, f, a); this.lichter.length = 0; c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    if (sturm && fmod(this.t, 7) < 0.12) { c.fillStyle = '#ffffffaa'; c.fillRect(0, 0, this.W, this.H); }
  }
  schein(f) { const s = this.scheine ??= {}; if (s[f]) return s[f]; const k = document.createElement('canvas'); k.width = k.height = 128; const c = k.getContext('2d'), g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, f); g.addColorStop(0.4, `${f}88`); g.addColorStop(1, `${f}00`); c.fillStyle = g; c.fillRect(0, 0, 128, 128); return s[f] = k; }

  /* ---------- Zeichen über den Köpfen ---------- */

  zeichen(c) {
    const t = this.t; for (const n of this.leute.values()) { if (!n.da) continue; const hoch = n.y - 84; if (n.sagt?.bis > t) this.blase(c, n.x, hoch, n.sagt.text); else { const z = this.tu.marke?.(n.wer); if (z) this.marke(c, n.x, hoch - 8, z); else if (n.ev && Math.hypot(n.x - this.ich.x, n.y - this.ich.y) < 330) this.blase(c, n.x, hoch, `${LEUTE[n.wer].name} ${n.ev[2]}`, true); } }
    for (const z of this.ziele) if (!z.bild || z.art !== 'fund') this.marke(c, z.x, z.y - (z.bild ? 64 : 40), 'ziel'); for (const a of this.andere.values()) if (a.m === this.id) { this.schriftzug(c, a.name, a.x, a.y + 20); if (a.sagt?.bis > t) this.blase(c, a.x, a.y - 92, a.sagt.text); } if (this.ich.sagt?.bis > t) this.blase(c, this.ich.x, this.ich.y - 92, this.ich.sagt.text);
  }
  schriftzug(c, s, x, y) { c.font = '900 13px "Trebuchet MS", system-ui, sans-serif'; c.textAlign = 'center'; c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = '#fff6e5'; c.fillStyle = INK; c.strokeText(s, x, y); c.fillText(s, x, y); }
  marke(c, x, y, art) { const h = Math.abs(Math.sin(this.t * 3)) * 7; at(c, x, y - h, () => { ink(c, P('M0 4 L-10 -8 C-24 -12 -24 -42 0 -42 C24 -42 24 -12 10 -8Z'), art === 'fertig' ? '#7ccf5f' : art === 'ziel' ? '#ff8fb0' : '#ffd23f', 4); if (art === 'ziel') at(c, 0, -24, () => flat(c, P(HEART), '#fff'), 0, 1); else if (art === 'fertig') line(c, 'M-8 -25 l6 7 l11 -13', 5); else { line(c, 'M0 -35 V-24', 6); flat(c, E(0, -15, 3.4), INK); } }); }
  blase(c, x, y, text, leise) {
    c.font = `${leise ? 700 : 800} 13px "Trebuchet MS", system-ui, sans-serif`; c.textAlign = 'center'; const zeilen = [''], max = 170; for (const w of text.split(' ')) { const z = `${zeilen.at(-1)} ${w}`.trim(); if (c.measureText(z).width > max && zeilen.at(-1)) zeilen.push(w); else zeilen[zeilen.length - 1] = z; } const b = Math.max(...zeilen.map(z => c.measureText(z).width)) + 24, h = zeilen.length * 17 + 14, halb = this.W / this.z / 2, X = clamp(x, this.kam.x - halb + b / 2 + 8, this.kam.x + halb - b / 2 - 8), Y = y - h - 8, p = new Path2D(); p.roundRect(X - b / 2, Y, b, h, 13); c.lineJoin = 'round'; c.lineWidth = 7; c.strokeStyle = INK; const spitz = new Path2D(`M${x - 8} ${Y + h - 2} L${x} ${Y + h + 10} L${x + 8} ${Y + h - 2}Z`); c.stroke(spitz); c.stroke(p); c.fillStyle = leise ? '#fff3cf' : '#fff'; c.fill(p); c.fill(spitz); c.fillStyle = INK; zeilen.forEach((z, i) => c.fillText(z, X, Y + 20 + i * 17));
  }
  /** Zeigt am Rand, wo es weitergeht. */
  pfeil(c) { const z = this.zeigeZu; if (!z || this.gesperrt) return; const [x, y] = this.aufBild(...z), r = this.rand || { o: 150, u: 130, s: 34 }; if (x > r.s && x < this.W - r.s && y > r.o - 20 && y < this.H - r.u + 20) return; const mx = this.W / 2, my = (r.o + this.H - r.u) / 2, w = Math.atan2(y - my, x - mx), hx = this.W / 2 - r.s - 6, hy = (this.H - r.u - r.o) / 2 - 10, k = Math.min(hx / Math.abs(Math.cos(w) || 1e-6), hy / Math.abs(Math.sin(w) || 1e-6)), p = Math.sin(this.t * 4) * 4; at(c, mx + Math.cos(w) * (k - 6 + p), my + Math.sin(w) * (k - 6 + p), () => { ink(c, E(0, 0, 21), '#ff8fb0', 4.5); c.rotate(w); ink(c, P('M-7 -10 L11 0 L-7 10 L-3 0Z'), '#fff', 3.5); }); }

  /* ---------- Wirkung ---------- */

  plopp(x, y, i, n = 1) { for (let k = 0; k < Math.min(4, n); k++) this.teile.push({ x, y: y - 30, vx: (k - (n - 1) / 2) * 40 + Math.random() * 20 - 10, vy: -130, r: 8, t: 0, ende: 1, art: 'ware', i }); }
  herzen(x, y, n = 7) { for (let i = 0; i < n; i++) this.teile.push({ x: x + Math.random() * 60 - 30, y: y - 50 - Math.random() * 30, vx: Math.random() * 40 - 20, vy: -40 - Math.random() * 30, r: 8 + Math.random() * 5, t: -i * 0.06, ende: 1.5, art: 'herz' }); }
  feuerwerk(x, y) { for (let i = 0; i < 6; i++) this.teile.push({ x: x + Math.random() * 160 - 80, y, vx: Math.random() * 60 - 30, vy: -260 - Math.random() * 120, t: -i * 0.3, ende: 2, art: 'rakete', f: ['#ff6f91', '#58b9e8', '#ffd23f', '#b48cff', '#7ccf5f'][i % 5] }); }
}
