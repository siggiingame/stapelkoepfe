// Die Regeln der Capy-Insel: Aufgaben, Freischaltungen, Bauen, Freundschaft, Felder. Ohne Oberfläche.

import { SCHRITTE, KAPITEL, ZUZUG } from './geschichte.js';
import { LEUTE, IDS } from './leute.js';
import { BAU, KOCH, WERK, SAAT, FISCHE, DEKO, TAGESLOHN, nameVon, preisVon } from './waren.js';
import { ORTE, WELTEN, BRUECKEN, karte, stelle, begehbar, FELD } from './karten.js';
import { get, set, add, sum, hat, gib, nimm, reicht, zahle, stufe, heute, wuerfel } from './stand.js';

/** Ab dieser Freundschaftsstufe gibt es die persönlichen Aufgaben, die vierte ist der gemeinsame Ausflug. */
export const AB = [3, 7, 9, 5];
const AUSFLUG = ['strand', 'see+4,2', 'wasserfall+2,3.4', 'garten', 'herzbaum+0,3', 'fest', 'dorf+1,2'];
export const FELDER = Array.from({ length: 12 }, (_, i) => [66 + (i % 4) * 2, 55 + Math.floor(i / 4) * 2]);
export const HAUSKOSTEN = { brett: 4, stein: 4, faser: 4 };
export const MAX_DEKO = 140;

export class Spiel {
  /** alle = Inselbereich im Spielstand, id = Nummer der Insel. */
  constructor(alle, id, now = () => Date.now()) { this.alle = alle; this.id = id; this.now = now; }
  get st() { return this.alle.liste[this.id].st; }
  get ich() { return this.alle.ich; }
  get(k) { return get(this.st, k); } set(k, v) { set(this.st, k, v, this.now()); }
  hat(i) { return hat(this.st, i); } gib(i, n = 1) { gib(this.st, this.ich, i, n); }
  offen(z) { return !!this.get(`z:${z}`); } da(wer) { return !!this.get(`b:${wer}`); } gebaut(b) { return !!this.get(`u:${b}`); } hausVon(wer) { return !!this.get(`h:${wer}`); }
  get leute() { return IDS.filter(i => this.da(i)); }

  /* ---------- Geschichte ---------- */

  start() { for (const z of KAPITEL[0].start) this.set(`z:${z}`, 1); this.lauf(); }
  get schritt() { return SCHRITTE.find(s => !this.get(`q:${s.id}`)) || null; }
  get kapitel() { return this.schritt?.kap || 11; }
  get ende() { return !this.schritt; }
  /** Was zu Beginn einer Aufgabe gilt: neue Bereiche, geschenkte Zutaten. Passiert genau einmal. */
  lauf() {
    const s = this.schritt; if (!s || this.get(`a:${s.id}`)) return; this.set(`a:${s.id}`, 1);
    if (s.erste) for (const z of KAPITEL[s.kap - 1].start) this.set(`z:${z}`, 1); for (const z of s.auf0 || []) this.set(`z:${z}`, 1); for (const b of s.neu0 || []) this.set(`b:${b}`, 1);
    for (const [i, n] of Object.entries({ ...s.gib, ...s.gibts })) this.gib(i, n); for (const [i, n] of Object.entries(s.saat || {})) this.gib(`s_${i}`, n);
  }
  /** Alle laufenden Aufgaben: die der Geschichte und angenommene persönliche. */
  get aktiv() { const s = this.schritt; return [...(s ? [s] : []), ...this.neben]; }
  get neben() { const out = []; for (const wer of this.leute) for (let k = 0; k < 4; k++) if (this.get(`n:${wer}:${k}`) === 1) out.push(this.bitte(wer, k)); return out; }
  bitte(wer, k) {
    const l = LEUTE[wer]; if (k === 3) { const ort = AUSFLUG[Math.floor(wuerfel(`aus${wer}`) * AUSFLUG.length)]; return { id: `${wer}:3`, von: undefined, wer, geber: wer, k, t: 'geh', ort, titel: `Ausflug mit ${l.name}`, was: `Mit ${l.name} zu einem Lieblingsort spazieren`, bitte: 'Ich wollte dir schon lange einen Ort zeigen, den ich sehr mag. Hast du Zeit?', dank: 'Schön, oder? Hier komme ich her, wenn ich nachdenken will. Ab jetzt sind es zwei von uns.', folgt: wer }; }
    const [titel, bitte, q, dank] = l.n[k]; return { id: `${wer}:${k}`, geber: wer, k, titel, bitte, dank, ...q, wer: q.wer || wer, ort: q.ort || (q.t === 'mini' ? l.arbeit : undefined), ...(q.t === 'geh' ? { folgt: wer } : {}), was: q.was };
  }
  /** Welche persönliche Aufgabe hat jemand gerade zu vergeben? */
  frei(wer) { const st = stufe(this.st, wer); for (const k of [0, 3, 1, 2]) if (st >= AB[k] && !this.get(`n:${wer}:${k}`) && (k !== 3 || this.get(`n:${wer}:0`) === 2)) { const q = this.bitte(wer, k); if (this.machbar(q)) return q; } return null; }
  /** Liegt alles, was die Aufgabe braucht, in schon offenen Bereichen? */
  machbar(q) { const orte = [].concat(q.ort || []); return orte.every(o => this.betretbar(o)) && (q.t !== 'rede' || this.da(q.wer)); }
  betretbar(o) { const [m, x, y] = stelle(o); if (m === 'irrwald') return this.offen('wald'); if (m !== 'insel') return this.offen(m); const k = karte('insel'); return this.offen(k.zonen[k.zone[Math.floor(y / FELD) * k.w + Math.floor(x / FELD)]]); }
  /** Wo jemand zu finden ist, wenn er gebraucht wird: an seinem Platz, oder dort, wo die Geschichte gerade spielt. */
  treff(wer) {
    const a = LEUTE[wer].arbeit, i = SCHRITTE.indexOf(this.schritt), frisch = SCHRITTE.slice(Math.max(0, i - 2), i).some(s => s.neu?.includes(wer)); if (this.betretbar(a) && !frisch) return a;
    const s = SCHRITTE.slice(0, i < 0 ? SCHRITTE.length : i).filter(s => s.ort && !Array.isArray(s.ort) && stelle(s.ort)[0] === 'insel').pop(); return s?.ort || 'strand';
  }
  nimmAn(q) { if (q.geber && !this.get(`n:${q.geber}:${q.k}`)) this.set(`n:${q.geber}:${q.k}`, 1); }

