"""the sound: a close fire, a quiet room, a felt piano and a music box, and the voice.
everything is made on a circle as long as the reel, so the end runs straight into the beginning."""
import numpy as np
SR = 48000
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

# the tunes, all old enough to belong to everybody. (note, beats); 0 is a rest
SILENT = ([(67, 1.5), (69, .5), (67, 1), (64, 3), (67, 1.5), (69, .5), (67, 1), (64, 3), (74, 2), (74, 1), (71, 3), (72, 2), (72, 1), (67, 3),
           (69, 2), (69, 1), (72, 1.5), (71, .5), (69, 1), (67, 1.5), (69, .5), (67, 1), (64, 3), (69, 2), (69, 1), (72, 1.5), (71, .5), (69, 1), (67, 1.5), (69, .5), (67, 1), (64, 3),
           (74, 2), (74, 1), (77, 1.5), (74, .5), (71, 1), (72, 3), (76, 3), (72, 1), (67, 1), (64, 1), (67, 1.5), (65, .5), (62, 1), (60, 5)],
          3, 0, [48, 48, 48, 48, 43, 43, 48, 48, 41, 41, 48, 48, 41, 41, 48, 48, 43, 43, 48, 48, 48, 43, 48])      # beats in a bar, pickup, bass by bar
MIDWINTER = ([(69, 1.5), (70, .5), (72, 1), (69, 1), (67, 2), (65, 2), (67, 1.5), (69, .5), (67, 1), (62, 1), (67, 4),
              (69, 1.5), (70, .5), (72, 1), (69, 1), (67, 2), (65, 2), (67, 1), (69, 1), (67, 1.5), (65, .5), (65, 4),
              (70, 1.5), (69, .5), (70, 1), (72, 1), (74, 1), (74, 1), (69, 2), (72, 1), (69, 1), (67, 1), (65, 1), (64, 4),
              (69, 1.5), (70, .5), (72, 1), (69, 1), (67, 2), (65, 2), (67, 1), (69, 1), (67, 1.5), (65, .5), (65, 6)],
             4, 0, [41, 46, 43, 48, 41, 46, 48, 41, 46, 50, 41, 48, 41, 46, 48, 41])
GREEN = ([(69, 1), (72, 2), (74, 1), (76, 1.5), (77, .5), (76, 1), (74, 2), (71, 1), (67, 1.5), (69, .5), (71, 1), (72, 2), (69, 1), (69, 1.5), (68, .5), (69, 1), (71, 2), (68, 1), (64, 2), (69, 1),
          (72, 2), (74, 1), (76, 1.5), (77, .5), (76, 1), (74, 2), (71, 1), (67, 1.5), (69, .5), (71, 1), (72, 1.5), (71, .5), (69, 1), (68, 1.5), (66, .5), (68, 1), (69, 6),
          (79, 3), (79, 1.5), (78, .5), (76, 1), (74, 2), (71, 1), (67, 1.5), (69, .5), (71, 1), (72, 2), (69, 1), (69, 1.5), (68, .5), (69, 1), (71, 2), (68, 1), (64, 3),
          (79, 3), (79, 1.5), (78, .5), (76, 1), (74, 2), (71, 1), (67, 1.5), (69, .5), (71, 1), (72, 1.5), (71, .5), (69, 1), (68, 1.5), (66, .5), (68, 1), (69, 6)],
         3, 1, [45, 48, 43, 43, 45, 41, 40, 40, 45, 48, 43, 43, 45, 40, 45, 45, 48, 48, 43, 43, 45, 45, 40, 40, 48, 48, 43, 43, 45, 40, 45])
