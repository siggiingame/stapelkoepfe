// Rechnet die Bilderkennung neben der Oberfläche, damit nichts ruckelt.
import { findBoard, polish } from './calibrate.js';
import { Detector } from './detect.js';

let det = null;
onmessage = ({ data: m }) => {
  if (m.type === 'find') { const r = findBoard({ data: new Uint8ClampedArray(m.px), width: m.w, height: m.h }); postMessage({ type: 'found', ask: m.ask, r }); }
  else if (m.type === 'polish') { const r = polish({ data: new Uint8ClampedArray(m.px), width: m.w, height: m.h }, m.H); postMessage({ type: 'found', ask: m.ask, r }); }
  else if (m.type === 'set') det = new Detector(m.H, m.w, m.h, m.cam);
  else if (m.type === 'reset') det?.reset();
  else if (m.type === 'hold') { if (det) det.hold = m.on; }
  else if (m.type === 'frame') {
    if (!det || m.w !== det.w || m.h !== det.h) { postMessage({ type: 'state', state: 'start', events: [], darts: 0 }); return; }
    const { state, events } = det.push(new Uint8ClampedArray(m.px));
    postMessage({ type: 'state', state, darts: det.darts.filter(d => !d.gone).length, events: events.map(({ px, ...e }) => e) });
  }
};
