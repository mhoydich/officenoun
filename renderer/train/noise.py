"""the train's sound: rails, doors, a bell when the sun goes, and one small tune for each place. every note is made here.   python3 noise.py CITY out.wav"""
import sys, os, math, importlib.util
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, scipy.signal as sg, soundfile as sf
from clock import Clock, T, FPS
import cities
sp = importlib.util.spec_from_file_location('y27sound', '/tmp/live/renderer/y27/sound.py'); Y = importlib.util.module_from_spec(sp); sp.loader.exec_module(Y); SR = 48000; f32 = np.float32
hz = lambda m: 440 * 2 ** ((m - 69) / 12); R = np.random.default_rng(1224); memo = {}
def keep(fn):
    def g(*a):
        k = (fn.__name__,) + a
        if k not in memo: memo[k] = fn(*a).astype(f32)
        return memo[k]
    return g
tail = lambda n, k=900: np.minimum(1, (n - np.arange(n)) / k)
@keep
def string(m, sec=2.6, bright=.55, ring=.9965):                                       # a plucked string
    f = hz(m); N = SR / f - .5; Ni = int(N); n = int(sec * SR); x = np.zeros(n); b = np.random.default_rng(int(m * 10)).uniform(-1, 1, Ni); b = sg.lfilter([bright], [1, bright - 1], b); x[:Ni] = b - b.mean()
    a = np.zeros(Ni + 2); a[0] = 1; fr = N - Ni; g = ring ** (220 / f) if f < 220 else ring; a[Ni] = -g * (1 - .5 - fr * .5 + 0); a[Ni + 1] = -g * (.5 + fr * .5); y = sg.lfilter([1], a, x); return y / (np.abs(y).max() + 1e-9) * tail(n, 4000)
@keep
def wood(m, decay=.32):
    n = int(SR * 1.6); t = np.arange(n) / SR; f = hz(m); return np.exp(-t / decay) * (np.sin(6.2832 * f * t) + .3 * np.sin(6.2832 * f * 3.93 * t) * np.exp(-t / .05) + .08 * np.sin(6.2832 * f * 9.5 * t) * np.exp(-t / .012)) * np.minimum(1, t / .002) * tail(n)
@keep
def box(m, decay=1.1):                                                                 # a music box, and most station chimes
    n = int(SR * 3.4); t = np.arange(n) / SR; f = hz(m); return np.exp(-t / decay) * (np.sin(6.2832 * f * t) + .22 * np.sin(6.2832 * f * 2.76 * t) * np.exp(-t / .3) + .1 * np.sin(6.2832 * f * 5.4 * t) * np.exp(-t / .09)) * np.minimum(1, t / .003) * tail(n)
@keep
def keys(m, sec=2.8):                                                                  # an old electric piano
    n = int(SR * sec); t = np.arange(n) / SR; f = hz(m); return np.sin(6.2832 * f * t + 1.5 * np.exp(-t / .5) * np.sin(6.2832 * f * t) + .5 * np.exp(-t / .09) * np.sin(6.2832 * f * 14 * t)) * np.exp(-t / 1.1) * np.minimum(1, t / .004) * tail(n, 3000) * (1 + .12 * np.sin(6.2832 * 4.6 * t))
def slide(notes, kind='blown', vib=5.2, amp=1.):                                       # one breath, or one bow, gliding from note to note. notes: (midi, seconds)
    n = int(sum(d for _, d in notes) * SR); p = np.zeros(n); e = np.ones(n); i = 0
    for m, d in notes: k = int(d * SR); p[i:i + k] = m; e[i:i + k] = (.55 + .45 * np.minimum(1, np.arange(k) / (SR * .12))) * np.minimum(1, (k - np.arange(k)) / (SR * .09) + .35); i += k
    q = sg.lfilter([1 - np.exp(-1 / (SR * .035))], [1, -np.exp(-1 / (SR * .035))], p - p[0]) + p[0]; t = np.arange(n) / SR; dep = np.minimum(1, t / 1.2); q += .16 * dep * np.sin(6.2832 * vib * t); ph = np.cumsum(hz(q)) / SR * 6.2832
    if kind == 'blown': y = np.sin(ph) + .24 * np.sin(2 * ph) + .07 * np.sin(3 * ph) + .11 * sg.lfilter(*sg.butter(2, [900, 4200], 'band', fs=SR), R.normal(0, 1, n))
    elif kind == 'one': y = np.sin(ph) + .34 * np.sin(2 * ph) + .2 * np.sin(3 * ph) * np.exp(-t / 2.5)
    else: y = sum(np.sin(k * ph) / k ** 1.25 * (1 + .8 * math.exp(-((k - 4) / 1.7) ** 2)) for k in range(1, 12)) * .75
    return (y * e * np.minimum(1, t / .09) * tail(n, int(SR * .4)) * amp).astype(f32)
