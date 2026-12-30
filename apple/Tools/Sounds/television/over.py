"""The horses come home: what comes after the last of the `fast` files, so that a race doesn't stop dead.

Past the post nobody asks him for any more, and he slows down by himself. His strides get longer and lighter, until two of his feet land together: three beats and a silence, and that's a canter. Then he's trotting, two feet at a time, and as even as he ever gets.
The one in front eases first. The others are still flat out when they come past behind him, further off, and they drop out one after another. All of them are going away, to the right and into the dark, until there's only one left, and then there isn't.
In over-0 the last you hear is the one who was in front. In over-1 he's gone, and it's the second one. In over-2 they've both gone, and it's the last one home.

Play one 0.2333 s after the last `fast`, as loud as that was. It has to do after any of the twelve, and the horses are somewhere else in every one of them, so it can't be in step with them all. But no two of their strides are alike, so what comes next is never quite what you'd have said."""
from run_g import *

# How his feet fall. Each of the four: when it lands, in parts of a stride, and how much weight's on it. QUICK is flat out. As his stride gets longer the second and the third come together, and then it's a canter
CANTER = ((0, .64), (.245, .50), (.268, .56), (.500, .92))
PAIR = ((0, .74), (.026, .64))                              # and at a trot it's two at a time, one just before the other (s)
OTHER = (0, .95), (-1.2, 1.06)                              # the one pair and the other: how loud (dB), and how high
SPEED, SLOWS, TROTS = 17, 2.6, 4.0                          # how far a second takes him flat out (m), how much less when his strides take longer, and at a trot
FAR = 10, 13, 16, 22, 22                                    # how far off each of them goes past (m), in the order they're in in FAST
LONGER = .92, .80                                           # how quickly a foot sinks in at a canter and at a trot. Flat out it's 1.18
CLEANER = 2, 4                                              # and how much less he throws (dB)
ROOM = (.4, 1), (2.4, .4)                                   # and how much of the building there is round them: (s, how much). One foot by itself with a whole room round it is a hammer
THROW = 9, 10, 7                                            # which throw of the dice each of them is. There were a dozen or more of each, and these have an even trot and no holes in the gallop
LUFS = -24.6, -25.0, -24.3                                  # and how loud each of them comes out. That's its first stride, and it's all downhill from there

# Each of them, in FAST's order: when the last foot of the stride he's in lands (s), how long that stride is and the ones after it, how long it is from one pair to the next once he's trotting,
# and how much quieter he is than he was, and when: (s, dB). After the last of those he's gone.
HOME = (
    # the one in front is the last you hear
    ((.10, (.41, .44, .48, .54, .59), (.34, .35, .355, .36, .365, .37, .375), ((1.3, -2), (2.4, -5.5), (3.9, -8.5), (4.4, -14), (4.9, -27))),
     (.28, (.355, .38, .43, .50, .55), (.33, .34, .35), ((.5, -1), (1.4, -5), (2.4, -11), (3.4, -26))),
     (.19, (.40, .41, .43, .46, .50, .55), (), ((.7, .5), (1.4, -5), (2.5, -22))),
     (.03, (.35, .35, .35, .36, .37), (), ((.5, -2), (1.6, -20))), (.15, (.40, .40, .40), (), ((.4, -4), (1.0, -20)))),
    # he's gone, and it's the second one: he's small, and his feet are lighter and quicker
    ((.24, (.41, .46, .52, .57), (.34, .35, .36), ((1.0, -3), (1.7, -7), (2.8, -26))),
     (.07, (.36, .38, .41, .46, .52, .55), (.325, .33, .335, .34, .345, .35, .355), ((.6, 1), (1.6, 1), (2.6, 1.5), (4.0, -1.5), (4.5, -7), (5.0, -21))),
     (.15, (.41, .44, .48, .52, .56), (), ((.7, .5), (1.4, -5), (2.2, -22))),
     (.31, (.35, .35, .35, .36), (), ((.5, -2), (1.4, -20))), (.05, (.40, .40, .40), (), ((.4, -4), (1.0, -20)))),
    # they've both gone, and it's the last one home, who comes past from the left
    ((.32, (.41, .45, .50, .55, .59), (), ((1.2, -3), (1.8, -8), (2.6, -26))),
     (.13, (.35, .36, .38, .41, .45, .48), (), ((.5, -1), (1.1, -5), (2.0, -24))),
     (.06, (.40, .42, .46, .51, .56), (.34, .35, .355, .36, .365, .37, .375), ((.7, 3), (1.4, 3.5), (2.2, 5), (3.8, 2), (4.3, -4), (4.8, -18))),
     (.22, (.35, .35, .35, .36), (), ((.5, -2), (1.4, -20))), (.18, (.40, .40, .40), (), ((.4, -4), (1.0, -20)))),
)


