"""
Music of the full film, 100 BPM, F major / D minor pentatonic. usage: SOUNDFONT=… python music.py out_folder

The same two ideas as in the short film:
  the question  D5 D5 G5   hangs in the air: at "Mở ở đâu?", before the weights, and at the start of the last scene
  the answer    C5 C5 F5   lands: at the name, at the end of every flight between two stations, at Phương Liễu, at the end
  six notes     Bb F C G D A   one per layer: when the sheets land, when the guide names them, and when they close into the mark
Every chapter has its own colour (PARTS). Nothing here has a fixed second: scenes, words and hits come from src/full/data.
"""
import json, os, sys, time
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from synth import *            # noqa: F401,F403
from synth import _band
import soundfile as sf

DATA = os.path.join(ROOT, 'src/full/data'); J = lambda n: json.load(open(os.path.join(DATA, n), encoding='utf-8'))
CUES, SAID, M = J('cues.json'), {p['id']: p for p in J('voice.json')}, J('moments.json')
TOTAL = CUES['total']; SC = {k: (a / BEAT, b / BEAT) for k, (a, b) in CUES['scenes'].items()}; START = CUES['voice']
at = lambda i: (START[i] + SAID[i]['on']) / BEAT
end = lambda i: (START[i] + SAID[i]['off']) / BEAT
def say(i, w):
    w = w.lower().split(); L = [q[0].lower() for q in SAID[i]['words']]; k = next(k for k in range(len(L)) if all(k + j < len(L) and L[k + j].startswith(x) for j, x in enumerate(w))); return (START[i] + SAID[i]['words'][k][1]) / BEAT
sec = lambda s: s / BEAT
snap = lambda b, g=2: round(b / g) * g
notes = lambda s: [N(x) for x in s.split()]
rnd = np.random.default_rng(21)

# ------------------------------------------------------------ colours: how a stretch of the film is played
PROG = dict(
    wonder=[('D2', 'D3 A3 E4 F4'), ('Bb1', 'F3 A3 D4 F4'), ('F2', 'F3 A3 C4 G4'), ('C2', 'G3 C4 E4 G4')],
    bright=[('F1', 'F3 A3 C4 G4'), ('E1', 'G3 C4 E4 G4'), ('D1', 'F3 A3 C4 F4'), ('Bb1', 'F3 A3 C4 D4')],
    drive=[('D1', 'F3 A3 C4 F4'), ('Bb1', 'F3 A3 D4 F4'), ('F1', 'F3 A3 C4 G4'), ('C2', 'G3 C4 E4 G4')],
    think=[('G1', 'F3 Bb3 D4 A4'), ('A1', 'G3 C4 E4 A4'), ('Bb1', 'F3 A3 D4 F4'), ('C2', 'G3 C4 D4 G4')],
    hands=[('D1', 'F3 C4 E4 A4'), ('A1', 'F3 A3 C4 F4'), ('Bb1', 'F3 A3 D4 F4'), ('C2', 'G3 Bb3 D4 G4')],
    plain=[('F1', 'F3 A3 C4 G4'), ('E1', 'G3 C4 E4 G4'), ('D1', 'F3 A3 C4 F4'), ('Bb1', 'F3 A3 C4 D4'), ('G1', 'F3 Bb3 D4 A4'), ('C2', 'G3 Bb3 C4 F4')],
    old=[('F1', 'F3 A3 C4 D4'), ('D1', 'F3 A3 D4 F4'), ('G1', 'F3 Bb3 D4 G4'), ('C2', 'G3 C4 D4 G4')],
    engine=[('D1', 'D3 A3 D4 F4'), ('C2', 'E3 G3 C4 G4'), ('Bb1', 'D3 F3 Bb3 F4'), ('A1', 'E3 A3 C4 G4')],
)
# drums, bass, sixteenths (step, level, brightness), pads (level, brightness), and who plays along
STYLE = dict(
    glass=dict(p='wonder', drums='heart', low='long', arp=(0.5, .20, .7), pad=(.85, 1000), play=('slow', 'vibes'), fill=.7, ride=-3),
    doors=dict(p='bright', drums='light', low='walk', arp=(0.5, .26, .8), pad=(.8, 1300), play=('slow', 'piano'), fill=.5, ride=-1.5),
    launch=dict(p='bright', drums='light', low='walk', arp=(0.5, .3, .9), pad=(.85, 1500), play=('slow', 'marimba'), fill=.8, ride=-1),
    drive=dict(p='drive', drums='full', low='riff', arp=(0.25, .36, .95), pad=(.82, 1500), play=('slow',), fill=.8, ride=-.5),
    street=dict(p='think', drums='half', low='long', arp=(0.5, .24, .7), pad=(.9, 1000), play=('slow', 'piano'), fill=.6, ride=-2),
    crowd=dict(p='drive', drums='full', low='riff', arp=(0.25, .34, 1.0), pad=(.8, 1600), play=('slow', 'pizz', 'marimba'), fill=.6, ride=-.6),
    gold=dict(p='bright', drums='half', low='long', arp=(0.5, .3, .9), pad=(1.0, 1700), play=('slow', 'horn', 'harp'), fill=.3, ride=-1),
    free=dict(p='bright', drums='brush', low='bounce', arp=(0.5, .22, .8), pad=(.55, 1200), play=('marimba', 'pizz'), fill=.9, ride=-1.5),
    old=dict(p='old', drums='wood', low='bounce', arp=None, pad=(.42, 1100), play=('marimba', 'flute'), fill=1.0, ride=-1.5),
    feast=dict(p='old', drums='feast', low='bounce', arp=None, pad=(.4, 1200), play=('marimba', 'pizz', 'flute'), fill=0, ride=-.8),
    magic=dict(p='wonder', drums='none', low='long', arp=(0.5, .24, .8), pad=(.9, 1300), play=('slow', 'harp'), fill=.8, ride=-2),
    pulse=dict(p='hands', drums='pulse', low='step', arp=(0.5, .26, .8), pad=(.62, 1000), play=('piano', 'pizz'), fill=.7, ride=-1.5),
    cards=dict(p='think', drums='half', low='long', arp=(0.5, .22, .7), pad=(.85, 1100), play=('slow', 'vibes'), fill=.5, ride=-1.8),
    search=dict(p='drive', drums='light', low='walk', arp=(0.25, .26, .8), pad=(.7, 1200), play=('marimba', 'slow'), fill=.6, ride=-1.2),
    plain=dict(p='plain', drums='none', low='long', arp=(0.5, .14, .7), pad=(.92, 1050), play=('slow', 'psolo'), fill=.35, ride=-2.6),
    hands=dict(p='hands', drums='dry', low='step', arp=(0.25, .32, .9), pad=(.6, 1000), play=('vibes',), fill=.5, ride=-.8),
    plans=dict(p='think', drums='count', low='step', arp=(0.5, .28, .9), pad=(.7, 1200), play=('four',), fill=0, ride=-.8),
    duel=dict(p='think', drums='pulse', low='step', arp=(0.5, .24, .7), pad=(.75, 1100), play=('slow', 'answer'), fill=.4, ride=-1.2),
    desk=dict(p='hands', drums='dry', low='riff', arp=(0.25, .3, .85), pad=(.6, 1100), play=('vibes', 'pizz'), fill=.7, ride=-1),
    desk2=dict(p='drive', drums='dry', low='riff', arp=(0.25, .32, .95), pad=(.65, 1300), play=('marimba', 'vibes'), fill=.6, ride=-1),
    sonar=dict(p='think', drums='half', low='long', arp=(0.5, .3, .8), pad=(.85, 1000), play=('ping', 'slow'), fill=.5, ride=-1.5),
    wide=dict(p='bright', drums='full', low='riff', arp=(0.25, .34, 1.0), pad=(.85, 1700), play=('slow', 'marimba'), fill=.5, ride=-.6),
    stride=dict(p='bright', drums='light', low='bounce', arp=(0.25, .28, .9), pad=(.7, 1500), play=('piano', 'pizz'), fill=.7, ride=-1),
    engine=dict(p='engine', drums='engine', low='eight', arp=(0.25, .34, .8), pad=(.55, 900), play=('clock', 'marimba'), fill=.4, ride=-1.2),
    space=dict(p='wonder', drums='none', low='long', arp=(0.5, .2, .7), pad=(1.0, 1100), play=('slow', 'choir'), fill=.6, ride=-2),
)
A = SC
# (first beat, colour). Changes fall on a word, moved to the nearest half bar.
PARTS = [
    (A['layers'][0], 'glass'), (snap(at('c8')), 'doors'),
    (A['tour'][0], 'launch'), (snap(at('d4') - 1), 'drive'), (snap(at('d7')), 'street'), (snap(at('d9') - .5), 'crowd'), (snap(at('d12') - 1), 'gold'), (snap(at('d14') - 1), 'free'),
    (A['heritage'][0], 'old'), (A['taste'][0], 'feast'), (snap(at('e10') - 1), 'magic'),
    (A['review'][0], 'pulse'), (snap(at('f5') - 1), 'cards'), (snap(at('f10') - 1), 'search'), (snap(at('f12') - 1), 'plain'),
    (A['chance'][0], 'street'), (snap(at('g3') - 1), 'hands'), (snap(say('g6', 'cân')), 'plans'), (snap(at('g8') - 1), 'cards'), (snap(at('g10') - 1), 'duel'), (snap(at('g14') - 1), 'gold'),
    (A['work'][0], 'desk'), (snap(at('h4') - 1), 'desk2'), (snap(at('h6') - 1), 'desk'), (A['compare'][0], 'pulse'), (A['radius'][0], 'sonar'), (A['scores'][0], 'search'), (A['dash'][0], 'wide'), (A['carry'][0], 'stride'),
    (A['behind'][0], 'engine'), (snap(at('i5') - 1), 'space'), (snap(at('i6') - 1), 'engine'), (A['honest'][0], 'plain'),
]
def stop_of(b):
    """A colour ends where the next one starts, or at the end of its scene."""
    nxt = [q for q, _ in PARTS if q > b + 1e-6]; own = next(v for v in SC.values() if v[0] - 1e-6 <= b < v[1] - 1e-6)[1]; return min([own] + nxt)
