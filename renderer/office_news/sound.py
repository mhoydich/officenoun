"""the office news: the theme, the beds, the stings and the mix.   python3 sound.py"""
import sys, os, math, subprocess, numpy as np, soundfile as sf
sys.path.insert(0, '/tmp/wk/news'); import show as V; from script import *; import voices
from scipy.signal import resample_poly, butter, sosfilt; from scipy.ndimage import uniform_filter1d
sys.path.append('/tmp/live/renderer/spots'); from jing import band, tada
SR = 48000; TOT = 900 * SR; hz = lambda m: 440 * 2 ** ((m - 69) / 12); SRC = open('/tmp/live/renderer/early/sound.py').read(); SRC = SRC[SRC.index('def put('):SRC.index('# the theme')]
OUT = np.zeros((TOT, 2), np.float32); VOX = np.zeros(TOT, np.float32)
class Box:
    """a small orchestra for one stretch of the show"""
    def __init__(s, a, b, tail=2.5):
        s.a, s.n = a, int((b - a + tail) * SR); s.M = [np.zeros(s.n), np.zeros(s.n)]; g = dict(np=np, math=math, SR=SR, n=s.n, rng=np.random.default_rng(int(a * 10) + 3), M=s.M, hz=hz); exec(SRC, g); s.__dict__.update({k: g[k] for k in ('put', 'tone', 'tick', 'bass', 'brass', 'bell', 'pad', 'hiss', 'kick')}); s.hz = hz; s.L = b - a
    def done(s, gain, fin=.05, fout=.8, wrap=True):
        x = np.stack(s.M, 1) * gain; f = int(fin * SR); x[:f] *= np.linspace(0, 1, f)[:, None]; e = int(s.L * SR); k = int(fout * SR); env = np.ones(len(x)); env[e:e + k] = np.linspace(1, 0, len(env[e:e + k])); env[e + k:] = 0; x *= env[:, None]
        i = int(s.a * SR); m = min(len(x), TOT - i); OUT[i:i + m] += x[:m].astype(np.float32)
        if len(x) > m and wrap: OUT[:len(x) - m] += x[m:].astype(np.float32)                           # what's still ringing at the end is heard at the start
# ---- the theme: in c, brisk, sure of itself
RIFF = [72, 72, 72, 67, 72, 76, 79, 76]
def fanfare(g, t, big=1.):
    b = .3
    for i, ms in enumerate(((60, 64, 67, 72), (60, 64, 67, 72), (65, 69, 72, 77), (67, 71, 74, 79))): d = (0, 1.5, 2, 3)[i] * b; g.brass(t + d, ms, .5 if i < 3 else 1.3, .085 * big); g.bass(t + d, ms[0] - 24, .3 * big, .6); g.kick(t + d, .34 * big)
    g.bell(t + 3 * b, 91, .05 * big, 2.2)
