// Erkennt Pfeile durch Vergleich: Bild vor dem Wurf gegen Bild nach dem Wurf.
// Bekommt fertige Bildausschnitte und weiß nichts von Kamera oder Spiel.

import { R, at, camera, fieldAt, inv, wireGap } from './board.js';

const STABLE = 3;            // so viele ruhige Bilder, bevor ausgewertet wird
const CLIP = 255 * 3;

export class Detector {
  /** H: Millimeter → Bildpunkte dieses Ausschnitts. cam: Standort der Kamera, siehe camera(). */
  constructor(H, width, height, cam = camera(H, width, height)) {
    Object.assign(this, { H, Hi: inv(H), w: width, h: height, n: width * height });
    const [ax, ay] = at(H, -100, 0), [bx, by] = at(H, 100, 0), [cx, cy] = at(H, 0, -100), [dx, dy] = at(H, 0, 100);
    this.ppm = Math.sqrt(Math.hypot(ax - bx, ay - by) * Math.hypot(cx - dx, cy - dy)) / 200;
    this.cam = cam;
    this.prev = null; this.sum = new Float32Array(this.n * 3); this.count = 0;
    this.base = null; this.empty = null; this.darts = []; this.hold = false; this.noise = 4; this.quiet = 0; this.odd = 0;
  }

  /** Der jetzige Anblick gilt als leere Scheibe. */
  reset() { this.base = this.empty = null; this.darts = []; this.sum.fill(0); this.count = 0; this.odd = 0; }

  /**
   * Nimmt ein Kamerabild (RGBA) und liefert {state, events}.
   * state: 'start' | 'motion' | 'ready' | 'wait'; events: dart, takeout, fell, moved.
   */
  push(px) {
    const { n, sum } = this, events = [];
    const moving = this.motion(px);
    this.prev ??= new Uint8ClampedArray(px.length); this.prev.set(px);
    if (moving) { if (this.count) sum.fill(0); this.count = 0; this.quiet = 0; return { state: 'motion', events }; }
    for (let i = 0; i < n; i++) { const k = i * 3, q = i * 4; sum[k] += px[q]; sum[k + 1] += px[q + 1]; sum[k + 2] += px[q + 2]; }
    this.count++; this.quiet++;
    if (this.count < STABLE) return { state: this.base ? 'ready' : 'start', events };
    const f = 1 / this.count, avg = sum.map(v => v * f);
    if (!this.base) { this.base = avg; this.empty = avg; sum.fill(0); this.count = 0; return { state: 'ready', events }; }
    if (this.count === STABLE || this.count === 6 || this.count >= 10) { this.look(avg, events); if (this.count >= 10) { sum.fill(0); this.count = 0; } }
    return { state: this.hold || this.odd ? 'wait' : 'ready', events };
  }

  motion(px) {
    const { prev, w, h } = this; if (!prev) return true;
    let many = 0, all = 0, small = 0;
    for (let y = 1; y < h; y += 2) for (let x = 1; x < w; x += 2) {
      const i = (y * w + x) * 4, d = Math.abs(px[i] - prev[i]) + Math.abs(px[i + 1] - prev[i + 1]) + Math.abs(px[i + 2] - prev[i + 2]);
      all++; if (d < 60) small += d; if (d > 25 + this.noise * 3) many++;
    }
    this.noise = this.noise * 0.9 + 0.1 * (small / all);
    return many / all > 0.0008;
  }