def pad(ms, sec):
    n = int(sec * SR); t = np.arange(n) / SR; y = sum(np.sin(6.2832 * hz(m) * (1 + d) * t + k) * (1 if j == 0 else .7) for k, m in enumerate(ms) for j, d in enumerate((0, .0021, -.0017))); return (y / len(ms) * np.minimum(1, t / (sec * .35)) * np.minimum(1, (sec - t) / (sec * .4))).astype(f32)
def bell(f=98., sec=11., bright=1.):
    n = int(sec * SR); t = np.arange(n) / SR; y = sum(g * np.exp(-t / d) * np.sin(6.2832 * f * r * t + r) for r, g, d in ((.5, .5, 7), (1, 1, 5), (1.004, .6, 5), (1.19, .45 * bright, 3), (1.5, .35 * bright, 2.2), (2.0, .5 * bright, 1.8), (2.74, .3 * bright, 1), (3.76, .18 * bright, .5), (5.2, .1 * bright, .25))); return (y * np.minimum(1, t / .004) * tail(n, SR)).astype(f32)
def hiss(sec, lo=1800, hi=9000, a=.02):
    n = int(sec * SR); t = np.arange(n) / SR; return (sg.lfilter(*sg.butter(2, [lo, hi], 'band', fs=SR), R.normal(0, 1, n)) * np.minimum(1, t / a) * np.exp(-t / (sec * .35)) * tail(n)).astype(f32)
