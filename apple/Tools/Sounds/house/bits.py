"""What everything in the house is made of: something that hits, something that's hit, something that rubs. Everything's made dry, and building.py puts it somewhere."""
import math, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))     # where building.py is, and it knows where ear.py is
from building import *

def blank(sec): return np.zeros(int(sec * SR))
def dB(x): return 10 ** (x / 20)
def band(x, lo, hi, order=2): return signal.sosfilt(signal.butter(order, [lo, hi], 'bandpass', fs=SR, output='sos'), x)
def low(x, hz, order=2): return signal.sosfilt(signal.butter(order, hz, fs=SR, output='sos'), x)
def high(x, hz, order=2): return signal.sosfilt(signal.butter(order, hz, 'highpass', fs=SR, output='sos'), x)
def rms(x): return math.sqrt(float((np.asarray(x) ** 2).mean()) + 1e-20)
def line(n, points):
    """Straight lines through (seconds, value) points."""
    a = np.array(points, float); return np.interp(np.arange(n) / SR, a[:, 0], a[:, 1])
def add(to, x, at, much=1.0):
    i = int(round(at * SR)); x = x[:max(0, len(to) - i)]; to[i:i + len(x)] += x * much; return to

def hit(to, at, hard, lasts, rng, crumbs=0, spread=0.0):
    """Two things meeting. lasts: how long they touch, in thousandths of a second: short is bright, long is dull. Nothing's flat, so they don't
    meet all at once. crumbs: how many little points touch on their own, and spread is over how many thousandths."""
    def bump(at, area, ms):
        n = max(2, int(round(ms / 1000 * SR))); w = np.sin(np.pi * (np.arange(n) + .5) / n) ** 1.5; add(to, w / w.sum(), at, area)
    bump(at, hard, lasts)
    for _ in range(crumbs): bump(at + rng.uniform(0, spread) / 1000, hard * rng.uniform(.05, .35) * rng.choice([1, 1, -1]), lasts * rng.uniform(.25, .7))
    return to

def landing(to, at, hard, many, spread, touch, rng):
    """Nothing about a foot is flat, so it never lands: it's a shower of little landings. spread: over about how many thousandths of a second. touch: how long each of them lasts."""
    for _ in range(many): hit(to, max(0, at + rng.normal(0, spread) / 1000), hard * rng.uniform(.3, 1) * 1.5 / many, touch * rng.uniform(.6, 1.5), rng)
def as_loud(x):
    """So that its loudest hundredth of a second is 1."""
    return x / math.sqrt(np.convolve(x * x, np.ones(480) / 480, 'same').max() + 1e-20)

def ring(push, modes):
    """The notes something makes when it's pushed. modes: (Hz, how long it takes to die away to a thousandth, how loud)."""
    out = np.zeros(len(push))
    for hz, dies, much in modes:
        if not 20 < hz < SR * .46: continue
        w = 2 * np.pi * hz / SR; r = math.exp(-6.91 / (dies * SR)); out += signal.lfilter([0, much * math.sin(w) * r], [1, -2 * r * math.cos(w), r * r], push)
    return out

def clutter(lo, hi, many, dies, rng, tilt=-.5, spread=.35):
    """A few notes in no order at all, for something small with no tune in it: a switch, a latch, a box. dies: how long the lowest one lasts. The higher they are the sooner they go."""
    hz = lo * (hi / lo) ** ((np.arange(many) + rng.uniform(-spread, spread, many)) / max(1, many - 1)); hz = np.clip(hz, lo * .8, hi * 1.1)
    return [(f, dies * (lo / f) ** .7 * rng.uniform(.7, 1.3), (f / lo) ** tilt * rng.uniform(.4, 1.0) * rng.choice([-1, 1])) for f in hz]

