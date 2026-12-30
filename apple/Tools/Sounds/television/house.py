"""What's borrowed from next door, with no room on it: the lamp's switch, what the owl says, somebody's shoes, and the door.
They're made by the house's own scripts, in the folder beside this one, so when those change, these do."""
import os, sys
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'house'))
from parts import np, stereo


def on():
    import lamp
    return stereo(lamp.toggle(True))


def huh():
    import owl
    return owl.dry(owl.huh)


def shoe(i):
    """A grown-up's foot, 0 to 3. The heel lands 30 ms in: before that you hear the sole."""
    import steps
    return stereo(steps.shoe(i))


def shut():
    """The heavy door: the last of the swing, the frame, and the tongue of the latch dropping home."""
    import door
    return stereo(door.shut())


def opens():
    """The same door, opening, out of the same iron and the same oak: the handle takes up its slack and goes down, the tongue's drawn back out of its hole until it stops, and the door comes unstuck."""
    import door as d
    r = np.random.default_rng(77); m = int(.42 * d.SR); iron, tongue, push, crack = (np.zeros(m) for _ in range(4))
    d.hit(iron, .0008, .34, .30, r, 3, 2.0); d.hit(iron, .021, .12, .35, r, 2, 3.0)
    slide = d.line(m, [(0, 0), (.026, 0), (.034, .6), (.066, 1), (.070, 0), (9, 0)]); tongue += d.rubbed(m, 3000 + 0 * slide, slide, r, 1500, 8000) * .012
    for at, much in ((.071, 1.0), (.0756, .40), (.082, .20)): d.hit(iron, at, much, .30, r, 4, 1.7)
    d.landing(push, .104, .8, 7, 2.6, 4.6, r); d.landing(crack, .103, .5, 7, 2.2, .9, r); d.hit(iron, .158, .15, .45, r, 3, 3.5)
    metal = d.as_loud(d.ring(iron, d.LOCK)) * .62 + d.as_loud(d.ring(tongue, d.TONGUE)) * .08; oak = d.as_loud(d.OAK.struck(push, .92)) * .42 + d.as_loud(d.OAK.struck(crack, 1.31)) * .22
    return stereo(d.cut_in(d.high(metal + oak, 60)))
