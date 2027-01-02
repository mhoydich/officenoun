"""The band's instruments. One function each, and it gives back one note: mono, at 48 kHz, starting straight away.

    note = marimba(key, long, hard, r)

`key` is a piano key's number (60 is the middle C). `long` is how many seconds until a hand or a felt stops it. `hard` goes from nought to
about one, and harder is brighter as well as louder. `r` is the dice, so no two notes are the same.
The boxes some of them live in (a double bass, a piano) are in BOXES, and a whole bus goes through one at once.

The numbers that matter are in capitals above each instrument. Where one was measured by somebody, it says who. The rest are what's usually said, or what looked right.
"""
import math
import numpy as np
from scipy import signal
from room import SR, band, bend, body, burst, db, dice, fade, hit, hz, let_go, ring, secs

PI = math.pi


def add(x, y, at=0.0, gain=1.0):
    i = secs(at); m = min(len(y), len(x) - i)
    if m > 0: x[i:i + m] += y[:m] * gain
    return x


# ================================================================ things with strings

# pluck: where the finger is along the string. let: how long it takes to let go (ms). soft: how high the finger's softness lets anything get (Hz), and tilt, how much
# less there is of each note above the last. q: how many times round before a note's lost its strength. most: the longest any note rings (s). bloom: how late the upper notes
# arrive (ms) and how much. sharp: how far above its note it starts (hundredths of a semitone). stiff: the string. top: the highest note in it (Hz). finger, growl and
# thump: the skin of the finger, the string touching the board on its way past, and the wood.
STRINGS = {
    'bass':   dict(pluck=0.193, let=0.80, soft=2500, tilt=1.17, q=122, most=2.1, bloom=(40, 0.62), sharp=16, stiff=3e-5, top=3100, finger=0.26, growl=1.1, thump=0.01),
    'gut':    dict(pluck=0.143, let=1.20, soft=2500, tilt=1.06, q=250, most=2.8, bloom=(40, 0.53), sharp=24, stiff=3e-5, top=3560, finger=0.22, growl=1.6, thump=0.11),
}

def string(kind, key, long=1.0, hard=0.6, r=None):
    """Something pulled aside with a finger and let go."""
    S = STRINGS[kind]; r = r or dice(kind, key, hard); f0 = hz(key + r.normal(0, 1.5) / 100)
    n = secs(min(S['most'] * 1.5, long + 0.35)); t = np.arange(n) / SR; k = np.arange(1, int(min(48, S['top'] / f0)) + 1)
    where = S['pluck'] * dice('fret', kind, key).uniform(0.82, 1.22) * r.uniform(0.95, 1.05); soft = S['soft'] * 2 ** ((key - 52) / 40) * (0.62 + 0.72 * hard)
    f = k * f0 * np.sqrt((1 + S['stiff'] * k * k) / (1 + S['stiff']))
    a = np.sin(k * PI * where) / k ** S['tilt'] / (1 + (f / soft) ** 2) * db(r.normal(0, 1.1, len(k)))
    t60 = np.minimum(S['most'], 2.2 * S['q'] / f) * r.uniform(0.86, 1.14, len(k))
    late, less = S['bloom']; less = less * np.clip((k - 1.5) / 3, 0, 1); quick = 6.9078 / (6.9078 / t60 + 1000 / late)
    # it swings two ways at once, up and down and side to side. One of them's better at shaking the box, so it dies sooner
    x = ring(np.r_[f, f, f * 1.0009], np.r_[a * 0.78, -a * less, a * 0.30], np.r_[t60 * 0.80, quick, t60 * 1.35], n, by=hit(S['let'] * (1.3 - 0.45 * hard)))
    x = x + S['growl'] * hard * band(np.maximum(0, x - 0.4 * np.abs(x).max()), 420, 2600, 1) * np.exp(-t / 0.22)
    x = add(x, burst(secs(0.05), 110, 900, 0.030, r), 0, S['thump']); x = add(x, burst(secs(0.02), 800, 3200, 0.010, r), 0.002, S['finger'] * (0.3 + hard))
    x = let_go(bend(x, S['sharp'] * hard ** 1.5, 42), long, 0.085)
    return fade(x, 0.0004, 0.12 if n < secs(long + 0.35) else 0.02) * (0.25 + 0.75 * hard)          # nobody's stopped it, so it goes out gently

