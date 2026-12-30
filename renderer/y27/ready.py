"""somewhere, it's nearly midnight. six minutes that end on it.
   python3 ready.py still 4:30 out.png [...more pairs]   the time left
   python3 ready.py check                                 nobody and nothing gets in front of anybody
   python3 ready.py reel                                  -> /tmp/y27/ready.mp4 and ready.wav"""
import sys, math, os
from lib import *
import sound, soundfile as sf

FEET, Z = 662, 8
T = lambda left: DUR - left                 # seconds in, from seconds left

# ------------------------------------------------------------------ who's who, and where they are when
WHO = dict(duckl=('ducky', 'red', 'black'), duckr=('ducky', 'computerblue', 'black'), toaster=('toaster', 'teal-light', 'black'), couch=('couch', 'computerblue', 'red'),
           mug=('mug', 'green', 'blue'), watch=('watch', 'gold', 'black'), stapler=('stapler', 'red', 'black'), card=('index-card', 'computerblue', 'red'),
           pillow=('pillow', 'green', 'blue-med-saturated'), fish=('goldfish', 'gold', 'black'), puff=('pufferfish', 'teal-light', 'red'), frog=('frog', 'redpinkish', 'black'),
           owl=('owl', 'computerblue', 'red'))
OFFL, OFFR = -170, 1450
TABX, CHL, SPARE = 542, 392, 1170
PATH = dict(
    duckl=[(0, 560), (8, 340), (10, 340), (21, OFFR)],
    duckr=[(0, 960), (8, 740), (10, 740), (17, OFFR)],
    toaster=[(8, OFFL), (17, 250), (22, 250), (29, OFFL)],
    couch=[(22, OFFR), (32, 1010), (38, 1010), (46, OFFR)],
    mug=[(30, OFFL), (40, 384), (43, 384), (52, OFFL), (277, OFFR), (284, 1186), (290, 1186), (296, OFFR), (303, OFFR), (307, 1186), (309, 1186), (314, OFFR)],
    watch=[(53, OFFL), (61, 270), (65, 270), (73, OFFL)],
    stapler=[(74, OFFL), (83, 746), (155, 746), (158.5, 1000), (168.5, 1000), (172, 746),                  # the 6
             (236, 746), (241, OFFR), (247, OFFR), (253, 746),                                             # the duck
             (255.5, 746), (257.5, 822), (259, 822), (263, 1030), (269.5, 1030), (274, 746)],              # last year
    puff=[(84, OFFL), (92, 254), (112, 254), (119, OFFL)],
    card=[(120, OFFL), (129, 254)],
    pillow=[(130, OFFL), (138, 84)],
    frog=[(182, OFFR), (188, 990), (195, 990), (200, OFFR)],
    fish=[(312, OFFR), (318, 946)],
    owl=[(328, OFFR), (331.6, SPARE)])


def pos(k, t):
    """x, whether they're walking, and which way. None when they're not in the room"""
    p = PATH[k]
    if t < p[0][0]: return None, False, 1
    way = 1
    for (a, x), (b, y) in zip(p, p[1:]):
        if y != x: facing = 1 if y > x else -1
        else: facing = way
        if a <= t < b:
            if x in (OFFL, OFFR) and y in (OFFL, OFFR): return None, False, way
            u = (t - a) / (b - a); u = .15 * ease(u) + .85 * u
            return x + (y - x) * u, x != y, facing
        if t >= b: way = facing
    x = p[-1][1]; return (None, False, way) if x in (OFFL, OFFR) else (x, False, way)


# standing, this is which way they look; at fourteen seconds everybody looks in at the clock
IDLE = dict(card=-1, fish=1, owl=1, stapler=1, pillow=1)
TURN = dict(pillow=(345.0, 1), card=(345.3, 1), stapler=(345.6, -1), fish=(345.9, -1), owl=(346.2, -1))
STILL = 346.6


