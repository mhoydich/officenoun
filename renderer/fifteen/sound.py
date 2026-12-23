"""one person's fifteen seconds of sound: a band, a drum roll, two announcers and some applause."""
import os, sys, math, numpy as np, soundfile as sf
from scipy.signal import resample_poly, butter, sosfilt
SR = 48000; BT = 60 / 128; T = 15.0; N = int(T * SR); hz = lambda m: 440 * 2 ** ((m - 69) / 12); rng = np.random.default_rng(15)
OPEN, SHUT = 3 * BT, 30 * BT                          # when the curtain opens, and when it starts to close
HP = butter(2, 95, 'hp', fs=SR, output='sos')
def tone(f, a, d, kind='sin', k=6.):
    q = np.arange(int(SR * (a + d))) / SR; p = 2 * np.pi * f * q
    w = np.sin(p) if kind == 'sin' else 2 / np.pi * np.arcsin(np.sin(p)) if kind == 'tri' else sum(np.sin(p * h + .3 * h) / h for h in range(1, 8)) * .55
    w = w * np.minimum(q / a, 1) * np.exp(-np.maximum(q - a, 0) / d * k); w[-200:] *= np.linspace(1, 0, 200); return w
def noise(d, lo, hi): return sosfilt(butter(2, (lo, hi), 'bp', fs=SR, output='sos'), rng.uniform(-1, 1, int(SR * d)))
class Mix:
    def __init__(s): s.m = np.zeros((N, 2))
    def put(s, t, x, g=1., pan=0.):
        i = int(t * SR)
        if i < 0: x = x[-i:]; i = 0
        x = x[:max(0, N - i)]; s.m[i:i + len(x), 0] += x * g * math.cos((pan + 1) * math.pi / 4) * 1.2; s.m[i:i + len(x), 1] += x * g * math.sin((pan + 1) * math.pi / 4) * 1.2
CR = noise(2.6, 3200, 13000) * np.exp(-np.arange(int(2.6 * SR)) / SR / .62); SN = noise(.16, 900, 7000) * np.exp(-np.arange(int(.16 * SR)) / SR / .05); HH = noise(.06, 6000, 15000) * np.exp(-np.arange(int(.06 * SR)) / SR / .016)
def _claps(seed, dur=3.0, many=1500):
    r = np.random.default_rng(seed); o = np.zeros((int(dur * SR), 2)); C = [noise(.03, f, f * 2.4) * np.exp(-np.arange(int(.03 * SR)) / SR / .006) for f in (700, 900, 1150, 1400, 1700)]
    for _ in range(many): t = r.random() * (dur - .05); e = min(1, t / .25) * min(1, (dur - t) / 1.3); c = C[r.integers(5)]; i = int(t * SR); p = r.random(); g = e * (.3 + .7 * r.random()); o[i:i + len(c), 0] += c * g * (1 - p * .7); o[i:i + len(c), 1] += c * g * (.3 + p * .7)
    return o / np.abs(o).max()
CLAP = [_claps(s) for s in range(4)]
KEY = (0, 5, -4, 3, -2, 7); CH = [((0, 4, 7, 9), 0), ((9, 12, 16, 19), 9), ((2, 5, 9, 12), 2), ((7, 11, 14, 17), 7), ((0, 4, 7, 9), 0), ((9, 12, 16, 19), 9), ((2, 5, 9, 12), 2), ((0, 4, 7, 12), 0)]
TUNES = [[(4, 76), (5, 79), (5.67, 81), (6, 79), (8, 81), (9, 84), (10, 81), (11.67, 79), (12, 77), (13, 81), (14.67, 77), (16, 79), (17, 83), (18, 86), (20, 84), (21, 79), (22, 76), (24, 81), (25.67, 84), (27, 76), (28, 74), (28.67, 77), (29.33, 81)],
         [(4, 84), (5.67, 79), (6, 76), (7, 79), (8, 81), (10, 76), (11, 81), (12, 86), (13.67, 81), (14, 77), (16, 79), (16.67, 81), (17.33, 83), (18, 86), (20, 88), (21.67, 84), (22, 79), (24, 84), (25, 81), (26, 76), (28, 77), (28.67, 79), (29.33, 83)],
         [(4, 72), (4.67, 76), (5.33, 79), (6, 84), (8, 81), (8.67, 79), (9.33, 76), (10, 81), (12, 77), (13, 74), (14, 81), (16, 83), (17, 79), (18, 77), (19, 79), (20, 76), (21, 79), (22, 84), (24, 88), (25, 84), (26, 81), (28, 86), (29, 83)]]
