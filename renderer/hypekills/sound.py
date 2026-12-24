"""the sound of the hype kills commercial: a downtown train, a beat, a balloon, a pigeon.   python3 sound.py out.wav"""
import sys, math; sys.path[:0] = ['/tmp/live/renderer/train', '/tmp/live/renderer/hypekills']
import numpy as np, scipy.signal as sg, soundfile as sf
from noise import string, wood, box, keys, bell, hiss, Y, R, hz
SR, T = 48000, 180; f32 = np.float32; bp = lambda y, a, b, n=2: sg.lfilter(*sg.butter(n, [a, b], 'band', fs=SR), y); nz = lambda s: R.normal(0, 1, int(s * SR)); tm = lambda s: np.arange(int(s * SR)) / SR
SAYT = [12.2, 15.6, 20.6, 24.2, 26.4, 30, 33, 35.6, 39.4, 43, 47.2, 49.8, 53.2, 58.4, 63.4, 65.6, 69.6, 72.6, 74.8, 85.6, 88.4, 92.6, 96.4, 100, 103.2, 107.4, 111.6, 132.4, 135.2, 146.4, 149.2, 152, 154.8, 158.8, 161.2, 162.8, 165, 167]; WHO = 'PMLTLLPLLLTLTMPMLPLTLPMPLTLTQMLPTPQPQP'
GROW = [(19.4, 46), (27, 60), (36.6, 80), (40.4, 100), (44.4, 122), (50.6, 148), (60.4, 172), (66.6, 198), (70.6, 226), (76, 258), (89.6, 312), (104.6, 374), (112.8, 446)]; POP = 140.2
B = Y.Bus(T); n = T * SR; t = np.arange(n) / SR
ease = lambda u: (lambda q: q * q * (3 - 2 * q))(max(0., min(1., u)))
def speed(t): return 1. if t < 72 else 1 - ease((t - 72) / 7) if t < 80 else 0. if t < 111 else .55 * ease((t - 111) / 3) * (1 - ease((t - 114) / 6.5)) if t < 121 else 0. if t < 156 else ease((t - 156) / 9)          # as in ad.py
v = np.interp(t, np.arange(T * 10) / 10, [speed(i / 10) for i in range(T * 10)])
lo = sg.lfilter(*sg.butter(2, 170, fs=SR), sg.lfilter([1], [1, -.985], nz(T))); lo /= lo.std(); mid = bp(nz(T), 300, 1100); mid /= mid.std(); inside = np.clip((t - 5.2) / 1, .35, 1) * np.where(t > 170, np.clip((171.5 - t) / 1.5, .15, 1), 1); quiet = 1 - .75 * ((t > 121.4) & (t < 156))
B.a += ((lo * (.005 + .024 * v) + mid * .006 * v) * inside * quiet)[:, None].astype(f32)
b = lo[:6 * SR] * np.linspace(0, 1, 6 * SR) ** 2 * .05; B.put(0, b.astype(f32), 1.)                       # it comes in over the wall
k = int(.09 * SR); e = np.exp(-np.arange(k) / SR / .015); cl = bp(nz(.09), 200, 1700) * e; cl = (cl / np.abs(cl).max() + .7 * np.sin(6.2832 * 78 * np.arange(k) / SR) * np.exp(-np.arange(k) / SR / .03)).astype(f32); P = np.cumsum(v) / SR; x = 5.8
while x < P[-1] - 1:
    for d, g in ((0, 1), (.12, .75), (.5, .5), (.62, .4)):
        i = np.searchsorted(P, x + d); B.put(i / SR, cl, .05 * g * max(.1, v[min(n - 1, i)]), -.3 + .6 * (d > .4))
    x += 1.45