  /** Wie weit ist eine Aufgabe? [erreicht, nötig] */
  stand(q) {
    const n = q.n || 1; if (q.t === 'finde') return [q.ort.filter((_, i) => this.get(`m:${q.id}:${i}`)).length, q.ort.length]; if (q.t === 'bring') return [Math.min(n, this.hat(q.i)), n];
    if (q.t === 'sammle') return [Math.min(n, Math.max(sum(this.st, `p:${q.id}`), this.hat(q.i))), n]; if (q.t === 'arten') return [Math.min(n, this.arten()), n]; if (q.t === 'mini') return [0, 1]; return [Math.min(n, sum(this.st, `p:${q.id}`)), n];
  }
  arten() { return Object.keys(Object.fromEntries(Object.values(FISCHE).flat().map(f => [f, 1]))).filter(f => sum(this.st, `+${f}`) > 0).length; }

  /**
   * Etwas ist passiert. Liefert die Aufgaben, die dadurch fertig wurden.
   * e.t ist dieselbe Art wie bei den Aufgaben, dazu i/b/wer/q und n.
   */
  melde(e) {
    const fertig = [];
    for (const q of this.aktiv) {
      let ok = false; const zaehl = (n = 1) => { add(this.st, this.ich, `p:${q.id}`, n); return sum(this.st, `p:${q.id}`) >= (q.n || 1); };
      if (q.t === 'sammle') { if (e.t === 'hab' && e.i === q.i) add(this.st, this.ich, `p:${q.id}`, e.n || 1); ok = this.stand(q)[0] >= q.n; }
      else if (q.t === 'arten') ok = this.arten() >= q.n;
      else if (q.t === 'bau') ok = this.gebaut(q.b);
      else if (e.t !== q.t) continue;
      else if (['werk', 'koch'].includes(q.t)) ok = e.i === q.i && zaehl(e.n || 1);
      else if (['pflanz', 'giess', 'ernte'].includes(q.t)) ok = zaehl();
      else if (q.t === 'stell') ok = (!q.ort || e.zone === q.ort) && zaehl();
      else if (e.q !== q.id) continue;
      else if (q.t === 'finde') { this.set(`m:${q.id}:${e.i}`, 1); ok = this.stand(q)[0] >= q.ort.length; }
      else if (q.t === 'bring') ok = zahle(this.st, this.ich, { [q.i]: q.n });
      else if (q.t === 'trag') ok = zaehl();
      else ok = true;
      if (ok) { this.schliess(q); fertig.push(q); }
    }
    // Manches ist beim nächsten Schritt schon erledigt, zum Beispiel wenn das Holz bereits im Rucksack liegt.
    return fertig;
  }
  /** Ist die aktuelle Aufgabe schon erfüllt, ohne dass etwas passiert? */
  pruef() { return this.melde({ t: 'nichts' }); }
  schliess(q) {
    if (q.geber) { this.set(`n:${q.geber}:${q.k}`, 2); this.freund(q.geber, 20); this.merke(`n:${q.geber}:${q.k}`, q.titel, q.geber); add(this.st, this.ich, 'herz', 3); return; }
    if (this.get(`q:${q.id}`)) return; this.set(`q:${q.id}`, 1); for (const z of q.auf || []) this.set(`z:${z}`, 1); for (const b of q.neu || []) this.set(`b:${b}`, 1); if (q.flag) this.set(`g:${q.flag}`, 1);
    for (const [i, n] of Object.entries(q.lohn || {})) this.gib(i, n); add(this.st, this.ich, 'herz', 4); if (['szene', 'bau'].includes(q.t)) this.merke(q.id, q.titel, q.bild || q.b);
    if (q.letzte) for (const [wer, k] of Object.entries(ZUZUG)) if (q.kap >= k) this.set(`b:${wer}`, 1); this.lauf();
  }

