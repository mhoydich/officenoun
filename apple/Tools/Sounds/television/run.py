"""What the two goes at the hooves have in common.

The television lays one file every 0.2333 s, which is every seventh of its thirty ticks a second. `run` is for the race and `fast` is for the last straight.
run_f.py is hard ground, and run_g.py is ground that gives. Which of them goes in is a word in choices.json."""
import importlib
from parts import *
from ear import write

EVERY = 7 / 30
LUFS, NEARER = -27, 2.5                                    # how loud one of them is, about, and how much louder `fast` is


def even(y): return y / math.sqrt((y ** 2).sum() + 1e-20)   # everything in a hoof is measured by how much of it there is, so a dB means what it says


def laid(parts, sec):
    """Finished sounds along a line: (moment, sound, how loud)."""
    x = np.zeros((n(sec), 2))
    for at, y, much in parts: put(x, y, at, much)
    return x


def one_after_another(files):
    """All of them, twice round, the way the television lays them. A hoof only means something in a row of hooves, so that's how they're weighed."""
    return laid([(i * EVERY, x, 1) for i, x in enumerate(files + files)], 2 * len(files) * EVERY + 1.5)


def finished(slots, where, quick):
    """In the building, and all of them turned up or down by the same amount."""
    out = [building(x, where) for x in slots]; turn = db(LUFS + 2 + (NEARER if quick else 0) - loud(one_after_another(out)))
    for x in out: x *= turn; x[:24] *= np.linspace(0, 1, 24)[:, None]
    return out


# ---- all the files of one of them: f or g

def script(take): return importlib.import_module('run_' + take)
def gallops(take): return script(take).gallop(False), script(take).gallop(True)


def save(sets, to=''):
    for name, files in zip(('run', 'fast'), sets):
        for i, x in enumerate(files): write(f'{to}{name}-{i}.wav', x)


def about(take):
    """What there is to say about them in list.json, and how they follow each other."""
    s = script(take); out = {}
    for name, what, follow in (('run', f'Horses at a gallop on {s.GROUND}, a quarter of a second of them', s.FOLLOW), ('fast', f'The same horses in the last straight, already {NEARER} dB louder', s.FOLLOW_FAST)):
        for i in range(s.FILES): out[f'{name}-{i}'] = dict(what=f'{what}. One of {s.FILES}.')
        out[f'{name}-0']['follow'] = f'One every 0.2333 s. {follow} Let every one of them ring out.'
    return out
