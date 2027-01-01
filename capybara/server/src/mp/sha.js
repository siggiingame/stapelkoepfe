// SHA-256 ohne Warten. Der Browser kann es nur nebenher, die Spielregeln brauchen das Ergebnis aber sofort:
// Sie prüfen damit versiegelte Karten und Schiffe, während sie einen Zug nachrechnen.

const K = new Uint32Array(64), H0 = new Uint32Array(8);
{ let n = 0; for (let p = 2; n < 64; p++) { let prime = true; for (let q = 2; q * q <= p; q++) if (p % q === 0) { prime = false; break; } if (!prime) continue; const part = x => (x - Math.floor(x)) * 4294967296 >>> 0; if (n < 8) H0[n] = part(p ** (1 / 2)); K[n++] = part(p ** (1 / 3)); } }
const te = new TextEncoder(), W = new Uint32Array(64), HEX = Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, '0'));

/** Prüfsumme eines Textes als 64 Zeichen, genau wie `digest` in friends/crypt.js. */
export function sha(text) {
  const data = te.encode(text), size = (data.length + 9 + 63 >> 6) << 6, m = new Uint8Array(size), v = new DataView(m.buffer), h = H0.slice(); m.set(data); m[data.length] = 0x80; v.setUint32(size - 8, Math.floor(data.length / 0x20000000)); v.setUint32(size - 4, data.length << 3 >>> 0);
  for (let at = 0; at < size; at += 64) {
    for (let i = 0; i < 16; i++) W[i] = v.getUint32(at + i * 4);
    for (let i = 16; i < 64; i++) { const a = W[i - 15], b = W[i - 2]; W[i] = W[i - 16] + ((a >>> 7 | a << 25) ^ (a >>> 18 | a << 14) ^ a >>> 3) + W[i - 7] + ((b >>> 17 | b << 15) ^ (b >>> 19 | b << 13) ^ b >>> 10); }
    let [a, b, c, d, e, f, g, x] = h;
    for (let i = 0; i < 64; i++) {
      const t = x + ((e >>> 6 | e << 26) ^ (e >>> 11 | e << 21) ^ (e >>> 25 | e << 7)) + (e & f ^ ~e & g) + K[i] + W[i] | 0, u = ((a >>> 2 | a << 30) ^ (a >>> 13 | a << 19) ^ (a >>> 22 | a << 10)) + (a & b ^ a & c ^ b & c) | 0;
      x = g; g = f; f = e; e = d + t | 0; d = c; c = b; b = a; a = t + u | 0;
    }
    h[0] += a; h[1] += b; h[2] += c; h[3] += d; h[4] += e; h[5] += f; h[6] += g; h[7] += x;
  }
  let out = ''; for (const n of h) out += HEX[n >>> 24] + HEX[n >>> 16 & 255] + HEX[n >>> 8 & 255] + HEX[n & 255]; return out;
}