def bass(key, long=1.0, hard=0.6, r=None): return string('bass', key, long, hard, r)

# What a finger adds to a gut one, which is played nearer the bridge, and growls. skin: the pad of it dragging over the string before it lets go (for `ms`). string: the wire-ish top of the note, that's gone in a tenth of a second.
# board: the string touching the fingerboard on its way back. rest: the finger landing on the next string along, a bit after
FINGERS = dict(skin=1.20, ms=4.2, string=1.10, dies=0.105, board=0.55, rest=0.16)
def fingered(key, long=1.0, hard=0.7, r=None, second=False):
    """The gut bass with somebody's fingers on it. `second` is the other finger, which is a bit weaker and pulls from a bit further along: a bass player walks on two of them, so no two notes are the same."""
    F = FINGERS; r = r or dice('fingered', key, hard, second); hard = hard * (0.92 if second else 1.0); y = string('gut', key, long, hard, r); f0 = hz(key); x = np.zeros(len(y) + secs(0.006)); top = np.abs(y).max()
    m = secs(F['ms'] / 1000 * (1.25 if second else 1.0)); t = np.arange(m) / m; rub = band(r.standard_normal(m + 400), 480, 3400, 1)[400:]; rub *= np.interp(t, [0, .12, .8, 1], [.25, .55, 1, 0]) * (0.7 + 0.5 * np.sin(2 * PI * (7 + 3 * hard) * t ** 1.4) ** 2)
    x = add(x, rub / (np.abs(rub).max() + 1e-9), 0, F['skin'] * 0.30 * top * (0.5 + 0.6 * hard)); go = 0.78 * m / SR; x = add(x, y, go)
    k = np.arange(5, 34); f = k * f0 * np.sqrt(1 + 6e-5 * k * k); where = (0.143 if not second else 0.171) * r.uniform(0.95, 1.05); a = np.sin(k * PI * where) / k ** 0.62 / (1 + (f / (2300 + 1500 * hard)) ** 4) * db(r.normal(0, 2.0, len(k)))
    ping = ring(f, a, F['dies'] * r.uniform(0.6, 1.3, len(k)) * np.sqrt(700 / f), secs(0.22), r.uniform(-.3, .3, len(k)), hit(0.35)); x = add(x, ping / (np.abs(ping).max() + 1e-9), go, F['string'] * top * (0.35 + 0.75 * hard))
    slap = burst(secs(0.05), 650, 2600, 0.030, r, 0.0015) * (0.5 + 0.5 * np.sin(2 * PI * f0 * np.arange(secs(0.05)) / SR)); x = add(x, slap, go + r.uniform(0.006, 0.010), F['board'] * 0.20 * top * hard ** 2)
    x = add(x, ring([171, 262, 418], [1, .7, .4], [.045, .036, .024], secs(0.07), 0, hit(2.8)), go + r.uniform(0.050, 0.085), F['rest'] * top * 0.5); return x


# The felt piano: an old upright with the practice felt down and the front off. Real ones die at about this speed, and a bit faster for the felt.
PIANO_STRIKE = 1 / 7.6                  # where along the string the hammer lands
PIANO_SOFT = (900, 1950)                 # how high the felt lets a middle C get, played soft and hard (Hz)
PIANO_SHABBY = 3.0                      # how far out of tune each key is, give or take (hundredths of a semitone)

