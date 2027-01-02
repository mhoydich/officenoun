"""The start: three lamps over the gate, and then the bell and the gate.

The lamps are floodlights: a breaker slams shut in an iron cupboard, each heavier than the last.
A bell that's being rung is a hammer that shakes itself, fifteen times a second. What you hear as brrrring is the top of every stroke: the high notes are gone before the next one, and the low ones run together under them.
It rings, you look up, and then the gates go, one two three four five six, with the bell still ringing. Six gates are six because they don't go at once: each has its own size, its own place and its own moment, and a hole after it that's long enough to hear."""
from parts import *

COUNT_LUFS, GATE_LUFS = (-25, -24, -23), -16.1
MAINS = 60                                                 # it's California
SIZE, HEAVY = (1.0, .80, .62), (1.0, 1.3, 1.8)             # the three lamps: how low, and how heavily it lands


# ---- the three lamps

def drops(r, sec, every, spread):
    """A line that wanders: how something rough gets louder and quieter."""
    u = np.arange(0, sec + every * 2, every); return np.interp(np.arange(n(sec)) / SR, u, r.lognormal(0, spread, len(u)))


def hum(r, sec):
    """A big lamp taking its current. It hums at twice the mains, loudest in the first few hundredths while the wire's cold. It's rough, and you'd hardly notice it."""
    t = np.arange(n(sec)) / SR; y = np.zeros(len(t))
    for j in range(1, 14):
        f = 2 * MAINS * j * (1 + r.normal(0, .0003)); shape = .16 / j ** .5 + np.exp(-t / (.045 * r.uniform(.6, 1.6)))
        y += np.sin(2 * np.pi * f * t + r.uniform(0, 6.28)) * r.uniform(.2, 1) * j ** -.8 * shape
    y += band(r, len(t), 200, 1800, 1) * np.abs(np.sin(2 * np.pi * MAINS * t)) * np.exp(-t / .06)
    return y * drops(r, sec, .012, .35) * np.minimum(1, t / .004) * np.clip((sec - t) / sec, 0, 1) ** 2


def lamp(j):
    """Lamp 0, 1 or 2 coming on."""
    r = dice('lamp', 'c', j); size, heavy = SIZE[j], HEAVY[j]; x = np.zeros(n(1.6)); low = 190 * size; m = 38
    own = np.exp(r.uniform(math.log(low), math.log(4200 * size), m)); share = r.uniform(.3, 1, m) * r.choice((-1, 1), m)
    def slam(touch):
        notes = [(f, .14 * heavy ** .4 * (low / f) ** .4 * r.uniform(.6, 1.2), g * (low / f) ** .12 * r.uniform(.6, 1.3)) for f, g in zip(own, share)]
        y = hit(rings(.5, notes), press(touch)); y /= np.abs(y).max(); t = np.arange(n(.12)) / SR
        return put(y, band(r, len(t), 220 * size, 3600 * size, 1) * np.exp(-t / .014) * np.minimum(1, t / .001), 0, .60)      # most of a slam has no note in it
    put(x, hit(scrap(r, 1500 * size, 7500, 16, .025, .5), press(.10)), .0006, .55)
    for at, touch, much in ((.012, .45 * heavy ** .5, 1.0), (.064 + .009 * j, .7 * heavy ** .5, .45), (.108 + .014 * j, .8, .14)): put(x, slam(touch), at, much * 1.3)
    put(x, hum(r, .5 + .2 * j), .02, .030 * (1 + .33 * j)); return x[:n(1.0)]


# ---- the bell and the gate

# An electric bell on a wall, as big as a plate. first: its lowest note (Hz). notes: how loud each of its notes is (dB), the lowest first. You hardly hear that one, or it's a burp.
# rests: how long a low one takes to die (s), and from which pitch up they're quicker. a second: strokes. stops: how much of the last stroke is left once the hammer's hit it again.
# uneven: how far the strokes wander, in time and in loudness. works: the hammer swinging back against its stop, and the little spark that makes it go.
WALL = dict(first=560, notes=(-28, -8, 0, 0, -1, -3, -7), rests=(.62, 1500), a_second=15.5, stops=.42, uneven=(.030, .14), touch=.20, works=.16)
RINGS, OPENS = 1.42, (.420, .497, .561, .655, .722, .809)  # how long it's rung for, and when each gate goes, from left to right (s)
LOWEST, BELL = 205, .55                                    # the lowest note of the biggest gate (Hz), and how loud the bell is against the gates