def state(k, t):
    """(noun, x, feet) or None"""
    x, walking, way = pos(k, t)
    if x is None: return None
    y = FEET
    if walking: y -= 6 if int(t * (9 if t >= 300 else 5) + len(k)) % 2 else 0
    else:
        way = IDLE.get(k, way)
        if k in TURN and t >= TURN[k][0]: way = TURN[k][1]
    if k == 'owl' and t >= 332: y = FEET - 46 * seg(t, 332, 332.8)                  # sits
    if k == 'frog' and 189 <= t < 191.6: x += 16                                    # leans
    if k == 'stapler' and 232.9 <= t < 235: way = -1
    return NOUNS[k, way], x, y


NOUNS = {(k, w): Noun(*v, z=Z, flip=w < 0) for k, v in WHO.items() for w in (1, -1)}


# ------------------------------------------------------------------ things, each drawn once
def chair_draw(c):
    for x in (4, 58): rect(c, x, 4, 12, 180, '#8a4a25', 4)
    rect(c, 4, 14, 66, 16, '#d68a45', 5); rect(c, 4, 44, 66, 14, '#d68a45', 5); rect(c, 0, 106, 74, 18, '#e8a35c', 6); rect(c, 6, 124, 62, 7, '#8a4a25')
CHAIR = shape(74, 184, chair_draw)
def armchair_draw(c):
    rect(c, 14, 6, 152, 206, RED, 34); rect(c, 30, 22, 120, 170, CORAL, 24)
    for x in (0, 144): rect(c, x, 140, 36, 84, RED, 16); rect(c, x + 4, 140, 28, 16, CORAL, 8)
    rect(c, 22, 186, 136, 32, CORAL, 10); rect(c, 10, 214, 160, 14, RED, 4)
    for x in (18, 146): rect(c, x, 228, 16, 28, '#e0a160', 3)
ARM = shape(180, 256, armchair_draw)
def table_draw(c):
    for x in (16, 192): rect(c, x, 16, 14, 84, '#8a4a25', 4)
    rect(c, 0, 0, 222, 22, '#fbf8f0', 6)
    poly(c, [(4, 20), (218, 20), (218, 42)] + [(218 - 17.8 * i - d, 56 if d else 38) for i in range(12) for d in (8.9, 17.8)], '#ff9fb0')
TABLE = shape(222, 102, table_draw)
def bowl_draw(c):
    poly(c, [(6, 16), (114, 16), (96, 56), (80, 66), (40, 66), (24, 56)], '#c8e8ff', .85); poly(c, [(12, 24), (108, 24), (92, 54), (78, 61), (42, 61), (28, 54)], '#e8334a')
    rect(c, 2, 10, 116, 8, '#fbf8f0', 4); rect(c, 46, 64, 28, 8, '#c8e8ff', 2); line(c, [(92, 30), (118, 4)], '#8a93b8', 6)
BOWL = Sp(cv2.resize(shape(124, 74, bowl_draw).rgba, (102, 61), interpolation=cv2.INTER_AREA))
def ducky_draw(c):
    disc(c, 22, 28, 15, '#ffd21f'); disc(c, 36, 14, 12, '#ffd21f'); poly(c, [(45, 11), (58, 16), (45, 21)], '#ff5f3f'); disc(c, 38, 11, 3, '#13204d')
DUCKLING = shape(60, 45, ducky_draw)
def hat(colr, dot):
    def d(c):
        poly(c, [(4, 60), (28, 10), (52, 60)], colr); rect(c, 4, 54, 48, 10, dot, 3); disc(c, 28, 11, 9, dot); disc(c, 23, 36, 4, dot); disc(c, 34, 46, 4, dot)
    return shape(56, 64, d)
HATS = [hat(SUN, RED), hat(MINT, NAVY), hat(PINK, PAPER), hat(CORAL, CREAM), hat(SKY, NAVY)]
BC = (CORAL, SUN, MINT, PINK, SKY)
def balloon(colr, r):
    def d(c):
        c.save(); c.translate(40, 44); c.scale(r / 30, r / 30 * 1.16); disc(c, 0, 0, 30, colr); c.restore(); poly(c, [(40, 44 + r * 1.12), (34, 44 + r * 1.16 + 9), (46, 44 + r * 1.16 + 9)], colr)
        disc(c, 40 - r * .38, 44 - r * .45, r * .17, PAPER, .8)
    return shape(80, 100, d)
