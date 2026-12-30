"""Somebody comes in, and somebody goes: the house's own heavy door, somebody's shoes, and a little brass bell on a curl of spring over the top of it.

The door does the work: you hear the handle, the feet have soles on them, and it shuts with some weight. The bell only says which door it is."""
from parts import *
import house

LUFS = -24
BELL = 1610                                                # the little bell over the door, in Hz
RUNG = dict(opening=(1, .5, .8, .42, .5, .22, .24, .1), nudged=(.42, .18, .22))    # how hard each ting is: the door hits it, and it goes on nodding
SHOE, OPEN, SHUT, TING, NUDGED, OUT = -30, -32, -29, -34, -39, -39.3   # how loud each part of it is, before it's all turned up together. Out: a shoe on the other side of the door
DOOR = np.array([1.22, .74])                               # it's a bit to the left
# What happens, and when (s): out (a step outside: which shoe, and how loud), open, shut, bell, shoe (which one, how loud, and where). The heel of a shoe lands 30 ms after it starts, and the door meets its frame 62 ms after it starts.
COMES = [(.0, 'out 2 0'), (.455, 'out 3 0'), (.850, 'open'), (1.030, 'bell opening'), (1.330, 'shoe 0 0 -.40'), (1.800, 'shut'), (1.870, 'bell nudged'), (1.850, 'shoe 1 -2 -.15')]       # you're inside, and you hear him coming before the handle moves
GOES = [(.0, 'open'), (.190, 'bell opening'), (.400, 'shoe 0 -1 -.40'), (.860, 'shut'), (.930, 'bell nudged'), (1.330, 'out 1 0'), (1.830, 'out 3 -2'), (2.310, 'out 0 -5')]              # the door shuts, and you hear him go off down the street


def shop_bell(r, times):
    """A little brass bell on a curl of spring over the door. The door hits it, and it goes on nodding: ting-a-ling."""
    own = [(BELL * q * r.uniform(.99, 1.01), .80 / (1 + (BELL * q / 5200) ** 1.6), db(g)) for q, g in zip(DOME, (-2, 0, -3, -9))]; own += [(f * r.uniform(1.004, 1.008), d * .9, g * .6) for f, d, g in own]
    x = np.zeros(n(2.0)); at = 0.
    for hard in times:
        ring = rings(1.3, [(f, d, g * r.uniform(.4, 1.3) * r.choice((-1, 1))) for f, d, g in own]); put(x, hit(ring, press(.12)), at, hard)
        put(x, hit(scrap(r, 3000, 9500, 12, .012), press(.08)), at, hard * .8); at += r.uniform(.050, .125)
    return x


def somebody(r, happens):
    """Lay it all out. What's outside goes through the doorway and what's inside doesn't, and it's all the same building."""
    inside, outside = np.zeros((n(3.6), 2)), np.zeros((n(3.6), 2))
    def lay(where, y, at, want, lean=1): put(where, y * db(want - loud(y)) * lean, at)
    for at, what in happens:
        what, *how = what.split()
        if what == 'open': lay(inside, house.opens(), at, OPEN, DOOR)
        if what == 'shut': lay(inside, house.shut(), at, SHUT, DOOR)
        if what == 'bell': lay(inside, side(shop_bell(r, RUNG[how[0]]), -.35), at, NUDGED if how[0] == 'nudged' else TING)
        if what == 'shoe': lay(inside, side(above(house.shoe(int(how[0])).mean(1), 140), float(how[2])), at, SHOE + float(how[1]))      # a small room makes a giant of anything lower
        if what == 'out': lay(outside, side(house.shoe(int(how[0])).mean(1), -.5), at, OUT + float(how[1]))
    a, b = building(above(inside, 60), 'room'), building(above(outside, 300), 'next'); x = np.zeros((max(len(a), len(b)), 2)); put(x, a); put(x, b)
    m = np.abs(x).max(1); x = x[max(0, int(np.argmax(m > .006 * m.max())) - n(.0005)):]; k = n(.0005); x[:k] *= np.linspace(0, 1, k)[:, None]                # it starts with what you can hear
    return level(x, LUFS)


def sounds(): yield 'come-in', somebody(dice('come in', 'e'), COMES); yield 'goodbye', somebody(dice('goodbye', 'e'), GOES)
