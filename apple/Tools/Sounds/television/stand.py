"""The old wooden grandstand at sunset with nobody in it, and everybody in the house going mad on the furniture when a horse wins.

There's no crowd in here and no voices. The crowd's whoever is in the room with the television.
What you hear of an empty stand is the day going out of it. Wood gives a little tick each time it cools past where it was stuck. It leans, it creaks twice, and a loose board taps in the breeze.
It's a loop of eight seconds, so nothing in it's allowed to be remarkable: whatever you notice, you'll notice again eight seconds later."""
from parts import *
import rail

LOOP, STAND_LUFS, ROAR_LUFS = 8.0, -33, -15.5


# ---- nobody there

AIR = -20, 150, 560                                        # the breeze: how loud (dB), and between which pitches
GUSTS = ((2.2, 1.6, .9), (6.3, 1.4, .7))                   # when it comes (s), how long, how much more of it there is
TICKS = 8, .30                                             # how many, how loud
CREAKS = ((1.9, .62, .75), (6.2, .45, .45))                # when something big moves, for how long (s), how loud
BOARD = ((2.70, .55), (2.90, .34), (6.78, .42), (6.95, .22), (7.21, .13))         # when a loose one taps, and how hard
JOINTS = (dict(low=430, apart=52, dead=130), dict(low=610, apart=70, dead=150), dict(low=350, apart=46, dead=120))


def around(x, y, at, much=1.):
    """Lay y into a loop: what runs off the end comes in at the beginning."""
    y = stereo(y); i = n(at) % len(x); m = min(len(y), len(x) - i); x[i:i + m] += y[:m] * much
    if m < len(y): x[:len(y) - m] += y[m:] * much
    return x


def breeze(r, low, high):
    """Warm air over a lot of wood. It goes round in a circle exactly, it's soft at the top, and it's never steady."""
    k = n(LOOP); f = np.fft.rfftfreq(k, 1 / SR); shape = 1 / (1 + (low / np.maximum(f, 1)) ** 4) ** .5 / (1 + (f / high) ** 2.6); t = np.arange(k) / SR; e = np.full(k, .55)
    noise = lambda: np.fft.irfft((r.standard_normal(len(f)) + 1j * r.standard_normal(len(f))) * shape, k); both = noise(); x = np.stack([both + .5 * noise(), both + .5 * noise()], 1); x /= x.std()
    for at, wide, much in GUSTS: e += much * np.exp(-(((t - at + LOOP / 2) % LOOP - LOOP / 2) / (wide / 2)) ** 2)
    for j in range(1, 14): e *= 1 + .07 * np.sin(2 * np.pi * j * t / LOOP + r.uniform(0, 6.28))                             # it flutters
    return x * e[:, None]


def cools(r, wood, big):
    """One tick: two bits of old timber that were stuck let go. Most of them are tiny. The big ones are a tock."""
    y = one(hit(wood.notes(r, .9), press(r.uniform(.22, .5) * (1 + 2.2 * big)))); m = n(.005); return put(y, one(band(r, m, 1400, 5200, 1) * np.exp(-np.arange(m) / SR / .0007)), 0, .30)


def creak(r, joint, beam, sec):
    """A beam taking the weight off itself: it sticks and slips, ninety times a second and then slower and slower, and each slip's a tiny knock on the joint, and on the beam it's in."""
    x = np.zeros(n(sec + .3)); at = 0.; own, all_ = joint.notes(r, .3), beam.notes(r, .3)
    while at < sec:
        u = at / sec; much = math.sin(math.pi * min(1, u * .9 + .08)) ** 1.3 * r.uniform(.4, 1)
        put(x, hit(.8 * own + .4 * joint.notes(r, .9), press(r.uniform(.3, .7))), at, much); put(x, hit(all_, press(r.uniform(.8, 1.4))), at, .45 * much)
        at += (1 / (92 - 58 * u ** .7)) * r.uniform(.82, 1.2)
    return x / np.abs(x).max()


def stand():
    r = dice('stand', 'f', 0); much, low, high = AIR; x = breeze(r, low, high) * db(much) * .10
    tight = [Wood(dice('joint', i), high=6000, loses=.030, small=900, sec=.10, **q) for i, q in enumerate(JOINTS)]; beam = Wood(dice('beam'), low=170, high=4200, apart=27, dead=60, loses=.032, small=520, sec=.22)
    many, much = TICKS; ats = (np.arange(many) + r.uniform(-.42, .42, many)) * LOOP / many + .2
    for i, at in enumerate(ats):
        far = r.random() ** .6; tock = i % 4 == 2; where = r.uniform(-.9, .9)
        def go(big, much_, late=0.): around(x, side(below(cools(r, beam if big else tight[r.integers(3)], big), 8500 - 5500 * far, 1), where), at + late, much * (1 - .70 * far) * much_)
        go(tock, r.uniform(.6, 1) * (.8 if tock else 1))
        if r.random() < .3: go(0, .4, r.uniform(.05, .16))                                         # some of them come in twos
    r.random(9)                                                                                    # nine throws that nothing uses. Without them the creaks come out different, and these are the ones that were liked
    for at, sec, much in CREAKS: around(x, side(below(creak(r, tight[2], beam, sec), 3400, 1), -.35), at, .22 * much)
    for at, hard in BOARD: around(x, side(below(one(hit(beam.notes(r, .3), press(2.2))), 2400, 1), .5), at, .30 * hard)
    y = building(np.concatenate([x, x, x]), 'room')[n(LOOP):2 * n(LOOP)]                           # three times round, and the middle one's kept, so it joins up with itself, the building and all
    return y * db(STAND_LUFS - whole(np.concatenate([y, y])))


