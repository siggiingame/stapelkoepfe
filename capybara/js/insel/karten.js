// Alle Karten der Insel. Ohne Oberfläche: liefert nur, welcher Boden wo liegt und was darauf steht.
// Alles wird aus festen Zahlen berechnet, deshalb sieht die Insel auf jedem Gerät gleich aus.

export const FELD = 50;
export const B = { meer: 0, gras: 1, sand: 2, weg: 3, fels: 4, holz: 5, platz: 6, wald: 7, blumen: 8, acker: 9, wasser: 10, warm: 11, hoehle: 12, grund: 13, schnee: 14, diele: 15, wand: 16, hecke: 17 };
const ZU = new Set([B.meer, B.wasser, B.warm, B.wand, B.hecke]);

/** Die Bereiche der Hauptinsel: Name, Mitte und Größe in Feldern. */
export const ORTE = {
  strand: ['Sandstrand', 48, 69, 8], dorf: ['Dorfplatz', 48, 45, 7], zuhause: ['Euer Zuhause', 38, 51, 5], herzbaum: ['Herzbaum', 48, 33, 6],
  steg: ['Angelsteg', 34, 69, 4], see: ['Kleiner See', 26, 60, 6], wald: ['Vergessener Wald', 20, 45, 8], wasserfall: ['Wasserfall', 14, 32, 5],
  hof: ['Bauernhof', 69, 53, 7], restaurant: ['Restaurant', 57, 56, 5], hafen: ['Hafen', 64, 69, 5], garten: ['Blumengarten', 61, 35, 5],
  fest: ['Festplatz', 76, 40, 6], markt: ['Marktplatz', 60, 46, 5], baumhaus: ['Baumhausgebiet', 12, 54, 6], spielplatz: ['Spielplatz', 84, 48, 5],
  bewohner: ['Bewohnerdorf', 74, 21, 8], berg: ['Berggebiet', 40, 14, 8], therme: ['Thermalquelle', 27, 23, 5], museum: ['Museum', 63, 24, 5],
  aussicht: ['Aussichtspunkt', 54, 11, 4], turm: ['Leuchtturm', 83, 61, 4], bucht: ['Schatzbucht', 86, 29, 4],
};
/** Eigene Karten, in die man hineingeht. */
export const WELTEN = { insel: 'Insel', irrwald: 'Waldlabyrinth', meer: 'Unterwasserwelt', hoehle: 'Kristallhöhlen', nebel: 'Nebelinsel', palmen: 'Palmeninsel', eis: 'Schneeinsel' };

const WEGE = [['strand', 'dorf'], ['dorf', 'zuhause'], ['dorf', 'herzbaum'], ['strand', 'steg'], ['strand', 'hafen'], ['zuhause', 'wald'], ['wald', 'wasserfall'], ['wald', 'baumhaus'], ['dorf', 'restaurant'], ['restaurant', 'hof'], ['dorf', 'markt'], ['markt', 'hof'], ['herzbaum', 'garten'], ['garten', 'museum'], ['garten', 'fest'], ['markt', 'fest'], ['fest', 'spielplatz'], ['hof', 'turm'], ['museum', 'bewohner'], ['fest', 'bewohner'], ['herzbaum', 'berg'], ['berg', 'aussicht'], ['berg', 'therme'], ['bewohner', 'bucht'], ['zuhause', 'see'], ['see', 'steg'], ['aussicht', 'museum']];
const FLUSS = [[15, 33], [20, 35], [25, 37], [30, 42], [31, 50], [27, 59], [23, 67], [18, 75], [14, 82]];
/** Brücken: Mitte und halbe Länge. Erst wenn sie gebaut sind, kommt man hinüber. */
export const BRUECKEN = { bruecke1: [30.5, 47, 3, 1], bruecke2: [22.5, 35.5, 1.3, 3.4] };

export const zufall = s => () => (s = (s * 16807 + 11) % 2147483647) / 2147483647;
const nah = (x, y, [ax, ay], [bx, by]) => { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - ax - dx * t, y - ay - dy * t); };

