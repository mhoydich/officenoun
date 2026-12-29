"""roll call's music: a music box at 96 to the minute, one bar for every Noun, and the desk bell when each one arrives.
144 bars is exactly six minutes, and every tail is folded back onto the start, so it goes round without a seam.
all of it is made here from sine waves. nothing is sampled.     python3 sound.py OUT.wav"""
import sys, wave
import numpy as np
SR, T, BAR = 48000, 360, 2.5; n = SR * T; y = np.zeros((n, 2)); rng = np.random.default_rng(130)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def put(sig, at, pan=.5):
    i = int(round(at * SR)) % n; idx = (i + np.arange(len(sig))) % n   # past the end comes round to the beginning
    np.add.at(y[:, 0], idx, sig * np.cos(pan * np.pi / 2)); np.add.at(y[:, 1], idx, sig * np.sin(pan * np.pi / 2))
def box(m, vol, long=1.1):
    t = np.arange(int(long * 3 * SR)) / SR; f = hz(m)
    return vol * (np.sin(2 * np.pi * f * t) + .38 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 2) + .12 * np.sin(2 * np.pi * 3.01 * f * t) * np.exp(-t * 5) + .06 * np.sin(2 * np.pi * 5.4 * f * t) * np.exp(-t * 14)) * np.exp(-t / (long * .42)) * np.minimum(1, t * 900)
def bell(m, vol):
    t = np.arange(int(2.6 * SR)) / SR; f = hz(m)
    return vol * sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * d) for r, a, d in ((1, 1, 2.2), (2.76, .45, 4.5), (5.4, .22, 8), (8.9, .1, 14))) * np.minimum(1, t * 2000)
def low(m, vol):
    t = np.arange(int(1.6 * SR)) / SR; f = hz(m); return vol * (np.sin(2 * np.pi * f * t) + .25 * np.sin(2 * np.pi * 2 * f * t)) * np.exp(-t * 2.4) * np.minimum(1, t * 120)
def shake(vol):
    t = np.arange(int(.09 * SR)) / SR; s = rng.standard_normal(len(t)); s = np.diff(s, prepend=0); return vol * s * np.exp(-t * 60)
C, Am, F, G, Em, Dm = (60, 64, 67), (57, 60, 64), (53, 57, 60), (55, 59, 62), (52, 55, 59), (50, 53, 57)
SONG = [C, Am, F, G, C, Em, F, G, Am, F, C, G, Dm, G, C, G]         # sixteen bars, nine times
SHAPES = [(0, 1, 2, 1, 0, 1, 2, 1), (0, 2, 1, 2, 0, 2, 1, 2), (2, 1, 0, 1, 2, 1, 0, 1), (0, 1, 2, 3, 2, 1, 0, 1)]
TUNE = [76, 79, 81, 79, 76, 74, 72, 74, 76, 81, 84, 81, 79, 76, 74, 79]  # the bell's own little song, one note a Noun
for b in range(144):
    at = b * BAR; ch = SONG[b % 16]; part = b // 16; noun = 6 <= b < 136; quiet = .55 if b < 6 else 1
    tones = (ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[0] + 24); shape = SHAPES[(part + (b % 16) // 8) % 4]
    for k, s in enumerate(shape):
        if b < 2 and k % 2: continue                                  # it starts sparse
        put(box(tones[s], .2 * quiet * (1.15 if k % 4 == 0 else .85)), at + k * BAR / 8 + rng.normal(0, .004), .35 + .3 * (k % 2))
    put(low(ch[0] - 12, .3 * quiet), at, .5); put(low(ch[0] - 12 + (7 if b % 2 else 0), .2 * quiet), at + BAR / 2, .5)
    if noun:
        put(bell(TUNE[(b - 6) % 16] + (12 if (b - 6) % 32 >= 16 else 0) - 0, .16), at + .02, .5 + .25 * np.sin(b))
        if part % 2:
            for k in (1, 3, 5, 7): put(shake(.05), at + k * BAR / 8, .7)
    if b >= 136:                                                      # everybody: the chord rings out underneath
        for m in ch: put(box(m + 24, .09, 1.8), at, .5); put(box(m, .1, 1.8), at + .01, .5)
# a little room
d = y.copy()
for delay, gain in ((.3125, .28), (.469, .2), (.781, .12)):
    k = int(delay * SR); y[:, 0] += gain * np.roll(d[:, 1], k); y[:, 1] += gain * np.roll(d[:, 0], k)
y *= .89 / np.abs(y).max()
w = wave.open(sys.argv[1], 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y * 32767).astype('<i2').tobytes()); w.close()
print(sys.argv[1], T, 's, peak', round(float(np.abs(y).max()), 3), 'rms', round(float(np.sqrt((y ** 2).mean())), 3), 'seam', round(float(np.abs(y[0] - y[-1]).max()), 4))