def piano(key, long=2.0, hard=0.5, r=None, thud=1.0):
    r = r or dice('piano', key, hard); own = dice('this key', key); f0 = hz(key + own.normal(0, PIANO_SHABBY) / 100)
    stiff = 3.3e-4 * 2 ** ((key - 60) / 9) if key >= 50 else 1.5e-4 * 2 ** ((50 - key) / 16)
    k = np.arange(1, int(min(36, 7800 / f0)) + 1); f = k * f0 * np.sqrt((1 + stiff * k * k) / (1 + stiff))
    lose = 1.45 * math.exp(0.058 * (key - 60)) + 0.0125 * math.exp((0.11 if key < 60 else 0.158) * (key - 60)) * k * k  # a second
    soft = (PIANO_SOFT[0] + (PIANO_SOFT[1] - PIANO_SOFT[0]) * hard) * 2 ** ((key - 60) / 21)
    a = (np.sin(k * PI * PIANO_STRIKE) + 0.10) * (1 + (f / soft) ** 2) ** -1.65 * db(own.normal(0, 1.8, len(k)) + r.normal(0, 0.5, len(k)))
    a *= np.where(k % 2, 1, -1); wide = own.uniform(0.35, 1.0) / 1200 * np.where(f0 < 110, 0.4, 1)
    n = secs(min(9.0, long + 0.5)); beat = 1 + wide * own.uniform(0.7, 1.3, len(k))
    # three strings that nearly agree: first they pull the board together and it's loud, and then what's left goes on for longer
    x = ring(np.r_[f, f * beat, f / beat], np.r_[a, a * 0.42, a * 0.20], 6.9078 / np.r_[lose * 2.5, lose * 0.95, lose * 0.6], n, by=hit(1.35 - 0.5 * hard))
    # the hammer, the key landing on its felt, and the wood they're screwed to
    m = secs(0.16); knock = ring([88, 141, 197, 268, 367, 498, 690, 940], db(r.normal(0, 2, 8)) * [1, 1, .9, .8, .6, .42, .28, .16], [.11, .10, .09, .075, .06, .05, .04, .03], m, r.uniform(0, 6.3, 8), hit(3.4))
    x = add(x, knock, 0.001, (0.085 + 0.10 * hard) * thud); x = add(x, burst(secs(0.05), 260, 1500 + 900 * hard, 0.028, r, 0.002), 0, (0.028 + 0.045 * hard) * thud)
    x = let_go(x, long, 0.13 * 2 ** ((60 - key) / 22))
    if long + 0.1 < len(x) / SR: x = add(x, burst(secs(0.07), 160, 900, 0.045, r, 0.008), long, 0.010)
    return fade(x, 0.0006, 0.04) * (0.18 + 0.82 * hard) * 0.62


# ================================================================ things made of bars

# A marimba's bar is hollowed out underneath until its second note is four times its first and the third about ten
# (Yamaha says so, and a lab in Illinois measured one at 221.5, 885 and 2210 Hz). The harder the mallet, the more there is of the third.
# It's got a tube under it that takes a moment to get going and then uses the note up. T60 is about a second at middle C and a quarter of one at the top.
def bar(key, long, hard, r, up, much, t60, die, touch, tube, slow, thud):
    f0 = hz(key); up, much, die = map(np.asarray, (up, much, die)); f = f0 * up
    f = f * np.r_[1, 1 + r.normal(0, 0.0012, len(f) - 1)]; t = t60 * die * r.uniform(0.93, 1.07, len(f))
    a = much * db(r.normal(0, 1.2, len(f))); n = secs(min(t60 * 1.25 + 0.05, long + 0.4)); by = hit(touch)
    x = ring(f, a * np.r_[1 - tube, np.ones(len(f) - 1)], t, n, by=by)
    quick = 6.9078 / (6.9078 / t[0] + 1000 / slow); x = x + ring([f0, f0], [tube, -tube], [t[0], quick], n, 0.5, by)
    lo, hi, last, loud = thud; x = add(x, burst(secs(last * 2.2), lo, hi, last, r, 0.0008), 0, loud * (0.4 + 0.8 * hard))
    return x

MARIMBA_YARN = (1.55, 0.62)              # how long a yarn mallet stays on a middle C, soft and hard (ms)

