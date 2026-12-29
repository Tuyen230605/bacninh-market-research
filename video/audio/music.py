"""
The film's own music, 100 BPM, F major / D minor pentatonic. usage: SOUNDFONT=… python music.py out_folder

Three ideas hold it together:
  the question  D5 D5 G5  "Đi đâu trước?"   hangs in the air (bar 6), comes back at night (scene 8)
  the answer    C5 C5 F5                     lands on the home note: at the logo (28.8 s), at Phương Liễu (120 s), at the end (124.8 s)
  six notes     Bb F C G D A                 one for each layer that drops on the stack; together they are the chord that opens into the logo
Times are beats (0.6 s) from the start of the film and match src/data/cues.json.
"""
import json, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from synth import *            # noqa: F401,F403
from synth import _band
import soundfile as sf

OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'audio', 'stems')
CUES = json.load(open(os.path.join(ROOT, 'src/data/cues.json'))); H = {k: v / BEAT for k, v in CUES['hits'].items()}
TOTAL = CUES['total']; BEATS = round(TOTAL / BEAT)
os.makedirs(OUT, exist_ok=True)
rnd = np.random.default_rng(12)

# ------------------------------------------------------------ harmony: (beat, beats, bass, chord)
HARMONY = [
    (0, 8, 'D2', 'D3 A3 E4'), (8, 4, 'D2', 'D3 A3 E4 F4'), (12, 4, 'Bb1', 'F3 A3 D4 F4'), (16, 4, 'G1', 'Bb3 D4 F4 A4'), (20, 3.8, 'A1', 'A3 D4 E4 G4'),
    (24, 3, 'D2', 'D3 A3 D4 F4'), (27, 3, 'C2', 'C3 G3 C4 E4'), (30, 4, 'G1', 'G3 Bb3 D4 F4'), (34, 4, 'Bb1', 'F3 A3 C4 D4'), (38, 5, 'G1', 'D3 Bb3 D4 F4'), (43, 4.7, 'Bb1', 'Bb3 F4 C5'),
    (48, 4, 'F1', 'F3 C4 F4 A4'), (52, 4, 'E1', 'G3 C4 E4 G4'), (56, 4, 'D1', 'F3 A3 C4 F4'), (60, 4, 'Bb1', 'F3 Bb3 C4 D4'), (64, 4, 'A1', 'F3 A3 C4 F4'), (68, 2, 'Bb1', 'F3 Bb3 D4 F4'), (70, 2, 'C2', 'G3 C4 D4 G4'),
    *[(72 + 4 * i, 4, *c) for i, c in enumerate([('D1', 'F3 A3 C4 F4'), ('Bb1', 'F3 A3 D4 F4'), ('F1', 'F3 A3 C4 G4'), ('E1', 'G3 C4 E4 G4'), ('D1', 'F3 A3 C4 F4'), ('Bb1', 'F3 A3 D4 F4'), ('A1', 'F3 A3 C4 F4'), ('C2', 'G3 C4 E4 G4'),
                                                  ('G1', 'F3 Bb3 D4 A4'), ('Bb1', 'F3 A3 D4 F4'), ('C2', 'G3 C4 D4 G4')])],
    (116, 4, 'D1', 'F3 C4 E4 A4'), (120, 4, 'Bb1', 'F3 A3 D4 F4'), (124, 4, 'G1', 'F3 Bb3 D4 A4'), (128, 4, 'C2', 'G3 Bb3 D4 G4'), (132, 2, 'Bb1', 'F3 Bb3 D4 F4'), (134, 2, 'C2', 'G3 C4 E4 G4'), (136, 2, 'D2', 'F3 A3 D4 F4'), (138, 2, 'F1', 'F3 A3 C4 F4'),
    (140, 4, 'G1', 'F3 Bb3 D4 A4'), (144, 4, 'A1', 'G3 C4 E4 A4'), (148, 4.4, 'Bb1', 'F3 A3 D4 F4'),
    (153, 4, 'F1', 'F3 A3 C4 G4'), (157, 4, 'E1', 'G3 C4 E4 G4'), (161, 4, 'D1', 'F3 A3 C4 F4'), (165, 4, 'Bb1', 'F3 A3 C4 D4'), (169, 4.6, 'C2', 'G3 Bb3 C4 F4'),
    (174, 4, 'F1', 'F3 A3 C4 D4'), (178, 2, 'E1', 'G3 C4 E4'), (180, 2, 'F1', 'F3 A3 C4'), (182, 2, 'G1', 'F3 Bb3 D4'), (184, 2, 'C2', 'G3 Bb3 E4'), (186, 2, 'D1', 'F3 A3 D4'), (188, 4, 'Bb1', 'F3 A3 D4 F4'), (192, 2, 'C2', 'G3 C4 E4 G4'),
    (194, 3, 'Bb1', 'F3 A3 C4 D4'), (197, 3, 'G1', 'F3 Bb3 D4 A4'), (200, 2, 'A1', 'F3 A3 C4 F4'), (202, 2, 'Bb1', 'F3 Bb3 D4 F4'), (204, 2, 'C2', 'G3 C4 E4 G4'), (206, 1.8, 'Bb1', 'Bb3 F4 C5'),
    (208, 4, 'F1', 'F3 C4 F4 A4'), (212, 2, 'Bb1', 'F3 Bb3 D4 F4'), (214, 2, 'C2', 'G3 C4 E4 G4'), (216, 2, 'F1', 'F3 C4 F4 A4'),
]
def chord_at(b):
    for q in reversed(HARMONY):
        if b >= q[0] - 1e-6: return q