PLAN = [(b, stop_of(b), c) for b, c in PARTS]
HARMONY = []                    # (beat, beats, bass, chord, colour)
for b, e, c in PLAN:
    P, q, i = PROG[STYLE[c]['p']], b, 0
    while q < e - 1e-6:
        d = min(4, e - q)
        # A last short bar leans on the dominant, so that the next colour is an arrival.
        HARMONY.append((q, d, *(('C2', 'G3 C4 D4 G4') if e - q <= 2 and i else P[i % len(P)]), c)); q += d; i += 1
HARMONY.sort()
def chord_at(b):
    for q in HARMONY:
        if q[0] - 1e-6 <= b < q[0] + q[1]: return q
new = lambda: silence(TOTAL)
def gaps(least=0.85):
    """Rests of the guide, in beats: (from, to)."""
    L = sorted(START, key=START.get); return [(end(p), at(q)) for p, q in zip(L, L[1:]) if (at(q) - end(p)) * BEAT > least]

# ------------------------------------------------------------ hits that the picture asks for
CARD = [(SC['k%d' % i][0], i) for i in range(1, 8)]; LAND = M['hop']['land'] / BEAT
PLATE = [sec(t) for t in M['title']['land']]; NAME = sec(M['title']['hit']); SIX = ('Bb3', 'F4', 'C5', 'G5', 'D6', 'A6')
F = {k: sec(v) for k, v in M['finale'].items()}; O = {k: [sec(t) for t in v] if isinstance(v, list) else sec(v) for k, v in M['open'].items()}; TA = sec(M['taste']['wall'])
CUTS = [sec(t) for t in M['cuts']]
FREE_HARMONY = [        # open, title, cards and the last scene are written out by hand
    (0, O['rise'] - 1, 'D2', 'D3 A3 E4', 'night'), (O['ask'], O['rise'] - O['ask'], 'G1', 'Bb3 D4 F4 A4', 'night'),
    (O['rise'], O['three'][0] - O['rise'], 'Bb1', 'F3 A3 D4 F4', 'night'), (O['three'][0], O['three'][1] - O['three'][0], 'D2', 'D3 A3 D4 F4', 'night'), (O['three'][1], O['three'][2] - O['three'][1], 'C2', 'C3 G3 C4 E4', 'night'), (O['three'][2], O['wide'] - O['three'][2], 'G1', 'G3 Bb3 D4 F4', 'night'),
    (O['wide'], O['calm'] - O['wide'], 'A1', 'A3 D4 E4 G4', 'night'), (O['calm'], O['dive'] - O['calm'], 'Bb1', 'F3 A3 C4 D4', 'night'), (O['dive'], PLATE[0] - O['dive'], 'C2', 'G3 C4 D4 G4', 'night'),
    (PLATE[0], NAME - .25 - PLATE[0], 'Bb1', 'Bb3 F4 C5', 'reveal'),
]
E = SC['title'][1]; T3 = [sec(M['title'][k]) for k in ('window', 'six', 'four', 'one', 'road')]
FREE_HARMONY += [(NAME, T3[0] - NAME, 'F1', 'F3 C4 F4 A4', 'logo'), (T3[0], T3[1] - T3[0], 'D1', 'F3 A3 C4 F4', 'logo'), (T3[1], T3[2] - T3[1], 'Bb1', 'F3 Bb3 C4 D4', 'logo'), (T3[2], T3[3] - T3[2], 'G1', 'F3 Bb3 D4 A4', 'logo'), (T3[3], T3[4] - T3[3], 'A1', 'F3 A3 C4 F4', 'logo'), (T3[4], E - T3[4], 'C2', 'G3 C4 E4 G4', 'logo')]
for b, i in CARD: FREE_HARMONY += [(b, LAND - .12, ('Bb1', 'G1', 'Bb1', 'G1', 'Bb1', 'C2', 'Bb1')[i - 1], ('F3 Bb3 D4 F4', 'F3 Bb3 D4 G4', 'F3 Bb3 C4 D4', 'F3 Bb3 D4 A4', 'F3 Bb3 D4 F4', 'G3 Bb3 D4 F4', 'F3 Bb3 D4 G4')[i - 1], 'card'), (b + LAND, 8 - LAND, 'F1', 'F3 C4 F4 A4', 'land')]
FREE_HARMONY += [(SC['finale'][0], F['title'] - SC['finale'][0], 'D2', 'D3 A3 E4', 'night'), (F['title'], F['all'] - F['title'], 'G1', 'Bb3 D4 F4 A4', 'night'), (F['all'], F['thirteen'] - F['all'], 'D2', 'D3 A3 D4 F4', 'night'), (F['thirteen'], F['two'] - F['thirteen'], 'C2', 'C3 G3 C4 E4', 'night'), (F['two'], F['near'] - F['two'], 'Bb1', 'F3 Bb3 D4 F4', 'night'), (F['near'], F['land'] - .12 - F['near'], 'C2', 'G3 C4 D4 G4', 'night'),
    (F['land'], F['over'] - F['land'], 'A1', 'F3 A3 C4 F4', 'way'), (F['over'], F['second'] - F['over'], 'G1', 'F3 Bb3 D4 A4', 'way'), (F['second'], F['dive'] - F['second'], 'Bb1', 'F3 Bb3 D4 F4', 'way'), (F['dive'], F['inside'] - F['dive'], 'D1', 'F3 A3 C4 F4', 'way'), (F['inside'], F['gather'] - F['inside'], 'C2', 'G3 C4 E4 G4', 'way'), (F['gather'], F['brand'] - .22 - F['gather'], 'Bb1', 'Bb3 F4 C5', 'reveal'),
    (F['brand'], F['button'] - F['brand'], 'F1', 'F3 C4 F4 A4', 'end'), (F['button'], 2, 'Bb1', 'F3 Bb3 D4 F4', 'end'), (F['button'] + 2, 2, 'C2', 'G3 C4 E4 G4', 'end'), (F['button'] + 4, SC['finale'][1] - F['button'] - 5, 'F1', 'F3 C4 F4 A4', 'end')]
