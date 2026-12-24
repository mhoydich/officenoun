"""the radio on the sill, the carolers, and everything else you can hear.   python3 song.py NAME [NAME ...]
every tune's old enough to belong to everybody. every reel is a circle, so the end runs into the beginning."""
import math, os, sys
import numpy as np
SR, DUR, OUT = 48000, 360, '/tmp/wk/win'; NS = SR * DUR; hz = lambda m: 440 * 2 ** ((m - 69) / 12)
q = lambda s: [(int(a), float(b)) for a, b in (x.split(':') for x in s.split())]
# notes (midi:beats), beats in a bar, pickup, bass note for each bar, beats a minute
T = dict(
  silent=(q('67:1.5 69:.5 67:1 64:3 67:1.5 69:.5 67:1 64:3 74:2 74:1 71:3 72:2 72:1 67:3 69:2 69:1 72:1.5 71:.5 69:1 67:1.5 69:.5 67:1 64:3 69:2 69:1 72:1.5 71:.5 69:1 67:1.5 69:.5 67:1 64:3 74:2 74:1 77:1.5 74:.5 71:1 72:3 76:3 72:1 67:1 64:1 67:1.5 65:.5 62:1 60:5'), 3, 0, [48, 48, 48, 48, 43, 43, 48, 48, 41, 41, 48, 48, 41, 41, 48, 48, 43, 43, 48, 48, 48, 43, 48], 72),
  midwinter=(q('69:1.5 70:.5 72:1 69:1 67:2 65:2 67:1.5 69:.5 67:1 62:1 67:4 69:1.5 70:.5 72:1 69:1 67:2 65:2 67:1 69:1 67:1.5 65:.5 65:4 70:1.5 69:.5 70:1 72:1 74:1 74:1 69:2 72:1 69:1 67:1 65:1 64:4 69:1.5 70:.5 72:1 69:1 67:2 65:2 67:1 69:1 67:1.5 65:.5 65:6'), 4, 0, [41, 46, 43, 48, 41, 46, 48, 41, 46, 50, 41, 48, 41, 46, 48, 41], 62),
  green=(q('69:1 72:2 74:1 76:1.5 77:.5 76:1 74:2 71:1 67:1.5 69:.5 71:1 72:2 69:1 69:1.5 68:.5 69:1 71:2 68:1 64:2 69:1 72:2 74:1 76:1.5 77:.5 76:1 74:2 71:1 67:1.5 69:.5 71:1 72:1.5 71:.5 69:1 68:1.5 66:.5 68:1 69:6 79:3 79:1.5 78:.5 76:1 74:2 71:1 67:1.5 69:.5 71:1 72:2 69:1 69:1.5 68:.5 69:1 71:2 68:1 64:3 79:3 79:1.5 78:.5 76:1 74:2 71:1 67:1.5 69:.5 71:1 72:1.5 71:.5 69:1 68:1.5 66:.5 68:1 69:6'), 3, 1, [45, 48, 43, 43, 45, 41, 40, 40, 45, 48, 43, 43, 45, 40, 45, 45, 48, 48, 43, 43, 45, 45, 40, 40, 48, 48, 43, 43, 45, 40, 45], 92),
  auld=(q('60:1 65:1.5 65:.5 65:1 69:1 67:1.5 65:.5 67:1 69:1 65:1.5 65:.5 69:1 72:1 74:3 74:1 72:1.5 69:.5 69:1 65:1 67:1.5 65:.5 67:1 69:1 65:1.5 62:.5 62:1 60:1 65:3 74:1 72:1.5 69:.5 69:1 65:1 67:1.5 65:.5 67:1 74:1 72:1.5 69:.5 69:1 72:1 74:3 74:1 72:1.5 69:.5 69:1 65:1 67:1.5 65:.5 67:1 69:1 65:1.5 62:.5 62:1 60:1 65:6'), 4, 1, [41, 48, 41, 46, 41, 48, 46, 41, 41, 48, 41, 46, 41, 48, 46, 41], 72),
  wenceslas=(q('67:1 67:1 67:1 69:1 67:1 67:1 62:2 64:1 62:1 64:1 66:1 67:2 67:2 67:1 67:1 67:1 69:1 67:1 67:1 62:2 64:1 62:1 64:1 66:1 67:2 67:2 74:1 72:1 71:1 69:1 71:1 69:1 67:2 64:1 62:1 64:1 66:1 67:2 67:2 62:1 62:1 64:1 66:1 67:1 67:1 69:2 74:1 72:1 71:1 69:1 67:2 72:2 67:4'), 4, 0, [43, 43, 48, 43, 43, 43, 48, 43, 43, 43, 48, 43, 50, 43, 43, 48, 43], 112),
  deck=(q('72:1.5 70:.5 69:1 67:1 65:1 67:1 69:1 65:1 67:.5 69:.5 70:.5 67:.5 69:1.5 67:.5 65:1 64:1 65:2 72:1.5 70:.5 69:1 67:1 65:1 67:1 69:1 65:1 67:.5 69:.5 70:.5 67:.5 69:1.5 67:.5 65:1 64:1 65:2 67:1.5 69:.5 70:1 67:1 69:1.5 70:.5 72:1 67:1 69:.5 71:.5 72:1 74:.5 76:.5 77:1 76:1 74:1 72:2 72:1.5 70:.5 69:1 67:1 65:1 67:1 69:1 65:1 74:.5 74:.5 74:.5 74:.5 72:1.5 70:.5 69:1 67:1 65:4'), 4, 0, [41, 41, 48, 41, 41, 41, 48, 41, 48, 41, 41, 48, 41, 41, 46, 41], 126),
  tannenbaum=(q('60:.5 65:.75 65:.25 65:1.5 67:.5 69:.75 69:.25 69:1.5 69:.5 67:.5 69:.5 70:1 64:1 67:1 65:1 0:.5 60:.5 65:.75 65:.25 65:1.5 67:.5 69:.75 69:.25 69:1.5 69:.5 67:.5 69:.5 70:1 64:1 67:1 65:1 0:.5 72:.5 72:.5 69:.5 74:1.5 72:.5 72:.5 70:.5 70:1.5 70:.5 70:.5 67:.5 72:1.5 70:.5 70:.5 69:.5 69:1 0:.5 60:.5 65:.75 65:.25 65:1.5 67:.5 69:.75 69:.25 69:1.5 69:.5 67:.5 69:.5 70:1 64:1 67:1 65:3'), 3, .5, [41, 41, 48, 41, 41, 41, 48, 41, 46, 48, 48, 41, 41, 41, 48, 41], 86),
  kings=(q('71:2 69:1 67:2 64:1 66:1 67:1 66:1 64:3 71:2 69:1 67:2 64:1 66:1 67:1 66:1 64:3 67:2 67:1 69:2 69:1 71:2 71:1 74:1 72:1 71:1 69:1 71:1 69:1 67:2 66:1 64:3 66:3 67:2 67:1 67:2 62:1 67:2 64:1 67:3 67:2 67:1 67:2 62:1 67:2 64:1 67:3 67:2 67:1 69:2 71:1 72:2 71:1 69:2 71:1 67:2 67:1 67:2 62:1 67:2 64:1 67:5'), 3, 0, [40, 40, 47, 40, 40, 40, 47, 40, 43, 50, 43, 48, 45, 47, 40, 50, 43, 43, 48, 43, 43, 43, 48, 43, 43, 50, 48, 50, 43, 43, 48, 43], 152),
  noel=(q('66:.5 64:.5 62:1.5 64:.5 66:.5 67:.5 69:2 71:.5 73:.5 74:1 73:1 71:1 69:2 71:.5 73:.5 74:1 73:1 71:1 69:1 71:1 73:1 74:1 69:1 67:1 66:2 66:.5 64:.5 62:1.5 64:.5 66:.5 67:.5 69:2 74:.5 73:.5 71:2 71:1 69:3 74:1 73:1 71:1 69:1 71:1 73:1 74:1 69:1 67:1 66:4'), 3, 1, [50, 50, 43, 50, 43, 45, 50, 50, 50, 50, 43, 50, 43, 45, 50, 50], 92),
  joy=(q('74:2 73:1.5 71:.5 69:3 67:1 66:2 64:2 62:3 69:1 71:3 71:1 73:3 73:1 74:3 74:1 74:1 73:1 71:1 69:1 69:1.5 67:.5 66:1 74:1 74:1 73:1 71:1 69:1 69:1.5 67:.5 66:1 66:1 66:1 66:1 66:1 66:.5 67:.5 69:3 67:.5 66:.5 64:1 64:1 64:1 64:.5 66:.5 67:3 66:.5 64:.5 62:1 74:2 71:1 69:1.5 67:.5 66:1 67:1 66:2 64:2 62:4'), 4, 0, [50, 50, 45, 50, 43, 45, 50, 50, 50, 50, 50, 50, 50, 45, 45, 50, 50, 45, 50], 116),
  godrest=(q('64:1 64:1 71:1 71:1 69:1 67:1 66:1 64:1 62:1 64:1 66:1 67:1 69:1 71:3 64:1 64:1 71:1 71:1 69:1 67:1 66:1 64:1 62:1 64:1 66:1 67:1 69:1 71:3 71:1 72:1 69:1 71:1 72:1 74:1 76:1 71:1 69:1 67:1 64:1 66:1 67:1 69:2 67:1 69:1 71:2 72:1 71:1 71:1 69:1 67:1 66:1 64:2 67:.5 66:.5 64:1 69:2 67:1 69:1 71:1 72:1 74:1 76:1 71:1 69:1 67:1 66:1 64:4'), 4, 1, [40, 47, 40, 47, 40, 47, 40, 47, 45, 43, 40, 45, 43, 47, 40, 45, 43, 47, 40], 116),
  jingle=(q('76:1 76:1 76:2 76:1 76:1 76:2 76:1 79:1 72:1.5 74:.5 76:4 77:1 77:1 77:1.5 77:.5 77:1 76:1 76:1 76:.5 76:.5 76:1 74:1 74:1 76:1 74:2 79:2 76:1 76:1 76:2 76:1 76:1 76:2 76:1 79:1 72:1.5 74:.5 76:4 77:1 77:1 77:1.5 77:.5 77:1 76:1 76:1 76:.5 76:.5 79:1 79:1 77:1 74:1 72:4'), 4, 0, [48, 48, 48, 48, 41, 48, 50, 43, 48, 48, 48, 48, 41, 48, 43, 48], 132))