def rung(r, k, sec):
    """A bell that's being rung. Every stroke's a new one on top of what's left of the last one, so its notes help each other or get in each other's way, and that's the jangle."""
    lasts, top = k['rests']; own = [(k['first'] * q * r.uniform(.992, 1.008), db(g)) for q, g in zip(DOME, k['notes'])]; own += [(f * r.uniform(1.003, 1.006), g * .55) for f, g in own]
    dies = [lasts / (1 + (f / top) ** 1.6) + .035 for f, _ in own]; out = np.zeros(n(sec + lasts * 1.5)); every = 1 / k['a_second']; at, ats = .0006, []
    while at < sec: ats.append(at); at += every * (1 + r.normal(0, k['uneven'][0]))
    turn = r.uniform(.8, 1.2, len(own))
    for i, a in enumerate(ats):
        long = (ats[i + 1] - a if i + 1 < len(ats) else lasts * 1.5); hard = (1 + r.normal(0, k['uneven'][1])) * (.82 if i == 0 else 1)
        ring = hit(rings(min(lasts * 1.5, len(out) / SR - a), [(f, d, g * w * r.uniform(.6, 1.3) * r.choice((-1, 1))) for (f, g), d, w in zip(own, dies, turn)]), press(k['touch'] * r.uniform(.9, 1.15)))
        for b in ats[i + 1:]:                              # what the next hammer blows leave of it
            j = n(b - a); m = n(.006)
            if j + m >= len(ring): break
            ring[j:j + m] *= np.linspace(1, k['stops'], m); ring[j + m:] *= k['stops']
        put(out, ring, a, hard); put(out, hit(scrap(r, 2400, 8000, 9, .010), press(.12)), a, .10 * hard)
        put(out, hit(scrap(r, 800, 3000, 8, .014), press(.35)), a + min(long, every) * .52, k['works'] * r.uniform(.6, 1.2))
        m = n(.004); put(out, band(r, m, 1800, 6000, 1) * np.hanning(m), a + .006, k['works'] * .5)
    return one(out)


def iron(r, low):
    """One gate: a magnet lets go, a spring throws two iron doors open, and they hit their stops and bounce. It's a frame of pipe with a pad on it, so it clanks more than it rings."""
    x = np.zeros(n(.75)); m = 44; own = np.sort(np.exp(r.uniform(math.log(low), math.log(4600), m))); share = r.uniform(.4, 1, m) * r.choice((-1, 1), m); t = np.arange(n(.06)) / SR
    pipe = [(f, r.uniform(.16, .42), r.uniform(.4, 1)) for f in low * 2.7 * np.array((1, 1.59, 2.33, 3.17, 4.4)) * r.uniform(.94, 1.06, 5)]
    def slam(touch, dies):
        y = one(hit(rings(.5, [(f, dies * (low / f) ** .35 * r.uniform(.7, 1.3), g * r.uniform(.6, 1.3) * (low / f) ** .10) for f, g in zip(own, share)]), press(touch)))
        return put(y, one(band(r, len(t), low, 2600, 1) * np.minimum(1, t / .0009) * np.exp(-t / .008)), 0, .50)
    put(x, one(hit(scrap(r, 1300, 5200, 14, .012), press(.18))), 0, .20)                             # the latch
    put(x, slam(.42, .125), .011, 1.0); put(x, one(hit(rings(.6, pipe), press(.35))), .011, .12)
    bounce = .011 + .050 * r.uniform(.8, 1.2); put(x, slam(.8, .07), bounce, .22); put(x, slam(1.0, .05), bounce + .036 * r.uniform(.8, 1.2), .09)
    return x


def gate():
    r = dice('gate', 'd'); x = np.zeros((n(3.2), 2)); put(x, side(rung(dice('bell', 'd'), WALL, RINGS), .15), 0, BELL)
    big = r.permutation(np.linspace(1, 1.62, 6))           # six sizes, none of them next to the one it's most like
    for i, at in enumerate(OPENS): y = iron(r, LOWEST * big[i]); put(x, side(y / db(loud(y)) * .11, -.75 + .3 * i), at, r.uniform(.82, 1.08))
    return done(x, GATE_LUFS, 'room', longest=2.6)


def sounds():
    for j in range(3): yield f'count-{j}', done(lamp(j), COUNT_LUFS[j], 'room', longest=2.2)
    yield 'gate', gate()
