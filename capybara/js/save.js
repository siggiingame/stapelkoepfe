// Speichert den Spielstand auf dem Gerät. Von jedem Start bleibt eine Sicherung.

import { restore } from './state.js';

const KEY = 'capybande-spielstand', SAFE = 'capybande-sicherung';

function read(key, now) { try { return restore(JSON.parse(localStorage.getItem(key)), now); } catch { return null; } }

export function load(now) {
  const s = read(KEY, now);
  if (s) { try { localStorage.setItem(SAFE, localStorage.getItem(KEY)); } catch { /* kein Platz */ } return s; }
  return read(SAFE, now);
}

let timer = 0, extra = null;
/** Meldet eine zweite Ablage an, die jeden gespeicherten Stand mitbekommt. */
export const alsoSave = fn => { extra = fn; };
export function write(s) {
  clearTimeout(timer); timer = 0; if (!s.capys.length) return false;
  s.rev++; s.savedAt = Date.now(); extra?.(s);
  try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; }
}
/** Speichert in Kürze, auch bei vielen Änderungen nur einmal. Geschrieben wird der Stand, der dann gilt. */
export function soon(current) { if (!timer) timer = setTimeout(() => write(current()), 900); }
export function wipe() { clearTimeout(timer); timer = 0; try { localStorage.removeItem(KEY); localStorage.removeItem(SAFE); } catch { /* egal */ } }
