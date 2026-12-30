"""Six horses at a gallop on hard ground, and you can count three of them. And then the last straight.

Racehorses have been filmed and timed: a stride's 0.405 s at full speed, all four feet land inside the first 0.29 of it, and for the rest of it nobody's on the ground.
You hear that as three beats and a gap, because the middle two land nearly together: da-da-DUM … da-da-DUM. Six of them are six of those that don't agree.
Earth hasn't got a note. Half a ton comes down, the ground gives for a hundredth of a second and packs, and that's a push of air between 80 and 500 Hz and nothing else.
Then the foot breaks up the top of it, which is hundreds of crumbs, and throws some behind, and that lands a bit later.
Eight files are four strides in `run` and five in `fast`, so they speed up without the game having to go any faster."""
from run import *

GROUND, FILES = 'hard ground', 8; LONG = FILES * EVERY
# when the four feet land, in parts of a stride, and how much weight's on each: a hind, the other hind and a front nearly together, and the last front, which is the one you hear
FEET = ((0, .62), (.245, .50), (.285, .66), (.50, 1.0))
QUICK = ((0, .66), (.200, .56), (.300, .72), (.480, 1.0))   # flat out it comes apart into four
SIX = ((1, .02, -.25, 5200), (.62, .36, .40, 3800), (.40, .69, -.60, 3000), (.10, .22, .15, 1500), (.08, .88, .65, 1400), (.07, .55, -.70, 1300))   # each horse: how loud, when he starts his stride (in parts of one), where he is from left to right, and how much of the top the air takes off him
GIVE, WEIGHT, PUSH = .0032, (110, 460, .0060), -6           # how long the ground takes to give (s), where the thump is, from and to (Hz), and how long it lasts (s), and how much of it's one push of air and not a rumble (dB)
HOOF = 560, 1.5, .0040, 5                                   # a hoof's a cup, so there's a little hollow in it, but not a note: where, how wide, how long, how loud (dB)
CRUMBS, THROWN, SWAY, TOP = (110, 1, 900, 5000), -15, .014, 5000   # how many, how loud against the thump (dB), from and to (Hz); how loud what's thrown behind is (dB); how unevenly each of them runs (s); and how much the air takes off all of it


def specks(r, count, sec, shape, low, high, short, long):
    """Lots of tiny snaps, each its own pitch and length. shape(u) says how thick they are at u, from 0 to 1."""
    x = np.zeros(n(sec) + n(long * 8)); u = np.linspace(0, 1, 400); w = np.maximum(0, shape(u)); c = np.cumsum(w); c = c / c[-1]
    for at in np.interp(r.random(count), c, u) * sec:
        f = low * (high / low) ** r.random(); die = short * (long / short) ** r.random(); k = n(die * 5); t = np.arange(k) / SR
        g = np.sin(2 * np.pi * f * t + r.uniform(0, 6.28)) * np.exp(-t / die) * np.minimum(1, t * f * 1.5) * r.lognormal(0, .7); i = n(at); x[i:i + k] += g[:len(x) - i]
    return x


def foot(r, size, weight, quick):
    """One hoof coming down on dirt."""
    x = np.zeros(n(.42)); give = GIVE * r.uniform(.7, 1.4) / quick; low, high, dies = WEIGHT; size = size * r.uniform(.88, 1.14); many, much, a, b = CRUMBS
    put(x, even(below(shaped(r, .16, low * size, high * size, give, dies * r.uniform(.8, 1.25) / quick ** .5, 1, .2, .004), high * size * 1.3, 1)))                              # the ground
    h, wide, short, cup = HOOF; h *= size * r.uniform(.9, 1.1); put(x, even(shaped(r, .06, h / wide, h * wide, give * .5, short, 1, .15, .003)), 0, db(cup + (3 if quick > 1 else 0) + r.normal(0, 1.5)))
    put(x, even(above(np.concatenate([press((7.5 + give * 700) / size ** .5, .32), np.zeros(n(.05))]), 60, 1)), 0, db(PUSH + r.normal(0, 1.5)))                              # the push of air as it stops him
    m = int(many * r.uniform(.6, 1.4)); y = specks(r, m, .040 * r.uniform(.8, 1.3), lambda u: np.minimum(1, u / .06) * np.exp(-u * 3.5), a, b, .00025, .0012); put(x, even(y), give * .4, db(much + r.normal(0, 2)))   # the top of it breaking up
    y = specks(r, max(4, m // 3), .035, lambda u: np.sin(np.pi * u) ** 2, a * .8, b * .7, .0003, .0014); put(x, even(y), r.uniform(.070, .095) / quick, db(much - 5 + r.normal(0, 3)))                              # he pushes off
    for _ in range(r.integers(1, 5)): put(x, even(shaped(r, .03, 180, 900, .0012, .0035)), r.uniform(.12, .27), db(THROWN) * r.exponential(.7))                              # and what he threw comes down behind
    return x * weight


def gallop(quick):
    """Eight files. Each horse has his own legs, his own moment and his own idea of a stride, and by the end of the eight he's back where he was, so they go round."""
    r = dice('gallop', 'f', quick, 8); strides = 5 if quick else 4; stride = LONG / strides; slots = [np.zeros((n(.95), 2)) for _ in range(FILES)]
    for much, turn, where, top in SIX:
        behind = .62 if quick and much < 1 else 1           # in the last straight he's away from the rest of them
        size = r.uniform(.82, 1.2); sway = np.cumsum(r.normal(0, SWAY, strides)); sway -= np.linspace(sway[-1] / strides, sway[-1], strides); lame = r.uniform(.82, 1.12, 4)
        for s in range(strides):
            at0 = (turn + s) * stride + sway[s]; hard = r.uniform(.82, 1.12)
            for i, (d, weight) in enumerate(QUICK if quick else FEET):
                at = (at0 + d * stride * r.uniform(.96, 1.04) + r.normal(0, .005)) % LONG; y = foot(r, size, weight * hard * lame[i] * r.uniform(.85, 1.15), 1.25 if quick else 1); j = min(FILES - 1, int(at // EVERY))
                put(slots[j], side(below(y, top * (1.3 if quick else 1), 1), np.clip(where + r.normal(0, .06), -1, 1)), at - j * EVERY, much * behind)
    return finished([above(below(x, TOP * (1.25 if quick else 1), 1), 70) for x in slots], 'near', quick)


FOLLOW = "They go in twos: 0 1, 2 3, 4 5, 6 7. Start with 0 1. After that any two can follow any other two, but never the same two twice running. When the leader's about 70% round, finish the two you're in and go on to fast-0."
FOLLOW_FAST = "0 to 7 in order, and round again."
