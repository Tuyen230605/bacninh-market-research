"""Small sound workshop of the film: sampled instruments, synthesis, rooms and levels. Everything is seeded, so two runs give the same file."""
import os
import numpy as np
from scipy import signal
from scipy.ndimage import minimum_filter1d, uniform_filter1d
import pyloudnorm

SR = 48000
BEAT = 0.6                      # 100 BPM: the picture is cut on this grid
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_STEP = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def N(name):
    """'Bb3' → MIDI number."""
    k = _STEP[name[0]]; i = 1
    while name[i] in '#b': k += 1 if name[i] == '#' else -1; i += 1
    return k + 12 * (int(name[i:]) + 1)


def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
def db(x): return 10 ** (x / 20)
def silence(sec): return np.zeros((int(round(sec * SR)), 2), np.float32)


def put(dst, src, sec, gain=1.0, pan=0.0):
    """Adds a mono or stereo sound at a moment. pan −1 … 1, equal power."""
    i = int(round(sec * SR))
    if src.ndim == 1:
        a = (pan + 1) * np.pi / 4; src = np.stack([src * np.cos(a) * 1.414, src * np.sin(a) * 1.414], 1)
    s = max(0, -i); e = min(len(src), len(dst) - i)
    if e > s: dst[i + s:i + e] += (src[s:e] * gain).astype(np.float32)


# ---------------------------------------------------------------- sampled instruments
_sf = {}


def play(program, notes, total, bank=0, drums=False, seed=1, human=0.006, bend=None, tail=4.0):
    """
    notes: (beat, beats long, midi, velocity 0–127). `bend` (cents over time after each note starts) turns the wheel per note:
    each note then takes its own channel, so that ringing strings are not pulled along.
    """
    import tinysoundfont
    path = os.environ.get('SOUNDFONT', '')
    if not os.path.exists(path): raise SystemExit('Đặt biến SOUNDFONT trỏ tới MuseScore_General.sf3')
    s = tinysoundfont.Synth(samplerate=SR); sid = s.sfload(path)
    r = np.random.default_rng(seed); ch = 12 if bend else 1
    for c in range(ch):
        s.program_select(c, sid, 128 if drums else bank, program, drums)
        s.control_change(c, 91, 0); s.control_change(c, 93, 0)
        if bend: s.pitchbend_range(c, 2)
    ev = []
    for q, (b, d, m, v) in enumerate(sorted(notes)):
        t = max(0.0, b * BEAT + r.normal(0, human)); c = q % ch; v = int(np.clip(v + r.normal(0, 2.5), 1, 127))
        if bend:
            for k, cents in bend(d * BEAT, r): ev.append((t + k, 0, c, 'b', int(8192 + 8191 * np.clip(cents / 200, -1, 1))))
        ev.append((t, 1, c, 'on', m, v)); ev.append((t + max(0.03, d * BEAT), 2, c, 'off', m))
    ev.sort(key=lambda e: (e[0], e[1]))
    out = np.zeros((int(round((total + tail) * SR)), 2), np.float32); i = 0
    for e in ev:
        j = min(len(out), int(round(e[0] * SR)))
        if j > i: out[i:j] = np.frombuffer(s.generate(j - i), np.float32).reshape(-1, 2); i = j
        if e[3] == 'on': s.noteon(e[2], e[4], e[5])
        elif e[3] == 'off': s.noteoff(e[2], e[4])
        else: s.pitchbend(e[2], e[4])
    if i < len(out): out[i:] = np.frombuffer(s.generate(len(out) - i), np.float32).reshape(-1, 2)
    return out[:int(round(total * SR))]