def tread(r, high, weight, quick, last, clean):
    """One hoof coming down. It's `foot` out of run_g.py, but the slower he goes the less he throws. clean: how much less (dB)."""
    x = np.zeros(n(.62)); firm = np.clip(r.normal(0, 1), -1.8, 1.8); high = high * (1 + .06 * firm) * r.uniform(.94, 1.06); short = 1 / quick / (1 + .15 * firm)
    def add(y, much, more=0., give=1., at=0.): put(x, even(y), at, db(much + more + r.normal(0, give)))
    much, ms, spread = PUSH; pushes = np.zeros(n(.16))
    for i in range(4): p = press(ms * short / high * math.exp(r.uniform(-.75, .35)), r.uniform(.25, .5)); put(pushes, p, r.uniform(0, spread) * short if i else 0, r.uniform(.25, .9) if i else 1)
    add(pushes, much, -.7 * firm)
    much, a, b, up, dies = THUMP; own = high * math.exp(r.normal(0, .16)); long, low = LAST if last else (1, 1)
    add(shaped(r, .24, a * own * low, b * own * low, up * short, dies * long * short * r.uniform(.85, 1.2), 2, .2, .006), much, -.7 * firm)
    much, a, b, up, dies = PACKS; own = high * math.exp(r.normal(0, .16)); add(shaped(r, .07, a * own, b * own, up * short, dies * short * r.uniform(.85, 1.2), 2, .3, .005), much, .5 * firm, 1.5)
    add(shaped(r, .04, 430, 880, .003, .005, 1, .2, .003), HOLLOW, 1.5 * firm)
    much, late, up, dies = CRUSH; sec = up + dies * 3.5; add(dirt(r, sec, lambda u: np.minimum(1, u * sec / up) ** 1.5 * np.exp(-np.maximum(0, u * sec - up) / dies), 4600), much, 2.2 * firm - .35 * clean, 1.5, late * short)
    y = dirt(r, .045 * r.uniform(.8, 1.3), lambda u: np.sin(np.pi * u ** .8) ** 2, 3000, 1.4); add(y, TEAR, -clean, 3, r.uniform(.048, .066) / quick)
    lots = r.random() < LOTS[last]; thrown = np.zeros(n(.5))
    for at in .035 + np.sort(r.gamma(1.8, .026, int(r.integers(7, 14) if lots else r.integers(3, 7)))): put(thrown, dirt(r, .010, lambda u: np.exp(-u * 3), 2800, 1.3), min(.4, at), r.lognormal(0, .8) * math.exp(-at / .10))
    add(thrown, THROWN, (LOTS[2] if lots else 0) - 1.4 * clean, 2); return x * weight


