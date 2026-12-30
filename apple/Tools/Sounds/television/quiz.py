"""The owl asks a question: a clock on the wall, four enamel plates, and whether you were right.

A clock's tick isn't one sound. The wheel lets go, lands on the next tooth, and the pendulum's rod gets a push: three taps inside a fortieth of a second, and the case they're in.
An enamel plate is a thin steel disc with glass baked on to it, so it starts like a bell and stops like a cup.
Being wrong isn't a buzzer. It's something small going wrong in the same room, and nobody minding."""
from parts import *
import house

TICK_LUFS, PLATE_LUFS, RIGHT_LUFS, WRONG_LUFS = -29, -24.5, -22, -23
# The clock. TAPS: when each comes, in ms, and how hard. BRASS: the wheels: from, to, and seconds to die. CASE: what they're in: from, to, how many notes, and how long the lowest lasts. TOCK: how much lower the second one is.
TAPS, BRASS, CASE, TOCK = ((0, 1), (6.9, .46), (12.5, 1.04)), (2900, 4750, .017), (950, 3170, 19, .045), .71
PLATES = (1047, 1175, 1319, 1568)                          # the lowest note of each plate, in Hz: C D E G. They're about as big as a saucer
DISC = (1, 1.73, 2.33, 3.91, 4.11, 6.30, 6.71, 7.34, 8.80, 10.1, 11.4, 11.9, 13.9, 16.0, 16.7, 18.9, 20.6)     # the notes of a flat round plate with nothing holding its edge


# ---- the clock

def tick(tock):
    """tock: 0 for the tick, 1 for the tock."""
    r = dice('clock', 'a'); x = np.zeros(n(1.2)); lower = TOCK if tock else 1; low, high, dies = BRASS; a, b, m, lasts = CASE
    case = scrap(r, a * lower, b * lower, m, lasts, 2.0); wheels = scrap(r, low * lower, high * lower, 18, dies, .3); r = dice('clock', 'a', tock)
    for at, much in TAPS:
        at = .0006 + at / 1000 * r.uniform(.85, 1.15) * (1.12 if tock else 1); much *= r.uniform(.85, 1.1)
        put(x, hit(wheels, press(.10)), at, much * .6); put(x, hit(scrap(r, low, high, 8, dies * .6), press(.08)), at, much * .35); put(x, hit(case, press(.30)), at, much * .35)
    return done(x, TICK_LUFS, 'near', longest=1.1)


# ---- the plates

def enamel(r, f, lasts):
    """The notes of a plate. There are a lot of them, all about as loud as each other, and each is two, because the hole makes it lopsided. The glass on it eats them quickly."""
    own = [(f * q * r.uniform(.98, 1.02), lasts / q ** .6 * r.uniform(.7, 1.3), db(-.3 * math.log2(q)) * r.uniform(.6, 1.2)) for q in DISC]
    return own + [(g * r.uniform(1.006, 1.018), d * .9, much * .6) for g, d, much in own]


def wall(): return scrap(dice('wall'), 170, 1500, 16, .07, 2.0)


def plate(i):
    """One of the four, going up on its hook. The hole finds the hook, and it swings against the wall and settles: four taps, each sooner and softer, and never quite the same part of the rim."""
    r = dice('plate', 'a', i); own = enamel(r, PLATES[i], .22); x = np.zeros(n(1.3))
    def ding(touch): return one(hit(rings(.6, [(f, d, g * r.uniform(.4, 1.3)) for f, d, g in own]), press(touch)))
    put(x, hit(scrap(r, 2600, 9000, 10, .012), press(.08)), .0006, .16); put(x, ding(.20), .0008, .75); at, much = r.uniform(.053, .071), 1.
    for j in range(4): put(x, ding(.28), at, much); put(x, one(hit(wall(), press(.9))), at, .50 * much); at += r.uniform(.062, .085) * .84 ** j; much *= r.uniform(.38, .55)
    return done(x, PLATE_LUFS, 'hand', longest=1.0)


# ---- right

