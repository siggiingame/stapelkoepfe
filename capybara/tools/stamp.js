// Trägt alle Dateien der App mit Prüfsumme in sw.js ein. Aufruf: npm run stamp

import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const ROOT = new URL('../', import.meta.url);
const FOLDERS = { audio: '.mp3', css: '.css', fonts: '.woff2', icons: '.png', js: '.js' };
const BLOCK = /\/\* stamp \*\/[^]*?(?=\n\nconst PREFIX)/;

const hash = data => createHash('sha256').update(data).digest('base64');

/** Die Einträge, die zu den Dateien auf der Festplatte passen. */
export async function currentStamp() {
  const paths = ['index.html', 'manifest.webmanifest'];
  for (const [folder, ending] of Object.entries(FOLDERS)) {
    const names = await readdir(new URL(`${folder}/`, ROOT), { recursive: true });
    paths.push(...names.filter(n => n.endsWith(ending)).sort().map(n => `${folder}/${n.replaceAll('\\', '/')}`));
  }
  const entries = await Promise.all(paths.map(async p => [p === 'index.html' ? './' : p, `sha256-${hash(await readFile(new URL(p, ROOT)))}`]));
  const version = hash(JSON.stringify(entries)).replace(/\W/g, '').slice(0, 10);
  return `/* stamp */\nconst VERSION = '${version}';\nconst FILES = {\n${entries.map(([p, sum]) => `  '${p}': '${sum}',`).join('\n')}\n};`;
}

export const readStamp = async () => (await readFile(new URL('sw.js', ROOT), 'utf8')).match(BLOCK)[0];

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = new URL('sw.js', ROOT), stamp = await currentStamp();
  await writeFile(file, (await readFile(file, 'utf8')).replace(BLOCK, () => stamp));
  console.log(stamp.split('\n')[1]);
}