# ---- everybody, on the furniture. They all jump up and run at the television

FURNITURE = dict(rail=rail.RAIL, table=dict(low=118, high=4800, apart=27, dead=88, loses=.042, small=400),
                 floor=dict(low=82, high=2600, apart=21, dead=78, loses=.050, small=300), step=dict(low=105, high=3000, apart=27, dead=70, loses=.046, small=330))
WHO = 'f step', 'f floor', 'f step', 'f floor', 'h rail', 'f step', 'f floor', 'h table'       # what each of them is hitting, and with what: hands (h) or feet (f)
TOGETHER, SLOW, QUICK, TOP, CHAIR = .020, .205, .125, .95, 1.28    # how nearly they start off in time with each other, the gap between one hit and the next to start with and at the top, when they're at their loudest, and when a chair goes over (s)


def shoe(r, wood, hard):
    """A foot stamping. It's soft and it's heavy: nothing about it's sharp, or it's a gun."""
    x = np.convolve(touches(r, .06, [(0, 7.5, .9 * hard), (r.uniform(.004, .009), 6.0, .7 * hard)] + [(r.uniform(0, .012), r.uniform(.5, 1.6), .05 * r.exponential(1) * hard) for _ in range(12)]), wood.notes(r, .5))[:n(.34)]
    return put(x, one(shaped(r, .06, 350, 2600, .003, .010)), 0, .10 * hard ** 1.5 * np.abs(x).max())


def topples(r):
    """A wooden chair going over: its back lands, and then its legs, and it rocks."""
    w = Wood(dice('chair'), low=230, high=4600, apart=58, dead=48, loses=.034, small=520, sec=.26); x = np.zeros(n(1.1))
    for at, much, ms in ((0, 1, 1.6), (.012, .5, .9), (.105, .62, 1.4), (.150, .34, 1.0), (.262, .30, 1.8), (.345, .16, 1.6), (.41, .08, 1.5)): put(x, one(hit(w.notes(r, .8), press(ms))), at * r.uniform(.93, 1.07), much)
    return x


def roar():
    """A second of getting louder and faster, more or less together, and then they're all over the place."""
    r = dice('roar', 'f', 0); x = np.zeros((n(3.4), 2)); woods = {w: Wood(dice('furniture', w), **q) for w, q in FURNITURE.items()}; beat, at = [], .0
    while at < TOP: beat.append(at); at += SLOW + (QUICK - SLOW) * (at / TOP) ** .8                # this is what they start out agreeing about
    for p, (what, wood) in enumerate(w.split() for w in WHO):
        where = (p / (len(WHO) - 1) - .5) * 1.5; own = r.uniform(.85, 1.15); when = [(t + r.normal(0, TOGETHER) + (0 if t else r.uniform(.0, .05)), .30 + .70 * (t / TOP) ** 1.4) for t in beat if r.random() > .06]
        if p == 0: when[0] = (.0008, .55)
        at = TOP + r.uniform(0, .09); stops = r.uniform(2.05, 2.45)
        while at < stops:                                                                          # and this is everybody for himself
            u = (at - TOP) / (stops - TOP); when.append((at, (1 - .72 * u ** 1.3) * (1.15 if r.random() < .3 else r.uniform(.25, .65)))); at += QUICK * r.lognormal(.05, .38) * (1 + 1.1 * u ** 2)
        for j, (t, much) in enumerate(when):
            much = much * own * (1 if (j + p) % 2 else .84)
            y = rail.hand(r, woods[wood], 'p' if r.random() < .85 else 'f', min(1.1, .45 + .6 * much), j % 2) if what == 'h' else shoe(r, woods[wood], min(1.1, .5 + .55 * much))
            put(x, side(y / db(loud(y)) * .05, np.clip(where + (.06 if j % 2 else -.06), -1, 1)), max(.0006, t), much * (.92 if what == 'h' else 1.0))
    y = topples(r); put(x, side(y / db(loud(y)) * .05, .35), CHAIR, 1.9)
    return done(rounded(above(x, 150), .7), ROAR_LUFS, 'room', longest=2.7)                        # a floor booms, and a boom's a gun


def sounds(): yield 'stand', stand(); yield 'roar', roar()
