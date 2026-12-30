"""The owl, and everything he says.

A real owl hoots with his beak shut. The breath goes through a flap of skin low in his chest, which swings and makes the note, and into his throat, which
blows up like a balloon and lets out hardly anything but that note. So a hoot's nearly a pure one, and what makes it an animal is everything else: it has to
grow out of nothing each time, it goes up as he pushes and lets go downwards, there's air in front of it and air left over after it, and he can't hold it
perfectly still. The flap's worked out one sample at a time, the way it'd really go.

What he says is written in his own terms: 1 is his usual pitch, and 1 is as hard as he ever blows."""
from scipy.interpolate import CubicSpline, PchipInterpolator
from bits import *

LOUD = -20                     # he says something: -21 to -19

# --- a few small helpers

def curve(t, points):
    """A smooth line through (moment, value) points. It never overshoots."""
    a = np.array(points, float); return PchipInterpolator(a[:, 0], a[:, 1])(np.clip(t, a[0, 0], a[-1, 0]))
def wander(n, hz, rng):
    """Something that drifts about, about 1 in size and no quicker than hz."""
    k = max(5, int(n / SR * hz * 2) + 5); return CubicSpline(np.linspace(0, n - 1, k), rng.standard_normal(k))(np.arange(n))
def ease(x, sec):
    """The same line with its corners rubbed off, looking both ways so it isn't late."""
    k = np.arange(-int(3 * sec * SR), int(3 * sec * SR) + 1) / (sec * SR); g = np.exp(-.5 * k * k); return np.maximum(0, signal.fftconvolve(x, g / g.sum(), 'same'))

# --- what he does with his breath

class Breath:
    """A list of notes. Each has a line for how high it is and a line for how hard he blows, both from 0 (it starts) to 1 (it's over)."""
    def __init__(s, sec): s.n = int(sec * SR); s.t = np.arange(s.n) / SR; s.push = np.zeros(s.n); s.marks = []; s.starts = []; s.wobble = np.ones(s.n); s.more = np.zeros(s.n)
    def note(s, at, lasts, high, hard, times=1.0):
        u = (s.t - at) / lasts; on = (u >= 0) & (u <= 1); line = curve(u[on], hard) * times
        s.push[on] = np.maximum(s.push[on], line); s.starts.append((at, line.max())); s.marks += [(at + a * lasts, hz) for a, hz in high]; return s
    def high(s):
        m = sorted(s.marks); keep = [(-.05, m[0][1])]
        for one in m + [(max(s.t[-1], m[-1][0]) + .05, m[-1][1])]:
            if one[0] > keep[-1][0] + 1e-4: keep.append(one)
        return curve(s.t, keep) * s.wobble
    def air(s, early=.022, puff=.8):
        """The breath you can hear: a little of it before each note and a little after, and a puff as it starts."""
        w = np.maximum(ease(s.push, early), .5 * ease(s.push, early * 2.2)) ** 1.3
        for at, hard in s.starts: u = s.t - at; w += puff * (u >= 0) * np.minimum(1, u / .002) * np.exp(-np.maximum(0, u - .004) / .016) * hard ** .7
        return w

# --- his throat

def balloon(x, ring, q):
    """What comes out of the neck of it, and what its skin does. ring: the note it rings at. q: how soon it stops."""
    g = (2 * math.pi * ring / SR).tolist(); lo = skin = 0.0; n = len(x); a = [0.0] * n; b = [0.0] * n; x = x.tolist()
    for i in range(n): skin += g[i] * (x[i] - lo - q * skin); lo += g[i] * skin; a[i] = lo; b[i] = skin
    return np.array(a), np.array(b)
def leaks(n, rng):
    """Breath getting out round the beak."""
    x = rng.standard_normal(n); x = band(x, 700, 2400) * .8 + band(x, 2400, 7500); return x / (x.std() * math.sqrt(2))
