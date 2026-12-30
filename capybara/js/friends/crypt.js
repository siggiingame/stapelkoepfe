// Schlüssel, Unterschriften und Verschlüsselung für den Freunde-Bereich.
//
// Auf den offenen Servern liegt nur Unlesbares. Das Profil ist mit einem Schlüssel verschlossen, der aus dem
// Freundesnamen entsteht: Wer den Namen kennt, kann es öffnen. Briefe sind mit einem Schlüssel verschlossen,
// den nur die beiden Freunde berechnen können.

import { schnorr, getSharedSecret, utils } from '../lib/secp256k1.js';

const te = new TextEncoder(), td = new TextDecoder();
export const hex = bytes => Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
export const unhex = text => Uint8Array.from(text.match(/../g) || [], x => parseInt(x, 16));
const pack = bytes => { let t = ''; for (const b of bytes) t += String.fromCharCode(b); return btoa(t); };
const unpack = text => Uint8Array.from(atob(text), c => c.charCodeAt(0));
const sha = async text => new Uint8Array(await crypto.subtle.digest('SHA-256', te.encode(text)));

/** Ein neues Schlüsselpaar. Der geheime Teil verlässt das Gerät nie. */
export function newKeys() { const sk = utils.randomSecretKey(); return { sk: hex(sk), pk: hex(schnorr.getPublicKey(sk)) }; }

/**
 * Macht aus einem Freundesnamen die Adresse, unter der das Profil liegt, und den Schlüssel dazu.
 * Das ist absichtlich langsam, damit niemand massenhaft Namen durchprobiert.
 */
export async function nameKey(name) {
  const base = await crypto.subtle.importKey('raw', te.encode(name), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode('capybande/freundesname/1'), iterations: 150000 }, base, 384));
  return { addr: hex(bits.slice(0, 16)), key: hex(bits.slice(16)) };
}

/** Adresse des Briefkastens von jemandem. */
export const boxOf = async pk => hex((await sha(`capybande/briefkasten/1|${pk}`)).slice(0, 16));

/** Weitere Adressen, damit alles an einem eigenen Platz liegt: Anwesenheit, Einladungen, Partien. */
export const placeOf = async (what, id) => hex((await sha(`capybande/${what}/1|${id}`)).slice(0, 16));
export const digest = async text => hex(await sha(text));
export const random = (n = 16) => hex(crypto.getRandomValues(new Uint8Array(n)));

export const profileKey = key => crypto.subtle.importKey('raw', unhex(key), 'AES-GCM', false, ['encrypt', 'decrypt']);

/** Schlüssel für Briefe von einem zum anderen. Beide Seiten kommen auf denselben. */
export async function letterKey(sk, pk, from, to) {
  const secret = getSharedSecret(unhex(sk), unhex(`02${pk}`)).slice(1), base = await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: te.encode('capybande/brief/1'), info: te.encode(`${from}|${to}`) }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

export async function seal(key, data) {
  const iv = crypto.getRandomValues(new Uint8Array(12)), box = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, te.encode(JSON.stringify(data))));
  const all = new Uint8Array(12 + box.length); all.set(iv); all.set(box, 12); return pack(all);
}
/** Liefert null, wenn der Schlüssel nicht passt oder etwas verändert wurde. */
export async function unseal(key, text) {
  try { const all = unpack(text); return JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: all.slice(0, 12) }, key, all.slice(12)))); } catch { return null; }
}

const idOf = async e => hex(await sha(JSON.stringify([0, e.pubkey, e.created_at, e.kind, e.tags, e.content])));
/** Unterschreibt einen Zettel für die Server. */
export async function sign(keys, { kind, at, tags, content = '' }) {
  const e = { pubkey: keys.pk, created_at: at, kind, tags, content }; e.id = await idOf(e);
  e.sig = hex(await schnorr.signAsync(unhex(e.id), unhex(keys.sk))); return e;
}
/** Stimmt die Unterschrift, und wurde nichts verändert? */
export async function genuine(e) { try { return e.id === await idOf(e) && await schnorr.verifyAsync(unhex(e.sig), unhex(e.id), unhex(e.pubkey)); } catch { return false; } }