for a, m in ((5.9, 79), (6.35, 74), (78.8, 79), (79.25, 74), (115.8, 79), (116.25, 74), (121.2, 76), (121.6, 72), (122.1, 76), (122.5, 72), (155.6, 76), (156, 72)): B.put(a, box(m, .5), .10, .2)      # chimes, our own
for a in (18.6, 121.3, 155.4): B.put(a, hiss(1.1), .06, -.5)
bt = 60 / 90; sw = .16                                                                                   # the beat
q = tm(.42); kick = (np.sin(6.2832 * (46 * q + 70 * .035 * (1 - np.exp(-q / .035)))) * np.exp(-q / .16) + .3 * np.exp(-q / .004) * R.normal(0, 1, len(q))).astype(f32)
q = tm(.3); sn = bp(nz(.3), 900, 7000); snare = (sn / np.abs(sn).max() * np.exp(-q / .075) + .55 * np.sin(6.2832 * 196 * q) * np.exp(-q / .05)).astype(f32); q = tm(.07); hat = (sg.lfilter(*sg.butter(2, 7000, 'high', fs=SR), nz(.07)) * np.exp(-q / .018)).astype(f32)
def bass(m, s): q = tm(s); f = hz(m); y = np.sin(6.2832 * f * q) + .35 * np.sin(12.566 * f * q) + .12 * np.sin(18.85 * f * q); return (np.tanh(1.6 * y) * .6 * np.minimum(1, q / .006) * np.minimum(1, (s - q) / .03) * np.exp(-q / 1.2)).astype(f32)
CH = [((52, 59, 62, 66, 67), 28), ((52, 59, 62, 66, 67), 28), ((57, 60, 64, 67, 71), 33), ((55, 59, 62, 66, 69), 31)]
def groove(t0, t1, vol, bassy=True, chords=True, drums=True, hats=1.):
    i = 0
    while t0 + i * bt * 4 < t1 - .1:
        s = t0 + i * bt * 4; ch, root = CH[i % 4]
        def P_(o, x, g, pan=0): s + o * bt < t1 and B.put(s + o * bt, x, g * vol, pan)
        if drums:
            for o, g in ((0, 1), (1.5 + sw / 2, .7), (2.5, .85)) if i % 2 == 0 else ((0, 1), (.75, .55), (2.5, .85), (3.5 + sw / 2, .5)): P_(o, kick, .55 * g)
            for o in (1, 3): P_(o, snare, .30)
            for h in range(8): P_(h / 2 + (sw if h % 2 else 0), hat, (.085 if h % 2 else .12) * hats, .35)
        if bassy:
            for o, m, L in ((0, root, .8), (1.5 + sw / 2, root, .35), (2.5, root + 7 if i % 2 else root + 12, .4), (3.25, root + 3, .4)): P_(o, bass(m + 12, L * bt * 1.3), .34)
        if chords:
            for o, g in ((0, 1), (2.5 + sw / 2, .6)): [P_(o + j * .02, keys(m), .07 * g, -.3 + .15 * j) for j, m in enumerate(ch)]
        i += 1
