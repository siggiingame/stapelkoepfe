"""Schneidet die Sprachaufnahmen in einzelne Wörter und legt sie in audio/ und js/clips.js ab. Jeder Ordner ist eine Stimme.
Aufruf: python3 tools/stimme/bauen.py (braucht ffmpeg und numpy), danach npm run stamp.
schnitt.json nennt je Aufnahme die Wörter und ihre Anfangszeiten, stimme.json den Namen und den Platz in der Auswahl."""
import hashlib, json, subprocess, numpy as np
from pathlib import Path
HERE = Path(__file__).parent; ROOT = HERE.parent.parent; R = 44100

def load(D, f, tempo):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(D / f), '-af', f'atempo={tempo}', '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()

def voice(D):
    out, clips, at = [np.zeros(int(.3 * R), np.float32)], {}, .3
    for take in json.loads((D / 'schnitt.json').read_text()):
        a = load(D, take['datei'], take['tempo']); w = int(.01 * R); n = len(a) // w
        e = np.sqrt((a[:n * w].reshape(n, w) ** 2).mean(1))
            # Geschnitten wird mitten in der Pause vor dem nächsten Wort, sonst an der leisesten Stelle.
        still = np.flatnonzero(np.diff(np.concatenate([[0], (e < .01).astype(int), [0]]))); quiet = [(x, y) for x, y in zip(still[::2], still[1::2]) if y - x >= 8]
        cuts = [0]
        for s in take['anfang'][1:]:
            k = int(s / take['tempo'] * 100); near = [(min(y - x, 40) - abs(y - k), x, y) for x, y in quiet if k - 50 < y < k + 25 and x > cuts[-1]]
            lo = k - 12; cuts.append((max(near)[1] + max(near)[2]) // 2 if near else lo + int(np.argmin(e[lo:k + 6])))
        cuts.append(n)
        for name, i, j in zip(take['namen'], cuts, cuts[1:]):
            loud = np.flatnonzero(e[i:j] > max(.004, 2.5 * np.percentile(e, 3))); b, c = max(i, i + loud[0] - 2), min(j, i + loud[-1] + 7)
            x = a[b * w:c * w].copy(); f = int(.008 * R); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f)
            ex = e[i:j]; x *= .13 / np.sqrt((ex[ex > .02] ** 2).mean()); x = np.tanh(x * 1.1) / 1.1
            clips[str(name)] = [round(at, 3), round(len(x) / R, 3)]
            out += [x, np.zeros(int(.15 * R), np.float32)]; at += (len(x) + int(.15 * R)) / R
    file = f'{D.name}.mp3'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-b:a', '80k', '-ar', '44100', '-map_metadata', '-1', '-fflags', '+bitexact', str(ROOT / 'audio' / file)], input=np.concatenate(out).tobytes(), check=True)
    info = json.loads((D / 'stimme.json').read_text()); mark = hashlib.sha256((ROOT / 'audio' / file).read_bytes()).hexdigest()[:10]
    print(info['name'], len(clips), 'Aufnahmen', round(at), 's', 'kürzeste', min(clips.items(), key=lambda c: c[1][1]), 'längste', max(clips.items(), key=lambda c: c[1][1]))
    return info['platz'], D.name, {'name': info['name'], 'file': f'{file}?{mark}', 'clips': clips}

(ROOT / 'audio').mkdir(exist_ok=True)
voices = {k: v for _, k, v in sorted((voice(d) for d in HERE.iterdir() if (d / 'stimme.json').exists()), key=lambda v: v[0])}
(ROOT / 'js/clips.js').write_text('// Erzeugt von tools/stimme/bauen.py. Je Stimme: Wort → [Anfang, Länge] in Sekunden in der Tondatei.\nexport const VOICES = {\n' + ''.join(f'  {json.dumps(k)}: {json.dumps(v, separators=(",", ":"), ensure_ascii=False)},\n' for k, v in voices.items()) + '};\n')
