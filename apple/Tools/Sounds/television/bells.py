"""Six brass desk bells on a wooden desk, and a hand put on one.

You press the button, a clapper hits the dome from inside, the button lands, and when you let go a spring pushes it up again.
A half-round bell has notes only round its rim. They've been measured on 105 of them (hibberts.co.uk, hemispherical bells): 1, 2.42, 4.17, 6.22, 8.55 …
The third, fourth and fifth are 2, 3 and 4 times something that isn't there, and that's the note you think you hear."""
from parts import *

NOTES = (72, 74, 76, 79, 81, 84)                                        # C D E G A C
LUFS, DAMP_LUFS = -19, -23
# up: semitones above NOTES. rim: how loud each of its notes is, in dB. rests: seconds for a low note to die away. top: where the high ones start dying faster. touch: how long the clapper touches, in ms.
# apart: how far apart the two halves of each note are. second: how loud the quieter half is. works: how loud the button and the spring are. desk: and the wood.
SMALL = dict(up=12, rim=(-24, -11, 0, 0, -1, -3, -5, -8, -12, -16), rests=4.4, top=5200, touch=.11, apart=.0030, second=.80, works=1.5, desk=1.0)      # a small dome of pressed brass, the real size
BIG = dict(up=0, rim=(-22, -9, 0, -.5, -1.5, -3.5, -5, -7.5, -11, -15), rests=3.8, top=4600, touch=.16, apart=.0045, second=.5, works=1.25, desk=1.2)   # the one on a grand hotel's desk, for the hand
TUNED = 2                                                               # which of a dome's notes is the tuned one. It's twice the note you think you hear
DESK = ((158, .10), (243, .085), (331, .07), (468, .05), (655, .036), (905, .026), (1240, .018))   # a thick wooden top: how high, and how long it takes to die
DAMPED, RING, PALM = 79, (.260, .55), .40                               # the bell under the hand: its note, how long it rings first and then takes to stop, and how loud the hand is


def dome(k, note, r, hard, sec=4.2, hand=None):
    """The bell alone, hit once by its clapper. It's not perfectly round, so each note is two, a hair apart, and they beat.
    hand: (when somebody puts a hand on it, seconds for a low note to stop after that). The high ones stop first."""
    first = hz(note + k['up']) * 2 / DOME[TUNED]; ears = np.zeros((n(sec), 2))
    for i, (ratio, much) in enumerate(zip(DOME, k['rim'])):
        f = first * ratio * (1 if i == TUNED else 1 + r.normal(0, .003))
        if f > 15500: break
        dies = k['rests'] / (1 + (f / k['top']) ** 1.8); much = db(much + (0 if i == TUNED else r.normal(0, 1.2)) + (hard - 1) * 2.2 * i); gap = f * k['apart'] * r.uniform(.6, 1.4)
        second = k['second'] * r.uniform(.7, 1.3)
        for g, share, lasts in ((f, 1, 1), (f + gap * r.choice((-1, 1)), second, r.uniform(.8, .95))):
            y = rings(sec, [(g, dies * lasts, much * share)])
            if hand: t = np.arange(len(y)) / SR; y *= np.exp(-6.908 * np.maximum(0, t - hand[0] - r.uniform(0, .006)) * (1 + f / 1400) / hand[1])
            lean = r.uniform(-.25, .25)            # a bell's louder on one side than the other, and each note's side is its own
            ears[:, 0] += y * (1 - lean); ears[:, 1] += y * (1 + lean)
    crash = rings(.09, [(f, r.uniform(.012, .05), db(-13) * r.uniform(.2, 1)) for f in r.uniform(5200, 15000, 30)])   # dozens of tiny high ones that only last while it's being hit
    ears[:len(crash)] += crash[:, None]; push = press(k['touch'] * (1.25 - .25 * hard), .45)
    return np.stack([hit(ears[:, 0], push), hit(ears[:, 1], push)], 1)


def tick(r, low, high, sec):
    """Small brass parts meeting: a handful of short notes that don't belong together."""
    return hit(rings(sec * 3, [(f, sec * r.uniform(.4, 1.2), r.uniform(.3, 1)) for f in np.exp(r.uniform(math.log(low), math.log(high), 9))]), press(.12))


