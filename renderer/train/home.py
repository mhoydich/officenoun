"""the last reel: home. El Segundo, the Pacific, and then the beach.
python3 home.py out.png T [T ...]   test frames, two to a row
python3 home.py out.mp4             the picture
python3 home.py out.wav             the sound
train.py, cities.py and the rest are only read."""
import sys, os, math, random, subprocess, time, importlib.util
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
OUT = os.path.abspath(sys.argv[1]); AT = [float(a) for a in sys.argv[2:]]
from art import *; import cities

STOPT, SUNSET, OFF, BEACH = 45., 110., 135., 165.
FONT = "J, 'Noto Sans CJK JP', 'Noto Sans CJK KR', 'Noto Sans CJK TC', Kanit, 'Be Vietnam Pro', 'Tiro Bangla', sans-serif"
MUG, NIG = cities.MUG, cities.NIG
FIRST = [MUG, NIG, ('computerblue', 'frog', 'square-red'), ('gold', 'cake', 'square-black')]       # the ones who got on in Tokyo
# one from every city that was drawn
REST = dict(seoul=('blue-sky', 'bear', 'square-black'), shanghai=('blue-sky', 'goldfish', 'square-black'), taipei=('peachy-B', 'milk', 'square-teal'),
            manila=('orange', 'basketball', 'square-black'), hongkong=('teal', 'ducky', 'square-red'), hanoi=('darkbrown', 'coffeebean', 'square-honey'),
            bangkok=('peachy-a', 'cat', 'square-black'), kolkata=('teal', 'dictionary', 'square-honey'), mumbai=('green', 'backpack', 'square-black'),
            istanbul=('gold', 'doughnut', 'square-black'), athens=('blue-sky', 'owl', 'square-honey'), paris=('foggrey', 'paintbrush', 'square-red'),
            lisbon=('teal-light', 'sailboat', 'square-black'), newyork=('yellow', 'taxi', 'square-black'))
SEA = 222                                                                                          # the horizon at home, in the window

LED = ['この電車はここが終点です   this is the last stop', 'thank you for riding', 'please take your umbrella and your baguette', 'the sun is back at 6:55 tomorrow', 'the doors stay open']
cities.CITY['home'] = dict(name='El Segundo', en='home', font=FONT, stop=STOPT, go=1e9, ad=1e9, aboard=4, at='16:48', pt='16:49:50', sky=cities.DUSK, sun=548, band='#ff5f3f',
    led=LED, lines=[], crew=[], yoga=('', '', ''), sign=('', '', ''), signen=('', '', ''), far=lambda w, h: '', mid=lambda w, h: '', near=lambda w, h: '')
from clock import Clock, ease
Q0 = Clock('home'); P45 = Q0.pos(STOPT); FA, MO, NE = int(P45 * 7), int(P45 * 42), int(P45 * 250) % 4800

R = lambda x, y, w, h, c, e='': f'<rect x="{x:.0f}" y="{y:.0f}" width="{w:.0f}" height="{h:.0f}" fill="{c}" {e}/>'
P = lambda d, c, e='': f'<path d="{d}" fill="{c}" {e}/>'
L_ = lambda d, c, w, e='': f'<path d="{d}" stroke="{c}" stroke-width="{w}" fill="none" {e}/>'
C_ = lambda x, y, r, c, e='': f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{r}" fill="{c}" {e}/>'


def palm(x, base, h, lean, c):
    tx, ty = x + lean, base - h; o = L_(f'M{x} {base}Q{x + lean * 1.4:.0f} {base - h * .5:.0f} {tx} {ty}', c, max(3, h / 30))
    for k in range(9):
        t = -2.9 + k * .33; l = h * .34; ex, ey = tx + l * math.cos(t), ty + l * .8 * math.sin(t) + l * .34
        o += P(f'M{tx} {ty}Q{tx + l * .55 * math.cos(t):.0f} {ty + l * .8 * math.sin(t) - 4:.0f} {ex:.0f} {ey:.0f}Q{tx + l * .5 * math.cos(t):.0f} {ty + l * .55 * math.sin(t) + 4:.0f} {tx} {ty}', c)
    return o + C_(tx, ty + 3, max(3, h / 28), c)


def refinery(x, base, s, c):
    """plain: tanks, columns, stacks and the pipes between. whose it is doesn't come into it"""
    o = ''
    for u, w, hh in ((0, 58, 30), (66, 44, 24), (196, 66, 34)):
        o += R(x + u * s, base - hh * s, w * s, hh * s + 4, c) + f'<ellipse cx="{x + (u + w / 2) * s:.0f}" cy="{base - hh * s:.0f}" rx="{w * s / 2:.0f}" ry="{7 * s:.0f}" fill="{c}"/>'
    for u, w, hh in ((118, 10, 118), (136, 14, 86), (158, 8, 140), (176, 12, 70), (270, 9, 104), (286, 6, 132)):
        o += R(x + u * s, base - hh * s, w * s, hh * s + 4, c) + ''.join(R(x + (u - 3) * s, base - k * s, (w + 6) * s, 3, c) for k in range(30, int(hh), 26))
    o += L_(f'M{x + 30 * s} {base - 44 * s}H{x + 280 * s}M{x + 30 * s} {base - 44 * s}V{base - 20 * s}M{x + 110 * s} {base - 64 * s}H{x + 190 * s}M{x + 122 * s} {base - 64 * s}V{base}', c, 3)
    return o


REF_X, REF_B = 14, 252
LIGHTS = []                                                                                        # where the refinery's lamps are (window x, y), and when each comes on
_q = random.Random(9)
for u, hh in ((0, 30), (30, 30), (58, 30), (88, 24), (118, 118), (123, 80), (141, 86), (141, 50), (162, 140), (162, 96), (182, 70), (210, 34), (240, 34), (274, 104), (288, 132), (70, 44), (100, 44), (150, 64), (185, 64), (230, 44), (262, 44)):
    LIGHTS.append((REF_X + u * .86 + 3, REF_B - hh * .86 - 1, _q.uniform(4, 104)))