notes = lambda s: [N(x) for x in s.split()]
def new(): return silence(TOTAL)

# ------------------------------------------------------------ drums
KICK, SOFT, BOOM = kick(), kick(True), boom()
def drums():
    k, c, h, sh, big = new(), new(), new(), new(), new(); kicks = []
    def K(b, g=1.0, soft=False): put(k, SOFT if soft else KICK, b * BEAT, g); kicks.append((b, g * (0.5 if soft else 1)))
    def groove(a, b, hats=0.8, full=True, clapg=0.8, soft=False):
        for q in range(int(a), int(b)):
            p = q % 4
            if p in (0, 2): K(q, 1.0 if p == 0 else 0.86, soft)
            if p == 1 and full and q + 0.75 < b: K(q + 0.75, 0.55, soft)
            if p in (1, 3): put(c, clap(q), q * BEAT, clapg * (1 if p == 1 else 0.92))
            for s in range(4):
                if q + s / 4 >= b: continue
                put(sh, shaker(q * 4 + s), (q + s / 4) * BEAT + (0.012 if s % 2 else 0), hats * (0.55, 0.28, 0.8, 0.34)[s] * rnd.uniform(0.85, 1.1), 0.35)
            put(h, hat(False, q), (q + 0.5) * BEAT, 0.62 * hats, -0.3)
            if p == 3 and hats > 0.7: put(h, hat(True, q), (q + 0.5) * BEAT, 0.34, -0.3)
    # The heart of the hook: four slow pulses, each a little closer.
    for b, g in ((8, 0.5), (12, 0.6), (16, 0.7), (20, 0.85)): put(big, BOOM, b * BEAT, g * 0.7)
    # Three pieces, each with its own blow.
    for b in (24, 27, 30): put(big, BOOM, b * BEAT, 0.95); K(b, 0.9)
    for b in (25.5, 28.5, 31.5, 33): K(b, 0.5, True)
    # Six layers land: every blow is stronger than the one before.
    for i, q in enumerate(('plate1', 'plate2', 'plate3', 'plate4', 'plate5', 'plate6')): K(H[q], 0.5 + i * 0.08)
    put(big, boom(92, 29, 3.4, 0.25), 48 * BEAT, 1.15); K(48, 1.0)
    for b in range(52, 70, 4):
        K(b, 0.8, True); K(b + 2.5, 0.42, True); put(c, clap(b), (b + 2) * BEAT, 0.42)
        for s in range(8):
            if b + s / 2 < 70: put(h, hat(False, b * 8 + s), (b + s / 2) * BEAT, 0.3 if s % 2 else 0.18, -0.25)
    for i in range(8): put(c, clap(i), (70 + i / 4) * BEAT, 0.1 + i * 0.05)
    put(big, boom(84, 32, 2.2), 72 * BEAT, 0.8)
    groove(72, 91.5); K(95, 1); groove(95, 106)
    groove(106, 114, 0.55, False, 0.55); put(big, boom(80, 34, 2), 106 * BEAT, 0.5)
    for i in range(6): put(c, clap(20 + i), (114.5 + i / 4) * BEAT, 0.12 + 0.06 * i)
    # Hands on: only a clean, dry pulse.
    groove(116, 131.5, 0.5, False, 0.3, True)
    for b in (132, 134, 136, 138): K(b, 0.9); put(c, clap(b), (b + 1) * BEAT, 0.45)
    for b in range(140, 151, 2): K(b, 0.6, True); put(h, hat(False, b), (b + 1) * BEAT, 0.35, -0.2); put(h, hat(False, b + 1), (b + 1.5) * BEAT, 0.2, 0.2)
    for b in np.arange(157, 172.5, 0.5): put(sh, shaker(int(b * 2)), b * BEAT, 0.42 if b % 1 else 0.24, 0.25)
    # Specialities: a frame drum under the wood.
    for b in range(174, 194): K(b, 0.62 if b % 2 == 0 else 0.34, True)
    # The last way: heart, steps, arrival.
    for b in (194, 197): put(big, BOOM, b * BEAT, 0.5)
    put(big, boom(96, 33, 2.4, 0.2), 200 * BEAT, 0.9); K(200, 0.9); put(big, boom(80, 34, 2), 202 * BEAT, 0.6)
    for b in (201, 202, 203, 204, 205): K(b, 0.6, True); put(h, hat(False, b), (b + 0.5) * BEAT, 0.3, -0.25)
    for i in range(6): K(206 + i / 3, 0.35 + 0.1 * i)
    put(big, boom(96, 29, 3.6, 0.3), 208 * BEAT, 1.25); K(208, 1.0)
    groove(209, 216, 0.75); K(216, 0.9); put(big, boom(84, 29, 2.6), 216 * BEAT, 0.8)
    return dict(kick=k, clap=c, hat=h, shaker=sh, boom=big), kicks

