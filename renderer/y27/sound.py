"""the getting-ready reel's sound: a slow tick, small wooden plucks, quicker at the end, one low note a second for the last ten."""
import re, subprocess, tempfile
import numpy as np, soundfile as sf
SR, DUR = 48000, 360
hz = lambda m: 440 * 2 ** ((m - 69) / 12)


class Bus:
    def __init__(s, sec=DUR): s.a = np.zeros((int(sec * SR), 2), np.float32)
    def put(s, t, x, g=1., pan=0.):
        """whatever runs off the end comes round to the start, so the join is silent of clicks"""
        n = len(s.a); i = int(t * SR) % n; k = min(len(x), n - i)
        for ch, q in enumerate((np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4))):
            s.a[i:i + k, ch] += x[:k] * g * q
            if k < len(x): s.a[:len(x) - k, ch] += x[k:] * g * q


def env(n, attack, decay):
    t = np.arange(n) / SR
    return (np.minimum(1, t / attack) * np.exp(-t / decay) * np.minimum(1, (n - np.arange(n)) / 400)).astype(np.float32), t


def pluck(m, decay=.16):
    """something small and wooden"""
    e, t = env(int(SR * .7), .002, decay); f = hz(m)
    return (e * (np.sin(2 * np.pi * f * t) + .35 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t / .025) + .12 * np.sin(2 * np.pi * f * 9.2 * t) * np.exp(-t / .006))).astype(np.float32)


def tick(hi):
    e, t = env(int(SR * .06), .0005, .008)
    return (e * (np.sin(2 * np.pi * (1900 if hi else 1350) * t) + .5 * np.sin(2 * np.pi * (760 if hi else 610) * t))).astype(np.float32)


def low(m):
    e, t = env(int(SR * .98), .006, .34); f = hz(m)
    return (e * (np.sin(2 * np.pi * f * t) + .5 * np.sin(2 * np.pi * 2 * f * t) + .18 * np.sin(2 * np.pi * 3 * f * t))).astype(np.float32)


def level(y, db, top=.58):
    """up to where the channel's other reels are, give or take, with the tops rounded off (under -4.7 dB)"""
    y = y * 10 ** (db / 20); return (top * np.tanh(y / top)).astype(np.float32)


LUFS = -20.0                  # the fire's reels measure -20 to -21 and the art hour -22


