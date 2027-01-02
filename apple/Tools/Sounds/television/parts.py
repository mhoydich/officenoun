"""What the television's sounds are made of: things that hit, things that ring, skin, wood, noise with a shape.

Nothing here is a sound by itself, and nothing here has a room. The other scripts put these together dry, and `done` puts them in the building."""
import math, os, sys, warnings, zlib
import numpy as np
from scipy import signal
warnings.filterwarnings('ignore', message='.*encountered in matmul')              # some builds of numpy say it for no reason

sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))   # where building.py is, and it knows where ear.py is
from building import at as building
from ear import SR, level, loud, stereo, whole


def hz(midi): return 440 * 2 ** ((midi - 69) / 12)
def n(sec): return int(round(sec * SR))
def db(x): return 10 ** (x / 20)
def one(y): return y / (np.abs(y).max() + 1e-12)


def dice(*name):
    """The same name always throws the same dice, so every file comes out the same every time. Change a letter of a name and it's another throw."""
    return np.random.default_rng(zlib.crc32('/'.join(map(str, name)).encode()))


def band(r, count, low, high, order=2):
    """Noise between two pitches. It's never used without a shape on it."""
    run = 600; x = r.standard_normal(count + run)
    return signal.sosfilt(signal.butter(order, [low, min(high, SR * .47)], 'bandpass', fs=SR, output='sos'), x)[run:]


def below(x, f, order=2): return signal.sosfilt(signal.butter(order, f, 'lowpass', fs=SR, output='sos'), x, axis=0)
def above(x, f, order=2): return signal.sosfilt(signal.butter(order, f, 'highpass', fs=SR, output='sos'), x, axis=0)


