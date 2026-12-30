"""Everything that gets hit, shaken or snapped.

Each function gives back one go at it: mono, 48 kHz, starting straight away. `r` is the dice, so no two are the same. `hard` goes from nought to about one, and harder is brighter as well as louder.
There are two brushes at the end. The jam hasn't got any, and in the tunes people win by they're turned all the way down.
"""
import math
import numpy as np
from scipy import signal
from room import SR, band, burst, db, dice, fade, glide, hit, ring, secs

PI = math.pi
def add(x, y, at=0.0, gain=1.0):
    i = secs(at); m = min(len(y), len(x) - i)
    if m > 0: x[i:i + m] += y[:m] * gain
    return x
def about(r, x, much=0.04): return np.asarray(x, float) * (1 + r.normal(0, much, np.shape(x)))
def top_of(x): return x / (np.abs(x).max() + 1e-12)


def modes(f, a, t60, n, r, ms=1.0, wobble=0.012, all_over=False):
    """A thing with its own notes, hit by something that stays on it for `ms`. `all_over` is when it's hit in lots of places at once: that pushes some of its notes one way and some the other.
    (All of them the same way is one big click, with a drum somewhere behind it.)"""
    f = about(r, f, wobble); a = np.asarray(a, float) * db(r.normal(0, 1.5, len(f)))
    if all_over: a = a * np.r_[1, r.choice([-1, 1], len(f) - 1)]
    return ring(f, a, about(r, t60, 0.06), n, r.uniform(-0.5, 0.5, len(f)), hit(ms))

def skin(f, a, t60, n, r, ms, starts, settles):
    """A drum's skin. Hit it and it's tighter for a moment, so it starts sharp and comes down."""
    x = modes(f, a, t60, n, r, ms, 0.006); t = np.arange(n) / SR
    return glide(x, 1 + (starts - 1) * np.exp(-t / settles))

def cloud(n, times, sizes, lo, hi, t60, r):
    """Lots of little hits, each with its own small puff."""
    p = np.zeros(n)
    for t, s in zip(times, sizes):
        i = int(t * SR)
        if 0 <= i < n: p[i] += s * r.choice([-1, 1])
    m = secs(t60 * 1.2); puff = band(r.standard_normal(m) * np.exp(-6.9078 * np.arange(m) / SR / t60), lo, hi)
    return signal.oaconvolve(p, puff)[:n]

def drifts(n, how_fast, r, deep):
    """Something that comes and goes by itself, about one, and never evenly: slow wobbles are bigger than quick ones, the way they are in a hand. `deep` is in dB."""
    k = np.fft.rfftfreq(max(n, 1024), 1 / SR); s = np.where((k > 0.5) & (k < how_fast * 4), 1 / np.sqrt(np.maximum(k, 1)), 0) * np.exp(-(k / how_fast) ** 2)
    y = np.fft.irfft(s * np.exp(1j * r.uniform(0, 2 * PI, len(k))), max(n, 1024))[:n]; return db(deep * y / (y.std() + 1e-12))


# ================================================================ the kick and the tom, felt on skin

# A round skin's notes, against its lowest. Everything with a skin on uses these
SKIN = np.array([1, 1.59, 2.14, 2.30, 2.65, 2.92])

# low: the bottom note (Hz). mid: how much there is of the ones above. rings: how long the bottom one lasts (s). touch: how long the beater stays on (ms). sharp: how far above
# its note it starts, and settles, how quickly that's over (s). shell: how big the wooden part is, and knock, how much of that you hear. felt: the beater's own small noise
KICK = dict(low=60, mid=0.62, rings=0.48, touch=4.4, sharp=1.33, settles=0.035, shell=1.0, knock=0.05, felt=0.13)
# The same foot four times: straight, pressed into the skin and left there, a bit eager, and only just. Each number's times the one above, and `again` is the beater touching a second time (dB)
FEET = (dict(), dict(low=0.985, rings=0.74, touch=1.20, knock=0.7, felt=0.6), dict(low=1.014, touch=0.86, knock=2.0, felt=1.45, sharp=1.02), dict(low=0.996, rings=1.12, touch=1.10, knock=1.2, felt=0.8, mid=0.82, again=-23))