class Karte {
  constructor(id, w, h, fuell) { this.id = id; this.w = w; this.h = h; this.g = new Uint8Array(w * h).fill(fuell); this.zone = new Uint8Array(w * h); this.zonen = ['']; this.dinge = []; this.start = [w / 2 * FELD, h / 2 * FELD]; }
  at(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? (this.drin ? B.wand : B.meer) : this.g[y * this.w + x]; }
  put(x, y, b) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.g[y * this.w + x] = b; }
  kreis(x, y, r, b, nur) { for (let j = Math.floor(y - r); j <= y + r; j++) for (let i = Math.floor(x - r); i <= x + r; i++) if (Math.hypot(i + 0.5 - x, j + 0.5 - y) <= r && (!nur || nur(this.at(i, j)))) this.put(i, j, b); }
  ding(k, x, y, mehr = {}) { const d = { k, x: x * FELD, y: y * FELD, ...mehr }; d.id ??= `${k}${Math.round(x * 10)}_${Math.round(y * 10)}`; this.dinge.push(d); return d; }
}

function insel() {
  const m = new Karte('insel', 96, 84, B.meer), r = zufall(4711), namen = Object.keys(ORTE); m.zonen = ['', ...namen];
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    const dx = (x + 0.5 - 48) / 44, dy = (y + 0.5 - 42) / 38, a = Math.atan2(dy, dx), rand = 1 + 0.05 * Math.sin(a * 5 + 1) + 0.035 * Math.sin(a * 11), d = dx * dx + dy * dy;
    let best = 1e9, zone = 0; namen.forEach((n, i) => { const [, ox, oy, s] = ORTE[n], q = Math.hypot(x + 0.5 - ox, y + 0.5 - oy) - s; if (q < best) { best = q; zone = i + 1; } }); m.zone[y * m.w + x] = zone;
    if (d < rand) m.g[y * m.w + x] = d > rand - 0.1 ? B.sand : B.gras;
  }
  const land = b => b !== B.meer, O = n => ORTE[n].slice(1);
  for (const n of ['strand', 'steg', 'hafen', 'bucht']) { const [x, y, s] = O(n); m.kreis(x, y, s, B.sand, land); }
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) { const z = m.zonen[m.zone[y * m.w + x]], b = m.at(x, y); if (b === B.gras && ((['strand', 'steg', 'hafen'].includes(z) && y > 68) || (z === 'bucht' && x > 85))) m.put(x, y, B.sand); else if (b === B.gras) { if (z === 'wald' || z === 'baumhaus' || z === 'wasserfall') m.put(x, y, B.wald); if (z === 'berg' || z === 'aussicht') m.put(x, y, B.fels); } }
  m.kreis(...O('garten').slice(0, 2), 5, B.blumen, land); m.kreis(...O('therme').slice(0, 2), 5, B.fels, land);
  // Wege leicht geschwungen von Ort zu Ort
  for (const [a, b] of WEGE) { const [ax, ay] = O(a), [bx, by] = O(b), n = Math.ceil(Math.hypot(bx - ax, by - ay) * 1.6), k = 0.05 * (r() < 0.5 ? 1 : -1); for (let i = 0; i <= n; i++) { const t = i / n, s = Math.sin(t * Math.PI) * k; m.kreis(ax + (bx - ax) * t - (by - ay) * s, ay + (by - ay) * t + (bx - ax) * s, 0.95, B.weg, land); } }
  m.kreis(48, 45, 4, B.platz); m.kreis(60, 46, 3.2, B.platz); m.kreis(76, 40, 3.8, B.platz); m.kreis(48, 33, 4, B.gras);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) m.put(66 + i * 2, 55 + j * 2, B.acker);
  // Wasser
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) for (let i = 1; i < FLUSS.length; i++) if (nah(x + 0.5, y + 0.5, FLUSS[i - 1], FLUSS[i]) < 1.35 && land(m.at(x, y))) m.put(x, y, B.wasser);
  m.kreis(26, 60, 3.6, B.wasser); m.kreis(13, 33, 2.6, B.wasser); m.kreis(27, 22, 2.3, B.warm);
  // Stege ins Meer
  for (const [id, x0] of [['steg', 34], ['hafen', 64]]) { let y = 69; while (m.at(x0, y) !== B.meer && y < 80) y++; for (let j = y - 1; j < Math.min(y + 5, m.h - 2); j++) for (const i of id === 'hafen' ? [63, 64, 65] : [33, 34]) m.put(i, j, B.holz); m[id] = [x0, Math.min(y + 4, m.h - 3)]; }
  m.start = [48.5 * FELD, 72.5 * FELD];
  // Wald, Felsen, Blumen und alles, was man sammeln kann
  const frei = (x, y, weit) => { for (let j = -weit; j <= weit; j++) for (let i = -weit; i <= weit; i++) { const b = m.at(x + i, y + j); if (ZU.has(b) || b === B.weg || b === B.platz || b === B.acker || b === B.holz) return false; } return true; };
  const lage = [], platz = (x, y, d) => lage.every(([a, b, e]) => Math.hypot(a - x, b - y) > Math.max(d, e)) && (lage.push([x, y, d]), true);
  for (const [x, y, d] of FREI) lage.push([x, y, d]);
  const wuchs = { wald: [['tanne', 7], ['baum', 5], ['strauch', 3], ['pilz', 3], ['faser', 3], ['findling', 1]], baumhaus: [['baum', 7], ['tanne', 3], ['strauch', 3], ['faser', 2], ['pilz', 2]], wasserfall: [['tanne', 5], ['findling', 4], ['faser', 3], ['blume', 2]], berg: [['findling', 8], ['tanne', 3], ['erz', 2], ['faser', 1]], aussicht: [['findling', 4], ['tanne', 2], ['blume', 2]], garten: [['blume', 10], ['strauch', 2]],
    strand: [['palme', 3], ['muschel', 6], ['treibholz', 4], ['findling', 2]], steg: [['palme', 2], ['muschel', 5], ['treibholz', 3]], hafen: [['palme', 2], ['muschel', 4], ['treibholz', 2]], bucht: [['palme', 4], ['muschel', 6], ['findling', 2]], therme: [['findling', 6], ['faser', 2], ['lehm', 3]], see: [['baum', 4], ['schilf', 4], ['faser', 3], ['lehm', 4], ['blume', 2]], sonst: [['baum', 5], ['strauch', 3], ['faser', 5], ['blume', 4], ['findling', 2]] };
  for (let n = 0; n < 9000; n++) {
    const x = Math.floor(r() * m.w), y = Math.floor(r() * m.h), z = m.zonen[m.zone[y * m.w + x]], b = m.at(x, y), list = wuchs[z] || wuchs.sonst; if (ZU.has(b)) continue;
    let w = r() * list.reduce((s, e) => s + e[1], 0), k = list[0][0]; for (const e of list) { w -= e[1]; if (w <= 0) { k = e[0]; break; } }
    if (b === B.sand && ['baum', 'tanne', 'strauch', 'faser', 'blume', 'pilz', 'schilf', 'lehm'].includes(k)) k = r() < 0.3 ? 'palme' : r() < 0.6 ? 'muschel' : 'treibholz'; const gross = ['baum', 'tanne', 'palme'].includes(k);
    if (!frei(x, y, gross ? 1 : 0) || !platz(x + 0.5, y + 0.5, (gross ? 2.5 : 2) * (z === 'wald' ? 0.95 : z === 'garten' ? 0.8 : 1.35))) continue; m.ding(k, x + 0.5, y + 0.5, { v: Math.floor(r() * 4) });
  }
  for (const [n, x, y] of [['bank', 45.4, 42.6], ['bank', 50.6, 42.6], ['bank', 46, 36.5], ['bank', 50, 36.5], ['bank', 55, 9], ['bank', 24, 65], ['bank', 62.5, 38.5], ['bank', 79, 37], ['bank', 30, 65], ['schild', 50.4, 48.5], ['schild', 47, 64], ['schild', 36, 47], ['brunnen', 48, 45]]) m.ding(n, x, y);
  m.ding('herzbaum', 48, 32, { r: 62 }); m.ding('fall', 12.8, 30.6, { r: 105 }); m.ding('gipfel', 36, 11, { r: 110 }); m.ding('gipfel', 44, 10, { r: 110, v: 1 }); m.ding('rutsche', 86, 46, { r: 40 }); m.ding('schaukel', 82, 46, { r: 40 }); m.ding('fernrohr', 54, 8.4, { r: 14 }); m.ding('ausgang', 18, 40, { r: 34, nach: 'irrwald' });
  for (const [x, y] of [[24.5, 20], [29.5, 20.5], [24.6, 24.6]]) m.ding('dampf', x, y);
  return m;
}
/** Hier wächst nichts: Plätze für Gebäude und Aufgaben, als Mitte und Abstand in Feldern. */
export const FREI = [[48, 45, 6], [48, 33, 5], [38, 51, 5], [60, 46, 4.5], [76, 40, 5], [57, 56, 4], [69, 56, 6], [69, 49.5, 3.5], [34, 69, 3], [64, 69, 3], [48, 69, 3], [20, 45, 3], [12, 54, 3], [84, 47, 4], [63, 23, 4], [83, 60, 4], [27, 22, 4.4], [54, 10, 3], [42, 15, 3], [86, 29, 3], [14, 35, 3], [42, 43, 3.4], [18, 40, 2.5], [61, 35, 2]];