ALL = sorted(HARMONY + [q for q in FREE_HARMONY if q[1] > .1])

# ------------------------------------------------------------ drums
def drums(which):
    K, SK, BOOM = kick(), kick(True), boom(); x = new(); kicks = []
    def k(b, g=1.0, soft=False):
        kicks.append((b, g * (0.5 if soft else 1)));
        if which == 'kick': put(x, SK if soft else K, b * BEAT, g)
    def c(b, g): which == 'clap' and put(x, clap(int(b * 4) % 97), b * BEAT, g)
    def h(b, g, op=False): which == 'hat' and put(x, hat(op, int(b * 4) % 89), b * BEAT, g, -0.28)
    def s(b, g): which == 'shaker' and put(x, shaker(int(b * 4) % 83), b * BEAT + (0.012 if round(b * 4) % 2 else 0), g * rnd.uniform(.85, 1.1), .33)
    def big(b, g, *a): which == 'boom' and put(x, boom(*a) if a else BOOM, b * BEAT, g)
    for a, e, col in PLAN:
        d = STYLE[col]['drums']
        for q in np.arange(a, e - .01, 1.0):
            p = int(round(q - a)) % 4; last = q >= e - 1.01; bar = int((q - a) // 4)
            if d == 'heart':
                if p == 0: big(q, .42)
                if p in (1, 3): h(q + .5, .16)
            elif d == 'half':
                if p == 0: k(q, .8, True)
                if p == 2: c(q, .4)
                if p == 2: k(q + .75, .45, True)
                for i in (0, .5): h(q + i, .16 if i == 0 else .28)
            elif d in ('light', 'full'):
                f = d == 'full'
                if p in (0, 2): k(q, 1.0 if f and p == 0 else .82, not f)
                if f and p == 1: k(q + .75, .5)
                if p in (1, 3): c(q, .72 if f else .42)
                for i in range(4): s(q + i / 4, (.55, .28, .8, .34)[i] * (.8 if f else .5))
                h(q + .5, .5 if f else .3)
                if f and p == 3 and bar % 2: h(q + .5, .3, True)
                if last: [c(q + i / 4, .1 + .08 * i) for i in range(4)]
            elif d == 'brush':
                if p in (0, 2): k(q, .55, True)
                for i in range(4): s(q + i / 4, (.5, .25, .75, .3)[i] * .6)
                if p in (1, 3): h(q, .3)
            elif d in ('wood', 'feast'):
                k(q, .6 if p % 2 == 0 else .34, True)
                if d == 'feast': s(q + .5, .45); s(q + .25, .2)
            elif d == 'pulse':
                if p in (0, 2): k(q, .62, True)
                h(q + .5, .34)
                if p == 3: c(q, .26)
            elif d == 'dry':
                if p in (0, 2): k(q, .82 if p == 0 else .7)
                if p in (1, 3): c(q, .36)
                for i in range(4): s(q + i / 4, (.45, .22, .7, .3)[i] * .55)
                if p == 3 and bar % 4 == 3: k(q + .75, .5)
            elif d == 'count': k(q, .8 if p % 2 == 0 else .4, p % 2 == 1); c(q, .4 if p % 2 else 0); h(q + .5, .3)
            elif d == 'engine':
                k(q, .72 if p == 0 else .46, True); h(q + .25, .16); h(q + .5, .3); h(q + .75, .16)
                if p == 2: c(q, .3)
    # Night: slow heart, then one blow for each thing that is named.
    for b, g in ((O['sign'], .5), (O['window'], .42), (O['ask'], .85), (O['wave'], .8), *[(t, .8) for t in O['three']], (O['beams'][0], .7), (O['beams'][1], .6), (O['calm'] + 1, .45), (O['route'], .5)): big(b, g)
    for b in np.arange(snap(O['wave'], 1) + 1, O['three'][0] - .2): k(b, .42, True)
    for t in O['three']: k(t, .85); k(t + 1.5, .4, True)
    for b in np.arange(snap(O['route'], 1), O['dive'], 1.0): k(b, .4, True); h(b + .5, .22)
    for i, b in enumerate(PLATE[:-1]): k(b, .55 + i * .09)
    big(NAME, 1.15, 92, 29, 3.4, .25); k(NAME, 1.0)
    for q in np.arange(T3[1], T3[4] - .2, 1.0):
        i = int(round(q - T3[1])); k(q, .5 if i % 2 else .8, True); h(q + .5, .28); (i % 4 == 2) and c(q, .4)
    for q in np.arange(T3[4], E - .2, .5): s(q, .6 if q % 1 else .3); (abs(q % 1) < .01) and k(q, .45, True)
    # A flight between two stations, seven times, each a little stronger.
    for b, i in CARD:
        g = .8 + .045 * i
        for q in np.arange(0, LAND - .4, .5): h(b + q, .16 + .05 * q)
        k(b, .6); big(b + LAND, g, 88, 30, 2.8, .2); k(b + LAND, g)
        for q in (1, 2, 3): k(b + LAND + q, .5, True); (q == 2) and c(b + LAND + q, .4)
        for q in range(4): c(b + 7 + q / 4, .08 + .06 * q)
    big(TA, .9, 88, 31, 2.4, .2); [k(t, .7) for t in CUTS[:-1]]
    for t in ('all', 'thirteen', 'two'): big(F[t], .85); k(F[t], .8)
    big(F['title'], .7); big(F['mark'], .8); k(F['mark'], .8)
    big(F['land'], 1.0, 96, 33, 2.4, .2); k(F['land'], .9); big(F['second'], .8, 80, 34, 2); k(F['second'], .7)
    for b in np.arange(np.ceil(F['land']) + 1, F['dive'] - .5): k(b, .5, True); h(b + .5, .26)
    for i in range(6): k(F['gather'] + i * (F['brand'] - .3 - F['gather']) / 6, .35 + .1 * i)
    big(F['brand'], 1.25, 96, 29, 3.6, .3); k(F['brand'], 1.0); B = F['button']
    for q in range(4): k(B + q, 1.0 if q % 2 == 0 else .5); c(B + q, .6 if q % 2 else 0); [s(B + q + i / 4, .5) for i in range(4)]; h(B + q + .5, .45)
    big(B + 4, .85, 84, 29, 2.6); k(B + 4, .9)
    return x, kicks

def side(kicks, depth=.5, tau=.13):
    g = np.ones(int(round(TOTAL * SR)), np.float32)
    for b, a in kicks:
        i = max(0, int(b * BEAT * SR)); m = min(len(g), i + int(.7 * SR)); q = np.arange(m - i) / SR; g[i:m] = np.minimum(g[i:m], 1 - depth * min(1, a) * np.exp(-(q / tau) ** 1.6))
    return g[:, None]

# ------------------------------------------------------------ electronic parts
def low():
    x = new(); cache = {}
    def B(m, d, dr, rel, b, g):
        key = (m, round(d, 2), dr, rel); y = cache.setdefault(key, None)
        if y is None: y = cache[key] = bass(m, d, dr, rel)
        put(x, y, b * BEAT, g)
    for b, d, root, _, col in ALL:
        m = N(root); m += 12 if m < N('E1') else 0; way = STYLE[col]['low'] if col in STYLE else 'long'
        if col == 'night': B(m, d, .5, .4, b, .6)
        elif col in ('reveal', 'card', 'land', 'logo', 'way', 'end'): B(m, max(.2, d - .1), .7, .25, b, .74 if col != 'way' else .62)
        elif way == 'long': B(m, d - .1, .7, .25, b, .58)
        else:
            pat = dict(walk=((0, 1.4, 0, 1), (2, .9, 0, .8), (3, .8, 7, .6)), riff=((0, .7, 0, 1), (.75, .5, 0, .75), (1.5, .45, 12, .6), (2.5, .45, 0, .85), (3.25, .6, 7, .6)), bounce=((0, .55, 0, .9), (1, .5, 7, .7), (2, .55, 0, .85), (3, .5, 7, .65)), step=((0, 1.3, 0, 1), (2.5, .8, 0, .7)), eight=tuple((q / 2, .4, 12 if q % 4 == 3 else 0, .9 if q % 4 == 0 else .62) for q in range(8)))[way]
            for o, l, up, g in pat:
                if o < d - .05: B(m + (12 if m < 30 and way == 'bounce' else 0) + up, min(l, d - o), 1.0, .08, b + o, g * .78)
    return x

def pads():
    x = new(); cache = {}
    for i, (b, d, _, ch, col) in enumerate(ALL):
        g, cut = STYLE[col]['pad'] if col in STYLE else dict(night=(.85, 900), reveal=(.95, 1100), logo=(1.0, 1700), card=(.85, 1500), land=(1.05, 1900), way=(.95, 1500), end=(1.12, 2300))[col]
        atk = 3.0 if b == 0 else .04 if col in ('land', 'end', 'logo') else .35; rel = .1 if col in ('reveal', 'card') else .7; key = (ch, round(d, 2), cut, atk, rel)
        if key not in cache: cache[key] = pad(notes(ch), d, cut, i, attack=atk, release=rel)
        put(x, cache[key], b * BEAT, g)
    return x

def arps():
    x = new(); order = (0, 2, 1, 3, 2, 0, 3, 1); cache = {}; drag = (at('g3') + .8, end('g4') + .5)
    def P(b, m, g, br, pan):
        key = (m, round(br, 1)); y = cache.get(key)
        if y is None: y = cache[key] = pluck(m, .9, key[1])
        put(x, y, b * BEAT, g * rnd.uniform(.88, 1.08), pan)
    for a, e, col in PLAN:
        if not STYLE[col]['arp']: continue
        step, g, br = STYLE[col]['arp']
        for b in np.arange(a, e - .01, step):
            ch = notes(chord_at(b)[3]); k = int(round((b - a) / step)); q = br
            # While the weight bar is dragged, the hand on it also opens and closes this sound.
            if drag[0] < b < drag[1]: q = .5 + 1.3 * abs(np.sin((b - drag[0]) / (drag[1] - drag[0]) * np.pi * 1.5))
            grow = min(1, .45 + (b - a) / 12)
            if step == .25 and k % 16 in (7, 11): continue
            P(b, ch[order[k % 8] % len(ch)] + 12, g * grow * (1.15 if k % 4 == 0 else .85), q, .55 * np.sin(k * .9))
    for b, d, _, ch, col in ALL:
        if col not in ('night', 'logo', 'card', 'way', 'end'): continue
        ch = notes(ch); step = .25 if col in ('card', 'end') else .5
        for k, q in enumerate(np.arange(0, d - .05, step)):
            if col == 'night' and b < O['ask']: continue
            P(b + q, ch[order[k % 8] % len(ch)] + 12, dict(night=.24, logo=.28, card=.16 + .05 * q, way=.28, end=.4)[col], dict(night=.7, logo=.9, card=.6 + .12 * q, way=.9, end=1.1)[col], .5 * (-1) ** k)
    return x

def risers():
    x = new()
    def r(a, b, lo, hi, g, tone=None): put(x, riser(b - a, lo, hi, int(a) % 50, N(tone) if tone else None), a * BEAT, g)
    r(O['rise'] - 1, O['wave'], 240, 5200, .45); r(O['dive'] - 1, SC['open'][1], 260, 7000, .6); r(PLATE[0], NAME - .25, 240, 9000, 1.0, 'D3')
    for b, i in CARD: r(b - .4, b + LAND - .12, 300, 6500 + 350 * i, .5 + .03 * i)
    for t in (snap(at('d4') - 1), snap(at('d9') - .5), SC['taste'][0], TA, snap(at('g3') - 1), SC['dash'][0], snap(at('i7'))): r(t - 2, t, 420, 7500, .36)
    r(F['near'] - 1, F['land'] - .12, 300, 6500, .5); r(F['gather'] - .5, F['brand'] - .22, 260, 9500, 1.0, 'F3')
    return x

# ------------------------------------------------------------ sampled instruments
PHRASE = ['C5 .5 D5 .5 F5 1', 'A5 .5 G5 .5 F5 .5', 'F5 .5 D5 .25 C5 .25 D5 .5 F5 .75', 'G5 .25 A5 .25 C6 .75', 'D5 .5 F5 .25 G5 .25 A5 .75', 'C6 .5 A5 .25 G5 .25 F5 .75', 'F5 .25 G5 .25 A5 .5 G5 .5', 'A4 .5 C5 .5 D5 .5 F5 .75', 'D6 .5 C6 .25 A5 .25 C6 .75', 'G5 .5 F5 .25 D5 .25 F5 .75', 'C5 .25 F5 .25 A5 .5 C6 .75', 'A5 .25 C6 .25 A5 .25 F5 .75']
def score():
    S = {k: [] for k in ('tranh', 'piano', 'strings', 'slow', 'horn', 'choir', 'vibes', 'glock', 'harp', 'pizz', 'flute', 'wood', 'taiko', 'marimba', 'cym')}
    def line(part, start, text, v=78, legato=.95):
        b = start; w = text.split()
        for n, d in zip(w[::2], w[1::2]):
            d = float(d); (n != '-') and S[part].append((b, d * legato, N(n), v)); b += d
        return b
    def hold(part, b, d, ch, v, roll=0.0):
        for i, m in enumerate(notes(ch) if isinstance(ch, str) else ch): S[part].append((b + i * roll, d - i * roll, m, v))
    question = lambda p, b, v, o=1.6: line(p, b, f'D5 .5 D5 .5 G5 {o}', v); answer = lambda p, b, v, o=2: line(p, b, f'C5 .5 C5 .5 F5 {o}', v)
    # Every chord: strings, piano, marimba… as its colour says.
    turn = 0
    for b, d, root, ch, col in HARMONY:
        who = STYLE[col]['play']; c = notes(ch); bs = N(root) + (12 if N(root) < N('E2') else 0)
        if 'slow' in who: hold('slow', b, d, [bs] + c, 52)
        if 'horn' in who: hold('horn', b, d, [c[1], c[2]], 58)
        if 'choir' in who: hold('choir', b, d, c, 62)
        if 'harp' in who:
            for i, m in enumerate(c + [q + 12 for q in c]): S['harp'].append((b + i * .125, 1.4, m, 56 + i * 2))
        if 'vibes' in who: hold('vibes', b, 1.2, [q for q in c[1:]], 52); (d > 2) and hold('vibes', b + 1.5, .8, c[1:], 40)
        if 'piano' in who: hold('piano', b, 1.8, c, 54); (d > 2.6) and hold('piano', b + 2.5, 1.3, c[1:], 44)
        if 'psolo' in who:
            hold('piano', b, 3.6 * d / 4, [bs, bs + 7], 56, .4)
            for i, m in enumerate(c[1:]): (1 + i * .5 < d) and S['piano'].append((b + 1 + i * .5, 2.2 - i * .4, m, 58))
        if 'marimba' in who:
            for q in np.arange(0, d - .01, .5): k = int(q * 2) % 8; S['marimba'].append((b + q, .4, c[(0, 2, 1, 3, 2, 1, 3, 2)[k] % len(c)] + (12 if 'pizz' not in who else 0), 62 if k == 0 else 47))
        if 'pizz' in who:
            for q in (0, 1.5, 2.5, 3): (q < d) and S['pizz'].append((b + q, .3, c[int(q * 2) % len(c)] + 12, 66 if q == 0 else 50))
        if 'flute' in who and turn % 2 == 0 and d == 4: line('flute', b, ('A5 1.5 G5 .5 F5 1 G5 1', 'D5 .5 F5 .5 A5 1.5 G5 .5 F5 1', 'C6 1 A5 .5 G5 .5 A5 2')[turn // 2 % 3], 56)
        if 'four' in who: hold('piano', b, 1.6, c, 60)
        if 'answer' in who:
            up, lo = [c[0], c[1], c[2]], [q + 12 for q in c[:3]]
            for i, m in enumerate(up): S['marimba'].append((b + .5 + i * .5, .5, m, 58))
            for i, m in enumerate(lo): (2.5 + i * .5 < d) and S['marimba'].append((b + 2.5 + i * .5, .5, m, 58))
        if 'ping' in who:
            for q in (0, 2): (q < d) and S['vibes'].append((b + q, 2.0, c[-1] + 12, 70 if q == 0 else 52))
        if 'clock' in who:
            for q in np.arange(0, d - .01, .5): S['wood'].append((b + q, .15, N('C5') if int(q * 2) % 2 == 0 else N('G4'), 54 if q % 1 == 0 else 38))
        if STYLE[col]['drums'] in ('wood', 'feast'):
            for q in np.arange(0, d - .01, .5):
                k = int(q * 2) % 8
                if k in (0, 2, 3, 5, 6): S['wood'].append((b + q, .15, N('C5') if k in (0, 5) else N('G4'), 72 if k == 0 else 54))
        turn += 1
    # The zither speaks when the guide breathes.
    r = np.random.default_rng(5); n = 0
    for a, e in gaps():
        col = next((c for x, y, c in PLAN if x <= a < y), None)
        if not col or r.random() > STYLE[col]['fill']: continue
        q = PHRASE[n % len(PHRASE)]; n += 1; s = np.ceil((a + .15) * 4) / 4; room_ = e - s
        w = q.split(); t = 0; out = []
        for m, d in zip(w[::2], w[1::2]):
            if t + float(d) * .5 > room_ + .3: break
            out += [m, d]; t += float(d)
        line('tranh' if col not in ('engine', 'space') else 'vibes', s, ' '.join(out), 74)
    # Six layers, six notes: when they are named.
    for i, (l, m) in enumerate(zip(('c2', 'c3', 'c4', 'c5', 'c6', 'c7'), SIX)): b = round(at(l) * 4) / 4 - .25; hold('vibes', b, 3, m, 84); hold('harp', b, 2, [N(m) - 12, N(m)], 66, .1); hold('piano', b, 2.5, [N(m) - 12], 60)
    # Old crafts and dishes: the zither leads.
    lead = ['C5 .5 D5 .25 F5 .25 G5 .5 F5 .5 D5 .5 C5 .5 A4 .75', 'F5 .5 G5 .25 A5 .25 C6 .5 A5 .5 G5 .5 F5 .5 D5 .75', 'G5 .5 A5 .25 G5 .25 F5 .5 D5 .5 F5 .5 G5 1', 'A5 .5 C6 .5 D6 .5 C6 .25 A5 .25 G5 .5 A5 1']
    for i, b in enumerate(np.arange(SC['heritage'][0], SC['heritage'][1] - 3.9, 4)): line('tranh', b, lead[i % 4], 74)
    run = ['F5 .25 A5 .25 C6 .5 - .25 A5 .25 G5 .25 F5 .25', 'G5 .25 Bb5 .25 D6 .5 - .25 Bb5 .25 A5 .25 G5 .25', 'E5 .25 G5 .25 C6 .5 - .25 Bb5 .25 G5 .25 E5 .25', 'D5 .25 F5 .25 A5 .5 - .25 C6 .25 A5 .25 F5 .25']
    for i, t in enumerate(CUTS[:12]):
        nxt = CUTS[i + 1] if i < 11 else TA; b = round(t * 4) / 4; q = run[i % 4].split(); u = 0
        S['cym'].append((t, 1.5, 53, 34)); hold('pizz', t, .4, notes('F4 C5 F5') if i % 2 == 0 else notes('G4 D5 G5'), 74)
        for m, d in zip(q[::2], q[1::2]):
            if u + float(d) > nxt - b: break
            (m != '-') and S['tranh'].append((b + u, float(d) * .95, N(m), 84)); u += float(d)
    line('tranh', TA, 'F5 .25 G5 .25 A5 .25 C6 .25 D6 1 C6 .5 A5 .5 G5 .5 F5 .5 A5 .5 C6 1', 86); S['cym'].append((TA, 3, 49, 84)); hold('strings', TA, 3.5, 'F3 A3 C4 F4 A4', 78); S['taiko'].append((TA, 1.5, N('D3'), 104))
    # Three cards: up, down, open.
    for l, ch, v in (('f6', 'F3 A3 C4 F4 A4', 74), ('f7', 'D3 F3 A3 D4 F4', 72), ('f8', 'G3 C4 D4 G4', 64)): b = round(at(l) * 2) / 2; hold('strings', b, 1.4, ch, v); hold('piano', b, 2.4, ch, v); S['taiko'].append((b, 1, N('D3'), 88))
    # The question before the weights, and the answer whenever Phương Liễu wins.
    question('tranh', say('g1', 'khảo'), 78); question('vibes', say('g1', 'khảo'), 62)
    for i, w in enumerate(('cân', 'ưu tiên dân', 'ưu tiên công', 'tránh')): b = say('g6', w) + .1; S['glock'].append((b, 1.5, N('F5'), 76)); S['vibes'].append((b, 1.6, N('F5'), 84)); hold('pizz', b, .4, [N(('G3', 'A3', 'Bb3', 'C4')[i])], 80)
    for l, v in (('g7', 88), ('d12', 74)): b = say(l, 'phương'); answer('tranh', b, v); answer('glock', b, v - 20); hold('harp', b, 1.5, 'F4 A4 C5 F5', 62, .1)
    # Opening.
    line('piano', O['sign'], 'D3 3', 42); line('tranh', O['sign'] + .6, 'D4 1.5 A4 1', 58); line('tranh', at('a1') + 1.5, 'F4 1.25 E4 1.5', 38)
    question('tranh', O['ask'] + .1, 94, 2.4); question('harp', O['ask'] + .1, 66, 2.4); hold('slow', O['ask'], O['rise'] - O['ask'], 'G2 D3 Bb3 F4 A4', 60)
    for i, m in enumerate('D4 F4 G4 A4 C5 D5 F5 A5 C6 D6'.split()): S['harp'].append((O['wave'] - .2 + i * .25, 1.6, N(m), 50 + i * 4)); S['tranh'].append((O['wave'] - .2 + i * .25, 1.0, N(m), 46 + i * 4))
    hold('slow', O['rise'], O['three'][0] - O['rise'], 'Bb2 F3 A3 D4', 62); S['cym'].append((O['wave'], 3, 49, 50))
    for t, ch, nx in zip(O['three'], ('D3 A3 D4 F4 D5', 'C3 G3 C4 E4 C5', 'G2 D3 Bb3 F4 Bb4'), O['three'][1:] + [O['wide']]): hold('piano', t, 1.8, ch, 80); hold('strings', t, .6, ch, 80); hold('slow', t, nx - t, ch, 52); S['taiko'].append((t, 1, N('D3'), 98))
    hold('vibes', O['beams'][0], 2, 'F5 C6', 74, .04); hold('vibes', O['beams'][1], 2, 'A5 E6', 76, .04); hold('slow', O['wide'], O['calm'] - O['wide'], 'A2 E3 A3 D4 G4', 60)
    hold('slow', O['calm'], O['dive'] - O['calm'], 'Bb2 F3 A3 C4 D4', 54)
    for i in range(7): b = O['route'] + (O['dive'] - O['route']) * i / 7 + .5; S['glock'].append((b, 1.2, N('F5 G5 A5 C6 D6 F6 G6'.split()[i]), 62)); S['pizz'].append((b, .4, N('F4 G4 A4 C5 D5 F5 G5'.split()[i]), 70))
    # Name.
    for b, m in zip(PLATE, SIX):
        d = NAME - .25 - b
        if d > .1:
            for p, v, o in (('piano', 88, 0), ('vibes', 86, 0), ('strings', 74, -12), ('tranh', 80, 0 if m[0] in 'BFCG' else -12)): S[p].append((b, d, N(m) + o, v))
    for i in range(10): S['taiko'].append((NAME - 2.7 + i * .25, .3, N('D3'), 40 + i * 6))
    def arrive(b, d, v):
        hold('strings', b, d, 'F2 C3 F3 A3 C4 F4 A4 C5', v); hold('choir', b, d, 'F3 A3 C4 F4', v - 12); S['cym'].append((b, 4, 49, v)); S['taiko'].extend([(b, 2, N('D3'), min(124, v + 14)), (b, 2, N('A2'), min(120, v + 8))])
        line('horn', b, 'C4 .5 C4 .5 F4 3', v - 8); answer('glock', b, v - 24); answer('tranh', b, v - 8); line('harp', b, ' '.join(f'{m} .125' for m in 'F4 A4 C5 F5 A5 C6'.split()) + ' F6 1.5', v - 26)
    arrive(NAME, T3[0] - NAME, 104); hold('slow', T3[0], T3[1] - T3[0], 'D2 A2 F3 C4 F4', 58); line('piano', T3[0] + 1, 'A5 .5 G5 .5 F5 1 - 1 C5 .5 D5 .5 F5 1.5', 50)
    for t, ch, e in zip(T3[1:4], ('Bb2 F3 Bb3 D4 F4', 'G2 F3 Bb3 D4 A4', 'A2 F3 A3 C4 F4'), T3[2:]): hold('piano', t, 1.5, ch, 76); hold('strings', t, .5, ch, 74); hold('slow', t, e - t, ch, 56); S['taiko'].append((t, 1, N('D3'), 80))
    question('vibes', say('b3', 'nên'), 66); hold('slow', T3[4], E - T3[4], 'C3 G3 C4 E4 G4', 62)
    for i in range(7): b = T3[4] + .6 + i * (E - 2.2 - T3[4]) / 6.4; S['pizz'].append((b, .4, N('F4 G4 A4 C5 D5 F5 G5'.split()[i]), 76)); S['glock'].append((b, 1, N('F5 G5 A5 C6 D6 F6 G6'.split()[i]), 58)); S['marimba'].append((b, .5, N('F4 G4 A4 C5 D5 F5 G5'.split()[i]), 66))
    # The seven flights: always the same landing, each time with one more voice.
    for b, i in CARD:
        L = b + LAND; v = 74 + 3 * i
        for j, m in enumerate('F4 G4 A4 C5 D5 F5 G5 A5 C6 D6 F6 G6'.split()): S['harp'].append((b + .7 + j * (LAND - 1.1) / 12, .8, N(m), 48 + j * 3))
        hold('slow', b, LAND - .15, ('Bb2 F3 Bb3 D4', 'G2 F3 Bb3 D4')[i % 2], 58); hold('strings', L, 3.2, 'F2 C3 F3 A3 C4 F4', v); S['taiko'] += [(L, 2, N('D3'), v + 22)]; S['cym'].append((L, 3, 49, v - 8))
        answer('tranh', L, v + 8); (i >= 2) and answer('glock', L, v - 14); (i >= 3) and line('horn', L, 'C4 .5 C4 .5 F4 2.6', v - 8); (i >= 4) and answer('flute', L, v - 14); (i >= 5) and hold('choir', L, 3, 'F3 A3 C4 F4', v - 8); (i >= 6) and line('vibes', L, 'C6 .5 C6 .5 F6 2', v - 18)
        line('piano', L + 1.5, ('A5 .5 G5 .5 C5 1', 'D5 .5 F5 .5 G5 1', 'C5 .5 D5 .5 A4 1', 'G5 .5 F5 .5 D5 1', 'F5 .5 A5 .5 G5 1', 'A5 .5 C6 .5 G5 1', 'D5 .5 C5 .5 G4 1')[i - 1], 54)
    # Last scene.
    question('tranh', F['mark'] - 1.1, 92, 2.2); question('harp', F['mark'] - 1.1, 66, 2.2); hold('slow', F['title'], F['all'] - F['title'], 'G2 D3 Bb3 F4 A4', 58)
    for t, ch, e in zip(('all', 'thirteen', 'two'), ('D3 A3 D4 F4 D5', 'C3 G3 C4 E4 C5', 'Bb2 F3 Bb3 D4 F5'), ('thirteen', 'two', 'near')): hold('piano', F[t], 1.8, ch, 80); hold('strings', F[t], .6, ch, 82); hold('slow', F[t], F[e] - F[t], ch, 56); S['taiko'].append((F[t], 1, N('D3'), 100))
    for i, m in enumerate('C6 A5 G5 F5 D5 C5 A4 G4 F4'.split()): S['harp'].append((F['land'] - 1.25 + i * .12, .6, N(m), 60 - i))
    S['taiko'] += [(F['land'], 1.5, N('D3'), 112), (F['second'], 1, N('A2'), 90)]; S['cym'].append((F['land'], 3, 49, 70)); answer('tranh', F['land'], 92); answer('glock', F['land'], 66); hold('vibes', F['second'], 1.8, 'D5 F5 Bb5', 80, .05)
    for b, d, _, ch, col in FREE_HARMONY:
        if col == 'way': hold('slow', b, d, ch, 66)
    line('piano', F['dive'] + 1, 'F5 .5 G5 .5 A5 1.5', 56); line('flute', F['dive'] + .5, 'A5 1.5 G5 .5 F5 1.5', 56)
    for i, m in enumerate(SIX):
        b = F['gather'] + i * (F['brand'] - .3 - F['gather']) / 6
        for p, v, o in (('piano', 82, 0), ('vibes', 82, 0), ('strings', 78, -12), ('harp', 80, 0)): S[p].append((b, F['brand'] - .25 - b, N(m) + o, v + i * 3))
        S['taiko'].append((b, .3, N('D3'), 60 + i * 9))
    B = F['button']; arrive(F['brand'], B - F['brand'] - .05, 110); hold('strings', B, 1.95, 'Bb2 F3 Bb3 D4 F4 Bb4 D5', 104); hold('strings', B + 2, 1.95, 'C3 G3 C4 E4 G4 C5 E5', 106); hold('strings', B + 4, 3.4, 'F2 C3 F3 A3 C4 F4 A4 C5 F5', 110)
    hold('choir', B, 2, 'F3 Bb3 D4 F4', 96); hold('choir', B + 2, 2, 'G3 C4 E4 G4', 98); hold('choir', B + 4, 3.4, 'F3 A3 C4 F4 A4', 102); S['cym'].append((B + 4, 4, 57, 104)); S['taiko'].append((B + 4, 2, N('D3'), 118))
    tune = 'D5 .5 F5 .5 A5 .5 G5 .5 C6 1 A5 .5 G5 .5 F5 2.6'
    line('horn', B, tune.replace('C6', 'C5').replace('A5', 'A4').replace('G5', 'G4').replace('F5', 'F4').replace('D5', 'D4'), 96); line('tranh', B, tune, 98); line('glock', B, tune, 74); line('flute', B, tune, 66); line('harp', B + 4, ' '.join(f'{m} .125' for m in 'F4 A4 C5 F5 A5 C6'.split()) + ' F6 1.6', 86)
    return S

INSTRUMENT = dict(tranh=(107, zither), piano=(0, None), strings=(48, None), slow=(49, None), horn=(60, None), choir=(52, None), vibes=(11, None), glock=(9, None), harp=(46, None), pizz=(45, None), flute=(77, flute), wood=(115, None), taiko=(116, None), marimba=(12, None))
MIX = dict(kick=(-20, 0, .02, 0), clap=(-30, 0, .16, 0), hat=(-41, 0, .05, 0), shaker=(-39.5, 0, .05, 0), boom=(-23, 0, .10, 0), bass=(-22, 0, 0, 0), pad=(-27, 0, .25, 0), arp=(-29.5, 0, .22, .30),
           tranh=(-24.5, .12, .30, .18), piano=(-26, -.08, .26, 0), strings=(-24, 0, .34, 0), slow=(-28, 0, .34, 0), horn=(-28, -.15, .40, 0), choir=(-29, 0, .45, 0), vibes=(-29, .2, .35, .15), glock=(-33, .1, .35, 0), harp=(-29, -.25, .35, .1),
           pizz=(-31.5, .2, .25, 0), flute=(-28, -.2, .40, .1), wood=(-37, .3, .22, 0), taiko=(-26, 0, .30, 0), marimba=(-32, -.3, .22, 0), cym=(-31, 0, .20, 0), rise=(-27, 0, .10, 0))
CUT = dict(pad=(170, 9000), arp=(260, 12000), tranh=(170, None), piano=(95, None), strings=(55, 12500), slow=(75, 9500), horn=(110, 8000), choir=(160, 7000), vibes=(180, None), glock=(500, None), harp=(120, None), pizz=(90, None), flute=(300, 9000), wood=(260, None), marimba=(150, None), cym=(320, None), clap=(250, None))
RIDE = [(0, -7), (O['ask'] - 1, -5), (O['rise'], -3), (O['three'][0], -1), (O['calm'], -2.5), (PLATE[0], -1), (NAME - .3, 1.2), (NAME, 1), (T3[0], -1), (E, -.5)]
for b, i in CARD: RIDE += [(b, -1.2 - .1 * i), (b + LAND, -.2 - .28 * i), (b + 7.5, -1 - .1 * i)]  # one voice more on every flight, yet none louder than the guide
for a, e, c in PLAN: RIDE += [(a + .2, STYLE[c]['ride']), (e - .3, STYLE[c]['ride'])]
RIDE += [(SC['finale'][0], -5), (F['title'], -2), (F['near'], -2.5), (F['land'], -1.5), (F['brand'] - .3, 0), (F['brand'], -.6), (TOTAL / BEAT, -.6)]
RIDE.sort()

NEWEST = max(os.path.getmtime(os.path.join(DATA, f)) for f in ('cues.json', 'moments.json'))  # after a change of the score itself: empty the mix folder

def stem(job):
    """One part of the band, in its own process, straight to a file."""
    out, k, notes_, i = job; f = os.path.join(out, f'stem-{k}.npy')
    # A part that is already newer than the score and its timings is kept, so a stopped run goes on where it was.
    if os.path.exists(f) and os.path.getmtime(f) > NEWEST: return k, 20 * np.log10(np.abs(np.load(f, mmap_mode='r')).max() + 1e-9)
    if k in ('kick', 'clap', 'hat', 'shaker', 'boom'): x = drums(k)[0]
    elif k in ('bass', 'pad', 'arp', 'rise'): x = dict(bass=low, pad=pads, arp=arps, rise=risers)[k]()
    elif k == 'cym': x = play(0, notes_, TOTAL, 0, True, 99, 0.0)
    else: x = play(INSTRUMENT[k][0], notes_, TOTAL, 0, False, i + 3, .004 if k in ('taiko', 'pizz', 'strings') else .006, INSTRUMENT[k][1])
    lv, pan, *_ = MIX[k]; x = level(tilt(x, *CUT.get(k, (None, None))), lv)
    if pan: x = np.stack([x[:, 0] * (1 - max(0, pan)), x[:, 1] * (1 + min(0, pan))], 1).astype(np.float32) * (1 + abs(pan) / 3)
    np.save(os.path.join(out, f'stem-{k}.npy'), x.astype(np.float32)); return k, 20 * np.log10(np.abs(x).max() + 1e-9)

def main():
    from concurrent.futures import ProcessPoolExecutor
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); t0 = time.time(); S = score(); S['cym'] = S.pop('cym')
    print('các đoạn:', ' '.join(f'{c}@{a * BEAT:.0f}' for a, _, c in PLAN)); jobs = [(out, k, None, 0) for k in ('pad', 'arp', 'bass', 'kick', 'clap', 'hat', 'shaker', 'boom', 'rise')] + [(out, k, S[k], i) for i, k in enumerate(S)]
    with ProcessPoolExecutor(int(os.environ.get('WORKERS', 5)), max_tasks_per_child=1) as ex:
        for k, p in ex.map(stem, jobs): print(f'{k} {p:.0f}', end='  ', flush=True)
    print('\ndựng', round(time.time() - t0, 1), 's'); n = int(round(TOTAL * SR)); pump = side(drums('')[1]); ride = (10 ** (np.interp(np.arange(n) / SR / BEAT, *zip(*RIDE)) / 20)).astype(np.float32)[:, None]
    full, wet, rep = (np.zeros((n, 2), np.float32) for _ in range(3))
    for k in MIX:
        x = np.load(os.path.join(out, f'stem-{k}.npy'))[:n]
        if k in ('pad', 'arp', 'bass', 'slow'): x *= pump if k != 'slow' else .5 + .5 * pump
        x *= ride; full += x; wet += x * MIX[k][2]
        if MIX[k][3]: rep += x * MIX[k][3]
        del x
    hush = np.ones(n, np.float32); t = np.arange(n) / SR
    for b in (NAME, F['brand']): hush *= 1 - .85 * np.clip(np.minimum((t - (b * BEAT - .13)) / .03, (b * BEAT - t) / .004), 0, 1).astype(np.float32)
    e = echo(rep); del rep; wet += .35 * e; full += e * .9 * hush[:, None]; del e; fx = room(wet, 2.1) * 3.0; del wet; full += fx * hush[:, None]; del fx
    full = tilt(full, 28).astype(np.float32); np.save(os.path.join(out, 'music-raw.npy'), full); print('trộn', round(time.time() - t0, 1), 's')
    print('tất cả', round(lufs(full), 1), 'LUFS, đỉnh', round(float(20 * np.log10(np.abs(full).max())), 1)); print('  '.join(f'{q} {lufs(full[int(a * SR):int(b * SR)]):.1f}' for q, (a, b) in CUES['scenes'].items()))

if __name__ == '__main__': main()