  /* ---------- Erinnerungen ---------- */

  merke(id, titel, bild) { if (!this.get(`e:${id}`)) this.set(`e:${id}`, [titel, bild || '', this.now(), this.ich]); }
  get album() { return Object.entries(this.st.l).filter(([k, e]) => k.startsWith('e:') && Array.isArray(e[0])).map(([k, [v]]) => ({ id: k.slice(2), titel: String(v[0]).slice(0, 80), bild: String(v[1]), at: +v[2] || 0, wer: v[3] })).sort((a, b) => a.at - b.at); }

  /* ---------- Bauen, Herstellen, Kochen ---------- */

  bau(b) { const d = BAU[b]; if (!d || this.gebaut(b) || this.kapitel < d.kap || !zahle(this.st, this.ich, d.k)) return false; this.set(`u:${b}`, 1); return true; }
  bauHaus(wer) { if (!this.da(wer) || this.hausVon(wer) || !zahle(this.st, this.ich, HAUSKOSTEN)) return false; this.set(`h:${wer}`, 1); this.freund(wer, 15); this.merke(`h:${wer}`, `${LEUTE[wer].name} ist eingezogen`, wer); return true; }
  rezept(i) { if (i.startsWith('r_')) { const l = LEUTE[i.slice(2)]; return l && stufe(this.st, i.slice(2)) >= 6 ? l.rez : null; } return KOCH[i] || null; }
  koche(i) { const r = this.rezept(i); if (!r || !zahle(this.st, this.ich, r[1])) return false; this.gib(i); return true; }
  werke(i) { const r = WERK[i]; if (!r || !zahle(this.st, this.ich, r[0])) return false; this.gib(i, r[1]); return true; }
  /** Werkzeug geht nicht kaputt, es muss nur da sein. */
  dekoKosten(a) { if (DEKO[a]) return DEKO[a][1]; const [, art, wer] = /^(sessel|figur)_(\w+)$/.exec(a) || []; if (!LEUTE[wer]) return null; return art === 'sessel' ? (stufe(this.st, wer) >= 4 ? { brett: 2, stoff: 2 } : null) : stufe(this.st, wer) >= 10 ? { stein: 6, barren: 1 } : null; }
  get deko() { return Object.entries(this.st.l).filter(([k, e]) => k.startsWith('d:') && Array.isArray(e[0])).map(([k, [v]]) => ({ id: k, a: v[0], m: v[1], x: v[2], y: v[3] })); }
  stell(a, m, x, y, zone) { const k = this.dekoKosten(a); if (!k || this.deko.length >= MAX_DEKO || !zahle(this.st, this.ich, k)) return null; const id = `d:${this.ich.slice(0, 4)}${this.now().toString(36)}`; this.set(id, [a, m, Math.round(x), Math.round(y)]); return { id, fertig: this.melde({ t: 'stell', zone }) }; }
  rueck(id, x, y) { const d = this.get(id); if (d) this.set(id, [d[0], d[1], Math.round(x), Math.round(y)]); }
  /** Wegräumen gibt die Hälfte der Sachen zurück. */
  weg(id) { const d = this.get(id); if (!d) return; for (const [i, n] of Object.entries(this.dekoKosten(d[0]) || {})) if (Math.floor(n / 2)) this.gib(i, Math.floor(n / 2)); this.set(id, null); }

  /* ---------- Feld ---------- */