def goes(r, first, strides, trot):
    """Every time a foot of his lands: when, how much weight's on it, whether it's the last of its stride, how high it is, and how far he's eased, where 0 is flat out, 1 a canter and 2 a trot. And then how far he's got (m), and by when."""
    flat = strides[0]; at = first - QUICK[3][0] * flat; own = r.uniform(-1, .7, 4); down, went = [], [(at, 0.)]
    for long in strides:
        u = float(np.clip((long / flat - 1) / .42, 0, 1)); hard = r.normal(0, .8)
        for i, ((a, w), (b, v)) in enumerate(zip(QUICK, CANTER)): down.append((at + long * (a + (b - a) * u) + r.normal(0, .0035), (w + (v - w) * u) * db(hard + own[i] + r.normal(0, 1)), i == 3, 1, u))
        at += long; went.append((at, went[-1][1] + long * SPEED * (flat / long) ** SLOWS))
    for j, gap in enumerate(trot):
        much, high = OTHER[j % 2]
        for i, (late, w) in enumerate(PAIR): down.append((at + late * r.uniform(.7, 1.3) + r.normal(0, .003), w * db(much + r.normal(0, .8)), i == 0, high, 2))
        at += gap; went.append((at, went[-1][1] + gap * TROTS))
    went.append((at + 3, went[-1][1] + 3 * TROTS)); return down, went


def eased(u, flat, canter, trot): return flat + (canter - flat) * u if u <= 1 else trot


def comes_home(which, log=None):
    """All of them. The first foot to land lands at once. log: a list, if somebody wants to know when every foot came down."""
    x, y, all_ = np.zeros((n(6.5), 2)), np.zeros((n(6.5), 2)), []
    for (much, _, _, high, where, top, _), far, (first, strides, trot, quieter) in zip(FAST, FAR, HOME[which]):
        r = dice('over', which, where, THROW[which]); down, went = goes(r, first, strides, trot); when, along = np.array(went).T; start = far * where / math.sqrt(1 - where ** 2)
        all_.append((r, much, high, where, top, far, quieter, [d for d in down if d[0] >= 0], when, along - np.interp(0, when, along) + start, start))
    soon = min(down[0][0] for *_, down, _, _, _ in all_) - .0002
    for r, much, high, where, top, far, quieter, down, when, along, start in all_:
        at_, dB = np.array(((0, 0),) + quieter).T
        for at, weight, last, own, u in down:
            if at >= at_[-1]: break
            on = np.interp(at, when, along); off = math.hypot(on, far); much_ = much * weight * db(np.interp(at, at_, dB)); right = on / off; right = right if right < .5 else .5 + .6 * (right - .5)
            z = below(tread(r, high * own, much_, eased(u, 1.18, *LONGER), last, eased(u, 0, *CLEANER)), min(top, top * math.hypot(start, far) / off), 1) if top else far_foot(r, high, much_)
            z, room = side(z, np.clip(right + r.normal(0, .04), -1, 1)), np.interp(at - soon, *zip(*ROOM)); put(x, z, at - soon, room); put(y, z, at - soon, 1 - room)
            if log is not None: log.append((where, at - soon, 20 * math.log10(much_), last, u))
    x = building(above(x, 45), 'hand'); return put(x, above(y, 45)[:len(x)])


def after(fast, k, y=None, sec=.4):
    """How loud it is just after fast-k, if y comes next. If there isn't a y, it's the next `fast`, and the one after that."""
    x = laid([(i * EVERY, fast[(k - 3 + i) % FILES], 1) for i in range(4 if y is not None else 8)] + ([(4 * EVERY, y, 1)] if y is not None else []), 4 * EVERY + sec); return loud(x[-n(sec):])


def joins_on(fast, y):
    """y, turned up or down until it carries on as loudly as the gallop would have, taking all twelve of them together."""
    want = np.mean([after(fast, k) for k in range(FILES)])
    for _ in range(3): y = y * db(want - np.mean([after(fast, k, y) for k in range(FILES)]))
    y[:24] *= np.linspace(0, 1, 24)[:, None]; return y


def sounds(fast=None):
    fast = fast or gallop(True)
    for i in range(len(HOME)): yield f'over-{i}', joins_on(fast, comes_home(i))