BALL = {(i, r): balloon(BC[i], r) for i in range(5) for r in range(8, 33, 2)}
def toast_draw(c): rect(c, 2, 2, 52, 46, '#b9742f', 15); rect(c, 9, 9, 38, 34, '#ffd98a', 11)
TOAST = shape(56, 50, toast_draw)
def cake_draw(c):
    for x in (30, 156): rect(c, x, 200, 14, 34, '#8a4a25')
    rect(c, 4, 184, 192, 18, '#e8d9b0', 8)
    rect(c, 6, 26, 188, 160, '#ff9fb0', 14); rect(c, 6, 26, 188, 26, PAPER, 12)
    for i in range(8): disc(c, 20 + i * 23, 50, 9, PAPER)
    rect(c, 14, 60, 172, 120, PAPER, 10)
    for x, k in ((60, CORAL), (100, MINT), (140, SKY)): rect(c, x - 4, 4, 8, 24, k, 2); disc(c, x, 3, 4, CREAM)
def _cake():
    a = shape(200, 236, cake_draw).rgba.copy(); base = a[:, :, :3].copy()
    for i, l in enumerate(('good luck', 'in your', 'new job')): Text(l, 40, RED if i == 0 else NAVY).on(base, 100, 96 + 38 * i, 'm')
    a[:, :, :3] = base; return Sp(a)
CAKE = _cake()
def _year():
    a = shape(116, 118, lambda c: (rect(c, 0, 4, 116, 114, PAPER, 8), rect(c, 0, 4, 116, 36, RED, 8), rect(c, 0, 30, 116, 10, RED), [disc(c, x, 6, 6, '#8a93b8') for x in (26, 90)])).rgba.copy()
    base = a[:, :, :3].copy(); Text('2026', 46, NAVY).on(base, 58, 94, 'm'); a[:, :, :3] = base; return Sp(a)
YEAR = _year()


def card(ch):
    def d(c):
        rect(c, 2, 10, 128, 112, '#000000', 9, .18); rect(c, 0, 6, 128, 112, NAVY, 9); rect(c, 6, 12, 116, 100, DEEP, 6)
        for x in (22, 94): rect(c, x, 0, 12, 20, '#e8d9b0', 4)
    a = shape(132, 124, d).rgba.copy(); base = a[:, :, :3].copy(); Text(ch, 118, CREAM).on(base, 64, 104, 'm'); a[:, :, :3] = base
    return Sp(a)
LET = [card(c) for c in '2027']; SIX = card('6')
SLOTX = [190, 490, 790, 1090]
ROPE_Y = lambda x: 232 + 44 * (1 - ((x - 640) / 640) ** 2)
TOSS = [T(275), T(219), T(212), T(28)]        # 4:35, 3:39, 3:32, 0:28
FROM = [(640, 396)] * 4
BONK = 340.4
SIXUP, SIXDOWN = 158.8, 166.6
DARK = (189.6, 191.1)