AULD = ([(60, 1), (65, 1.5), (65, .5), (65, 1), (69, 1), (67, 1.5), (65, .5), (67, 1), (69, 1), (65, 1.5), (65, .5), (69, 1), (72, 1), (74, 3), (74, 1),
         (72, 1.5), (69, .5), (69, 1), (65, 1), (67, 1.5), (65, .5), (67, 1), (69, 1), (65, 1.5), (62, .5), (62, 1), (60, 1), (65, 3), (74, 1),
         (72, 1.5), (69, .5), (69, 1), (65, 1), (67, 1.5), (65, .5), (67, 1), (74, 1), (72, 1.5), (69, .5), (69, 1), (72, 1), (74, 3), (74, 1),
         (72, 1.5), (69, .5), (69, 1), (65, 1), (67, 1.5), (65, .5), (67, 1), (69, 1), (65, 1.5), (62, .5), (62, 1), (60, 1), (65, 6)],
        4, 1, [41, 48, 41, 46, 41, 48, 46, 41, 41, 48, 41, 46, 41, 48, 46, 41])
ORDER = [(SILENT, 66, 'felt', 0), (MIDWINTER, 58, 'box', 12), (GREEN, 76, 'felt', 0), (AULD, 62, 'felt', 0)]


def programme(k, seconds=360):
    """the same four tunes, starting with a different one each reel, and only fire in between"""
    o = ORDER[k % 4:] + ORDER[:k % 4]; long = [sum(d for _, d in q[0][0]) * 60 / q[1] for q in o]
    gap = (seconds - 7 - 12 - sum(long)) / 3; at, out = 7.0, []
    for q, d in zip(o, long): out.append((at, *q)); at += d + gap
    return out


PROGRAMME = programme(0)
CLIP = [(.6, SILENT, 74, 'felt', 0)]


class Bus:
    def __init__(s, n): s.n, s.a = n, np.zeros((n, 2), np.float32)

    def put(s, t, x, g=1.0, pan=0.0):
        """t in seconds; whatever runs off the end comes back at the start"""
        i = int(t * SR) % s.n
        l, r = g * np.cos((pan + 1) * np.pi / 4) * 1.414, g * np.sin((pan + 1) * np.pi / 4) * 1.414
        x = x[:s.n]
        k = min(len(x), s.n - i)
        s.a[i:i + k, 0] += x[:k] * l; s.a[i:i + k, 1] += x[:k] * r
        if k < len(x): s.a[:len(x) - k, 0] += x[k:] * l; s.a[:len(x) - k, 1] += x[k:] * r


def shaped(n, rng, lo, hi, order=2, tilt=0.0):
    """noise through a filter on a circle. comes out with rms 1"""
    f = np.fft.rfft(rng.standard_normal(n).astype(np.float32))
    w = np.maximum(np.fft.rfftfreq(n, 1 / SR), 1.0).astype(np.float32)
    f *= (1 / (1 + (lo / w) ** (2 * order)) / (1 + (w / hi) ** (2 * order)) * (w / 1000) ** -tilt).astype(np.float32)
    y = np.fft.irfft(f, n).astype(np.float32)
    return y / np.sqrt(np.mean(y ** 2))


def slow(n, rng, every, lo, hi):
    """a lazy wobble between lo and hi that meets itself"""
    k = max(4, int(n / SR / every))
    v = rng.random(k)
    x = np.arange(0, n, 480) / n * k
    y = np.interp(x, np.arange(k + 1), np.append(v, v[0]))
    y = lo + (hi - lo) * y
    return np.interp(np.arange(n), np.arange(0, n, 480), y, period=n).astype(np.float32)


def burst(rng, dur, lo, hi, decay, attack=.0004):
    n = int(dur * SR)
    m = 4096 if n <= 4096 else 1 << int(np.ceil(np.log2(n)))
    f = np.fft.rfft(rng.standard_normal(m)); w = np.maximum(np.fft.rfftfreq(m, 1 / SR), 1)
    f /= (1 + (lo / w) ** 4) * (1 + (w / hi) ** 4)
    x = np.fft.irfft(f, m)[:n]
    t = np.arange(n) / SR
    x *= np.minimum(1, t / attack) * np.exp(-t / decay)
    x *= np.minimum(1, (n - np.arange(n)) / 64)
    return (x / (np.abs(x).max() + 1e-9)).astype(np.float32)