def pulse(g, a, b, big=1., bpm=132):
    st = 60 / bpm / 4; n = int((b - a) / st)
    for i in range(n):
        t = a + i * st; bar = i // 16; root = (48, 48, 53, 55)[bar % 4]; g.tick(t, .034 * big * (1.5 if i % 4 == 0 else 1), 2600 if i % 2 else 3300, .3 if i % 2 else -.3)
        if i % 2 == 0: g.bass(t, root - 12 + (0, 0, 7, 12)[i // 2 % 4], .11 * big, .16)
        if i % 4 == 0: g.kick(t, .1 * big)
        if i % 16 in (0, 6, 12): [g.put(t, g.tone(hz(root + 12 + m), .004, .18, 'saw', 6), .022 * big, (-.4, 0, .4)[j]) for j, m in enumerate((0, 4, 7))]
def tune(g, a, b, big=1., bpm=132):
    st = 60 / bpm / 2; N = [(0, 79), (1.5, 76), (2, 72), (4, 76), (5, 77), (6, 79), (8, 81), (9.5, 79), (10, 77), (12, 74), (14, 77), (16, 79), (17.5, 76), (18, 72), (20, 76), (22, 84), (24, 83), (25.5, 81), (26, 79), (28, 77), (29, 74), (30, 71)]; T_ = 32 * st; k = 0
    while a + k * T_ < b - 1: [(g.put(a + k * T_ + q * st, g.tone(hz(m), .012, .5, 'saw', 4), .036 * big, .1), g.put(a + k * T_ + q * st, g.tone(hz(m + 12), .003, .5, k=6), .03 * big, .3)) for q, m in N if a + k * T_ + q * st < b - .6]; k += 1
def sting(t, low=False):
    g = Box(t, t + 1.5, 1.5); g.kick(0, .34); g.brass(0, (60, 64, 67, 72), .3, .07); g.bass(0, 36, .26, .5); g.brass(.21, (62, 65, 69, 74), .26, .06); g.brass(.42, (64, 67, 72, 76), 1.0, .08); g.bass(.42, 36, .26, .9); g.bell(.42, 88, .05, 1.6); g.hiss(0, .5, 40, .02); g.done(1.35, .001, 1.2)
D3 = [(60, 64, 67), (57, 60, 64), (62, 65, 69), (55, 59, 65)]; TN = [0, 0, 76, 0, 79, 0, 76, 0, 0, 77, 0, 74, 0, 72, 0, 0]
def bed(a, b, kind):
    g = Box(a, b); L = g.L
    if kind == 'studio': pulse(g, 0, L, .62, 116)
    if kind == 'pasture':
        band(g, 0, L, 92, [(60, 64, 67), (65, 69, 72), (60, 64, 67), (55, 59, 62)], [72, 0, 76, 79, 0, 76, 0, 0, 77, 0, 72, 0, 74, 0, 0, 0], soft=.8, lead='flute'); r = np.random.default_rng(5); t = .6
        while t < L: [g.put(t + j * .09, g.tone(3000 + 900 * r.random(), .01, .06, k=5), .016, r.uniform(-.8, .8)) for j in range(r.integers(2, 5))]; t += r.uniform(1.4, 3.4)
    if kind == 'cents': band(g, 0, L, 124, [(65, 69, 72), (62, 65, 69), (67, 71, 74), (60, 64, 70)], [0, 77, 0, 81, 84, 0, 81, 0, 0, 79, 0, 76, 0, 0, 74, 0], soft=.75); [g.tick(t, .03, 1500 + 400 * (i % 3), .5) for i, t in enumerate(np.arange(1, L, 1.37))]
    if kind == 'hall':
        x = np.arange(int(L * SR)) / SR; g.put(0, np.sin(2 * np.pi * 58 * x) * .5 + np.sin(2 * np.pi * 116.4 * x) * .2, .035); [(g.tick(t, .085, 1900, -.2), g.tick(t + .5, .07, 1500, .2)) for t in np.arange(0, L, 1.)]; [g.pad(t, (50, 57, 62), 5.5, .012) for t in np.arange(0, L - 3, 6.5)]
    if kind == 'tap': band(g, 0, L, 104, D3, [0, 0, 79, 0, 0, 76, 0, 0, 0, 74, 0, 0, 72, 0, 0, 0], soft=.7)
    if kind == 'sky': band(g, 0, L, 84, [(60, 64, 67), (57, 60, 64), (65, 69, 72), (55, 59, 65)], [76, 0, 0, 79, 0, 0, 84, 0, 0, 83, 0, 79, 81, 0, 0, 77, 0, 0, 74, 0, 0, 0, 0, 0], three=True, soft=.8); [g.pad(t, (48, 55, 60, 64), 6.5, .02) for t in np.arange(0, L - 2, 6.)]
    if kind == 'floors': band(g, 0, L, 72, [(60, 64, 67), (57, 60, 64), (65, 69, 72), (67, 71, 74)], [67, 0, 0, 72, 0, 74, 76, 0, 0, 0, 0, 0, 77, 0, 0, 76, 0, 72, 74, 0, 0, 0, 0, 0], three=True, soft=.75, lead='flute'); [g.pad(t, (48, 55, 64), 6.5, .02) for t in np.arange(0, L - 2, 6.)]
    if kind == 'lab': band(g, 0, L, 138, [(60, 64, 67), (60, 64, 70), (65, 69, 72), (67, 71, 74)], [72, 75, 76, 0, 79, 0, 81, 79, 0, 76, 0, 72, 74, 0, 72, 0], soft=.75, lead='flute')
    if kind == 'sport':
        for i, t in enumerate(np.arange(0, L, .25)): g.hiss(t, .05, 6, .05 if i % 4 == 0 else .024, .1); g.kick(t, .16) if i % 2 == 0 else None
        band(g, 0, L, 120, [(60, 64, 67), (65, 69, 72), (67, 71, 74), (60, 64, 67)], [79, 79, 84, 0, 79, 76, 72, 0, 77, 77, 81, 0, 79, 0, 0, 0], soft=.8)
    if kind == 'arts':
        N = [72, 76, 79, 76, 74, 77, 81, 77, 71, 74, 79, 74, 72, 76, 72, 67]
        for i, t in enumerate(np.arange(0, L, .3)): m = N[i % 16]; g.put(t, g.tone(hz(m), .002, .4, 'saw', 7), .036, .25); g.put(t, g.tone(hz(m) * 2, .001, .2, 'saw', 9), .012, .3); (g.put(t, g.tone(hz((48, 50, 43, 48)[i // 4 % 4]), .003, .7, 'saw', 6), .045, -.25) if i % 4 == 0 else None)
    if kind == 'notice': [(g.bell(t, 67, .035, 2.4), g.bell(t, 60, .03, 2.4)) for t in np.arange(0, L, 3.)]; [g.pad(t, (48, 55, 64), 6.2, .016) for t in np.arange(0, L - 2, 5.6)]
    if kind == 'ask': [(g.bell(t, 60 + (0, 3, 7, 10, 14)[i % 5], .04, 1.8, (-.4, .4)[i % 2])) for i, t in enumerate(np.arange(0, L, .8))]; [g.bass(t, (36, 43)[i % 2], .13, .7) for i, t in enumerate(np.arange(0, L, 1.6))]
    if kind == 'bossa':
        CH = [(60, 64, 67, 71), (57, 60, 64, 67), (62, 65, 69, 72), (55, 59, 65, 69)]; bt = 60 / 122
        for i, t in enumerate(np.arange(0, L, bt / 2)):
            c = CH[i // 8 % 4]; s_ = i % 8; g.hiss(t, .04, 5, .016, .3)
            if s_ in (0, 3, 4, 7): g.bass(t, c[0] - 24 + (7 if s_ in (3, 7) else 0), .17, .34)
            if s_ in (0, 3, 6): [g.put(t, g.tone(hz(m), .004, .3, 'tri', 6), .032, (-.4, .4, -.1, .2)[j]) for j, m in enumerate(c)]
        [g.put(q * bt / 2, g.tone(hz(m), .02, .7, k=4), .055, .1) for q, m in [(2, 76), (5, 79), (6, 83), (10, 81), (13, 79), (14, 76), (18, 77), (21, 81), (22, 84), (26, 83), (29, 79), (30, 74), (34, 76), (37, 79), (38, 83), (42, 84), (45, 83), (46, 79), (50, 77), (53, 74), (54, 77), (58, 79)] if q * bt / 2 < L - .7]
    g.done({'hall': 1.7, 'studio': 1.0, 'bossa': 2.5}.get(kind, 1.2), .1, .7)
KIND = {'head': 'studio', 'cows': 'pasture', 'cents': 'cents', 'boost': 'hall', 'drip': 'tap', 'sky': 'sky', 'day': 'lab', 'door1': 'hall', 'work': 'lab', 'sport': 'sport', 'lift': 'bossa', 'herd': 'pasture', 'floors': 'floors', 'price': 'hall', 'final': 'tap', 'biz': 'cents', 'arts': 'arts', 'soon': 'lab', 'notice': 'notice', 'fix': 'tap', 'ask': 'ask', 'recap': 'studio'}
def lufs(f): import re; e = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', f, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr; return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', e)[-1])
def main():
    # the titles: the mast, the drums, the letters
    g = Box(0, OPEN, 2.5); [g.put(t, g.tone(1244.5, .002, .09, k=5), .035, p) for t, p in ((.5, -.3), (.62, .3), (.74, -.3), (1.6, -.3), (1.72, .3), (1.84, -.3), (2.7, -.3), (2.82, .3), (2.94, -.3))]; g.pad(0, (36, 48, 55, 60), 4.6, .03); [g.kick(3.3 + i * .1, .1 + .03 * i) for i in range(8)]; [(g.kick(t, .6), g.brass(t, ms, .5, .1), g.bass(t, 24 + 12, .4, .9)) for t, ms in ((4.2, (60, 64, 67, 72)), (4.75, (60, 65, 69, 72)))]; fanfare(g, 5.3, 1.1); pulse(g, 6.6, OPEN + .4, 1.0); tune(g, 6.6, OPEN + .4, .9); g.done(2.4, .01, .8)
    for a, b, key, tag, chap in V.SEGS:
        if tag and key != 'open': sting(a)
    for k in V.TAKES:
        if k[2] == 'bumper': g = Box(k[0], k[1], 1.); pulse(g, 0, k[1] - k[0], .9); fanfare(g, .1, .8); g.done(1.9, .01, .3)
        if k[2].startswith('spot:'):
            f = V.SPOT(k[2][5:]); w = f'/tmp/wk/news/out/{k[2][5:]}.wav'; subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f, '-ar', '48000', '-ac', '2', w], check=True); y, _ = sf.read(w, dtype='float32'); y = y * 10 ** ((-16.5 - lufs(w)) / 20); i = int(k[0] * SR); n = min(len(y), int((k[1] - k[0]) * SR)); np.copyto(OUT[i:i + n], OUT[i:i + n] * 0 + y[:n]); VOX[i:i + n] += 0
    for a, b, key, tag, chap in V.SEGS:
        if key in KIND: bed(a + 1.0, b - .1, KIND[key])
    for k in V.TAKES:                                                                                    # small noises
        if k[2] == 'tap': g = Box(k[0], k[1], 1.); [(g.put(t - k[0], g.tone(900, .001, .07, k=6), .09, .4), g.put(t - k[0] + .05, g.tone(1500, .001, .09, k=7), .06, .4)) for t in np.arange(math.ceil(k[0] / 2.6) * 2.6 - 2.6 * .26, k[1], 2.6) if t > k[0]]; g.done(1., .001, .2)
        if k[2] == 'slate' and 0: pass
        if k[2] == 'map': g = Box(k[0], k[1], 1.); [g.bell(.35 + i * .42, 79 + (i * 5) % 12, .04, .5, (-.5, .5)[i % 2]) for i in range(11) if .35 + i * .42 < k[1] - k[0]]; g.done(1., .001, .2)
        if k[2].startswith('wide:door') and k[3] == 'boost': pass
    g = next(q for q in V.SEGS if q[2] == 'crawl'); b = Box(g[0], g[1], 2.); fanfare(b, 0, .9); pulse(b, 1.2, b.L, .85); tune(b, 1.2, b.L, .85); b.done(3.1, .01, 1.2)
    g = next(q for q in V.SEGS if q[2] == 'card'); bed(g[0] + .3, g[1] - .2, 'bossa')
    # everybody who speaks
    HP = butter(2, 85, 'hp', fs=SR, output='sos')
    for a, b, shot, who, say, key in V.LINES:
        x, sr = sf.read(voices.P(who, say)); x = sosfilt(HP, resample_poly(x, SR, sr)); q = x[np.abs(x) > .02]; x = np.tanh(x / (np.sqrt((q ** 2).mean()) + 1e-9) * .16 * 1.25) / 1.25 * (CAST[who][3] / .82)
        if who == 'PEN': x = resample_poly(x, 100, 118); 
        i = int(a * SR); n = min(len(x), TOT - i); VOX[i:i + n] += x[:n].astype(np.float32)
    e = uniform_filter1d(np.abs(VOX), 4800); d = uniform_filter1d(1 - .72 * np.clip(e / .045, 0, 1), 9600).astype(np.float32); y = OUT * d[:, None] * .82 + VOX[:, None]; y = np.tanh(y * 1.08) / 1.08; f = '/tmp/wk/news/out/mix0.wav'; sf.write(f, y, SR, subtype='PCM_16'); l = lufs(f); y *= 10 ** ((-16.0 - l) / 20); pk = np.abs(y).max(); y = np.where(np.abs(y) > .8, np.sign(y) * (.8 + .16 * np.tanh((np.abs(y) - .8) / .16)), y); sf.write('/tmp/wk/news/out/loop.wav', y, SR, subtype='PCM_16'); print('was', l, 'peak before the limiter', round(float(pk), 2), 'now', lufs('/tmp/wk/news/out/loop.wav'), 'end', np.abs(y[-2400:]).max(), 'start', np.abs(y[:2400]).max())
if __name__ == '__main__': main()
