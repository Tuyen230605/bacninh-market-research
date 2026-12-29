"""
Sound effects. Cuts the library samples to what the film uses, makes the film's own small sounds, and brings all of them to one level.
usage: FFMPEG=… SFX_LIBRARY=…/assets/audio python effects.py        → public/audio/sfx/*.wav and src/data/sfx-files.json
Which sound is heard when stands in src/data/sfx.json: a moment of the film (cue, phrase or second), a file and a level in dB.
"""
import json, os, re, subprocess, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from synth import *            # noqa: F401,F403
from synth import _band
import soundfile as sf

OUT = os.path.join(ROOT, 'public/audio/sfx'); os.makedirs(OUT, exist_ok=True)
LIB, FF = os.environ.get('SFX_LIBRARY', ''), os.environ.get('FFMPEG', 'ffmpeg')
# name in the film: sample in the library, seconds kept (from, to), low cut in Hz
SAMPLES = {
    'switch-sign': ('ui/switch-light', 0, 0.17, 0), 'tap': ('ui/switch-tap', 0, 0.35, 0), 'click': ('ui/switch-click-quick', 0, 0.45, 0),
    'crane': ('transition/swoosh-slow', 0.6, 4.4, 60), 'wave': ('light/stardust-swish', 0.1, 3.2, 0), 'beam': ('transition/air-whoosh-powerful', 0, 1.6, 0), 'whoosh-quick': ('transition/air-woosh-quick', 0, 1.4, 60),
    'whoosh-deep': ('transition/air-woosh-deep', 0, 2.7, 45), 'whoosh-fast': ('transition/whoosh-fast', 0.2, 1.3, 90), 'swirl': ('transition/whoosh-swirl', 0.5, 2.45, 90), 'throw': ('transition/wind-woosh-throw', 0, 0.9, 70), 'suck': ('transition/air-zoom-vacuum', 0.1, 0.9, 60), 'zoom': ('camera/zoom-air-fast', 0, 1.1, 90),
    'hit-low': ('impact/bass-hit-futuristic', 0, 2.0, 0), 'hit-short': ('impact/bass-hit-short', 0, 1.05, 0), 'thud': ('impact/hit-weak', 0, 0.55, 40), 'blow': ('impact/hit-blow', 0, 0.58, 40), 'reveal': ('impact/impact-cine-big', 0, 6.5, 0), 'stone': ('impact/gravel-fall-hit', 0, 1.1, 80),
    'glint': ('light/sparkle-touch', 0.1, 2.1, 0), 'aura': ('light/light-aura', 0.2, 4.2, 0), 'shimmer': ('light/shimmer-sparkle-sweep', 0.2, 2.8, 120),
    'sheet-a': ('paper/paper-slide', 0, 0.75, 90), 'sheet-b': ('paper/paper-page-turn-big', 0, 0.8, 90), 'sheet-c': ('paper/paper-page-turn', 0, 0.42, 0), 'card': ('paper/paper-move-quick', 0, 0.88, 0), 'wrap': ('paper/paper-crumple-quick', 0, 0.9, 0), 'tiles': ('paper/paper-slice-quick', 0, 0.34, 0),
    'grains': ('fluid/sand-swish', 0, 1.5, 0), 'drop': ('fluid/water-drop-cave', 0, 1.6, 0), 'marker': ('text/marker-pen-line', 0, 0.7, 0), 'snap': ('transition/transition-snap', 0, 0.45, 0),
}
files = {}


def save(name, x, source, peak=None, top=-14.0):
    """Every file is as loud as the others at its loudest 10 ms; the table then says how loud it is in the film."""
    e = np.sqrt(np.convolve((x ** 2).mean(1), np.ones(480) / 480, 'same')); x = x * db(top) / e.max(); m = np.abs(x).max()
    if m > db(-3): x = limit(x, -3.0, 0.002, 0.03)
    n = int(0.05 * SR); x = x.copy(); x[:96] *= np.linspace(0, 1, 96)[:, None]; x[-n:] *= np.linspace(1, 0, n)[:, None] ** 1.5
    sf.write(os.path.join(OUT, name + '.wav'), x, SR, 'PCM_16'); files[name] = dict(peak=round(float(e.argmax() / SR) if peak is None else peak, 3), dur=round(len(x) / SR, 3), source=source)


def tap(seed, v=1.0):
    """A fingertip on wood."""
    r = np.random.default_rng(seed); t = np.arange(int(0.09 * SR)) / SR; k = 1 + r.normal(0, 0.035); x = np.zeros_like(t)
    for f, d, a in ((410, 0.016, 0.8), (1180, 0.011, 1.0), (2660, 0.006, 0.55), (4300, 0.003, 0.3)): x += a * np.sin(2 * np.pi * f * k * t + r.uniform(0, 1)) * np.exp(-t / d)
    return ((x + 0.5 * _band(r.normal(size=len(t)), 1500, 7000) * np.exp(-t / 0.0022)) * np.minimum(1, t / 0.0006) * v).astype(np.float32)