function irrwald() {
  const n = 9, w = n * 4 + 2, m = new Karte('irrwald', w, w, B.hecke), r = zufall(99), da = new Set(['0,0']), stapel = [[0, 0]];
  const raum = (x, y) => { for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) m.put(2 + x * 4 + i - 0, 2 + y * 4 + j, B.wald); }; raum(0, 0); m.drin = true;
  while (stapel.length) { const [x, y] = stapel.at(-1), wege = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => x + a >= 0 && y + b >= 0 && x + a < n && y + b < n && !da.has(`${x + a},${y + b}`)); if (!wege.length) { stapel.pop(); continue; }
    const [a, b] = wege[Math.floor(r() * wege.length)]; da.add(`${x + a},${y + b}`); raum(x + a, y + b); for (let i = 0; i < 3; i++) m.put(2 + x * 4 + (a ? (a > 0 ? 3 : -1) : i), 2 + y * 4 + (b ? (b > 0 ? 3 : -1) : i), B.wald); stapel.push([x + a, y + b]); }
  const mitte = (x, y) => [3.5 + x * 4, 3.5 + y * 4]; m.start = mitte(0, 0).map(v => v * FELD); m.ziel = mitte(n - 1, n - 1); m.ding('ausgang', 3.5, 2.4, { nach: 'insel' }); m.tiere = [[2, 1], [7, 0], [0, 7], [4, 5], [8, 4]].map(([x, y]) => mitte(x, y));
  for (let i = 0; i < 26; i++) { const [x, y] = mitte(Math.floor(r() * n), Math.floor(r() * n)); if (i) m.ding(['pilz', 'faser', 'strauch', 'blume'][i % 4], x + r() * 1.4 - 0.7, y + r() * 1.4 - 0.7, { id: `irr${i}` }); }
  return m;
}
/** Räume, mit Gängen verbunden: für die Höhle und die Welt unter Wasser. */
function gewoelbe(id, w, h, boden, saat, raeume, gaenge) {
  const m = new Karte(id, w, h, B.wand), r = zufall(saat); m.drin = true; m.raeume = raeume;
  for (const [x, y, s] of raeume) m.kreis(x, y, s, boden); for (const [a, b] of gaenge) { const p = raeume[a], q = raeume[b], n = Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]) * 2); for (let i = 0; i <= n; i++) { const t = i / n; m.kreis(p[0] + (q[0] - p[0]) * t + Math.sin(t * 6) * 0.8, p[1] + (q[1] - p[1]) * t, 1.5, boden); } }
  m.start = [raeume[0][0] * FELD, (raeume[0][1] + 1) * FELD]; m.r = r; return m;
}
function streu(m, arten, n, abstand) { const da = [[m.start[0] / FELD, m.start[1] / FELD]]; for (let i = 0; i < n * 30 && n > 0; i++) { const x = m.r() * m.w, y = m.r() * m.h, k = arten[Math.floor(m.r() * arten.length)]; if (ZU.has(m.at(Math.floor(x), Math.floor(y))) || da.some(([a, b]) => Math.hypot(a - x, b - y) < abstand)) continue; da.push([x, y]); m.ding(k, x, y, { v: n % 4 }); n--; } }
function hoehle() {
  const m = gewoelbe('hoehle', 46, 40, B.hoehle, 31, [[23, 34, 4], [12, 28, 4], [34, 27, 5], [9, 15, 5], [23, 18, 4], [37, 13, 5], [23, 6, 4]], [[0, 1], [0, 2], [1, 3], [2, 5], [3, 4], [4, 5], [4, 6]]);
  m.ding('ausgang', 23, 36.6, { nach: 'insel' }); streu(m, ['kristall', 'erz', 'findling', 'kristall', 'leuchtpilz'], 42, 2.2); return m;
}
function meer() {
  const m = gewoelbe('meer', 50, 42, B.grund, 57, [[25, 6, 5], [12, 12, 5], [38, 12, 5], [8, 26, 5], [25, 22, 6], [42, 26, 5], [16, 36, 4], [36, 36, 4]], [[0, 1], [0, 2], [1, 3], [1, 4], [2, 4], [2, 5], [3, 6], [5, 7], [4, 7], [4, 6]]);
  m.ding('leiter', 25, 3.6, { nach: 'insel' }); streu(m, ['koralle', 'alge', 'muschel', 'perle', 'koralle', 'alge', 'seestern'], 60, 2.1); return m;
}
function klein(id, boden, saat, arten) {
  const m = new Karte(id, 34, 30, B.meer); m.r = zufall(saat);
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) { const dx = (x + 0.5 - 17) / 13, dy = (y + 0.5 - 14) / 10, a = Math.atan2(dy, dx), d = dx * dx + dy * dy, rand = 1 + 0.1 * Math.sin(a * 3 + saat); if (d < rand) m.put(x, y, d > rand - 0.25 ? B.sand : boden); }
  for (let y = 22; y < 28; y++) for (const x of [16, 17]) m.put(x, y, B.holz); m.start = [17 * FELD, 23 * FELD]; m.ding('bootda', 18.9, 26.4, { nach: 'insel' }); streu(m, arten, 34, 2.3); return m;
}
/** Ein Zimmer. Die Einrichtung kommt aus dem Inselstand dazu. */
function zimmer(id) { const m = new Karte(id, 13, 11, B.wand); m.drin = true; m.innen = true; for (let y = 3; y < 10; y++) for (let x = 1; x < 12; x++) m.put(x, y, B.diele); m.put(6, 10, B.diele); m.start = [6.5 * FELD, 9.2 * FELD]; m.ding('tuer', 6.5, 10.7, { nach: 'insel' }); return m; }

