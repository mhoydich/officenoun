"""the theme, the rooms, and everybody's voice.   python3 sound.py"""
import os, sys, math, wave, subprocess, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE]
from show import SPAN, SEGS, DONE, LINES, path, T, BAND, BLEAD, CLIP
SR = 48000; n = T * SR; rng = np.random.default_rng(7); M = [np.zeros(n), np.zeros(n)]; V = np.zeros(n); hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def put(t, x, g=1., pan=0., to=M):
    i = int(t * SR); x = x[:max(0, n - i)]; 
    if i < 0 or not len(x): return
    to[0][i:i + len(x)] += x * g * math.cos((pan + 1) * math.pi / 4); to[1][i:i + len(x)] += x * g * math.sin((pan + 1) * math.pi / 4)
def tone(f, a, d, kind='sin', k=6.):
    t = np.arange(int(SR * (a + d))) / SR; w = np.sin(2 * np.pi * f * t)
    if kind == 'tri': w = 2 / np.pi * np.arcsin(w)
    if kind == 'saw': w = sum(np.sin(2 * np.pi * f * q * t) / q for q in range(1, 9)) * .6
    w = w * np.minimum(t / a, 1) * np.exp(-np.maximum(t - a, 0) / d * k); w[-200:] *= np.linspace(1, 0, 200); return w
tick = lambda t, g=.05, f=2400, p=0: put(t, tone(f, .0006, .025, k=9), g, p)
def bass(t, m, g=.26, d=.32): put(t, tone(hz(m), .005, d, 'tri'), g); put(t, tone(hz(m), .004, d * .6), g * .6)
def brass(t, ms, d=.42, g=.075):
    for i, m in enumerate(ms): put(t, tone(hz(m), .018, d, 'saw', 4.2), g, (-.45, .45, -.15, .15)[i % 4]); put(t, tone(hz(m) * 1.004, .022, d, 'saw', 4.2), g * .7, (.45, -.45, .15, -.15)[i % 4])
def bell(t, m, g=.07, d=1.6, p=0): put(t, tone(hz(m), .003, d), g, p); put(t, tone(hz(m) * 2.76, .002, d * .4), g * .27, p)
def pad(t, ms, d, g=.018):
    x = np.arange(int(SR * d)) / SR; e = np.clip(x / .9, 0, 1) * np.clip((d - x) / 1.1, 0, 1)
    for i, m in enumerate(ms): f = hz(m); put(t, (np.sin(2 * np.pi * f * x + i) + np.sin(2 * np.pi * f * 1.004 * x + i * 2)) * e, g, (-.6, .6, -.2, .3)[i % 4])
def hiss(t, d, w, g, pan=0., shape=None): x = rng.uniform(-1, 1, int(SR * d)); x = np.convolve(x, np.ones(w) / w, 'same') * math.sqrt(w); e = np.sin(np.linspace(0, np.pi, len(x))) ** 2 if shape is None else shape(np.linspace(0, 1, len(x))); put(t, x * e, g, pan)
def kick(t, g=.3): x = np.arange(int(SR * .22)) / SR; put(t, np.sin(2 * np.pi * np.cumsum(46 + 80 * np.exp(-x / .03)) / SR) * np.exp(-x / .055), g)
# the theme: a wire machine, then five notes
def theme(t0, full=True):
    b = .25  # sixteenths at 60, so eighths at 120
    for i in range(int((7.4 if full else 5.4) / (b / 2))): tick(t0 + .2 + i * b / 2, .035 + .03 * (i % 4 == 0) + .02 * (rng.random() > .6), 2100 + 500 * (i % 3), .4 * (-1) ** i)
    for k, (at, ms) in enumerate(((.5, (62, 69, 74)), (1.0, (62, 69, 74)), (1.25, (65, 72, 77)), (1.75, (67, 74, 79)), (2.25, (69, 76, 81)), (3.0, (62, 69, 74, 78)))): brass(t0 + at, ms, .3 if k < 5 else 1.5, .085)
    for k, (at, ms) in enumerate(((4.5, (62, 69, 74)), (4.75, (65, 72, 77)), (5.25, (67, 74, 79)), (5.75, (62, 69, 74, 81)))): brass(t0 + at, ms, .28 if k < 3 else 1.7, .08)
    for i, m in enumerate((38, 38, 41, 43, 45, 38, 38, 38, 38, 41, 43, 38)): bass(t0 + .5 + i * .5, m, .3)
    for i in range(12): kick(t0 + .5 + i * .5, .22 if i % 2 else .3)