class Wood:
    """A floor, a table, a door: something big and flat that's held down at the edges.

    A bar's got five notes and you can sing them. A board two metres long has one every twenty Hz or so, all the way up, evenly, and each one's over
    in a few hundredths of a second. From about 500 Hz up they're so close that they run into each other, so there's no note in it at all.
    That's the difference between a floor and a xylophone, and it's worked out from the wood: how many notes there are goes by its size and how
    thick it is, and how long each one lasts goes by how much the wood soaks up. The notes belong to the wood, so they're always the same ones.
    How loud each of them is goes by where it's hit, so that's different every time."""
    def __init__(s, seed, every=22.0, soaks=.055, lo=70, hi=6500, speaks=700, slope=0.0, over=380):
        """every: how many Hz from one note to the next. soaks: how much of the sound the wood eats each time it swings. speaks: under this many Hz a board's too floppy to push the air much.
        slope: how many dB it loses for every octave over that many Hz, because it's thick, or there's a rug on it."""
        r = np.random.default_rng(seed); f = [lo * r.uniform(1, 1.2)]
        while f[-1] < hi: f.append(f[-1] + every * math.sqrt(-math.log(max(1e-9, r.random())) * 4 / math.pi))      # two notes of one board never sit on top of each other
        s.hz = np.array(f); s.dies = 2.2 / (soaks * s.hz * (1 + (220 / s.hz) ** 1.5)) * r.uniform(.75, 1.25, len(f)); s.loud = np.minimum(1, s.hz / speaks) ** .75 * np.maximum(1, s.hz / over) ** (-slope / 6.02); s.here = r.standard_normal(len(f))
        s.turns = r.uniform(0, 2 * np.pi, (3, len(f))); s.wide = 2 * np.pi * np.sqrt(s.hz) / 12.2          # how far it is along the wood from one swing to the next: half a metre at 500 Hz, a quarter at 2000
    def struck(s, push, where, even=.45):
        """push: the force. where: how far along the wood it's hit, in metres. even: 0 lets some notes shout, 1 makes them all the same."""
        a = (np.cos(s.turns[0] + where * s.wide) + .7 * np.cos(s.turns[1] - .6 * where * s.wide) + .5 * np.cos(s.turns[2] + .3 * where * s.wide)) * s.here; a = np.sign(a) * np.abs(a) ** (1 - even); a /= math.sqrt((a * a).mean())
        return ring(push, zip(s.hz, s.dies, a * s.loud))

def grains(n, rate, sizes, rng, heavy=1.6):
    """Something rough going over something rough: thousands of tiny catches, a few of them big. rate: a curve, how many a second. sizes: a curve, how hard."""
    k = rng.random(n) < rate / SR; out = np.zeros(n); m = int(k.sum()); out[k] = (rng.pareto(heavy, m) + .15) * rng.choice([-1, 1], m); return np.clip(out, -6, 6) * sizes
def rubbed(n, rate, sizes, rng, lo=500, hi=5200, heavy=1.7):
    """A sole on a floor, or a finger on paper. It isn't a hiss: you can very nearly hear the grain."""
    x = grains(n, rate, sizes, rng, heavy); return band(x, lo, hi, 1)
def uneven(n, times, rng, much=.5):
    """A line that wanders about round 1, about so many times a second, and never goes under nothing."""
    k = max(4, int(n / SR * times) + 3); x = np.interp(np.arange(n), np.linspace(0, n - 1, k), rng.standard_normal(k)); return np.exp(much * x - .5 * much * much)
def warm(n, lo, hi, rng):
    """Moving air. It isn't steady, so it isn't a hiss."""
    k = max(4, n // 1500); slow = np.interp(np.arange(n), np.linspace(0, n - 1, k), .6 + .4 * np.abs(rng.standard_normal(k))); x = band(rng.standard_normal(n), lo, hi) * slow; return x / (x.std() + 1e-12)
def pan(x, side):
    """side: -1 left, 1 right. The far ear hears it a moment later."""
    a = (side + 1) * np.pi / 4; d = int(abs(side) * .0006 * SR); l, r = x * math.cos(a) * 1.414, x * math.sin(a) * 1.414
    if d and side > 0: l = np.concatenate([np.zeros(d), l[:-d]])
    if d and side < 0: r = np.concatenate([np.zeros(d), r[:-d]])
    return np.stack([l, r], 1)
def tidy(x, down=66, fade=.05):
    """Let the tail finish, and stop there: where it's gone down 66 dB, with a fade on the last of it."""
    top = np.abs(x).max(1) if x.ndim > 1 else np.abs(x); last = int(np.nonzero(top > top.max() * dB(-down))[0][-1]); k = int(fade * SR); x = x[:min(len(x), last + k)].copy(); k = min(k, len(x)); w = np.cos(np.linspace(0, np.pi / 2, k)) ** 2; x[-k:] *= w[:, None] if x.ndim > 1 else w; return x
def cut_in(x, ms=.8):
    """The first thousandth of a second, so that nothing clicks."""
    k = int(ms / 1000 * SR); x = x.copy(); x[:k] *= (np.linspace(0, 1, k) if x.ndim == 1 else np.linspace(0, 1, k)[:, None]); return x
def at_once(x, spare=.4, under=34):
    """Leave out whatever's before the first thing you'd hear, so that it answers a finger. spare: how many thousandths of a second to leave in front of that. under: how quiet is nothing, in dB."""
    top = np.abs(x).max(1) if x.ndim > 1 else np.abs(x); first = int(np.argmax(top > top.max() * dB(-under))); return cut_in(x[max(0, first - int(spare / 1000 * SR)):], .3)
