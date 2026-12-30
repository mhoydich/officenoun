"""Feet on an old wooden floor: his, and a grown-up's in shoes.

A step's a lot of small things. The sole brushes the floor before the heel lands. The heel's edge comes down first and the rest of it a few
thousandths later. The foot rolls over whatever's on the floor. The front of it comes down flat, in a dozen places that don't agree. And
as the weight goes off it, the sole drags. What you hear is half floor and half sole. The floor is Wood in bits.py, so it hasn't got a note."""
from bits import *

FLOOR = Wood(50, every=20, soaks=.10, lo=62, hi=5600, speaks=1000)        # old boards, nailed down every forty centimetres, with a rug on some of them. Everybody walks on the same one. The sooner it's over, the less it's a drum
LOUD = -28.5                   # happens all the time

def env(n, points, soft=.004):
    """A line through (seconds, value) points with its corners rubbed off."""
    x = line(n, points); k = int(soft * SR); w = np.hanning(2 * k + 1); return np.maximum(0, np.convolve(x, w / w.sum(), 'same'))

# --- a grown-up, in shoes

SHOES = [  # when the heel lands and how hard, how far behind the ball of the foot is and how hard, how much the sole brushes in and drags off, and which side
    dict(heel=.030, hard=1.00, roll=.108, ball=.62, brush=1.00, drag=.45, side=-.12, where=.0),
    dict(heel=.024, hard=.84, roll=.121, ball=.74, brush=.70, drag=.60, side=.12, where=.81),
    dict(heel=.034, hard=.93, roll=.099, ball=.55, brush=1.25, drag=.35, side=-.10, where=1.57),
    dict(heel=.027, hard=.78, roll=.128, ball=.80, brush=.85, drag=.55, side=.14, where=2.42),
]
HEEL = clutter(640, 3300, 9, .016, np.random.default_rng(61), -.35)        # the heel of the shoe, which is a stack of leather with rubber under it
def shoe(i, seed=1, sec=.72):
    """Leather, with a rubber heel, and seventy kilos in it, not hurrying. The sole's the loudest thing in it but one."""
    s = SHOES[i]; rng = np.random.default_rng([61, i, seed]); n = int(sec * SR); h = s['heel']; b = h + s['roll']; push, up = np.zeros(n), np.zeros(n); hard, ball = s['hard'], s['ball']
    landing(push, h, hard * .35, 5, 1.0, 2.0, rng); landing(push, h + .0065, hard, 16, 3.6, 3.3, rng); landing(up, h + .0035, hard, 14, 3.4, .75, rng)              # the edge of the heel, and then all of it
    landing(push, b, ball, 18, 9.0, 4.6, rng); landing(up, b, ball * .8, 14, 9.5, 1.3, rng)                                                                       # the front of the foot, coming down flat
    how = env(n, [(0, .6 * s['brush']), (h - .004, 1.0 * s['brush']), (h + .014, .7), (h + .040, .22), (b - .02, .30), (b + .004, 1.0 * ball), (b + .035, .40), (b + .085, .08), (b + .20, .03), (b + .27, .36 * s['drag']), (b + .34, .20 * s['drag']), (b + .42, 0), (9, 0)], .003) * uneven(n, 60, rng, .45)
    sole = rubbed(n, 3200 + 6200 * how, how, rng, 300, 2600, 2.6)
    return pan(cut_in(high(as_loud(FLOOR.struck(push, s['where'])) + as_loud(ring(up, HEEL)) * .20 + as_loud(sole) * .30, 70)), s['side'])

# --- him: about as tall as your knee, and trying to be quiet

SMALL_FEET = [  # how hard the heel is, how far behind the toe is (seconds) and how hard that is, how much he brushes in, how much he drags off, and which side. Even ones are left feet, odd ones are right
    dict(heel=.95, roll=.070, toe=.78, brush=.9, drag=.55, side=-.16),
    dict(heel=.78, roll=.084, toe=.95, brush=1.2, drag=.30, side=.13),
    dict(heel=.88, roll=.063, toe=.70, brush=.7, drag=.80, side=-.14),
    dict(heel=.70, roll=.092, toe=.88, brush=1.0, drag=.45, side=.16),
    dict(heel=.82, roll=.066, toe=.92, brush=1.1, drag=.65, side=-.12),
    dict(heel=.90, roll=.078, toe=.66, brush=.8, drag=.40, side=.14),
    dict(heel=.72, roll=.088, toe=1.0, brush=1.3, drag=.25, side=-.17),
    dict(heel=.86, roll=.060, toe=.80, brush=.9, drag=.70, side=.12),
]
# Every step's on a board of its own. If they all share one, eight quick ones are somebody playing a drum.
BOARDS = [Wood(seed, every=20, soaks=.21, lo=62, hi=5600, speaks=600, slope=7, over=420) for seed in (318, 307, 303, 327, 312, 306, 329, 328)]
CREAKS = 2                     # this one creaks, but only just
def creak(n, i, start, lasts, rng, slow=58, quick=125):
    """Two bits of wood that stick and slip. It starts slowly, hurries, and gives up. It's the slipping that you hear, not a note, so it's played on the whole board."""
    out = np.zeros(n); t = start
    while t < start + lasts: u = (t - start) / lasts; hit(out, t, math.sin(math.pi * u) ** .8 * rng.uniform(.45, 1.1), rng.uniform(.4, .8), rng, 2, .9); t += rng.uniform(.80, 1.20) / (slow + (quick - slow) * math.sin(math.pi * min(1, u * 1.15)) ** 1.5)
    return as_loud(band(BOARDS[i].struck(out, .3 * i), 420, 3200, 1))