def marimba(key, long=9.0, hard=0.6, r=None):
    """Rosewood and yarn."""
    r = r or dice('marimba', key, hard); touch = (MARIMBA_YARN[0] + (MARIMBA_YARN[1] - MARIMBA_YARN[0]) * hard) * 2 ** ((60 - key) / 44)
    where = r.uniform(0.75, 1.25)  # nobody hits the same place twice, and off the middle there's more of the twist in it
    x = bar(key, long, hard, r, [1, 3.98, 9.65, 16.9, 2.62, 5.4], [1, 0.95 * where, 0.62, 0.34, 0.05 * where, 0.05 * where], 1.02 * 2 ** ((60 - key) / 15.5), [1, 0.32, 0.15, 0.08, 0.18, 0.12],
            touch, 0.42, 3200 / hz(key), (190, 1500 * 2 ** ((key - 60) / 30), 0.018, 0.085))
    return fade(let_go(x, long, 0.07), 0.0004, 0.02) * (0.22 + 0.78 * hard)

def vibes(key, long=3.0, hard=0.5, r=None, fan=3.6, deep=0.30):
    """Aluminium bars, wool mallets, and a slow motor turning the lids on the tubes."""
    r = r or dice('vibes', key, hard); f0 = hz(key); t60 = 7.0 * 2 ** ((60 - key) / 22)
    x = bar(key, min(long, 8), hard, r, [1, 3.97, 9.9, 17.2, 6.3], [1, 0.60, 0.24, 0.10, 0.03], t60, [1, 0.30, 0.12, 0.06, 0.05], 1.35 - 0.65 * hard, 0.45, 16, (300, 2400, 0.012, 0.034))
    t = np.arange(len(x)) / SR; x = x * (1 - deep * (0.5 + 0.5 * np.sin(2 * PI * (fan * t + r.uniform(0, 1)))))
    return fade(let_go(x, long, 0.22), 0.0006, 0.04) * (0.2 + 0.8 * hard) * 0.8


# ================================================================ things made of springs

# The small electric piano. A felt hammer hits a steel reed with a blob of solder on its end, and the reed waves about in a slot in a charged plate.
# The closer it gets the harder it pulls, so a soft note's nearly pure and a hard one barks. Then it goes through its own cheap speaker.
# close: how near the plate a hard one gets (1 is touching). dull: where the plate stops noticing (Hz). amp: how hard the little amplifier's working. low, high: its speaker (Hz).
# nose: a bump in the speaker at 1300 to 2600. tap: the key and the hammer. bar: the reed's own second note. dies: dB a second at middle C. shiver: how deep the tremolo goes
REED = dict(close=0.56, dull=3800, amp=0.60, low=161, high=3000, nose=0.50, tap=0.59, bar=0.006, dies=5.4, shiver=0.08)

def reed(key, long=1.5, hard=0.6, r=None):
    r = r or dice('reed', key, hard); own = dice('this reed', key); f0 = hz(key + own.normal(0, 1.6) / 100); n = secs(long + 0.35); t = np.arange(n) / SR; R = REED
    t60 = 60 / (R['dies'] * 2 ** ((key - 60) / 14))
    x = ring(f0 * np.array([1, 1.0011, 7.1 + own.uniform(-.4, .4), 19.5]), [1, 0.12, R['bar'], R['bar'] * 0.2], [t60, t60 * 0.6, 0.16, 0.05], n, by=hit(min(3.2, 480 / f0) * (1.25 - 0.45 * hard)))
    x /= np.abs(x[:secs(0.05)]).max() + 1e-9
    x = x * R['close'] * (0.35 + 0.65 * hard ** 1.3) * 2 ** ((60 - max(key, 60)) / 90) * db(own.normal(0, 0.8))
    y = x / (1 - 0.93 * np.minimum(x, 1)); y = np.diff(y, prepend=0) * SR / (2 * PI * f0); y = band(y, None, R['dull'], 1)   # the plate only notices it moving
    y = np.tanh(y * R['amp'] + 0.10) - math.tanh(0.10)
    y = band(band(y, R['low'], None, 1), None, R['high'], 2); y = y + 0.35 * band(y, 190, 420, 1) + R['nose'] * band(y, 1300, 2600, 1)
    tap = burst(secs(0.03), 420, 2300, 0.012, r) * 0.020 + ring([310, 565, 1130, 1840], [1, .7, .5, .3], [.05, .04, .025, .015], secs(0.03), r.uniform(0, 6, 4)) * 0.022
    y = add(y, tap, 0, (0.5 + 0.8 * hard) * R['tap']); y = y * (1 - R['shiver'] * (0.5 - 0.5 * np.cos(2 * PI * 5.6 * t)))
    return fade(let_go(y, long, 0.075), 0.0006, 0.03) * (0.35 + 0.65 * hard)