def rings(sec, notes):
    """Everything that's hit rings at its own notes. notes: (pitch, seconds to die away by 60 dB, how much). Each starts from nothing, as a struck thing does."""
    out = np.zeros(n(sec))
    for f, dies, much in notes:
        if f > SR * .45: continue
        k = min(len(out), n(dies * 1.45) + 8); t = np.arange(k) / SR
        y = much * np.exp(-6.908 * t / dies) * np.sin(2 * np.pi * f * t); tail = max(8, k // 6); y[-tail:] *= np.linspace(1, 0, tail) ** 2
        out[:k] += y
    return out


def press(ms, skew=.4):
    """The push of one thing against another while they touch: up, over and off again. The longer they touch, the fewer high notes get out."""
    k = max(3, n(ms / 1000)); u = (np.arange(k) + .5) / k; u = np.where(u < skew, u / skew / 2, .5 + (u - skew) / (1 - skew) / 2)
    p = np.sin(np.pi * u) ** 1.5
    return p / p.sum()


def hit(notes, push): return np.convolve(notes, push)


def put(x, y, at=0., much=1.):
    """Lay y into x, starting at a moment. Either can be for one ear or two."""
    i = n(at); y = y[:max(0, len(x) - i)]
    if x.ndim == 2 and y.ndim == 1: y = y[:, None]
    x[i:i + len(y)] += y * much
    return x


def side(y, where):
    """Put it somewhere between the two ears: -1 left, 1 right. It's done with loudness alone, so nothing goes hollow when both ears come out of one speaker."""
    a = (np.clip(where, -1, 1) + 1) * math.pi / 4; return stereo(y) * np.array([math.cos(a), math.sin(a)]) * 1.414


def scrap(r, low, high, count, dies, tilt=0., sec=None):
    """A thing made of several bits of metal or wood screwed together: notes that don't belong to each other. dies: seconds for the lowest one, the high ones are quicker. tilt: dB an octave, down."""
    f = np.sort(np.exp(r.uniform(math.log(low), math.log(high), count)))
    return rings(sec or dies * 1.5, [(g, dies * (low / g) ** .55 * r.uniform(.5, 1.25), r.uniform(.3, 1) * r.choice((-1, 1)) * db(-tilt * math.log2(g / low))) for g in f])


DOME = (1.000, 2.418, 4.167, 6.222, 8.554, 11.166, 14.029, 17.183, 20.47, 23.95)   # the notes of a half-round bell pressed out of sheet metal, as measured: hibberts.co.uk, hemispherical bells


class Wood:
    """A floor, a table, a rail, a door: something big that's held down at the edges.

    A flat thing has as many notes between 200 and 300 Hz as it has between 2200 and 2300, so there are a lot of them, close together, and no one of them wins. Spread them out like a scale and it's a marimba.
    low, high: its lowest and highest notes. apart: Hz from one to the next, on average. dead: how quickly all of it stops (a big number is quick), because it's held.
    loses: and how much quicker the high ones do: 0.023 is spruce. small: below this many Hz it's too small to push much air."""
    def __init__(s, r, low, high, apart, dead, loses, small, sec=.24):
        s.f = low + np.cumsum(apart * r.gamma(3, 1 / 3, int((high - low) / apart * 1.3))); s.f = s.f[s.f < high]; m = len(s.f); s.dies = (dead + math.pi * s.f * loses) * r.uniform(.75, 1.3, m)
        t = np.arange(n(sec)) / SR; tail = n(.03); s.bank = np.sin(2 * np.pi * s.f[:, None] * t) * np.exp(-s.dies[:, None] * t); s.bank[:, -tail:] *= np.linspace(1, 0, tail)
        s.loud = (s.f / small) / np.sqrt(1 + (s.f / small) ** 2); s.own = r.normal(0, 1, m)

    def notes(s, r, where=.6):
        """What it says when it's hit somewhere. where: 0 is always the same place, 1 is anywhere at all."""
        return (s.loud * (math.sqrt(1 - where ** 2) * s.own + where * r.normal(0, 1, len(s.f)))) @ s.bank


def touches(r, sec, list_):
    """What a hand or a shoe does to what it lands on: a lot of little pushes. list_: (when, how long it stays in ms, how hard). They never land on a whole sample."""
    x = np.zeros(n(sec))
    for at, ms, much in list_:
        p = press(ms, r.uniform(.3, .5)) * much; i = at * SR; k = int(i); part = i - k; m = min(len(p), len(x) - k - 1)
        if m > 0: x[k:k + m] += p[:m] * (1 - part); x[k + 1:k + 1 + m] += p[:m] * part
    return x


def shaped(r, sec, low, high, up, dies, order=1, rough=.35, step=.0015):
    """A puff of noise: it comes up in `up` seconds and dies away in `dies` (to a third), and it's rough on the way, because nothing that moves air does it smoothly."""
    m = n(sec); t = np.arange(m) / SR; k = np.arange(0, sec + step * 2, step)
    return band(r, m, low, high, order) * np.minimum(1, t / up) ** 1.5 * np.exp(-np.maximum(0, t - up) / dies) * np.interp(t, k, r.lognormal(0, rough, len(k)))


def rounded(x, give=.6):
    """The sharpest corners rubbed off. Skin gives, and so does air: the harder it's hit, the less of that gets to you as a spike. give: how much of the tallest one is left, about."""
    top = np.abs(x).max() * give; return top * np.tanh(x / top)


def done(x, lufs, where='near', longest=None, first=.0005, lowest=45):
    """Into the building, to the right loudness, starting at once and ending by itself. where: 'hand', 'near' or 'room'."""
    x = above(stereo(x), lowest); m = signal.sosfiltfilt(signal.butter(1, 25, fs=SR, output='sos'), np.abs(x).max(1)); loud_ones = np.nonzero(m > m.max() * .001)[0]
    end = min(len(x), loud_ones[-1] + n(.06)); end = min(end, n(longest)) if longest else end
    x = x[:end].copy(); k = min(len(x) // 3, max(n(.04), len(x) // 7)); x[-k:] *= (.5 + .5 * np.cos(np.linspace(0, np.pi, k)))[:, None]
    k = max(2, n(first)); x[:k] *= np.linspace(0, 1, k)[:, None]
    return level(building(x, where), lufs)
