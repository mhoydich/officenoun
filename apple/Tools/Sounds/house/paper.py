"""A sheet of heavy paper picked up off a table, and a pamphlet being closed. There are two goes at each: d, which has a lot to say, and g, which is hardly there.
The pamphlet's got two more. m is d with a third fewer little ticks in it, and the sharpest part of them turned down. h isn't on a table at all: it's folded up in somebody's hands.

Paper that snaps is paper that's being crumpled. A flat sheet that's lifted flat hardly snaps. What it does is this. It comes away from the table a
bit at a time: small dry grains, hundreds of them a second, very unlike each other. Take the grains out and it isn't paper any more, it's a hiss.
Then the whole sheet's in the air, and it's a slack sail: it goes whup, low and soft, and the loose corner shivers. It's one movement, and it gets
louder until it stops. The other way about, loud at first and then dying away, is somebody letting off a firework in the next street."""
import functools
from bits import *

LOUD = -28.5                   # happens all the time

# --- what paper's made of

BITS, UNEVEN = 160, 2.4        # how many bits of rustle there are in a second, and how unlike each other they are
FLOP = .10                     # the whole pamphlet flopping, against the snaps
SKINS = ((700, .016), (1000, .012), (1500, .009), (2200, .007), (3200, .005))       # five sizes of patch, from the biggest: the bottom of what it says, and how long that lasts
SAILS = [clutter(lo, lo * 3.6, 11, .042, np.random.default_rng(90 + i), -.6) for i, lo in enumerate((265, 330, 410, 300))]      # the whole sheet, at four moments while it bends
SPOTS = 4                      # and four different places on it for each size, so it's never the same snap twice running

@functools.lru_cache(None)
def skin(lo, dies, seed, hi=13500, tilt=.4, sec=.05):
    """What one snap sounds like: every note there is from lo upwards, all at once and over in a few thousandths of a second."""
    n = int(sec * SR); r = np.random.default_rng(seed); out = np.zeros(n); t = np.arange(n) / SR; edges = np.geomspace(lo, hi, 9)
    for a, b in zip(edges, edges[1:]): f = math.sqrt(a * b); x = band(r.standard_normal(n + 2000), a, b, 1)[2000:]; out += x / x.std() * (f / lo) ** tilt * np.exp(-6.91 * t / (dies * (lo / f) ** .8)) * math.sqrt(b - a)
    return out / np.sqrt((out ** 2).sum())
class Sheet:
    def __init__(s, sec): s.n = int(sec * SR); s.push = [[np.zeros(s.n) for _ in range(SPOTS)] for _ in SKINS]; s.all = np.zeros(s.n); s.snaps = []
    def snap(s, at, much, size, rng):
        """size: 0 is the biggest patch there is. It's only written down here, and it's played in sound, so that some can be left out."""
        if at * SR < s.n - 64: s.snaps.append((at, much, size, int(rng.integers(SPOTS)), rng.choice([-1, 1])))
    def sound(s, flop):
        """flop: how loud the whole sheet is, against the snaps."""
        for at, much, size, spot, way in s.snaps: hit(s.push[size][spot], at, much * way, (.12, .09, .06, .045, .035)[size], None); hit(s.all, at, much, .7, None)
        x = sum(signal.fftconvolve(s.push[i][j], skin(lo, d, 200 + 10 * i + j))[:s.n] for i, (lo, d) in enumerate(SKINS) for j in range(SPOTS)); x /= np.sqrt((x ** 2).mean()); t = np.linspace(0, len(SAILS) - 1, s.n)
        y = sum(ring(s.all, m) * np.clip(1 - np.abs(t - i), 0, 1) for i, m in enumerate(SAILS)); return x + y / np.sqrt((y ** 2).mean()) * flop * 2

# --- d: a sheet that's lifted

BANDS = ((420, 1100), (900, 2100), (1800, 4000), (3400, 7200), (6200, 11500))            # five stretches of the rustle, so that it can get brighter and duller as it moves
def colour(n, bright, rng):
    """Rustle, and nothing else, that gets brighter and duller as it goes. bright: a curve, from 0, all low, to 4, all high."""
    x = rng.standard_normal(n); out = np.zeros(n)
    for i, (lo, hi) in enumerate(BANDS): y = band(x, lo, hi, 1); out += y / rms(y) * np.exp(-.5 * ((bright - i) / .85) ** 2)
    return out