def felt_kick(hard=0.8, r=None, foot=0):
    """A felt beater on a small wooden drum. The bottom note's for the floor. The ones above it are nearly as loud, and they're what a television can say, with a bit of knock from the shell."""
    r = r or dice('felt kick', hard); n = secs(0.50); F = FEET[foot % 4]; K = {k: v * F.get(k, 1) for k, v in KICK.items()}
    x = top_of(skin(K['low'] * SKIN, np.r_[1, K['mid'] * np.array([1, .8, .6, .45, .3])], K['rings'] * np.array([1, .6, .45, .4, .34, .3]), n, r, K['touch'] * (1.12 - 0.15 * hard), 1 + (K['sharp'] - 1) * (0.7 + 0.35 * hard), K['settles']))
    shell = top_of(modes(K['shell'] * np.array([171, 243, 322, 448, 607]), [.50, .46, .34, .24, .13], [.120, .105, .085, .060, .045], secs(0.18), r, 1.9)); x = add(x, shell, 0.0006, K['knock'])
    x = add(x, burst(secs(0.03), 700, 2300, 0.010, r), 0, K['felt'] * (0.3 + 0.9 * hard))
    if 'again' in F: at = r.uniform(0.030, 0.042); x = add(x, shell, at, db(F['again'])); x = add(x, burst(secs(0.02), 500, 1700, 0.009, r), at, db(F['again']) * 0.5)
    return fade(x, 0.0004, 0.06) * (0.3 + 0.7 * hard)

TOM = dict(low=120, mid=0.55, rings=0.66, touch=4.8, sharp=1.15, settles=0.024, shell=1.04, knock=0.09, felt=0.011)          # the same numbers as KICK's

def felt_tom(hard=0.8, r=None):
    """The same small drums, one along, with a soft mallet."""
    r = r or dice('felt tom', hard); n = secs(0.80); K = TOM
    x = top_of(skin(K['low'] * SKIN, np.r_[1, K['mid'] * np.array([1, .8, .6, .45, .3])], K['rings'] * np.array([1, .6, .45, .4, .34, .3]), n, r, K['touch'] * (1.28 - 0.35 * hard), 1 + (K['sharp'] - 1) * (0.6 + 0.5 * hard), K['settles']))
    x = add(x, top_of(modes(K['shell'] * np.array([228, 341, 470, 640]), [.5, .4, .28, .16], [.10, .08, .06, .04], secs(0.15), r, 1.6)), 0, K['knock']); x = add(x, burst(secs(0.04), 250, 2400, 0.016, r), 0, K['felt'])
    return fade(x, 0.0004, 0.08) * (0.3 + 0.7 * hard)


# ================================================================ the drum

def flicker(n, how_fast, r):
    """Something that comes and goes all by itself, from nought to one."""
    k = max(2, int(n / SR * how_fast) + 2); return np.interp(np.arange(n), np.linspace(0, n, k), np.clip(np.abs(r.normal(0, 0.55, k)), 0, 1))

# How it's tapped. touch: for how long (ms). buzz: how much you hear of the wires under it, landing, and after: how much of what they say once they have. rim: how much of the wooden rim. Tapped softly, they hardly leave the skin
TAPPED = dict(touch=1.1, buzz=0.21, after=1.0, rim=0.16)
SOFTLY = dict(touch=1.4, buzz=0.12, after=0.35, rim=0.10)

def snare(hard=0.8, r=None, how=TAPPED):
    """A small dead drum, tapped, with twenty-eight wires against its bottom skin. Nothing's dragged. It's the one in the call, too."""
    r = r or dice('snare', hard); n = secs(0.46); t = np.arange(n) / SR; touch, buzz, after, rim = (how[k] for k in ('touch', 'buzz', 'after', 'rim'))
    when = np.sort(r.gamma(1.6, 0.00275, 28)); when -= when[0]; size = r.uniform(0.3, 1, 28); size /= size.sum()
    p = np.zeros(secs(0.04)); np.add.at(p, np.minimum((when * SR).astype(int), len(p) - 1), size)
    x = top_of(signal.oaconvolve(modes([200, 311, 367, 447, 574, 706, 869], [1, .7, .6, .45, .35, .25, .18], [.121, .093, .084, .070, .056, .042, .033], n, r, touch), p)[:n]) * 0.55
    x = x + top_of(cloud(n, when, size, 1500, 9500, 0.024, r)) * buzz; x = add(x, burst(n, 1860, 8800, 0.29, r, 0.003), 0.002, 0.15 * after)
    x = x + band(r.standard_normal(n), 2600, 7800) * np.interp(t, [0, .02, .07, .15, .23, 1], [0, .1, 1, .55, 0, 0]) * (0.55 + 0.45 * flicker(n, 140, r)) * (0.020 * after)
    x = add(x, top_of(modes([462, 884, 1430, 2380, 3650], [.8, 1, .75, .5, .25], [.055, .045, .030, .020, .012], secs(0.1), r, 0.5)), r.uniform(0, 0.002), rim)
    return fade(x, 0.0003, 0.05) * (0.25 + 0.75 * hard)


