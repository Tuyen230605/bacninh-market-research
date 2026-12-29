"""
Voice, effects, ducking and the level of the full film. usage: python mix.py folder_with_music-raw.npy folder_with_phrases
Writes public/audio/full/{voice,effects,music}.wav: the film only plays the three together. The rules and the numbers are those of the short film (../mix.py);
only the work is cut into pieces, because eleven minutes do not fit in memory as they are.
"""
import json, os, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from synth import *            # noqa: F401,F403
import soundfile as sf
from scipy.ndimage import minimum_filter1d, uniform_filter1d

MUSIC, PHRASES = sys.argv[1:3]
D = os.path.join(ROOT, 'src/full/data'); J = lambda p: json.load(open(os.path.join(D, p), encoding='utf-8'))
CUES, SAID, FX, M = J('cues.json'), {p['id']: p for p in J('voice.json')}, J('sfx.json'), J('moments.json')
FILES = json.load(open(os.path.join(ROOT, 'src/data/sfx-files.json'), encoding='utf-8'))
TOTAL, FPS, START = CUES['total'], 30, CUES['voice']
VOICE_LUFS, MUSIC_GAIN, FX_GAIN = -14.9, -0.6, 0.0      # the three faders
CLEAR = 18.0                                            # dB that the voice stands above the music where words are understood (300–4000 Hz)
FX_UNDER = 3.0                                          # dB that the effects step back while somebody speaks
CEILING = -1.2                                          # true peak of the sum, dBTP
TAKES = ['layers', 'tour', 'free', 'heritage', 'taste', 'review', 'chance', 'work', 'compare', 'radius', 'scores', 'dash', 'export', 'sources']
N_ = int(round(TOTAL * SR))


def moment(a):
    if not isinstance(a, str): return a
    if a.startswith('scene.'): e = a.endswith('>'); return CUES['scenes'][a[6:].rstrip('>')][1 if e else 0]
    if '.' in a:
        x = M
        for k in a.split('.'): x = x[int(k)] if isinstance(x, list) else x[k]
        return x
    p, _, w = a.partition(':')
    if p.endswith('>'): return START[p[:-1]] + SAID[p[:-1]]['off']
    if not w: return START[p] + SAID[p]['on']
    w = w.split(); L = [q[0].lower() for q in SAID[p]['words']]; k = next((k for k in range(len(L)) if all(k + j < len(L) and L[k + j].startswith(x) for j, x in enumerate(w))), None)
    if k is None: raise SystemExit(f'{a}: không có chữ này trong {L}')
    return START[p] + SAID[p]['words'][k][1]


def clicks():
    """Every press of the button that the recorder made, where the film shows it."""
    out = []
    for n in TAKES:
        t = J(f'take/{n}.json'); s = 'tour' if n == 'free' else 'carry' if n == 'export' else 'honest' if n == 'sources' else n; a, b = CUES['scenes'][s]
        if n == 'tour': b = moment('d14') - .1
        if n == 'free': a = moment('d14') - .1
        if n == 'export': b = moment('h24') - .3
        if n == 'taste': continue                        # its cuts are in the table
        out += [(c, n) for c in t['clicks'] if a < c < b]
    return out


def voice():
    x = silence(TOTAL)
    for k, t in START.items(): put(x, sf.read(os.path.join(PHRASES, k + '.flac'), dtype='float32')[0], t, 0.7071)
    x = x + 0.03 * room(x, 0.42, 0.006, 260, 7000, 11)        # a small studio, hardly there
    return pieces(lambda y: limit(y, -2.2, 0.003, 0.08), level(x, VOICE_LUFS))


def pieces(f, *xs, size=60, warm=3):
    """f over the film in pieces of a minute. Each piece starts some seconds early, so that filters and limiters have settled where it counts."""
    def one(i):
        a, b = i * size * SR, min(N_, (i + 1) * size * SR); p = max(0, a - warm * SR); q = min(N_, b + SR); return f(*[x[p:q] for x in xs])[a - p:a - p + b - a]
    with ThreadPoolExecutor(4) as ex: return np.concatenate(list(ex.map(one, range(int(np.ceil(N_ / (size * SR)))))))


def peak(x):
    with ThreadPoolExecutor(4) as ex: return max(ex.map(lambda i: true_peak(x[i:i + 60 * SR]), range(0, N_, 60 * SR)))


def speaking():
    """1 while the narrator talks, 0 in the pauses. It falls before the first word and comes back slowly after the last one."""
    n = int(TOTAL * 200); on = np.zeros(n)
    for k, t in START.items(): on[int((t + SAID[k]['on'] - 0.10) * 200):int((t + SAID[k]['off'] + 0.22) * 200)] = 1
    y = np.zeros(n); s = 0.0
    for i in range(n - 1, -1, -1): s = max(on[i], s * np.exp(-1 / (0.09 * 200))); y[i] = s
    s = 0.0; z = np.zeros(n)
    for i in range(n): s = y[i] if y[i] > s else s + (y[i] - s) * (1 - np.exp(-1 / (0.42 * 200))); z[i] = s
    return np.interp(np.arange(N_) / SR, np.arange(n) / 200, z).astype(np.float32)[:, None]


def duck(x, k, there):
    """Three bands: the one in which words are understood steps back most, and a full chord further than a single string."""
    def split(x, f): lo = signal.sosfiltfilt(signal.butter(2, f, 'low', fs=SR, output='sos'), x, axis=0).astype(np.float32); return lo, x - lo
    low, rest = split(x, 210); mid, high = split(rest, 5200); here = 10 * np.log10(uniform_filter1d(energy(tilt(x, 300, 4000)), 160) + 1e-9)
    d = np.clip(here - (there - CLEAR), 7, 22); d = np.interp(np.arange(len(x)), np.arange(len(d)) * 480 + 240, uniform_filter1d(d, 80)).astype(np.float32)[:, None]
    return low * 10 ** (-0.55 * d * k / 20) + mid * 10 ** (-d * k / 20) + high * 10 ** (-0.75 * d * k / 20)