  /** Unterschied je Bildpunkt, bereinigt um Helligkeitsschwankung. shade = 1, wo es nach reinem Schatten aussieht. */
  compare(avg, base) {
    const { n } = this, gain = [1, 1, 1];
    for (let c = 0; c < 3; c++) { const v = []; for (let i = 7; i < n; i += 37) { const b = base[i * 3 + c]; if (b > 24 && b < 245) v.push(avg[i * 3 + c] / b); } v.sort((a, b) => a - b); if (v.length > 50) gain[c] = Math.min(1.4, Math.max(0.7, v[v.length >> 1])); }
    const raw = new Float32Array(n), shade = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const k = i * 3, a0 = avg[k], a1 = avg[k + 1], a2 = avg[k + 2], b0 = base[k] * gain[0], b1 = base[k + 1] * gain[1], b2 = base[k + 2] * gain[2];
      const d = Math.min(CLIP, Math.abs(a0 - b0) + Math.abs(a1 - b1) + Math.abs(a2 - b2)); raw[i] = d;
      const sb = b0 + b1 + b2, s = (a0 + a1 + a2) / (sb + 1);
      if (d > 12 && s < 0.98) {
        // Schatten macht alle Farben gleichmäßig dunkler. Auf schwarzem Feld zählt „dunkler“ nie als Pfeil.
        const off = Math.abs(a0 - b0 * s) + Math.abs(a1 - b1 * s) + Math.abs(a2 - b2 * s);
        if (sb <= 120 ? a0 <= b0 + 2 && a1 <= b1 + 2 && a2 <= b2 + 2 : s > 0.36 && off < 8 + 0.022 * sb) shade[i] = 1;
      }
    }
    return { raw, shade };
  }

  look(avg, events) {
    const { raw, shade } = this.compare(avg, this.base), thr = Math.max(34, this.noise * 3), { w, h, n } = this;
    const on = new Uint8Array(n); let big = 0;
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x; if (raw[i] < thr) continue;
      let near = 0; for (const o of [-w - 1, -w, -w + 1, -1, 1, w - 1, w, w + 1]) if (raw[i + o] >= thr) near++;
      if (near >= 3) { big++; if (!shade[i]) on[i] = 1; }
    }
    if (this.darts.length && this.pulled(avg, events)) return;
    const least = 60 * this.ppm ** 2;
    if (big < least) { if (this.base === this.empty) this.odd = 0; if (this.quiet > 6) this.absorb(avg, raw, thr); return; }
    // Sieht es wieder aus wie die leere Scheibe, ist nichts Neues da, sondern etwas verschwunden: ein Arm oder ein
    // Pfeil, der unbemerkt steckte.
    if (this.base !== this.empty) {
      const { raw: rest } = this.compare(avg, this.empty); let was = 0, all = 0, differ = 0;
      for (let i = 0; i < n; i++) { if (rest[i] >= thr) differ++; if (on[i]) { all++; if (rest[i] < thr) was++; } }
      if (differ < least || was > all * 0.72) { this.base = this.darts.length ? avg : this.empty; this.odd = 0; return; }
    }
    if (big > n * 0.16) { this.odd++; if (this.odd >= 5) { this.odd = 0; events.push({ type: 'moved' }); } return; }
    if (this.hold) return;
    const dart = this.shape(on, raw, shade, thr, least);
    if (!dart) { if (++this.odd === 4) this.base = avg; if (this.odd >= 14 && !this.darts.length) { this.odd = 0; this.base = this.empty = avg; } return; }
    this.odd = 0;
    this.darts.push(dart); this.base = avg;
    events.push({ type: 'dart', ...dart });
  }

  /** Sind die Stellen, an denen Pfeile steckten, wieder wie bei leerer Scheibe? */
  pulled(avg, events) {
    const { raw } = this.compare(avg, this.empty), limit = Math.max(40, this.noise * 3.5);
    let gone = 0;
    for (const d of this.darts) { if (d.gone) { gone++; continue; } let same = 0; for (const i of d.px) if (raw[i] < limit) same++; if (same > d.px.length * 0.72) { d.now = true; gone++; } }
    const fresh = this.darts.some(d => d.now);
    if (gone === this.darts.length) { this.darts = []; this.odd = 0;
      // Ist der Arm noch im Bild, bleibt das alte Bild der leeren Scheibe gültig.
      let differ = 0; for (let i = 0; i < raw.length; i++) if (raw[i] >= limit) differ++; if (differ < 60 * this.ppm ** 2) this.empty = avg; this.base = this.empty; events.push({ type: 'takeout' }); return true; }
    if (fresh) { for (const d of this.darts) if (d.now) { d.gone = true; delete d.now; } this.base = avg; events.push({ type: 'fell', left: this.darts.length - gone }); return true; }
    return false;
  }

  /** Gleicht langsame Lichtänderungen aus, ohne etwas Neues zu verschlucken. */
  absorb(avg, raw, thr) {
    const same = this.base === this.empty, base = this.base.slice();
    for (let i = 0; i < this.n; i++) if (raw[i] < thr) for (let c = 0; c < 3; c++) base[i * 3 + c] += (avg[i * 3 + c] - base[i * 3 + c]) * 0.25;
    this.base = base; if (same) this.empty = base;
  }

  /** Sucht in den veränderten Punkten die Achse eines Pfeils und darauf die Spitze. */
  shape(on, raw, shade, thr, least) {
    const { w, h, ppm } = this;
    const groups = this.groups(on, Math.max(2, Math.round(6 * ppm))), main = groups[0];
    if (!main || main.length < least * 0.5) return null;
    // Ein schwarzer Schaft ist vor schwarzem Feld unsichtbar, der Pfeil zerfällt dann in Stücke.
    // Deshalb sucht die Gerade in allen Stücken der Umgebung und nimmt auf, was auf ihr liegt.
    const c = this.pca(main), reach = 150 * ppm, near = main.slice();
    for (const g of groups.slice(1)) if (g.length > 5 * ppm * ppm) { const q = this.pca(g); if (Math.hypot(q.x - c.x, q.y - c.y) < reach) near.push(...g); }
    const [bx0, by0] = at(this.Hi, c.x, c.y), out = [bx0 - this.cam.foot[0], by0 - this.cam.foot[1]], ol = Math.hypot(...out) || 1;
    const [ox, oy] = at(this.H, bx0 + out[0] / ol * 20, by0 + out[1] / ol * 20), oo = Math.hypot(ox - c.x, oy - c.y) || 1, slant = Math.min(1, ol / this.cam.dist * 2);
    const lean = [(ox - c.x) / oo, (oy - c.y) / oo, 0.35 * slant];
    let line = this.axis(near, 4 * ppm, lean); if (!line) return null;
    const all = main.slice();
    for (const g of groups.slice(1)) {
      let far = 0, off = 0; for (const i of g) { const x = i % w - line.x, y = (i / w | 0) - line.y; off += Math.abs(-x * line.dy + y * line.dx); far += x * line.dx + y * line.dy; }
      off /= g.length; far /= g.length;
      if (g.length > 4 * ppm * ppm && off < 9 * ppm && far > line.t0 - 60 * ppm && far < line.t1 + 60 * ppm) all.push(...g);
    }
    line = this.axis(all, 4 * ppm, lean); if (!line) return null;
    // Eine Hand oder ein Arm ragt breit vom Bildrand herein.
    let edge = 0; for (const i of all) { const x = i % w, y = i / w | 0; if (x < 3 || y < 3 || x > w - 4 || y > h - 4) edge++; }
    if (edge > 22 * ppm) return null;
    const long = (line.t1 - line.t0) / ppm; if (long > 330 || long < 12) return null;

    // Welches Ende ist die Spitze? Der Flight ist breit, und die Spitze liegt näher am Lotpunkt der Kamera.
    const mid = (line.t0 + line.t1) / 2, half = (line.t1 - line.t0) / 2; let wide = 0, sum = 0;
    for (const i of all) { const x = i % w - line.x, y = (i / w | 0) - line.y, off = Math.abs(-x * line.dy + y * line.dx); if (off > 5 * ppm ) { wide += (x * line.dx + y * line.dy - mid) / half; sum++; } }
    const shape = sum > 12 ? wide / sum : 0;
    const [mx, my] = at(this.Hi, line.x + line.dx * mid, line.y + line.dy * mid), away = [mx - this.cam.foot[0], my - this.cam.foot[1]], al = Math.hypot(...away) || 1;
    const [ax, ay] = at(this.Hi, line.x + line.dx * line.t0, line.y + line.dy * line.t0), [bx, by] = at(this.Hi, line.x + line.dx * line.t1, line.y + line.dy * line.t1), dl = Math.hypot(bx - ax, by - ay) || 1;
    const lens = ((bx - ax) * away[0] + (by - ay) * away[1]) / dl / al, trust = Math.min(1.2, al / this.cam.dist * 2);
    const tail = shape * 1.6 + lens * trust;   // > 0: der Flight liegt bei t1
    const s = tail > 0 ? -1 : 1, end = s < 0 ? line.t0 : line.t1;

    // Die vordere Hälfte bestimmt die Richtung genauer als der ganze Pfeil mit Flight.
    const front = all.filter(i => { const x = i % w - line.x, y = (i / w | 0) - line.y, t = x * line.dx + y * line.dy, o = Math.abs(-x * line.dy + y * line.dx); return (t - end) * -s < half * 0.9 && o < 5 * ppm; });
    const fine = front.length > 15 ? this.pca(front) : line;
    let { dx, dy } = fine; if (dx * line.dx + dy * line.dy < 0) { dx = -dx; dy = -dy; } dx *= s; dy *= s;
    if (dx * line.dx * s + dy * line.dy * s < 0.94) { dx = line.dx * s; dy = line.dy * s; fine.x = line.x; fine.y = line.y; }
    // An der Achse entlang nach vorn tasten, bis kein Unterschied mehr da ist.
    const start = (line.x + line.dx * end - fine.x) * dx + (line.y + line.dy * end - fine.y) * dy;
    const strength = t => { let best = 0; for (let o = -1.5; o <= 1.5; o += 0.5) { const x = Math.round(fine.x + dx * t - dy * o), y = Math.round(fine.y + dy * t + dx * o); if (x >= 0 && y >= 0 && x < w && y < h) best = Math.max(best, shade[y * w + x] ? 0 : raw[y * w + x]); } return best; };
    let t = start - 10 * ppm, tip = null, gap = 0; const step = 0.5, limit = start + 14 * ppm;
    for (; t < limit; t += step) { if (strength(t) > thr * 0.62) { tip = t; gap = 0; } else if (tip !== null && (gap += step) > Math.max(2, 2.5 * ppm)) break; }
    if (tip === null) tip = start;
    const px = fine.x + dx * tip, py = fine.y + dy * tip, [x, y] = at(this.Hi, px, py);
    const field = fieldAt(x, y), clear = Math.min(1, Math.abs(tail)), gapmm = wireGap(x, y);
    return { x, y, ...field, tip: [px, py], tail: [px - dx * (line.t1 - line.t0), py - dy * (line.t1 - line.t0)], sure: clear > 0.25 && gapmm > 1.6, gap: gapmm, px: all };
  }

  /** Flächen, die höchstens `gap` Bildpunkte auseinanderliegen, größte zuerst. */
  groups(on, gap) {
    const { w, h } = this, cell = Math.max(2, gap), cw = Math.ceil(w / cell), ch = Math.ceil(h / cell), cells = new Map();
    for (let i = 0; i < on.length; i++) if (on[i]) { const c = ((i / w | 0) / cell | 0) * cw + ((i % w) / cell | 0); if (!cells.has(c)) cells.set(c, []); cells.get(c).push(i); }
    for (const [c, l] of cells) if (l.length < 2) cells.delete(c);
    const out = [];
    for (const start of [...cells.keys()]) {
      if (!cells.has(start)) continue;
      const px = [], stack = [start]; px.push(...cells.get(start)); cells.delete(start);
      while (stack.length) { const c = stack.pop(), cx = c % cw, cy = c / cw | 0; for (let y = Math.max(0, cy - 1); y <= Math.min(ch - 1, cy + 1); y++) for (let x = Math.max(0, cx - 1); x <= Math.min(cw - 1, cx + 1); x++) { const k = y * cw + x; if (cells.has(k)) { px.push(...cells.get(k)); cells.delete(k); stack.push(k); } } }
      out.push(px);
    }
    return out.sort((a, b) => b.length - a.length);
  }

  pca(px) {
    const { w } = this; let mx = 0, my = 0; for (const i of px) { mx += i % w; my += i / w | 0; } mx /= px.length; my /= px.length;
    let a = 0, b = 0, c = 0; for (const i of px) { const x = i % w - mx, y = (i / w | 0) - my; a += x * x; b += x * y; c += y * y; }
    const th = 0.5 * Math.atan2(2 * b, a - c); return { x: mx, y: my, dx: Math.cos(th), dy: Math.sin(th) };
  }

  /** Gerade mit den meisten Punkten im Streifen, danach nachgeführt. lean: Richtung, in die ein Pfeil im Bild kippt, mit Gewicht. */
  axis(px, band, lean) {
    const { w, ppm } = this, pick = px.length > 700 ? px.filter((_, i) => i % Math.ceil(px.length / 700) === 0) : px; if (pick.length < 10) return null;
    let best = null, seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 220; k++) {
      const p = pick[rnd() * pick.length | 0], q = pick[rnd() * pick.length | 0], x = p % w, y = p / w | 0; let dx = q % w - x, dy = (q / w | 0) - y; const l = Math.hypot(dx, dy); if (l < 10 * ppm) continue; dx /= l; dy /= l;
      const ts = []; for (const i of pick) { const u = i % w - x, v = (i / w | 0) - y; if (Math.abs(-u * dy + v * dx) < band * 0.75) ts.push(u * dx + v * dy); }
      if (ts.length < 5) continue; let lo = Infinity, hi = -Infinity; for (const t of ts) { if (t < lo) lo = t; if (t > hi) hi = t; }
      const score = ts.length / pick.length + 0.5 * Math.min(1, (hi - lo) / (170 * ppm)) + lean[2] * Math.abs(dx * lean[0] + dy * lean[1]); if (!best || score > best.score) best = { score, x, y, dx, dy };
    }
    let L = best ?? this.pca(px);
    for (let k = 0; k < 3; k++) { const close = px.filter(i => Math.abs(-(i % w - L.x) * L.dy + ((i / w | 0) - L.y) * L.dx) < band); if (close.length < 8) break; const N = this.pca(close); if (Math.abs(N.dx * L.dx + N.dy * L.dy) < 0.9) break; L = N; }
    const ts = px.filter(i => Math.abs(-(i % w - L.x) * L.dy + ((i / w | 0) - L.y) * L.dx) < band).map(i => (i % w - L.x) * L.dx + ((i / w | 0) - L.y) * L.dy).sort((a, b) => a - b); if (ts.length < 8) return null;
    // Vereinzelte Punkte weit draußen verlängern den Pfeil nicht.
    let a = 0, b = ts.length - 1; const gap = 55 * ppm, m = ts.length >> 1;
    for (let i = m; i > 0; i--) if (ts[i] - ts[i - 1] > gap) { a = i; break; }
    for (let i = m; i < ts.length - 1; i++) if (ts[i + 1] - ts[i] > gap) { b = i; break; }
    return { ...L, t0: ts[a], t1: ts[b] };
  }
}
export { R };
