"""a: a small brass lamp on a wall: a picture light in a dark museum. It comes on every 22 seconds all evening, so it's short and it's soft.

A switch has a spring in it. You push the lever, the spring goes over the top (tick), and the contact lands on its seat a few hundredths later
(tock) and bounces, because it's a thin strip of metal. The tock's what the brass and the wall behind it hear. Then the bulb takes.
There isn't a note in any of it: two pure notes, and it's a bell."""
from bits import *

TOCK = .030                    # when the second click comes. The phone's buzz has its big bump at the same moment (Touch.lamp)
BREATH = -40                   # the bulb, against the tock

def brass(rng, dies=.022): return clutter(1750, 9800, 22, dies, rng, -.15)                 # the switch and its plate: dead, because it's screwed down
def panel(rng): return [(f * rng.uniform(.98, 1.02), d, a) for f, d, a in ((292, .085, .9), (428, .07, .7), (655, .05, .6), (930, .04, .35))]   # the wall it's screwed to
def bounce(to, at, hard, lasts, rng, gaps=(1.15, .72, .43)):
    """A strip of metal landing: one, and then a few more, closer and closer."""
    hit(to, at, hard, lasts, rng, 3, .5)
    for i, g in enumerate(gaps): at += g / 1000 * rng.uniform(.85, 1.15); hit(to, at, hard * .45 ** (i + 1), lasts, rng)
def bulb(n, at, rng, wait=.05, up=.20, down=.26):
    """The smallest breath, low and soft, that swells up well after the click. If it comes straight after, the two of them together are a firework going off."""
    t = np.arange(n) / SR - at - wait; s = np.where(t < 0, 0, np.sin(np.pi / 2 * np.clip(t / up, 0, 1)) ** 2 * np.exp(-np.maximum(0, t - up) / down)); T = np.arange(n) / SR
    s = s * np.sin(np.pi / 2 * np.clip((n / SR - T) / .25, 0, 1)) ** 2                       # it's gone before the sound's over, so it doesn't stop dead
    mains = sum(a * np.sin(2 * np.pi * 120 * k * T + p) for k, a, p in ((2, .5, 1.0), (3, 1.0, 2.1), (4, .8, .3), (5, .5, 4.0), (7, .25, 2.2)))      # the wire in the bulb, shaking twice for every turn of the mains
    return (warm(n, 280, 640, rng) + .5 * mains * (1 + .15 * np.interp(T, np.linspace(0, n / SR, 14), rng.standard_normal(14)))) * s

def toggle(on, seed=1):
    """A little lever. Going off, it's the other way about: the contact lets go first, with a snap, and the lever lands after it."""
    rng = np.random.default_rng(seed); n = int(.95 * SR); tick, tock, wall = blank(.95), blank(.95), blank(.95); b, p = brass(np.random.default_rng(7)), panel(np.random.default_rng(8))
    small = clutter(2900, 11500, 10, .016, np.random.default_rng(9), 0)
    if on: hit(tick, .0006, .55, .10, rng, 3, .8); hit(tick, .0125, .12, .12, rng, 2, 1.5); bounce(tock, TOCK, .62, .11, rng); hit(wall, TOCK, 1.0, 1.0, rng, 2, 1.5)
    else: bounce(tick, .0006, .9, .09, rng, (.6,)); hit(tock, .0355, .6, .15, rng, 3, 1.0); hit(wall, .0355, .75, 1.4, rng, 2, 1.5); hit(wall, .0006, .22, .9, rng)
    x = ring(tick, small) * .8 + ring(tock, b) + ring(tock, small) * .35 + ring(wall, p) * .28
    if on: x += bulb(n, TOCK, rng) * np.abs(x).max() * dB(BREATH)
    return x