const BAUER = { insel, irrwald, hoehle, meer, nebel: () => klein('nebel', B.wald, 5, ['tanne', 'pilz', 'faser', 'findling', 'leuchtpilz']), palmen: () => klein('palmen', B.gras, 8, ['palme', 'blume', 'muschel', 'strauch', 'palme']), eis: () => klein('eis', B.schnee, 12, ['tanne', 'findling', 'kristall', 'tanne']) };
const fertig = new Map();
export function karte(id) { if (!fertig.has(id)) fertig.set(id, id.startsWith('i:') ? zimmer(id) : BAUER[id]?.() || null); return fertig.get(id); }

/** Löst Angaben wie 'dorf', 'dorf+2,-3' oder 'hoehle:12,8' auf: [Karte, x, y] in Welteinheiten. */
export function stelle(text) {
  const m = /^([a-z]+)(?::(-?[\d.]+),(-?[\d.]+))?(?:\+(-?[\d.]+),(-?[\d.]+))?$/.exec(text); if (!m) throw new Error(`Ort? ${text}`); const [, n, x, y, dx, dy] = m;
  if (x !== undefined) return [n, x * FELD, y * FELD]; if (ORTE[n]) return ['insel', (ORTE[n][1] + +(dx || 0)) * FELD, (ORTE[n][2] + +(dy || 0)) * FELD]; const k = karte(n); return [n, k.start[0] + (dx || 0) * FELD, k.start[1] + (dy || 0) * FELD];
}

