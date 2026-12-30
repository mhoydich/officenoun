"""How the band plays what's written: who's late, by how much, and how hard, for every sixteenth of four bars. The app reads the same numbers, out of feel.json.

The clock in the game never moves, so none of this moves it. It's only how long after its own moment each thing is heard, and how loud. After four bars it comes round again.
It has something to say about every step and not only the ones that are lit, because people light whichever windows they like.
paper() is what goes in feel.json.

What's in it: everybody's got a place they like to sit. The kick's on it, the drum leans back, the rice is a hair in front, and the bass goes with the kick, whatever the clock says.
Loud ones come early and quiet ones late. The four bars breathe: they lean forward through the third, and sit down again at the end of the fourth, and then there's room. And on top of that everybody wanders,
slowly, the way people do. (People's timing drifts, it doesn't jitter. Dice for each note by itself sound like somebody nervous.)
"""
import math
import numpy as np
from room import db, dice

STEPS = 64
PARTS = ('kick', 'snare', 'hat', 'bass', 'bells')

# How loud each sixteenth of a bar is, by hand, 0 to 9. The rows are for windows anybody might light, so there's a number everywhere
ROWS = {
    'coffee-break': dict(kick='8344 4363 5453 4343', snare='4232 7233 3242 8234', hat='4262 5272 4262 5263', bass='8454 5363 7454 5474', bells='4353 4343 3353 4354'),
    'night-shift':  dict(kick='8343 5353 6345 4343', snare='4232 7233 3242 8234', hat='4273 4263 4283 4263', bass='8454 5456 5473 5464', bells='5343 4343 4343 5343'),
    'sunset-funk':  dict(kick='8322 4242 3272 4232', snare='3222 4222 7222 8223', hat='2162 3152 2172 3153', bass='8332 4343 6353 4454', bells='3433 5343 3343 5353'),
}
# How the four bars go, in the same numbers: up a bit, back a bit, and nothing twice
BARS = {'coffee-break': (0, -0.6, 0.4, -0.2), 'night-shift': (0, -0.7, 0.4, -0.1), 'sunset-funk': (0, -0.8, 0.3, -0.5)}
# And a few things somebody means: (part, bar, step): how loud
MEANT = {
    'coffee-break': {('kick', 2, 6): 3, ('kick', 4, 10): 3, ('kick', 3, 6): 6, ('snare', 4, 15): 5, ('hat', 1, 15): 1, ('hat', 2, 15): 4, ('hat', 3, 15): 1, ('hat', 4, 12): 2, ('hat', 4, 15): 5, ('bass', 2, 6): 4, ('bass', 4, 14): 7, ('bells', 1, 2): 6, ('bells', 1, 10): 1, ('bells', 2, 2): 1, ('bells', 2, 14): 5, ('bells', 3, 2): 5, ('bells', 3, 10): 1, ('bells', 3, 14): 1, ('bells', 4, 2): 1, ('bells', 4, 10): 5, ('bells', 4, 14): 2},
    'night-shift': {('kick', 2, 11): 3, ('kick', 3, 11): 6, ('kick', 4, 11): 2, ('kick', 2, 8): 5, ('snare', 4, 12): 7, ('hat', 2, 6): 4, ('hat', 3, 2): 5, ('hat', 4, 14): 3, ('bass', 2, 7): 4, ('bass', 4, 10): 8, ('bells', 1, 12): 3, ('bells', 2, 0): 2, ('bells', 2, 12): 5, ('bells', 3, 12): 2, ('bells', 4, 0): 2, ('bells', 4, 12): 5},
    'sunset-funk': {('kick', 1, 3): 1, ('kick', 2, 3): 3, ('kick', 3, 3): 1, ('kick', 4, 3): 1, ('kick', 1, 13): 1, ('kick', 2, 13): 1, ('kick', 3, 13): 2, ('kick', 4, 13): 5, ('kick', 1, 6): 2, ('kick', 3, 6): 2, ('snare', 1, 15): 1, ('snare', 2, 15): 1, ('snare', 3, 15): 1, ('snare', 4, 15): 4, ('bass', 1, 3): 2, ('bass', 2, 3): 4, ('bass', 3, 3): 2, ('bass', 4, 3): 2, ('bass', 1, 11): 3, ('bass', 3, 11): 3,
                    ('bells', 1, 1): 1, ('bells', 2, 1): 1, ('bells', 3, 1): 1, ('bells', 4, 1): 1, ('bells', 1, 11): 1, ('bells', 2, 11): 5, ('bells', 3, 11): 1, ('bells', 4, 11): 1, ('bells', 1, 14): 5, ('bells', 2, 6): 1, ('bells', 2, 14): 1, ('bells', 3, 6): 5, ('bells', 3, 14): 2, ('bells', 4, 6): 1, ('bells', 4, 14): 4},
}
# swing: where the second of a pair of sixteenths lands (0.5 is dead straight), and eighths the same for a pair of eighths. sits: how late each of them likes to be (ms). breathes: how much the four bars lean (1 is what's under BREATH)
FEEL = {
    'coffee-break': dict(bpm=96, swing=0.595, eighths=0.525, sits=dict(kick=0, snare=13, hat=-3, bass=3, bells=-2), breathes=0.9),
    'night-shift':  dict(bpm=88, swing=0.610, eighths=0.535, sits=dict(kick=2, snare=17, hat=1, bass=4, bells=0), breathes=1.0),
    'sunset-funk':  dict(bpm=112, swing=0.570, eighths=0.555, sits=dict(kick=0, snare=20, hat=5, bass=6, bells=6), breathes=1.1),
}
BREATH = ((0, 0), (8, -1), (16, -2.5), (28, -5), (40, -7.5), (48, -5), (56, 2), (62, 8.5), (64, 0))      # (step, ms)
ROOM = (57, ('kick', 'snare', 'hat'))   # who stops after the third beat of the fourth bar, until the next one. The bass and the glass go on by themselves
WANDERS = dict(kick=3.0, snare=4.0, hat=3.2, bass=2.2, bells=6.0)                                         # how far, give or take (ms)
LOUD_IS_EARLY = 1.15                    # ms for each number louder than 6

