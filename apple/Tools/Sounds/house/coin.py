"""One coin, up, and down, and standing up again.

A coin's a flat round plate that isn't held anywhere. How wide and how thick it is says how high it sings. Its notes are nowhere near a scale:
if the lowest is 1, the next ones are 1.73, 2.33, 3.9 and 4.1. It's never perfectly round, because there's a king on one side, so nearly all of
its notes come twice, a hair apart.
In the air it's turning over. Each note bends the coin into its own shape, and that shape's loud one way and silent another, so as it turns the
notes come and go, and the two halves of each one take turns. A note that rings steadily is a triangle. One that flutters is a coin.
On the tray the same notes are there, but they're stopped every time it lands, and in between there's the tray. What says "coin" is the taps
getting quicker at the end.
Two hundred real ones have been recorded for a paper called "Can One Hear the Fate of a Coin?"."""
from bits import *

LOUD = -23.5                   # now and then
SMALL = -28.5                  # and the coin standing up again, which is as small a thing as a lamp or a step
def struck(low_, split, dies):
    """Its notes: Hz, how far apart the two halves of it are, how long it'd ring if nobody touched it, how loud, and how many still lines there are across the coin while it's ringing."""
    return [(low_, split, dies, 1.0, 2), (low_ * 1.73, 0, dies * .55, .55, 0), (low_ * 2.33, split * .7, dies * .62, .50, 3), (low_ * 3.90, split * .5, dies * .30, .22, 1), (low_ * 4.10, split * .6, dies * .34, .20, 4)]
def dish(lowest, highest, many, dies, seed): return clutter(lowest, highest, many, dies, np.random.default_rng(seed), -.4)      # a little brass tray on a desk. It isn't a bell: it's got a wooden desk against its back

FLORIN = dict(notes=struck(6270, .0075, .80), tray=dish(700, 7000, 24, .07, 53), mix=(.60, .25, .80))       # a silver one, 28.5 mm across: its notes, the tray it lands in, and how loud the tray, the desk and the coin are
PENNY = dict(notes=struck(4300, .0060, .95), tray=dish(480, 5200, 22, .12, 51), mix=(.85, .30, .50))         # a big brown one, 41 mm across and 2 mm thick. Any bigger is lower, and near 3150 it's a smoke alarm

def singing(n, notes, start, rng, turns, beside=1.1):
    """The coin in the air. It slows down a little, and it doesn't turn quite true, so no two throws are the same. beside: how far round from the way it's spinning you're standing."""
    t = np.maximum(0, np.arange(n) / SR - start); go = np.arange(n) / SR >= start; way = np.pi * np.cumsum(turns * (1 - .10 * t) * go) / SR + rng.uniform(.3, .6); lean = beside + .16 * np.sin(2 * np.pi * 2.3 * t + rng.uniform(0, 6)); out = np.zeros(n)
    facing = np.sin(lean) * np.cos(way); along = np.cos(lean) + 1j * np.sin(lean) * np.sin(way)       # where you are, if you ask the coin
    for hz, split, dies, much, lines in notes:
        shape = facing * along ** lines; shape /= np.abs(shape).max(); two = [np.sin(2 * np.pi * hz * (1 + side * split / 2) * t + rng.uniform(0, 6)) for side in (-1, 1)]
        out += much * np.exp(-6.91 * t / dies) * go * np.minimum(1, t / .00025) * (shape.real * two[0] + shape.imag * two[1])
    return out
def nail(n, at_, rng):
    """A thumbnail coming off the side of a finger and catching the edge of it: a tick, and the milled edge going by."""
    push = np.zeros(n); hit(push, at_, 1.0, .11, rng, 4, 1.2); x = ring(push, clutter(1450, 8200, 12, .012, np.random.default_rng(41), -.3)); edge = np.zeros(n)
    for i in range(12): hit(edge, at_ + .0003 + .00042 * i * rng.uniform(.9, 1.1), rng.uniform(.4, 1) * math.exp(-i / 5), .05, rng)
    y = ring(edge, clutter(3800, 15000, 14, .010, np.random.default_rng(43), 0)); return x / np.abs(x).max() + .5 * y / np.abs(y).max()