def house(x, base, w, hh, wall, roof, lamp=True, lights=False):
    o = R(x, base - hh, w, hh + 8, wall) + P(f'M{x - 6} {base - hh}L{x + w * .24:.0f} {base - hh - 17}H{x + w * .76:.0f}L{x + w + 6} {base - hh}Z', roof)
    for i in range(int((w - 8) // 26)): o += R(x + 9 + i * 26, base - hh + 9, 12, 14, '#ffd48a' if (i + int(x)) % 3 else '#3b3560')
    if lights:
        o += L_(f'M{x - 4} {base - hh + 3}q{w / 4} 9 {w / 2 + 4} 0t{w / 2 + 4} 0', '#2a2038', 1.5)
        o += ''.join(C_(x - 4 + k * (w + 8) / 9, base - hh + 3 + 4.5 * abs(math.sin(k * math.pi * 4 / 9)), 2.6, ('#ffe08a', '#ff8a6a', '#8fe0c0')[k % 3]) for k in range(10))
    return o


def tower(x, base, s):
    """the lifeguard's: a box on legs with a ramp"""
    o = L_('M-24 0L-18 -38M24 0L18 -38M-20 -12L20 -30M20 -12L-20 -30', '#2c2346', 4) + R(-32, -44, 64, 8, '#2c2346') + R(-24, -74, 46, 30, '#8fb4c4') + R(-18, -68, 22, 14, '#ffd48a') + P('M-32 -73L-4 -90L34 -73Z', '#c9553d') + L_('M30 -44L58 0', '#2c2346', 5) + L_('M26 -74V-104', '#2c2346', 2) + P('M26 -104h18l-6 6l6 6h-18Z', '#ff5f3f')
    return f'<g transform="translate({x} {base}) scale({s})">{o}</g>'


def far(w, h):
    """the sea, flat to the edge. stands almost still, so it's painted to where it ends up"""
    q = random.Random(3)
    o = f'<linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a6f92"/><stop offset=".12" stop-color="#4f5a8c"/><stop offset="1" stop-color="#27325f"/></linearGradient>' + R(0, SEA, w, h - SEA, 'url(#sea)')
    o += ''.join(R(q.randint(0, w), q.randint(SEA + 4, 300), q.randint(18, 90), 2, '#f0b99a', f'opacity="{q.choice([.18, .28, .4])}"') for _ in range(260))
    o += P(f'M{FA + 1040} {SEA + 1}q70 -22 170 -16q70 4 130 16Z', '#5a4f80')                                             # the headland up the bay
    return o


def mid(w, h):
    """sand, the town (five blocks), palms, and the refinery at the edge of it"""
    q = random.Random(5); o = ''
    walls = ('#c98f86', '#d8b48a', '#8fa7b8', '#b9a3b4', '#d9cbb8', '#c9a06a')
    at = lambda sx: (MO + sx) % w
    o += P(f'M0 268' + ''.join(f'Q{x + 100} {262 + (x // 200) % 2 * 9} {x + 200} 268' for x in range(0, w, 200)) + f'V{h}H0Z', '#b98d80')   # sand
    o += L_(f'M0 268' + ''.join(f'Q{x + 100} {262 + (x // 200) % 2 * 9} {x + 200} 268' for x in range(0, w, 200)), '#f4d9c8', 3, 'opacity=".75"')
    o += refinery(at(REF_X), REF_B + 20, .86, '#3b3660')
    o += R(at(REF_X - 30), REF_B + 14, 340, 20, '#3b3660')
    for k in range(17):                                                                        # the town, on the way in
        x = 80 + k * 76
        if x > MO - 240: break
        o += house(x, 292 + (k % 3) * 3, q.randint(58, 70), q.randint(34, 58), walls[k % 6], '#7a3f46', lights=k % 2 == 0)
    for x, hh, lean in [(x, q.randint(110, 170), q.randint(-18, 18)) for x in range(130, max(200, MO - 100), 190)] + [(at(385), 150, 14), (at(668), 124, -10)]:
        o += palm(x % w, 292, hh, lean, '#241c3c')
    o += tower(at(652), 284, 1.0)
    o += house(at(1010), 286, 70, 44, walls[0], '#7a3f46', lights=True) + house(at(1096), 290, 64, 36, walls[2], '#4d3f66', lights=True)
    return o


def near(w, h):
    """what goes by fast. nothing of it is left in the window once we've stopped"""
    c = '#1a1430'; o = ''
    for x in range(60, w - 200, 420):
        if 1360 < (x - NE) % w < w - 260: o += palm(x, h + 10, 260 + (x // 420) % 3 * 30, 26 - (x // 420) % 2 * 52, c)
    return o


cities.CITY['home'].update(far=far, mid=mid, near=near)
if os.path.exists(f'{TMP}/home.npz'): os.remove(f'{TMP}/home.npz')
sys.argv = ['train.py', 'home', OUT]
spec = importlib.util.spec_from_file_location('trainmod', f'{HERE}/train.py'); T = importlib.util.module_from_spec(spec); spec.loader.exec_module(T)
W, H, FPS, over, L = T.W, T.H, T.FPS, T.over, T.L
rgb = T.rgb

# ---------------------------------------------------------------- the platform, the people, the words
SIGN = f'<rect x="888" y="180" width="8" height="120" fill="#454a6b"/><rect x="1166" y="180" width="8" height="120" fill="#454a6b"/><rect x="849" y="84" width="348" height="104" rx="6" fill="#fbfaf4"/><rect x="849" y="152" width="348" height="12" fill="#ff5f3f"/><rect x="1005" y="152" width="34" height="12" fill="#ffc21f"/><text x="1023" y="121" font-size="44" font-weight="700" fill="#191b26" text-anchor="middle">El Segundo</text><text x="1023" y="147" font-size="15" font-weight="500" fill="#191b26" text-anchor="middle">home</text><text x="861" y="181" font-size="17" font-weight="700" fill="#191b26">&#8592; New York</text><text x="1185" y="181" font-size="17" font-weight="700" fill="#191b26" text-anchor="end">tomorrow &#8594;</text>'


def platform(w, h):
    X = lambda x: x + 291                                                                      # window x -> this strip
    o = R(0, 290, w, 98, '#8d8a98') + R(0, 290, w, 7, '#d6d3de') + R(0, 352, w, 20, '#f2b61f') + ''.join(C_(i * 13 + 6, 362, 3.4, '#c98f0c') for i in range(208))
    o += ''.join(R(X(x), 30, 9, 262, '#3a3f63') for x in (-14, 1196)) + P('M0 0H2700V26L2640 40H60L0 26Z', '#2b2f4d') + R(60, 26, 2580, 4, '#f7e3b0')
    o += ''.join(R(x, 34, 86, 7, '#fff3cf', 'rx="3"') for x in range(300, 2600, 235))
    return o + f'<g transform="translate({X(0)} 0)">{SIGN}</g>'


def box(n): a = n[..., 3]; xs = np.nonzero(a.any(0))[0]; return xs.min(), xs.max() + 1
KEYS = ['seoul', 'shanghai', 'taipei', 'manila', 'hongkong', 'hanoi', 'bangkok', 'kolkata', 'mumbai', 'istanbul', 'athens', 'paris', 'lisbon', 'newyork']
SM = {k: noun(REST[k], 3) for k in KEYS}


def pack(keys, x0, x1):
    ws = [box(SM[k])[1] - box(SM[k])[0] for k in keys]; gap = (x1 - x0 - sum(ws)) / max(1, len(keys) - 1); x = x0 if len(keys) > 1 else x0 + (x1 - x0 - ws[0]) / 2; o = {}
    for k, wd in zip(keys, ws): o[k] = (x - box(SM[k])[0], wd, gap); x += wd + gap
    return o


# the widest stand where there's room. the middle is left open for the sun and the tower
WAIT = {}
for keys, a, b in ((['seoul', 'shanghai', 'taipei', 'manila', 'mumbai', 'bangkok', 'athens'], 8, 494), (['istanbul'], 700, 802), (['paris', 'kolkata', 'hanoi', 'hongkong', 'lisbon', 'newyork'], 822, 1197)):
    WAIT.update(pack(keys, a, b))
BIG = [noun(p, 8) for p in FIRST]; HOMEX = [150, 420, 690, 960]
LEAVE = {3: 139.0, 2: 143.0, 1: 147.0, 0: 152.5}                                                     # cake, frog, orange hair, and last the mug

# who says what on the train. who: 0..3 in the seats, or a city on the platform
TALK = [(7, 1, 'is that a refinery?', ''), (13.5, 0, 'i know that refinery.', ''), (20.5, 2, 'planes. all going out over the water.', ''), (28.5, 3, 'is this us?', ''), (35, 0, 'this is us.', ''),
        (48, 'seoul', '어서 와요.', 'welcome back.'), (54, 'paris', 'Vous voilà.', 'there you are.'), (59.5, 0, 'you all waited?', ''), (65, 'istanbul', 'Tabii.', 'of course.'),
        (135.5, 0, 'after you.', ''), (148.5, 0, '忘れ物はありませんか。', 'has everybody got everything?')]
STANZAS = [(70., 107.5, ['But how he set, I know not.', 'There seemed a purple stile', 'Which little yellow boys and girls', 'Were climbing all the while']),
           (112., 134., ['Till when they reached the other side,', 'A dominie in gray', 'Put gently up the evening bars,', 'And led the flock away.'])]

TEXT = {}
with Shot() as s:
    L['plat'] = s.svg(2700, WH, platform(2700, WH), 'homeplat')
    # the two cards over the window, changed for the last stop
    card = lambda x, bg, body: f'<rect x="{x}" y="6" width="148" height="62" rx="2" fill="{bg}"/>{body}'
    c = s.svg(W, 80, card(24, '#13204d', '<text x="98" y="46" font-size="28" font-weight="700" fill="#ffc21f" text-anchor="middle">home</text>') + card(1108, '#ff5f3f', '<text x="1182" y="33" font-size="22" font-weight="700" fill="#fff6df" text-anchor="middle">this way</text><path d="M1154 51H1206M1195 42L1207 51L1195 60" stroke="#fff6df" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'), 'homecards')
    for x in (24, 1108): L['in'][6:68, x:x + 148] = c[6:68, x:x + 148]
    for key, a1, a2 in [(i, a, b) for i, (_, _, a, b) in enumerate(TALK)]:
        TEXT[f't{key}'] = s.svg(W, 92, f'<text x="640" y="44" font-size="32" font-weight="700" fill="#fff6df" text-anchor="middle" font-family="{FONT}">{a1}</text><text x="640" y="80" font-size="25" font-weight="500" fill="#ffd07a" text-anchor="middle">{a2}</text>', 'homet')
    for k, (_, _, lines) in enumerate(STANZAS):
        for i, c in enumerate(lines):
            TEXT[f'p{k}{i}'] = s.svg(760, 56, f'<text x="380" y="38" font-size="36" font-weight="700" font-style="italic" fill="#fffaf0" stroke="#1c1430" stroke-width="7" stroke-linejoin="round" text-anchor="middle" font-family="\'Cormorant Garamond\'" style="paint-order:stroke">{c}</text>', 'homep')
    TEXT['by'] = s.svg(W, 40, '<text x="640" y="27" font-size="21" font-weight="500" fill="#ffd07a" text-anchor="middle">emily dickinson, 1890</text>', 'homeby')

# ---------------------------------------------------------------- the window
mix = lambda a, b, k: cv2.addWeighted(a, 1 - k, b, k, 0) if 0 < k < 1 else (b if k >= 1 else a)


def dot(im, x, y, r, c, k=1.):
    x0, y0 = int(x) - r - 1, int(y) - r - 1; q = im[max(0, y0):y0 + 2 * r + 3, max(0, x0):x0 + 2 * r + 3]
    if q.size and k > 0:
        o = q.copy(); cv2.circle(o, (int((x - max(0, x0)) * 8), int((y - max(0, y0)) * 8)), r * 8, c, -1, cv2.LINE_AA, 3); q[:] = mix(q, o, min(1, k))


def plane(im, t, x, y, s):
    cv2.line(im, (int(x - 7 * s), int(y + 1)), (int(x + 7 * s), int(y - 1)), (74, 46, 46), max(1, int(2 * s)), cv2.LINE_AA)
    cv2.line(im, (int(x + 5 * s), int(y - 1)), (int(x + 8 * s), int(y - 6 * s)), (74, 46, 46), max(1, int(1.5 * s)), cv2.LINE_AA)
    if (t * 1.3) % 1 < .18: dot(im, x, y + 2, max(1, int(2 * s)), (90, 90, 255))
    if (t * 1.3 + .5) % 1 < .12: dot(im, x - 7 * s, y, max(1, int(2 * s)), (255, 255, 255))


def sunpos(t): return 548, SEA + 46 - (SUNSET - t) * 1.0


def outside(t):
    p = T.pos(t); ph = 0.55 * ease((t - SUNSET + 110) / 90) + .75 * ease((t - SUNSET + 45) / 75) + 1.0 * ease((t - SUNSET - 4) / 50)
    i = min(2, int(ph)); im = mix(L[f'sky{i}'], L[f'sky{i + 1}'], ph - i).copy()
    sx, sy = sunpos(t)
    if t < SUNSET + 2: cv2.circle(im, (int(sx * 16), int(sy * 16)), 46 * 16, rgb('#f2482f'), -1, cv2.LINE_AA, 4); cv2.circle(im, (int(sx * 16), int(sy * 16)), 39 * 16, rgb('#f8603f'), -1, cv2.LINE_AA, 4)
    for k in range(6):                                                                          # one after another, out over the water
        u = ((t - k * 13 - 2) % 78) / 46
        if u < 1: plane(im, t + k * .37, 1210 - 820 * u, 176 - 128 * math.sin(u * 1.35), 1.5 - 1.0 * u)
    x = int(p * 7); over(im, L['far'][:, x:x + WW], 0, 0)
    up = max(0., min(1., (SUNSET - t) / 60))                                                     # the sun's road on the water
    for k in range(13):
        yy = SEA + 3 + k * 5; wd = (34 - k * 1.3 + 9 * math.sin(t * 2.1 + k * 1.7)) * (.35 + .65 * up)
        if t < SUNSET + 5: cv2.line(im, (int(sx - wd + 5 * math.sin(t * 1.3 + k)), yy), (int(sx + wd + 5 * math.sin(t * 1.3 + k)), yy), (90, 140, 255) if k % 2 else (130, 180, 255), 2, cv2.LINE_AA)
    for k, (bx, by) in enumerate(((478, 246), (512, 256), (590, 244), (622, 252))):                # surfers, sitting out the back
        y = by + 1.6 * math.sin(t * 1.4 + k * 2)
        cv2.ellipse(im, (int(bx), int(y + 4)), (13, 2), 0, 0, 360, (60, 30, 40), -1, cv2.LINE_AA); cv2.line(im, (int(bx - 1), int(y + 3)), (int(bx + 1), int(y - 7)), (52, 24, 34), 4, cv2.LINE_AA); dot(im, bx + 1, y - 11, 3, (52, 24, 34))
    x = int(p * 42) % 5200; T.strip(im, L['mid'], x)
    dk = max(0., min(1., (ph - 1.1) / 1.2))
    if dk > 0: im = cv2.addWeighted(im, 1 - .3 * dk, np.full_like(im, 0) + np.array([64, 30, 18], np.uint8), .3 * dk, 0)
    mx = x - MO                                                                                  # how far the town still has to come
    for lx, ly, on in LIGHTS:
        if t > on: xx = lx - mx; (0 <= xx < WW) and (dot(im, xx, ly, 6, (120, 200, 255), .22), dot(im, xx, ly, 2, (200, 240, 255)))
    x = int(p * 250) % 4800; T.strip(im, L['near'], x)
    X = -291 + (P45 - p) * 330
    if -2700 < X < WW:
        over(im, L['plat'], X, 0)
        for n, k in enumerate(KEYS):
            wx, wd, _ = WAIT[k]; xx = X + 291 + wx; yy = 297 - 96; a = 1.
            go = OFF + 5 + n * 1.25 if n % 2 == 0 else OFF + 5.6 + n * 1.25
            if t > go:                                                                           # off down the steps to the beach: they go whole
                a = max(0, 1 - (t - go) / .7); yy -= abs(math.sin((t - go) * 9)) * 8; xx += (t - go) * 40
            yy += 2 * math.sin(t * 2 + n) * (48 < t < 64)
            if a > 0: over(im, SM[k], xx, yy, a)
    tn = max(0, min(1, (4.2 - t) / .5))                                                           # we come in out of a tunnel, like every time
    if tn > 0:
        dark = np.full_like(im, 0) + np.array([20, 13, 12], np.uint8)
        for n in range(-1, 4):
            xx = int(n * 420 - (t * 1050) % 420); a0, a1 = max(0, xx), min(WW, xx + 90)
            if a1 > a0: dark[110:124, a0:a1] = (120, 190, 235)
        im = dark if tn >= 1 else np.concatenate([im[:, :int(WW * (1 - tn))], dark[:, int(WW * (1 - tn)):]], 1)
    return im


T.outside = outside


def words(im, key, a, b, t, y):
    if a <= t < b: over(im, TEXT[key], 0 if TEXT[key].shape[1] == W else 0, y, min(1, (t - a) / .3, (b - t) / .3))


def aboard(t):
    im = T.frame(t); v = T.speed(t)
    speaking = None
    for i, (at, who, a1, a2) in enumerate(TALK):
        d = max(4.6, 2.2 + .09 * len(a2) + .05 * len(a1)); nxt = TALK[i + 1][0] if i + 1 < len(TALK) else 1e9; d = min(d, nxt - at - .1)
        if at <= t < at + d: speaking = (i, who, t - at, at + d - t)
    for i, m in enumerate(BIG):
        x, y = HOMEX[i], 1.6 * math.sin(t * 9.1 + i * 1.3) * v; go = LEAVE[i]
        if speaking and speaking[1] == i and speaking[2] < .5: y -= 14 * math.sin(speaking[2] / .5 * math.pi)
        if t > go:
            u = t - go; x += 330 * u * u / (u + .6); y -= abs(math.sin(u * 8)) * 16
        if x - 130 > W: continue
        r = im[612:630, max(0, int(x) - 86):min(W, int(x) + 86)]
        if r.size: r[:] = cv2.convertScaleAbs(r, alpha=.72)
        over(im, m, x - 128, 620 - 256 + y)
    if speaking:
        i, who, a0, z0 = speaking; k = min(1, a0 / .25, z0 / .25); over(im, TEXT[f't{i}'], 0, 624, k)
        if k > .5:
            if isinstance(who, int): x, y = HOMEX[who], 624
            else: wx, wd, _ = WAIT[who]; x, y = int(40 + wx + box(SM[who])[0] + wd / 2), 92 + 297 - 96 + int(np.nonzero(SM[who][..., 3].any(1))[0].min())
            pts = [(x - 10, 634), (x + 10, 634), (x, 624)] if isinstance(who, int) else [(x - 8, y - 12), (x + 8, y - 12), (x, y - 2)]
            cv2.fillPoly(im, [np.array(pts, np.int32)], rgb('#ffd07a'), cv2.LINE_AA)
    for k, (a, b, lines) in enumerate(STANZAS):
        for i in range(len(lines)):
            at = a + i * (5.5 if k == 0 else 4.0)
            if at <= t < b:
                q = ease((t - at) / 1.6); over(im, TEXT[f'p{k}{i}'], 40 + 20, 92 + 50 + i * 36 + 8 * (1 - q), q * ease((b - t) / 1.5))
    if 72 < t < 134: over(im, TEXT['by'], 0, 648, min(1, (t - 72) / 1, (134 - t) / 1)) if not speaking else None
    if 162.5 < t: im = cv2.convertScaleAbs(im, alpha=max(0, (BEACH - t) / 2.5))
    return im


# ---------------------------------------------------------------- the beach
HB = 300                                                                                           # the horizon out here


def beach_land():
    q = random.Random(11); o = f'<linearGradient id="bs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a6590"/><stop offset=".15" stop-color="#3d4a7e"/><stop offset="1" stop-color="#1c2650"/></linearGradient>' + R(0, HB, 1280, 130, 'url(#bs)')
    o += ''.join(R(q.randint(0, 1270), q.randint(HB + 4, 400), q.randint(14, 70), 2, '#f0b99a', f'opacity="{q.choice([.16, .25, .34])}"') for _ in range(150))
    # the point, with the train standing on it, lit
    o += P('M0 366Q120 356 300 362T520 376Q560 384 600 402L0 420Z', '#221d40')
    for k in range(5):
        x = 30 + k * 94; o += R(x, 334, 88, 28, '#c9c4d6', 'rx="7"') + R(x, 353, 88, 5, '#ff5f3f') + ''.join(R(x + 7 + i * 13, 340, 9, 11, '#ffe6a0') for i in range(6)) + C_(x + 18, 363, 4, '#141028') + C_(x + 70, 363, 4, '#141028')
    o += C_(500, 347, 3, '#fff6cf') + L_('M20 367H505', '#141028', 3)
    # the town and the works, the other way
    o += P('M820 402Q900 372 1010 376T1280 366V420H800Z', '#221d40')
    o += refinery(1066, 374, .66, '#2e2a52')
    for u, hh in ((0, 30), (30, 30), (88, 24), (118, 118), (141, 86), (162, 140), (162, 96), (182, 70), (240, 34), (274, 104), (288, 132), (70, 44), (150, 64), (230, 44)): o += C_(1066 + u * .66 + 3, 373 - hh * .66, 2, '#ffedc0')
    for k, x in enumerate((850, 916, 984)): o += house(x, 384 + k % 2 * 4, 52, 30, ('#6a4a66', '#4a4a74', '#6a5560')[k], '#2a1c38', lights=True)
    o += palm(836, 392, 96, -12, '#161230') + palm(972, 388, 116, 10, '#161230') + palm(1046, 384, 78, -6, '#161230') + palm(566, 408, 92, 12, '#161230')
    # sand
    o += f'<linearGradient id="sd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#94707c"/><stop offset=".35" stop-color="#6e5268"/><stop offset="1" stop-color="#3a2c46"/></linearGradient>'
    o += P('M0 408Q160 398 320 408T640 406T960 410T1280 404V720H0Z', 'url(#sd)') + L_('M0 408Q160 398 320 408T640 406T960 410T1280 404', '#f4d9c8', 3, 'opacity=".55"')
    o += ''.join(R(q.randint(0, 1270), q.randint(420, 716), q.randint(2, 7), 2, '#d9b0a0', f'opacity="{q.choice([.15, .25, .35])}"') for _ in range(520))
    o += tower(724, 428, 1.05)
    # a blanket, everybody's
    o += P('M556 662L736 656L766 706L530 712Z', '#c9553d') + ''.join(L_(f'M{556 - 26 * k / 4 + 30 * k / 4:.0f} {662 + 50 * k / 4:.0f}L{736 + 30 * k / 4:.0f} {656 + 50 * k / 4:.0f}', '#f4e6c0', 4) for k in (1, 2, 3))
    # the yule log, from paris. the one baguette
    o += f'<g transform="translate(262 690)">{R(-27, -13, 52, 24, "#5a3324", "rx=" + chr(34) + "10" + chr(34))}<ellipse cx="25" cy="-1" rx="7" ry="12" fill="#d9a878"/><ellipse cx="25" cy="-1" rx="3" ry="6" fill="#5a3324"/>' + L_('M-20 -5H12M-22 3H6', '#3a1f16', 2) + P('M-24 -13q12 -6 24 0t22 0l0 4q-24 6 -46 0Z', '#f4efe6') + '</g>'
    o += '<g transform="translate(1022 668) rotate(14)">' + R(-9, -46, 18, 94, '#d9a056', 'rx="9"') + ''.join(L_(f'M-6 {y}l12 -10', '#f4d190', 4) for y in (-24, -4, 16, 36)) + '</g>'
    # the fire pit: a round concrete one
    o += '<ellipse cx="640" cy="606" rx="108" ry="33" fill="#8b8794"/><ellipse cx="640" cy="600" rx="108" ry="31" fill="#b7b2be"/><ellipse cx="640" cy="600" rx="84" ry="22" fill="#241a24"/>' + L_('M596 608L682 592M598 592L686 608M620 614L662 588', '#5a3324', 9)
    return o


# the back of the circle (small) and the front of it (nearer, bigger): (who, x, feet)
BACK = [(k, x, y) for k, x, y in (('seoul', 70, 556), ('shanghai', 188, 540), ('taipei', 308, 524), ('hongkong', 432, 508), ('hanoi', 564, 500), ('kolkata', 712, 500), ('mumbai', 844, 508), ('istanbul', 966, 524), ('athens', 1090, 540), ('lisbon', 1208, 556))]
FRONT = [(k, x, y) for k, x, y in (('manila', 70, 690), ('paris', 183, 700), ('cake', 342, 708), ('frog', 452, 712), ('mug', 828, 712), ('nigiri', 938, 708), ('bangkok', 1103, 700), ('newyork', 1211, 690))]
SPEC = dict(REST, mug=MUG, nigiri=NIG, frog=FIRST[2], cake=FIRST[3])
SAY = [(171, 'cake', 'is this the fire?', ''), (176.5, 'mug', 'this is the fire.', ''),
       (187, 'nigiri', 'whose blanket is this?', ''), (193, 'athens', 'Όλων.', "everybody's."),
       (203, 'paris', 'J’ai apporté la bûche.', 'i brought the yule log.'), (209.5, 'nigiri', 'that one does not go on the fire.', ''),
       (219, 'nigiri', 'one baguette. eighteen of us.', ''), (225, 'paris', 'Ça suffira.', 'it will do.'),
       (237, 'seoul', '따뜻하다.', 'warm.'), (246, 'manila', 'Maligayang Pasko.', 'merry christmas.'), (253, 'bangkok', 'เมี้ยว', 'meow.'),
       (264, 'mug', 'a plane.', ''), (270, 'shanghai', '还有人在路上。', "somebody's still on the way."),
       (279, 'hanoi', 'Còn chỗ không?', 'is there any room?'), (284.5, 'newyork', 'move up.', ''),
       (293, 'cake', 'the frog is upside down.', ''), (299, 'frog', '八十四のうちの一つです。', 'one of eighty-four.'),
       (311, 'mug', 'トンネルを抜けると、家でした。', 'we came out of the tunnel and we were home.'),
       (320, 'nigiri', '残業は？', 'and overtime?'), (326, 'mug', '東京に置いてきました。', 'we left it in Tokyo.')]
LAST = 340.


def make_beach():
    B = {}
    with Shot() as s:
        sk = lambda a, b, c, n: s.svg(1280, 420, f'<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{a}"/><stop offset=".45" stop-color="{b}"/><stop offset=".72" stop-color="{c}"/></linearGradient>' + R(0, 0, 1280, 420, 'url(#g)') + ''.join(R(x, y, wd, 7, '#f0a888', f'rx="3.5" opacity="{op}"') for x, y, wd, op in ((80, 236, 330, .28), (170, 248, 180, .2), (760, 212, 420, .22), (900, 226, 200, .16), (430, 268, 260, .3))), n, False)
        B['dusk'] = sk('#243070', '#6a5592', '#f58e5c', 'bdusk'); B['night'] = sk('#090d2c', '#1b2154', '#6a4a78', 'bnight')
        B['land'] = s.svg(1280, 720, beach_land(), 'bland')
        B['lip'] = s.svg(1280, 720, '<path d="M532 600A108 31 0 0 0 748 600L724 600A84 22 0 0 1 556 600Z" fill="#b7b2be"/><path d="M532 600A108 31 0 0 0 748 600V606A108 33 0 0 1 532 606Z" fill="#8b8794"/>', 'blip')
        B['mark'] = s.svg(1280, 720, '<text x="1262" y="712" font-size="17" font-weight="700" fill="#fff1d6" text-anchor="end" opacity=".75">@officenoun</text>', 'bmark')
        for i, (_, _, a1, a2) in enumerate(SAY): B[f's{i}'] = s.svg(1280, 110, f'<text x="640" y="48" font-size="34" font-weight="700" fill="#fff6df" stroke="#1c1430" stroke-width="6" style="paint-order:stroke" text-anchor="middle" font-family="{FONT}">{a1}</text><text x="640" y="88" font-size="25" font-weight="500" fill="#ffd07a" stroke="#1c1430" stroke-width="5" style="paint-order:stroke" text-anchor="middle">{a2}</text>', 'bsay')
        B['last'] = s.svg(1280, 110, '<text x="640" y="68" font-size="50" font-weight="700" fill="#fff6df" stroke="#1c1430" stroke-width="7" style="paint-order:stroke" text-anchor="middle">the fire\'s on. there\'s room.</text>', 'blast')
    yy, xx = np.mgrid[0:330, 0:640].astype(np.float32); B['glows'] = []                               # the warm circle, at thirteen sizes
    for q in np.linspace(.94, 1.06, 13):
        g = np.clip(1 - np.sqrt(((xx - 320) / (320 * q)) ** 2 + ((yy - 165) / (180 * q)) ** 2), 0, 1) ** 2
        B['glows'].append(np.dstack([g * 20, g * 70, g * 150]).astype(np.uint8))
    B['big'] = {k: noun(SPEC[k], 4) for k, _, _ in FRONT}; B['small'] = {k: noun(SPEC[k], 3) for k, _, _ in BACK}
    return B


def flames(im, t, k):
    for n, (col, wd, hh) in enumerate((((40, 90, 235), 62, 86), ((40, 160, 255), 44, 66), ((130, 230, 255), 24, 40))):
        pts = [(640 - wd, 598)]
        for j in range(1, 10):
            u = j / 10; x = 640 - wd + 2 * wd * u; tip = j % 2
            y = 598 - hh * math.sin(u * math.pi) ** .6 * (1 if tip else .48) * (1 + .18 * math.sin(t * (7.3 + j) + j * 2 + n) + .1 * math.sin(t * 13.1 + j * 5)) * k
            pts.append((x + 4 * math.sin(t * 5 + j + n), y))
        pts += [(640 + wd, 598), (640 + wd * .5, 610), (640 - wd * .5, 610)]
        cv2.fillPoly(im, [np.array([(int(x * 8), int(y * 8)) for x, y in pts], np.int32)], col, cv2.LINE_AA, 3)


_r = random.Random(21)
SPARKS = [(182 + i * 1.55 + _r.uniform(-1, 1), _r.uniform(30, 1250), _r.uniform(14, 190), _r.uniform(5, 9), _r.uniform(-40, 40), _r.choice([1, 1, 1, 2]), _r.uniform(0, 6)) for i in range(96)]


def beach_frame(B, t):
    night = ease((t - 180) / 150); im = np.zeros((720, 1280, 3), np.uint8); im[:420] = mix(B['dusk'], B['night'], night); im[420:] = im[419]
    for i in range(40):                                                                           # the first few real ones
        x, y = (i * 353) % 1270 + 5, (i * 97) % 190 + 6; k = ease((t - 200 - i * 3) / 20)
        if k > 0: dot(im, x, y, 1, (230, 240, 255), k * (.6 + .4 * math.sin(t * 2 + i)))
    for at, tx, ty, dur, sway, r, ph in SPARKS:                                                   # sparks go up and stay
        u = (t - at) / dur
        if u <= 0: continue
        if u < 1:
            q = 1 - (1 - u) ** 2; x = 640 + (tx - 640) * q ** 1.6 + sway * math.sin(u * 9 + ph) * (1 - u); y = 540 + (ty - 540) * q
            dot(im, x, y, 2, (int(60 + 190 * u), int(150 + 90 * u), 255))
        else: dot(im, tx, ty, r, (225, 240, 255), .65 + .35 * math.sin(t * 2.3 + ph * 3))
    over(im, B['land'], 0, 0)
    for k in range(12):                                                                          # last light on the water
        yy = HB + 5 + k * 8; wd = (70 - k * 3 + 20 * math.sin(t * 1.3 + k * 1.9)) * (1 - .75 * night); x = 640 + 9 * math.sin(t * .8 + k)
        cv2.line(im, (int(x - wd), yy), (int(x - wd * .2), yy), (110, 150, 240), 2, cv2.LINE_AA); cv2.line(im, (int(x + wd * .25), yy), (int(x + wd * .9), yy), (120, 165, 245), 2, cv2.LINE_AA)
    for n, (yy, sp) in enumerate(((396, 1.0), (402, .7))):                                        # the edge of the water, coming and going
        dy = 3 * math.sin(t * .75 + n * 2.4)
        for x in range(610, 800, 62): cv2.line(im, (x + n * 24, int(yy + dy)), (x + 40 + n * 24, int(yy + dy + 1)), (206, 216, 240), 2, cv2.LINE_AA)
    for a, b_, y0, y1, sz in ((167, 192, 236, 118, 1.3), (222, 248, 250, 140, 1.1), (261, 279, 96, 150, 2.2), (312, 340, 244, 150, 1.0)):
        if a < t < b_:
            u = (t - a) / (b_ - a); plane(im, t, 1300 - 1340 * u if sz > 2 else 1180 - 760 * u, y0 + (y1 - y0) * u, sz if sz > 2 else sz - .7 * u)
    fk = 1 + .1 * math.sin(t * 8.7) + .07 * math.sin(t * 15.3 + 1); r = im[390:720, 320:960]; br = .7 * math.sin(t * 1.9) + .3 * math.sin(t * 5.3); cv2.addWeighted(r, 1, B['glows'][int(round(6 + 6 * br))], .75 * fk, 0, r)
    say = None
    for i, (at, who, a1, a2) in enumerate(SAY):
        nxt = SAY[i + 1][0] if i + 1 < len(SAY) else 1e9; d = min(nxt - at - .1, max(4.8, 2.4 + .09 * len(a2) + .06 * len(a1)))
        if at <= t < at + d: say = (i, who, t - at, at + d - t)
    hop = lambda who: -10 * math.sin(say[2] / .5 * math.pi) if say and say[1] == who and say[2] < .5 else 0
    head = {}

    def put(who, sp, x, feet, sc):
        a = sp[..., 3]; xs = np.nonzero(a.any(0))[0]; ys = np.nonzero(a.any(1))[0]; cx = (xs.min() + xs.max() + 1) / 2; bot = ys.max() + 1
        head[who] = (x, feet - (bot - ys.min()))
        cv2.ellipse(im, (int(x), int(feet)), (13 * sc, 2 * sc), 0, 0, 360, (44, 30, 50), -1, cv2.LINE_AA)
        if who == 'frog':                                                                         # a headstand, now and then
            up = ease((t - 196) / 2) - ease((t - 212) / 2) + ease((t - 286) / 2) - ease((t - 309) / 2) + ease((t - 344) / 2)
            if up > .001:
                body = sp[ys.min():bot, xs.min():xs.max() + 1]; bh, bw = body.shape[:2]; n = int(math.hypot(bh, bw)) + 4; pad = np.zeros((n, n, 4), np.uint8)
                pad[(n - bh) // 2:(n - bh) // 2 + bh, (n - bw) // 2:(n - bw) // 2 + bw] = body
                ang = 180 * up + 2.5 * math.sin(t * 1.9) * (up > .98); pad = cv2.warpAffine(pad, cv2.getRotationMatrix2D((n / 2, n / 2), ang, 1), (n, n), flags=cv2.INTER_NEAREST)
                lowest = np.nonzero(pad[..., 3].any(1))[0].max() + 1; over(im, pad, x - n / 2, feet - lowest - 6 * math.sin(up * math.pi)); return
        over(im, sp, x - cx, feet - bot + hop(who))

    for who, x, feet in BACK: put(who, B['small'][who], x, feet, 3)
    flames(im, t, 1.)
    over(im, B['lip'], 0, 0)
    for i in range(7):                                                                            # loose sparks close to the fire
        u = (t * .45 + i * .143) % 1; dot(im, 640 + 30 * math.sin(i * 2.4 + t) * u + 18 * math.sin(i * 7), 560 - 74 * u, 1, (90, 190, 255), 1 - u)
    for who, x, feet in FRONT: put(who, B['big'][who], x, feet, 4)
    if say and t < LAST - 1:
        i, who, a0, z0 = say; k = min(1, a0 / .25, z0 / .25); over(im, B[f's{i}'], 0, 44, k)
        if k > .5:
            x, y = head[who]; y -= 7
            cv2.fillPoly(im, [np.array([(int(x - 9), int(y - 10)), (int(x + 9), int(y - 10)), (int(x), int(y))], np.int32)], rgb('#ffd07a'), cv2.LINE_AA)
    if t > LAST: over(im, B['last'], 0, 70, min(1, (t - LAST) / 1.2) * max(0, min(1, (357 - t) / 5)))
    over(im, B['mark'], 0, 0)
    if t < BEACH + 3: im = cv2.convertScaleAbs(im, alpha=max(0, (t - BEACH) / 3))
    return im


# ---------------------------------------------------------------- the sound
def sound(path):
    import soundfile as sf, noise as N
    SR = N.SR; sig = N.sg; f32 = np.float32; rng = np.random.default_rng(1224); T_ = 360; n = T_ * SR; B = N.Y.Bus(T_); M = cities.CITY['tokyo']['music']
    tt = np.arange(T_ * FPS) / FPS; v = np.interp(np.arange(n) / SR, tt, [Q0.speed(x) for x in tt]).astype(f32); t = np.arange(n) / SR
    env = lambda a, b, fi, fo: (np.clip((t - a) / fi, 0, 1) * np.clip((b - t) / fo, 0, 1)).astype(f32)
    w = rng.normal(0, 1, n); lo = sig.lfilter(*sig.butter(2, 150, fs=SR), sig.lfilter([1], [1, -.985], w)); lo /= lo.std(); md = sig.lfilter(*sig.butter(2, [260, 900], 'band', fs=SR), w); md /= md.std()
    tun = np.clip((4.6 - t) / 1.4, 0, 1)
    B.a += ((lo * (.004 * env(-1, BEACH, 1, 6) + .020 * v) * (1 + 1.5 * tun) + md * .0042 * v * (1 + 2.6 * tun)))[:, None].astype(f32)                       # the rails, running down to nothing
    k = int(.09 * SR); e = np.exp(-np.arange(k) / SR / .016); cl = sig.lfilter(*sig.butter(2, [180, 1500], 'band', fs=SR), rng.normal(0, 1, k)) * e; cl = (cl / np.abs(cl).max() + .8 * np.sin(6.2832 * 74 * np.arange(k) / SR) * np.exp(-np.arange(k) / SR / .03)).astype(f32); x = .3
    while x < Q0.P[-1] - .2:
        for d, g in ((0, 1), (.135, .8), (.62, .55), (.755, .45)):
            tm = Q0.when(x + d)
            if tm < STOPT - .5: B.put(tm, cl, .046 * g * max(.12, Q0.speed(tm)) ** .7 * (1.5 if tm < 4 else 1), -.25 + .5 * (d > .5))
        x += 1.62
    voice = lambda m: N.box(m)
    def phrase(t0, t1, vol, step, notes):
        x = t0; i = 0
        while x < t1:
            m, d = notes[i % len(notes)]
            if m: B.put(x, voice(m), vol, .2 * math.sin(i))
            x += d * step; i += 1
    tune = [(m, d) for m, d in M['tune']]; ch = M['chords']
    phrase(6.5, STOPT - 4, .12, M['beat'], tune)                                                   # the tokyo tune, on the way in
    for j in range(int((STOPT - 8) / 4.2)): B.put(6.5 + j * 4.2, N.pad([m + 12 for m in ch[j % len(ch)]], 5.4), .03)
    B.put(STOPT + .4, N.hiss(1.4), .055); B.put(STOPT + 2.2, N.bell(98., 11.), .11)                  # stopped. the bell, once
    for j, a in enumerate((70., 78.5, 87., 95.5)): B.put(a, N.pad([m + 12 for m in ch[j % len(ch)]], 11.), .04)
    phrase(73, 104, .065, M['beat'] * 3.2, tune)
    for a, m in ((112.0, 0), (116., 1), (120., 2), (124., 0)): B.put(a, N.pad([q + 12 for q in ch[m % len(ch)]], 9.), .035); B.put(a + .2, voice(ch[m % len(ch)][-1] + 12), .05, .1)
    B.put(OFF, N.hiss(1.0), .045)
    for i, a in enumerate((139., 143., 147., 152.5)): B.put(a + .25, N.wood((72, 69, 67, 60)[i], .25), .07, .4)
    sea = sig.lfilter(*sig.butter(2, [90, 1100], 'band', fs=SR), rng.normal(0, 1, n)); sea /= sea.std()
    swell = (.35 + .65 * np.clip(np.sin(6.2832 * t / 9.3), 0, 1) ** 2 + .25 * np.clip(np.sin(6.2832 * t / 13.7 + 2), 0, 1) ** 2)
    B.a += (sea * swell * (.004 * env(STOPT, BEACH + 4, 12, 6) + .011 * env(BEACH - 3, 362, 8, 1)))[:, None].astype(f32)
    x = BEACH
    while x < 359.6:                                                                             # the fire
        m = int(SR * rng.uniform(.002, .012)); c = (rng.normal(0, 1, m) * np.exp(-np.arange(m) / (m * .2))).astype(f32)
        c = sig.lfilter(*sig.butter(2, [900, 6000], 'band', fs=SR), c).astype(f32); B.put(x, c, .012 * rng.uniform(.2, 1) ** 2 * min(1, (x - BEACH) / 4) * 2.4, rng.uniform(-.2, .2)); x += rng.exponential(.11)
    fl = sig.lfilter(*sig.butter(2, 320, fs=SR), rng.normal(0, 1, n)); fl /= fl.std(); B.a += (fl * .0045 * env(BEACH, 362, 6, 1) * (1 + .3 * np.sin(t * 5.1) * np.sin(t * 1.7)))[:, None].astype(f32)
    for j in range(13): B.put(170 + j * 13.2, N.pad([m + 12 for m in ch[(j if j < 11 else 0) % len(ch)]], 15.), .032)
    phrase(176, 325, .06, M['beat'] * 4.5, tune)
    home = ch[0][0]
    for a, m, g in ((330., home + 31, .07), (334., home + 28, .065), (338., home + 24, .08), (341., home + 36, .04)): B.put(a, voice(m), g)
    B.put(338., N.pad([home + 12, home + 19, home + 28], 20.), .045)
    y = B.a; ir = np.zeros(int(1.5 * SR), f32); kk = np.arange(len(ir)) / SR; wet = np.stack([sig.fftconvolve(y[:, c], (np.random.default_rng(c).normal(0, 1, len(ir)) * np.exp(-kk / .32) * (kk > .012)).astype(f32), 'full')[:n] for c in (0, 1)], 1); wet *= .16 * y.std() / (wet.std() + 1e-9)
    out = N.Y.to_level(sig.sosfilt(sig.butter(2, 28, 'high', fs=SR, output='sos'), y + wet, axis=0).astype(f32))
    sf.write(path, out, SR, subtype='PCM_16'); print('sound', round(len(out) / SR, 2), 's, peak', round(float(np.abs(out).max()), 3))


BM = None


def frame(t):
    global BM
    if t < BEACH: return aboard(t)
    if BM is None: BM = make_beach()
    return beach_frame(BM, t)


if __name__ == '__main__':
    if OUT.endswith('.wav'): sound(OUT)
    elif AT:
        t0 = time.time(); ims = [frame(a) for a in AT]
        if len(ims) % 2: ims.append(np.zeros_like(ims[0]))
        cv2.imwrite(OUT, cv2.vconcat([cv2.hconcat(ims[i:i + 2]) for i in range(0, len(ims), 2)])); print(round((time.time() - t0) / len(AT) * 1000), 'ms a frame')
    else:
        ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-maxrate', '2800k', '-bufsize', '5600k', '-g', '180', '-keyint_min', '180', '-sc_threshold', '0', '-bf', '2', '-pix_fmt', 'yuv420p', OUT + '.tmp.mp4'], stdin=subprocess.PIPE)
        t0 = time.time()
        for n in range(360 * FPS):
            ff.stdin.write(frame(n / FPS).tobytes())
            if n % 1800 == 0: print(n, round(n / max(.01, time.time() - t0)), 'fps', flush=True)
        ff.stdin.close(); assert ff.wait() == 0; os.replace(OUT + '.tmp.mp4', OUT); print(OUT, os.path.getsize(OUT) // 1000000, 'MB', round(time.time() - t0), 's')
