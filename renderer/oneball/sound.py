"""the noises for ONE BALL, and a walking bass under it. 15 s, loops.   python3 sound.py OUT.wav
the picture is antigravity's (window.CUES says when things happen). every floor is a note lower than the one above."""
import sys, wave, numpy as np
SR, DUR = 48000, 15.0; N = int(SR * DUR); L = np.zeros(N); R = np.zeros(N); rng = np.random.default_rng(14)
t_ = lambda d: np.arange(int(SR * d)) / SR
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def put(t, s, g=1.0, pan=0.0):                       # wraps round, so the loop has no seam
    i = (int(t * SR) + np.arange(len(s))) % N; np.add.at(L, i, s * g * np.sqrt((1 - pan) / 2)); np.add.at(R, i, s * g * np.sqrt((1 + pan) / 2))
def env(d, a=.003, k=5.0): t = t_(d); return np.minimum(1, t / a) * np.exp(-k * t / d) * np.minimum(1, (d - t) / .008)
def band(d, lo, hi, seed=0):
    n = int(SR * d); f = np.fft.rfftfreq(n, 1 / SR); s = np.fft.rfft(np.random.default_rng(seed + 1).standard_normal(n)); s *= 1 / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4); x = np.fft.irfft(s, n); return x / np.abs(x).max()
def sweep(d, a, b, k=4.0, shape=1.0): t = t_(d); f = a * (b / a) ** ((t / d) ** shape); return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(d, k=k)
def bar(m, d=.55, bright=.5): f = hz(m); t = t_(d); return sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-k * t) for r, a, k in ((1, 1, 6), (3.93, .32 * bright, 14), (9.2, .12 * bright, 30))) * np.minimum(1, t / .002) * np.minimum(1, (d - t) / .02)
def ding(m, d=1.6): f = hz(m); t = t_(d); return sum(a * np.sin(2 * np.pi * f * r * t + p) * np.exp(-k * t) for r, a, k, p in ((1, .8, 3, 0), (2.76, .5, 4.5, 1), (5.4, .3, 7, 2), (8.93, .16, 11, .5))) * np.minimum(1, t / .001) * np.minimum(1, (d - t) / .05)
click = lambda lo=1500, hi=7000, d=.03, seed=0: band(d, lo, hi, seed) * env(d, .0005, 7)
pop = lambda a=300, b=900, d=.09: sweep(d, a, b, 5, .6)
def boing(m, d=.5, wob=11): t = t_(d); f = hz(m) * (1 + .10 * np.sin(2 * np.pi * wob * t) * np.exp(-4 * t)); p = 2 * np.pi * np.cumsum(f) / SR; return (np.sin(p) + .45 * np.sin(2 * p) + .25 * np.sin(3 * p)) * env(d, .002, 5)
def whoosh(d, a, b, seed=3):
    n = int(SR * d); x = np.zeros(n); k = 14
    for i in range(k):
        f = a * (b / a) ** (i / (k - 1)); w = np.exp(-.5 * ((np.arange(n) / n - (i + .5) / k) / (.9 / k)) ** 2); x += band(d, f * .75, f * 1.3, seed + i) * w
    return x / np.abs(x).max() * np.sin(np.pi * np.arange(n) / n) ** .6
