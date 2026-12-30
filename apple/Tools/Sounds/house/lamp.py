"""The switch for the lamp: an old light switch on a plaster wall. It's the most heard sound in the building, once every 22 seconds all evening.

You push, a spring gives, and it goes over: clunk. So there are two contacts, very close together, and the second one's the heavy one. What you hear is
the box it's in and the wall behind that: low, wooden, and over in a twentieth of a second. The metal's only the hard edge on the front of it.

Why there isn't a note in it anywhere: the one before this had bits of brass that rang at about 2100 Hz for a fiftieth of a second. That's not long, but the
room is what goes on after a click, and a room holds on to whatever it's given. Give it a note, and it's a bell for a fifth of a second. So the metal here is
dead. It's every note at once, falling off smoothly, and the ones over 1500 Hz are gone in less than eight thousandths of a second.

That one's still here: it's a, in old_lamp.py. lever is h: a short lever in a small box, quick and dry. turned is k: a round porcelain one on a block of
wood, that you turn, and it lands thick. toggle is the one that goes in: that's the word beside lamp in choices.json.

When they knock, for the bumps in Phone/Touch.swift (in seconds): a at 0 and .030, or .035 going off. h at 0 and .011, or .012 going off. k at 0 and .015, either way."""
import functools
from bits import *
import old_lamp

LOUD = -30                     # happens all the time

@functools.lru_cache(None)
def dead(lo, dies, slope, seed, hi=9000, sec=.03):
    """Metal that's held so tight that it can't ring: every note there is from lo up, all at once, and the higher they are the sooner they've gone.
    dies: how long the lowest one lasts. slope: how much quieter it gets, in dB for every octave up. Some seeds have a lump in them that's nearly a note. These haven't."""
    n = int(sec * SR); r = np.random.default_rng(seed); t = np.arange(n) / SR; out = np.zeros(n); steps = np.geomspace(lo, hi, 13)
    for a, b in zip(steps, steps[1:]): f = math.sqrt(a * b); x = band(r.standard_normal(n + 2000), a, b, 1)[2000:]; out += x / x.std() * (f / lo) ** (slope / 6.02) * np.exp(-6.91 * t / (dies * (lo / f) ** .8)) * math.sqrt(b - a)
    return out / np.sqrt((out ** 2).sum())
def said(push, sound): return as_loud(signal.fftconvolve(push, sound)[:len(push)])
def boxed(push, modes, up=1.0): return as_loud(ring(push, [(f * up, d, a) for f, d, a in modes]))
def held(modes, rng, much=1.2):
    """The same thing with your finger on it somewhere else: every one of its notes a bit louder or softer, by about so many dB."""
    return [(f, d, a * dB(much * rng.standard_normal())) for f, d, a in modes]

PLASTER = Wood(41, every=34, soaks=.14, lo=170, hi=2600, speaks=400, slope=3, over=500)       # the wall: plaster on thin strips of wood. It hardly rings at all
SMALL = ((314, .027, .35), (536, .026, 1.0), (734, .022, -.95), (995, .018, .90), (1302, .013, -.75), (1480, .009, .45), (1760, .006, -.25))       # a small box with a lid: (Hz, how long it lasts, how loud). Seven of them, all much of a size, so no one of them's a note
BLOCK = ((251, .040, -.50), (377, .044, 1.0), (542, .036, -.90), (778, .024, .62), (1066, .0125, -.25), (1256, .0085, .10))                            # a thick round block of wood, hollow at the back. It's lower than the box. The second and the third are the tock
SPRING, WHEEL = {True: 47, False: 40}, {True: 74, False: 58}               # nothing's flat, so nothing meets all at once. Which points of it touch, and in what order, for on and for off
TIN, CLAY = (950, .0068, -7, 83), (850, .0064, -9, 8)                      # the edge on the front of it: metal in a tin box, and porcelain