def felted(key, long=0.75, hard=0.40, r=None):
    """The same electric piano, played so quietly that it's mostly felt: the reed hardly moves, so there's no bark in it, and what's left of the attack is an old upright's hammer and three strings that nearly agree."""
    r = r or dice('felted', key, hard); x = reed(key, long, hard, r); own = dice('this reed', key); wide = secs(0.4)
    # a hammer's as heavy at the top as it is at the bottom, but the strings up there are hardly anything, so without this the top note's mostly somebody knocking on the lid
    y = np.r_[piano(key, long, 0.42 + 0.3 * hard, r, thud=db(-0.42 * max(0, key - 72))), np.zeros(len(x))][:len(x)]
    x = band(x, None, 2300, 1); return x / np.sqrt((x[:wide] ** 2).mean()) * 0.62 + y / np.sqrt((y[:wide] ** 2).mean()) * 0.50 * db(own.normal(0, 0.6))

# ================================================================ glass and brass

def glass(key, long=1.9, hard=0.8, r=None):
    """The museum's glass, the one everybody loves, sum for sum as it was in After Hours (synth_water_bell). Don't improve it."""
    r = r or dice('glass', key, hard); n = secs(long + 1.5); t = np.arange(n) / SR; f0 = hz(key); y = np.zeros(n)
    settle = np.cumsum(1.0 + 0.0035 * np.exp(-t / 0.018)) / SR
    for up, a, tau in ((1.0, 1.0, long * .72), (1.0012, .25, long * .68), (2.0, .16, long * .34), (3.985, .08, long * .14), (5.96, .025, long * .06)):
        if f0 * up >= SR * 0.44: continue
        e = np.exp(-t / max(0.04, tau)); m = max(12, int((0.009 + 0.004 * (1 - hard)) * SR)); e[:m] *= 0.5 * (1 - np.cos(PI * np.linspace(0, 1, m)))
        y += a * e * np.sin(2 * PI * f0 * up * settle + r.uniform(0, 2 * PI))
    m = secs(0.025); y[:m] += band(r.standard_normal(m), 400, 1600) * np.exp(-np.arange(m) / (0.004 * SR)) * 0.025 * hard
    m = secs(0.35); y[-m:] *= 0.5 * (1 + np.cos(PI * np.linspace(0, 1, m)))
    return y * 0.28 * hard

# A brass desk bell's a bowl upside down. A hundred and five of those have been measured (hibberts.co.uk, hemispherical bells): against the lowest,
# their notes are at 2.42, 4.17, 6.22, 8.55, 11.2 and 14.0. In a small one it's the lowest you hear as the note. No bowl's perfectly round, so
# every note's there twice and they beat.
BELL_NOTES = np.array([1, 2.418, 4.167, 6.221, 8.553, 11.167, 14.03])
BELL_LOUD = np.array([1.0, 1.05, 0.85, 0.55, 0.36, 0.20, 0.10])
BELL_DIES = np.array([2.6, 1.45, 0.85, 0.52, 0.34, 0.22, 0.15])   # seconds, for a C two above the middle one
BELL_BEATS = np.array([1.7, 3.4, 5.6, 8.0, 11.0, 15.0, 20.0])      # a second, there
BELL_BUTTON = 0.016                     # how long the button's been going down when the clapper gets there (s)