def to_level(y, target=LUFS):
    """measured the way ebu r128 measures it, then turned up or down to match; no peak over -2 dB"""
    for _ in range(2):
        with tempfile.NamedTemporaryFile(suffix='.wav') as f:
            sf.write(f.name, y, SR, subtype='PCM_16')
            said = subprocess.run(['ffmpeg', '-nostats', '-i', f.name, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True, check=True).stderr
        y = y * 10 ** ((target - float(re.findall(r'I:\s+(-?[\d.]+) LUFS', said)[-1])) / 20)
        top = 10 ** (-2 / 20)
        if np.abs(y).max() > top: y = top * np.tanh(y / top)
    return y.astype(np.float32)


def ready(hits=()):
    """hits: (seconds, kind, pan) for things put down on screen"""
    B = Bus(); rng = np.random.default_rng(2027)
    for k in range(300): B.put(k + .03, tick(k % 2 == 0), .075, -.1 if k % 2 else .1)      # a tick a second
    for k in range(92): B.put(300 + k / 2, tick(k % 2 == 0), .09, -.15 if k % 2 else .15)
    scale = [60, 62, 64, 67, 69, 72, 74, 76]; roots = [0, -3, -7, -5]
    t, bar = 2.0, 0
    while t < 298:                                                                  # a little tune that wanders
        notes = [scale[i] for i in rng.choice(len(scale), 3, replace=False)]
        for j, m in enumerate(notes): B.put(t + j * .5, pluck(m), .10 - j * .012, rng.uniform(-.4, .4))
        if bar % 2 == 0: B.put(t, pluck(48 + roots[(bar // 4) % 4], .3), .12)
        t += 4.0; bar += 1
    t, k = 300.0, 0
    while t < 346:                                                                # the last minute
        step = .5 if t < 330 else .25
        B.put(t, pluck(scale[[0, 2, 4, 5, 3, 5, 6, 7][k % 8]] + (2 if t > 330 else 0)), .085, -.3 if k % 2 else .3)
        if k % 4 == 0: B.put(t, pluck(48, .25), .12)
        t += step; k += 1
    for k in range(10): B.put(350 + k, low(36 if k < 9 else 41), .30)
    for at, kind, pan in hits:
        if kind == 'set': B.put(at, pluck(43, .09), .22, pan); B.put(at + .02, tick(False), .1, pan)
        elif kind == 'chk': B.put(at, tick(True), .28, pan); B.put(at + .07, tick(True), .2, pan)
        elif kind == 'ding': B.put(at, pluck(88, .5), .09, pan)
        elif kind == 'hop': B.put(at, pluck(67, .07), .12, pan); B.put(at + .09, pluck(74, .09), .12, pan)
        elif kind == 'say': B.put(at, pluck(79, .06), .07, pan)
    y = B.a; y -= y.mean(0); y *= min(1., .8 / np.abs(y).max())
    y[:480] *= np.linspace(0, 1, 480)[:, None]; y[-24000:] *= np.linspace(1, 0, 24000)[:, None]
    assert len(y) == DUR * SR
    return to_level(level(y, 8.5))


def music(m, sec=2.6, decay=.85):
    """a tooth of a music box"""
    e, t = env(int(SR * sec), .004, decay); f = hz(m)
    return (e * (np.sin(2 * np.pi * f * t) + .28 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t / .35) + .16 * np.sin(2 * np.pi * 5.4 * f * t) * np.exp(-t / .05))).astype(np.float32)


def bell(m):
    """soft, and a little out with itself, as bells are"""
    e, t = env(int(SR * 3.5), .012, 1.0); f = hz(m)
    return (e * sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t / d) for r, a, d in ((.5, .35, 3.), (1., 1., 1.6), (1.19, .25, .7), (2., .4, .8), (2.74, .2, .4)))).astype(np.float32)


# the old tune, traditional, written out in f: (note, beats), one in hand before the first bar
AULD = [(60, 1),
        (65, 1.5), (65, .5), (65, 1), (69, 1), (67, 1.5), (65, .5), (67, 1), (69, 1), (65, 1.5), (65, .5), (69, 1), (72, 1), (74, 3), (74, 1),
        (72, 1.5), (69, .5), (69, 1), (65, 1), (67, 1.5), (65, .5), (67, 1), (69, 1), (65, 1.5), (62, .5), (62, 1), (60, 1), (65, 3), (74, 1),
        (72, 1.5), (69, .5), (69, 1), (65, 1), (67, 1.5), (65, .5), (67, 1), (74, 1), (72, 1.5), (69, .5), (69, 1), (72, 1), (74, 3), (77, 1),
        (72, 1.5), (69, .5), (69, 1), (65, 1), (67, 1.5), (65, .5), (67, 1), (69, 1), (65, 1.5), (62, .5), (62, 1), (60, 1), (65, 4)]
UNDER = [41, 48, 41, 46, 41, 48, 46, 41, 41, 48, 41, 46, 41, 48, 46, 41]          # one low note a bar


def room_tone(n, seed, level=.0035):
    from scipy.signal import lfilter
    r = np.random.default_rng(seed); x = r.standard_normal((n, 2)).astype(np.float32)
    x = lfilter([.04], [1, -.96], x, axis=0).astype(np.float32); x -= lfilter([.004], [1, -.996], x, axis=0).astype(np.float32)
    return x / x.std() * level


def night(key, mid=0, seed=1, quiet_after=None):
    """a midnight's reel. key: semitones. mid: seconds of countdown before it, for the three that aren't on the hour"""
    B = Bus(); rng = np.random.default_rng(seed)
    if mid:                                                                        # before: the tick, the plucks, ten low notes
        for k in range(mid - 10): B.put(k + .03, tick(k % 2 == 0), .07, -.1 if k % 2 else .1)
        t = 2.0
        while t < mid - 62:
            for j, m in enumerate(rng.choice([60, 62, 64, 67, 69, 72], 3, replace=False)): B.put(t + j * .5, pluck(int(m) + key), .09 - j * .012, rng.uniform(-.4, .4))
            t += 4.0
        t, k = mid - 60.0, 0
        while t < mid - 14: B.put(t, pluck([60, 64, 67, 72][k % 4] + key), .08, -.3 if k % 2 else .3); t += .5; k += 1
        for k in range(10): B.put(mid - 10 + k, low((36 if k < 9 else 41) + key), .28)
    for k in range(12): B.put(mid + .03 + k * 1.3, bell(72 + key), .16, .15 if k % 2 else -.15)
    beat = 1.0; t = mid + 17.0; beats = 0.
    for m, d in AULD:
        B.put(t + beats * beat, music(m + 12 + key), .15, (m - 68) / 40); beats += d
    for i, m in enumerate(UNDER): B.put(t + (1 + 4 * i) * beat, music(m + 12 + key, 3.5, 1.3), .085)
    t += beats * beat + 12
    while t < DUR - 8:                                                             # and then hardly anything
        for j in range(int(rng.integers(2, 4))): B.put(t + j * rng.uniform(.35, .6), pluck(int(rng.choice([65, 69, 72, 74, 77])) + key, .3), .065, rng.uniform(-.5, .5))
        t += rng.uniform(17, 29)
    y = B.a; y[int(mid * SR):] += room_tone(len(y) - int(mid * SR), seed)
    y -= y.mean(0); y *= min(1., .8 / np.abs(y).max())
    y[:480] *= np.linspace(0, 1, 480)[:, None]; y[-24000:] *= np.linspace(1, 0, 24000)[:, None]
    return to_level(level(y, 7.5))