def zither(dur, r):
    """Left hand on a đàn tranh: a short slide into the note, then a slow tremble."""
    out = [(0.0, -110 if r.random() < 0.3 else 0)]
    t = np.arange(0.012, min(max(dur, 0.35) + 0.5, 1.8), 0.012); slide = out[0][1]; rate = r.uniform(5.2, 6.0)
    for q in t: out.append((float(q), float(slide * np.exp(-q / 0.035) + 16 * np.clip((q - 0.16) / 0.3, 0, 1) * np.sin(2 * np.pi * rate * q))))
    return out


def flute(dur, r):
    t = np.arange(0, max(dur, 0.2), 0.012); rate = r.uniform(4.9, 5.5)
    return [(float(q), float(-70 * np.exp(-q / 0.045) + 18 * np.clip((q - 0.25) / 0.4, 0, 1) * np.sin(2 * np.pi * rate * q))) for q in t]


# ---------------------------------------------------------------- synthesis
def pluck(m, dur=1.2, bright=1.0, seed=0):
    """A string-like electronic pluck: high partials die first."""
    t = np.arange(int(dur * SR)) / SR; f = hz(m); r = np.random.default_rng(seed + m); x = np.zeros_like(t)
    for k in range(1, int(min(26, 11000 / f)) + 1):
        x += np.sin(2 * np.pi * f * k * (1 + 0.00004 * k * k) * t + r.uniform(0, 6.28)) / k ** (1.25 / bright) * np.exp(-t * (2.6 + 1.9 * k / bright))
    return (x * np.minimum(1, t / 0.0025)).astype(np.float32)


def pad(chord, beats, cutoff=1400, seed=0, attack=0.5, release=0.9, voices=5, spread=9):
    """Wide soft chord of detuned saws, built from partials: no aliasing, no moving filter."""
    dur = beats * BEAT; n = int((dur + release) * SR); t = np.arange(n) / SR; out = np.zeros((n, 2)); r = np.random.default_rng(seed)
    for m in chord:
        for v in range(voices):
            f = hz(m) * 2 ** ((spread * (v / (voices - 1) * 2 - 1) + r.normal(0, 1)) / 1200); a = (v / (voices - 1)) * np.pi / 2; x = np.zeros(n)
            for k in range(1, int(min(24, 9000 / f)) + 1):
                g = 1 / k / (1 + (f * k / cutoff) ** 3.2)
                if g > 0.0012: x += g * np.sin(2 * np.pi * f * k * t + r.uniform(0, 6.28))
            x *= 1 + 0.16 * np.sin(2 * np.pi * r.uniform(0.08, 0.22) * t + r.uniform(0, 6.28))
            out += np.stack([x * np.cos(a), x * np.sin(a)], 1)
    e = np.minimum(1, t / attack) ** 1.4 * np.clip((dur + release - t) / release, 0, 1) ** 1.6
    return (out * e[:, None] / len(chord) ** 0.6 / voices).astype(np.float32)


def bass(m, beats, drive=1.0, release=0.08):
    dur = beats * BEAT; n = int((dur + release) * SR); t = np.arange(n) / SR; f = hz(m); x = np.sin(2 * np.pi * f * t)
    for k in range(2, 9): x += 0.55 * drive / k * np.sin(2 * np.pi * f * k * t) * np.exp(-t * (2.0 + 1.6 * k))
    e = np.minimum(1, t / 0.006) * np.clip((dur + release - t) / release, 0, 1) * (0.72 + 0.28 * np.exp(-t * 7))
    return (np.tanh(x * 1.15) * e).astype(np.float32)


def kick(soft=False):
    t = np.arange(int(0.42 * SR)) / SR; f = 46 + (70 if soft else 118) * np.exp(-t / 0.028)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / (0.11 if soft else 0.13)) * np.minimum(1, t / 0.0012)
    if not soft: x += 0.16 * _band(np.random.default_rng(3).normal(size=len(t)), 1800, 6000) * np.exp(-t / 0.004)
    return np.tanh(x * 1.5).astype(np.float32)


def _band(x, lo, hi, order=2):
    return signal.sosfilt(signal.butter(order, [lo, min(hi, SR * 0.49)], 'band', fs=SR, output='sos'), x)