def energy(y): n = len(y) // 480; return (y[:n * 480] ** 2).mean(1).reshape(n, 480).mean(1)


def give_way(m, rest):
    """Where the sum would pass the ceiling, the music gives in for some milliseconds; voice and effects stay as they are."""
    c = db(CEILING); up = lambda x: np.stack([signal.resample_poly(x[:, q], 4, 1) for q in range(2)], 1); Q, R = up(m), up(rest); g = np.ones(len(Q), np.float32); i = np.flatnonzero(np.abs(Q + R).max(1) > c)
    if not len(i): return m
    g[i] = np.clip((c - np.abs(R[i])) / np.maximum(np.abs(Q[i]), 1e-6), 0, 1).min(1); g = g[:len(m) * 4].reshape(-1, 4).min(1); L = int(0.004 * SR)
    g = minimum_filter1d(g, 2 * L + 1); a = np.exp(-48 / (0.12 * SR)); q = g[:len(g) // 48 * 48].reshape(-1, 48).min(1); y = np.empty_like(q); s = 1.0
    for j, z in enumerate(q): s = z if z < s else s * a + z * (1 - a); y[j] = s
    y = np.concatenate([np.repeat(y, 48), np.full(len(m) - len(y) * 48, y[-1])]); return m * uniform_filter1d(np.minimum(y, g), 2 * L + 1)[:, None]


def effects(k):
    x = silence(TOTAL); cache = {}; log = []; r = np.random.default_rng(3)
    def one(t, file, d, what):
        f = cache.get(file)
        if f is None: f = cache[file] = sf.read(os.path.join(ROOT, 'public/audio/sfx', file + '.wav'), dtype='float32')[0]
        put(x, f, max(0, round((t - FILES[file]['peak']) * FPS) / FPS), db(d + FX_GAIN)); log.append((round(t, 2), file, round(d, 1), what))
    for e in FX:
        n = e.get('n', 1)
        for i in range(n): one(moment(e['at']) + e['plus'] + i * e.get('step', 0), e['file'], e['db'] + (r.uniform(-2, 1.5) if n > 3 else 0), e['what'])
    for t, n in clicks(): one(t, 'click', -10 + r.uniform(-1, .5), f'Bấm chuột trong cảnh {n}')
    json.dump(sorted(log), open(os.path.join(D, 'sfx-log.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    return x * 10 ** (-FX_UNDER * k / 20), len(log)


def main():
    v, k = voice(), speaking(); raw = np.load(os.path.join(MUSIC, 'music-raw.npy'), mmap_mode='r')[:N_]; t = np.arange(N_) / SR
    there = 10 * np.log10(energy(pieces(lambda y: tilt(y, 300, 4000), v))[k[:N_ // 480 * 480:480, 0] > 0.95].mean())
    m = pieces(lambda x, q: limit(duck(x * db(MUSIC_GAIN), q, there), -3.0, 0.004, 0.14), raw, k) * (np.clip((TOTAL - 0.05 - t) / 0.9, 0, 1)[:, None] ** 1.3).astype(np.float32)
    e, count = effects(k); e = pieces(lambda y, z: give_way(y, z), e, v); rest = v + e; m = pieces(give_way, m, rest); out = os.path.join(ROOT, 'public/audio/full'); os.makedirs(out, exist_ok=True)
    for n, x in (('voice', v), ('music', m), ('effects', e)): sf.write(os.path.join(out, n + '.wav'), x, SR, 'PCM_24')
    s = rest + m; np.save(os.path.join(MUSIC, 'sum.npy'), s); print(f"{count} tiếng động | cả phim {lufs(s):.1f} LUFS, đỉnh thật {peak(s):.1f} dBTP | giọng {lufs(v):.1f}, nhạc {lufs(m):.1f}, hiệu ứng {lufs(e):.1f}, đỉnh {peak(v):.1f}/{peak(m):.1f}/{peak(e):.1f} | không nhạc {lufs(rest):.1f} LUFS, {peak(rest):.1f} dBTP")
    talk = k[:, 0] > 0.95; V, U, W = (pieces(lambda y: tilt(y, 300, 4000), x) for x in (v, m, e)); w = lambda x, sel: 10 * np.log10((x[sel] ** 2).mean() + 1e-12)
    for q, (a, b) in CUES['scenes'].items():
        i, j = int(a * SR), int(b * SR); tk = talk[i:j]; free = k[i:j, 0] < 0.3; V1, U1, W1 = V[i:j], U[i:j], W[i:j]; z = lufs(m[i:j][free]) if free.sum() > SR else float('nan')
        print(f'{q:9s} ' + (f'giọng hơn nhạc {w(V1, tk) - w(U1, tk):5.1f} dB, hơn hiệu ứng {w(V1, tk) - w(W1, tk):5.1f} dB; ' if tk.any() else ' ' * 49) + f'nhạc lúc ngơi lời {z:6.1f} LUFS; cả cảnh {lufs(s[i:j]):6.1f}')
    # The weakest second of the guide against everything else: a word that could drown.
    n = N_ // SR; r = [(w(V[i * SR:(i + 1) * SR], slice(None)) - w(U[i * SR:(i + 1) * SR] + W[i * SR:(i + 1) * SR], slice(None)), i) for i in range(n) if talk[i * SR:(i + 1) * SR].mean() > .9]; print('giây yếu nhất', [(i, round(float(d), 1)) for d, i in sorted(r)[:12]])


if __name__ == '__main__': main()