# ================================================================ the shaker

# grains, over: how many bits of rice, and how long they take to slide across and land (ms). low, high: their own noise (Hz). lasts: how long each one's heard (ms). box: how much of the wooden box. late: how much later the last ones are
RICE = dict(grains=230, over=8.5, low=2100, high=7600, lasts=9.0, box=0.52, late=2.6)
STROKES = (dict(), dict(over=1.20, box=1.1, grains=0.85), dict(over=0.86, box=0.85, high=0.93), dict(over=1.42, box=1.2, grains=1.1, high=0.90))         # there, back, a short one and a lazy one

def rice_shaker(hard=0.7, r=None, i=0):
    """Rice in a wooden matchbox with a bit of felt in the end of it: it all slides across and lands, more or less together. There's no edge on it: the first few grains get there softly and the rest pile up behind."""
    r = r or dice('rice', hard, i); n = secs(0.20); W = STROKES[i % 4]; S = {k: v * W.get(k, 1) for k, v in RICE.items()}; many = int(S['grains'] * (0.75 + 0.4 * hard))
    when = r.gamma(S['late'], S['over'] / 1000 * (1.15 - 0.3 * hard), many); when -= np.sort(when)[3]; when = np.abs(when); size = r.gamma(1.7, 1, many)
    x = cloud(n, when, size, S['low'], S['high'], S['lasts'] / 1000, r) + 0.42 * cloud(n, when, size, 3300, 5200, 0.012, r)
    x = x + S['box'] * cloud(n, when[::2], size[::2], 620, 1700, 0.016, r); x = band(x, None, 9000, 1)
    return fade(x, 0.0012, 0.04) * (0.25 + 0.75 * hard)


# ================================================================ two fingers

# hollow: the note of the air under them (Hz), and rounds: how many times it goes round before it's gone. skin: the slap of the finger landing. slide: the bit before that, off the thumb. rest: the other fingers, a moment later.
# small: a hand's too small to say anything lower than this (Hz)
SNAP = dict(hollow=2900, rounds=8, skin=0.35, slide=0.05, rest=0.05, small=800)
HANDS = ((1.0, 1.0), (0.90, 1.15), (1.09, 0.85), (0.96, 1.05))      # how high it is against that, and how long the slap lasts. It's one hand, but it never closes the same way twice

def snap(hard=0.8, r=None, i=0):
    """The longest finger slides off the thumb and lands at the bottom of it, and the air it shuts in there pops. All of that's over in a hundredth of a second, and there's nothing low in it. (Give it a thump and it's a knock on a door. Give it a note that lasts and it's a woodblock.)"""
    r = r or dice('snap', hard, i); n = secs(0.12); high, slap = HANDS[i % 4]; f = SNAP['hollow'] * high * np.array([1, 1.95, 2.9, 0.62]); q = SNAP['rounds'] * np.array([1, 1.1, 1.2, 0.7])
    p = np.zeros(secs(0.004)); p[0] = 1; p[secs(r.uniform(0, 0.0009))] += r.uniform(0.25, 0.8)                                            # the pad of a finger doesn't land all at once
    pop = glide(ring(f, [1, .42, .2, .30], 2.2 * q / f, n, r.uniform(-.4, .4, 4), hit(0.22)), 1 - 0.10 * np.exp(-np.arange(n) / SR / 0.0015))      # and the hollow gets smaller as it does, so it goes up
    x = top_of(signal.oaconvolve(p, pop)[:n]) + SNAP['skin'] * top_of(signal.oaconvolve(p, burst(n, 1300, 7000, 0.0075 * slap, r, 0.0002))[:n])
    m = secs(0.0022); y = np.zeros(n + m); y[:m] = top_of(band(r.standard_normal(m + 300), 1800, 7500)[300:]) * SNAP['slide'] * np.linspace(.4, 1, m); y = add(y, x, m / SR)
    y = add(y, burst(secs(0.03), 900, 4500, 0.012, r, 0.003), m / SR + r.uniform(0.012, 0.020), SNAP['rest']); return fade(band(y, SNAP['small'], None), 0.0002, 0.03) * (0.25 + 0.75 * hard)


