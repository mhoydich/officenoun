"""Doors: the one from one room of the museum into the next, and the one people come in by on the television."""
from bits import *
import old_door, steps

LOUD = -23.5                   # now and then
OAK = Wood(15, every=38, soaks=.10, lo=74, hi=4600, speaks=640)          # the door itself: forty millimetres of oak, so there's half as many notes in it as in the floor
FRAME = Wood(16, every=26, soaks=.12, lo=58, hi=3000, speaks=420)        # the frame and the wall it's in
LOCK = clutter(860, 8600, 34, .024, np.random.default_rng(13), -.25, .45)  # the lock: a dead lump of iron let into the edge of it. Any fewer notes than that and it's a little bell
TONGUE = clutter(2300, 9800, 17, .011, np.random.default_rng(14), -.1, .45) # and its tongue

def shut(seed=3, sec=.62, m=.062):
    """A heavy door shutting. The tongue of the latch rides up over the plate, the door meets its frame, first at the bottom and then all the way up, and the tongue drops into its hole. Then it rocks back, and the handle comes up."""
    rng = np.random.default_rng([71, seed]); n = int(sec * SR); swing, push, crack, wall, iron, tongue = (np.zeros(n) for _ in range(6)); a = .0005
    while a < m - .004: hit(swing, a, rng.uniform(.4, 1), rng.uniform(.7, 1.6), rng, 1, 1.2); a += rng.uniform(.0085, .0150)         # the last of the swing: forty kilos on two old hinges
    hit(tongue, m - .023, .6, .22, rng, 4, 1.8); slide = line(n, [(0, 0), (m - .022, 0), (m - .020, 1), (m - .004, .7), (m, 0), (9, 0)]); tongue += rubbed(n, 3000 + 0 * slide, slide, rng, 1500, 9000) * .010
    for a, much, ms in ((0, .55, 3.0), (.0042, 1.0, 4.2), (.0088, .62, 3.4), (.0165, .30, 5.0)):                                  # wood on wood, and it isn't flat
        landing(push, m + a * rng.uniform(.9, 1.1), much, 6, 1.2, ms, rng); landing(crack, m + a, much, 8, 1.6, .7, rng); hit(wall, m + a + .0006, much, ms * 1.5, rng, 2, 5)
    c = m + .0165; hit(crack, c, .5, .7, rng, 3, 2)
    for a, much in ((0, 1.0), (.0046, .42), (.0102, .22), (.019, .10)): hit(iron, c + a * rng.uniform(.9, 1.1), much, .28, rng, 4, 1.7)     # the tongue in its hole, and it bounces
    hit(push, m + .066, .17, 5.5, rng, 4, 9); hit(crack, m + .068, .10, 1.2, rng, 4, 7); hit(wall, m + .066, .15, 8, rng, 2, 8)        # it rocks back against the latch
    hit(iron, m + .094, .17, .42, rng, 3, 3.5); hit(iron, m + .118, .09, .40, rng, 2, 2.5)                                           # and the handle comes up
    air = warm(n, 110, 620, rng) * line(n, [(0, .8), (m - .012, 1), (m + .006, .5), (m + .05, 0), (9, 0)])                          # what was in the way goes round the edge
    return cut_in(high(as_loud(OAK.struck(swing, .05)) * .085 + as_loud(OAK.struck(push, .92)) * .9 + as_loud(OAK.struck(crack, 1.31)) * .55 + as_loud(FRAME.struck(wall, .3)) * .28 + as_loud(ring(iron, LOCK)) * .62 + as_loud(ring(tongue, TONGUE)) * .15 + air * .03, 60))

# --- from one room of the museum into the next. It has the time that he takes to walk through it, which is 1.2 seconds on the screen, and then it finishes.
# What says "door" is a latch at one end, one thud at the other, and hardly anything in between. Every knock you add in the middle, a second step, a bolt dropping, turns it into somebody walking about, or a horse.
# There are four goes at it, and they've all got the same latch, at the same moments: b, in old_door.py, and e, g and m in here