# it's a holiday special, so there are sleigh bells
def jingle(t, g=.03, p=0.): put(t, sum(tone(f, .0008, .11, k=5.5) * a for f, a in ((5230, 1), (6340, .8), (7480, .6), (8810, .4))), g, p)
theme(0); theme(DONE + .3)
for t0, d in ((0, 7.4), (DONE + .3, 13)):
    for i in range(int(d / .25)): jingle(t0 + .5 + i * .25, .03 if i % 2 == 0 else .014, .3 * (-1) ** (i // 2))
for i, l in enumerate(LINES):  # and the microwave
    if l[0] == 'desk:dinner' and LINES[i - 1][0] != l[0]: put(SPAN[i][0] - .46, tone(2093, .002, 1.5, k=5), .11, .1); put(SPAN[i][0] - .46, tone(4186, .002, .8, k=6), .035, .1)
t = DONE + 7
while t < T - 3: [bell(t + i * .3, m, .05, 1.8, (-.4, .4)[i % 2]) for i, m in enumerate((74, 78, 81, 86, 81, 78))]; bass(t, 38, .16, .8); pad(t, (50, 57, 62, 66), 2.4, .02); t += 2.4
# every room has its own quiet
for k, (a, b, scene, i0, i1) in enumerate(SEGS):
    d = b - a
    if k: brass(a, (62, 69) if scene in ('desk', 'mail', 'next') else (57, 64), .22, .05); brass(a + .16, (65, 72, 77) if scene in ('desk', 'mail', 'next') else (62, 69, 74), .4, .055); hiss(a - .12, .34, 6, .05)
    if scene in ('desk', 'mail', 'next'):
        for i in range(int(d / .25)): tick(a + .6 + i * .25, .011 + .007 * (i % 4 == 0), 1900, .5 * (-1) ** i)
        for i in range(int((d - .6) / 1)): bass(a + .6 + i, (38, 38, 41, 36)[i // 4 % 4], .085, .3)
    if scene == 'court':
        for i in range(int(d)): tick(a + .5 + i, .03, 1500 if i % 2 else 1900, .6)
        for q in (.55, .8): put(a + q, tone(170, .001, .1), .28, .3); hiss(a + q, .05, 3, .1, .3)
    if scene == 'beach':
        for i in range(int(d / 3.4) + 1): hiss(a + i * 3.4, min(5.2, max(.5, b - a - i * 3.4)), 14, .055, (-.5, .3, .6, -.2)[i % 4])
        pad(a + .2, (57, 64, 69, 73), d - .3, .009)
    if scene == 'window':
        x = rng.uniform(-1, 1, int(SR * d)); x = np.convolve(x, np.ones(60) / 60, 'same') * 7; lfo = .5 + .5 * np.sin(np.arange(len(x)) / SR * 1.9); put(a, x * lfo * np.minimum(1, np.linspace(0, 12, len(x))) * np.minimum(1, np.linspace(12, 0, len(x))), .05)
        for i in range(i0, i1 + 1):
            if LINES[i][0] == 'window:hat': y = np.arange(int(SR * 1.7)) / SR; put(SPAN[i][0], np.sin(2 * np.pi * np.cumsum(520 + 260 * np.sin(y * 3.1)) / SR) * np.sin(np.linspace(0, np.pi, len(y))) ** 2, .045)
    if scene == 'moon': pad(a, (50, 57, 64, 69), d, .017); [bell(a + 1.1 + i * 2.7, (81, 86, 78, 88, 83)[i % 5], .03, 2.6, (-.6, .6)[i % 2]) for i in range(int((d - 1) / 2.7))]
    if scene == 'market':
        q = a + .5
        while q < b - .3: put(q, tone(420, .001, .05), .04, -.4); hiss(q, .03, 2, .05, -.4); q += (.11 if rng.random() > .25 else .6)
        put(a + 1.6, tone(1568, .002, 1.1), .05, .4)
    if scene == 'lab':
        for i in range(int(d / .8)): put(a + .5 + i * .8, tone(95, .002, .12, 'tri'), .11, -.5); put(a + .9 + i * .8, tone(740 if i % 3 else 990, .002, .07, 'tri'), .02, .5)
        for i in range(i0, i1 + 1):
            if LINES[i][0] == 'lab:order': put(SPAN[i][0] + 1.36, tone(80, .001, .3), .5); hiss(SPAN[i][0] + 1.36, .09, 3, .3)
    if scene == 'tree':
        N = (74, 78, 81, 86, 83, 79, 76, 81, 78, 74, 71, 74)
        for i in range(int((d - .8) / .4)): bell(a + .6 + i * .4, N[i % 12] + (0 if i < 24 else 0), .034 if i % 4 else .05, 1.4, (-.5, .5, 0)[i % 3])
        for i in range(int(d / 3.2) + 1): pad(a + i * 3.2, ((50, 57, 62, 66), (55, 62, 67, 71), (47, 54, 62, 66), (52, 57, 64, 69))[i % 4], min(3.6, d - i * 3.2) if d - i * 3.2 > 2.2 else 2.2, .011) if d - i * 3.2 > .4 else None
    if scene == 'pond':
        for i in range(int(d / .42)):
            if rng.random() > .35: f = rng.choice([310, 270, 360]); y = np.arange(int(SR * .16)) / SR; put(a + .4 + i * .42, np.sign(np.sin(2 * np.pi * 38 * y)) * np.sin(2 * np.pi * f * y) * np.sin(np.linspace(0, np.pi, len(y))), .018, rng.uniform(-.8, .8))
        for i in range(int(d * 7)): put(a + i / 7, tone(4300, .002, .03), .006, .7 if i % 2 else -.7)
    if scene == 'wait':
        for i in range(int(d)): tick(a + .5 + i, .034, 1500 if i % 2 else 1900, .6)
if LINES[BAND][0] == 'band':  # the band itself: the count-in, then the last four bars
    y, sr_ = sf.read('/tmp/band/snd.wav'); c0, c1 = int(64 / 30 * sr_), int(192 / 30 * sr_); f_ = 240; y = np.concatenate([y[:c0 - f_], y[c0 - f_:c0] * np.linspace(1, 0, f_)[:, None] + y[c1 - f_:c1] * np.linspace(0, 1, f_)[:, None], y[c1:]]); i = int((SPAN[BAND][0] + BLEAD) * SR); m_ = min(len(y), int(CLIP * SR)); BD = np.zeros((n, 2)); BD[i:i + m_] = y[:m_] * .62
else: BD = np.zeros((n, 2))
# the voices
from scipy.signal import resample_poly, butter, sosfilt
hp = butter(2, 85, 'hp', fs=SR, output='sos')
for (a, b), l in zip(SPAN, LINES):
    x, sr = sf.read(path(l[1], l[2])); x = sosfilt(hp, resample_poly(x, 2, 1)); g = np.abs(x); act = x[g > .02]; x = x / (np.sqrt((act ** 2).mean()) + 1e-9) * .135; x = np.tanh(x * 1.5) / 1.5
    if l[1] == 'robot': q = np.arange(len(x)) / SR; x = .74 * x + .42 * x * np.sin(2 * np.pi * 62 * q)
    if l[1] == 'frog': q = np.arange(len(x)) / SR; x = x * 1.05
    if l[1] == 'court': x = x * 1.12
    if l[1] == 'moon':
        y = np.concatenate([x, np.zeros(int(SR * .7))]); w = y.copy()
        for D, k in ((.13, .26), (.29, .15), (.47, .09)): o = int(D * SR); w[o:] += y[:-o] * k
        x = w
    i = int(a * SR); x = x[:n - i]; V[i:i + len(x)] += x
# duck the music under the talking, then set the level
e = np.convolve(np.abs(V), np.ones(4800) / 4800, 'same'); duck = 1 - .45 * np.clip(e / .05, 0, 1); duck = np.convolve(duck, np.ones(7200) / 7200, 'same')
mus = np.stack(M, 1) * duck[:, None] * .82; y = mus * (1 + .35 * (np.abs(V) < 1e-9))[:, None] + V[:, None] + BD; y = np.tanh(y * 1.15) / 1.15; pk = np.abs(y).max(); y = y / pk * .86; y[-int(.5 * SR):] *= np.linspace(1, 0, int(.5 * SR))[:, None]; y[:480] *= np.linspace(0, 1, 480)[:, None]
r = lambda q: round(20 * math.log10(np.sqrt((q ** 2).mean()) + 1e-9), 1); print('peak', round(pk, 2), 'all', r(y), 'dB, music', r(mus), 'voice', r(V))
w = wave.open('/tmp/news/loop.wav', 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.tile(y, (3, 1)) * 32767).astype('<i2').tobytes()); w.close()
subprocess.run('ffmpeg -y -loglevel error -i /tmp/news/loop.wav -c:a aac -profile:a aac_low -b:a 128k -f adts /tmp/news/three.aac', shell=True, check=True)
d = open('/tmp/news/three.aac', 'rb').read(); fr = []; i = 0
while i < len(d): z = ((d[i + 3] & 3) << 11) | (d[i + 4] << 3) | (d[i + 5] >> 5); fr.append(d[i:i + z]); i += z
K = T * SR // 1024; assert T * SR % 1024 == 0; open('/tmp/news/loop.aac', 'wb').write(b''.join(fr[K + 1:2 * K + 1])); print('frames', len(fr), 'kept', K)