long = lambda k: sum(d for _, d in T[k][0]) * 60 / T[k][4]
NAMES = dict(silent='silent night. 1818.', wenceslas="good king wenceslas. the tune's from 1582.", kings='we three kings. there are five of them.', deck='deck the halls. everybody gets a fa la.', noel="the first noel. nobody's found the second.", midwinter="in the bleak midwinter. it's sixty degrees.", joy='joy to the world. burbank too.', godrest='god rest ye merry. that goes for the couch.', tannenbaum="o christmas tree. that's for the plant.", green='greensleeves. 1580, and still going.', jingle='jingle bells. the bell has waited all night.')
def line_up(ks, t=12., gap=7.):
    out = []
    for k in ks: out.append((t, t + long(k), k)); t += long(k) + gap
    assert t - gap < 346, t; return out
PLAY = dict(carolA=line_up(['wenceslas', 'silent', 'kings', 'deck', 'noel', 'midwinter'], gap=6.), carolB=line_up(['joy', 'godrest', 'green', 'tannenbaum', 'jingle', 'silent'], gap=6.))
# what the radio's playing: (second, tune, how loud)
RADIO = dict(dayA=[(12, 'tannenbaum'), (122, 'wenceslas'), (196, 'deck'), (262, 'noel')], dayB=[(8, 'joy'), (108, 'godrest'), (184, 'kings'), (268, 'silent')], gold=[(8, 'midwinter'), (104, 'green'), (212, 'noel'), (288, 'silent')], set1=[(6, 'green'), (108, 'midwinter')], set2=[(150, 'silent'), (232, 'noel'), (306, 'tannenbaum')], dusk=[(8, 'kings'), (92, 'godrest'), (166, 'midwinter'), (262, 'green')], cows=[(268, 'green')], eveA=[(6, 'noel'), (66, 'silent'), (130, 'godrest'), (202, 'green'), (304, 'wenceslas')], eveB=[(6, 'kings'), (72, 'tannenbaum'), (132, 'joy'), (208, 'midwinter'), (300, 'deck')], sleigh=[(8, 'wenceslas'), (70, 'silent', .7)], midnight=[(22, 'silent', .8), (110, 'midwinter', .7), (292, 'noel', .8)], nightA=[(20, 'silent', .5), (140, 'midwinter', .5), (262, 'green', .45)], dawn=[(56, 'green', .55), (226, 'noel', .6)], sunup=[(106, 'noel', .8), (190, 'joy', .9), (270, 'tannenbaum')], morn=[(10, 'deck'), (76, 'noel'), (152, 'wenceslas'), (222, 'joy'), (302, 'tannenbaum')], box=[(8, 'tannenbaum'), (78, 'kings'), (150, 'godrest', .8), (296, 'deck')], water=[(10, 'wenceslas'), (270, 'joy')], off=[(6, 'midwinter'), (92, 'auld'), (262, 'silent', .6)])
for a, b in (('dayAl', 'dayA'), ('dayBl', 'dayB')): RADIO[a] = RADIO[b]
SEALVL = dict(dayA=1., dayB=1., gold=.95, set1=.9, set2=.85, dusk=.8, cows=.7, eveA=.62, eveB=.62, carolA=.4, carolB=.4, sleigh=.5, midnight=.42, nightA=.6, dawn=.7, sunup=.85, morn=1., box=.8, water=.8, off=.6, dayAl=1., dayBl=1.); DARK = {'dusk', 'cows', 'eveA', 'eveB', 'carolA', 'carolB', 'sleigh', 'midnight', 'nightA', 'off'}

