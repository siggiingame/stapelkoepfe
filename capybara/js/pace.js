// Passt die Bildschärfe an das Gerät an, damit alles flüssig bleibt.

const STEPS = [3, 2, 1.5, 1.25], SLOW = 0.026;

class Pace {
  constructor() { this.i = 0; this.back = 0; this.before = 0; this.fixed = false; this.pause(); }
  get quality() { return STEPS[this.i]; }
  /** Nach einer Unterbrechung oder Umstellung kurz abwarten, bevor wieder gemessen wird. */
  pause() { this.rest = 0.7; this.n = this.sum = 0; }

  /** dt = Sekunden seit dem letzten Bild, sharp = tatsächliche Schärfe, change = wird nach einer Umstellung gerufen. */
  frame(dt, sharp, change) {
    if (this.fixed || dt > 0.25) return;
    if (this.rest > 0) { this.rest -= dt; return; }
    this.sum += dt; if (++this.n < 90 && (this.sum < 2 || this.n < 8)) return;
    const mean = this.sum / this.n; this.n = this.sum = 0;
    if (this.before) {
      // Hat die letzte Stufe nichts gebracht, liegt es nicht am Malen (zum Beispiel Stromsparmodus mit 30 Bildern). Dann lieber scharf.
      if (mean > this.before * 0.88) { this.i = this.back; this.fixed = true; change(); return; }
      this.before = 0;
    }
    if (mean < SLOW) return;
    const j = STEPS.findIndex((q, k) => k > this.i && q < sharp - 0.01); if (j < 0) { this.fixed = true; return; }
    this.before = mean; this.back = this.i; this.i = j; this.pause(); change();
  }
}
export { Pace };
export const pace = new Pace();
