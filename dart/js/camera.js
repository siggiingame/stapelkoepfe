// Kamera: Bild holen, Scheibe suchen, Pfeile melden.

import { HANDLES, at, camera, fromPoints, scaled } from './vision/board.js';
import { rotate } from './vision/calibrate.js';

const PAUSE = 90, ROI = 800;

export class Camera {
  /** on: { state(name), dart(d), takeout(), fell(), calib(info), trouble(text) } */
  constructor(on, saved) {
    this.on = on; this.saved = saved; this.video = null; this.stream = null; this.running = false; this.H = null; this.mode = 'off'; this.marks = []; this.busy = false; this.ask = 0; this.last = null; this.holding = false;
    this.shot = document.createElement('canvas'); this.ctx = this.shot.getContext('2d', { willReadFrequently: true });
  }
  get size() { return [this.video?.videoWidth || 0, this.video?.videoHeight || 0]; }
  get angle() { return this.H ? camera(this.H, ...this.size).angle : 0; }

  async start() {
    if (this.running || this.starting) return; this.starting = true;
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error(), { name: 'NoCamera' });
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 } } });
      const v = this.video ??= Object.assign(document.createElement('video'), { muted: true, playsInline: true, className: 'eye' });
      v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); if (!v.isConnected) document.body.append(v);
      v.srcObject = this.stream; await v.play();
      if (!v.videoWidth) await new Promise(ok => { v.onloadedmetadata = ok; });
      this.stream.getVideoTracks()[0].onended = () => { this.stop(); this.on.trouble('Die Kamera wurde unterbrochen.'); };
      if (!this.worker) { this.worker = new Worker(new URL('./vision/worker.js', import.meta.url), { type: 'module' }); this.worker.onmessage = e => this.heard(e.data); this.worker.onerror = () => { this.busy = false; this.on.trouble('Die Erkennung ist abgestürzt. Bitte die App neu öffnen.'); }; }
      this.busy = false; this.running = true; const [w, h] = this.size; this.dims = `${w}x${h}`;
      if (this.saved?.dims === this.dims) { this.H = this.saved.H; this.check = true; this.seek(); } else this.seek();
      this.loop();
    } catch (e) {
      this.stop();
      this.on.trouble(e.name === 'NotAllowedError' ? 'Die Kamera ist nicht erlaubt. Erlaube sie in den Einstellungen unter Safari › Kamera und öffne die App neu.' : e.name === 'NotReadableError' ? 'Die Kamera wird gerade von einer anderen App benutzt.' : 'Hier ist keine Kamera verfügbar.');
    } finally { this.starting = false; }
  }
  stop() { this.running = false; clearTimeout(this.timer); this.stream?.getTracks().forEach(t => { t.onended = null; t.stop(); }); this.stream = null; if (this.video) this.video.srcObject = null; this.mode = 'off'; this.on.state('off'); }

  /** Scheibe neu suchen. */
  seek() { this.mode = 'seek'; this.last = null; this.tries = 0; this.marks = []; this.on.state('seek'); }
  /** Lage übernehmen und mit dem Zählen beginnen. */
  accept(H, quality = null) {
    // Stand nur jemand davor und die Scheibe hängt wie vorher, laufen Zählung und steckende Pfeile einfach weiter.
    if (this.blocked && this.good && this.near(H, this.good)) { this.blocked = false; this.H = this.good; this.mode = 'watch'; this.marks = this.kept; this.on.state('ready'); return; }
    this.blocked = false; this.good = H;
    this.H = H; this.quality = quality; this.mode = 'watch'; this.saved = { H, dims: this.dims }; this.marks = [];
    const [w, h] = this.size, out = []; const cam = camera(H, w, h), lift = 150 / cam.dist;
    // Ausschnitt so groß, dass auch die Flights hineinpassen, die zur Kamera hin herausragen.
    for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12, x = Math.sin(a) * 195, y = Math.cos(a) * 195; out.push(at(H, x, y), at(H, x + (x - cam.foot[0]) * lift * 1.15, y + (y - cam.foot[1]) * lift * 1.15)); }
    const x0 = Math.max(0, Math.floor(Math.min(...out.map(p => p[0])) - 12)), y0 = Math.max(0, Math.floor(Math.min(...out.map(p => p[1])) - 12)), x1 = Math.min(w, Math.max(...out.map(p => p[0])) + 12), y1 = Math.min(h, Math.max(...out.map(p => p[1])) + 12);
    const s = Math.min(1, ROI / Math.max(x1 - x0, y1 - y0)); this.roi = { x0, y0, s, w: Math.floor((x1 - x0) * s), h: Math.floor((y1 - y0) * s) };
    if (!(this.roi.w > 40 && this.roi.h > 40)) { this.seek(); return; }
    this.worker.postMessage({ type: 'set', H: scaled(H, s, -x0 * s, -y0 * s), w: this.roi.w, h: this.roi.h, cam }); this.hold(this.holding); this.on.state('start'); this.on.calib(this.saved);
  }
  /** Liegen zwei Lagen praktisch gleich? */
  near(A, B) { const a = HANDLES.map(p => at(A, ...p)), b = HANDLES.map(p => at(B, ...p)), size = Math.hypot(a[0][0] - a[2][0], a[0][1] - a[2][1]); return a.every((p, i) => Math.hypot(p[0] - b[i][0], p[1] - b[i][1]) < size * 0.012); }
  hold(on) { this.holding = on; this.worker?.postMessage({ type: 'hold', on }); }
  /** So wie es jetzt aussieht, ist die Scheibe leer. */
  empty() { this.marks = []; this.worker?.postMessage({ type: 'reset' }); }
  turn(k) { if (this.H) this.accept(rotate(this.H, k)); }
  handles() { const [w, h] = this.size, s = Math.min(w, h) * 0.32 / 170; return HANDLES.map(p => this.H ? at(this.H, ...p) : [w / 2 + p[0] * s, h / 2 + p[1] * s]); }
  /** Vier von Hand gesetzte Ecken. */
  byHand(points) { const H = fromPoints(HANDLES, points); if (H) { this.H = H; } return H; }

  loop() {
    if (!this.running) return; this.timer = setTimeout(() => this.loop(), PAUSE);
    const [w, h] = this.size; if (this.busy || !w || document.hidden) return;
    if (`${w}x${h}` !== this.dims) { this.dims = `${w}x${h}`; this.H = null; this.seek(); }
    if (this.mode === 'seek') { const s = Math.min(1, 960 / Math.max(w, h)); this.send('find', 0, 0, w, h, Math.round(w * s), Math.round(h * s)); this.ask = s; }
    else if (this.mode === 'watch') { const r = this.roi; this.send('frame', r.x0, r.y0, r.w / r.s, r.h / r.s, r.w, r.h); }
  }
  send(type, x, y, w, h, tw, th) {
    if (this.shot.width !== tw || this.shot.height !== th) { this.shot.width = tw; this.shot.height = th; }
    this.ctx.drawImage(this.video, x, y, w, h, 0, 0, tw, th); const px = this.ctx.getImageData(0, 0, tw, th).data.buffer; this.busy = true; this.worker.postMessage({ type, px, w: tw, h: th }, [px]);
  }
  heard(m) {
    this.busy = false; if (!this.running) return;
    if (m.type === 'found') {
      if (this.mode !== 'seek') return;
      if (!m.r) { this.last = null; this.tries++;
        // Die gespeicherte Lage gilt weiter, wenn die Scheibe gerade verdeckt ist.
        if (this.check && this.H && this.tries > 6) { this.check = false; this.accept(this.H); } else this.on.state('seek'); return; }
      const H = scaled(m.r.H, 1 / this.ask), same = this.last && this.near(H, this.last); this.last = H; this.quality = m.r.quality;
      if (same) { this.check = false; this.accept(H, m.r.quality); } else { this.H = H; this.on.state('seek'); }
      return;
    }
    if (m.type !== 'state' || this.mode !== 'watch') return;
    for (const e of m.events) {
      if (e.type === 'dart') { this.marks.push([e.x, e.y]); this.on.dart(e); }
      else if (e.type === 'takeout') { this.marks = []; this.on.takeout(); }
      else if (e.type === 'fell') this.on.fell(e.left);
      else if (e.type === 'moved') { const now = Date.now(), kept = this.marks; this.blocked = !(now - this.movedAt < 15000); this.movedAt = now; this.check = true; this.seek(); this.kept = kept; return; }
    }
    this.on.state(m.state);
  }

  /** Zeichnet das Kamerabild mit Drahtnetz auf eine Leinwand. zoom: nur die Scheibe zeigen. */
  paint(canvas, { zoom = false, net = true } = {}) {
    const [w, h] = this.size, r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), cw = Math.round(r.width * d), ch = Math.round(r.height * d); if (!w || !cw || !ch) return null;
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    const g = canvas.getContext('2d'); let x = 0, y = 0, bw = w, bh = h;
    if (zoom && this.mode === 'watch') { x = this.roi.x0; y = this.roi.y0; bw = this.roi.w / this.roi.s; bh = this.roi.h / this.roi.s; }
    const s = zoom ? Math.max(cw / bw, ch / bh) : Math.min(cw / bw, ch / bh), ox = (cw - bw * s) / 2 - x * s, oy = (ch - bh * s) / 2 - y * s;
    g.fillStyle = '#000'; g.fillRect(0, 0, cw, ch); g.drawImage(this.video, ox, oy, w * s, h * s);
    if (net && this.H) {
      const P = (a, b) => { const q = at(this.H, a, b); return [q[0] * s + ox, q[1] * s + oy]; };
      g.strokeStyle = this.mode === 'watch' ? 'rgba(120,255,170,.85)' : 'rgba(255,220,120,.85)'; g.lineWidth = 1.2 * d; g.beginPath();
      for (const q of [15.9, 99, 107, 162, 170]) for (let i = 0; i <= 60; i++) { const a = i * Math.PI / 30, p = P(Math.sin(a) * q, -Math.cos(a) * q); if (i) g.lineTo(...p); else g.moveTo(...p); }
      for (let i = 0; i < 20; i++) { const a = (i + 0.5) * Math.PI / 10; g.moveTo(...P(Math.sin(a) * 15.9, -Math.cos(a) * 15.9)); g.lineTo(...P(Math.sin(a) * 170, -Math.cos(a) * 170)); } g.stroke();
      const [tx, ty] = P(0, -190); g.fillStyle = '#fff'; g.font = `700 ${15 * d}px Barlow, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('20', tx, ty);
      for (const [mx, my] of this.marks) { const p = P(mx, my); g.beginPath(); g.arc(...p, 6 * d, 0, 7); g.fillStyle = '#ff3b30'; g.fill(); g.lineWidth = 2 * d; g.strokeStyle = '#fff'; g.stroke(); }
    }
    return { s: s / d, ox: ox / d, oy: oy / d };
  }
}
