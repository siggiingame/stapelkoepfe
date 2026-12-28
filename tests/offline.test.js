import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { currentStamp, readStamp } from '../tools/stamp.js';

const text = (path) => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('sw.js kennt den aktuellen Stand (sonst: npm run stamp)', async () => {
  assert.equal(await readStamp(), await currentStamp());
});

test('alles, was die App lädt, ist auch ohne Internet da', async () => {
  const stamp = await readStamp(), needed = new Set();
  const collect = (source, pattern, folder = '') => { for (const [, path] of source.matchAll(pattern)) needed.add(new URL(path, `http://x/${folder}`).pathname.slice(1)); };
  collect(await text('index.html'), /(?:href|src)="([^"]+)"/g);
  collect(await text('css/style.css'), /url\('([^']+)'\)/g, 'css/');
  collect(await text('manifest.webmanifest'), /"src": "([^"]+)"/g);
  for (const name of await readdir(new URL('../js', import.meta.url))) collect(await text(`js/${name}`), /from '([^']+)'/g, 'js/');
  assert.ok(needed.size >= 12, `nur ${needed.size} Dateien gefunden`);
  for (const path of needed) assert.ok(stamp.includes(`'${path}'`), `${path} fehlt in sw.js`);
});