SILL = 1.02                    # when he steps over it. Any later, and on the screen he's been in there for a while
SHUTS = 1.86                   # and when it's closed behind him
LATCH = clutter(656, 5760, 16, .060, np.random.default_rng(13), -.35)    # a lump of iron screwed to a plank
PLANK = clutter(271, 2185, 26, .095, np.random.default_rng(15), -.6)     # the plank
FELT = clutter(314, 2530, 26, .095, np.random.default_rng(16), -.6)      # and the plank as the felt comes off it
def whole(push, notes): x = high(ring(push, notes), 210); return x / np.abs(x).max()
def oak(push, where, lo=70, hi=6000): return as_loud(high(low(OAK.struck(push, where, .6), hi, 1), lo))
def frame(push): return as_loud(FRAME.struck(push, .3, .6))
def step_in(n, much):
    """Him, stepping over the sill. Once: by the second one he's in the next room."""
    y = steps.socks(0); return add(np.zeros((n, 2)), y / np.abs(as_loud(y.mean(1))).max(), SILL, much)
def opening(n, rng):
    """The handle, the latch, and the felt letting go of the frame, from the top corner down."""
    latch, body, peel = (np.zeros(n) for _ in range(3)); at_ = .285
    hit(latch, .0008, .30, .4, rng, 4, 3); hit(latch, .125, 1.0, .40, rng, 5, 5); hit(body, .125, 1.0, 2.2, rng, 4, 5); hit(latch, .162, .4, .4, rng, 3, 3)
    while at_ < .53: hit(peel, at_, (rng.pareto(1.8) * .2 + .1) * math.sin(math.pi * (at_ - .27) / .27), rng.uniform(1.2, 3.0), rng); at_ += rng.exponential(.0035)
    return pan(whole(latch, LATCH) * .50 + whole(body, PLANK) * .62 + whole(peel, FELT) * .15, -.2)
def oiled(seed=2, sec=2.5):
    """e: oiled. Somebody looks after it, so there's nothing to hear while it turns. All the weight's in the latch and in how it shuts."""
    rng = np.random.default_rng(seed); n = int(sec * SR); x = opening(n, rng); close = np.zeros(n); hit(close, SHUTS, 1.0, 5.0, rng, 6, 22)
    return x + pan(whole(close, PLANK) * .7 * .6 + oak(close, .92) * .45 * .6, .1) + step_in(n, .40)
PINS = clutter(520, 3400, 18, .022, np.random.default_rng(17), -.5)      # two old iron pins in their sockets, and the end of the door they're screwed to
def hinge(n, goes, rng):
    """Iron that sticks and slips, a few dozen times a second, and never evenly. goes: (from, to, how many a second at first, and at the end, how much)."""
    push = np.zeros(n)
    for begins, ends, slow, quick, much in goes:
        at_ = begins
        while at_ < ends: u = (at_ - begins) / (ends - begins); hit(push, at_, much * math.sin(math.pi * u) ** .7 * rng.uniform(.35, 1), rng.uniform(.35, .8), rng, 2, 1.2); at_ += max(.4, 1 + .28 * rng.standard_normal()) / (slow * (quick / slow) ** u)
    return as_loud(high(ring(push, PINS), 330)) * .6 + oak(push, .05, 200, 1400) * .8
def through(seed=2, sec=2.6):
    """g: the same latch, and then something heavy that's moving and in no hurry: forty kilos on a hinge you can only just hear, and the air it pushes in front of it. A step over the sill. And it shuts by itself, deep and soft, on to its felt.
    No iron at that end: with a latch that long after the thud, it's a drawer full of knives."""
    n = int(sec * SR); x = opening(n, np.random.default_rng(seed)); rng = np.random.default_rng([76, seed]); push, crack, wall = (np.zeros(n) for _ in range(3))
    speed = line(n, [(0, 0), (.38, 0), (.62, .8), (.86, 1), (1.12, .45), (1.30, .30), (1.55, .55), (1.80, 1), (SHUTS - .012, 1.15), (SHUTS + .004, .5), (SHUTS + .05, 0), (9, 0)]); k = np.hanning(int(.05 * SR)); speed = np.convolve(speed, k / k.sum(), 'same')
    def ear(): return warm(n, 240, 700, rng) + .35 * warm(n, 700, 1800, rng) * speed
    one, two = ear(), ear(); air = np.stack([one + .4 * two, two + .4 * one], 1) * speed[:, None]
    turns = pan(hinge(n, [(.60, .80, 24, 46, 1), (.93, 1.05, 40, 26, .6), (1.50, 1.64, 30, 52, .7)], rng), -.15)
    for a, much, ms in ((0, .5, 6.0), (.0048, 1.0, 7.5), (.0105, .6, 6.0), (.0200, .28, 9.0)): landing(push, SHUTS + a, much, 7, 1.4, ms, rng); landing(crack, SHUTS + a, much, 7, 1.8, 1.5, rng); hit(wall, SHUTS + a + .0006, much, ms * 1.5, rng, 2, 6)
    hit(push, SHUTS + .078, .06, 7, rng, 4, 9)
    shuts = oak(push, .92) * .22 + oak(crack, 1.31, 230, 2600) * .15 + frame(wall) * .11
    return x + air * .011 + turns * .014 + step_in(n, .29) + pan(shuts, .1)