def side(kicks, depth=0.55, tau=0.13):
    """The chords breathe with the kick."""
    t = np.arange(int(round(TOTAL * SR))) / SR; g = np.ones_like(t)
    for b, a in kicks:
        i = int(b * BEAT * SR); m = min(len(t), i + int(0.7 * SR)); q = np.maximum(0, t[i:m] - b * BEAT); g[i:m] = np.minimum(g[i:m], 1 - depth * min(1, a) * np.exp(-(q / tau) ** 1.6))
    return g[:, None].astype(np.float32)

# ------------------------------------------------------------ electronic parts
def low():
    x = new()
    for b, d, root, _ in HARMONY:
        m = N(root); m = m + 12 if m < N('E1') else m
        if b < 24: put(x, bass(m, d, 0.5, 0.5), b * BEAT, 0.5 if b < 8 else 0.62)
        elif b < 34:
            for q in np.arange(b, b + d, 0.5): put(x, bass(m + (12 if (q - b) % 1.5 == 1 else 0), 0.42, 1.2), q * BEAT, 0.75 if q == b else 0.55)
        elif b < 48: put(x, bass(m, d, 0.6, 0.3), b * BEAT, 0.62)
        elif b < 72 or 153 <= b < 174 or 194 <= b < 200: put(x, bass(m, d - 0.1, 0.7, 0.25), b * BEAT, 0.75 if b < 72 else 0.5)
        elif b < 116 or 208 <= b < 216:
            if b == 92: put(x, bass(m, 3, 0.5, 0.3), b * BEAT, 0.6); d = 1; b = 95
            for o, l, up, g in ((0, 0.7, 0, 1), (0.75, 0.5, 0, 0.75), (1.5, 0.45, 12, 0.6), (2.5, 0.45, 0, 0.85), (3.25, 0.6, 7 if (m - 29) % 12 != 11 else 12, 0.6)):
                if o < d: put(x, bass(m + up, min(l, d - o), 1.1), (b + o) * BEAT, g * 0.85)
        elif b < 153: put(x, bass(m, min(d, 1.4), 0.7, 0.2), b * BEAT, 0.72); (d > 2) and put(x, bass(m, 0.8, 0.7, 0.2), (b + 2.5) * BEAT, 0.5)
        elif b < 194:
            for o in np.arange(0, d, 1.0): put(x, bass(m + (7 if o % 2 else 0) + 12 * (m < 30), 0.55, 0.8), (b + o) * BEAT, 0.6)
        else: put(x, bass(m, d, 0.8, 0.3), b * BEAT, 0.7)
    return x

def pads(part=0, of=1):
    x = new()
    for i, (b, d, root, ch) in enumerate(HARMONY):
        if i % of != part: continue
        cut = 650 if b < 8 else 900 if b < 20 else 1000 if b < 43 else 1700 if b < 72 else 1500 if b < 106 else 1900 if b < 116 else 1000 if b < 153 else 1100 if b < 174 else 1200 if b < 194 else 1000 if b < 200 else 1500 if b < 208 else 2300
        g = 0.8 if b < 24 else 0.7 if b < 34 else 0.9 if b < 48 else 1.0 if b < 72 else 0.82 if b < 116 else 0.62 if b < 153 else 0.95 if b < 174 else 0.42 if b < 194 else 0.9 if b < 208 else 1.12
        put(x, pad(notes(ch), d, cut, i, attack=3.2 if b == 0 else 0.04 if b in (48, 72, 200, 208) else 0.35, release=0.12 if b in (43, 206) else 0.7), b * BEAT, g)
    return x

