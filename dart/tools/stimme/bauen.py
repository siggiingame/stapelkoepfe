"""Schneidet die Sprachaufnahmen in einzelne Wörter und legt sie in audio/ansage.mp3 und js/clips.js ab.
Aufruf: python3 tools/stimme/bauen.py (braucht ffmpeg und numpy), danach npm run stamp.
schnitt.json nennt je Aufnahme die Wörter und ihre Anfangszeiten."""
import json, subprocess, numpy as np
from pathlib import Path
D = Path(__file__).parent; ROOT = D.parent.parent; R = 44100

def load(f, tempo):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(D / f), '-af', f'atempo={tempo}', '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()

out, clips, at = [np.zeros(int(.3 * R), np.float32)], {}, .3
for take in json.loads((D / 'schnitt.json').read_text()):
    a = load(take['datei'], take['tempo']); w = int(.01 * R); n = len(a) // w
    e = np.sqrt((a[:n * w].reshape(n, w) ** 2).mean(1))
    # Geschnitten wird an der leisesten Stelle kurz vor dem nächsten Wort.
    cuts = [0]
    for s in take['anfang'][1:]:
        k = int(s / take['tempo'] * 100); lo = k - 12; cuts.append(lo + int(np.argmin(e[lo:k + 6])))
    cuts.append(n)
    for name, i, j in zip(take['namen'], cuts, cuts[1:]):
        loud = np.flatnonzero(e[i:j] > max(.004, 2.5 * np.percentile(e, 3))); b, c = max(i, i + loud[0] - 2), min(j, i + loud[-1] + 7)
        x = a[b * w:c * w].copy(); f = int(.008 * R); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f)
        ex = e[i:j]; x *= .13 / np.sqrt((ex[ex > .02] ** 2).mean()); x = np.tanh(x * 1.1) / 1.1
        clips[str(name)] = [round(at, 3), round(len(x) / R, 3)]
        out += [x, np.zeros(int(.15 * R), np.float32)]; at += (len(x) + int(.15 * R)) / R
(ROOT / 'audio').mkdir(exist_ok=True)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-b:a', '56k', '-ar', '32000', '-map_metadata', '-1', str(ROOT / 'audio/ansage.mp3')], input=np.concatenate(out).tobytes(), check=True)
(ROOT / 'js/clips.js').write_text('// Erzeugt von tools/stimme/bauen.py: Wort → [Anfang, Länge] in Sekunden in audio/ansage.mp3.\nexport const CLIPS = ' + json.dumps(clips, separators=(',', ':')) + ';\n')
print(len(clips), 'Wörter', round(at), 's', 'kürzestes', min(clips.items(), key=lambda c: c[1][1]), 'längstes', max(clips.items(), key=lambda c: c[1][1]))