# ---- the ball. a scale going down the building
put(0.0, band(.72, 300, 1600, 5) * (.35 + .65 * np.abs(np.sin(2 * np.pi * 9 * t_(.72)))) * np.linspace(.25, 1, int(SR * .72)), .20, -.5); put(.70, sweep(.2, 950, 260), .5, .1); put(.72, bar(88), .28)
put(1.03, click(), .5, .3); put(1.05, bar(86), .34, .2); t = t_(.7); f = 520 + 170 * np.sin(np.pi * t / .7) + 14 * np.sin(2 * np.pi * 6.5 * t); put(1.13, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / .7) ** 1.2, .17, .1)
put(1.83, pop(700, 260, .1), .45, -.3); put(1.97, pop(260, 1100, .07), .6, .2); put(1.97, click(900, 5000, .025, 2), .4, .2)
for k in range(3): put(2.07 + k * .16, np.sin(2 * np.pi * hz(96) * t_(.4)) * env(.4, .002, 5), .22 * .5 ** k, .5 - .5 * k)
for k, m in enumerate((79, 81, 84)): put(2.60 + k * .1, click(700, 5200, .04, 8 + k), .55, -.4 + .3 * k); put(2.60 + k * .1, bar(m, .4, 1.4), .3, -.4 + .3 * k)
put(2.93, boing(55), .42, .3); put(2.93, sweep(.25, 210, 90, 4), .4, .3)
for k in range(14): put(3.38 + k / 24, click(2000, 6000, .012, 20 + k), .16, .2)
put(3.60, click(300, 2600, .05, 4), .8, .4); put(3.60, bar(81), .34, .3); put(3.62, np.sign(np.sin(2 * np.pi * hz(45) * t_(.3))) * env(.3, .01, 4), .04, .4)
put(4.30, ding(103, .9), .16, -.2)
for k in range(5): put(4.40 + k * .055, np.sin(2 * np.pi * (1500 + 500 * (k % 2)) * t_(.05)) * env(.05, .003, 1.5), .10, .1)
put(4.42, whoosh(.3, 2500, 6000, 40), .16, .1); put(4.45, bar(79), .3, 0)
for k, m in enumerate((72, 76, 79)): put(4.97 + k * .13, bar(m, .6), .46, -.4 + .3 * k); put(4.97 + k * .13, sweep(.12, 300 + 60 * k, 700 + 90 * k), .14, -.4 + .3 * k)
put(5.37, pop(350, 1300, .08), .45, .5); put(5.38, ding(96, .8), .12, .5)
for k, m in enumerate((74, 72, 69)): put(5.77 + k * .165, click(1200, 5000, .03, 50 + k), .5, -.4 + .4 * k); put(5.77 + k * .165, bar(m, .5), .4, -.4 + .4 * k)
put(6.63, sweep(.16, 260, 1000, 4, 1.4), .6, 0)
for k in range(4): put(6.74 + k * .06, sweep(.06, 500 + 170 * k, 900 + 210 * k, 4), .16, -.2 + .1 * k)
for k in range(9): put(6.74 + k * .045, click(2500, 9000, .02, 60 + k), .16, -.5 + k * .12)
put(7.43, bar(67, .3, .4), .4, -.2); put(7.43, sweep(.07, 1250, 900), .55, -.2); put(7.60, sweep(.09, 230, 150, 5), .8, .5); put(7.60, click(200, 1500, .05, 5), .5, .5); put(7.72, sweep(.09, 220, 145, 5), .6, .5); put(7.67, click(1500, 6000, .025, 6), .5, .1)
t = t_(1.1); put(8.30, np.sin(2 * np.pi * np.cumsum(62 + 70 * np.exp(-26 * t)) / SR) * np.exp(-4.4 * t) * np.minimum(1, (1.1 - t) / .05), 1.0, 0); put(8.30, click(120, 1400, .09, 7), .5, 0); put(8.31, bar(64, .5), .28, 0)
put(9.07, click(900, 4000, .03, 9), .5, -.3); put(9.08, bar(62, .4), .32, -.3); put(9.17, whoosh(.42, 5000, 7500, 80), .22, -.2); put(9.37, ding(98, .8), .17, .4); put(9.42, ding(101, .7), .12, .5)
put(9.90, click(700, 3200, .035, 10), .55, .1); put(9.91, bar(60, .4), .34, .1)
for k in range(6): put(10.03 + k * .028, click(1800, 8000, .016, 90 + k), .2 + .03 * k, .1 + .1 * k)
put(10.45, whoosh(.45, 3200, 420, 100), .42, .4); put(10.47, sweep(.42, 900, 170, 1.6), .12, .4)
put(10.90, boing(48, .55, 9), .5, -.2); h = t_(.24); put(10.97, sum(np.sign(np.sin(2 * np.pi * hz(m) * h)) * .5 + np.sin(2 * np.pi * hz(m) * h) for m in (65, 69)) * np.minimum(1, h / .01) * np.minimum(1, (.24 - h) / .04), .075, -.4)
put(11.33, whoosh(.62, 420, 3400, 120), .40, -.1); put(11.37, sweep(.6, 170, 980, 1.2), .12, -.1)
put(12.07, ding(91, 1.7), .34, 0); put(12.07, click(3000, 9000, .012, 11), .3, 0)
for k, m in enumerate((72, 76, 79, 84)): put(12.20 + k * .14, bar(m, .9, .7), .36, -.3 + .2 * k)
z = t_(.3); put(12.17, np.sign(np.sin(2 * np.pi * 120 * z)) * (rng.random(len(z)) > .4) * env(.3, .002, 4), .035, 0)
put(13.20, click(200, 1800, .06, 12), .7, -.5); put(13.20, sweep(.12, 180, 120), .5, -.5)
u = t_(1.15); f = 90 * 3.4 ** (u / 1.15); p = 2 * np.pi * np.cumsum(f) / SR; put(13.52, (np.sin(p) + .5 * np.sin(2 * p) + .3 * np.sin(3 * p)) * np.minimum(1, u / .1) * np.minimum(1, (1.15 - u) / .06), .10, -.5)
for k in range(12): put(13.55 + 1.05 * (k / 12) ** .8, bar(60 + [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 28][k], .25, .8), .16, -.5)
put(14.67, pop(300, 1400, .08), .6, -.5); put(14.68, ding(100, .5), .10, -.5); put(14.93, click(1500, 6000, .02, 13), .3, -.4); put(14.99, click(1500, 6000, .02, 14), .18, -.4)
# ---- 128 to the minute, eight bars. a bass that's going home, and somebody with brushes
B = 60 / 128; hits = (L.copy(), R.copy()); L[:] = 0; R[:] = 0
def pluck(m, d=.5): f = hz(m); t = t_(d); return sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-k * t) for r, a, k in ((1, 1, 5), (2, .5, 8), (3, .22, 12), (4, .1, 18))) * np.minimum(1, t / .004) * np.minimum(1, (d - t) / .03)
walk = [36, 40, 43, 45, 45, 43, 40, 37, 38, 41, 45, 48, 43, 47, 50, 47, 36, 40, 43, 45, 45, 49, 52, 49, 50, 45, 43, 41, 48, 43, 40, 38]
for i, m in enumerate(walk): put(i * B + (.006 if i % 2 else 0), pluck(m), .50, -.1); put(i * B, band(.16, 2500, 9000, 200 + i % 5) * env(.16, .02, 4), .05 if i % 2 else .028, .35)
for i in range(32): put((i + .64) * B, click(4000, 11000, .03, 300 + i % 4), .05 if i % 2 else .03, .35)
for i, c in enumerate(((64, 69, 72), (61, 67, 72), (65, 69, 72), (65, 71, 74), (64, 69, 72), (61, 67, 73), (65, 69, 72), (64, 67, 72))):
    for off in (1.64, 3.0):
        for j, m in enumerate(c): put((i * 4 + off) * B, bar(m, .35, .3), .10, .1 * j)
duck = np.ones(N); e = np.abs(hits[0]) + np.abs(hits[1]); k = int(.05 * SR); e = np.convolve(np.r_[e, e[:k]], np.ones(k) / k, 'full')[:N]; duck = 1 / (1 + 1.6 * e / max(e.max(), 1e-9))
x = np.stack([hits[0] + L * duck * .62, hits[1] + R * duck * .62], 1); x = np.tanh(x * 1.5 / np.percentile(np.abs(x), 99.7) * .62); x *= .86 / np.abs(x).max()
with wave.open(sys.argv[1], 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype('<i2').tobytes())
print(sys.argv[1], round(20 * np.log10(np.sqrt((x ** 2).mean())), 1), 'dB rms', 'seam', round(float(np.abs(x[0] - x[-1]).max()), 3))