def lever(on, seed=1, sec=.70):
    """h: a short lever, and a spring in a box behind it. The spring gives, the lever goes over, it lands, and it bounces, because it's light.
    Going off it's the same switch the other way up: it takes a moment longer, it's a bit lower, it lands softer, and it's loose when it gets there."""
    rng, same = np.random.default_rng([61, on, seed]), np.random.default_rng([61, on, SPRING[on]]); n = int(sec * SR); edge, push, wall = np.zeros(n), np.zeros(n), np.zeros(n)
    a = .0006; s = a + (.0102 if on else .0128) + rng.uniform(-.0007, .0007); first, ms, where = rng.uniform(.85, 1.15), rng.uniform(.93, 1.08), rng.uniform(-.03, .03)      # it's the spring that does it and not your finger, so it's nearly the same every time
    if on:
        hit(edge, a, .42 * first, .16, same, 3, .8); hit(push, a, .24 * first, .7, same, 2, .6); hit(wall, a, .10 * first, 1.2, same)                    # the spring
        hit(edge, s, 1.0, .20 * ms, same, 4, 1.2); hit(push, s, 1.0, .95 * ms, same, 4, 1.4); hit(wall, s + .0004, 1.0, 1.7, same, 3, 2)                  # and it lands
        hit(edge, s + .0043 * ms, .14, .28, same, 1, .5); hit(push, s + .0043 * ms, .22, 1.1, same, 1, .8); hit(push, s + .0072 * ms, .09, 1.2, same)
    else:
        hit(edge, a, .46 * first, .22, same, 3, .9); hit(push, a, .30 * first, .9, same, 2, .7); hit(wall, a, .13 * first, 1.4, same)
        hit(edge, s, .9, .27 * ms, same, 4, 1.5); hit(push, s, 1.0, 1.3 * ms, same, 4, 2.0); hit(wall, s + .0004, 1.0, 2.4, same, 3, 3)
        hit(push, s + .0058 * ms, .28, 1.5, same, 2, 1.2); hit(push, s + .0150 * ms, .11, 1.7, same, 1, 1)                                               # it's loose
    body = boxed(push, held(SMALL, rng), 1 if on else .93) + as_loud(PLASTER.struck(wall, (.4 if on else .55) + where)) * .40
    return as_loud(body) + said(edge, dead(*TIN)) * (.95 if on else .80)

def turned(on, seed=1, sec=.70):
    """k: a round porcelain switch. You turn it, and a wheel jumps a quarter of the way round and drops into its notch. It's heavy, so it doesn't bounce: one thick tock.
    You turn it the same way for off, but then it hasn't got the blades to push in between, so it lands lower and looser."""
    rng, same = np.random.default_rng([62, on, seed]), np.random.default_rng([62, on, WHEEL[on]]); n = int(sec * SR); edge, push, wall = np.zeros(n), np.zeros(n), np.zeros(n)
    a = .0006; soft = 1 if on else 1.25; s = a + (.0140 if on else .0151) + rng.uniform(-.0006, .0004); first, ms, where = rng.uniform(.85, 1.15), rng.uniform(.93, 1.08) * soft, rng.uniform(-.03, .03)
    hit(edge, a, .36 * first, .24 * soft, same, 3, 1.2); hit(push, a, .27 * first, 1.0 * soft, same, 2, 1.2); hit(wall, a, .10 * first, 1.8, same)       # the wheel lets go
    hit(edge, s, 1.0, .26 * ms, same, 4, 1.2); hit(push, s, 1.0, .80 * ms, same, 5, 1.4); hit(wall, s + .0005, 1.0, 2.0 * ms, same, 3, 2.5)              # and drops
    if not on: hit(push, s + .0095, .15, 1.7, same, 2, 1.5)                                                                                             # it rocks in its notch
    body = boxed(push, held(BLOCK, rng), 1 if on else .92) + as_loud(PLASTER.struck(wall, 1.3 + where)) * .30
    return as_loud(body) + said(edge, dead(*CLAY)) * (.50 if on else .44)

GOES = dict(a=old_lamp.toggle, h=lever, k=turned)
def toggle(on, seed=1): return GOES[choice('lamp')](on, seed)
