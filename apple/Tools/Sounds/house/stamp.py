"""The time clock coming down on your card.

It's an iron arm with some weight in it, and there's a card and a rubber pad between it and the oak it lands on. So it's a chunk: low, short, and all
of it at once. Then the spring takes the arm back up, and that's hardly a sound."""
from bits import *

LOUD = -27                     # once a day
BACK = .118                    # when the arm's up again
ARM = clutter(330, 3400, 32, .020, np.random.default_rng(91), -.7, .45)   # the arm, and the works behind it. Any fewer notes than that and it's a bell
CASE = Wood(92, every=24, soaks=.17, lo=95, hi=2800, speaks=560)          # the case it's in, standing on a desk
def chunk(seed=3, sec=.5):
    rng = np.random.default_rng([91, seed]); n = int(sec * SR); push, iron = np.zeros(n), np.zeros(n); t = np.arange(n) / SR
    landing(push, .0012, 1.0, 5, .5, 2.6, rng); landing(push, .0058, .5, 4, .8, 3.6, rng)                    # the pad gives, and then it's down
    hit(iron, .0010, .8, 1.5, rng, 3, 1.6); hit(iron, .0072, .35, 1.6, rng, 2, 2)
    hit(iron, BACK, .13, 1.4, rng, 3, 4); hit(push, BACK + .002, .09, 3.0, rng, 3, 5)
    press = band(rng.standard_normal(n), 420, 2000, 1) * np.minimum(1, t / .0015) * np.exp(-t / .008)       # the card, being squashed
    return high(as_loud(CASE.struck(push, .9, .6)) + as_loud(ring(iron, ARM)) * .40 + as_loud(press) * .26, 90)
