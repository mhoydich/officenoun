"""the night shift's music: one tooth of a music box for every desk that goes by, over a building with nobody in it.   python3 sound.py"""
import numpy as np, soundfile as sf, json, sys
SR, T, D = 44100, 360, '/tmp/wk/nightshift/'; n = SR * T; L = np.zeros(n); R = np.zeros(n); rng = np.random.default_rng(24); hz = lambda m: 440 * 2 ** ((m - 69) / 12)
LAST = max(map(int, json.load(open('/tmp/fauc/public/desks/kept.json'))['kept'])); START = 14.0; STOP = START + LAST
def put(x, at, pan=0., g=1.):   # what rings past the end comes round to the beginning
    i = int(at * SR) % n; a = (pan + 1) * np.pi / 4
    for ch, k in ((L, np.cos(a)), (R, np.sin(a))): idx = (np.arange(len(x)) + i) % n; ch[idx] += x * g * k * 1.414
def box(m, ln=3.2, br=1.):
    k = np.arange(int(SR * ln)) / SR; f = hz(m); x = np.sin(2 * np.pi * f * k) * np.exp(-k * 1.9) + .3 * br * np.sin(2 * np.pi * f * 2.756 * k) * np.exp(-k * 6) + .12 * br * np.sin(2 * np.pi * f * 5.404 * k) * np.exp(-k * 14); x[:88] *= np.linspace(0, 1, 88); return x
def pad(ms, ln, a=2.2, r=3.):
    k = np.arange(int(SR * ln)) / SR; x = sum(np.sin(2 * np.pi * hz(m) * k * (1 + d) + q) * (.45 if m > 64 else .8) for m in ms for d, q in ((0, 0), (.0017, 1.3), (-.0015, 2.2))) / len(ms) / 3; e = np.clip(np.minimum(k / a, (ln - k) / r), 0, 1); return x * e * e * (3 - 2 * e)
def air(ln, lo, hi, shape):
    m = int(SR * ln); X = np.fft.rfft(rng.standard_normal(m)); f = np.fft.rfftfreq(m, 1 / SR); X *= np.exp(-((np.log(np.maximum(f, 1)) - np.log((lo * hi) ** .5)) / (np.log(hi / lo) / 2)) ** 2); x = np.fft.irfft(X, m); x /= np.abs(x).max(); return x * shape(np.linspace(0, 1, m))
t = np.arange(n) / SR; w = lambda f: round(f * T) / T   # whole turns, so the end meets the beginning
L += (.5 * np.sin(2 * np.pi * w(58.27) * t) + .22 * np.sin(2 * np.pi * w(116.54) * t)) * .036 * (.85 + .15 * np.sin(2 * np.pi * w(.05) * t)); R += (.5 * np.sin(2 * np.pi * w(58.27) * t + .3) + .22 * np.sin(2 * np.pi * w(116.54) * t + .8)) * .036
for ch in (L, R): X = np.fft.rfft(rng.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR); X *= np.exp(-((np.log(np.maximum(f, 1)) - np.log(420)) / .8) ** 2); a = np.fft.irfft(X, n); ch += a / np.abs(a).max() * .03
# eight bars round and round, two seconds a step: B flat, G minor, E flat, F
CH = [((46, 58, 65, 70), (70, 74, 77, 82)), ((43, 55, 62, 70), (67, 70, 74, 79)), ((51, 55, 63, 67), (67, 70, 75, 79)), ((41, 57, 60, 65), (65, 69, 72, 77)), ((46, 58, 62, 69), (69, 74, 77, 81)), ((43, 55, 58, 65), (65, 70, 74, 77)), ((48, 55, 63, 70), (70, 72, 75, 79)), ((41, 53, 60, 63), (69, 72, 75, 77))]
SHAPES = [(0, 2, 1, 3), (3, 1, 2, 0), (0, 1, 2, 3), (2, 3, 1, 2), (1, 3, 2, 1), (3, 2, 1, 0)]; BAR = 4.0
for b in range(int(T / BAR)):
    at = b * BAR; low, _ = CH[b % 8]; put(pad(low, BAR + 3.4), at - .4, 0, .2)
seq = []
for d in range(LAST + 1):
    at = START + d; b = int(at // BAR); step = int(at % BAR); up = CH[b % 8][1]; sh = SHAPES[(b * 5 + b // 8) % len(SHAPES)]; m = up[sh[step]] + (12 if b % 16 >= 12 and step in (1, 3) else 0); put(box(m), at, .42 * np.sin(d * .9), .15)
    if step == 0 and b % 2 == 0: put(box(up[0] + 12, 3.6, .6), at + .5, -.3, .055)
    if d and d % 50 == 0: [put(box(up[i % 4] + 12 * (i // 4), 3.4), at + .12 * i, -.4 + i * .16, .1) for i in range(6)]
whoosh = lambda up: air(1.2, 280, 2200, (lambda k: np.sin(np.pi * k ** 1.7) ** 2) if up else (lambda k: np.sin(np.pi * k ** .6) ** 2))
put(whoosh(1), 6.75, 0, .11); put(whoosh(1), 9.6, 0, .05); put(whoosh(0), STOP + 4.0, 0, .06); put(whoosh(0), STOP + 8.45, 0, .09)
[put(box(m, 3.6), .4 + i * .18, -.3 + i * .2, .13) for i, m in enumerate((70, 74, 77, 82))]; [put(box(m, 3.6), STOP + 10.7 + i * .18, .3 - i * .2, .13) for i, m in enumerate((82, 77, 74, 70))]
def room(x): return x + sum(np.roll(x, int(d * SR)) * g for d, g in ((.0297, .24), (.0411, .2), (.0533, .17), (.0719, .13), (.1013, .1), (.1507, .07)))
S = np.stack([room(L), room(R)], 1); S *= .8 / np.abs(S).max(); S = np.tanh(S * 1.35) * .82; sf.write(D + 'sound.wav', S.astype(np.float32), SR, subtype='PCM_16'); print('peak', round(float(np.abs(S).max()), 3), 'rms', round(float((S ** 2).mean() ** .5), 4), 'join', np.abs(S[0] - S[-1]).max())