def glass(midi, sec, r, hard=.6):
    """The house's glass."""
    k = n(sec + 1.5); t = np.arange(k) / SR; y = np.zeros(k); f0 = hz(midi)
    for ratio, much, lasts in ((1, 1, .72), (1.0012, .25, .68), (2, .16, .34), (3.985, .08, .14), (5.960, .025, .06)):
        if f0 * ratio > SR * .44: continue
        e = np.exp(-t / max(.04, sec * lasts)); up = max(12, n(.009 + .004 * (1 - hard))); e[:up] *= .5 - .5 * np.cos(np.linspace(0, np.pi, up))
        y += much * e * np.sin(2 * np.pi * f0 * ratio * np.cumsum(1 + .0035 * np.exp(-t / .018)) / SR + r.uniform(0, 6.28))
    m = n(.025); y[:m] += band(r, m, 400, 1600) * np.exp(-np.arange(m) / (.004 * SR)) * .025 * hard; e = n(.35); y[-e:] *= .5 + .5 * np.cos(np.linspace(0, np.pi, e))
    return y * .28 * hard


def between(y, where):
    """Between the two ears, like `side`, but the far ear hears it a hair later as well."""
    a = (where + 1) * math.pi / 4; late = n(abs(where) * .00045); out = np.zeros((len(y) + late, 2)); near, far = (1, 0) if where > 0 else (0, 1); g = (math.cos(a) * 1.414, math.sin(a) * 1.414)
    out[:len(y), near] = y * g[near]; out[late:, far] = y * g[far]; return out


def right():
    """The lamp comes on, and two notes of the house's glass go up: somebody's pleased for you."""
    r = dice('right', 'a'); x = np.zeros((n(2.8), 2)); r.random(238)                               # throws that nothing uses. Without them it isn't the glass that was liked
    for at, m, much, where in ((.088, 79, .8, -.1), (.210, 84, 1.0, .1)): put(x, between(glass(m, .75, r), where), at, 3.0 * much)
    y = house.on(); put(x, y, 0, db(loud(x) - 5 - loud(y)))                                        # the house's own switch, and loud enough to be noticed
    return done(x, RIGHT_LUFS, 'near', longest=2.6)


# ---- wrong

HUH = -8.6                                                 # how loud the owl is, next to a plate whose first tink is as high as 1


def wrong():
    """He looks up, "huh?", and your plate's hanging by one corner, swinging on its hook: tink … tink … tink, slower than a clock and softer each time."""
    r = dice('wrong', 'f'); x = np.zeros((n(2.4), 2)); own = enamel(r, 1180, .20); hook = scrap(r, 1250, 3600, 9, .030, .4)
    def ding(much, left): return one(hit(rings(.5, [(f, d, g * r.uniform(.4, 1.3) * (1 if (i % 2) == left else .45)) for i, (f, d, g) in enumerate(own)]), press(.24 + .10 * (1 - much))))
    put(x, side(one(hit(scrap(r, 1500, 7000, 12, .014), press(.12))), .1), .0006, .30); at, gap, much, left = .034, .238, 1.05, 0
    while much > .09:
        put(x, side(ding(much, left), .16 * (1 if left else -1)), at, much); put(x, side(one(hit(wall(), press(1.0))), .1), at, .42 * much)
        for j in range(r.integers(5, 8)): put(x, side(hit(hook, press(.3)), .1), at + gap * (.30 + .055 * j) * r.uniform(.98, 1.02), .035 * much ** .5 * math.sin(math.pi * (j + 1) / 8))       # and the hook squeaks on the way back
        at += gap * r.uniform(.97, 1.03); gap *= .985; much *= .66; left = 1 - left
    y = house.huh(); put(x, y, .300, db(HUH - loud(y))); return done(x, WRONG_LUFS, 'near', longest=2.4)


def sounds():
    for i in (0, 1): yield f'tick-{i}', tick(i)
    for i in range(4): yield f'plate-{i}', plate(i)
    yield 'right', right(); yield 'wrong', wrong()
