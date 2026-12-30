"""b: an older door, kept exactly as it was, with a breath of air in it and a slipper on the sill."""
from bits import *

SILL, SHUTS = 1.10, 1.86       # when he steps over it, and when it's closed behind him
def one(push, notes): x = high(ring(push, notes), 210); return x / np.abs(x).max()
def slipper():
    """Felt. It's a shower of little touches, thickest where he leans, and the last of it's a shuffle."""
    rng = np.random.default_rng([12, 0, 0]); roll = .088 * .86 * rng.uniform(.95, 1.05); n = int(.6 * SR); t = np.arange(n) / SR; push = np.zeros(n); at_ = .0004
    lean = np.exp(-((t - .012) / .009) ** 2) + .10 * ((t > .01) & (t < roll)) + .72 * .8 * np.exp(-((t - .010 - roll) / .014) ** 2) + .05 * np.exp(-((t - roll - .08) / .025) ** 2)
    while at_ < roll + .15: hit(push, at_, (rng.random() + .4) * lean[int(at_ * SR)], rng.uniform(2.0, 4.5), rng); at_ += rng.exponential(.0006)
    x = high(ring(push, clutter(322 * .97, 2600, 26, .036, np.random.default_rng(70), -.45)), 230); x /= np.abs(x).max()
    rub = (np.exp(-((t - .006) / .006) ** 2) + .25 * ((t > .01) & (t < roll)) + .9 * np.exp(-((t - roll - .012) / .016) ** 2) + .25 * np.exp(-((t - roll - .08) / .03) ** 2)) * .5 + .55 * np.exp(-((t - roll - .055) / .040) ** 2)
    return x + warm(n, 600, 3800, rng) * rub * np.minimum(1, t / .0006) * .055
def air_in(n, start, up, settle, rest, rng):
    """The air of the next room: it comes in, goes over a bit, and settles."""
    t = np.arange(n) / SR - start; s = np.where(t < 0, 0, np.sin(np.pi / 2 * np.clip(t / up, 0, 1)) ** 2 * (rest + (1 - rest) * np.exp(-np.maximum(0, t - up) / settle))); s *= np.clip((n / SR - start - t) / .9, 0, 1) ** 1.5
    def ear(): return warm(n, 260, 760, rng) + .35 * warm(n, 700, 2000, rng) * s + .4 * warm(n, 90, 260, rng)
    a, b = ear(), ear(); return np.stack([a + .35 * b, b + .35 * a], 1) * s[:, None]
def felted(seed=2, sec=2.5):
    """Heavy, and oiled, with felt round the edge: a big soft latch, the felt letting go, and a breath of air that's been waiting on the other side."""
    rng = np.random.default_rng(seed); n = int(sec * SR); latch, body, peel, close = (np.zeros(n) for _ in range(4)); at_ = .285
    hit(latch, .0008, .30, .4, rng, 4, 3); hit(latch, .125, 1.0, .40, rng, 5, 5); hit(body, .125, 1.0, 2.2, rng, 4, 5); hit(latch, .162, .4, .4, rng, 3, 3)
    while at_ < .53: hit(peel, at_, (rng.pareto(1.8) * .2 + .1) * math.sin(math.pi * (at_ - .27) / .27), rng.uniform(1.2, 3.0), rng); at_ += rng.exponential(.0035)
    iron = clutter(820 * .80, 7200 * .80, 16, .060, np.random.default_rng(13), -.35); oak = [clutter(285 * up, 2300 * up, 26, .095, np.random.default_rng(s), -.6) for s, up in ((15, .95), (16, 1.1))]
    x = one(latch, iron) * .50 + one(body, oak[0]) * .62 + one(peel, oak[1]) * .15; foot = add(np.zeros(n), slipper(), SILL, .40); hit(close, SHUTS, 1.0, 5.0, rng, 6, 22); foot += one(close, oak[0]) * .30
    return pan(x, -.2) + pan(foot, .1) + air_in(n, .30, .42, .45, .20, rng) * .012 * 1.7