# How loud each of them is against the others, once they're all in a room together (dB)
MIX = dict(kick=-5.0, snare=-12.5, hat=-18.5, tom=-6.0, snap=-8.0, bass=-4.5, bells=-11.5, wood=-3.5, lead=-4.0)
HUSH = -1.8                             # the building keeps it down by this much while anybody with a phone's playing (dB)
SOFT_UNDER = 0.49                       # anything that's turned down to less than this uses the soft one, if there is one
LIT_BY_HAND = 0.45                      # a window somebody's lit is never quieter than this, whatever it says in here
TOP = dict(bells=81)                    # the highest note the building's glass has. Up above it one little ping by itself sounds cheap
# How many notes the same person can have at once, and how quickly the last one's let go when they play the next (seconds till it's a third as loud). The bass is one string. Somebody's hand is on
# the last glass. And a finger comes off the electric piano when the next one goes down, or five of them pile up and it's an organ.
LETS_GO = dict(bass=(1, 0.022), bells=(1, 0.10), lead=(1, 0.070))
HOLDS = dict(bells=(0.80, 0.16))        # and even if nobody's next, the hand comes down after this long, this gently (s)


def loudness(n): n = np.clip(n, 0, 9); return db(-1.35 * (9 - n) - 0.12 * (9 - n) ** 2)

