"""A puck on glass. It goes between two hands and off the rails, and it's what gets hit the most.

It's a disc of soft plastic the size of a coaster, and it's got no note of its own: plastic eats it. It touches for not much more than half a thousandth of a
second, so there's a tick at the front of it, and then the pane it's lying on answers, low down, and that's most of what you hear. What tells one knock from
the next is how hard it is, how long it touches, and where on the glass it is."""
from bits import *

LOUD = -29.5                   # happens all the time
PUCK = clutter(700, 3300, 26, .015, np.random.default_rng(82), -1.2, .45)        # the disc, and the ring that hits it. Any fewer notes than that and it's a xylophone
PANE = Wood(83, every=40, soaks=.10, lo=190, hi=4200, speaks=600)               # the glass. It's lying on a table, so it hardly rings
HANDS = [dict(hard=.9, touch=.68, where=.30), dict(hard=1.0, touch=.57, where=1.78), dict(hard=.75, touch=.84, where=1.55)]       # how hard, how long it touches in thousandths of a second, and where on the glass, in metres
def knock(i, seed=0, sec=.30):
    """It's never quite flat, so it touches twice, and the pane feels it a moment later."""
    h = HANDS[i]; rng = np.random.default_rng([82, i, seed]); n = int(sec * SR); tick, press = np.zeros(n), np.zeros(n); a = .0006; late = rng.uniform(.0014, .0030)
    for at_, much in ((a, 1.0), (a + late, .34)): hit(tick, at_, much * h['hard'], h['touch'], rng, 3, .5); landing(press, at_ + .0002, much * h['hard'], 4, .3, h['touch'] * 2.6, rng)
    return high(as_loud(ring(tick, PUCK)) + as_loud(PANE.struck(press, h['where'], .6)) * 1.4, 160)