def throat(b, rng, pitch, lop, sac, snug, breath, leak, shake, stiff=.10, quick=520.0):
    """pitch: Hz. lop: the flap opens further than it shuts, which is where the second part of his voice comes from. stiff: and the third. sac: the balloon rings at this many times
    the note. snug: how sharply. breath, leak: the air in it, and what gets out round his beak, in dB against the note. shake: how badly he holds it still. quick: how fast it grows."""
    n = b.n; blow = ease(b.push, .005); f = pitch * b.high() * (1 + shake * wander(n, 9, rng) + shake * .4 * wander(n, 45, rng)) * (1 + .03 * (blow - .7))
    grow = np.where(b.push > 0, blow - .10, -.5) + .04 * wander(n, 25, rng) * blow; gust = .02 + blow * .4
    push = (quick * grow).tolist(); pull = ((2 * math.pi * f) ** 2 / SR).tolist(); kick = (rng.standard_normal(n) * gust * 160).tolist(); c = 4 * quick; dt = 1 / SR; x = v = 0.0; out = [0.0] * n
    for i in range(n): v += -pull[i] * (x + lop * x * x + stiff * x * x * x) + (push[i] - c * x * x) * v * dt + kick[i]; x += v * dt; out[i] = x
    x = np.array(out); x = (x + lop * x * x) * blow ** .7
    note, _ = balloon(x, f * sac, 1 / snug); _, skin = balloon(rng.standard_normal(n) * (1 + .6 * np.clip(x, -1, 1)), f * sac, 1 / snug)
    note -= low(note, 60); note /= np.sqrt(np.convolve(note * note, np.ones(960) / 960, 'same').max()) * math.sqrt(2) + 1e-12
    w = b.air() * dB(b.more); return note + skin / (skin.std() * math.sqrt(2)) * dB(breath) * w + leaks(n, rng) * dB(leak) * w
VOICES = {  # he's got one throat, and two ways of using it
    'caught': dict(pitch=620, lop=.32, sac=1.15, snug=4.5, breath=-29, leak=-40, shake=.005),       # being polite: hello, a question, and reading out loud
    'tawny': dict(pitch=645, lop=.26, sac=1.12, snug=5.0, breath=-25, leak=-39, shake=.006),        # not being polite: a bit higher, and there's more air in it
}

# --- what he says

SWELL = [(0, .06), (.22, .75), (.5, 1), (.78, .6), (1, 0)]      # comes in softly, and goes out more softly than that
LONG = [(0, .06), (.13, .8), (.36, 1), (.70, .78), (.88, .4), (1, 0)]
QUICK = [(0, .1), (.18, .9), (.55, .8), (1, 0)]

def hoot():
    """Hello. He's been seen: one quick one, a bit too high. Then nothing for a moment, while he remembers who he is. Then a proper one.
    The gap's what makes him an owl. Two or three notes close together, and he's a pigeon."""
    b = Breath(1.3); b.note(.002, .095, [(0, 1.10), (.35, 1.225), (1, 1.18)], QUICK, .9)
    return b.note(.48, .45, [(0, .92), (.16, 1.02), (.5, .99), (.8, .90), (1, .78)], LONG)
def huh():
    """A question. He holds it, and it only goes up at the very end, the way a little owl's does. If it slides all the way it's a musical saw."""
    return Breath(.65).note(.002, .29, [(0, 1.04), (.22, 1.13), (.66, 1.13), (1, 1.45)], [(0, .1), (.2, .8), (.6, .9), (.88, 1), (1, 0)])
def ow():
    """What a tawny owl shouts when she's cross: ke-wick. It goes up like a shot and then it comes down, because if it ended at the top it'd be a question."""
    b = Breath(.8); b.note(.002, .05, [(0, 1.0), (.5, 1.05), (1, 1.0)], QUICK, .8); return b.note(.085, .22, [(0, 1.05), (.26, 1.42), (.5, 1.39), (1, 1.10)], [(0, .3), (.12, 1), (.6, .95), (.85, .6), (1, 0)])