def arps():
    """Sixteenth plucks: the thinking of the machine. While the weight bar is dragged, the hand on it also opens and closes this sound."""
    x = new(); order = (0, 2, 1, 3, 2, 0, 3, 1); cache = {}
    def drag(T):
        e = lambda q: 4 * q ** 3 if q < 0.5 else 1 - (-2 * q + 2) ** 3 / 2; r = lambda a, b: float(np.clip((T - a) / (b - a), 0, 1))
        return 0.4 + 0.265 * e(r(75.36, 76.35)) if T < 76.45 else 0.665 - 0.595 * e(r(76.5, 77.75)) if T < 77.9 else 0.07 + 0.23 * e(r(77.85, 78.55))
    def P(b, m, g, br, pan):
        br = round(br, 1); key = (m, br)
        if key not in cache: cache[key] = pluck(m, 0.9, br)
        put(x, cache[key], b * BEAT, g * rnd.uniform(0.88, 1.08), pan)
    for b in np.arange(8, 20, 0.5):
        ch = notes(chord_at(b)[3]); k = int(b * 2); P(b, ch[order[k % 8] % len(ch)], 0.16 + 0.30 * (b - 8) / 12, 0.6 + 0.5 * (b - 8) / 12, 0.45 * (-1) ** k)
    for b in np.arange(24, 34, 0.5):
        ch = notes(chord_at(b)[3]); k = int((b - 24) * 2) % 6; P(b, ch[(0, 2, 3, 2, 1, 2)[k] % len(ch)] + 12, 0.5 if k == 0 else 0.34, 0.9, 0.4 * (-1) ** k)
    for a, e, g, br, step in ((52, 70, 0.30, 0.8, 0.5), (70, 72, 0.4, 1.0, 0.25), (72, 92, 0.42, 1.0, 0.25), (92, 95, 0.24, 0.5, 0.5), (95, 106, 0.42, 1.05, 0.25), (106, 115, 0.32, 0.9, 0.5), (116, 131.5, 0.34, 0.9, 0.25), (132, 140, 0.3, 0.9, 0.5), (140, 151, 0.26, 0.7, 0.5), (155, 172, 0.2, 0.75, 0.5), (200, 206, 0.32, 0.9, 0.5), (208, 216, 0.42, 1.1, 0.25)):
        for b in np.arange(a, e, step):
            ch = notes(chord_at(b)[3]); k = int(round(b / step)); q = br
            if 125.4 < b < 131: s = drag(b * BEAT); q = 0.45 + 1.3 * s
            if step == 0.25 and k % 8 in (3, 6) and a in (116,): continue
            P(b, ch[order[k % 8] % len(ch)] + 12, g * (1.15 if k % 4 == 0 else 0.85), q, 0.55 * np.sin(k * 0.9))
    return x