def loudest_is_one(x): return x / math.sqrt(np.convolve(x * x, np.ones(960) / 960, 'same').max() + 1e-20)
def brushes(n, how, bright, rng, bits=170, unlike=2.2):
    """Skin on paper, or paper on its own air: a hundred and seventy small brushes a second, one running into the next. how: a curve, how hard. unlike: 1, they're nearly alike, 3, most of them are nothing and a few are a lot."""
    k = int(n / SR * bits) + 4; much = np.interp(np.arange(n), np.linspace(0, n - 1, k), np.abs(rng.standard_normal(k)) ** unlike); return colour(n, bright, rng) * how * (.25 + .60 * much)
def specks(n, how, bright, rng, many=800, unlike=.6, lasts=.0025):
    """The fibres letting go, one speck at a time, and each is over in two or three thousandths of a second. many: how many a second, when it's going as hard as it goes. unlike: how unlike each other they are. Few and very unlike is crunchy."""
    u = np.arange(int(.03 * SR)) / SR; how = np.clip(how, 0, 1); k = rng.random(n) < many * how / SR; much = np.zeros(n); much[k] = np.exp(unlike * rng.standard_normal(int(k.sum()))) * (.35 + .65 * how[k])
    return np.maximum(0, signal.fftconvolve(much, np.exp(-u / lasts) * np.minimum(1, u / .0004))[:n]) * colour(n, bright, rng)
def rustle(n, how, bright, rng, smooth, grainy, bits=190, alike=1.6, many=800, unlike=.6):
    """Both of them. smooth, grainy: how much of each."""
    return loudest_is_one(specks(n, how, bright, rng, many, unlike)) * grainy + loudest_is_one(brushes(n, how, bright, rng, bits, alike)) * smooth
def few_snaps(n, moments, rng):
    """A sheet does give now and then, where it bends. moments: (when, how many, over how long, how much). Never many, and never big: many big ones are somebody screwing it up."""
    s = Sheet(n / SR)
    for at_, many, over, much in moments:
        for _ in range(many): s.snap(max(.0004, at_ + rng.uniform(-.5, .5) * over), much * rng.uniform(.5, 1), int(np.clip(rng.normal(2.3, 1.0), 0, 4)), rng)
    return s.sound(FLOP)
def whup(n, moments, rng, lo=210, hi=760):
    """The whole sheet filling with air and going over. It's too slack to have a note, and it's too slow to be a knock: it takes a fiftieth of a second to get going. moments: (when it's loudest, how much, how long it takes to go, in seconds)."""
    how = np.zeros(n); t = np.arange(n) / SR
    for at_, much, goes in moments: u = t - at_; how += much * np.where(u < 0, np.exp(-(u / .011) ** 2), np.exp(-(np.maximum(u, 0) / goes) ** 1.3))
    return band(rng.standard_normal(n), lo, hi, 2) * how * uneven(n, 45, rng, .35)
def together(rub, snaps, sail, side, snaps_much, sail_much): return pan(cut_in(high(loudest_is_one(rub) + loudest_is_one(snaps) * snaps_much + loudest_is_one(sail) * sail_much, 180), .6), side)

LIFTS = [dict(slow=1.0, side=-.10, strong=(1.0, .80, .55)), dict(slow=.86, side=.10, strong=(.70, 1.0, .40)), dict(slow=1.15, side=.02, strong=(.85, .70, .75))]       # three sheets, three moods: how slowly, which side, and which part of it is the most
def peeled(which, seed=3, sec=.80, top=.30):
    """A letter lying flat on a table. Two fingers go under one corner, and it comes away like a plaster, a bit and then more and more, until it's off. Then the whole sheet goes over in the air and straightens itself out. top: when it lets go."""
    w = LIFTS[which]; rng = np.random.default_rng([41, which, seed]); n = int(sec * SR); s = w['slow']; t = np.arange(n) / SR; off = top * s
    how = np.where(t < off, .10 + .90 * np.clip(t / off, 0, 1) ** 2, np.exp(-np.maximum(0, t - off) / .020)); how = np.maximum(how, .45 * w['strong'][2] * (t > off) * np.sin(np.pi * np.clip((t - off + .02) / (.22 * s), 0, 1) ** .7) ** 1.2) * uneven(n, 22, rng, .30)
    bright = line(n, [(0, 1.2), (off, 2.5), (off + .05, 1.7), (off + .25, 1.3), (9, 1.2)])
    return together(rustle(n, how, bright, rng, 1, .5, many=600), few_snaps(n, [(.0006, 1, 0, .8), (off * .6, 4, off * .7, .7), (off + .004, 2, .004, 1), (off + .1, 2, .10, .7)], rng), whup(n, [(off + .035, 1.0, .05), (off + .13, .45, .05)], rng), w['side'], .18, .22)
