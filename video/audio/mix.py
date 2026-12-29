"""
Voice, ducking and the level of the whole film. usage: python mix.py folder_with_music-raw.npy folder_with_phrases
Writes public/audio/voice.wav and public/audio/music.wav (already lowered under the voice). The film adds the effects from src/data/sfx.json itself;
here the same sum is made once more, only to measure it.
"""
import json, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from synth import *            # noqa: F401,F403
import soundfile as sf
from scipy.ndimage import minimum_filter1d, uniform_filter1d

MUSIC, PHRASES = sys.argv[1:3]
J = lambda p: json.load(open(os.path.join(ROOT, 'src/data', p), encoding='utf-8'))
CUES, SAID, FX, FILES = J('cues.json'), {p['id']: p for p in J('voice.json')}, J('sfx.json'), J('sfx-files.json')
TOTAL, FPS = CUES['total'], 30
VOICE_LUFS, MUSIC_GAIN, FX_GAIN = -14.9, -0.6, 0.0      # the three faders
CLEAR = 18.0                                            # dB that the voice stands above the music where words are understood (300–4000 Hz)
CEILING = -1.2                                          # true peak of the sum, dBTP


def moment(e):
    """The same rule as in src/sound.ts: a cue, a phrase ('6a1'), a word of it ('6a1.4') or a second."""
    a = e['at']
    if not isinstance(a, str): t = a
    elif a in CUES['hits']: t = CUES['hits'][a]
    elif a in CUES['scenes']: t = CUES['scenes'][a][0]
    else: p, _, w = a.partition('.'); t = CUES['voice'][p] + (SAID[p]['words'][int(w)][1] if w else SAID[p]['on'])
    return t + e['plus']


def voice():
    x = silence(TOTAL)
    for k, t in CUES['voice'].items(): put(x, sf.read(os.path.join(PHRASES, k + '.flac'), dtype='float32')[0], t, 0.7071)
    x = x + 0.03 * room(x, 0.42, 0.006, 260, 7000, 11)        # a small studio, hardly there
    return limit(level(x, VOICE_LUFS), -2.2, 0.003, 0.08)


def speaking():
    """1 while the narrator talks, 0 in the pauses. It falls before the first word and comes back slowly after the last one."""
    n = int(TOTAL * 200); on = np.zeros(n)
    for k, t in CUES['voice'].items(): on[int((t + SAID[k]['on'] - 0.10) * 200):int((t + SAID[k]['off'] + 0.22) * 200)] = 1
    y = np.zeros(n); s = 0.0
    for i in range(n - 1, -1, -1):                              # attack, seen from the future: 0.16 s ahead
        s = max(on[i], s * np.exp(-1 / (0.09 * 200))); y[i] = s
    s = 0.0; z = np.zeros(n)
    for i in range(n): s = y[i] if y[i] > s else s + (y[i] - s) * (1 - np.exp(-1 / (0.42 * 200))); z[i] = s
    return np.interp(np.arange(int(round(TOTAL * SR))) / SR, np.arange(n) / 200, z).astype(np.float32)[:, None]


def duck(x, k, spoken):
    """
    Three bands: the one in which words are understood steps back most. How far depends on the music: a full chord goes down further
    than a single string, so the voice keeps the same distance through the whole film.
    """
    def split(x, f): lo = signal.sosfiltfilt(signal.butter(2, f, 'low', fs=SR, output='sos'), x, axis=0).astype(np.float32); return lo, x - lo
    low, rest = split(x, 210); mid, high = split(rest, 5200); n = len(x) // 480; e = lambda y: (y[:n * 480] ** 2).mean(1).reshape(n, 480).mean(1)
    here = 10 * np.log10(uniform_filter1d(e(tilt(x, 300, 4000)), 160) + 1e-9); there = 10 * np.log10(e(tilt(spoken, 300, 4000))[k[:n * 480:480, 0] > 0.95].mean())
    d = np.clip(here - (there - CLEAR), 7, 22); d = np.interp(np.arange(len(x)), np.arange(n) * 480 + 240, uniform_filter1d(d, 80)).astype(np.float32)[:, None]
    return low * 10 ** (-0.55 * d * k / 20) + mid * 10 ** (-d * k / 20) + high * 10 ** (-0.75 * d * k / 20)