# ------------------------------------------------------------ sampled instruments
def score():
    S = {k: [] for k in ('tranh', 'piano', 'strings', 'slow', 'horn', 'choir', 'vibes', 'glock', 'harp', 'pizz', 'flute', 'wood', 'taiko', 'marimba', 'cym')}
    def line(part, start, text, v=78, legato=0.95):
        """'D5 .5 G5 1 - 1' = note, beats, …; '-' rests."""
        b = start; w = text.split()
        for n, d in zip(w[::2], w[1::2]):
            d = float(d)
            if n != '-': S[part].append((b, d * legato, N(n), v))
            b += d
        return b
    def hold(part, b, d, ch, v, roll=0.0):
        for i, m in enumerate(notes(ch)): S[part].append((b + i * roll, d - i * roll, m, v))
    # --- 1 hook: night, one lit window, then the whole province
    line('tranh', 2, 'D4 2 A4 1', 62); line('tranh', 5.25, 'F4 1.25 E4 1.5', 40); line('piano', 0.98, 'D3 3', 40)
    for i, n in enumerate('D4 F4 G4 A4 C5 D5 F5 A5'.split()): S['harp'].append((8 + i * 0.25, 1.6, N(n), 48 + i * 4)); S['tranh'].append((8 + i * 0.25, 1.0, N(n), 44 + i * 4))
    hold('slow', 8, 4, 'D3 A3 E4 F4', 46); hold('slow', 12, 4, 'Bb2 F3 A3 D4', 56); hold('slow', 16, 4, 'G2 D3 Bb3 F4 A4', 68); hold('slow', 20, 3.7, 'A2 E3 A3 D4 G4', 76)
    hold('vibes', H['beam1'], 2, 'F5 C6', 74, 0.04); hold('vibes', H['beam2'], 2, 'A5 E6', 78, 0.04)
    line('tranh', 20, 'D5 .5 D5 .5 G5 2.8', 92); line('harp', 20, 'D5 .5 D5 .5 G5 2.6', 66); line('pizz', 20, 'D4 .5 D4 .5 G4 1', 70)
    for b in (21, 22, 23): S['wood'].append((b, 0.2, N('A4'), 40))
    # --- 2 three loose pieces
    for b, ch in ((24, 'D3 A3 D4 F4 D5'), (27, 'C3 G3 C4 E4 C5'), (30, 'G2 D3 Bb3 F4 Bb4')):
        hold('piano', b, 1.6, ch, 84); hold('strings', b, 0.5, ch, 88); S['taiko'].append((b, 1, N('D3'), 108)); hold('tranh', b, 1, ch.split()[-1] + ' ' + ch.split()[-1][:-1] + '4', 78, 0.06)
    for b in np.arange(24, 34, 0.5):
        q = chord_at(b); S['pizz'].append((b, 0.3, N(q[2]) + 12, 78 if (b - 24) % 3 == 0 else 54)); S['pizz'].append((b, 0.3, notes(q[3])[1], 60 if (b - 24) % 1.5 == 0 else 42))
    for b in (25.5, 28.5, 31.5): S['taiko'].append((b, 0.6, N('A2'), 62))
    line('piano', 34, 'D5 1.5 A4 1.5 F4 1 - 1 D5 1 Bb4 1 F4 2', 50); hold('slow', 34, 4, 'Bb2 F3 A3 D4', 46); hold('slow', 38, 5, 'G2 D3 Bb3 F4', 48)
    for q, n in zip(('plate1', 'plate2', 'plate3', 'plate4', 'plate5', 'plate6'), ('Bb3', 'F4', 'C5', 'G5', 'D6', 'A6')):
        b = H[q]; d = 47.8 - b
        for p, v, o in (('piano', 88, 0), ('vibes', 86, 0), ('strings', 74, -12), ('tranh', 80, 0 if n[0] in 'BFCG' else -12)): S[p].append((b, d, N(n) + o, v))
    for i, b in enumerate(np.arange(45, 47.8, 0.25)): S['taiko'].append((b, 0.3, N('D3'), 40 + i * 6))
    # --- 3 the logo: the answer
    hold('strings', 48, 3.9, 'F2 C3 F3 A3 C4 F4 A4 C5', 104); hold('choir', 48, 3.9, 'F3 A3 C4 F4', 92); S['cym'].append((48, 4, 49, 104)); S['taiko'] += [(48, 2, N('D3'), 120), (48, 2, N('A2'), 112)]
    line('horn', 48, 'C4 .5 C4 .5 F4 3', 96); line('glock', 48, 'C5 .5 C5 .5 F5 2', 82); line('tranh', 48, 'C5 .5 C5 .5 F5 2', 96); line('harp', 48, 'F4 .125 A4 .125 C5 .125 F5 .125 A5 .125 C6 .125 F6 1.5', 78)
    for b, d, ch, v in ((52, 4, 'E2 C3 G3 C4 E4', 66), (56, 4, 'D2 A2 F3 C4 F4', 64), (60, 4, 'Bb2 F3 C4 D4', 66), (64, 4, 'A2 F3 C4 F4 A4', 70), (68, 2, 'Bb2 F3 Bb3 D4 F4', 80), (70, 1.9, 'C3 G3 C4 D4 G4', 92)): hold('slow', b, d, ch, v)
    for b, ch in ((52, 'C4 E4 G4'), (56, 'A3 C4 F4'), (60, 'Bb3 D4 F4'), (64, 'A3 C4 F4'), (68, 'Bb3 D4 F4')): hold('piano', b, 2, ch, 56); hold('piano', b + 2.5, 1.4, ch, 46)
    line('piano', 53, '- 0 A5 .5 G5 .5 E5 1', 50)
    line('tranh', 58.5, 'A5 .5 G5 .5 F5 .5', 60); line('tranh', 63, 'C5 .5 D5 .5 F5 1', 64); line('tranh', 69.5, 'A5 .5', 60)
    # --- 4 the flight: a riff for the gaps, not for the words
    S['cym'] += [(72, 4, 49, 88), (95, 3, 49, 66)]
    line('tranh', 72, 'F5 .5 D5 .25 C5 .25 D5 .5 F5 .5', 84); line('tranh', 80.5, 'C5 .5 F5 .25 G5 .25 A5 .5 G5 .5 F5 .5', 72); line('tranh', 83, 'E5 .5 G5 .5 C6 .75', 82)
    line('tranh', 88.5, 'D5 .5 F5 .25 G5 .25 A5 .75 C6 .5 A5 .75', 74); line('tranh', 95, 'A5 .5 C6 .25 A5 .25 F5 .5', 84); line('tranh', 99, 'G5 .25 A5 .25 C6 .5', 66)
    for b in np.arange(83, 92, 0.5):
        ch = notes(chord_at(b)[3]); k = int(b * 2) % 4; S['marimba'].append((b, 0.4, ch[(0, 2, 1, 3)[k]] + 12, 62 if k == 0 else 48))
    # Points drop on the map: a loose shower of the five notes.
    five = notes('C6 A5 G5 F5 D5 C5 A4 G4 F4')
    for i in range(30): S['pizz'].append((100.8 + i * 0.19 + rnd.normal(0, 0.03), 0.3, five[int(rnd.integers(0, 9))] + (12 if rnd.random() < 0.2 else 0), int(46 + 24 * rnd.random())))
    for b, d, ch, v in ((72, 4, 'D3 A3 C4 F4', 50), (76, 4, 'Bb2 F3 D4 F4', 50), (80, 4, 'F3 A3 C4 G4', 50), (84, 4, 'E3 G3 C4 E4', 52), (88, 4, 'D3 A3 C4 F4', 54), (92, 3, 'Bb2 F3 D4', 40), (95, 1, 'Bb2 F3 D4 F4', 60), (96, 4, 'A2 F3 C4 F4', 56), (100, 4, 'C3 G3 E4 G4', 58), (104, 2, 'G2 F3 Bb3 D4', 58)): hold('slow', b, d, ch, v)
    # Knocking-off time.
    for b, d, ch, v in ((106, 2, 'G2 F3 Bb3 D4 A4', 74), (108, 4, 'Bb2 F3 A3 D4 F4', 76), (112, 3.7, 'C3 G3 C4 D4 G4', 80)): hold('slow', b, d, ch, v)
    line('horn', 106, 'A3 2 C4 1 D4 3 C4 1 G3 2.5', 60); line('tranh', 106.2, 'A5 .75 F5 .5 D5 .75', 70)
    # --- 5 hands on
    S['cym'].append((116, 3, 49, 48))
    for b in (116, 120, 124, 128): hold('vibes', b, 1.2, chord_at(b)[3], 50); hold('vibes', b + 1.5, 0.8, chord_at(b)[3], 40)
    # Four ways to count, one place on top: the harmony moves, F stays.
    for b in (132, 134, 136, 138): hold('piano', b, 1.7, chord_at(b)[3], 70); S['glock'].append((b, 1.5, N('F6') - 12, 72)); S['vibes'].append((b, 1.6, N('F5'), 84)); S['pizz'].append((b, 0.4, N(chord_at(b)[2]) + 12, 80))
    # Two places side by side: question on the left, answer on the right.
    line('marimba', 140.5, 'A3 .5 D4 .5 F4 .5 - .5 A4 .5 D5 .5 F5 .5', 60); line('marimba', 144.5, 'C4 .5 E4 .5 G4 .5 - .5 C5 .5 E5 .5 G5 .5', 58)
    hold('slow', 140, 4, 'G2 F3 Bb3 D4', 44); hold('slow', 144, 4, 'A2 G3 C4 E4', 46); hold('slow', 148, 4.4, 'Bb2 F3 A3 D4 F4', 58); hold('vibes', H['count2'] + 0.6, 2.4, 'F5 A5 C6', 78, 0.12)
    # --- 6 plain words: piano and strings
    for b, d, ch, v in ((153, 4, 'F2 C3 A3 C4 G4', 54), (157, 4, 'E2 C3 G3 C4', 52), (161, 4, 'D2 A2 F3 C4', 54), (165, 4, 'Bb2 F3 A3 D4', 58), (169, 4.7, 'C3 G3 Bb3 F4', 60)): hold('slow', b, d, ch, v)
    for b, l, r in ((153, 'F2 C3', 'A3 C4 G4'), (157, 'E2 C3', 'G3 C4 E4'), (161, 'D2 A2', 'F3 A3 C4'), (165, 'Bb2 F3', 'A3 C4 D4'), (169, 'C3 G3', 'Bb3 D4 F4')):
        hold('piano', b, 3.6, l, 58, 0.5)
        for i, m in enumerate(notes(r)): S['piano'].append((b + 1 + i * 0.5, 2.4 - i * 0.4, m, 60))
    line('piano', 153, 'C5 .5 C5 .5 F5 1.5', 74); line('piano', 157.2, 'E5 .75 D5 .5', 60); line('piano', 163, 'A5 .5 G5 .5 F5 1', 70); line('piano', 166.4, 'C5 .5 F5 1', 66); line('piano', 172.6, 'G5 .5 A5 .75', 72)
    # --- 7 specialities: zither, bamboo flute, wood
    line('tranh', 174, 'C5 .5 D5 .25 F5 .25 G5 .5 F5 .5 D5 .5 C5 .5 A4 .75 - .25 C5 .5 D5 .5 F5 .5 G5 .25 A5 .25 C6 .5', 88)
    for b, run in ((180, 'F5 .25 A5 .25 C6 .5 - .25 A5 .25 G5 .25 F5 .25'), (182, 'G5 .25 Bb5 .25 D6 .5 - .25 Bb5 .25 A5 .25 G5 .25'), (184, 'E5 .25 G5 .25 C6 .5 - .25 Bb5 .25 G5 .25 E5 .25'), (186, 'D5 .25 F5 .25 A5 .5 - .25 C6 .25 A5 .25 F5 .25')): line('tranh', b, run, 88)
    line('tranh', 188, 'F5 .25 G5 .25 A5 .25 C6 .25 D6 1 C6 .5 A5 .5 G5 .5 F5 .5 G5 .5 A5 .5 C6 1', 86)
    line('flute', 176, 'A5 1.5 G5 .5 F5 1 G5 .5 A5 .5', 54); line('flute', 188, 'D5 .5 F5 .5 A5 1.5 G5 .5 F5 1 G5 .5 A5 .5 C6 1', 72)
    for b in (174, 180, 182, 184, 186, 188): S['cym'].append((b, 2, 53, 40 if b != 188 else 58)); hold('pizz', b, 0.4, chord_at(b)[3], 76)
    for b in np.arange(174, 193.5, 0.5):
        k = int((b - 174) * 2) % 8
        if k in (0, 2, 3, 5, 6): S['wood'].append((b, 0.15, N('C5') if k in (0, 5) else N('G4'), 74 if k == 0 else 56))
        ch = notes(chord_at(b)[3]); S['marimba'].append((b, 0.35, ch[(0, 1, 2, 1)[k % 4] % len(ch)], 56))
    hold('slow', 188, 4, 'Bb2 F3 A3 D4 F4', 62); hold('slow', 192, 2, 'C3 G3 C4 E4 G4', 74)
    # --- 8 the answer
    hold('slow', 194, 3, 'Bb2 F3 A3 D4', 50); hold('slow', 197, 3, 'G2 D3 Bb3 F4', 52); line('tranh', 196.6, 'D5 .4 D5 .4 G5 1.6', 62); line('piano', 194, 'D3 2.5', 42)
    for i, n in enumerate('C6 A5 G5 F5 D5 C5 A4 G4 F4'.split()): S['harp'].append((198.9 + i * 0.12, 0.6, N(n), 60 - i))
    S['taiko'] += [(200, 1.5, N('D3'), 112), (202, 1, N('A2'), 88)]; S['cym'].append((200, 3, 49, 70))
    line('tranh', 200, 'C5 .5 C5 .5 F5 1', 90); line('glock', 200, 'C5 .5 C5 .5 F5 1', 66); hold('vibes', 202, 1.8, 'D5 F5 Bb5', 80, 0.05)
    for b, d, ch, v in ((200, 2, 'A2 F3 A3 C4 F4', 74), (202, 2, 'Bb2 F3 Bb3 D4 F4', 78), (204, 2, 'C3 G3 C4 E4 G4', 86)): hold('slow', b, d, ch, v)
    for i, n in enumerate(('Bb3', 'F4', 'C5', 'G5', 'D6', 'A6')):
        b = 206 + i / 3
        for p, v, o in (('piano', 82, 0), ('vibes', 82, 0), ('strings', 78, -12), ('harp', 80, 0)): S[p].append((b, 207.85 - b, N(n) + o, v + i * 3))
        S['taiko'].append((b, 0.3, N('D3'), 60 + i * 9))
    hold('strings', 208, 3.95, 'F2 C3 F3 A3 C4 F4 A4 C5', 110); hold('strings', 212, 1.95, 'Bb2 F3 Bb3 D4 F4 Bb4 D5', 104); hold('strings', 214, 1.95, 'C3 G3 C4 E4 G4 C5 E5', 106); hold('strings', 216, 1.6, 'F2 C3 F3 A3 C4 F4 A4 C5 F5', 110)
    hold('choir', 208, 4, 'F3 A3 C4 F4', 100); hold('choir', 212, 2, 'F3 Bb3 D4 F4', 96); hold('choir', 214, 2, 'G3 C4 E4 G4', 98); hold('choir', 216, 1.6, 'F3 A3 C4 F4 A4', 102)
    S['cym'] += [(208, 5, 49, 112), (216, 3, 57, 104)]; S['taiko'] += [(208, 2, N('D3'), 122), (208, 2, N('A2'), 116), (216, 2, N('D3'), 118)]
    tune = 'C5 .5 C5 .5 F5 2 A5 .5 G5 .5 F5 .5 D5 .5 F5 .5 A5 .5 G5 .5 C6 1 A5 .5 F5 1.8'
    line('horn', 208, tune.replace('6', '5x').replace('5 ', '4 ').replace('5x', '5'), 98); line('tranh', 208, tune, 98); line('glock', 208, tune, 74); line('flute', 212, 'D5 .5 F5 .5 A5 .5 G5 .5 C6 1 A5 .5 F5 1.8', 66)
    line('harp', 208, ' '.join(f'{n} .125' for n in 'F4 A4 C5 F5 A5 C6 F6 A6'.split()), 84); line('harp', 216, ' '.join(f'{n} .125' for n in 'F4 A4 C5 F5 A5 C6'.split()) + ' F6 1.2', 86)
    return S

