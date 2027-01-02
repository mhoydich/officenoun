"""The pocket magazine: a page coming down on the ones before it, and the whole of it going back into its rack.

A page that size doesn't slap. Most of it's air: it comes down on a cushion, the cushion goes out at the sides, and the page is flat from the spine out to the
edge before you've noticed it get there. And paper going over wood isn't a hiss. It's thousands of dry little catches a second, no two alike, with the table
answering underneath, and it goes up and down a bit because the wood's got a grain."""
from bits import *
from paper import breath, lies_down, skin, to_the_top

PAGE, HOME = -34, -20          # a page is most of what there is to hear in there, so it's hardly there at all. The rack is once, and the app has it at less than half of this
EARLY = .020                   # a real one starts before it's there. The phone only knows when it's there, so that much of the front of it is left off
STOPS = .475                   # when it's in the rack

def settles(n, from_, until, many, rng):
    """The edges finding where they go: a few dry ticks, further and further apart."""
    x = np.zeros(n)
    for _ in range(many): u = rng.random() ** 1.8; hit(x, from_ + (until - from_) * u, (1 - .75 * u) * rng.uniform(.15, 1) ** 2, rng.uniform(.25, .7), rng)
    return to_the_top(signal.fftconvolve(x, skin(900, .008, 92, 4680, -.35))[:n])
def page(seed=1, sec=.40, over=.115):
    """The air going out from under it, the page lying down, a bit of it slipping on the one below, and at the end the edge, which is the only part that lands. over: how long it takes."""
    rng = np.random.default_rng([90, seed]); n = int(sec * SR); t = np.arange(n) / SR; most = over * .6; x = breath(n, over * .55, .032, .034, 140, 680, rng) + lies_down(n, .003, over, rng, hi=2000) * .34
    how = np.where(t < most, np.sin(np.pi / 2 * np.clip(t / most, 0, 1)) ** 2, np.exp(-np.maximum(0, t - most) / .040)); x += to_the_top(signal.fftconvolve(grains(n, 1500 * how + 1, how, rng, 2.2), skin(700, .006, 93, 4200, -.5))[:n]) * .26
    x += settles(n, over * .8, .24, 9, rng) * .08; edge = np.zeros(n); landing(edge, over, 1, 10, 4, 3.2, rng); x = high(x + to_the_top(ring(edge, clutter(170, 1100, 16, .020, np.random.default_rng(94), -.7))) * .22, 110)
    return cut_in(x[int(EARLY * SR):], 4)

TABLE = Wood(95, every=26, soaks=.13, lo=95, hi=3600, speaks=480, slope=2.0)       # a table with a magazine going over it
RACK = clutter(118, 1500, 22, .060, np.random.default_rng(96), -.85)               # a shallow wooden box that's open at the front
def away(seed=1, sec=.95):
    """Over the table, slowly and then not, and into the rack: soft, hollow, and twice, because the bottom of it's there before the back is."""
    rng = np.random.default_rng([97, seed]); n = int(sec * SR); t = np.arange(n) / SR; moving = slice(int(.25 * SR), int(.42 * SR))
    fast = np.minimum(1, t / .4) * np.minimum(1, np.maximum(0, .43 - t) / .05) * uneven(n, 11, rng, .35) * (t < .44); catch = rng.random(n) < (7000 * fast + .01) / SR; k = int(catch.sum()); x = np.zeros(n); x[catch] = np.exp(.55 * rng.standard_normal(k)) * rng.choice([-1, 1], k)
    far = 2 * np.pi * np.cumsum(fast) / SR; x *= fast ** .9 * uneven(n, 42, rng, .35) * (1 - .55 * (np.sin(far * 23 + .9 * np.sin(far * 3.1)) > .82)); w = np.hanning(int(.0005 * SR)); x = np.convolve(x, w / w.sum(), 'same')      # the grain of the wood, and it isn't even
    dry, under = signal.fftconvolve(x, skin(420, .006, 98, 2400, -.4))[:n], TABLE.struck(low(x, 900, 1), .4, .6); slide = dry / rms(dry[moving]) * .66 + under / rms(under[moving]) * .5
    into = np.zeros(n); landing(into, STOPS, 1, 12, 5, 7, rng); landing(into, STOPS + .045, .55, 8, 5, 4.9, rng)
    return high(slide * .16 + (to_the_top(ring(into, RACK)) * .8 + to_the_top(lies_down(n, STOPS - .005, .050, rng, 22, 320, 1900)) * .30) * .75, 95)
