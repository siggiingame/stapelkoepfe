// Holt die Spielregeln und die Münztabelle aus der App nach src/mp/. Beide Seiten müssen mit genau denselben Regeln rechnen.
//
//   node tools/kopie.js             kopiert
//   node tools/kopie.js --pruefen   vergleicht nur und endet mit 1, wenn etwas nicht gleich ist
//
// In src/mp/ wird nie etwas von Hand geändert. Wo der Server allein liegt, ohne die App daneben, ist die Kopie schon dabei.

import { existsSync } from 'node:fs';
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const APP = new URL('../../js/', import.meta.url), HERE = new URL('../src/mp/', import.meta.url);
/** Liegt die App daneben? */
export const near = existsSync(new URL('mp/table.js', APP));

const list = async url => (await readdir(url).catch(() => [])).filter(n => n.endsWith('.js')).sort();
/** Datei im Server und die Datei der App, aus der sie kommt. */
const pairs = async () => [...['rng', 'sha', 'rules', 'table'].map(n => [`${n}.js`, `mp/${n}.js`]), ['rewards.js', 'rewards.js'], ...(await list(new URL('mp/regeln/', APP))).map(n => [`regeln/${n}`, `mp/regeln/${n}`])];

/** Was im Server fehlt, anders ist oder übrig blieb. */
export async function differences() {
  const all = await pairs(), names = all.map(([to]) => to), there = [...await list(HERE), ...(await list(new URL('regeln/', HERE))).map(n => `regeln/${n}`)], out = there.filter(n => !names.includes(n)).map(n => `${n} gibt es in der App nicht mehr`);
  for (const [to, from] of all) { const a = await readFile(new URL(from, APP)), b = await readFile(new URL(to, HERE)).catch(() => null); if (!b) out.push(`${to} fehlt`); else if (!a.equals(b)) out.push(`${to} ist anders als js/${from}`); }
  return out;
}
export async function copy() {
  const all = await pairs(); await rm(HERE, { recursive: true, force: true }); await mkdir(new URL('regeln/', HERE), { recursive: true });
  for (const [to, from] of all) await writeFile(new URL(to, HERE), await readFile(new URL(from, APP))); return all.length;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!near) console.log('Die App liegt nicht daneben. Es gibt nichts zu tun.');
  else if (process.argv.includes('--pruefen')) { const no = await differences(); console.log(no.length ? no.join('\n') : 'Alles gleich.'); process.exitCode = no.length ? 1 : 0; }
  else console.log(`${await copy()} Dateien kopiert.`);
}
