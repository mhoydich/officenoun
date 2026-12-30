"""Hands drumming on the wooden rail along the front of a grandstand.

A hand isn't a stick. The heel of it lands, then the ball of the thumb, then four fingers one after another, and the skin meets the wood in a couple of dozen little places on the way.
The slow part pushes the wood, and that's the thud. The little places are the slap, between 1 and 4 kHz, and that's what's left of one person when there are eight of them.
The wood's got a note every thirty or forty Hz and it's held, so it's gone in a few hundredths of a second and there's nothing to sing.
Nobody's two hands are the same: one's stronger, one's flatter, and they don't take turns evenly.
A phone sends a burst five times a second while thumbs go at eight or ten, so each file is a couple of hands and not one."""
from parts import *

LUFS = {'soft': -30, 'hard': -27}
UNEVEN = {'soft': (0, -1.4, .9, -.6), 'hard': (0, -1.6, .8, .3, -2.4, 1.1)}     # and nobody hits it as hard every time (dB)
# What the hands do in each file: (when, in ms, how hard, which hand, and what it does. p: the flat of it. h: only the heel. t: the ends of the fingers.)
PLAYS = dict(soft=['0 .9 Rp', '0 1 Lp', '0 .45 Rt, 81 .95 Rp', '0 .8 Lp, 143 .45 Rp'],
             hard=['0 1 Rp', '0 .5 Lp, 93 1 Rp', '0 1 Rh, 128 .6 Lp', '0 .9 Lp, 21 .85 Rp', '0 1 Rp, 146 .35 Lh', '0 .45 Lt, 131 1 Rp'])
RAIL = dict(low=165, high=5600, apart=36, dead=150, loses=.045, small=520)      # see Wood in parts.py
KNOCKS, SKIN, AIR = .45, 2.2, 2.8                          # how loud the little places are, and the skin, and the bit of air that a flat hand shuts in
TOP, THIN = 7500, 170                                      # how much of the very top gets to you, and a rail's too small to boom: from here down there's less and less of it (Hz)


def lands(r, what, hard, strong):
    """Everything one hand touches on its way down: (when in seconds, for how long in ms, how hard). And when each part of it got there.
    what: p, h or t, as in PLAYS, or f, the side of a fist. strong: the better of his two hands."""
    quick = (1.25 - .35 * hard) * (1 if strong else 1.12); go, arrives = [], []
    def part(at, ms, much, skin, wide):
        go.append((at, ms * quick * r.uniform(.85, 1.15), much * r.lognormal(0, .22))); arrives.append((at, much))
        go.extend((at + abs(r.normal(0, wide)), r.uniform(.09, .42), KNOCKS * skin * r.exponential(1)) for _ in range(6))
    if what in 'ph':
        part(0, 5.6, .85, .020, .0011); part(r.uniform(.0006, .0028), 4.2, .60, .016, .0012)
    if what == 'p':
        order = r.permutation(4) if r.random() < .3 else (range(4) if r.random() < .6 else range(3, -1, -1)); at = r.uniform(.0018, .0050)
        for i in order: part(at, 2.6, r.uniform(.14, .30), .017, .0006); at += r.uniform(.0008, .0036)
    if what == 't':
        at = 0.
        for i in range(r.integers(2, 4)): part(at, 2.0, r.uniform(.22, .36), .016, .0005); at += r.uniform(.0015, .0060)
    if what == 'f': part(0, 4.4, 1.0, .014, .0012); part(r.uniform(.0008, .003), 1.5, .16, .020, .0005)
    return go, arrives


def hand(r, wood, what, hard, strong):
    """One hand, landing on some wood."""
    go, arrives = lands(r, what, hard, strong); sec = .34; x = np.convolve(touches(r, .13, go), wood.notes(r, .55))[:n(sec)]; x = np.concatenate([x, np.zeros(n(sec) - len(x))]) * hard
    for at, much in arrives:                               # skin on wood, wherever it lands. Harder is brighter, and not only louder
        put(x, shaped(r, .030, 900 * r.uniform(.8, 1.25), 3900 * r.uniform(.8, 1.2) * (.55 + .45 * hard), .00035, r.uniform(.0016, .0034)), at, .20 * SKIN * much ** .6 * hard ** 1.7)
    if what in 'ph':                                       # and a flat hand shuts a bit of air in
        f = r.uniform(560, 1050); air = hit(rings(.03, [(f, .011, 1), (f * 1.83, .007, .55), (f * 2.9, .005, .3)]), one(band(r, 70, 300, 6000) * np.hanning(70)))
        put(x, air, r.uniform(.0005, .002), .12 * AIR * hard ** 1.8 * r.uniform(.4, 1.3))
    return x


def burst(wood, how, i):
    """One file: what a person's hands do in a fifth of a second."""
    r = dice('rail', 'd', how, i, 5); x = np.zeros((n(.62), 2))
    for one_ in PLAYS[how][i].split(', '):
        at, much, which = one_.split(); hard = float(much) * r.uniform(.94, 1.06) * (1 if how == 'hard' else .62); at = float(at) / 1000 * r.uniform(.95, 1.05) + .0004
        put(x, side(hand(r, wood, which[1], hard, which[0] == 'R'), .22 if which[0] == 'R' else -.22), at)
    return done(rounded(above(below(x, TOP, 1), THIN)), LUFS[how] + UNEVEN[how][i], 'room', longest=.5)


def sounds():
    wood = Wood(dice('rail', 'd'), **RAIL)
    for how in PLAYS:
        for i in range(len(PLAYS[how])): yield f'rail-{how}-{i}', burst(wood, how, i)