def saw():
    """He's seen you move. One, high up. It's there at once, and it stops dead."""
    return Breath(.5).note(.002, .15, [(0, 1.20), (.12, 1.32), (.75, 1.32), (1, 1.26)], [(0, .5), (.07, 1), (.75, 1), (.92, .7), (1, 0)])
def yawn():
    """Goodnight. Up a bit, and then a long way down, wobbling like the end of a barred owl's, and by the time he's got there it's only breath."""
    b = Breath(2.0); at_, long = .002, 1.5; b.note(at_, long, [(0, .92), (.10, 1.03), (.22, 1.08), (.36, 1.04), (.72, .80), (1, .60)], [(0, .06), (.10, .6), (.22, 1), (.45, .85), (.62, .5), (.78, .22), (.9, .08), (1, 0)])
    u = np.clip((b.t - at_) / long, 0, 1); turn = 2 * np.pi * np.cumsum(9 - 3.5 * u) / SR; much = curve(u, [(0, 0), (.34, .05), (.5, 1), (.85, 1), (1, .5)])
    b.wobble *= 1 + .04 * much * np.sin(turn); b.push *= 1 - .6 * much * (.5 - .5 * np.sin(turn - .6)); b.more = curve(u, [(0, 2), (.4, 3), (.8, 12), (1, 16)]); return b
def ha():
    """He's scored. Two quick ones, the second a bit higher, and then he shuts his beak on the rest of it."""
    b = Breath(.6)
    for at_, lasts, high_, hard in ((.002, .070, 1.24, .95), (.120, .080, 1.30, .8)): b.note(at_, lasts, [(0, high_ * .97), (.3, high_), (1, high_ * .90)], QUICK, hard)
    return b

HOOS = [  # how long, how high it goes, how hard: eight syllables, no two alike. The television has the eight lengths written down in App/HouseOwl.swift, so if one changes here it has to change there
    (.080, [(0, .97), (.4, 1.00), (1, .95)], SWELL, .80),                                   # 0 hu
    (.150, [(0, .96), (.25, 1.08), (.6, 1.02), (1, .84)], LONG, 1.0),                       # 1 hoo, falling
    (.095, [(0, .95), (.4, .97), (1, 1.12)], SWELL, .80),                                   # 2 hu, going up
    (.090, [(0, .86), (.4, .88), (1, .82)], SWELL, .75),                                    # 3 ho, low
    (.160, [(0, .98), (.3, 1.16), (.6, 1.15), (1, .98)], LONG, 1.0),                        # 4 hoo, the one that matters
    (.130, [(0, 1.06), (.45, .92), (1, 1.05)], SWELL, .85),                                 # 5 hoo, down and up again
    (.070, [(0, 1.10), (.4, 1.14), (1, 1.10)], QUICK, .85),                                 # 6 hup
    (.155, [(0, .95), (.3, .93), (1, .74)], LONG, .9),                                      # 7 hoo, and that's that
]
def hoo(i): lasts, high_, hard, times = HOOS[i]; return Breath(lasts + .06).note(.002, lasts, high_, hard, times)

# --- saying it

RUDE = (ow, saw, yawn, ha)       # the ones he isn't being polite in
def dry(what, seed=1):
    """One of the functions up there, said, with no room round it. A hoot grows out of nothing, so the nothing's cut off: a finger shouldn't have to wait."""
    voice = 'tawny' if what in RUDE else 'caught'; x = tidy(stereo(throat(what(), np.random.default_rng([seed, *voice.encode()]), **VOICES[voice])))
    top = np.abs(x).max(1); return cut_in(x[max(0, int(np.argmax(top > top.max() * .02)) - int(.0018 * SR)):], 1.0)
def syllable(i): return dry(lambda: hoo(i), 10 + i)