  feld(i) { const f = this.get(`f:${i}`); if (!Array.isArray(f) || !SAAT[f[0]]) return null; const [art, seit, nass] = f, dauer = SAAT[art][0] * 60e3 * (nass ? 0.5 : 1), reif = Math.min(1, (this.now() - seit) / dauer); return { art, nass: !!nass, reif: reif >= 1, t: reif }; }
  saee(i, art) { if (this.feld(i) || !SAAT[art] || this.hat(`s_${art}`) < 1) return null; nimm(this.st, this.ich, `s_${art}`); this.set(`f:${i}`, [art, this.now(), 0]); return this.melde({ t: 'pflanz' }); }
  giess(i) { const f = this.feld(i); if (!f || f.nass || f.reif) return null; const art = f.art; this.set(`f:${i}`, [art, this.now() - f.t * SAAT[art][0] * 30e3, 1]); return this.melde({ t: 'giess' }); }
  ernte(i) { const f = this.feld(i); if (!f?.reif) return null; this.set(`f:${i}`, null); const n = SAAT[f.art][1]; this.gib(f.art, n); if (wuerfel(`${i}${this.now()}`) < 0.75) this.gib(`s_${f.art}`, 1); return { art: f.art, n, fertig: [...this.melde({ t: 'ernte' }), ...this.melde({ t: 'hab', i: f.art, n })] }; }

  /* ---------- Freundschaft ---------- */

  /** Liefert die neue Stufe, wenn eine erreicht wurde. */
  freund(wer, n) { const vor = stufe(this.st, wer); add(this.st, this.ich, `f:${wer}`, n); const nach = stufe(this.st, wer); return nach > vor ? nach : 0; }
  /** Höchstens so oft am Tag. Liefert true, wenn es heute noch zählt. */
  heute(k, max, tag) { const t = heute(this.alle, tag); if ((t.n[k] || 0) >= max) return false; t.n[k] = (t.n[k] || 0) + 1; return true; }
  plausch(wer, tag) { return this.heute(`r:${wer}`, 1, tag) ? this.freund(wer, 5) : 0; }
  /** Ein Geschenk. liebt: Lieblingssache, mag: Gericht oder Blume, sonst nett gemeint. */
  schenk(wer, i, tag) {
    if (this.hat(i) < 1) return null; const l = LEUTE[wer], liebt = i === l.essen || i === l.mag || i === `r_${wer}`, mag = !liebt && (KOCH[i] || i.startsWith('r_') || ['blume', 'strauss', 'geschenk', 'kette', 'kuschel'].includes(i)); if (!this.heute(`g:${wer}`, 3, tag)) return { voll: true };
    nimm(this.st, this.ich, i); const neu = this.freund(wer, liebt ? 15 : mag ? 9 : 4); return { liebt, mag: !!mag, stufe: neu };
  }
  /** Beschäftigung mit einem Bewohner. */
  spielt(wer, tag) { return this.heute(`s:${wer}`, 5, tag) ? this.freund(wer, 5) : 0; }

  /* ---------- Markt ---------- */

  /** Verkauft Waren gegen Münzen. Pro Tag gibt es eine Obergrenze. Liefert [Anzahl, Münzen]. */
  verkauf(i, n, tag) { const t = heute(this.alle, tag), p = preisVon(i), k = Math.min(n, this.hat(i), p ? Math.floor((TAGESLOHN - t.muenzen) / p) : 0); if (k < 1) return [0, 0]; nimm(this.st, this.ich, i, k); t.muenzen += k * p; return [k, k * p]; }
  /** Münzen für ein geschafftes Kapitel: für jeden Spieler genau einmal. */
  kapitelLohn() { let n = 0; for (const k of KAPITEL) { const key = `${this.id}:k${k.n}`; if (!this.alle.geholt[key] && this.get(`q:k${k.n}.${k.schritte.length}`)) { this.alle.geholt[key] = 1; n += 60 + k.n * 10; } } return n; }

  /* ---------- Karte ---------- */

  gebaeude(m = 'insel') {
    if (m !== 'insel') return []; const out = []; for (const [id, b] of Object.entries(BAU)) out.push({ bau: id, x: b.x * FELD, y: b.y * FELD, r: b.r, art: b.art, steht: this.gebaut(id), offen: this.betretbar(`insel:${b.x},${b.y}`) });
    for (const wer of IDS) { const [x, y] = LEUTE[wer].haus; if (this.da(wer)) out.push({ haus: wer, x: x * FELD, y: y * FELD, r: 56, art: 'haus', steht: this.hausVon(wer), offen: true }); } return out;
  }
  begehbar(m) { const k = karte(m); return begehbar(k, { offen: z => m !== 'insel' || this.offen(z), bruecken: Object.fromEntries(Object.keys(BRUECKEN).map(b => [b, this.gebaut(b)])), zusatz: this.gebaeude(m).filter(b => b.steht && b.r > 30) }); }
}
export const zoneName = z => ORTE[z]?.[0] || WELTEN[z] || z;
export { stelle, nameVon, reicht };
