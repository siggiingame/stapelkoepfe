// Mitteilungen an ein Gerät schicken, auch wenn die App zu ist (Web Push).
//
// Der Inhalt wird für genau dieses Gerät verschlossen (RFC 8291). Der Mitteilungsdienst von Apple, Google, Mozilla oder
// Microsoft kann ihn nicht lesen. Mit dem Schlüsselpaar des Servers wird bewiesen, von wem die Mitteilung kommt (RFC 8292).

const te = new TextEncoder(), EC = { name: 'ECDH', namedCurve: 'P-256' }, ES = { name: 'ECDSA', namedCurve: 'P-256' };
export const b64 = bytes => { let t = ''; for (const b of new Uint8Array(bytes)) t += String.fromCharCode(b); return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
/** Wirft einen Fehler, wenn der Text kein Base64 ist. */
export const unb64 = text => Uint8Array.from(atob(String(text).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const join = (...parts) => { const all = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of parts) { all.set(p, at); at += p.length; } return all; };
async function hkdf(salt, secret, info, size) {
  const key = await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, size * 8));
}

/* ---------- Wohin? ---------- */

/** Nur an diese Dienste wird geschickt. Sonst könnte jemand den Server auf fremde Adressen hetzen. */
const HOSTS = /^(fcm\.googleapis\.com|([a-z0-9-]+\.)+push\.apple\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)+push\.services\.mozilla\.com|([a-z0-9-]+\.)+notify\.windows\.com)$/;
export function goodEndpoint(text) {
  if (typeof text !== 'string' || text.length > 1500) return false; let u; try { u = new URL(text); } catch { return false; }
  return u.protocol === 'https:' && !u.port && !u.username && !u.password && !u.hash && HOSTS.test(u.hostname);
}
/** Prüft die Anmeldung, die der Browser geliefert hat. Liefert nur, was gebraucht wird, oder null. */
export async function cleanSub(sub) {
  const p256dh = sub?.keys?.p256dh, auth = sub?.keys?.auth; if (!goodEndpoint(sub?.endpoint) || typeof p256dh !== 'string' || p256dh.length > 100 || typeof auth !== 'string' || auth.length > 40) return null;
  try { const p = unb64(p256dh), a = unb64(auth); if (p.length !== 65 || a.length !== 16) return null; await crypto.subtle.importKey('raw', p, EC, false, []); return { endpoint: sub.endpoint, keys: { p256dh: b64(p), auth: b64(a) } }; } catch { return null; }
}

/* ---------- Schlüsselpaar des Servers ---------- */

/** Ein neues Paar: `key` ist öffentlich und geht an die App, `jwk` bleibt im Tresor. */
export async function newVapid() {
  const pair = await crypto.subtle.generateKey(ES, true, ['sign', 'verify']);
  return { key: b64(await crypto.subtle.exportKey('raw', pair.publicKey)), jwk: await crypto.subtle.exportKey('jwk', pair.privateKey) };
}
export async function vapidHeader({ key, jwk }, endpoint, sub, now) {
  const part = data => b64(te.encode(JSON.stringify(data))), text = `${part({ typ: 'JWT', alg: 'ES256' })}.${part({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub })}`;
  const mine = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: jwk.x, y: jwk.y, d: jwk.d }, ES, false, ['sign']);
  return `vapid t=${text}.${b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, mine, te.encode(text)))}, k=${key}`;
}

/* ---------- Verschließen und abschicken ---------- */

/** Verschließt `text` für ein Gerät. `fixed` legt Salz und Einmal-Schlüssel fest und ist nur für den Prüffall aus dem RFC da. */
export async function encrypt(keys, text, fixed) {
  const theirs = unb64(keys.p256dh), auth = unb64(keys.auth), salt = fixed?.salt || crypto.getRandomValues(new Uint8Array(16)), pair = fixed?.pair || await crypto.subtle.generateKey(EC, true, ['deriveBits']);
  const mine = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey)), shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', theirs, EC, false, []) }, pair.privateKey, 256));
  const ikm = await hkdf(auth, shared, join(te.encode('WebPush: info\0'), theirs, mine), 32), cek = await hkdf(salt, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16), iv = await hkdf(salt, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  // Die 2 am Ende heißt: Das ist das letzte und einzige Stück.
  const box = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']), join(te.encode(text), new Uint8Array([2])));
  return join(salt, new Uint8Array([0, 0, 16, 0, mine.length]), mine, new Uint8Array(box));
}

/** Schickt eine Mitteilung. Liefert die Antwortnummer des Dienstes, 0 wenn er nicht erreichbar war. */
export async function push({ sub, vapid, from, note, ttl, urgent = false, now = Date.now(), post = (...a) => fetch(...a) }) {
  if (!goodEndpoint(sub.endpoint)) return 410;
  const body = await encrypt(sub.keys, JSON.stringify(note)), headers = { authorization: await vapidHeader(vapid, sub.endpoint, from, now), 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: String(ttl), urgency: urgent ? 'high' : 'normal' };
  try { const r = await post(sub.endpoint, { method: 'POST', headers, body, redirect: 'manual', signal: AbortSignal.timeout(10e3) }); await r.body?.cancel(); return r.status; } catch { return 0; }
}