def wander(r, n=STEPS):
    """Slow wobbles, bigger than the quick ones, that join up with themselves after n steps. About one, give or take."""
    k = np.arange(1, n // 2); y = np.fft.irfft(np.r_[0, np.exp(1j * r.uniform(0, 2 * math.pi, len(k))) / k ** 0.6, 0], n); return y / y.std()

def table(name, room=ROOM):
    F = FEEL[name]; six = 15000 / F['bpm']; r = dice('feel', name); breath = np.interp(np.arange(STEPS), *zip(*BREATH)) * F['breathes']; drummer = wander(r); out = {}
    for part in PARTS:
        row = [int(c) for c in ROWS[name][part] if c != ' ']; n = np.array([row[i % 16] + BARS[name][i // 16] for i in range(STEPS)], float) + 0.45 * wander(r)
        for (who, bar, step), much in MEANT[name].items():
            if who == part: n[(bar - 1) * 16 + step] = much + r.uniform(-0.25, 0.25)
        own = wander(r); go = own if part in ('bass', 'bells') else 0.55 * drummer + 0.83 * own                       # a drummer's hands and feet wander off together
        late = F['sits'][part] + breath + WANDERS[part] * go - LOUD_IS_EARLY * (n - 6)
        if part == 'bass': late = out['kick']['raw'] + F['sits']['bass'] + WANDERS['bass'] * own                          # she's with the kick, wherever that is
        # and four hits in turn, never the same one twice running among the steps that are likely to be lit
        turn = {'kick': (0, 3, 1, 0, 2, 3, 1, 2), 'snare': (0, 2, 1, 3, 2, 0, 3, 1), 'hat': (0, 1, 3, 2, 0, 3, 1, 2)}.get(part); which = [turn[(i // 2 + i // 16) % 8] for i in range(STEPS)] if turn else None
        loud = loudness(n)
        if room and part in room[1]: loud[room[0]:] = 0
        out[part] = dict(raw=late, late=late + swing(name, six), loud=loud, which=which)
    return out

def swing(name, six):
    """How late each step is because of the swing, in ms."""
    F = FEEL[name]; i = np.arange(STEPS); return np.where(i % 2 == 1, (2 * F['swing'] - 1) * six, 0) + np.where(i % 4 >= 2, (2 * F['eighths'] - 1) * 2 * six, 0) * np.where(i % 4 == 3, 0.6, 1)


# ================================================================ the paper

HOW = [
    "All of this is for the notes the building plays by itself, on the clock. Nothing that's drawn moves, and the clock doesn't either.",
    "i is which sixteenth it is since the building started playing, from 0 to 63. That's four bars, and then it starts again. The game only counts one bar, so somebody has to count to four.",
    "WHEN: the clock, and swing[i % 16] sixteenths, and late[part][i] thousandths of a second. Under nought is early. Nobody's ever more than 20 early, so it fits inside HouseBand.lead, which is 45. When somebody taps along, only count the swing.",
    "HOW LOUD: volume[part] times loud[part][i]. That's all of it. It takes the place of the 0.92, 0.78 and 0.66, of the 0.8 and 0.75 in jamCue, of leans(), of the dice from 0.9 to 1.06, and of the power of 1.5.",
    "NOUGHT: where loud is 0, leave it out. That's the room at the end of every four bars. After the third beat of the fourth the kick, the drum and the rice stop, and the bass and the glass go on by themselves.",
    "BY HAND: some of the others are very quiet, because they're ghosts. So a window somebody's lit by hand is never under lit_by_hand, not even in the room at the end, or they'd light it and hear nothing. stepAuthors can't tell you which those are, because picking a tune puts one name on all of them. HouseBand.lights sees them one at a time.",
    "WHICH: which[part][i] is which of the four hits. If it's the one that's just been played, take the next one.",
    "volume: the building only plays five things. The tom, the snap, the marimba and the electric piano are always somebody with a phone, and for those four it's only a suggestion.",
    "soft_under: if it's under this before you've multiplied by volume, play snare-soft and not snare. It's the same drum, tapped more softly. lead-soft and wood-soft go by the same number.",
    "top: if the building's glass would go above this, it's an octave lower. People with phones can go as high as they like.",
    "Every bass note's there twice, bass-40 and bass-40b, for two fingers. Take them in turn.",
    "at_once is how many notes one person can have going, and lets_go is how quickly the last one stops when there's another (seconds until it's a third as loud). Notes less than 0.03 s apart are a chord, and those all stay.",
    "holds: a hand comes down on the glass after this many seconds even if there isn't another note, and the second number's how gently.",
    "hush: while anybody with a phone's playing, and for a bar afterwards, turn the building down by this much.",
    "Any other pattern, or any other speed: use night-shift's.",
    "wins is when things happen in the tunes people win by, in seconds from the start of the file: every bell, when they all land, and when it's nearly gone.",
]

def paper(**more):
    """feel.json. What it says is in HOW, and that's the first thing in the file."""
    grooves = {}
    for name, F in FEEL.items():
        T = table(name)
        grooves[name] = dict(bpm=F['bpm'], swing=[round(float(v), 3) for v in swing(name, 1.0)[:16]], late={p: [round(float(v), 1) for v in t['raw']] for p, t in T.items()}, loud={p: [round(float(v), 3) for v in t['loud']] for p, t in T.items()},
                             which={p: t['which'] for p, t in T.items() if t['which']})
    return dict(how=HOW, grooves=grooves, volume={k: round(float(db(v)), 2) for k, v in MIX.items()}, soft_under=SOFT_UNDER, lit_by_hand=LIT_BY_HAND, top=TOP, at_once={k: v[0] for k, v in LETS_GO.items()}, lets_go={k: v[1] for k, v in LETS_GO.items()},
                holds={k: list(v) for k, v in HOLDS.items()}, hush=round(float(db(HUSH)), 2), **more)
