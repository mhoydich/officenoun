"""What's in the winning tunes that isn't a note: a kick, a drum, a brush or two, and a tray of keys, which is the nearest thing to a cymbal in the building.

    x = get('kick', r, hard=0.6, which=1)

`r` is the dice, `long` is how much time it's got, and `which` is which way of doing it, from 1. They're all brought to about the same loudness first (LOUD), so a tune can say "that, but 6 dB quieter".
"""
import math
import numpy as np
import drums, ear
from drums import add, band, fade, flicker, modes
from room import SR, db, dice, rough, secs, works

LOUD = -17.0            # LUFS, one of anything, before its own gain

def swirl(r, hard=0.6, long=0.8, which=1):
    """A wire brush going round on a drum: it's louder when it's coming towards you."""
    n = secs(long + 0.08); t = np.arange(n) / SR; go = np.clip(t / long, 0, 1); shape = np.interp(go, [0, .22, .5, .8, 1], [.15, 1, .55, .75, 0] if which == 1 else [.1, .5, 1, .6, 0]); shape = np.minimum(shape, 1)
    grain = 0.55 + 0.45 * flicker(n, 170, r); x = band(r.standard_normal(n), 1100, 3400) * shape * 0.8 + band(r.standard_normal(n), 3400, 9000) * shape ** 1.6 * 0.6; return x * grain + band(r.standard_normal(n), 220, 700) * shape * 0.22

# keys: how many there are, and knocks, how many times they meet, over how long (ms). low, high, many, sings, tilt: the brass (Hz, Hz, how many notes each, ms, and more of the bottom). meets: how long each knock takes (ms). tray: the wood under them
TRAY = dict(keys=6, knocks=17, over=44.4, low=3440, high=10900, many=14, sings=234, tilt=-0.433, meets=0.08, tray=0.258)

def keys(r, hard=0.7, long=0.3, which=1):
    """The night watchman's keys in a wooden tray, given a jerk. Each of them's a flat bit of brass that can't ring for long, because it's lying on the others."""
    n = secs(0.34); x = np.zeros(n); T = TRAY; knocks = max(2, int(T['knocks'] + r.integers(-1, 2)))
    for at in np.minimum(np.sort(np.r_[0, r.exponential(T['over'] / 1000, knocks - 1)]), 0.13):
        k = int(r.integers(0, T['keys'])); w = works(('key', k), T['low'] * dice('key', k).uniform(0.8, 1.25), T['high'], T['many'], T['sings'] / 1000, secs(0.19), T['tilt'])
        x = add(x, rough(w, T['meets'], r), at, r.uniform(0.3, 1) * math.exp(-at / (2.5 * T['over'] / 1000)))
    x = add(x, modes([420, 705, 1260], [1, .8, .5], [.045, .035, .022], secs(0.08), r, 1.0), 0, T['tray'])
    return fade(x, 0.0003, 0.05) * (0.25 + 0.75 * hard)

# `brush` is a brush down flat and off across the skin, and `past` is one only going past
DRUMS = dict(kick=lambda r, hard, long, which: drums.felt_kick(hard, r, which - 1), snare=lambda r, hard, long, which: drums.snare(hard, r), keys=keys,
             brush=lambda r, hard, long, which: drums.tap_and_sweep(hard, r, which - 1), past=lambda r, hard, long, which: drums.brush_past(hard, r, which - 1))
ALL = dict(swirl=swirl, **DRUMS)

_own = {}
def get(name, r, hard=0.6, long=0.5, which=1):
    if (name, which) not in _own: _own[name, which] = LOUD - ear.loud(np.r_[ALL[name](dice('how loud', name), hard=0.62, long=0.9, which=which), np.zeros(secs(0.4))])          # always the same length, or it'd matter which tune was made first
    return fade(ALL[name](r, hard=hard, long=long, which=which), 0.0003, 0.02) * db(_own[name, which] + (0 if name in DRUMS else 24 * (hard - 0.62)))