# ------------------------------------------------------------------ the room, drawn once
def room(wall, stripe):
    def d(c):
        rect(c, 0, 0, W, H, wall)
        for x in range(8, W, 80): rect(c, x, 0, 36, 398, stripe)
        rect(c, 0, 398, W, 196, NAVY); rect(c, 0, 398, W, 10, SUN)
        for x in range(26, W, 128): rect(c, x, 428, 92, 142, '#1b2a5e', 6)
        rect(c, 0, 592, W, 76, '#c07f45'); rect(c, 0, 592, W, 6, '#e0a160')
        for y, o in ((618, 0), (644, 110)):
            line(c, [(0, y), (W, y)], '#9b5f2e', 2)
            for x in range(o, W, 230): line(c, [(x, y - 24), (x, y)], '#9b5f2e', 2)
        rect(c, 0, 668, W, 52, DEEP)
        # the door, and the switch beside it
        rect(c, 1096, 418, 164, 176, '#b96f35', 6); rect(c, 1106, 428, 144, 166, '#6e3b20', 3); disc(c, 1124, 520, 8, SUN)
        rect(c, 1062, 460, 24, 38, CREAM, 4); rect(c, 1070, 468, 8, 14, NAVY, 2)
        # a window: it's night out there
        rect(c, 30, 64, 150, 130, '#8a4a25', 8); rect(c, 39, 73, 132, 112, DEEP)
        disc(c, 68, 102, 15, CREAM); disc(c, 75, 98, 13, DEEP)
        for x, y in ((92, 88), (150, 100), (128, 130), (54, 128), (120, 94)): rect(c, x, y, 4, 4, CREAM)
        for x, h in ((39, 26), (63, 40), (95, 22), (121, 34), (151, 24)): rect(c, x, 185 - h, 27 if x < 150 else 20, h, '#2a3a78')
        for x, y in ((48, 168), (72, 156), (130, 160), (156, 170)): rect(c, x, y, 6, 6, SUN)
        rect(c, 102, 73, 5, 112, '#8a4a25'); rect(c, 22, 188, 166, 10, '#b96f35', 4)
        # and the calendar, which has one page left
        rect(c, 1108, 72, 136, 134, '#000000', 9, .12); rect(c, 1102, 66, 136, 134, PAPER, 9); rect(c, 1102, 66, 136, 46, RED, 9); rect(c, 1102, 96, 136, 16, RED)
        for x in (1126, 1214): disc(c, x, 66, 6, NAVY); rect(c, x - 4, 54, 8, 15, '#8a93b8', 3)
        # the string, right across
        line(c, [(x, ROPE_Y(x)) for x in range(0, 1281, 16)], '#8a4a25', 4)
    im = np.zeros((H, W, 3), np.uint8); shape(W, H, d).on(im, 0, 0)
    text("somewhere, it's nearly midnight.", 42, NAVY, sp=-.01).on(im, 640, 46, 'm')
    text('dec', 40, PAPER).on(im, 1170, 102, 'm'); text('31', 88, NAVY, sp=-.04).on(im, 1170, 184, 'm')
    text('@officenoun', 40, CREAM).on(im, 36, 708); text('officenoun.xyz/2027', 40, CREAM, 500).on(im, W - 36, 708, 'r')
    return im
ROOM = room('#ffe3a6', '#ffdc93')
LATE = room('#ffb59b', '#ffab8e')

CF = 250


def clock(im, left, colr):
    s = f'{left // 60}:{left % 60:02d}'; dw = max(width(d, CF) for d in '0123456789') - 5; cw = width(':', CF) + 4
    ws = [cw if c == ':' else dw for c in s]; x = 640 - sum(ws) / 2
    for c, w in zip(s, ws):
        text(c, CF, colr).on(im, x + w / 2, 238 - (18 if c == ':' else 0), 'm'); x += w