# --- d: a pamphlet that's closed

def rough(n, rng, bits=BITS, uneven=UNEVEN, how=None):
    """The same unevenness by itself: from nothing to a lot, a hundred and some times a second. how: a curve, how loud the paper is. If you give it one, a third of the bursts are flattened."""
    k = max(4, int(n / SR * bits)); when = np.linspace(0, n - 1, k); much = np.abs(rng.standard_normal(k)) ** uneven
    if how is not None:
        loud_ = much * np.interp(when, np.arange(n), how); tops = [i for i in range(1, k - 1) if much[i] > max(much[i - 1], much[i + 1]) and loud_[i] > loud_.max() / 100]; tops.sort(key=lambda i: -loud_[i])
        for i in tops[2:2 + len(tops) // 3]: much[i] = (much[i - 1] + much[i + 1]) / 2       # the two loudest are leaves coming down, so they stay. It's the next third that crackles, and the rest you'd never miss
    return .25 + .6 * np.interp(np.arange(n), when, much)
def soft_crease(n, at, lasts, rng):
    """A thumb going along the fold: the soft side of it and not the nail. So it's dull, it hardly catches, it gets going gently, and it runs out before it gets to the end."""
    t = np.arange(n) / SR; u = np.clip((t - at) / lasts, 0, 1); press = ((t >= at) & (t <= at + lasts)) * np.sin(np.pi * u ** .85) ** 1.5; rub = brushes(n, press, .1 + .9 * u, rng, 190, 1.7)
    x = loudest_is_one(rub) + loudest_is_one(few_snaps(n, [(at + lasts * .45, 6, lasts * .6, .7)], rng)) * .14; x = low(x, 2800, 1); return x / np.abs(x).max()
def turning(n, lands, rng, lifts=.016, calm=False):
    """A leaf coming over: it rustles as it goes, more and more, until it lands. calm: with a third fewer bursts in the rustle."""
    t = np.arange(n) / SR; w = np.zeros(n)
    for at, hard in lands: u = (t - at) / lifts; w += hard * np.where(u < 0, np.exp(u), np.exp(-u * 3))
    x = band(rng.standard_normal(n), 1500, 9500) * w * rough(n, rng, how=w if calm else None); return x / np.abs(x).max()
def pat(push, lowest, seed): y = ring(push, clutter(lowest, 5200, 30, .016, np.random.default_rng(seed), -.35)); return y / np.abs(y).max()      # paper landing on paper, on a table

def no_stragglers(snaps, each=4, near=.0045):
    """Every leaf gives four times. Its hardest one is the leaf going over. The ones that come by themselves, well before that or well after it, are what's crinkly: they're left out. near: how near they've got to be to stay, in seconds."""
    leaves_ = [snaps[i:i + each] for i in range(1, len(snaps), each)]; return snaps[:1] + [s for leaf in leaves_ for s in leaf if abs(s[0] - max(leaf, key=lambda s: s[1])[0]) < near]
def less_sharp(x, down=5, hz=5000):
    """Everything over hz turned down by so many dB, and nothing under it touched. When the whole of it's as loud as it was before, that comes out as 4."""
    n = len(x) + 4096; f = np.maximum(1, np.fft.rfftfreq(n, 1 / SR)); return np.fft.irfft(np.fft.rfft(x, n) * dB(-down * np.clip(np.log2(f / hz) * 2 + .5, 0, 1)), n)[:len(x)]
def leaves(seed=1, calm=False):
    """d: a pamphlet. Six thin leaves going over one after another and landing on each other, and then a thumb down the crease.
    calm: m. It's the same pamphlet, closed the same way, at the same moments. But a third of the little ticks aren't there, and the ones that are aren't as sharp."""
    rng = np.random.default_rng([33, seed]); s = Sheet(.70); land = np.zeros(s.n); at = .0006; lands = []; s.snap(.0006, 1.5, 1, rng)
    for i in range(6):
        for _ in range(4): s.snap(at + rng.exponential(.006), min(2.5, .3 + .5 * rng.pareto(1.7)), int(rng.integers(1, 5)), rng)
        hit(land, at + .012, .16 + .05 * i, .8, rng, 4, 4); lands.append((at + .012, .5 + .1 * i)); at += .025 * rng.uniform(.8, 1.2)
    shut = at + .012; lands.append((shut, 1.6)); hit(land, shut, 1.0, 1.0, rng, 9, 9); hit(land, shut + .016, .25, .8, rng, 5, 5)
    if calm: s.snaps = no_stragglers(s.snaps)
    soft = less_sharp if calm else (lambda x: x); x = s.sound(FLOP); x = soft(x / np.abs(x).max())
    x = high(x * .40 + pat(land, 360, 82) * .60 + soft(turning(s.n, lands, rng, calm=calm)) * .55 + soft_crease(s.n, shut + .13, .21, rng) * .28, 220); return pan(cut_in(x), -.05)
def calmer(seed=1): return leaves(seed, True)

# --- h: a pamphlet that's folded up in somebody's hands. There's nothing under it to land on but itself, and two things tell you that: it breathes, and nothing about it is a knock

def to_the_top(x): return x / (np.abs(x).max() + 1e-12)
def breath(n, at, rise, fall, lo, hi, rng):
    """Air that's pushed: more and more of it until the paper gets there, and then it's gone out at the sides."""
    t = np.arange(n) / SR - at; return to_the_top(band(rng.standard_normal(n), lo, hi, 1) * np.where(t < 0, np.exp(-(np.minimum(0, t) / rise) ** 2), np.exp(-np.maximum(0, t) / fall)))
def lies_down(n, at, over, rng, many=40, lo=380, hi=2600, touch=(1.2, 3.2), least=.35, how=lambda u: math.sin(math.pi * u) ** .8, dies=.018, tilt=-.7):
    """Paper lying down on paper. It doesn't land, it goes down from one end to the other, so it's a few dozen small soft touches one after another, and none of them is the one. how: how hard they are, along the way."""
    x = np.zeros(n)
    for i in range(many): u = (i + rng.uniform(0, 1)) / many; hit(x, at + over * u, how(u) * rng.uniform(least, 1), rng.uniform(*touch), rng)
    return to_the_top(signal.fftconvolve(x, skin(lo, dies, 91, hi, tilt))[:n])
def in_hand(seed=1, sec=.86):
    """h: three folds, each of them more than the one before, then a palm on it, and a thumb down the crease."""
    rng = np.random.default_rng([84, seed]); n = int(sec * SR); x = np.zeros(n); t = np.arange(n) / SR
    for at, hard, over in ((.085, .50, .034), (.190, .72, .038), (.312, 1.0, .046)):
        x += hard * .62 * (breath(n, at + over * .35, .045, .026, 150, 820, rng) + lies_down(n, at, over, rng, 26, 420, 3000, (.7, 1.9), .4, lambda u: math.sin(math.pi * (.12 + .8 * u)), .016, -.55))
        w = np.where((t > at - .03) & (t < at + over * 1.8), np.sin(np.pi * np.clip((t - at + .03) / (over * 1.8 + .03), 0, 1)) ** 1.5, 0); x += hard * .155 * band(grains(n, 900 * w + 1, w, rng, 1.9), 900, 5200, 1)
    return pan(cut_in(high(x + breath(n, .413, .030, .055, 120, 520, rng) * .30 + soft_crease(n, .498, .22, rng) * .30, 140), 1.5), -.05)

# --- g: the same two things, done quietly. Paper that's picked up at night is hardly there: one soft push of air, a few dry ticks, and it's over in under a third of a second

QUIETLY = 8                    # how many dB under d it is, in the app
def tick(rng, hi, sec=.04):
    """One fibre letting go. Paper's so thin that high notes run across it quicker than low ones do, so what gets to the edge isn't a click: it's a tiny falling chirp, a thousandth of a second
    or two long, and then the same again off the other edges. When they all get there at once it's a snap, so those are turned down. hi: how bright, in Hz."""
    n = int(sec * SR); f = np.fft.rfftfreq(n, 1 / SR); f[0] = 1; loud_ = (f / 1100) ** 1.5 / (1 + (f / 1100) ** 1.5) / (1 + (f / hi) ** 4); out = 0
    for much in (1, -.55, .4, .28): out = out + much * rng.uniform(.6, 1) * np.exp(-2j * np.pi * np.sqrt(f) * rng.uniform(.05, .15) / .67)
    x = np.fft.irfft(out * loud_, n) * np.exp(-np.arange(n) / SR / .006); return x / max(np.sqrt((x ** 2).sum() / 480), np.abs(x).max() / 4.5)
BENDS = clutter(340, 1900, 14, .020, np.random.default_rng(85), -.4)        # the sheet itself. It's slack, so it hardly rings, but it answers
def ticks(n, those, rng):
    """those: (when, how much, how bright). Paper never gives way just once: one fibre sets off the next few, all in a few thousandths of a second, and the whole sheet feels it."""
    out, felt = np.zeros(n), np.zeros(n)
    for at_, much, hi in those:
        for k in range(1 + int(rng.integers(2, 6)) * (much > .2)): a, some = at_ + (rng.exponential(.0028) if k else 0), much * (rng.uniform(.18, .55) if k else .8); add(out, tick(rng, hi * rng.uniform(.8, 1.1)) * rng.choice([-1, 1]), a, some); hit(felt, a, some, .5, rng)
    return out + as_loud(ring(felt, BENDS)) * .2
def push_of_air(n, how, bright, rng):
    """Air getting out of the way of something flat. how: a curve, how hard. bright: a curve, from 0, all low, to 2, as high as it gets, which isn't very."""
    x = rng.standard_normal(n); out = np.zeros(n)
    for i, (lo, hi) in enumerate(((400, 1100), (1000, 2800), (2400, 5600))): y = band(x, lo, hi, 1); out += y / rms(y) * np.exp(-.5 * ((bright - i) / .75) ** 2)
    return as_loud(low(out * how * uneven(n, 38, rng, .22), 5200, 1))
def hump(n, begins, top, ends, much=1.0):
    """Up and down again, with no corner on it anywhere."""
    t = np.arange(n) / SR; u = np.where(t < top, (t - begins) / (top - begins), (ends - t) / (ends - top)); return much * np.sin(np.pi / 2 * np.clip(u, 0, 1)) ** 2
def softly(x): return cut_in(low(high(x, 200), 6200), .4)                  # nothing sticks out at the top

MOODS = [dict(slow=1.0, side=-.10, seed=18), dict(slow=.84, side=.10, seed=11), dict(slow=1.14, side=.02, seed=9)]
def lifted(which, sec=.36):
    """A sheet picked up off a table by one corner. A finger finds the edge, it bends, and up it comes with a bit of air under it."""
    w = MOODS[which]; s = w['slow']; rng = np.random.default_rng([44, w['seed']]); n = int(sec * SR)
    how = hump(n, -.03, .145 * s, .285 * s); bright = line(n, [(0, 1.2), (.145 * s, 2.0), (.285 * s, .8), (9, .6)])
    those = [(.0006, .24, 4200), (.041 * s, .26, 4600), (.088 * s, .44, 5000), (.131 * s, .62, 4600), (.168 * s, .42, 4600), (.213 * s, .30, 4200), (.252 * s, .18, 3500)]
    those = [(max(.0006, at_ + rng.normal(0, .005) * (k > 0)), much * rng.uniform(.75, 1.15), hi) for k, (at_, much, hi) in enumerate(those)] + [(rng.triangular(0, .135, .275) * s, .4 * rng.random() ** 2.5, rng.uniform(3400, 6000)) for _ in range(60)]
    slack = as_loud(band(rng.standard_normal(n), 240, 560, 2) * hump(n, .10 * s, .150 * s, .235 * s))
    return pan(softly(push_of_air(n, how, bright, rng) * .62 + ticks(n, those, rng) * 1.9 + slack * .12), w['side'])
def closed(sec=.36, seed=1):
    """A pamphlet that's shut with one hand. The leaves push the air out from between them, they land on each other, softly, and one or two of them settle."""
    rng = np.random.default_rng([45, seed]); n = int(sec * SR); shut = .118; push = np.zeros(n)
    how = hump(n, .001, shut - .012, shut + .030) + hump(n, shut, shut + .035, shut + .11, .22); bright = line(n, [(0, .4), (shut - .01, 1.6), (shut + .03, .6), (9, .3)])
    for a, hard, spread in ((shut, 1.0, 5.0), (shut + .019, .35, 6.0)): landing(push, a, hard, 16, spread, 1.7, rng)
    lands = as_loud(band(ring(push, clutter(300, 2600, 34, .022, np.random.default_rng(84), -.45)), 260, 2600, 1))
    those = [(.0006, .50, 4200), (.047, .32, 4600), (shut + .003, .66, 4400), (shut + .036, .46, 4600), (shut + .078, .38, 4000), (shut + .139, .24, 3400)] + [(rng.uniform(.01, .20), rng.uniform(.04, .18), rng.uniform(3000, 5200)) for _ in range(30)]
    return pan(softly(push_of_air(n, how, bright, rng) * .58 + lands * .80 + ticks(n, those, rng) * .95), -.05)