class Bus:
    def __init__(s): s.a = np.zeros((NS, 2), np.float32)
    def put(s, t, x, g=1., pan=0.):
        i = int(t * SR) % NS; l, r = g * math.cos((pan + 1) * math.pi / 4) * 1.414, g * math.sin((pan + 1) * math.pi / 4) * 1.414; x = x[:NS]; k = min(len(x), NS - i)
        s.a[i:i + k, 0] += x[:k] * l; s.a[i:i + k, 1] += x[:k] * r
        if k < len(x): s.a[:len(x) - k, 0] += x[k:] * l; s.a[:len(x) - k, 1] += x[k:] * r
def shaped(rng, lo, hi, tilt=0., n=NS):
    f = np.fft.rfft(rng.standard_normal(n).astype(np.float32)); w = np.maximum(np.fft.rfftfreq(n, 1 / SR), 1.).astype(np.float32); f *= (1 / (1 + (lo / w) ** 4) / (1 + (w / hi) ** 4) * (w / 1000) ** -tilt).astype(np.float32); y = np.fft.irfft(f, n).astype(np.float32); return y / np.sqrt(np.mean(y ** 2))
def filt(y, lo, hi):
    w = np.maximum(np.fft.rfftfreq(len(y), 1 / SR), 1.).astype(np.float32); return np.stack([np.fft.irfft(np.fft.rfft(y[:, c]) / (1 + (lo / w) ** 4) / (1 + (w / hi) ** 4), len(y)) for c in (0, 1)], 1).astype(np.float32)
