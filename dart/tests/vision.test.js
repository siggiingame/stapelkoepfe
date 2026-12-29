import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findBoard } from '../js/vision/calibrate.js';
import { Detector } from '../js/vision/detect.js';
import { HANDLES, at, fieldAt, inv, spot } from '../js/vision/board.js';
import { dart, random, render, view } from './scene.js';

const empty = cam => { const im = render(cam, [], { noise: 0 }), f = new Float32Array(cam.w * cam.h * 3); for (let i = 0; i < cam.w * cam.h; i++) for (let c = 0; c < 3; c++) f[i * 3 + c] = im.data[i * 4 + c]; return f; };
const arm = (im, dx = 0) => { for (let y = im.height * 0.35 | 0; y < im.height; y++) for (let x = im.width * 0.62 + dx | 0; x < im.width * 0.78 + dx; x++) im.data.set([205, 150, 120], (y * im.width + x) * 4); return im; };
const look = (det, make, n = 5) => { const ev = []; for (let i = 0; i < n; i++) ev.push(...det.push(make(i).data).events); return ev; };

test('Felder', () => {
  assert.deepEqual(fieldAt(0, 0), { n: 25, m: 2 }); assert.deepEqual(fieldAt(0, -12), { n: 25, m: 1 }); assert.deepEqual(fieldAt(0, -175), { n: 0, m: 0 });
  for (let n = 1; n <= 20; n++) for (const m of [1, 2, 3]) assert.deepEqual(fieldAt(...spot(n, m)), { n, m });
});

for (const [name, pos] of [['von links', [-700, 150, 850]], ['von rechts unten', [500, 450, 900]]]) test(`Scheibe und Pfeile, Kamera ${name}`, () => {
  const cam = view({ pos, w: 960, h: 720, zoom: 1.25, roll: 0.04 }), background = empty(cam), rnd = random(23), cal = findBoard(render(cam, [], { background })); assert.ok(cal?.quality > 0.85);
  for (const p of HANDLES) { const q = at(inv(cam.H), ...at(cal.H, ...p)); assert.ok(Math.hypot(q[0] - p[0], q[1] - p[1]) < 2.5, 'Lage auf 2,5 mm genau'); }
  const det = new Detector(cal.H, cam.w, cam.h), quiet = i => render(cam, [], { background, seed: i + 3 }); look(det, quiet);
  let good = 0;
  for (let v = 0; v < 3; v++) {
    const D = [];
    for (let k = 0; k < 3; k++) { const a = rnd() * 6.28, r = rnd() * 165, x = Math.sin(a) * r, y = -Math.cos(a) * r; D.push(dart(x, y, [rnd() * 0.3 - 0.15, rnd() * 0.3])); const [e] = look(det, i => render(cam, D, { background, seed: v * 50 + k * 9 + i, light: v === 1 ? [0, 0.5] : null }), 7); if (e?.type === 'dart' && Math.hypot(e.x - x, e.y - y) < 5) good++; }
    // Der Arm steht still im Bild, während die Pfeile schon weg sind.
    const ev = [...look(det, i => arm(quiet(i))), ...look(det, quiet)]; assert.deepEqual(ev.map(e => e.type).filter(t => t !== 'fell'), ['takeout'], 'Ziehen genau einmal gemeldet');
  }
  assert.ok(good >= 8, `${good} von 9 Pfeilen`);
});

test('ohne Scheibe wird nichts erfunden', () => {
  const rnd = random(4), w = 480, h = 360, data = new Uint8ClampedArray(w * h * 4).map(() => rnd() * 255); assert.equal(findBoard({ data, width: w, height: h }), null);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) data.set(Math.hypot(x - 240, y - 180) < 100 ? [190, 30, 30, 255] : [200, 200, 200, 255], (y * w + x) * 4); assert.equal(findBoard({ data, width: w, height: h }), null);
});