def ticks(n, i, after, rng):
    """The nails and the grit taking his weight, a moment later: a few tiny ones, never in time. They're a long way under the step, and they're what tells a floor from a drum."""
    out = np.zeros(n)
    for _ in range(int(rng.integers(3, 7))): hit(out, after + rng.uniform(.03, .16), rng.uniform(.25, 1), rng.uniform(.5, 1.4), rng, 1, 1.5)
    return as_loud(high(BOARDS[i].struck(out, .3 * i + .1, .65), 250))
def together(n, i, push, how, rng, sole, lo, hi, bottom, after, tick, creaks):
    """The board, the sole, the ticks and the creak. sole, tick: how loud, against the board. lo, hi: how dull and how bright the sole is. bottom: nothing much under here, because a phone can't say it."""
    x = as_loud(high(BOARDS[i].struck(push, .3 * i, .65), bottom)) + as_loud(rubbed(n, 3600 + 5600 * how, how, rng, lo, hi, 2.8)) * sole + ticks(n, i, after, rng) * tick
    if i == CREAKS: x += creak(n, i, *creaks, rng) * .10
    return pan(cut_in(x), SMALL_FEET[i]['side'])

def socks(i, seed=0, sec=.6, sole=.05, tick=.25):
    """Thick socks. It's never one thing landing. It's a shower of little touches, two or three thousandths of a second each, thickest where he leans, and a slide at the end."""
    s = SMALL_FEET[i]; rng = np.random.default_rng([92, i, seed]); n = int(sec * SR); t = np.arange(n) / SR; roll = s['roll'] * rng.uniform(.95, 1.1); push = np.zeros(n); at_ = .0004
    lean = s['heel'] * np.exp(-((t - .017) / .011) ** 2) + .10 * ((t > .01) & (t < roll)) + s['toe'] * .8 * np.exp(-((t - .010 - roll) / .017) ** 2) + .05 * np.exp(-((t - roll - .08) / .025) ** 2)
    while at_ < roll + .15: hit(push, at_, (rng.random() + .4) * lean[int(at_ * SR)], rng.uniform(1.6, 3.6), rng); at_ += rng.exponential(.0008)
    how = (.6 * s['brush'] * np.exp(-((t - .006) / .008) ** 2) + .12 * ((t > .01) & (t < roll)) + .45 * np.exp(-((t - roll - .012) / .016) ** 2) + .7 * s['drag'] * np.exp(-((t - roll - .060) / .035) ** 2)) * uneven(n, 55, rng, .4)
    return together(n, i, push, how, rng, sole, 380, 2000, 270, roll + .02, tick, (.034, .15))
def tiptoe(i, seed=7, sec=.6, sole=.07, tick=.32):
    """No heel at all. The toes come down first, and then his weight comes on to them, slowly, and it's the board that says so."""
    s = SMALL_FEET[i]; rng = np.random.default_rng([93, i, seed]); n = int(sec * SR); h = .016 * rng.uniform(.8, 1.3); b = h + s['roll'] * .55; push = np.zeros(n)
    landing(push, h, .55 * s['toe'], 10, 4.6, 2.6, rng); landing(push, b, s['toe'], 26, 13.5, 3.2, rng)
    how = env(n, [(0, .6 * s['brush']), (h, .9 * s['brush']), (h + .012, .40), (b, .8 * s['toe']), (b + .030, .35), (b + .070, .12), (b + .115, .35 * s['drag']), (b + .165, .12 * s['drag']), (b + .21, 0), (9, 0)], .003) * uneven(n, 70, rng, .45)
    return together(n, i, push, how, rng, sole, 380, 2200, 260, b, tick, (.028, .19))

# How one's put after another is in Phone/Band.swift: any left foot, then any right one, never the one that foot did last, and the right one's a bit late and a bit soft.