def give_way(m, rest):
    """Where the sum would pass the ceiling, the music gives in for some milliseconds; voice and effects stay as they are."""
    c = db(CEILING); up = lambda x: np.stack([signal.resample_poly(x[:, q], 4, 1) for q in range(2)], 1); M, R = up(m), up(rest); g = np.ones(len(M), np.float32)
    over = np.abs(M + R).max(1) > c; i = np.flatnonzero(over)
    room_ = np.clip((c - np.abs(R[i])) / np.maximum(np.abs(M[i]), 1e-6), 0, 1).min(1); g[i] = room_; g = g[:len(m) * 4].reshape(-1, 4).min(1); L = int(0.004 * SR)
    g = minimum_filter1d(g, 2 * L + 1); a = np.exp(-48 / (0.12 * SR)); q = g.reshape(-1)[:len(g) // 48 * 48].reshape(-1, 48).min(1); y = np.empty_like(q); s = 1.0
    for j, z in enumerate(q): s = z if z < s else s * a + z * (1 - a); y[j] = s
    y = np.concatenate([np.repeat(y, 48), np.full(len(m) - len(y) * 48, y[-1])]); return m * uniform_filter1d(np.minimum(y, g), 2 * L + 1)[:, None], len(i)


def effects():
    x = silence(TOTAL); cache = {}
    for e in FX:
        f = cache.setdefault(e['file'], sf.read(os.path.join(ROOT, 'public/audio/sfx', e['file'] + '.wav'), dtype='float32')[0])
        put(x, f, round((moment(e) - FILES[e['file']]['peak']) * FPS) / FPS, db(e['db'] + FX_GAIN))
    return x


def main():
    v, k, raw = voice(), speaking(), np.load(os.path.join(MUSIC, 'music-raw.npy')) * db(MUSIC_GAIN); t = np.arange(len(raw)) / SR
    m = limit(duck(raw, k, v) * np.clip((TOTAL - 0.05 - t) / 0.9, 0, 1)[:, None] ** 1.3, -3.0, 0.004, 0.14); e = effects(); m, hits = give_way(m, v + e); out = os.path.join(ROOT, 'public/audio')
    sf.write(os.path.join(out, 'voice.wav'), v, SR, 'PCM_24'); sf.write(os.path.join(out, 'music.wav'), m, SR, 'PCM_24')
    s = v + m + e; np.save(os.path.join(MUSIC, 'sum.npy'), s); sf.write(os.path.join(MUSIC, 'fx.wav'), e, SR, 'PCM_24')
    print(f"cả phim {lufs(s):.1f} LUFS, đỉnh thật {true_peak(s):.1f} dBTP | giọng {lufs(v):.1f}, nhạc {lufs(m):.1f}, hiệu ứng {lufs(e):.1f}, đỉnh {true_peak(v):.1f}/{true_peak(m):.1f}/{true_peak(e):.1f} | không nhạc {lufs(v + e):.1f} LUFS, {true_peak(v + e):.1f} dBTP")
    talk = k[:, 0] > 0.95; w = lambda x: 10 * np.log10((tilt(x, 300, 4000)[:, :] ** 2)[sel].mean() + 1e-12)
    for q, (a, b) in CUES['scenes'].items():
        sel = np.zeros(len(s), bool); sel[int(a * SR):int(b * SR)] = True; full = sel; sel = full & talk; r1 = w(v) - w(m); r2 = w(v) - w(e); sel = full & (k[:, 0] < 0.3); gap = lufs(m[sel]) if sel.sum() > SR else float('nan')
        print(f'{q:9s} giọng hơn nhạc {r1:5.1f} dB, hơn hiệu ứng {r2:5.1f} dB (300–4000 Hz); nhạc lúc ngơi lời {gap:6.1f} LUFS; cả cảnh {lufs(s[full]):6.1f}')
    up = np.abs(signal.resample_poly(s.max(1), 1, 1)); i = np.argsort(-np.abs(s).max(1))[:2000]; print('đỉnh ở giây', sorted({round(float(q) / SR, 1) for q in i})[:12])


if __name__ == '__main__': main()