# --- m: b, mended. The handle, the latch and his foot are b's own. The air's half as loud, and lower. And it ends like a door that's shut

HOME = clutter(410, 1900, 15, .028, np.random.default_rng(18), -.5, .45) # the latch in its hole: it's iron, but there's wood all round it, so it's dull and it's over at once
DROPS = .038                   # how long after the thud that is. It has to be just after: much later, and it's a drawer full of knives
def breath(n, rng, begins=.30, up=.42, settles=.45, rest=.20):
    """The air that the door moves. It comes and goes the way b's does, but it's lower: most of it's under 300 Hz, where b's is under 520. Higher than that and it's a whoosh."""
    t = np.arange(n) / SR - begins; s = np.where(t < 0, 0, np.sin(np.pi / 2 * np.clip(t / up, 0, 1)) ** 2 * (rest + (1 - rest) * np.exp(-np.maximum(0, t - up) / settles))); s *= np.clip((n / SR - begins - t) / .9, 0, 1) ** 1.5
    def ear(): return warm(n, 150, 440, rng) + .28 * warm(n, 400, 1000, rng) * s + .5 * warm(n, 70, 160, rng)
    a, b = ear(), ear(); return np.stack([a + .35 * b, b + .35 * a], 1) * s[:, None]
def home(n, rng):
    """How it ends: a thud and a latch, one by one, each as loud as 1. The thud's made the way b's is, on its felt, but there's some weight under it. The latch is one dull clack, and it settles."""
    close, push, wall, iron, wood = (np.zeros(n) for _ in range(5)); hit(close, SHUTS, 1.0, 5.5, rng, 6, 22)
    for a, much, ms in ((0, .5, 6.0), (.0055, 1.0, 7.0), (.0125, .5, 7.0)): landing(push, SHUTS + a, much, 7, 1.4, ms, rng); hit(wall, SHUTS + a + .0006, much, ms * 1.4, rng, 2, 6)       # the weight of the door, and the wall it's in
    a = SHUTS + DROPS; hit(iron, a, 1.0, 1.2, rng, 4, 2.2); hit(wood, a, 1.0, 2.6, rng, 3, 3); hit(iron, a + .0085, .25, 1.3, rng, 2, 1.6)
    return as_loud(as_loud(high(ring(close, PLANK), 210)) + as_loud(oak(push, .92, 70, 1400) + frame(wall) * .55) * .7), as_loud(as_loud(ring(iron, HOME)) * .8 + as_loud(high(ring(wood, PLANK), 210)) * .5)
def mended(seed=2, sec=2.5):
    """m: b, mended. The thud's twice as loud as it was, so it's a door that shuts and not one that touches, and then the latch drops home, ten decibels under it."""
    n = int(sec * SR); x = opening(n, np.random.default_rng(seed)); thud, latch = home(n, np.random.default_rng([77, seed]))
    return x + breath(n, np.random.default_rng([78, seed])) * .0096 + pan(add(np.zeros(n), old_door.slipper(), SILL, .40) + (thud + latch * .27) * .30, .1)

# --- the same door again, for when you've had a look and you come back out. You're through it sooner, so it's the latch, the last of the swing, and it shuts behind you

SOON = .57                     # when it does
def behind(latch=.24, over=.05, sec=1.5):
    """g's own latch, half as loud as it was on the way in, and g's own swing. It shuts the way m does, with a small dull clack after the thud, because from here you'd hear it go home."""
    whole, y, k = through(), np.zeros((int(sec * SR), 2)), int(over * SR); up = np.sin(np.linspace(0, np.pi / 2, k))[:, None] ** 2
    a = whole[:int(latch * SR)].copy(); a[-k:] *= up[::-1]; add(y, a, 0, .5)
    b = whole[int((SHUTS - SOON + latch - over) * SR):int((SHUTS - .006) * SR)].copy(); b[:k] *= up; b[-k // 2:] *= np.linspace(1, 0, k // 2)[:, None]; add(y, b, latch - over, .6)
    thud, tongue = home(int((SHUTS + sec) * SR), np.random.default_rng([77, 2])); return add(y, pan(thud + tongue * .27, .1)[int((SHUTS - .1) * SR):], SOON - .1, .26)