def felt(m, v=1.):
    f = hz(m); tau = 1.7 * (330 / f) ** .45; t = np.arange(int(SR * min(5.5, tau * 3.2))) / SR; y = np.zeros_like(t)
    for h, a in ((1, 1.), (2, .34), (3, .13), (4, .055), (5, .022)):
        fh = f * h * math.sqrt(1 + .00035 * h * h); y += a * np.sin(6.2832 * fh * t) * np.exp(-t / (tau / h ** .7))
        if h < 3: y += a * .45 * np.sin(6.2832 * fh * 1.0016 * t + 1) * np.exp(-t / (tau * 1.5 / h))
    return (y * (1 - np.exp(-t / .009)) * np.minimum(1, (len(t) - np.arange(len(t))) / (SR * .25)) * v / 1.6).astype(np.float32)
def box(m, v=1.):
    f = hz(m); t = np.arange(int(SR * 2.8)) / SR; y = sum(a * np.sin(6.2832 * f * r * t) * np.exp(-t / d) for r, a, d in ((1, 1., .9), (2., .1, .5), (3.01, .09, .25), (6.27, .11, .07), (1.003, .35, 1.2))); return (y * np.minimum(1, t / .0015) * np.minimum(1, (len(t) - np.arange(len(t))) / (SR * .2)) * v / 1.7).astype(np.float32)
