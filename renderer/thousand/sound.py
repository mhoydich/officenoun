"""a thousand keyboards, and then fewer.   python3 sound.py out.wav   every light that's on types; when it goes out you hear the switch"""
import sys, os
import numpy as np, scipy.signal as sg, soundfile as sf
sys.argv, argv = ['film.py', 'none'], sys.argv
import film as F
SR = 48000; n = int(F.DUR * SR); R = np.random.default_rng(909); T = F.T; hz = lambda m: 440 * 2 ** ((m - 69) / 12)
bp = lambda x, a, b, k=2: sg.lfilter(*sg.butter(k, [a, b], 'band', fs=SR), x)
def key(seed):                                                                         # one key going down and coming up
    q = np.random.default_rng(seed); L = int(.075 * SR); t = np.arange(L) / SR; f = q.uniform(1500, 3800)
    down = bp(q.normal(0, 1, L), f * .7, min(f * 1.5, 9000)) * np.exp(-t / .0045); body = np.sin(6.2832 * q.uniform(180, 320) * t) * np.exp(-t / .012) * .5
    d = int(q.uniform(.035, .055) * SR); up = np.zeros(L); up[d:] = (bp(q.normal(0, 1, L), 2600, 6500) * np.exp(-t / .003))[:L - d] * .4
    y = down / np.abs(down).max() + body + up / max(1e-9, np.abs(up).max()) * .3; return y / np.abs(y).max()
def switch(seed):
    q = np.random.default_rng(seed); L = int(.12 * SR); t = np.arange(L) / SR; a = bp(q.normal(0, 1, L), 700, 3400) * np.exp(-t / .006); a /= np.abs(a).max(); b = np.zeros(L); d = int(.011 * SR); b[d:] = a[:L - d] * .7
    return a * .8 + b + np.sin(6.2832 * q.uniform(140, 210) * t) * np.exp(-t / .018) * .7
KV, SV = 40, 10; keys = [key(i) for i in range(KV)]; sw = [switch(100 + i) for i in range(SV)]
imp = {('k', v): np.zeros((n, 2), np.float32) for v in range(KV)}; imp |= {('s', v): np.zeros((n, 2), np.float32) for v in range(SV)}
on = np.zeros(n + 1, np.float32); end = np.minimum(F.off, T['two'] + .2)
for i, (c, r) in enumerate(F.cells):
    pan = (c / 29 - .5) * 1.5; l, g = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4); e = float(end[i]); on[0] += 1; on[min(n, int(e * SR))] -= 1; t = R.uniform(0, .5); rate = 1.25 if i not in F.TWO else 3.2
    while t < e:                                                                       # words, then a think
        for _ in range(R.integers(2, 8)):
            if t >= e: break
            k = int(t * SR); a = R.uniform(.45, 1); v = R.integers(KV); imp['k', v][k] += (a * l, a * g); t += R.uniform(.07, .2) if rate < 2 else R.uniform(.09, .24)
        t += R.exponential(4.2 / rate) if rate < 2 else R.uniform(.25, .7)
    if F.off[i] < 1e8: k = int(F.off[i] * SR); v = R.integers(SV); imp['s', v][k] += (l, g)
on = np.cumsum(on[:-1]); lev = sg.lfilter([1 - np.exp(-1 / (SR * .25))], [1, -np.exp(-1 / (SR * .25))], on); lev[:int(.6 * SR)] = np.maximum(lev[:int(.6 * SR)], 1000)
def conv(kind, bank): return sum(np.stack([sg.oaconvolve(imp[kind, v][:, c], bank[v])[:n] for c in (0, 1)], 1) for v in range(len(bank)))
K, S = conv('k', keys), conv('s', sw)
near = 1 / (2.6 + np.sqrt(np.maximum(lev, 1)) * .62); walk = np.interp(np.arange(n) / SR, [0, T['five'] + .8, T['five'] + 3.8, T['two'], T['two'] + .5], [1, 1, 1.7, 1.7, 0])
y = K * (near * walk * .62)[:, None] + S * (.30 / (1 + np.sqrt(np.maximum(lev, 1)) * .1))[:, None]
# the room: air, lamps, and it getting bigger as it empties
t = np.arange(n) / SR; q = np.sqrt(lev / 1000); air = bp(R.normal(0, 1, n), 90, 700); air /= air.std(); lamps = sum(np.sin(6.2832 * 120 * k * t + k) / k for k in (1, 2, 3, 5)); fade = np.interp(t, [0, .3, T['two'] + .4, F.DUR - .2, F.DUR], [0, 1, 1, .4, 0])
y += ((air * (.006 + .008 * q) + lamps * .0035 * q) * fade)[:, None]
ir = R.normal(0, 1, (int(1.7 * SR), 2)) * np.exp(-np.arange(int(1.7 * SR)) / SR / .42)[:, None]; ir = bp(ir.T, 250, 5200).T; ir /= np.sqrt((ir ** 2).sum(0)); wet = np.stack([sg.oaconvolve(y[:, c], ir[:, c])[:n] for c in (0, 1)], 1); y = y + wet * (.10 + .34 * (1 - q))[:, None]
def put(at, x, g, p=0.): i = int(at * SR); m = min(len(x), n - i); y[i:i + m, 0] += x[:m] * g * np.cos((p + 1) * np.pi / 4); y[i:i + m, 1] += x[:m] * g * np.sin((p + 1) * np.pi / 4)
def bell(m, d=2.6): t = np.arange(int(d * SR)) / SR; f = hz(m); return sum(g * np.exp(-t / k) * np.sin(6.2832 * f * r * t) for r, g, k in ((1, 1, .9), (2.01, .45, .55), (2.76, .3, .3), (5.4, .12, .12))) * np.minimum(1, t / .002)
def soft(m, d=2.4): t = np.arange(int(d * SR)) / SR; f = hz(m); return (np.sin(6.2832 * f * t) + .22 * np.sin(6.2832 * f * 4 * t) * np.exp(-t / .05)) * np.exp(-t / .6) * np.minimum(1, t / .003)
def tick(hi): t = np.arange(int(.05 * SR)) / SR; return np.sin(6.2832 * (2300 if hi else 1800) * t) * np.exp(-t / .004)
put(.35, bell(69), .10); [put(k + .02, tick(k % 2), .05, .1) for k in range(1, int(T['title']) + 1)]; put(T['day'] - .3, bell(57, 4), .11)
for at, m, g in ((1.5, 65, .10), (1.9, 69, .09), (2.3, 72, .10), (3.1, 77, .08)): put(T['five'] + at, soft(m), g, (m - 70) / 14)
for at, m, g in ((.35, 72, .09), (.75, 69, .08), (1.15, 65, .10), (1.95, 60, .08)): put(T['two'] + at, soft(m, 3), g, (m - 66) / 14)
y = sg.sosfilt(sg.butter(2, 45, 'high', fs=SR, output='sos'), y, axis=0); y = np.tanh(y * 2.1 / np.percentile(np.abs(y), 99.8) * .42) ; y *= .84 / np.abs(y).max(); sf.write(argv[1], y.astype(np.float32), SR)
for a, b in ((0, 4), (4.5, 8), (12, 16), (17, 22), (22, 26), (27, 31), (31.5, 35)): z = y[int(a * SR):int(b * SR)]; print(a, b, round(20 * np.log10(np.sqrt((z ** 2).mean())), 1), 'dB')
