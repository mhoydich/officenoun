"""The photograph at the finish. A big old camera with a dish on the side of it, and a glass bulb full of foil.

The shutter goes, a tick lights the foil, and it burns in a few hundredths of a second: a clean pop, and what's left of the foil fizzing away.
Then the glass is hot, and as it cools it goes ping. Twice, each on its own. Lots of little pings close together are gravel, or somebody breaking a window."""
from parts import *

LUFS = -19
SHUTTER, GOES = (.0006, .030), .056                        # when the shutter opens and shuts, and when the bulb goes (s)
POP = ((170, 520, .004, .017, 0), (420, 1500, .002, .010, 0), (1300, 3600, .0012, .006, -5))   # in layers: from and to (Hz), how fast it comes up, how long it takes to die (s), how loud (dB)
PUSH, TICK, DISH = .30, -5, -14                            # how much of the pop's one push and not a rush, and how loud the spark and the dish are (dB)
SIZZLE = (3300, 9000, .19, -13)                            # from and to (Hz), how long it takes to die (s), how loud (dB)
PINGS, PING = (.90, 1.34), -17                             # when each one comes (s), and how loud the first one is (dB)


def chink(r, low, high, dies):
    """Small thin metal parts meeting: a clutter of high notes, and a puff of nothing in particular."""
    y = hit(scrap(r, low, high, 28, dies, 0, .16), press(.15)); m = n(.05); z = band(r, m, low, high, 1) * np.exp(-np.arange(m) / SR / .0036)
    y /= np.abs(y).max(); y[:m] += z / np.abs(z).max(); return y


def shutter(r):
    """Thin steel leaves, in a wooden box. They always come in twos."""
    x = np.zeros(n(.3))
    for at, low, much in ((SHUTTER[0], 1300, .9), (SHUTTER[1], 1000, 1.)):
        put(x, chink(r, low, 9000, .010), at, .46 * much); put(x, chink(r, low * 1.35, 9000, .007), at + .009, .46 * much * .4)
        put(x, one(hit(scrap(r, 330, 2200, 16, .040, 1.5), press(.7))), at + .001, .46 * much * .9)
    return x


def bulb(r):
    """The foil goes, all of it at once, inside a dish."""
    x = np.zeros(n(.6)); put(x, one(above(np.concatenate([press(24, .35), np.zeros(n(.2))]), 60, 1)), 0, PUSH)
    for low, high, up, dies, much in POP: put(x, one(shaped(r, .5, low, high, up, dies, 1, .10, .008)), 0, db(much))
    put(x, one(hit(rings(.05, [(f, .012, r.uniform(.4, 1)) for f in r.uniform(1700, 5200, 7)]), press(.16))), .0005, db(TICK))
    return put(x, one(hit(scrap(r, 480, 2600, 14, .07, 1.5), press(1.6))), .002, db(DISH))


def ping(r, f):
    """Hot glass, giving a little."""
    return one(hit(rings(.18, [(f, .10, 1), (f * 1.006, .08, .5), (f * r.uniform(1.44, 1.56), .05, .4), (f * r.uniform(2.0, 2.2), .03, .15)]), press(.17)))


def flash():
    r = dice('flash', 'e'); x = np.zeros((n(2.4), 2)); put(x, side(shutter(r), -.08)); put(x, side(bulb(r), .08), GOES)
    low, high, dies, much = SIZZLE; put(x, side(one(shaped(r, 1.2, low, high, .035, dies, 1, .28, .010)), .12), GOES + .010, db(much))
    pitch = r.permutation(np.geomspace(3500, 6400, len(PINGS)))
    for i, (at, f) in enumerate(zip(PINGS, pitch)): put(x, side(ping(r, f), .15 + r.uniform(-.1, .1)), at, db(PING - 1.2 * i + r.uniform(-1.5, 1.5)))
    return done(x, LUFS, 'near', longest=2.2)


def sounds(): yield 'flash', flash()