def ooh(m, d, v=1., seed=0):
    """three people on one note"""
    r = np.random.default_rng(m * 97 + seed); n = int((d + .34) * SR); t = np.arange(n) / SR; y = np.zeros(n); f = hz(m)
    for k in range(3):
        c = r.normal(0, 5.5); vib = 1 + .0042 * np.sin(6.2832 * (5.1 + .3 * k) * t + r.uniform(0, 6)) * np.minimum(1, t / .5); ph = 6.2832 * np.cumsum(f * 2 ** (c / 1200) * vib) / SR + r.uniform(0, 6)
        for h in range(1, 9): fh = f * h; a = math.exp(-((fh - 400) / 260) ** 2) + .42 * math.exp(-((fh - 820) / 260) ** 2) + .05 * math.exp(-((fh - 2500) / 500) ** 2) + .10 / h ** 1.6; y += a * np.sin(h * ph + k)
    e = np.minimum(1, t / .11) ** 1.3 * np.minimum(1, (n - np.arange(n)) / (.30 * SR)) ** 1.4; return (y * e * v / 3.6).astype(np.float32)
def tune(B, k, at, how='radio', g=1., rng=None):
    notes, bar, pick, bass, bpm = T[k]; beat = 60 / bpm; b = 0.; n = len(notes)
    for i, (m, d) in enumerate(notes):
        t = at + b * beat + rng.normal(0, .008); acc = 1.07 if abs((b - pick) % bar) < .01 else .9
        if m:
            if how == 'choir':
                L = d * beat; B.put(t, ooh(m, L, rng.uniform(.9, 1) * acc), .070 * g, .16); B.put(t + .012, ooh(m - 12, L, .9, 1), .062 * g, -.2); B.put(t, box(m + 12, acc), .010 * g, .1)
            else: B.put(t, felt(m, rng.uniform(.84, 1) * acc), .052 * g, 0); B.put(t + .006, box(m + 12, acc), .011 * g, 0)
        b += d
    for i, m in enumerate(bass):
        t = at + (pick + i * bar) * beat
        if how == 'choir': B.put(t, ooh(m if m >= 43 else m + 12, bar * beat * .96, .9, 2), .064 * g, -.05)
        else: B.put(t, felt(m, .8), .032 * g, 0); B.put(t + beat * (bar / 2 if bar == 4 else 1), felt(m + 7, .6), .020 * g, 0); B.put(t + beat * (bar / 2 + 1 if bar == 4 else 2), felt(m + 12, .55), .016 * g, 0)
def burst(rng, d, lo, hi, dec, att=.0006):
    n = int(d * SR); m = 1 << math.ceil(math.log2(max(n, 4096))); f = np.fft.rfft(rng.standard_normal(m)); w = np.maximum(np.fft.rfftfreq(m, 1 / SR), 1); f /= (1 + (lo / w) ** 4) * (1 + (w / hi) ** 4); x = np.fft.irfft(f, m)[:n]; t = np.arange(n) / SR; x = x / (np.abs(x).max() + 1e-9) * np.minimum(1, t / att) * np.exp(-t / dec); return x.astype(np.float32)
def swell(rng, d, lo, hi, p=1.5): n = int(d * SR); x = shaped(rng, lo, hi, n=n); return (x * np.sin(np.pi * np.arange(n) / n) ** p).astype(np.float32)
def gull(rng):
    out = np.zeros(int(1.9 * SR), np.float32); t0 = 0.
    for k in range(int(rng.integers(2, 5))):
        d = rng.uniform(.18, .34); n = int(d * SR); t = np.arange(n) / n; f = rng.uniform(1500, 1850) * (1 + .34 * np.sin(np.pi * np.minimum(1, t * 1.7)) - .42 * t); ph = 6.2832 * np.cumsum(f) / SR; x = (np.sin(ph) + .5 * np.sin(2 * ph) + .22 * np.sin(3 * ph)) * np.sin(np.pi * t) ** .7; i = int(t0 * SR); m = min(n, len(out) - i)
        if m <= 0: break
        out[i:i + m] += x[:m]; t0 += d + rng.uniform(.05, .16)
    return out / 2
def bell(f, d=1.3, v=1.): t = np.arange(int(d * SR)) / SR; return (sum(a * np.sin(6.2832 * f * r * t) * np.exp(-t / (k * d)) for r, a, k in ((1, 1, .3), (1.52, .7, .2), (2.31, .5, .14), (3.4, .3, .08), (5.1, .2, .04))) * np.minimum(1, t / .001) * v / 2.4).astype(np.float32)
def moo(rng, d=1.7):
    n = int(d * SR); t = np.arange(n) / n; f = 118 * (1 + .16 * np.sin(np.pi * np.minimum(1, t * 1.3)) - .2 * np.maximum(0, t - .7)); ph = 6.2832 * np.cumsum(f) / SR; op = np.sin(np.pi * np.clip(t * 1.15, 0, 1)); y = sum(np.sin(h * ph) / h * (np.exp(-((f * h - (300 + 260 * op)) / 190) ** 2) + .5 * np.exp(-((f * h - 900) / 260) ** 2) + .16) for h in range(1, 16)); return (y * np.minimum(1, t * 9) * np.minimum(1, (1 - t) * 5)).astype(np.float32) / 1.6