def band(j):
    m = Mix(); k = KEY[j % 6]; b = lambda q: q * BT; put = m.put
    q = np.arange(int(SR * 1.1)) / SR; put(0, np.sin(2 * np.pi * np.cumsum(62 + 70 * np.exp(-q / .03)) / SR) * np.exp(-q / .3), .62); put(0, SN, .3)
    for i in range(22): put(.42 + i * .0445, SN, .05 + .2 * (i / 22) ** 2, .2)                             # the drum roll
    put(OPEN, CR, .22, -.2); [put(OPEN, tone(hz(60 + k + x), .012, .5, 'saw', 5), .075, (-.4, 0, .4)[i % 3]) for i, x in enumerate((0, 4, 7, 12, 16))]
    for bar in range(8):
        ch, root = CH[bar]
        for i in range(4):
            q_ = bar * 4 + i
            if q_ < 4 or q_ >= 30: continue
            n = root + (0, 7, 12, 7)[i] if bar % 2 == 0 else root + (0, 4, 7, 9)[i]; put(b(q_), tone(hz(36 + k + (n if n < 16 else n - 12)), .008, .4, 'tri', 5), .26)
            put(b(q_), HH, .07, .3); put(b(q_ + .67), HH, .05, .3)
            if i % 2: put(b(q_), SN, .075, -.15); [put(b(q_) , tone(hz(60 + k + x), .004, .22, 'tri', 6), .036, -.4) for x in ch]
            elif bar % 3 == 1: [put(b(q_ + .67), tone(hz(60 + k + x), .004, .2, 'tri', 6), .03, -.4) for x in ch]
    for q_, n in TUNES[j % 3]: put(b(q_), tone(hz(n + k), .003, .7, k=5), .05, .35); put(b(q_), tone(hz(n + k) * 4, .002, .18), .011, .35)
    for t_ in (29.33, 30): [put(b(t_), tone(hz(60 + k + x), .01, .3 if t_ < 30 else .7, 'saw', 5), .06, (-.4, 0, .4)[i % 3]) for i, x in enumerate((0, 4, 7, 12))]
    put(b(30), CR[:int(.9 * SR)] * np.linspace(1, 0, int(.9 * SR)), .12); return m.m
BANDS = {}
def voice(p):
    x, sr = sf.read(p); x = sosfilt(HP, resample_poly(x, 2, 1)); a = x[np.abs(x) > .02]; return np.tanh(x / (np.sqrt((a ** 2).mean()) + 1e-9) * .15 * 1.4) / 1.4
def score(i, parts, steps=(), prints=(), claps=True):
    """i: which slot, parts: [(start, wav)], steps and prints: when feet land and paper moves. returns the mix and how loud each voice is, frame by frame"""
    if i % 18 not in BANDS: BANDS[i % 18] = band(i % 18)
    M = Mix(); M.m += BANDS[i % 18]; V = np.zeros(N)
    for t, p in parts: x = voice(p); a = int(t * SR); x = x[:max(0, N - a)]; V[a:a + len(x)] += x
    for t in steps: M.put(t, noise(.05, 120, 900) * np.linspace(1, 0, int(.05 * SR)) ** 2, .22, -.4)
    for t in prints: M.put(t, tone(1900, .001, .035, 'saw', 4), .03, .5); M.put(t + .04, noise(.05, 2500, 9000), .035, .5)
    e = np.convolve(np.abs(V), np.ones(4800) / 4800, 'same'); d = 1 - .68 * np.clip(e / .05, 0, 1); d = np.convolve(d, np.ones(7200) / 7200, 'same'); y = M.m * d[:, None] * 1.55
    if claps:
        end = max(t + sf.info(p).duration for t, p in parts); c = CLAP[i % 4]; a = int((min(end + .1, SHUT - 1.3)) * SR); c = c[:N - a]; y[a:a + len(c)] += c * .36
        c2 = CLAP[(i + 1) % 4][:int(1.5 * SR)] * np.linspace(1, 0, int(1.5 * SR))[:, None] ** 1.5; a = int((OPEN + .1) * SR); y[a:a + len(c2)] += c2 * .16; a = int((SHUT - .9) * SR); y[a:a + len(c2)] += c2[:N - a] * .2
    y = y + V[:, None]; fade = np.ones(N); f = int(.32 * SR); fade[-f:] = np.linspace(1, 0, f) ** 1.2; y = np.tanh(y * 1.15) / 1.15 * fade[:, None]
    lv = np.sqrt((V[:N // 1600 * 1600].reshape(-1, 1600) ** 2).mean(1)); return y / max(1, np.abs(y).max() / .93), lv
if __name__ == '__main__':
    C = '/tmp/fifteen/say'; y, lv = score(3, [(.3, f'{C}/3-a.wav'), (1.95, f'{C}/3-b.wav'), (3.6, f'{C}/3-c.wav')], [1.9, 2.4, 2.8], [4, 4.3, 4.6]); sf.write('/tmp/fifteen/test.wav', y, SR); print(np.abs(y).max(), np.sqrt((y ** 2).mean()), lv.max())