INSTRUMENT = dict(tranh=(107, zither), piano=(0, None), strings=(48, None), slow=(49, None), horn=(60, None), choir=(52, None), vibes=(11, None), glock=(9, None), harp=(46, None), pizz=(45, None), flute=(77, flute), wood=(115, None), taiko=(116, None), marimba=(12, None))
# Loudness of every part where it sounds, its place from left to right, its share of hall and echo.
MIX = dict(kick=(-20, 0, .02, 0), clap=(-30, 0, .16, 0), hat=(-41, 0, .05, 0), shaker=(-39.5, 0, .05, 0), boom=(-23, 0, .10, 0), bass=(-22, 0, 0, 0), pad=(-27, 0, .25, 0), arp=(-29, 0, .22, .30),
           tranh=(-24.5, .12, .30, .18), piano=(-26, -.08, .26, 0), strings=(-24, 0, .34, 0), slow=(-28, 0, .34, 0), horn=(-28, -.15, .40, 0), choir=(-29, 0, .45, 0), vibes=(-29, .2, .35, .15), glock=(-33, .1, .35, 0), harp=(-29, -.25, .35, .1),
           pizz=(-31.5, .2, .25, 0), flute=(-28, -.2, .40, .1), wood=(-37, .3, .22, 0), taiko=(-26, 0, .30, 0), marimba=(-32, -.3, .22, 0), cym=(-31, 0, .20, 0), rise=(-27, 0, .10, 0))
