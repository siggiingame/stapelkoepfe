// Spielstand übertragen: alles in einen Text packen, den man kopieren oder als Datei teilen kann,
// und auf einem anderen Gerät (oder in der App auf dem Home-Bildschirm) wieder einfügen. Ohne Oberfläche.

import { restore } from './state.js';

const HEAD = 'CAPYBANDE1:';

const toB64 = text => { const bytes = new TextEncoder().encode(text); let bin = ''; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(bin); };
const fromB64 = b64 => new TextDecoder().decode(Uint8Array.from(atob(b64), ch => ch.charCodeAt(0)));

/** Liest den Code hinter dem Kopf. Zeilenumbrüche mitten im Code sind egal, Text dahinter wird weggelassen. */
function decode(rest) {
  const parts = (rest.match(/^[A-Za-z0-9+/=\s]*/)?.[0] || '').split(/\s+/).filter(Boolean);
  for (let n = parts.length; n > 0; n--) { try { return JSON.parse(fromB64(parts.slice(0, n).join(''))); } catch { /* ein Stück weniger */ } }
  throw new Error('kein Code');
}

/** Packt den Spielstand und, wenn gewünscht, den Freunde-Bereich in einen Text. */
export function packSave(s, friends = null) { return HEAD + toB64(JSON.stringify({ v: 1, at: Date.now(), s, ...(friends ? { f: friends } : {}) })); }

/** Liest einen Text wieder ein. Liefert { s, f, at } oder wirft einen Fehler mit einer Erklärung. */
export function unpackSave(text, now = Date.now()) {
  const raw = String(text ?? '').trim(); if (!raw) throw new Error('Da steht noch nichts. Füg zuerst den Code ein.');
  let data; try { const at = raw.indexOf(HEAD); data = at >= 0 ? decode(raw.slice(at + HEAD.length)) : JSON.parse(raw); } catch { throw new Error('Das ist kein Capybande-Code. Kopier ihn noch einmal ganz.'); }
  const s = restore(data?.s ?? data, now); if (!s || !s.capys.length) throw new Error('In dem Code steckt kein Spielstand mit Capybaras.');
  const f = data?.f && typeof data.f === 'object' && !Array.isArray(data.f) ? data.f : null;
  return { s, f, at: Number.isSafeInteger(data?.at) ? data.at : 0 };
}