def reverb(x, wet, L=2.4, seed=5):
    r = np.random.default_rng(seed); n = int(L * SR); e = np.exp(-np.arange(n) / SR * 3.2 / L * 1.9); h = np.stack([r.standard_normal(n) * e, r.standard_normal(n) * e], 1).astype(np.float32); h = filt(np.pad(h, ((0, SR), (0, 0))), 180, 4200); h /= np.sqrt((h ** 2).sum(0)); out = x.copy()
    for c in (0, 1): out[:, c] += wet * np.fft.irfft(np.fft.rfft(x[:, c]) * np.fft.rfft(h[:, c], NS), NS).astype(np.float32)
    return out
def make(name):
    import shows_events as ev
    rng = np.random.default_rng(1224 + len(name) * 7 + ord(name[0])); A = np.zeros((NS, 2), np.float32); t = np.arange(0, NS, 480) / SR; S = SEALVL[name]
    for c in (0, 1):                                                           # the sea, and it keeps the same time as the picture
        w = sum(a * (.5 + .5 * np.sin(6.2832 * t / p + f + c * .5)) ** 2 for p, a, f in ((9, 1., 0), (12, .8, 2), (15, .7, 4))) / 2.5; w = np.interp(np.arange(NS), np.arange(0, NS, 480), w, period=NS).astype(np.float32)
        A[:, c] += shaped(rng, 70, 520, .5) * (.35 + .65 * w) * .0145 * S + shaped(rng, 700, 4200, .7) * (.10 + .90 * w ** 1.6) * .0105 * S + shaped(rng, 50, 300, .9) * .0016
    B = Bus(); D = name in DARK
    if not D:
        t0 = 6.
        while t0 < DUR - 3: B.put(t0, gull(rng), rng.uniform(.006, .018), rng.uniform(-.7, .7)); t0 += rng.uniform(11, 38)
    elif name not in ('carolA', 'carolB'):                                     # a few crickets
        chirp = np.concatenate([np.sin(6.2832 * 4300 * np.arange(int(.018 * SR)) / SR) * np.hanning(int(.018 * SR)) if i % 2 == 0 else np.zeros(int(.016 * SR)) for i in range(7)]).astype(np.float32)
        for k, (p, g, pan) in enumerate(((1.25, .0040, .5), (1.5, .0032, -.6))):
            for i in range(int(DUR / p)): B.put(i * p + k * .4, chirp, g * (.6 + .4 * math.sin(i * .11 + k)), pan)
    ev.events(name, B, rng, sys.modules[__name__])
    ev_ = reverb(B.a, .10); out = A * 2.6 + ev_ * 2.6; db = lambda x: round(20 * math.log10(float(np.sqrt((x ** 2).mean())) + 1e-9), 1)
    if name in RADIO:
        M_ = Bus(); [tune(M_, k, at, 'radio', g[0] if g else 1., rng) for at, k, *g in RADIO[name]]; m = filt(M_.a, 210, 4600); m = np.tanh(m * 5) / 5; m = m * np.array((1.16, .84), np.float32); m = reverb(m, .22, 1.2) * 3.4; out += m
    else:
        M_ = Bus(); [tune(M_, k, a, 'choir', 1., rng) for a, b, k in PLAY[name]]; m = reverb(filt(M_.a, 90, 6000), .42, 2.6) * 1.05; out += m
    pk = np.abs(out).max(); out = out if pk < .86 else np.tanh(out / pk * 1.15) * .80; import soundfile as sf
    sf.write(f'{OUT}/{name}.wav', out, SR, subtype='PCM_16'); print(name, 'sea', db(A * 2.6), 'noises', db(ev_ * 2.6), 'music', db(m), 'before', round(float(pk), 2), 'peak', round(float(np.abs(out).max()), 3), 'rms', round(20 * math.log10(float(np.sqrt((out ** 2).mean()))), 1), 'dB')
if __name__ == '__main__': [make(n) for n in sys.argv[1:]]