def make(K):
    c = Clock(K); C = c.C; M = C['music']; B = Y.Bus(T); n = T * SR; tt = np.arange(T * FPS) / FPS; v = np.interp(np.arange(n) / SR, tt, [c.speed(x) for x in tt]).astype(f32)
    w = R.normal(0, 1, n); lo = sg.lfilter(*sg.butter(2, 150, fs=SR), sg.lfilter([1], [1, -.985], w)); lo = lo / lo.std(); mid = sg.lfilter(*sg.butter(2, [260, 900], 'band', fs=SR), w); mid = mid / mid.std(); t = np.arange(n) / SR; tun = np.maximum(np.clip((4.6 - t) / 1.4, 0, 1), np.clip((t - 352.6) / 1.4, 0, 1))
    B.a += ((lo * (.004 + .020 * v) * (1 + 1.5 * tun) + mid * .0042 * v * (1 + 2.6 * tun)) * (1 + .12 * np.sin(t * .9)))[:, None].astype(f32)          # the rails
    k = int(.09 * SR); e = np.exp(-np.arange(k) / SR / .016); cl = sg.lfilter(*sg.butter(2, [180, 1500], 'band', fs=SR), R.normal(0, 1, k)) * e; cl = (cl / np.abs(cl).max() + .8 * np.sin(6.2832 * 74 * np.arange(k) / SR) * np.exp(-np.arange(k) / SR / .03)).astype(f32); x = .3
    while x < c.P[-1] - .8:                                                               # ta-tan, ta-tan
        for d, g in ((0, 1), (.135, .8), (.62, .55), (.755, .45)):
            tm = c.when(x + d); s_ = max(.12, c.speed(tm)); B.put(tm, cl, .046 * g * s_ ** .7 * (1.5 if tm < 4 or tm > 353 else 1), -.25 + .5 * (d > .5))
        x += 1.62
    inst = {'koto': lambda m, L: string(m, 2.8, .7, .9968), 'guitar': lambda m, L: string(m, 2.4, .4, .9955), 'box': lambda m, L: box(m), 'keys': lambda m, L: keys(m), 'wood': lambda m, L: wood(m, .4)}
    def tune(t0, t1, vol, voice=None, acc=True, stretch=1.):                              # the melody, round and round, until it is time to stop
        bt = M['beat'] * stretch; x = t0; i = 0; bar = M.get('bar', 4); bx = t0; j = 0; vo = inst[voice or M['voice']]
        while x < t1 - 1:
            m, d = M['tune'][i % len(M['tune'])]
            if m: B.put(x + R.uniform(0, .012), vo(m, d * bt), vol * R.uniform(.85, 1), .18 * math.sin(i)); M.get('echo') and B.put(x + bt * .75, vo(m, 1), vol * .25, -.5)
            x += d * bt; i += 1
        while acc and bx < t1 - 1:
            ch = M['chords'][j % len(M['chords'])]
            for q in range(bar): B.put(bx + q * bt, inst[M.get('low', 'guitar')](ch[(0, 1, 2, 1)[q % 4] % len(ch)], 1), vol * (.62 if q == 0 else .4), -.3 + .2 * q)
            B.put(bx, pad([m + 12 for m in ch], bar * bt * 1.3), vol * .16); bx += bar * bt; j += 1
    vol = M.get('vol', .17); po = C.get('poem'); p0 = po['at'] if po else None
    if c.STOP:
        tune(6.5, c.STOP - 2, vol)
        B.put(c.STOP + 1.2, hiss(1.1), .05); B.put(c.GO - 4.2, hiss(1.0), .05)            # doors
        for r in range(3): [B.put(c.STOP + 2.6 + r * 1.5 + d, box(m, .7), .075, .3) for m, d in M['door']]
        x = c.GO - 13.5
        for m, d in M['leave']: m and B.put(x, box(m, .8), .085, -.15); x += d
        def still(x, end):                                                                 # while it's standing still: a note now and then, over something warm
            i = 0; j = 0; y = x
            while x < end: m = M['tune'][(i * 5) % len(M['tune'])][0]; m and B.put(x, inst[M['voice']](m, 1), vol * .95, .3 * math.sin(i * 2)); m and i % 3 == 0 and B.put(x + .02, inst[M['voice']](m - 12, 1), vol * .5, -.2); x += R.choice([1, 1.5, 2, 2.5]) * M['beat'] * 1.4; i += 1
            while y < end: ch = M['chords'][j % len(M['chords'])]; B.put(y, pad([m + 12 for m in ch], 13), .045); y += 9; j += 1
        still(c.STOP + 9, (p0 or c.GO - 14) - 2)
        if po and p0 + 52 < c.GO - 17: still(p0 + 51, c.GO - 14)
        z = c.AD[0] if c.AD[0] > c.GO else 349
        if z - c.GO > 14: tune(c.GO + 5, z - 1, vol)
        if c.AD[1] < c.STOP: tune(c.AD[1] + 1, c.STOP - 2, vol)
        if c.AD[0] > c.GO: tune(c.AD[1] + 4, 349, vol * .9, stretch=1.12)
    else:
        cuts = sorted([x for x in (c.AD, c.MAP) if x[0] > 0]); a = 6.5
        for q in cuts + [(350, 350)]: tune(a, q[0] - 1.5, vol); a = q[1] + 1.5
        if c.MAP[0] > 0: tune(c.MAP[0], c.MAP[1], vol * .8, 'box', True, .92)
    if po:                                                                                # the poem gets one voice
        B.put(p0 - .5, slide([(m, d) for m, d in M['song']], M.get('songvoice', 'blown')), .062, .1)
        [B.put(p0 - .5 + i * 11, pad([m + 12 for m in ch], 14), .05) for i, ch in enumerate(M['chords'][:5])]
    if c.SET: B.put(c.SET, bell(*M.get('bell', (98., 11.))), M.get('bellvol', .10))
    for i, (at, who, *_) in enumerate(C['lines']): m = (60, 65, 72, 77)[who]; B.put(at, wood(m, .09), .045, -.5 + .33 * who); B.put(at + .13, wood(m + (2, -3, 4)[i % 3], .09), .04, -.5 + .33 * who)
    a0 = c.AD[0]; J = [(72, 1), (76, 1), (79, 2), (76, 1), (74, 1), (72, 2), (69, 1), (72, 1), (74, 2), (76, 1), (74, 1), (67, 2)]; x = a0 + .3; i = 0       # and the frog has a jingle
    while x < a0 + 32: m, d = J[i % 12]; B.put(x, wood(m, .3), .13, .2); B.put(x, string(m - 12, 1.2, .5, .993), .07, -.3); x += d * .5; i += 1
    for q in range(62): B.put(a0 + .3 + q * .5, hiss(.07, 5000, 12000, .002), .012 if q % 2 else .02, .5); q % 4 == 0 and B.put(a0 + .3 + q * .5, string((48, 45, 41, 43)[q // 4 % 4], 1.6, .4, .994), .13, -.1)
    for q, m in enumerate((79, 76, 84)): B.put(a0 + 33 + q * .28, box(m, .9), .11, 0)
    for q in range(4): u = np.arange(4 * SR) / SR; br = sg.lfilter(*sg.butter(2, [400, 1600], 'band', fs=SR), R.normal(0, 1, 4 * SR)) * np.sin(np.pi * u / 4) ** 2; B.put(a0 + 1 + q * 8, br.astype(f32), .02); B.put(a0 + 5 + q * 8, br[::-1].astype(f32), .012)
    y = B.a; ir = np.zeros(int(1.5 * SR), f32); k = np.arange(len(ir)) / SR; wet = np.stack([sg.fftconvolve(y[:, ch], (np.random.default_rng(ch).normal(0, 1, len(ir)) * np.exp(-k / .32) * (k > .012)).astype(f32), 'full')[:n] for ch in (0, 1)], 1); wet *= .16 * y.std() / (wet.std() + 1e-9)
    return Y.to_level(sg.sosfilt(sg.butter(2, 28, 'high', fs=SR, output='sos'), y + wet, axis=0).astype(f32))
if __name__ == '__main__': y = make(sys.argv[1]); sf.write(sys.argv[2], y, SR, subtype='PCM_16'); print(sys.argv[1], 'sound', round(len(y) / SR, 2), 's, peak', round(float(np.abs(y).max()), 3))