def clap(seed=0):
    r = np.random.default_rng(seed); t = np.arange(int(0.3 * SR)) / SR; e = np.zeros_like(t)
    for d in (0.0, 0.011, 0.021): e += np.where(t >= d, np.exp(-(t - d) / 0.006), 0)
    e += np.where(t >= 0.029, np.exp(-(t - 0.029) / 0.062), 0) * 0.85
    return (np.stack([_band(r.normal(size=len(t)), 900, 5200), _band(r.normal(size=len(t)), 900, 5200)], 1) * e[:, None] * 0.5).astype(np.float32)


def hat(open_=False, seed=0):
    r = np.random.default_rng(seed); t = np.arange(int((0.26 if open_ else 0.07) * SR)) / SR
    return (_band(r.normal(size=len(t)), 7600, 16500) * np.exp(-t / (0.07 if open_ else 0.014)) * 0.5).astype(np.float32)


def shaker(seed=0):
    r = np.random.default_rng(seed); t = np.arange(int(0.1 * SR)) / SR
    return (_band(r.normal(size=len(t)), 4200, 11000) * np.minimum(1, t / 0.022) * np.exp(-np.maximum(0, t - 0.022) / 0.018) * 0.4).astype(np.float32)


def boom(f0=78, f1=30, dur=2.4, tone=0.0):
    """Low hit under a reveal."""
    t = np.arange(int(dur * SR)) / SR; f = f1 + (f0 - f1) * np.exp(-t / 0.11); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / (dur * 0.24)) * np.minimum(1, t / 0.003)
    return np.tanh(1.7 * (x + tone * np.sin(2 * np.pi * np.cumsum(2 * f) / SR) * np.exp(-t / 0.18))).astype(np.float32)


def riser(beats, lo=300, hi=9000, seed=0, tone=None):
    """Noise that opens upwards and stops dead."""
    n = int(beats * BEAT * SR); t = np.linspace(0, 1, n); r = np.random.default_rng(seed); out = np.zeros((n, 2)); K = 9
    f = np.geomspace(lo, hi, K); pos = np.clip(t ** 1.25 * (K - 1), 0, K - 1.001)
    for c in range(2):
        z = r.normal(size=n)
        for k in range(K): out[:, c] += _band(z, f[k] * 0.72, f[k] * 1.4) * np.clip(1 - np.abs(pos - k), 0, 1)
    if tone:
        g = hz(tone) * 2 ** (t ** 2.2 * 1.0); w = np.sin(2 * np.pi * np.cumsum(g) / SR) + 0.4 * np.sin(4 * np.pi * np.cumsum(g) / SR); out += (w * 0.12)[:, None]
    return (out * (t ** 2.4)[:, None] * np.minimum(1, (1 - t) * n / (0.012 * SR))[:, None]).astype(np.float32)


# ---------------------------------------------------------------- room, echo, level
def room(x, rt=1.8, pre=0.018, lo=220, hi=7500, seed=5, width=1.0):
    """Only the reverberation of x, from a made-up hall."""
    r = np.random.default_rng(seed); n = int(rt * 1.15 * SR); t = np.arange(n) / SR; ir = np.zeros((n + int(pre * SR), 2))
    for c in range(2):
        z = r.normal(size=n); low = signal.sosfilt(signal.butter(1, 2600, 'low', fs=SR, output='sos'), z); high = z - low
        h = low * 10 ** (-3 * t / rt) + high * 10 ** (-3 * t / (rt * 0.45))
        h *= np.minimum(1, t / 0.012 + 0.15); ir[int(pre * SR):, c] = h
    ir = signal.sosfilt(signal.butter(2, [lo, hi], 'band', fs=SR, output='sos'), ir, axis=0); ir /= np.sqrt((ir ** 2).sum(0)).mean()
    mid = x.mean(1, keepdims=True); src = mid + (x - mid) * width
    return np.stack([signal.oaconvolve(src[:, c], ir[:, c])[:len(x)] for c in range(2)], 1).astype(np.float32)