BIG = {}
def number(n, t):
    """the last ten: nothing but the number"""
    bg, fg = ((DEEP, SUN), (SUN, DEEP))[n % 2] if n > 1 else (DEEP, CREAM)
    if n not in BIG:
        a = np.zeros((H, W, 3), np.uint8); a[:] = rgb(bg); s = str(n); z = 830
        b = font(z).getbbox(s, anchor='ls'); text(s, z, fg, sp=-.04).on(a, 640, 360 - (b[1] + b[3]) / 2, 'm'); BIG[n] = a
    u = t % 1; k = 1 + .09 * max(0, 1 - u / .2) ** 2
    im = BIG[n] if k == 1 else cv2.warpAffine(BIG[n], np.float32([[k, 0, 640 * (1 - k)], [0, k, 360 * (1 - k)]]), (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    if n == 1:
        f = 1 - clip((t - (DUR - .75)) / (.75 - 1 / FPS)); o = np.zeros_like(im); o[:] = rgb(DEEP); return cv2.addWeighted(im, f, o, 1 - f, 0)
    return im.copy()


def bubble(im, words, x, bottom):
    z = 46; w = int(width(words, z)) + 40; h = 64; lx = int(clip(x - w / 2, 14, W - 14 - w))
    def d(c):
        rect(c, 0, 0, w, h, NAVY, 20); rect(c, 4, 4, w - 8, h - 8, PAPER, 16); tx = clip(x - lx, 24, w - 24)
        poly(c, [(tx - 13, h - 5), (tx + 13, h - 5), (tx, h + 12)], NAVY); poly(c, [(tx - 8, h - 6), (tx + 8, h - 6), (tx, h + 4)], PAPER)
    shape(w, h + 14, d).on(im, lx, bottom - h - 13); text(words, z, NAVY).on(im, lx + w / 2, bottom - 29, 'm')


# one thing said at a time: from, for how long, who, what
SAYS = [(0.3, 3.4, 'duckl', 'your left.'), (4.2, 3.4, 'duckr', 'my left?'), (18.2, 2.6, 'toaster', 'ding.'), (33.0, 4.6, 'couch', 'i brought a chair.'),
        (40.4, 2.6, 'mug', 'slowly.'), (132, 4.5, 'card', 'chairs: three.'),
        (164.0, 3.6, 'stapler', "that's last year's."), (191.8, 2.8, 'frog', 'sorry.'),
        (210.0, 3.0, 'card', 'happy new y'), (214.6, 2.4, 'card', 'no.'), (221.0, 4.4, 'card', "who's that for?"),
        (264.2, 4.0, 'stapler', 'thank you.'), (285.0, 4.4, 'mug', 'it was cheaper.'),
        (320.8, 2.8, 'pillow', "i'm up."), (334.6, 4.2, 'card', 'crooked.'), (341.6, 2.8, 'fish', 'got it.')]

# the bunch, tied to the chair: born, middle, colour
BUNCH = [(96, (376, 436), 0), (101, (414, 424), 2), (106, (398, 460), 1)]
GONE = 108.0                                      # and the one that got away
# hats: brought by the watch, waiting on the table, then worn one at a time
ONTABLE = [(461, 500), (461, 476), (624, 500), (461, 452), (624, 476)]
WEAR = [('pillow', 322.0, 4), ('card', 324.2, 3), ('stapler', 326.4, 1), ('fish', 329.2, 2), ('owl', 336.2, 0)]     # the last number is which hat off the piles

HITS = [(9.0, 'set', 0), (17.2, 'set', -.4), (18.2, 'ding', -.4), (32.2, 'set', .7), (40.2, 'set', -.1), (62.6, 'set', -.2)] + \
       [(a + 1.1, 'chk', (x - 640) / 800) for a, x in zip(TOSS, SLOTX)] + [(b + 1.6, 'set', -.4) for b, *_ in BUNCH] + [(SIXUP + 1, 'chk', .6), (DARK[0], 'chk', .7), (DARK[1], 'chk', .7), (233, 'hop', 0), (246, 'ding', 0),
       (269, 'set', .7), (284.2, 'set', .5), (307, 'set', .5), (BONK, 'hop', .5)] + [(at + .8, 'set', 0) for _, at, _ in WEAR] + [(a, 'say', 0) for a, *_ in SAYS]


def letters(im, t):
    def hang(sp, x, ang, pv=(66, 8)):
        home = (x - 64, ROPE_Y(x) - 8)
        if abs(ang) < .05: sp.on(im, *home); return
        M = cv2.getRotationMatrix2D(pv, ang, 1); M[:, 2] += (110 - pv[0], 90 - pv[1]); Sp(cv2.warpAffine(sp.rgba, M, (260, 260), flags=cv2.INTER_LINEAR)).on(im, home[0] + pv[0] - 110, home[1] + pv[1] - 90)

    def flying(sp, u, a, x, spin):
        k = ease(u) * .5 + u * .5
        cx = a[0] + (x - a[0]) * k; cy = a[1] + (ROPE_Y(x) + 54 - a[1]) * k - 46 * math.sin(math.pi * k)
        M = cv2.getRotationMatrix2D((66, 62), (1 - u) * spin, .55 + .45 * k); M[:, 2] += (110 - 66, 110 - 62); Sp(cv2.warpAffine(sp.rgba, M, (220, 220), flags=cv2.INTER_LINEAR)).on(im, cx - 110, cy - 110)

    for i, (at, x) in enumerate(zip(TOSS, SLOTX)):
        u = (t - at) / 1.1
        if u < 0: continue
        if u < 1: flying(LET[i], u, FROM[i], x, -23 if i == 3 else 40 if i == 0 else -40); continue
        if i == 3:
            v = t - BONK
            ang = -23 + 2.5 * math.sin((t - at) * 5) * math.exp(-(t - at - 1.1)) if v < 0 else -23 * math.exp(-v * 3.2) * math.cos(v * 11)
            hang(LET[i], x, ang, (28, 10))
        else:
            v = t - at - 1.1; a2 = t - TOSS[3] - 1.1
            ang = 7 * math.exp(-v * 2.5) * math.sin(v * 9) + (3 * math.exp(-a2 * 2.5) * math.sin(a2 * 9) if a2 > 0 else 0)
            hang(LET[i], x, ang if t < STILL else 0)
    # last year's number, briefly
    if SIXUP <= t < SIXUP + 1: flying(SIX, t - SIXUP, (1066, 396), SLOTX[3], 30)
    elif SIXUP + 1 <= t < SIXDOWN: v = t - SIXUP - 1; hang(SIX, SLOTX[3], 7 * math.exp(-v * 2.5) * math.sin(v * 9))
    elif SIXDOWN <= t < SIXDOWN + 1: flying(SIX, 1 - (t - SIXDOWN), (1066, 396), SLOTX[3], 30)


def string(im, a, b): cv2.line(im, (int(a[0]), int(a[1])), (int(b[0]), int(b[1])), rgb('#fbf8f0'), 3, cv2.LINE_AA)


def balloons(t):
    """where the bunch is: [(x, y, r, colour)]"""
    out = []
    for born, (x, y), c in BUNCH:
        if t >= born: out.append((x, y + (0 if t >= STILL else 2 * math.sin(t * 1.2 + c * 2)), 2 * int(round(4 + 7 * clip((t - born) / 2.5))), c))
    return out


def things(im, t):
    px = lambda k: pos(k, t)[0]
    # the calendar that's about to be last year's
    if t < 259.2: YEAR.on(im, 872, 436)
    # chairs
    if t >= 17: CHAIR.on(im, CHL - 37, FEET - 184)
    elif px('toaster') is not None: CHAIR.on(im, px('toaster') + 142 - 37, FEET - 200)
    if t >= 32: ARM.on(im, SPARE - 90, FEET - 256)
    elif px('couch') is not None: ARM.on(im, px('couch') + 160 - 90, FEET - 280)
    # the table, carried between two
    tx = (px('duckl') + px('duckr')) / 2 if t < 8 else TABX
    TABLE.on(im, tx - 111, 560 if t >= 8.6 else 538 + 22 * seg(t, 8, 8.6))
    # punch, and the little one who lives in it
    mx = px('mug') if t < 60 else None
    if t >= 40 or mx is not None:
        bx, by = (TABX, 503) if t >= 40 else (mx + 156, 488)
        BOWL.on(im, bx - 49, by)
        home = (bx - 30 + (8 * math.sin(t / 3.1) if 40 < t < STILL else 0), by - 14 + (2 if t < STILL and math.sin(t * 2.1) > .4 else 0))
        if t < 233 or t >= 245: DUCKLING.on(im, *home)
        elif t < 236:
            u = seg(t, 233, 234.2); DUCKLING.on(im, home[0] + (590 - home[0]) * u, home[1] + (498 - home[1]) * u - 60 * math.sin(math.pi * u))
        elif px('stapler') is not None: DUCKLING.on(im, px('stapler') - 156, 498)
    # hats on the table
    worn = {h for _, at, h in WEAR if t >= at}
    if t >= 61:
        for i, (x, y) in enumerate(ONTABLE):
            if i in worn: continue
            u = seg(t, 61 + i * .3, 62 + i * .3)
            x0, y0 = 352, 520 - 40 * i
            HATS[i].on(im, x0 + (x - 28 - x0) * u, y0 + (y - y0) * u - 50 * math.sin(math.pi * u))
    elif px('watch') is not None:
        for i in range(5): HATS[i].on(im, px('watch') + 82, 520 - 40 * i)             # a tall stack, held out to one side
    # toast
    if 18.1 <= t < 19.6 and px('toaster') is not None:
        u = (t - 18.1) / 1.5; TOAST.on(im, px('toaster') - 28, 440 - 90 * math.sin(math.pi * u))
    # the cake
    if 277 <= t < 314:
        mx = px('mug')
        if 284 <= t < 307: CAKE.on(im, 870, 430 if t >= 284.4 else 418 + 12 * seg(t, 284, 284.4))
        elif mx is not None: CAKE.on(im, mx - 216 - 100, 418)
    # last year, being taken out
    if 259.2 <= t < 269.6:
        sx = px('stapler'); u = seg(t, 268.4, 269.6)
        if t < 260: x, y = 872 + (sx + 104 - 872) * seg(t, 259.2, 260), 436
        else: x, y = sx + 104 + 30 * u, 436
        if t >= 268.4: rect_np(im, 1106, 428, 1250, 594, DEEP)
        s = 1 - .75 * u; Sp(cv2.resize(YEAR.rgba, (max(1, int(116 * s)), max(1, int(118 * s))), interpolation=cv2.INTER_AREA)).on(im, x + 58 * (1 - s), y + 59 * (1 - s))
    # the bunch
    for x, y, r, c in balloons(t):
        string(im, (x, y + r * 1.16 + 6), (CHL, 484))
    for x, y, r, c in balloons(t): BALL[c, r].on(im, x - 40, y - 44)
    # the one that got away
    if t >= GONE:
        k = seg(t, GONE, GONE + 7); still = t >= STILL
        x = 372 + (300 - 372) * k + (0 if still else 12 * math.sin((t - GONE) * 1.9) * (1 - k)); y = 396 - 286 * k + (0 if still else 4 * math.sin(t * 1.1))
        cv2.polylines(im, [np.int32([(x + 7 * math.sin(i * .9 + (0 if still else t * 2.4)) * (i > 0), y + 34 + i * 10) for i in range(8)])], False, rgb(NAVY), 3, cv2.LINE_AA)
        BALL[4, 24].on(im, x - 40, y - 44)


def rect_np(im, x0, y0, x1, y1, c): im[y0:y1, x0:x1] = rgb(c)


def outside(im, t):
    """somebody goes early"""
    for at, x, y, c in ((201.0, 140, 108, CORAL), (201.7, 70, 130, MINT)):
        u = t - at
        if not 0 <= u < 1.8: continue
        r = 30 * (1 - math.exp(-u * 3))
        for j in range(12):
            a = j * math.pi / 6; px_, py = int(x + r * math.cos(a)), int(y + r * math.sin(a) + 9 * u * u)
            if u < 1.2 or j % 2: im[py - 3:py + 3, px_ - 3:px_ + 3] = rgb(c)


def zeds(im, t):
    if 146 < t < 320:
        for i in range(3):
            u = ((t / 3.6) + i / 3) % 1
            if u < .93: text('z', 42 + int(u * 3) * 8, NAVY).on(im, 40 + 42 * u + 6 * math.sin(u * 7), 424 - 74 * u, 'm')


def pole(im, t):
    """how the 7 gets straightened"""
    if not 338.6 <= t < 342.4: return
    u = seg(t, 338.6, 340.3) * (1 - seg(t, 341.2, 342.4))
    a = (1046, 612 - 40 * u); b = (1046 + 16 * u, 540 - 150 * u)
    cv2.line(im, (int(a[0]), int(a[1])), (int(b[0]), int(b[1])), rgb('#e8a35c'), 10, cv2.LINE_AA); cv2.circle(im, (int(b[0]), int(b[1])), 13, rgb(CORAL), -1, cv2.LINE_AA)


def wearing(t):
    """hats on heads, or on the way there: [(hat, x, y)]"""
    out = []
    for who, at, h in WEAR:
        if t < at: continue
        st = state(who, t)
        if st is None: continue
        nn, x, y = st; cx, top = nn.crown(x, y, 50); x0, y0 = ONTABLE[h]; u = seg(t, at, at + .8)
        hx, hy = x0 - 28 + (cx - 28 - (x0 - 28)) * u, y0 + (top - 64 - y0) * u - 120 * math.sin(math.pi * u)
        out.append((h, hx, hy if u < 1 else top - 64))
    return out


def frame(n):
    t = n / FPS; left = math.ceil(DUR - t - 1e-6)
    if t >= DUR - 10: return number(left, t)
    if DARK[0] <= t < DARK[1]:
        im = np.zeros((H, W, 3), np.uint8); im[:] = (5, 7, 16)
        for k in WHO:
            st = state(k, t)
            if st: nn, x, y = st; put = (int(round(x)) - nn.size // 2, int(round(y)) - nn.size); white(im, nn.whites, *put)
        return im
    if t < 300: im = ROOM.copy()
    elif t < 301: im = cv2.addWeighted(LATE, t - 300, ROOM, 301 - t, 0)
    else: im = LATE.copy()
    clock(im, left, NAVY if t < 300 else RED)
    outside(im, t)
    zeds(im, t)
    letters(im, t)
    things(im, t)
    pole(im, t)
    on = {k: st for k in WHO for st in [state(k, t)] if st}
    for k, (nn, x, y) in on.items(): nn.on(im, x, y)
    for h, x, y in wearing(t): HATS[h].on(im, x, y)
    for at, long, who, words in SAYS:
        if at <= t < at + long and who in on:
            nn, x, y = on[who]; top = nn.at(x, y)[1]
            if any(w == who and t >= a for w, a, _ in WEAR): top -= 60
            if words == 'crooked.': x, top = 400, nn.at(*on[who][1:])[1]        # beside the hat, clear of the numbers
            bubble(im, words, x, top - 4)
    return im


def white(im, mask, x, y):
    h, w = mask.shape; x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + w), min(H, y + h)
    if x1 > x0 and y1 > y0: im[y0:y1, x0:x1][mask[y0 - y:y1 - y, x0 - x:x1 - x] > 0] = (255, 255, 255)


def secs(s): m, x = s.split(':'); return T(int(m) * 60 + int(x))


def check():
    """no two nouns ever share a dot of the screen; no balloon or number-card is ever over one; standing about, no chair is behind one"""
    worst = {}
    def mask(sp, x, y):
        m = np.zeros((H, W), np.uint8); a = np.zeros((H, W, 3), np.uint8); white(a, (sp.rgba[:, :, 3] > 40).astype(np.uint8), int(round(x)), int(round(y))); return a[:, :, 0] > 0
    for n in range(0, (DUR - 10) * FPS, 3):
        t = n / FPS
        on = {k: (mask(nn.sp, x - nn.size // 2, y - nn.size), pos(k, t)[1], x) for k in WHO for st in [state(k, t)] if st for nn, x, y in [st]}
        ks = list(on)
        def bad(a, b): worst.setdefault((a, b), []).append(t)
        for i, a in enumerate(ks):
            for b in ks[i + 1:]:
                if (on[a][0] & on[b][0]).sum(): bad(a, b)
        things_ = [(f'balloon{i}', mask(BALL[c, r], x - 40, y - 44)) for i, (x, y, r, c) in enumerate(balloons(t))]
        things_ += [(f'card{i}', mask(LET[i], x - 64, ROPE_Y(x) - 8)) for i, x in enumerate(SLOTX) if t > TOSS[i] + 1.1]
        standing = []
        if t >= 17: standing.append(('chair', mask(CHAIR, CHL - 37, FEET - 184)))
        if t >= 32: standing.append(('armchair', mask(ARM, SPARE - 90, FEET - 256)))
        for name, m in things_ + standing:
            for k in ks:
                if (name.startswith(('chair', 'armchair')) and (on[k][1] or k in ('owl', 'couch', 'toaster', 'mug'))) or (k == 'stapler' and name == 'armchair'): continue
                if (m & on[k][0]).sum(): bad(name, k)
        for h, x, y in wearing(t):
            for who, at, hh in WEAR:
                if hh == h and t >= at + .8:
                    if (mask(HATS[h], x, y) & on[who][0]).sum(): bad('hat', who)
    print(len(worst), 'overlaps')
    for p, v in worst.items(): print(p, round(v[0], 1), '-', round(v[-1], 1))


def wav():
    os.makedirs('/tmp/y27', exist_ok=True); f = '/tmp/y27/ready.wav'; sf.write(f, sound.ready(HITS), sound.SR, subtype='PCM_16'); return f


if __name__ == '__main__':
    cv2.setNumThreads(1); what = sys.argv[1]
    if what == 'still':
        for a, o in zip(sys.argv[2::2], sys.argv[3::2]): save(o, frame(int(round((secs(a) + float(os.environ.get('PLUS', 0))) * FPS))))
    elif what == 'check': check()
    elif what == 'reel': film(frame, 0, DUR * FPS, '/tmp/y27/ready.mp4', wav())