def tup(r, touch=2.6):
    """The desk under it, when something lands."""
    return above(hit(rings(.22, [(f * r.uniform(.97, 1.03), d, r.uniform(.5, 1) * (260 / f) ** .15) for f, d in DESK]), press(touch)), 130)


def desk(i, again):
    """One press of bell i, 0 to 5. again: each has two, so the same bell twice running isn't the same sound twice."""
    r = dice('desk', 'a', i, int(again)); hard = .86 if again else 1.0; x = np.zeros((n(4.6), 2)); w = SMALL['works']
    meets = .0080 + r.uniform(0, .003); lands = meets + r.uniform(.013, .021); lets_go = r.uniform(.135, .165) if again else r.uniform(.105, .125)
    bell = dome(SMALL, NOTES[i], dice('dome', 'a', i), hard) * r.uniform(.97, 1.0); bell /= np.abs(bell).max()           # the same bell every time: only the press is different
    put(x, tick(r, 900, 3600, .009), .0004, .105 * w); put(x, band(r, n(.006), 700, 2600) * np.hanning(n(.006)), .0002, .045 * w)   # a finger on the button
    put(x, bell, meets, hard)                                                                                            # ding
    put(x, tup(r), lands, .10 * SMALL['desk'] * hard); put(x, tick(r, 1500, 5200, .008), lands, .10 * w)                 # the button's at the bottom
    put(x, tick(r, 1100, 4300, .012), lets_go, .10 * w); put(x, tick(r, 1900, 6200, .007), lets_go + .011, .055 * w)     # and it's up again
    put(x, tup(r, 1.8), lets_go + .010, .03 * SMALL['desk']); f = r.uniform(330, 420)
    put(x, rings(.16, [(f * j * (1 + .004 * j * j), .09 / j ** .3, .5 / j) for j in range(1, 8)]), lets_go, .016 * w)    # the spring itself, only just
    return done(x, LUFS, 'near', longest=4.0)


def damp():
    """Two fingers put on the rim of a ringing bell, because it was the wrong one. The top goes first, and it buzzes against them."""
    r = dice('damp', 'c'); x = np.zeros((n(2.4), 2)); meets = .0110; stops = meets + RING[0]; w = BIG['works']
    y = dome(BIG, DAMPED, dice('dome', 'b', 3), 1.0, 2.2, (RING[0] + .0005, RING[1])); y /= np.abs(y).max()
    put(x, tick(r, 900, 3600, .009), .0004, .105 * w); put(x, y, meets); put(x, tup(r), meets + .015, .10 * BIG['desk']); put(x, tick(r, 1500, 5200, .008), meets + .015, .10 * w)
    m = n(.045); e = np.interp(np.arange(m) / m, (0, .15, 1), (0, 1, 0)); b = y[n(stops) - n(meets):][:m]; b = above(np.tanh(b / (np.abs(b).max() + 1e-9) * 6), 1800, 2)
    put(x, b * e[:, None], stops, .16)                                                                                   # skin on brass that's still shaking: a tiny buzz,
    for late in np.sort(r.uniform(0, .012, 2)):
        put(x, above(hit(rings(.12, [(f, .045, r.uniform(.4, 1)) for f in r.uniform(230, 1500, 9)]), press(r.uniform(1.8, 3.6))), 90), stops + late, PALM * r.uniform(.5, 1))   # a soft slap,
    m = n(.03); put(x, band(r, m, 350, 2600, 1) * np.exp(-np.arange(m) / SR / .006) * np.minimum(1, np.arange(m) / 60), stops, PALM * .14)
    put(x, tup(r, 4), stops + .004, PALM * .30)                                                                          # and the desk
    goes = stops + .20; put(x, tick(r, 1100, 4300, .012), goes, .085 * w); put(x, tick(r, 1900, 6200, .007), goes + .012, .045 * w)      # and the button comes up, a bit embarrassed
    return done(x, DAMP_LUFS, 'near', longest=1.6)


def sounds():
    for again in (False, True):
        for i in range(6): yield f'desk-{i}{"b" if again else ""}', desk(i, again)
    yield 'damp', damp()
