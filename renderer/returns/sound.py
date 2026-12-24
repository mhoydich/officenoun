"""the returns desk's film: a pluck for each arrow, a counter bell when it goes round, paper when they swap.   python3 sound.py out.wav"""
import sys, numpy as np, soundfile as sf
from scipy.signal import butter, lfilter
SR, DUR = 48000, 14.0; y = np.zeros(int(SR * (DUR + 3))); r = np.random.default_rng(26)
def add(at, x): i = int(at * SR); y[i:i + len(x)] += x
def tone(f, n, a=.004): t = np.arange(int(n * SR)) / SR; return t, np.minimum(1, t / a)
def pluck(at, f, g=.3, n=.9):
    t, e = tone(f, n); add(at, g * e * (np.sin(2 * np.pi * f * t) * np.exp(-t * 7) + .45 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t * 24) + .12 * np.sin(2 * np.pi * f * 9.2 * t) * np.exp(-t * 60)))
def bell(at, f=1568., g=.32, n=2.6):
    t, e = tone(f, n, .001); add(at, g * e * sum(a * np.sin(2 * np.pi * f * m * t + p) * np.exp(-t * d) for m, a, d, p in ((1, 1, 2.1, 0), (2.76, .5, 4.2, 1), (5.4, .24, 8, 2), (.5, .16, 2, 0))))
def pok(at, f=210., g=.34):
    t, e = tone(f, .16, .002); add(at, g * e * np.sin(2 * np.pi * (f * t + 40 * (1 - np.exp(-t * 40)) / 40)) * np.exp(-t * 34))
def paper(at, n=.34, g=.1):
    m = int(n * SR); x = (r.random(m) * 2 - 1) * np.where(r.random(m) < .05, 1, .16) * np.sin(np.linspace(0, np.pi, m)) ** .7; b, a = butter(2, 1500 / (SR / 2), 'high'); add(at, lfilter(b, a, x) * g)
def swish(at, n=.9, g=.07):
    m = int(n * SR); b, a = butter(2, [500 / (SR / 2), 2600 / (SR / 2)], 'band'); add(at, lfilter(b, a, r.normal(0, 1, m)) * np.sin(np.linspace(0, np.pi, m)) ** 2 * g)
NOTE = dict(G4=392., C5=523.25, D5=587.33, E5=659.25, G5=783.99, A5=880., C6=1046.5, E6=1318.5)
paper(.05, .5, .12); pok(.5, 170, .2)
for i in range(1, 6): pok(1.98 + i * .13, 190 + i * 16, .3); paper(2.03 + i * .13, .2, .06)
for t, n in zip((3.45, 3.95, 4.45, 4.95, 5.45), ('C5', 'D5', 'E5', 'G5', 'A5')): pluck(t + .04, NOTE[n], .3)
pluck(6.29, NOTE['G4'], .16, .5); [pluck(6.4 + k * .09, NOTE[n], .1 + k * .025, .4) for k, n in enumerate(('C5', 'D5', 'E5', 'G5', 'A5'))]
bell(6.87); pluck(6.87, NOTE['C6'], .3, 1.4)
swish(7.5, 1.2); [paper(7.52 + i * .03, .3, .05) for i in range(6)]
[pok(8.74 + i * .03, 150 + i * 9, .24) for i in range(6)]
for t, n in ((9.0, 'E5'), (9.0, 'C5'), (9.49, 'G5'), (9.49, 'D5'), (9.98, 'C6'), (9.98, 'E5')): pluck(t, NOTE[n], .2)
bell(10.24, 1318.5, .24); pluck(10.24, NOTE['C5'], .2, 1.6); pluck(10.24, NOTE['G5'], .16, 1.6)
b, a = butter(1, 300 / (SR / 2)); y += lfilter(b, a, np.random.default_rng(2).normal(0, 1, len(y))) * .004
y = y[:int(SR * DUR)]; y[-int(.4 * SR):] *= np.linspace(1, 0, int(.4 * SR)); y *= .7 / np.abs(y).max(); sf.write(sys.argv[1], np.stack([y, np.roll(y, 15)], 1).astype(np.float32), SR, subtype='PCM_16'); print('peak', np.abs(y).max())
