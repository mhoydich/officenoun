"""El Segundo Jam's instruments, the way the app has them: the kit, four hits of each, and everybody else a note at a time.

How the building plays them is in feel.py.
"""
import numpy as np
import ear
from room import SR, Room, Stage, db, dice, fade, secs, up_to
from players import PLAYERS, through
import drums

NOTE_LOUD, DRUM_LOUD = -18.0, -20.0     # LUFS, the loudest 0.4 s: an instrument's one note, played as hard as it goes. A drum's too short to be any louder
SNAP_LOUD = -24.0                       # and a snap's over in a hundredth of a second. Any louder than this and there'd be nothing left of its shape
SEATS = dict(kick=(4.05, 3.1), snare=(4.65, 3.0), hat=(5.4, 2.9), tom=(3.3, 3.1), snap=(4.3, 1.75, 1.2, 0.25), bass=(3.7, 2.8, 1.1, 0.7), lead=(2.9, 2.7, 1.1, 0.6), wood=(5.8, 2.7))
# where they are in the room (room.py), how high up, and how much of the room there is round them. Anybody whose notes go on for a while has a microphone of their own, or their echoes get in the way. Drums don't care.
# The snap's right in front of you, and dry. With more of the room round it, it's somebody knocking on a door.

# Which notes there are, and who plays them: the player, how long a hand leaves it ringing, and how hard. The `soft` ones are the same instrument played quietly, which isn't the same as turned down.
# A bass player has two fingers, so there are two of every bass note, and the second one's called bass-40b.
NOTES = dict(bass=range(40, 65, 3), lead=range(60, 91, 3), wood=range(57, 91, 3))
BAND = {'bass': ('fingered', 0.85, 0.80, {}), 'bass b': ('fingered', 0.85, 0.74, dict(second=True)), 'lead': ('reed', 0.75, 0.86, {}), 'lead soft': ('felted', 0.75, 0.40, {}), 'wood': ('marimba', 9, 0.75, {}), 'wood soft': ('marimba', 9, 0.38, {})}

_room = []
def the_room():
    if not _room: _room.append(Room())
    return _room[0]

def placed(seat, x, down=60):
    """x, from somebody sitting there, in the band's room. It ends when it's 60 dB quieter than it was, and then it fades."""
    stage = Stage(len(x) / SR + 1.7, the_room(), {'them': seat}); stage.put('them', x, 0)
    x = stage.mix(); a = np.abs(x).max(1); keep = np.nonzero(a > a.max() * db(-down))[0][-1] + secs(0.08); return fade(x[:min(len(x), keep)], 0.0003, 0.08)

HARD = (0.86, 0.80, 0.90, 0.76)         # the four hits of a drum aren't equally hard, but they're close
def four(seat, hit, loud=DRUM_LOUD):
    """Four goes at one of the kit. `hit` is told which go it is, and how hard."""
    return [up_to(placed(SEATS[seat], hit(i, hard)), loud + (0, -0.2, 0.2, -0.3)[i], ear.loud) for i, hard in enumerate(HARD)]

KIT = {
    'kick': lambda: four('kick', lambda i, hard: drums.felt_kick(hard, dice('kick', 'a', i), i)), 'hat': lambda: four('hat', lambda i, hard: drums.rice_shaker(hard, dice('hat', i), i)),
    'tom': lambda: four('tom', lambda i, hard: drums.felt_tom(hard, dice('tom', 'a', i))), 'snap': lambda: four('snap', lambda i, hard: drums.snap(hard, dice('snap', i), i), SNAP_LOUD),
    'snare': lambda: four('snare', lambda i, hard: drums.snare(hard, dice('snare', 'a', i))), 'snare soft': lambda: four('snare', lambda i, hard: drums.snare(hard, dice('snare', 'soft', i), drums.SOFTLY)),
}

def one_note(part, key):
    who, long, hard, how = BAND[part]; base = part.split()[0]
    x = PLAYERS[who](key, long, hard, dice(base, 'a', key) if part in ('lead', 'wood') else dice(part, key), **how); return up_to(placed(SEATS[base], through(who, x)), NOTE_LOUD, ear.loud)

def files():
    """All of it: the kit, and then the notes."""
    return {part: make() for part, make in KIT.items()}, {part: {k: one_note(part, k) for k in NOTES[part.split()[0]]} for part in BAND}