CUT = dict(pad=(170, 9000), arp=(260, 12000), tranh=(170, None), piano=(95, None), strings=(55, 12500), slow=(75, 9500), horn=(110, 8000), choir=(160, 7000), vibes=(180, None), glock=(500, None), harp=(120, None), pizz=(90, None), flute=(300, 9000), wood=(260, None), marimba=(150, None), cym=(320, None), clap=(250, None))

# The hand on the fader over the whole piece: (beat, dB). Quiet night, step by step to the logo, calm for the plain words, wide open at the end.
RIDE = [(0, -7), (8, -5), (20, -2), (24, 0), (33.5, 0), (34, -2), (43, -1), (47.8, 1.5), (48, 1), (52, 0), (72, 0), (92, -1), (95, 0), (116, 0), (117, -0.5), (152, -1), (153, -2.5), (173, -2.5), (174, -2), (194, -2), (195, -2.5), (200, -1.5), (207.8, 0), (208, -0.6), (218, -0.6)]

def risers():
    x = new()
    for a, b, lo, hi, tone, g in ((21, 24, 240, 5200, None, 0.5), (43, 47.8, 240, 9000, 'D3', 1.0), (69, 72, 400, 9500, None, 0.7), (93, 95, 500, 8000, None, 0.45), (104.4, 106, 400, 6000, None, 0.35), (114, 116, 400, 7000, None, 0.4), (178.6, 180, 500, 8000, None, 0.3), (198.8, 200, 300, 6500, None, 0.45), (205, 207.85, 260, 9500, 'F3', 1.0)):
        put(x, riser(b - a, lo, hi, int(a), N(tone) if tone else None), a * BEAT, g)
    return x