def ting(seed=2, sec=1.7):
    """Up it goes, turning 38 times a second, as fast as they really do off a good thumb. It isn't let ring for as long as it could, and the thumbnail's louder than it needs to be, because the longer it sings the more it's a little bell."""
    rng = np.random.default_rng(seed); n = int(sec * SR); s = singing(n, [(hz, split, dies * .75, much, lines) for hz, split, dies, much, lines in FLORIN['notes']], .0012, rng, 76)
    return pan(nail(n, .0006, rng) * 1.2 + s / np.abs(s).max(), 0)

LANDINGS = [  # when it touches and how hard, and then how it settles: from, to, how many taps a second at first, and at the end
    ([(0, 1.0), (.128, .50), (.208, .27), (.258, .15), (.288, .09)], (.30, .46, 34, 70)),        # flat, more or less
    ([(0, .75), (.021, .45), (.150, .42), (.236, .24), (.292, .14)], (.31, .62, 19, 66)),        # on its edge, so it goes round and round before it lies down
    ([(0, .90), (.104, .62), (.168, .20), (.232, .16)], (.25, .37, 30, 52)),                     # off the rim, and in
]
STANDS = [(.0008, 1.0), (.0360, .40), (.0585, .16)]              # and how it stands up again, when it's only been turned over by hand
def touches(hits, coin, rng, n, mix, held=1.0):
    """hits: (when, how hard) for each time it touches. held: 1 is loose, and less is a coin that's leaning on something, so it stops sooner."""
    edge, below, sings = np.zeros(n), np.zeros(n), np.zeros(n); times = [a for a, _ in hits] + [n / SR]
    for (a, h), b in zip(hits, times[1:]):
        hit(edge, a, h, .06 + .05 * (h < .3), rng, 2, .3); hit(below, a, h, .8, rng, 1, .6); k = int(a * SR); u = np.arange(min(n - k, int((b - a + .004) * SR))) / SR
        for hz, split, dies, much, _ in coin['notes']:                                # it sings between one touch and the next, and each touch stops it
            two = np.sin(2 * np.pi * hz * (1 - split / 2) * u + rng.uniform(0, 6)) + .8 * np.sin(2 * np.pi * hz * (1 + split / 2) * u + rng.uniform(0, 6)); sings[k:k + len(u)] += h * much * two * np.exp(-6.91 * u / (dies * held * (.36 if h > .12 else .10))) * np.minimum(1, u / .0002) * np.clip((b - a + .004 - u) / .004, 0, 1)
    brass, wood, sung = mix; x = ring(edge, coin['tray']); y = ring(below, clutter(290, 1500, 10, .05, np.random.default_rng(52), -.6)); return pan(x / np.abs(x).max() * brass + y / np.abs(y).max() * wood + sings / np.abs(sings).max() * sung, .05)
def clink(i, seed=1, sec=.95):
    """Down it comes. Three landings."""
    rng = np.random.default_rng([seed, i]); hits, (at_, til, slow, quick) = LANDINGS[i]; hits = [(.0008 + a, h) for a, h in hits]; start = at_
    while at_ < til: u = (at_ - start) / (til - start); hits.append((at_, .085 * (1 - .75 * u) * rng.uniform(.7, 1.2))); at_ += rng.uniform(.93, 1.07) / (slow * (quick / slow) ** u)
    return touches(hits, PENNY, rng, int(sec * SR), PENNY['mix'])
def stood(seed=1):
    """You've had a look at the other side and let go, and it swings back and stands up straight. Its edge finds the stand, and finds it again. It's leaning on something, so it hardly sings."""
    brass, wood, sung = FLORIN['mix']; return touches(STANDS, FLORIN, np.random.default_rng([seed, 9]), int(.5 * SR), (brass * .6, wood * 1.4, sung * .5), .3)