groove(7.4, 79, .8); groove(85.4, 116, .62, chords=False); groove(158.2, 169.6, .72); groove(170.2, 178.2, 1.); [B.put(178.23, keys(m, 2.), .08, -.3 + .15 * j) for j, m in enumerate((52, 59, 62, 66, 71))]; B.put(178.23, kick, .5); B.put(178.23, bass(40, 1.5), .3)
lead = [84, 88, 91, 96, 91, 88, 86, 91]; x = 40.5; i = 0                                                 # the music hype brings with it: shiny, and more of it all the time
while x < 121: g = min(1, (x - 40) / 70) * (.4 if 79 < x < 85.4 else 1); m = lead[i % 8] + (0 if (i // 16) % 2 == 0 else -4); q = tm(.16); f = hz(m); B.put(x, (np.sign(np.sin(6.2832 * f * q)) * .5 * np.exp(-q / .06) * np.minimum(1, q / .003)).astype(f32), .055 * g, .6 * math.sin(i)); i += 1; x += bt / 4
q = tm(9); r = bp(nz(9), 600, 6000) * (q / 9) ** 2.4; B.put(112.2, (r / np.abs(r).max()).astype(f32), .16)                                      # up, up, up
for i, (a, z) in enumerate(GROW):                                                                         # breath, and rubber
    if i == 0: continue
    q = tm(.62); f0 = 520 - 26 * i; ph = np.cumsum(f0 * (1 + .5 * q / .62) * (1 + .03 * np.sin(6.2832 * 31 * q))) / SR * 6.2832; y = (sg.sawtooth(ph) * .35 + np.sin(ph)) * np.sin(np.pi * q / .62) ** .7 * (.6 + .4 * np.sin(6.2832 * 23 * q)); B.put(a, y.astype(f32), .035 + .004 * i, .1); br = bp(nz(.62), 1200, 5200) * np.sin(np.pi * q / .62); B.put(a, (br / np.abs(br).max()).astype(f32), .07 + .006 * i, 0)
for a in (91.2, 98.6, 106.3, 118.4, 126.8, 130.6, 137.4): q = tm(.5); ph = np.cumsum(150 + 60 * np.sin(6.2832 * 3 * q) + 40 * R.normal(0, 1, len(q)).cumsum() / 160) / SR * 6.2832; B.put(a, (sg.sawtooth(ph) * np.sin(np.pi * q / .5) ** 2 * .5).astype(f32), .035, -.2)
step = lambda g=1.: (bp(nz(.03), 1800, 6500) * np.exp(-tm(.03) / .006) * .22 * g).astype(f32); x = 122.9                                          # the pigeon
while x < 131.4: B.put(x, step(), .6, -.8 + (x - 122.9) / 14); x += .333
def coo(a, g): q = tm(.9); ph = np.cumsum(330 + 40 * np.sin(np.pi * q / .9) - 50 * q) / SR * 6.2832; B.put(a, (np.sin(ph) * (.6 + .4 * np.sin(6.2832 * 21 * q)) * np.sin(np.pi * q / .9) ** 1.5).astype(f32), g, -.4)
coo(131.7, .13); coo(137.7, .10); B.put(139.15, wood(84, .03), .10, -.2); B.put(POP - .1, wood(88, .03), .14, -.1)
q = tm(.9); y = R.normal(0, 1, len(q)) * np.exp(-q / .035) + 1.2 * np.sin(6.2832 * (60 * q + 6 * (1 - np.exp(-q / .03)))) * np.exp(-q / .12) + .25 * bp(nz(.9), 400, 3000) * np.exp(-q / .22); B.put(POP, (y / np.abs(y).max()).astype(f32), .95)
q = tm(3.4); y = np.sin(6.2832 * 3900 * q) * np.exp(-q / 1.3) * np.minimum(1, q / .2); B.put(POP + .25, y.astype(f32), .010)                         # ears
for i in range(7): B.put(POP + .7 + i * .55, hiss(.35, 900, 3400, .08), .016, .4 * math.sin(i))
B.put(POP + 5.1, hiss(.2, 300, 1500, .004), .05, .3); coo(143.6, .10); coo(156.4, .08); coo(173.2, .10); coo(176.4, .08); x = 146.6
while x < 156: B.put(x, step(.8), .5, -.2 + (x - 146) / 14); x += .333
x = 170.6
while x < 178: B.put(x, step(.8), .5, -.8 + (x - 170) / 5); x += .286
for i, a in enumerate(SAYT): m = dict(L=60, T=55, P=72, M=77, Q=64)[WHO[i]]; B.put(a, wood(m, .09), .07, dict(L=0, T=-.3, P=.7, M=.4, Q=-.6)[WHO[i]]); B.put(a + .12, wood(m + (2, -3, 4)[i % 3], .09), .06, 0)
y = Y.to_level(sg.sosfilt(sg.butter(2, 26, 'high', fs=SR, output='sos'), B.a, axis=0).astype(f32), -18.); y[int(179.3 * SR):] *= np.linspace(1, 0, n - int(179.3 * SR))[:, None]; y[:480] *= np.linspace(0, 1, 480)[:, None]; sf.write(sys.argv[1], y, SR, subtype='PCM_16'); print('sound', len(y) / SR, 's peak', round(float(np.abs(y).max()), 3), ' '.join(f'{20 * np.log10(np.sqrt((y[i * SR * 10:(i + 1) * SR * 10] ** 2).mean()) + 1e-9):.0f}' for i in range(18)))