# ================================================================ two brushes, for the winning tunes and nothing else

# A fourteen inch drum with a rough white coat on its skin, not tight, with a bit of cloth on it. Its two skins push the air between them, so the lowest note's there twice. Hz, how much, seconds
HEAD = ((183, 318, 281, 402, 447, 521, 628, 745, 893, 1064, 1270), (.80, .56, .66, .46, .48, .34, .31, .24, .19, .15, .11), (.105, .088, .082, .070, .066, .056, .047, .039, .032, .026, .021))

def head(p, r, ms=0.8, dead=1.0):
    """What the drum says to a lot of small pushes. `dead` under one is a hand or a brush left lying on it."""
    f, a, t60 = HEAD; n = len(p); return signal.oaconvolve(p, modes(f, a, np.array(t60) * dead, min(n, secs(0.26)), r, ms, 0.008, all_over=True))[:n]

def wires_under(move, r, many=18, tight=1.0, lands=(1500, 9000)):
    """The snare itself: eighteen steel wires lying against the bottom skin. When the skin drops away faster than they can follow they're thrown off it, and then they land, one by one, and bounce.
    `move` is the skin, and `tight` is how hard they're held against it. A soft hit hardly lifts them, so quiet really is drier."""
    n = len(move); step = 2; h = signal.sosfilt(signal.butter(2, 700, fs=SR, output='sos'), move)[::step]; h = h / (np.abs(h).max() + 1e-12); dt = step / SR
    pull = tight * 2.1e5 * r.uniform(0.6, 1.5, many); give = r.uniform(0.15, 0.42, many); y = np.zeros(many); v = np.zeros(many); far = r.uniform(0.6, 1.0, many); p = np.zeros(n)
    for i in range(1, len(h)):                                                                  # a wire's either on the skin or flying
        s = h[i] * far; sv = (h[i] - h[i - 1]) / dt * far; v -= pull * dt; y += v * dt; on = y <= s
        if on.any(): fast = np.where(on, np.maximum(0, sv - v), 0); y = np.where(on, s, y); v = np.where(on, sv + give * fast, v); p[i * step] = (np.where(fast > 40, fast, 0) ** 1.25 * r.choice([-1, 1], many)).sum()
    m = secs(0.016); puff = band(r.standard_normal(m) * np.exp(-6.9078 * np.arange(m) / SR / 0.011), *lands); return signal.oaconvolve(p, puff)[:n]

def drag(n, shape, r, low=1500, high=8200, grain=1.0):
    """Wires being dragged over the drum's rough coat. `shape` is [(seconds, how fast the hand's going from nought to one)]. Going faster is louder and higher, and it's sand and not steam:
    a hand's never steady, and every so often a wire catches on something."""
    t = np.arange(n) / SR; at, v = zip(*shape); q = np.interp(t, at, v); q = signal.sosfiltfilt(signal.butter(1, 18, fs=SR, output='sos'), q); q = np.clip(q, 0, None)
    slow = signal.sosfiltfilt(signal.butter(1, [low * 0.55, high * 0.42], 'bandpass', fs=SR, output='sos'), r.standard_normal(n)); fast = signal.sosfiltfilt(signal.butter(1, [low * 1.25, high], 'bandpass', fs=SR, output='sos'), r.standard_normal(n))
    x = (slow / slow.std() * (1 - 0.72 * q) + fast / fast.std() * (0.18 + 0.82 * q)) * q ** 1.35 * drifts(n, 34, r, 1.7) * drifts(n, 260, r, 1.3 * grain)
    many = int(1500 * n / SR); when = r.uniform(0, n / SR, many); keep = r.uniform(size=many) < np.interp(when, at, v) ** 1.1; when = when[keep]; size = np.minimum(r.pareto(2.6, len(when)) + 0.25, 2.6)
    x = x * 0.30 + 0.34 * grain * cloud(n, when, size * np.interp(when, at, v), low * 1.1, high * 1.1, 0.0032, r)
    under = band(r.standard_normal(n), 230, 900, 1); return x + under / under.std() * 0.085 * q * drifts(n, 40, r, 2.0)                    # the drum hears it too, and says hush

