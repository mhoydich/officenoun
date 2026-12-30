"""A knuckle on wood. It's a puck going between two hands, and it's what gets hit the most.

It's the thin door of a cabinet, and that hasn't got a note in it: it's got hundreds, all at once, over in a few hundredths of a second. So it
isn't for tuning. What tells one knock from the next is where on the wood it is, how hard, and how much of it was bone and how much was skin."""
from bits import *

LOUD = -28.5                   # happens all the time
PANEL = Wood(82, every=17, soaks=.105, lo=150, hi=5600, speaks=520)       # a thin panel in a frame, with a box of air behind it
HANDS = [dict(hard=.9, bone=1.30, where=.30), dict(hard=1.0, bone=1.0, where=1.78), dict(hard=.75, bone=1.55, where=1.55)]        # how hard, how long the bone touches in thousandths of a second, and where on the wood, in metres
def knock(i, seed=0, sec=.42):
    """Two knuckles, one a hair behind the other. For each of them the bone's down first, and the skin round it gives a moment later."""
    h = HANDS[i]; rng = np.random.default_rng([82, i, seed]); n = int(sec * SR); push, crack = np.zeros(n), np.zeros(n); a = .0009; late = rng.uniform(.0045, .0105)
    for at_, much in ((a, 1.0), (a + late, .62)): landing(push, at_, much * h['hard'], 5, .35, h['bone'] * 1.35, rng); landing(push, at_ + .0024, much * .4, 5, .9, h['bone'] * 2.2, rng); landing(crack, at_, much, 5, .25, .42, rng)
    y = PANEL.struck(push, h['where'], .6); box = band(y, 190, 420, 1)                                       # the air in the box leans on the low ones
    return high(as_loud(y) + as_loud(box) * .45 + as_loud(PANEL.struck(crack, h['where'] + .006, .6)) * .16, 130)
