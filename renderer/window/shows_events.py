"""the noises that go with what happens. times match shows.py."""
import math
import numpy as np
PLANES = dict(dayA=[(100, 46)], dayB=[(102, 46)], gold=[(210, 44)], set1=[(236, 46)], dusk=[(132, 44)], eveA=[(82, 44), (280, 46)], eveB=[(120, 46), (308, 44)], sleigh=[(60, 44)], nightA=[(90, 46), (200, 44)], dawn=[(150, 44)], morn=[(132, 46)], box=[(190, 46)], water=[(220, 46)], off=[(90, 44)])
for a, b in (('dayAl', 'dayA'), ('dayBl', 'dayB')): PLANES[a] = PLANES[b]
def events(name, B, rng, s):
    for t, d in PLANES.get(name, []): B.put(t, s.swell(rng, d, 60, 420, 1.3), .012, .3)
    base = name[:-1] if name in ('dayAl', 'dayBl') else name
    if base == 'dayA':                                                      # the whale, saying something long
        n = int(4.2 * s.SR); u = np.arange(n) / n; f = 150 * (1 + .5 * np.sin(np.pi * u) ** 2 - .25 * u); B.put(163, (np.sin(6.2832 * np.cumsum(f) / s.SR) * np.sin(np.pi * u) ** .8).astype(np.float32), .020, .2); B.put(160.6, s.burst(rng, 1.4, 900, 6000, .35, .12), .030, .2)
        for i in range(9): B.put(296 + i * 4.7 + rng.uniform(0, 1.4), quack(s, 1.25 if i % 3 == 2 else 1), .016, -.4 + i * .1)
    if base == 'dayB': B.put(74, s.swell(rng, 17, 300, 2600, 1.1), .012, .1); [B.put(132 + i * .91 + rng.uniform(0, .02), s.burst(rng, .14, 90, 700, .03), .030, -.8 + i * .037) for i in range(44)]
    if base == 'set2':
        for i in range(7): B.put(138.2 + i * .62, s.burst(rng, .09, 800, 5200, .012), .11, .25); B.put(138.2 + i * .62 + .02, s.burst(rng, .09, 700, 4200, .014), .07, .3)
        B.put(143.2, s.bell(1568, 1.6), .04, .3)
    if base == 'cows':
        P = [523, 587, 659, 494, 554, 698, 622, 466]
        for i in range(8):
            t0 = 6 + i * 14.5 + (14 if i == 7 else 0); hold = 16 if i == 7 else 0; t = t0
            while t < t0 + 62 + hold:
                u = t - t0; still = hold and 34 < u < 34 + hold; v = u if u < 34 or not hold else 34 if still else u - hold; e = math.sin(math.pi * min(1, max(0, v / 62))) ** .7
                B.put(t, s.bell(P[i] * rng.uniform(.99, 1.01), 1.1), .050 * e * rng.uniform(.5, 1), .8 - 1.6 * v / 62); t += rng.uniform(1.6, 3.4) if still else rng.uniform(.42, 1.1)
        for t, p in ((52, .3), (118, -.2), (163, .1), (236, -.5)): B.put(t, s.moo(rng), .055, p)
    if base == 'sleigh':
        for i in range(150):
            t = 286 + i * .3; e = math.exp(-((t - 312) / 11) ** 2); [B.put(t + rng.uniform(0, .012), s.bell(f, .35), .017 * e * (1 if i % 2 == 0 else .5), -.8 + 1.6 * min(1, max(0, (t - 294) / 34))) for f in (3136, 3951, 4699)]
    if base == 'midnight': B.put(250, s.bell(2093, 2.6), .06, -.5); B.put(250.05, s.bell(3136, 2.), .03, -.5)
    if base == 'nightA': [B.put(t, hoot(s), .020, .1) for t in (12, 146, 300)]
    if base == 'dawn': B.put(42, rooster(s), .022, -.3)
    if base == 'box':
        for i, t in enumerate((62, 130, 168, 204, 236, 260)): B.put(t - .5, s.swell(rng, .7, 1800, 8000, .8), .012, .4); B.put(t, s.burst(rng, .2, 260 + i * 90, 1600 + i * 500, .03), .10, .4); B.put(t + .02, s.box(72 + 2 * i), .03, .4)
        B.put(309, s.swell(rng, 9, 1500, 6000, 1), .008, .4)
    if base == 'water': B.put(41, s.swell(rng, 212, 900, 5200, .12), .010, .5); [B.put(rng.uniform(42, 251), s.bell(rng.uniform(900, 2200), .12), rng.uniform(.004, .012), .5) for _ in range(420)]
    if base == 'off': [B.put(170 + i * 5, s.burst(rng, .05, 900, 5000, .006), .06, -.7 + i * .1) for i in range(14)]
    if base == 'sunup': B.put(108, s.bell(1046, 3.), .03, -.4)
def quack(s, up): n = int(.16 * s.SR); u = np.arange(n) / n; f = 620 * up * (1 - .24 * u); ph = 6.2832 * np.cumsum(f) / s.SR; return (sum(np.sin(h * ph) / h ** .6 for h in range(1, 7)) * np.sin(np.pi * u) ** .6 / 3).astype(np.float32)
def hoot(s):
    o = []
    for d, f, g in ((.24, 392, .3), (.16, 0, 0), (.5, 370, .4)): n = int(d * s.SR); u = np.arange(n) / n; o.append(np.sin(6.2832 * f * np.arange(n) / s.SR) * np.sin(np.pi * u) ** .8 if f else np.zeros(n)); o.append(np.zeros(int(g * .2 * s.SR)))
    return np.concatenate(o).astype(np.float32)
def rooster(s):
    o = []
    for d, a, b in ((.18, 520, 700), (.16, 700, 640), (.24, 760, 900), (.8, 880, 560)): n = int(d * s.SR); u = np.arange(n) / n; ph = 6.2832 * np.cumsum(a + (b - a) * u) / s.SR; o.append(sum(np.sin(h * ph) / h for h in range(1, 6)) * np.sin(np.pi * u) ** .5 / 2)
    return np.concatenate(o).astype(np.float32)