def fire_bed(seconds):
    n = int(seconds * SR)
    rng = np.random.default_rng(1224)
    B = Bus(n)
    breathe = slow(n, rng, 3.7, .6, 1.25) * slow(n, rng, 11, .8, 1.15)
    for ch in (0, 1):
        B.a[:, ch] += shaped(n, rng, 45, 240, tilt=.6) * breathe * .0175           # the low breathing roar
        B.a[:, ch] += shaped(n, rng, 250, 900, tilt=.5) * slow(n, rng, .45, .25, 1.2) * breathe * .0040   # flames flapping
        B.a[:, ch] += shaped(n, rng, 2500, 9000) * slow(n, rng, 2.2, 0, 1) ** 3 * .0022                   # sap
        B.a[:, ch] += shaped(n, rng, 60, 1400, tilt=.9) * .0015                    # the room
    small = [burst(rng, .012, lo, lo * 3.2, rng.uniform(.0006, .0022)) for lo in rng.uniform(1100, 3600, 48)]
    mid = [burst(rng, .05, lo, lo * 4, rng.uniform(.003, .008)) for lo in rng.uniform(600, 2200, 20)]
    t = 0.0
    while t < seconds:                                                             # crackles come in little families
        t += rng.exponential(.34)
        pan = rng.uniform(-.45, .45); g = .022 * np.exp(rng.normal(0, .75))
        for k in range(int(rng.integers(1, 8))):
            B.put(t + rng.uniform(0, .22), small[rng.integers(48)], min(.14, g * rng.uniform(.3, 1.1)), pan + rng.uniform(-.1, .1))
        if rng.random() < .22: B.put(t, mid[rng.integers(20)], min(.12, g * 1.5), pan)
    t = 1.3
    while t < seconds:                                                             # and now and then a proper pop
        pan = rng.uniform(-.4, .4); g = rng.uniform(.07, .17)
        f = rng.uniform(260, 900); q = np.arange(int(.09 * SR)) / SR
        body = (np.sin(2 * np.pi * f * q) * np.exp(-q / .012) * np.minimum(1, q / .0004)).astype(np.float32)
        B.put(t, body, g * .5, pan); B.put(t, mid[rng.integers(20)], g * .72, pan)
        if rng.random() < .45:
            for k in range(int(rng.integers(3, 12))): B.put(t + .03 + rng.uniform(0, .6) ** 1.4, small[rng.integers(48)], g * rng.uniform(.1, .45), pan)
        t += rng.uniform(2.2, 8.5)
    t = 17.0
    while t < seconds - 4:                                                         # the odd long hiss
        d = rng.uniform(.7, 2.0); x = burst(rng, d, 3200, 9500, d * .5, d * .3)
        x *= (np.sin(np.pi * np.arange(len(x)) / len(x)) ** 1.3).astype(np.float32)
        B.put(t, x, rng.uniform(.008, .018), rng.uniform(-.3, .3))
        t += rng.uniform(16, 44)
    return B.a


def felt(m, vel=1.0):
    f = hz(m); tau = 1.7 * (330 / f) ** .45
    t = np.arange(int(SR * min(5.5, tau * 3.2))) / SR
    y = np.zeros_like(t)
    for h, a in ((1, 1.0), (2, .34), (3, .13), (4, .055), (5, .022), (6, .01)):
        fh = f * h * np.sqrt(1 + .00035 * h * h)
        y += a * np.sin(2 * np.pi * fh * t) * np.exp(-t / (tau / h ** .7))
        if h < 3: y += a * .45 * np.sin(2 * np.pi * fh * 1.0016 * t + 1) * np.exp(-t / (tau * 1.5 / h))
    y *= (1 - np.exp(-t / .011)) * np.minimum(1, (len(t) - np.arange(len(t))) / (SR * .25))
    k = int(.03 * SR); r = np.random.default_rng(m)
    thump = np.convolve(r.standard_normal(k), np.ones(60) / 60, 'same') * np.exp(-t[:k] / .006)
    y[:k] += thump * .5
    return (y * vel / 1.6).astype(np.float32)