def main():
    from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
    import time; t0 = time.time(); d, kicks = drums(); S = score(); stems = dict(d)
    with ProcessPoolExecutor(14) as ex:
        jobs = {k: ex.submit(play, INSTRUMENT[k][0], v, TOTAL, 0, False, i + 3, 0.004 if k in ('taiko', 'pizz', 'strings') else 0.006, INSTRUMENT[k][1]) for i, (k, v) in enumerate(S.items()) if k in INSTRUMENT and v}
        jobs['cym'] = ex.submit(play, 0, S['cym'], TOTAL, 0, True, 99, 0.0); jobs['bass'] = ex.submit(low); wide = [ex.submit(pads, i, 8) for i in range(8)]; jobs['arp'] = ex.submit(arps); jobs['rise'] = ex.submit(risers)
        for k, j in jobs.items(): stems[k] = j.result()
        stems['pad'] = sum(j.result() for j in wide)
    print('dựng', round(time.time() - t0, 1), 's'); pump = side(kicks); wet, rep = new(), new(); dry = {}
    ride = (10 ** (np.interp(np.arange(len(wet)) / SR / BEAT, *zip(*RIDE)) / 20)).astype(np.float32)[:, None]
    def seat(k):
        lv, pan, hall, ec = MIX[k]; lo, hi = CUT.get(k, (None, None)); x = level(tilt(stems[k], lo, hi), lv)
        if pan: x = np.stack([x[:, 0] * (1 - max(0, pan)), x[:, 1] * (1 + min(0, pan))], 1).astype(np.float32) * (1 + abs(pan) / 3)
        if k in ('pad', 'arp', 'bass', 'slow'): x = x * (pump if k != 'slow' else 0.5 + 0.5 * pump)
        return k, x * ride
    with ThreadPoolExecutor(8) as ex:
        for k, x in ex.map(seat, stems): dry[k] = x; wet += x * MIX[k][2]; rep += x * MIX[k][3]
    # A short wait before the two great arrivals: the room stops too.
    hush = np.ones(len(wet), np.float32); t = np.arange(len(wet)) / SR
    for b in (48, 208): hush *= 1 - 0.85 * np.clip(np.minimum((t - (b * BEAT - 0.13)) / 0.03, (b * BEAT - t) / 0.004), 0, 1).astype(np.float32)
    fx = room(wet + 0.35 * echo(rep), 2.1) * 3.0 + echo(rep) * 0.9
    groups = dict(rhythm=('kick', 'clap', 'hat', 'shaker', 'boom', 'taiko', 'wood', 'cym'), low=('bass',), chords=('pad', 'slow', 'strings', 'choir', 'horn', 'piano', 'vibes'), lines=('tranh', 'flute', 'glock', 'harp', 'pizz', 'marimba', 'arp', 'rise'))
    full = sum(dry.values()) + fx * hush[:, None]; full = tilt(full, 28)
    with ThreadPoolExecutor(4) as ex: list(ex.map(lambda q: sf.write(os.path.join(OUT, f'm-{q[0]}.wav'), sum(dry[k] for k in q[1]), SR, 'PCM_24'), groups.items()))
    sf.write(os.path.join(OUT, 'm-room.wav'), fx * hush[:, None], SR, 'PCM_24'); np.save(os.path.join(OUT, 'music-raw.npy'), full)
    print('đỉnh:', '  '.join(f'{k} {20*np.log10(np.abs(x).max()+1e-9):.0f}' for k, x in dry.items()))
    print('trộn', round(time.time() - t0, 1), 's'); print('tất cả', round(lufs(full), 1), 'LUFS, đỉnh', round(true_peak(full), 1)); 
    for q in CUES['scenes']: a, b = CUES['scenes'][q]; print(f'{q:9s}', round(lufs(full[int(a * SR):int(b * SR)]), 1))

if __name__ == '__main__': main()
