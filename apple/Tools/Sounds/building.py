"""One building. Everything in the house is heard in it, so that a lamp, a coin, an owl and a door could all be in the same place on the same night.

    from building import *            (it brings ear.py with it)
    y = at(x, 'hand')                x is mono or stereo, 48 kHz, and dry: no room of its own. You get stereo back, longer, with its tail finished, and exactly as loud as it went in.

It's a small museum. The room you're in is six and a half metres by not quite five, with a wooden floor, a rug, plaster and pictures, and it's gone quiet
after two thirds of a second. Behind it, through an open doorway, there's another one like it in the dark.

What tells you that a room's small is its walls. The floor, the ceiling and the four sides each give the sound back once, in the first fiftieth of a second,
and when they do that is worked out here from the size of the room and where you're standing. After that there are too many of them to count. A rug and a
wooden floor soak up the bottom, so nothing booms. And bright sounds get as much of the room as dull ones do, or a coin wouldn't be in the same place as a door."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [d for d in (HERE, os.path.join(HERE, '..')) if os.path.exists(os.path.join(d, 'ear.py'))]
from ear import *
import numpy as np
from scipy import signal

SIZE, YOU, SOUND = (6.5, 4.8, 2.9), (2.3, 2.2, 1.45), 343       # how long, wide and high the room is, in metres; where your head is, looking down the length of it; and how fast sound goes
PLACES = {  # how much of the room, and of the rest of the building, against the sound itself; how dull it is by the time it gets to you (Hz); and where it is
    'hand': (0.50, 0.10, 18_000, (2.75, 2.20, 1.15)),           # you're holding it: a coin, paper, a pamphlet, the glass, a plate
    'near': (0.59, 0.13, 14_000, (3.70, 2.40, 1.30)),           # an arm's length or two: the lamp, a desk bell, the clock, the owl talking to you
    'room': (0.69, 0.16, 9_000, (5.30, 2.65, 0.70)),            # across the room: his feet, a door, the gate, hands on the rail
    'next': (0.40, 0.55, 900, (5.90, 3.60, 1.20)),              # through the doorway
}
HZ = (63, 125, 250, 500, 1000, 2000, 4000, 8000, 16000)         # and for each of those, how long it lasts, in seconds, and how loud it is, in dB
WALLS = (.28, .38, .52, .62, .64, .60, .52, .40, .28), (-15, -8, -2.5, 0, 0, 0, -.5, -2, -6)
DOORWAY = (.40, .50, .68, .80, .80, .72, .58, .42, .30), (-18, -10, -3, 0, 0, -2, -5, -10, -16)

def dying(x, lasts, much):
    """x, with every part of it dying away at its own speed. The middle of it, from 500 to 2000 Hz, comes out as loud as whatever it'll be put behind."""
    n = len(x); f = np.fft.rfftfreq(n, 1 / SR); t = np.arange(n)[:, None] / SR; X = np.fft.rfft(x, axis=0); out = np.zeros_like(x)
    for one, long, dB in zip(np.eye(len(HZ)), lasts, much): out += np.fft.irfft(X * np.interp(np.log2(np.maximum(f, 1)), np.log2(HZ), one)[:, None], n, axis=0) * np.exp(-6.91 * t / long) * 10 ** (dB / 20)
    middle = (f > 500) & (f < 2000); return out / np.sqrt((np.abs(np.fft.rfft(out, axis=0)[middle]) ** 2).mean(0))
def everywhere(seed, n):
    """Sound coming from all round, too many walls to count. High up the two ears hear different things, and low down they hear the same, because a head's only so wide."""
    X = np.fft.rfft(np.random.default_rng(seed).standard_normal((n, 2)), axis=0); same = np.sinc(2 * .18 / SOUND * np.fft.rfftfreq(n, 1 / SR)); both, apart = (X[:, 0] + X[:, 1]) * np.sqrt((1 + same) / 4), (X[:, 0] - X[:, 1]) * np.sqrt((1 - same) / 4)
    return np.fft.irfft(np.stack([both + apart, both - apart], 1), n, axis=0)
def room(where, seed=1, sec=1.0):
    """What the room gives back of something that's there: the walls one at a time, and then all of them at once."""
    r, n = np.random.default_rng(seed), int(sec * SR); far = np.linalg.norm(np.subtract(where, YOU)); one, t = np.zeros((n, 2)), np.arange(n) / SR; mirrors = [(m, way) for m in range(-2, 3) for way in (1, -1)]
    for a, i in mirrors:                                        # there's a mirror in every wall, and mirrors in the mirrors
        for b, j in mirrors:
            for c, k in mirrors:
                it = np.array([2 * a * SIZE[0] + i * where[0], 2 * b * SIZE[1] + j * where[1], 2 * c * SIZE[2] + k * where[2]]) - YOU; away = np.linalg.norm(it); late = (away - far) / SOUND
                if not 1e-4 < late < .05: continue
                walls = sum(abs(2 * m - (way < 0)) for m, way in ((a, i), (b, j), (c, k))); rough = min(.8, .22 * walls); left = it[1] / away; much = far / away * (r.uniform(.8, 1.1) if walls > 1 else 1); late += r.uniform(0, .0002) * (walls > 1)
                crumbs = [(0, (1 - rough) ** .5), *zip(r.exponential(.0007 * walls, 9), r.choice([-1, 1], 9) * (rough / 9) ** .5)]              # nothing's flat: there are frames, and a skirting board, and the edge of a rug
                for ear, side in ((0, left), (1, -left)):       # the ear on that side hears it a little sooner and a little louder
                    for after, some in crumbs: at_ = (late + after + .00025 * (1 - side)) * SR; q = int(at_); one[q:q + 2, ear] += much * (1 + .35 * side) * some * np.array([1 - at_ + q, at_ - q])
    many = everywhere([seed, 2], n) * far * (4 * np.pi * SOUND / (np.prod(SIZE) * SR)) ** .5; turn = np.clip((t - .012) / .030, 0, 1)[:, None] * np.pi / 2; return dying(one * np.cos(turn) + many * np.sin(turn), *WALLS)
def beyond(seed=4, sec=1.3):
    """The next room. It takes a moment to fill up, and it's a bit duller, because you only hear it through the doorway."""
    n = int(sec * SR); late = np.maximum(0, np.arange(n) / SR - .012); return dying(everywhere(seed, n) * (1 - np.exp(-late / .035))[:, None], *DOORWAY)
REST = beyond(); ROOMS = {name: room(where) for name, (_, _, _, where) in PLACES.items()}

def at(x, where='near', down=66, fade=0.06):
    much, far, dull, _ = PLACES[where]; x = stereo(x); y = signal.sosfilt(signal.butter(1 if dull > 2_000 else 2, dull, fs=SR, output='sos'), x, axis=0) if dull < 16_000 else x
    back = REST * far; back[:len(ROOMS[where])] += ROOMS[where] * much; z = np.stack([signal.fftconvolve(y[:, e], back[:, e]) for e in (0, 1)], 1); z[:len(y)] += y; z *= 10 ** ((loud(x) - loud(z)) / 20)
    top = np.abs(z).max(1); last = int(np.nonzero(top > top.max() * 10 ** (-down / 20))[0][-1]); k = int(fade * SR); z = z[:min(len(z), last + k)].copy(); k = min(k, len(z))
    z[-k:] *= (np.cos(np.linspace(0, np.pi / 2, k)) ** 2)[:, None]; return z