def box(m, vel=1.0):
    f = hz(m)
    t = np.arange(int(SR * 2.8)) / SR
    y = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t / d) for r, a, d in ((1, 1.0, .9), (2.0, .1, .5), (3.01, .09, .25), (6.27, .11, .07), (1.003, .35, 1.2)))
    y *= np.minimum(1, t / .0015) * np.minimum(1, (len(t) - np.arange(len(t))) / (SR * .2))
    return (y * vel / 1.7).astype(np.float32)


def music(n, programme):
    B = Bus(n)
    rng = np.random.default_rng(18)
    for start, (notes, bar, pickup, bass), bpm, kind, up in programme:
        beat = 60 / bpm
        total = sum(d for _, d in notes) * beat
        if start + total + 3 > n / SR and programme is not CLIP: continue
        at = 0.0
        ins = felt if kind == 'felt' else box
        for i, (m, d) in enumerate(notes):
            t = start + at * beat + rng.normal(0, .011) + (.12 * beat * max(0, i - len(notes) + 5))     # slowing at the end
            if t > n / SR - (3 if programme is CLIP else 0): break
            if m: B.put(t, ins(m + up, rng.uniform(.82, 1.0) * (1.08 if abs((at - pickup) % bar) < .01 else .9)), .050 if kind == 'felt' else .030, .12 if kind == 'felt' else -.15)
            at += d
        for k, m in enumerate(bass):                                               # the other hand, barely
            t = start + (pickup + k * bar) * beat
            if t > n / SR - (3 if programme is CLIP else 0): break
            B.put(t + rng.uniform(0, .02), felt(m + (0 if kind == 'felt' else 12), .8), .030, -.22)
            if k % 2 == 1: B.put(t + beat * 1.02, felt(m + 7 + (0 if kind == 'felt' else 12), .6), .022, -.1)
    return B.a


def reverb(x, wet=.3, length=2.2):
    rng = np.random.default_rng(3)
    n = len(x); k = int(length * SR)
    t = np.arange(k) / SR
    out = x.copy()
    for ch in (0, 1):
        ir = rng.standard_normal(k) * np.exp(-t / .48)
        ir = np.convolve(ir, np.ones(9) / 9, 'same'); ir[:int(.018 * SR)] = 0
        ir /= np.sqrt((ir ** 2).sum())
        h = np.zeros(n, np.float32); h[:min(k, n)] = ir[:n]
        out[:, ch] += wet * np.fft.irfft(np.fft.rfft(x[:, ch]) * np.fft.rfft(h), n).astype(np.float32)
    return out