def bell(key, long=9.0, hard=0.7, r=None, travel=BELL_BUTTON, desk=0.16, palm=0.0):
    """Somebody presses the button. The note lands `travel` after the start, so play it that much early. After `long` there's a hand on it. `desk` is how much you hear of what it's standing on, and `palm` how much of the hand."""
    r = r or dice('bell', key, hard); own = dice('this bell', key); f0 = hz(key); n = secs(min(3.4, long + 0.35)); small = (1046 / f0) ** 0.6
    f = f0 * BELL_NOTES * (1 + np.r_[0, own.normal(0, 0.006, 6)]); split = BELL_BEATS * own.uniform(0.6, 1.5, 7); share = 1 - own.uniform(0.10, 0.34, 7)
    a = BELL_LOUD * db(own.normal(0, 1.5, 7) + r.normal(0, 1, 7)) * np.r_[1, (0.5 + 0.75 * hard) * np.ones(6)]
    x = ring(np.r_[f, f + split], np.r_[a * share, a * (1 - share)], np.r_[BELL_DIES, BELL_DIES * 0.93] * small, n, r.uniform(-.6, .6, 14), hit(0.13))
    x = add(x, burst(secs(0.012), 3000, 12000, 0.004, r), 0, 0.10 * hard)
    x = let_go(x, long, 0.05 if palm else 0.09); y = np.zeros(n + secs(travel)); y = add(y, x, travel)
    click = lambda g, up: ring(np.array([1900, 3150, 4700, 6900]) * up, np.array([.7, 1, .7, .4]) * g, [.010, .008, .006, .004], secs(0.02), r.uniform(0, 6, 4))
    y = add(y, click(0.10, r.uniform(.95, 1.05)), 0.0003); y = add(y, click(0.055, r.uniform(1.12, 1.25)), travel + r.uniform(0.085, 0.13))
    y = add(y, ring([172, 243, 361, 520, 780], [1, 1, .8, .5, .3], [.06, .05, .04, .03, .02], secs(0.1), r.uniform(0, 6, 5), hit(1.2)), travel, desk * hard)
    if palm: y = add(y, burst(secs(0.06), 200, 1300, 0.030, r, 0.004), travel + long - 0.006, palm)
    return fade(y, 0.0002, 0.05) * (0.25 + 0.75 * hard) * 0.7


# ================================================================ the boxes

def _board(seed, t60s, much):
    """A big thin piece of spruce with a lot of notes of its own: for a piano."""
    r = dice('board', seed); n = secs(0.22); t = np.arange(n) / SR; ir = np.zeros(n)
    for lo, hi, t60, g in t60s:
        w = band(r.standard_normal(n + 600), lo, hi)[600:] * np.exp(-6.9078 * t / t60); ir += w / np.sqrt((w ** 2).sum()) * g
    ir *= much; ir[0] += 1
    return ir

BOXES = {
    # a double bass: the air in it's at about 60, its first plates at 100 to 120, and it's got a hump from 300 to 600, where the bridge rocks. That's the woody part, and a small speaker lives on it
    'bass': body([61, 98, 117, 152, 186, 223, 268, 318, 385, 455, 548, 660, 790, 960, 1180], [1.7, 2.6, 2.4, 1.9, 2.1, 2.2, 2.1, 2.2, 2.4, 2.3, 2.2, 1.9, 1.6, 1.2, .9], [13, 16, 17, 18, 19, 20, 20, 21, 22, 22, 23, 23, 24, 24, 24], straight=1.25),
    'piano': _board('upright', ((80, 380, 0.17, 0.55), (380, 1400, 0.11, 0.60), (1400, 4200, 0.055, 0.34)), 0.75),
    'reed': body([128, 215, 390, 720], [.5, .5, .35, .25], [6, 7, 8, 8], straight=1.0),
}
BOXES['fingered'] = BOXES['bass']
PLAYERS = dict(fingered=fingered, felted=felted, bass=bass, piano=piano, marimba=marimba, vibes=vibes, reed=reed, glass=glass, bell=bell)

# ================================================================ one note, from anybody

# How loud they all ought to be, whoever's playing and whichever key it is. Nobody's piano is even, and a room's worse, so chart.py measures each note where it's
# being played and brings it to this. It leans a little towards the bottom, the way hands do.
LEVEL, LEANS = -14.0, 0.05              # LUFS at key 60, and dB a key

def through(who, x):
    """One note through the box it lives in."""
    if who not in BOXES: return x
    return signal.oaconvolve(np.r_[x, np.zeros(secs(0.2))], BOXES[who])[:len(x) + secs(0.2)]