def run(name, times, dur, what, wide=0.5, v=None):
    x = silence(dur)
    for i, q in enumerate(times): put(x, tap(i + len(name) * 100, (v[i] if v is not None else 1) * np.random.default_rng(i).uniform(0.7, 1)), q, 1, wide * np.sin(i * 2.4))
    save(name, x + 0.25 * room(x, 0.5, 0.006, 300, 9000), what, peak=0.0)


def crickets(dur, seed):
    """A warm night outside the shop: a few crickets, far away, and slow air."""
    r = np.random.default_rng(seed); x = silence(dur); t = np.arange(int(dur * SR)) / SR
    for c in range(5):
        f = r.uniform(4100, 5200); pan = r.uniform(-0.9, 0.9); b = r.uniform(0, 0.6); gap = r.uniform(0.62, 1.05); a = r.uniform(0.35, 1); n = int(r.integers(3, 6))
        while b < dur:
            for k in range(n):
                q = np.arange(int(0.026 * SR)) / SR; put(x, (np.sin(2 * np.pi * (f + r.normal(0, 14)) * q) * np.sin(np.pi * q / 0.026) ** 1.5 * a).astype(np.float32), b + k * 0.043, 0.5, pan)
            b += gap * r.uniform(0.92, 1.1) + (r.uniform(0.8, 2.2) if r.random() < 0.08 else 0)
    air = np.stack([_band(r.normal(size=len(t)), 120, 900) for _ in range(2)], 1) * (0.05 + 0.03 * np.sin(2 * np.pi * 0.11 * t + 1))[:, None]
    x = x * 0.5 + 0.9 * room(x, 1.1, 0.02, 900, 8000) + air.astype(np.float32); e = np.minimum(1, t / 1.6) * np.clip((dur - t) / 2.6, 0, 1)
    return (x * e[:, None]).astype(np.float32)


def main():
    credit = {}
    text = open(os.path.join(LIB, 'ATTRIBUTION.md'), encoding='utf-8').read()
    for m in re.finditer(r'^\| `([\w-]+)\.mp3` \| `sfx/([\w]+)/` \|(.*)$', text, re.M):
        url = re.search(r'https://assets\.mixkit\.co/\S+?\.mp3', m[3]); credit[m[2] + '/' + m[1]] = url and url[0]
    for name, (src, a, b, cut) in SAMPLES.items():
        if not credit.get(src): raise SystemExit('Không rõ nguồn: ' + src)
        r = subprocess.run([FF, '-loglevel', 'error', '-i', os.path.join(LIB, 'sfx', src + '.mp3'), '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True).stdout
        x = np.frombuffer(r, np.float32).reshape(-1, 2)[int(a * SR):int(b * SR)]; save(name, tilt(x, cut or None) if cut else x, credit[src], top=-11.0 if name in ('reveal', 'hit-low', 'hit-short') else -14.0)
    own = 'tự tạo (audio/effects.py)'; H = CUES['hits']
    reach = [2.7 * (i / 25) ** (1 / 1.25) for i in range(3, 26)]; run('count-99', [q - reach[0] for q in reach], 2.8, own)
    run('count-km', [1.9 * (1 - (1 - i / 30) ** (1 / 3)) for i in range(30)], 2.0, own, v=[0.6 + 0.4 * i / 30 for i in range(30)])
    run('count-22', [0.95 * i / 21 for i in range(22)], 1.1, own); run('count-7', [0.5 * i / 6 for i in range(7)], 0.65, own)
    r = np.random.default_rng(4); run('rain', np.sort(r.beta(1.3, 1.6, 54) * 2.3), 2.5, own, 0.9); run('labels', [0.12 * i for i in range(6)], 0.8, own); run('rows', [0.13 * i for i in range(6)], 0.85, own); run('knock', [0.0], 0.2, own, 0)
    # The detents of the weight bar: one tap for every 4 % that the hand passes.
    e = lambda q: 4 * q ** 3 if q < 0.5 else 1 - (-2 * q + 2) ** 3 / 2; k = lambda T, a, b: float(np.clip((T - a) / (b - a), 0, 1))
    d = lambda T: 0.4 + 0.265 * e(k(T, 75.36, 76.35)) if T < 76.45 else 0.665 - 0.595 * e(k(T, 76.5, 77.75)) if T < 77.9 else 0.07 + 0.23 * e(k(T, 77.85, 78.55))
    ts, last = [], int(d(75.3) / 0.04)
    for T in np.arange(75.3, 78.62, 0.004):
        if int(d(T) / 0.04) != last: last = int(d(T) / 0.04); ts.append(T - 75.3)
    run('ratchet', ts, 3.4, own, 0.15); save('night', crickets(11, 3), own, peak=0.0, top=-14)
    json.dump(files, open(os.path.join(ROOT, 'src/data/sfx-files.json'), 'w'), ensure_ascii=False, indent=1); print(len(files), 'tiếng', {k: v['peak'] for k, v in files.items()})


CUES = json.load(open(os.path.join(ROOT, 'src/data/cues.json')))
if __name__ == '__main__': main()