/* ---------- Begehen ---------- */

export const FEST = { baum: 17, tanne: 17, palme: 15, findling: 20, erz: 22, kristall: 20, koralle: 20, brunnen: 52, bank: 0, schild: 10, strauch: 0 };
/** Welche Felder sind frei? offen(zone) sagt, ob ein Bereich schon freigeschaltet ist, zusatz sind Gebäude mit x, y, r. */
export function begehbar(m, { offen = () => true, bruecken = {}, zusatz = [] } = {}) {
  const f = new Uint8Array(m.w * m.h); for (let i = 0; i < f.length; i++) f[i] = !ZU.has(m.g[i]) && (!m.zone[i] || offen(m.zonen[m.zone[i]])) ? 1 : 0;
  if (m.id === 'insel') for (const [id, [x, y, a, b]] of Object.entries(BRUECKEN)) if (bruecken[id]) for (let j = Math.round(y - b); j < Math.round(y + b); j++) for (let i = Math.round(x - a); i < Math.round(x + a); i++) if (ZU.has(m.at(i, j))) f[j * m.w + i] = 2;
  for (const d of [...m.dinge, ...zusatz]) { const r = d.r ?? FEST[d.k] ?? 0; if (r < 24) continue; for (let j = Math.floor((d.y - r * 0.75) / FELD); j <= (d.y + r * 0.3) / FELD; j++) for (let i = Math.floor((d.x - r) / FELD); i <= (d.x + r) / FELD; i++) { const cx = (i + 0.5) * FELD, cy = (j + 0.5) * FELD; if (Math.abs(cx - d.x) < r && cy > d.y - r * 0.8 && cy < d.y + r * 0.35 && i >= 0 && j >= 0 && i < m.w && j < m.h) f[j * m.w + i] = 0; } }
  return f;
}
export function nahFrei(m, f, x, y, weit = 9) { const cx = Math.floor(x / FELD), cy = Math.floor(y / FELD); let best = null, d = 1e9; for (let j = -weit; j <= weit; j++) for (let i = -weit; i <= weit; i++) { const a = cx + i, b = cy + j; if (a < 0 || b < 0 || a >= m.w || b >= m.h || !f[b * m.w + a]) continue; const q = Math.hypot((a + 0.5) * FELD - x, (b + 0.5) * FELD - y); if (q < d) { d = q; best = [a, b]; } } return best; }
/** Kürzester Weg über freie Felder. Ist das Ziel nicht erreichbar, geht es so nah heran wie möglich. */
export function weg(m, f, x0, y0, x1, y1) {
  const s = nahFrei(m, f, x0, y0), z = nahFrei(m, f, x1, y1); if (!s || !z) return []; const W = m.w, S = s[1] * W + s[0], Z = z[1] * W + z[0]; if (S === Z) return [[x1, y1]];
  const von = new Int32Array(f.length).fill(-1), g = new Float32Array(f.length).fill(1e9), fach = [[S]], h = i => Math.hypot(i % W - z[0], Math.floor(i / W) - z[1]); g[S] = 0; let nahst = S, nd = h(S); const grund = Math.floor(nd);
  for (let k = 0; k < fach.length; k++) { const q = fach[k]; if (!q) continue; while (q.length) { const i = q.pop(); if (i === Z) { nahst = Z; k = 1e9; break; } const d0 = h(i); if (Math.floor(g[i] + d0) - grund > k + 1) continue; if (d0 < nd) { nd = d0; nahst = i; } const x = i % W, y = Math.floor(i / W);
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { if (!a && !b) continue; const u = x + a, v = y + b, j = v * W + u; if (u < 0 || v < 0 || u >= W || v >= m.h || !f[j] || (a && b && (!f[y * W + u] || !f[v * W + x]))) continue; const c = g[i] + (a && b ? 1.414 : 1) * (m.g[j] === B.weg ? 0.85 : 1); if (c < g[j] - 1e-4) { g[j] = c; von[j] = i; const p = Math.max(k, Math.floor(c + h(j)) - grund); (fach[p] ??= []).push(j); } } } }
  const out = []; for (let i = nahst; i !== S && i >= 0; i = von[i]) out.push([(i % W + 0.5) * FELD, (Math.floor(i / W) + 0.5) * FELD]); out.reverse(); if (nahst === Z && f[Math.floor(y1 / FELD) * W + Math.floor(x1 / FELD)]) { if (out.length) out.pop(); out.push([x1, y1]); } return out;
}