def echo(x, beats=0.75, feed=0.42, taps=5, hi=4200):
    """Ping-pong repeats."""
    out = np.zeros_like(x); y = x.mean(1); sos = signal.butter(1, hi, 'low', fs=SR, output='sos'); d = int(beats * BEAT * SR)
    for k in range(1, taps + 1):
        y = signal.sosfilt(sos, y)
        if k * d < len(x): out[k * d:, k % 2] += (y[:len(x) - k * d] * feed ** k)
    return out


def tilt(x, lo=None, hi=None, order=2):
    if lo: x = signal.sosfilt(signal.butter(order, lo, 'high', fs=SR, output='sos'), x, axis=0)
    if hi: x = signal.sosfilt(signal.butter(order, hi, 'low', fs=SR, output='sos'), x, axis=0)
    return x.astype(np.float32)


def bell(x, f, gain, q=0.9):
    """One peaking band of an equaliser."""
    A = 10 ** (gain / 40); w = 2 * np.pi * f / SR; a = np.sin(w) / (2 * q); b = np.array([1 + a * A, -2 * np.cos(w), 1 - a * A]); d = np.array([1 + a / A, -2 * np.cos(w), 1 - a / A])
    return signal.lfilter(b / d[0], d / d[0], x, axis=0).astype(np.float32)


def lufs(x):
    if np.abs(x).max() < 1e-6: return -99.0
    return pyloudnorm.Meter(SR).integrated_loudness(x.astype(np.float64))


def level(x, target):
    """Gain so that the sounding parts of a stem have this loudness: the mix is written in numbers."""
    now = lufs(x)
    return x if now < -90 else (x * db(target - now)).astype(np.float32)


def short(x, win=0.4, hop=0.1):
    """Momentary loudness over time (K-weighted), in LUFS."""
    y = x.astype(np.float64)
    for f in pyloudnorm.Meter(SR)._filters.values(): y = np.stack([f.apply_filter(y[:, c]) for c in range(2)], 1)
    c = np.concatenate([[0], np.cumsum((y ** 2).sum(1))]); w, h = int(win * SR), int(hop * SR); i = np.arange(0, len(y) - w, h)
    return (i + w / 2) / SR, -0.691 + 10 * np.log10((c[i + w] - c[i]) / w + 1e-12)


def true_peak(x):
    return 20 * np.log10(max(np.abs(signal.resample_poly(x[:, c], 4, 1)).max() for c in range(2)) + 1e-9)


def limit(x, ceiling=-1.5, look=0.004, release=0.12):
    """Look-ahead limiter on true peaks: smooth, without clipping."""
    c = db(ceiling); up = np.max([np.abs(signal.resample_poly(x[:, k], 4, 1))[:len(x) * 4].reshape(-1, 4).max(1) for k in range(2)], 0)
    g = np.minimum(1, c / np.maximum(up, 1e-9)); L = int(look * SR); g = minimum_filter1d(g, 2 * L + 1)
    a = np.exp(-1 / (release * SR)); q = np.log(g); y = np.empty_like(q); s = 0.0
    # Release: the gain may fall at once and has to climb back slowly.
    for i in range(0, len(q), 48):
        m = q[i:i + 48].min(); s = m if m < s else s * a ** 48 + m * (1 - a ** 48); y[i:i + 48] = min(s, m) if m < s else s
    g = np.minimum(np.exp(uniform_filter1d(y, 2 * L + 1)), 1)
    return (x * np.minimum(g, uniform_filter1d(minimum_filter1d(np.minimum(1, c / np.maximum(up, 1e-9)), 2 * L + 1), 2 * L + 1) + 1e-9)[:, None]).astype(np.float32)