def mix(seconds, sheets, log_at, programme):
    n = int(seconds * SR)
    rng = np.random.default_rng(31)
    bed = fire_bed(seconds)
    tunes = reverb(music(n, programme), .42)
    say = Bus(n); fx = Bus(n)
    duck = np.ones(n, np.float32)
    crinkle = [burst(rng, .014, lo, lo * 3, .0016) for lo in rng.uniform(1800, 5000, 24)]

    def dip(a, b, to):
        i, j, r = int(a * SR), int(b * SR), int(.6 * SR)
        i, j = max(0, i - r), min(n, j + r)
        if j <= i: return
        e = np.ones(j - i, np.float32) * to
        r = min(r, len(e) // 2)
        e[:r] = np.linspace(1, to, r); e[-r:] = np.linspace(to, 1, r)
        duck[i:j] = np.minimum(duck[i:j], e)

    def steps(a, b, pan0, pan1, g):
        t = a
        while t < b:
            u = (t - a) / max(.01, b - a)
            fx.put(t, burst(rng, .07, 90, 520, .014, .004), g, pan0 + (pan1 - pan0) * u)
            t += .36

    for q in sheets:
        t0 = q.t0
        steps(t0 + .3, t0 + q.wi, -.9, -.6, .045)
        for k in range(26): fx.put(t0 + .2 + rng.uniform(0, q.wi), crinkle[rng.integers(24)], .012 * rng.random(), -.7)
        if q.v is not None:
            say.put(t0 + q.v0, q.v.astype(np.float32), .9, -.12)
            dip(t0 + q.v0, t0 + q.v0 + len(q.v) / SR, .42)
        d = .9
        sw = burst(rng, d, 350, 2600, 1.0, .25) * (np.sin(np.pi * np.arange(int(d * SR)) / (d * SR)) ** 2).astype(np.float32)
        fx.put(t0 + q.toss + .15, sw, .035, -.35)
        fx.put(t0 + q.land, burst(rng, .16, 500, 3500, .03, .002), .07, 0)
        for k in range(230):                                                       # it catches, and crinkles
            u = rng.beta(1.6, 2.4) * 2.8
            fx.put(t0 + q.land + u, crinkle[rng.integers(24)], .045 * rng.random() ** 2 * (1 - u / 3.2), rng.uniform(-.2, .2))
        d = 2.6                                                                    # whoomp
        w = burst(rng, d, 50, 420, .55, .16)
        tt = np.arange(len(w)) / SR
        low = (np.sin(2 * np.pi * np.cumsum(46 + 30 * np.exp(-tt / .25)) / SR) * np.minimum(1, tt / .09) * np.exp(-tt / .42)).astype(np.float32)
        fx.put(t0 + q.land + .5, w, .12, 0); fx.put(t0 + q.land + .5, low, .085, 0)
        a = burst(rng, 3.2, 600, 5000, 1.1, .35)
        fx.put(t0 + q.land + .55, a, .028, 0)                                      # up the chimney
        dip(t0 + q.land + .2, t0 + q.land + 2.0, .6)
        steps(t0 + q.toss + 1.8, t0 + q.toss + 4.0, -.6, -.95, .035)
    if log_at is not None:
        steps(log_at - 2.6, log_at - .2, .8, .35, .04); steps(log_at + 2.5, log_at + 4.7, .35, .8, .035)
        q_ = np.arange(int(.4 * SR)) / SR
        for dt, g, f in ((.9, .2, 96), (1.04, .09, 132)):
            knock = ((np.sin(2 * np.pi * f * q_) + .5 * np.sin(2 * np.pi * f * 2.7 * q_) * np.exp(-q_ / .02)) * np.exp(-q_ / .07) * np.minimum(1, q_ / .002)).astype(np.float32)
            fx.put(log_at + dt, knock, g * .6, .1)
        for k in range(60): fx.put(log_at + .95 + rng.exponential(.6), crinkle[rng.integers(24)], .06 * rng.random() ** 2, rng.uniform(-.25, .25))
        w = burst(rng, 1.6, 60, 500, .4, .12); fx.put(log_at + .92, w, .075, .05)
    y = bed * 1.15 * (.35 + .65 * duck)[:, None]
    y += tunes * duck[:, None]
    y += fx.a
    y += reverb(say.a, .10, 1.2)
    y *= GAIN
    hard = np.abs(y) > .55                                                         # the loudest pops get rounded off
    y[hard] = np.sign(y[hard]) * (.55 + .27 * np.tanh((np.abs(y[hard]) - .55) / .27))
    if programme is CLIP:
        y *= .71                                                               # a post has more talking in it
        f = int(.12 * SR); y[:f] *= np.linspace(0, 1, f)[:, None]; f = int(.8 * SR); y[-f:] *= np.linspace(1, 0, f)[:, None]
    return y


GAIN = 2.26