def fan(r, many, over, bounce=0.34):
    """A fan of steel wires coming down: when each lands (s) and how hard. The near ones are first. They're springs, so they all come down again, twice, not so hard."""
    when = np.sort(r.gamma(1.9, over / 1900, many)); when -= when[0]; size = r.uniform(0.25, 1, many) * np.interp(np.arange(many) / many, [0, .25, 1], [.7, 1, .45]); some = r.uniform(size=many) < 0.75
    w2 = when[some] + r.uniform(0.0045, 0.0125, some.sum()); s2 = size[some] * bounce * r.uniform(.5, 1.2, some.sum()); w3 = w2 + r.uniform(0.004, 0.010, len(w2)); s3 = s2 * 0.34
    return np.r_[when, w2, w3], np.r_[size, s2, s3] / size.sum()

def pat(n, r, many=64, over=4.0, hard=0.8, dead=1.0, tight=1.0, snares=1.0, body=1.0):
    """The brush landing flat: the wires on the skin, the drum under them, and the snare under that."""
    when, size = fan(r, many, over); p = np.zeros(n); np.add.at(p, np.minimum((when * SR).astype(int), n - 1), size); drum = top_of(head(p, r, 1.25 - 0.5 * hard, dead))
    slap = top_of(cloud(n, when, size, 850, 3600 + 2600 * hard, 0.013, r)); tips = top_of(cloud(n, when, size, 3200, 9800, 0.0042, r))
    return drum * 0.46 * body + slap * 0.46 + tips * 0.24 * (0.4 + 0.8 * hard) + top_of(wires_under(drum, r, tight=tight / (0.35 + 0.8 * hard))) * 0.25 * snares * (0.35 + 0.75 * hard)

# One wrist, four times: when the drag's at its fastest and when it's over (s), and how fast that is
SWEEPS = ((0.072, 0.290, 0.95), (0.055, 0.235, 1.0), (0.095, 0.340, 0.88), (0.064, 0.265, 0.92))

def tap_and_sweep(hard=0.8, r=None, i=0):
    """Down flat, and then off across the skin in an arc without lifting: tsh-hhh."""
    r = r or dice('tap and sweep', hard, i); n = secs(0.46); lean = (1.0, 1.12, 0.88, 0.97)[i % 4]
    x = pat(n, r, 64, (4.0, 5.2, 3.2, 4.5)[i % 4], hard * lean, body=(1, .86, 1.12, .95)[i % 4]); top, over, fast = (q * r.uniform(0.95, 1.06) for q in SWEEPS[i % 4]); fast = min(1, fast)
    x = x + top_of(drag(n, [(0, 0.05), (0.022, 0.12), (top, fast), (top + 0.35 * (over - top), 0.62 * fast), (over, 0.10 * fast), (over + 0.05, 0), (9, 0)], r)) * (0.30 * (1.35 - 0.45 * hard))
    return fade(x, 0.0003, 0.05) * (0.25 + 0.75 * hard)

def brush_past(hard=0.5, r=None, i=0):
    """The quiet ones, between the beats: only the wires, going past. There's hardly a beginning to it."""
    r = r or dice('past', hard, i); n = secs(0.34); top, over = ((0.050, 0.190), (0.038, 0.150), (0.065, 0.225), (0.046, 0.170))[i % 4]
    x = pat(n, r, 22, 6.0, 0.30, dead=0.7, tight=2.4, snares=0.35, body=0.7) * 0.34 + top_of(drag(n, [(0, .22), (top * .4, .55), (top, .82), (top + .4 * (over - top), .5), (over, .08), (over + .04, 0), (9, 0)], r, low=1300, high=6900)) * 0.40
    return fade(x, 0.0008, 0.05) * (0.25 + 0.75 * hard)
