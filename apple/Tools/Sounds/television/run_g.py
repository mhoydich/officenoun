"""Horses at a gallop on ground that gives: three you can count, and two more that you can't. And then the last straight.

People heard hard ground as one loop, dry and mechanical. So nobody runs like a clock here. Every stride's a bit longer or shorter than the last, by one part in twenty, and it wanders. And now and then a horse changes the leg he leads with.
A hoof isn't flat and neither's the ground, so a foot's four soft pushes and a thump, all of it under 400 Hz. Then there's a gap, where the hollow knock used to be. Above that is the dirt, and it comes a moment after the foot.
Most of what's thrown flies after the last foot of a stride, while nobody's on the ground.
Twelve files are six strides of the first horse in `run`, and seven in `fast`. The others take more or fewer, so they drift past each other, and after twelve they're all back where they were."""
from run import *

GROUND, FILES = 'ground that gives', 12; LONG = FILES * EVERY
FEET = ((0, .62), (.245, .50), (.285, .66), (.50, 1.0))     # when the four feet land, in parts of a stride, and how much weight's on each
QUICK = ((0, .66), (.200, .56), (.300, .72), (.480, 1.0))   # flat out it comes apart into four
CHANGE = (.05, .235, .385, .520)                            # and when he's changing his leg, he's all over the place for a stride
# Each horse: how loud, how many strides, when he starts (in parts of one), how high his thumps are (a big horse's are low), where he is from left to right, how much of the top gets here (Hz, or None if you only hear his weight), and in which two strides he changes his leg.
RUN = ((1, 6, .05, .90, -.25, 4000, (4, 6)), (.52, 7, .36, 1.14, .40, 2700, (3, 7)), (.36, 6, .62, 1.0, -.60, 2000, ()), (.20, 7, .81, .9, .15, None, ()), (.17, 6, .33, .9, .65, None, ()))
FAST = ((1, 7, .04, .90, -.25, 4600, (5, 7)), (.45, 8, .36, 1.14, .40, 3100, ()), (.32, 7, .62, 1.0, -.60, 2300, ()), (.16, 8, .81, .9, .15, None, ()), (.13, 7, .33, .9, .65, None, ()))   # he's got away from them a bit
# A foot. Each part of it: how loud (dB), and then what it's like.
PUSH = -1, 17, .016                                         # four pushes, one on top of the other: how long they are, about (ms), and over how long they're spread (s)
THUMP = 0, 58, 150, .0075, .017                             # from and to (Hz), how fast it comes up, how long it takes to die (s)
LAST = 1.3, .93                                             # the last foot of a stride carries him longest, so its thump's this much longer, and this much lower
PACKS = -2, 140, 380, .0055, .0085                          # the ground packing under it: the same
HOLLOW = -18                                                # what's left of the hollow knock
CRUSH = -5.5, .0025, .007, .013                             # the top breaking up: when it starts, how fast it comes up, how long it takes to die (s)
TEAR, THROWN = -13.5, -16.5                                 # he pushes off, and what he throws comes down
LOTS = .12, .55, 9                                          # how often a foot throws a lot, how often the last foot of a stride does, and how much louder that is (dB)
CLODS = ((380, .4), (700, .5), (1300, .7), (2400, .35))     # dirt's made of these: how high, and how many of them


def dirt(r, sec, shape, thick, dull=1.):
    """Earth coming apart: a few thousand crumbs a second, most of them tiny. Each knocks something about its own size, so there's no note and no hiss. shape(u) says how thick it is at u, from 0 to 1. dull: fewer of the small ones."""
    m = n(sec); at = np.nonzero(r.random(m) < np.maximum(0, shape(np.linspace(0, 1, m))) * thick / SR)[0]; big = r.lognormal(0, .9, len(at)) * r.choice((-1, 1), len(at))
    share = np.array([g / dull ** i for i, (_, g) in enumerate(CLODS)]); which = r.choice(len(CLODS), len(at), p=share / share.sum()); out = np.zeros(m + n(.02))
    for i, (f, _) in enumerate(CLODS): x = np.zeros(len(out)); x[at[which == i]] = big[which == i]; out += band_of(x, f / 1.7, f * 1.7) * (380 / f) ** .5
    return out


def band_of(x, low, high): return signal.sosfilt(signal.butter(1, [low, high], 'bandpass', fs=SR, output='sos'), x)


