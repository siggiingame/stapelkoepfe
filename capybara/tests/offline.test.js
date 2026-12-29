import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { readFile, readdir } from 'node:fs/promises';
import { currentStamp, readStamp } from '../tools/stamp.js';

const text = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('sw.js kennt den aktuellen Stand (sonst: npm run stamp)', async () => {
  assert.equal(await readStamp(), await currentStamp());
});

test('alles, was die App lädt, ist auch ohne Internet da', async () => {
  const stamp = await readStamp(), needed = new Set();
  const collect = (source, pattern, folder = '') => { for (const [, path] of source.matchAll(pattern)) if (!path.startsWith('data:')) needed.add(new URL(path, `http://x/${folder}`).pathname.slice(1)); };
  collect(await text('index.html'), /(?:href|src)="([^"]+)"/g);
  collect(await text('css/app.css'), /url\(["']?([^"')]+)["']?\)/g, 'css/');
  collect(await text('manifest.webmanifest'), /"src": "([^"]+)"/g);
  // Nur echte Importe zählen, auch nachgeladene. Beispielcode in Kommentaren nicht.
  for (const name of await readdir(new URL('../js/', import.meta.url), { recursive: true })) if (name.endsWith('.js')) { const source = await text(`js/${name}`); collect(source, /^[ \t]*(?:import|export)\b[^;]*?\bfrom\s*'([^']+)'/gm, `js/${name}`); collect(source, /\bimport\(\s*'([^']+)'\s*\)/g, `js/${name}`); }
  assert.ok(needed.size >= 25, `nur ${needed.size} Dateien gefunden`);
  for (const path of needed) assert.ok(stamp.includes(`'${path}'`), `${path} fehlt in sw.js`);
});

/** Führt einen Service Worker aus und sagt, ob er die Adresse selbst beantwortet. */
function answers(source, scope, url, mode = 'navigate') {
  const on = {}; let taken = false;
  runInNewContext(source, { URL, Request: class {}, fetch: async () => {}, caches: { open: async () => ({ match: async () => null }) }, self: { registration: { scope }, addEventListener: (type, f) => { on[type] = f; } } });
  on.fetch({ request: { method: 'GET', url, mode }, respondWith: () => { taken = true; } });
  return taken;
}

test('Stapelköpfe und Capybande kommen sich offline nicht in die Quere', async t => {
  const own = await text('sw.js'), other = await text('../sw.js').catch(() => null), home = 'https://beispiel.de/stapelkoepfe/';
  assert.equal(answers(own, `${home}capybara/`, `${home}capybara/`), true);
  assert.equal(answers(own, `${home}capybara/`, home), false);
  if (!other) return t.skip('Stapelköpfe liegt nicht daneben');
  assert.equal(answers(other, home, home), true);
  for (const path of ['capybara', 'capybara/', 'capybara/js/app.js']) assert.equal(answers(other, home, home + path), false, `${path} gehört Capybande, siehe NEIGHBOURS in ../sw.js`);
});