def foot(r, high, weight, quick, last):
    """One hoof coming down. last: it's the last one of the stride."""
    x = np.zeros(n(.62)); firm = np.clip(r.normal(0, 1), -1.8, 1.8)              # some of the ground's firmer. There it's shorter, and there's more dirt in it and less thump
    high = high * (1 + .06 * firm) * r.uniform(.94, 1.06); short = 1 / quick / (1 + .15 * firm)
    def add(y, much, more=0., give=1., at=0.): put(x, even(y), at, db(much + more + r.normal(0, give)))
    much, ms, spread = PUSH; pushes = np.zeros(n(.12))
    for i in range(4): p = press(ms * short / high * math.exp(r.uniform(-.75, .35)), r.uniform(.25, .5)); put(pushes, p, r.uniform(0, spread) * short if i else 0, r.uniform(.25, .9) if i else 1)
    add(pushes, much, -.7 * firm)
    much, a, b, up, dies = THUMP; own = high * math.exp(r.normal(0, .16)); long, low = LAST if last else (1, 1)
    add(shaped(r, .24, a * own * low, b * own * low, up * short, dies * long * short * r.uniform(.85, 1.2), 2, .2, .006), much, -.7 * firm)
    much, a, b, up, dies = PACKS; own = high * math.exp(r.normal(0, .16)); add(shaped(r, .07, a * own, b * own, up * short, dies * short * r.uniform(.85, 1.2), 2, .3, .005), much, .5 * firm, 1.5)
    add(shaped(r, .04, 430, 880, .003, .005, 1, .2, .003), HOLLOW, 1.5 * firm)
    much, late, up, dies = CRUSH; sec = up + dies * 3.5; add(dirt(r, sec, lambda u: np.minimum(1, u * sec / up) ** 1.5 * np.exp(-np.maximum(0, u * sec - up) / dies), 4600), much, 2.2 * firm, 1.5, late * short)
    y = dirt(r, .045 * r.uniform(.8, 1.3), lambda u: np.sin(np.pi * u ** .8) ** 2, 3000, 1.4); add(y, TEAR, 0, 3, r.uniform(.048, .066) / quick)
    lots = r.random() < LOTS[last]; thrown = np.zeros(n(.5))
    for at in .035 + np.sort(r.gamma(1.8, .026, int(r.integers(7, 14) if lots else r.integers(3, 7)))): put(thrown, dirt(r, .010, lambda u: np.exp(-u * 3), 2800, 1.3), min(.4, at), r.lognormal(0, .8) * math.exp(-at / .10))
    add(thrown, THROWN, LOTS[2] if lots else 0, 2); return x * weight


def far_foot(r, high, weight):
    """One of a horse you can't count. All that gets here is the weight of him."""
    _, a, b, _, _ = THUMP; return even(shaped(r, .30, a * high, 1.6 * b * high, .016 * r.uniform(.8, 1.4), .034 * r.uniform(.8, 1.3), 1, .25, .006)) * weight


def wanders(r, k, much):
    """k numbers round a ring that drift about, so the last one leads back to the first. Together they come to nothing."""
    s = np.arange(k) / k; y = sum(g * np.cos(2 * np.pi * (j * s + r.random())) for j, g in ((1, 1), (2, .8))); y -= y.mean(); return much * y / np.abs(y).max()


def feet(r, strides, start, quick, changes):
    """When every foot of a horse lands, how hard, and whether it's the last of its stride."""
    stride = LONG / strides; gaps = stride * (1 + wanders(r, strides, .05)); starts = start * stride + np.concatenate([[0], np.cumsum(gaps)[:-1]]); hard = wanders(r, strides, 1.6); close = wanders(r, strides, .022); own = r.uniform(-1.8, 1.2, 4)
    for s in range(strides):
        other = changes and changes[0] <= s < changes[1]    # on his other leg, his feet have changed places
        for i, (at, weight) in enumerate(QUICK if quick else FEET):
            if s in changes: at = CHANGE[i]
            elif i in (1, 2): at += close[s] * (1 if i == 1 else -.3)
            yield starts[s] + at * gaps[s] + r.normal(0, .0035), weight * db(hard[s] + own[i ^ 1 if other else i] + r.normal(0, 1.2)), i == 3


def gallop(quick):
    """Twelve files."""
    slots = [np.zeros((n(1.0), 2)) for _ in range(FILES)]
    for much, strides, start, high, where, top, changes in FAST if quick else RUN:
        r = dice('g', 'e', quick, where)
        for at, weight, last in list(feet(r, strides, start, quick, changes)):
            at %= LONG; j = min(FILES - 1, int(at // EVERY)); y = below(foot(r, high, weight, 1.18 if quick else 1, last), top, 1) if top else far_foot(r, high, weight)
            put(slots[j], side(y, np.clip(where + r.normal(0, .05), -1, 1)), at - j * EVERY, much)
    return finished([above(x, 45) for x in slots], 'hand', quick)


FOLLOW = "0 to 11 in order, round and round. When the leader's about 70% round, go on until you've played an odd one, and then to fast-0."
FOLLOW_FAST = "0 to 11 in order, and round again."
