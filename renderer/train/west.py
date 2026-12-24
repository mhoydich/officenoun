"""the western half of the line: kolkata, mumbai, istanbul, athens, paris, lisbon, new york. cities.py picks WEST up.
   news checked on dec 24: weather from open-meteo, the moon from forbes (23 dec), kolkata fog from hindustan times. the poems are old enough to belong to everybody; the english is ours."""
from art import *
from cities import DUSK, MUG, NIG, TC, TH

MW, NW_ = 5200, 4800
foff = lambda stop: int((stop - 11) * 7)                      # where the window is, in each strip, while we stand at this stop
moff = lambda stop: int((stop - 11) * 42) % MW
G = lambda x, y, s, body: f'<g transform="translate({x:.0f} {y:.0f}) scale({s})">{body}</g>'
R = lambda x, y, w, h, c, extra='': f'<rect x="{x:.0f}" y="{y:.0f}" width="{w:.0f}" height="{h:.0f}" fill="{c}" {extra}/>'
P = lambda d, c, extra='': f'<path d="{d}" fill="{c}" {extra}/>'
L = lambda d, c, w, extra='': f'<path d="{d}" stroke="{c}" stroke-width="{w}" fill="none" {extra}/>'
C_ = lambda x, y, r, c, extra='': f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{r}" fill="{c}" {extra}/>'
E = lambda x, y, rx, ry, c: f'<ellipse cx="{x:.0f}" cy="{y:.0f}" rx="{rx}" ry="{ry}" fill="{c}"/>'


def at(stop, sx, draw):
    """something in the mid strip that's at screen x sx when we stop (drawn three times, the strip goes round)"""
    x = (moff(stop) + sx) % MW; return ''.join(draw(x + k) for k in (-MW, 0, MW))


def elsewhere(stop, seed, draw, step=(260, 520), clear=(-160, 1360)):
    """things all along the mid strip except where we stand"""
    r = random.Random(seed); o = []; x = 40; a = (moff(stop) + clear[0]) % MW; span = clear[1] - clear[0]
    while x < MW - 200:
        if (x - a) % MW > span and (x + 200 - a) % MW > span: o.append(draw(x, r))
        x += r.randint(*step)
    return ''.join(o)


def river(w, h, c, glint, seed, n=420, top=HZ + 2): return water(0, w, top, h, c, glint, seed, n)


def lamps(x0, x1, y, seed, c='#ffd48a', gap=(9, 16), r=2.4):
    q = random.Random(seed); o = []; x = x0
    while x < x1: o.append(C_(x, y + q.randint(-1, 1), r, c)); x += q.randint(*gap)
    return ''.join(o)


def railing(w, h, c, post=46, y=346, kind=0):
    o = R(0, h - 20, w, 24, c) + L(f'M0 {y}H{w}', c, 6) + ''.join(L(f'M{x} {y}V{h - 18}', c, 5) for x in range(0, w, post))
    return o


def lamppost(x, h, c, glow='#ffe2a0', top=232): return L(f'M{x} {h}V{top}', c, 7) + R(x - 9, top - 20, 18, 20, c) + R(x - 6, top - 16, 12, 13, glow) + P(f'M{x - 13} {top - 20}L{x} {top - 30}L{x + 13} {top - 20}Z', c)


def gull(x, y, s, c): return L(f'M{x - 14 * s} {y}q{7 * s} {-9 * s} {14 * s} 0q{7 * s} {-9 * s} {14 * s} 0', c, max(1.5, 3 * s))


def ferry(x, y, s, hull, house, lit, funnel):
    o = P('M-90 -22H92L72 6H-72Z', hull) + R(-64, -46, 124, 25, house) + R(-44, -64, 76, 19, house) + R(-6, -84, 20, 21, funnel) + ''.join(R(-58 + i * 17, -40, 9, 11, lit) for i in range(7)) + ''.join(R(-38 + i * 17, -60, 9, 9, lit) for i in range(4)) + R(-92, -23, 186, 4, house) + L('M-110 10h70M40 12h90', lit, 3, 'opacity=".45"')
    return G(x, y, s, o)


def dinghy(x, y, s, hull, hood):
    o = P('M-70 -16Q0 16 78 -26L58 6Q0 18 -54 4Z', hull) + P('M-30 -8q22 -30 48 -2Z', hood) + C_(46, -38, 7, hull) + L('M46 -32V-10M46 -26L66 -16M62 -30L86 12', hull, 4) + L('M-90 12h60M20 14h80', '#ffd2a4', 3, 'opacity=".4"')
    return G(x, y, s, o)


# ---------------- kolkata
def howrah(x, w, deck, c, rail):
    """two towers, the long arms reaching down to the banks and to the hung span in the middle. rivets not drawn"""
    a, b, top = x + w * .26, x + w * .74, deck - 168
    pts = [(x, deck - 14), (a, top), (x + w * .40, deck - 66), (x + w * .5, deck - 78), (x + w * .60, deck - 66), (b, top), (x + w, deck - 14)]
    o = L('M' + 'L'.join(f'{u:.0f} {v:.0f}' for u, v in pts), c, 8)
    yat = lambda u: next(v0 + (v1 - v0) * (u - u0) / (u1 - u0) for (u0, v0), (u1, v1) in zip(pts, pts[1:]) if u0 <= u <= u1 + .5)
    xs = [x + w * i / 30 for i in range(31)]
    for i, u in enumerate(xs):
        o += L(f'M{u:.0f} {yat(u):.0f}V{deck}', c, 3)
        if i < 30: v = xs[i + 1]; o += L(f'M{u:.0f} {yat(u) if i % 2 else deck:.0f}L{v:.0f} {deck if i % 2 else yat(v):.0f}', c, 2)
    for t in (a, b):
        o += P(f'M{t - 20} {deck + 44}L{t - 8} {top - 8}H{t - 1}L{t - 10} {deck + 44}ZM{t + 20} {deck + 44}L{t + 8} {top - 8}H{t + 1}L{t + 10} {deck + 44}Z', c) + R(t - 8, top - 10, 16, 9, c) + ''.join(L(f'M{t - 9 - k * 2.4} {top + 24 + k * 36}H{t + 9 + k * 2.4}', c, 4) for k in range(4)) + R(t - 30, deck + 22, 60, 26, c)
    return o + R(x - 30, deck - 3, w + 60, 13, c) + lamps(x, x + w, deck - 6, 5, rail, (20, 26))


def kol_far(w, h):
    s = 150; o = ridge(w, HZ + 4, 12, 41, '#4d5890', '#8a7ba0', h) + river(w, h, '#3a4a80', '#ffc08e', 42) + blocks(0, foff(s) - 90, HZ + 4, 14, 46, 43, '#46508a', '#ffd48a', chance=.25) + blocks(foff(s) + 740, w, HZ + 4, 14, 44, 44, '#46508a', '#ffd48a', chance=.3)
    return o + howrah(foff(s) - 150, 600, 262, '#2e3868', '#ffd48a') + trees(foff(s) - 230, foff(s) - 140, HZ + 6, 45, '#333d70', 18, 34, (10, 22)) + trees(foff(s) + 620, foff(s) + 690, HZ + 6, 46, '#333d70', 16, 28, (10, 20))


def kol_mid(w, h):
    s = 150
    def bank(x, r):
        k = r.random()
        if k < .55: return blocks(x, x + 190, HZ + 8, 30, 74, r.randint(0, 999), '#2a3264', '#ffd48a', chance=.55) + trees(x, x + 200, HZ + 12, r.randint(0, 999), '#1d2450', 22, 44, (30, 60))
        return dinghy(x + 90, 320, .9, '#1b2148', '#8d4a3c') + lamps(x + 60, x + 62, 312, 1)
    o = elsewhere(s, 47, bank, (240, 420))
    for sx, y, z, hood in ((250, 294, .72, '#b0583f'), (420, 284, .48, '#c98d46'), (860, 297, .85, '#b0583f')): o += at(s, sx, lambda x: dinghy(x, y, z, '#1b2148', hood))
    o += at(s, 1110, lambda x: ferry(x, 292, .62, '#1b2148', '#d8cbb0', '#ffb24a', '#b9443a'))
    return o


def kol_near(w, h): return railing(w, h, '#141a3a') + ''.join(lamppost(x, h, '#141a3a') for x in range(120, w - 60, 760)) + ''.join(trees(x, x + 90, h - 8, x, '#10152f', 40, 70, (24, 40)) for x in range(520, w - 200, 1130))


# ---------------- mumbai
def sealink(x, deck, c, cable):
    o = ''
    for t, hh in ((x + 110, 168), (x + 330, 150)):
        o += ''.join(L(f'M{t} {deck - hh + 12 + k * 9}L{t + d * (26 + k * 13)} {deck}', cable, 1.4) for k in range(8) for d in (-1, 1))
        o += P(f'M{t - 13} {deck + 34}L{t - 3} {deck - hh + 40}V{deck - hh}H{t + 3}V{deck - hh + 40}L{t + 13} {deck + 34}H{t + 6}L{t} {deck - hh + 70}L{t - 6} {deck + 34}Z', c) + C_(t, deck - hh - 3, 3, '#ff7a5c')
    return o + R(x - 130, deck - 2, 700, 8, c) + ''.join(R(u, deck + 4, 7, 30, c) for u in range(x - 110, x + 560, 46)) + lamps(x - 130, x + 570, deck - 5, 8, '#ffe2a0', (15, 18), 1.8)


def mum_far(w, h):
    s = 40; a = foff(s); o = ridge(w, HZ + 4, 30, 51, '#4f5a92', '#96799a', h) + river(w, h, '#38487e', '#ffbe8c', 52)
    o += blocks(a + 650, a + 1220, HZ + 2, 30, 118, 53, '#3b4478', '#ffd48a', (22, 48), chance=.35) + blocks(a + 1300, w, HZ + 2, 30, 110, 54, '#3b4478', '#ffd48a', (22, 56), chance=.3)
    o += sealink(a + 20, 270, '#d7d2e4', '#c9c2dd')
    o += ''.join(C_(a + 24 + i * 11, 281 + 16 * math.sin(i / 49 * math.pi), 3.6 if i % 3 == 0 else 2.6, '#ffd873' if i % 4 else '#fff6df') for i in range(50))       # the necklace, on the near side of the bay
    return o


def local(x, y, n, seed):
    """the other train: cream and wine, windows lit, people in them"""
    r = random.Random(seed); o = ''
    for k in range(n):
        u = x + k * 196; o += R(u, y - 40, 190, 40, '#e8ddc0', 'rx="6"') + R(u, y - 40, 190, 7, '#8a2f4a') + R(u, y - 10, 190, 10, '#8a2f4a')
        for i in range(8):
            wx = u + 9 + i * 22.6
            if i in (2, 5): o += R(wx, y - 30, 16, 29, '#3a2436') + C_(wx + 8, y - 20, 4, '#171226') + R(wx + 3, y - 16, 10, 15, '#171226')
            else: o += R(wx, y - 29, 16, 16, '#ffcf7a') + (C_(wx + r.randint(5, 11), y - 20, 4.5, '#4a2c38') + R(wx + 3, y - 17, 10, 4, '#4a2c38') if r.random() < .7 else '')
        o += R(u + 14, y, 30, 7, '#171226') + R(u + 146, y, 30, 7, '#171226')
    return o + L(f'M{x - 20} {y + 8}H{x + n * 196 + 20}', '#201a34', 4)


def mum_mid(w, h):
    s = 40
    def thing(x, r):
        if r.random() < .5: return palms(x, x + 220, HZ + 40, r.randint(0, 999), '#171d44', 70, 120, (50, 110))
        return blocks(x, x + 170, HZ + 14, 24, 66, r.randint(0, 999), '#232b5c', '#ffd48a', chance=.55)
    o = elsewhere(s, 55, thing, (300, 560), (-60, 1300))
    o += at(s, 560, lambda x: local(x, 298, 4, 6))
    o += at(s, 40, lambda x: palms(x, x + 90, 302, 9, '#171d44', 90, 130, (50, 70)))
    return o


def mum_near(w, h): return R(0, h - 24, w, 26, '#141937') + ''.join(E(x, h - 22, 34, 15, '#141937') for x in range(20, w, 52)) + ''.join(palms(x, x + 60, h - 14, x, '#10152f', 80, 120, (80, 90)) for x in range(300, w - 200, 930)) + ''.join(L(f'M{x} {h - 20}V150M{x} 154h40', '#10152f', 7) + E(x + 40, 158, 9, 5, '#ffe2a0') for x in range(760, w - 80, 1210))


# ---------------- istanbul
def dome(x, base, r, c): return P(f'M{x - r} {base}a{r} {r * .92:.0f} 0 0 1 {2 * r} 0Z', c) + L(f'M{x} {base - r * .92:.0f}v{-max(6, r * .22):.0f}', c, 3)
def minaret(x, base, h, c, lit): return P(f'M{x - 5} {base}L{x - 3.4} {base - h * .84:.0f}H{x + 3.4}L{x + 5} {base}Z', c) + P(f'M{x - 3.4} {base - h * .84:.0f}L{x} {base - h:.0f}L{x + 3.4} {base - h * .84:.0f}Z', c) + ''.join(R(x - 8, base - h * q, 16, 5, c) + R(x - 7, base - h * q - 2, 14, 2, lit) for q in (.52, .72))
def mosque(x, base, s, c, lit, n=4):
    o = R(x - 86 * s, base - 34 * s, 172 * s, 34 * s, c) + dome(x - 62 * s, base - 30 * s, 26 * s, c) + dome(x + 62 * s, base - 30 * s, 26 * s, c) + R(x - 46 * s, base - 62 * s, 92 * s, 34 * s, c) + dome(x - 36 * s, base - 54 * s, 22 * s, c) + dome(x + 36 * s, base - 54 * s, 22 * s, c) + dome(x, base - 62 * s, 42 * s, c)
    o += ''.join(R(x + u * s, base - 22 * s, 6 * s, 10 * s, lit) for u in range(-74, 76, 18)) + ''.join(R(x + u * s, base - 56 * s, 5 * s, 8 * s, lit) for u in range(-32, 34, 16))
    for i, u in enumerate((-108, 108, -90, 90)[:n]): o += minaret(x + u * s, base - (14 * s if i > 1 else 0), (178 if i < 2 else 150) * s, c, lit)
    return o


def ist_far(w, h):
    s = 150; a = foff(s); o = ridge(w, HZ + 6, 52, 61, '#525c92', '#9b7d9c', h) + river(w, h, '#36477e', '#ffbe8c', 62)
    o += P(f'M{a - 80} {HZ + 4}Q{a + 140} {HZ - 66} {a + 300} {HZ - 40}Q{a + 400} {HZ - 20} {a + 440} {HZ + 4}Z', '#3b457a') + blocks(a - 60, a + 400, HZ + 4, 10, 30, 63, '#3b457a', '#ffd48a', (14, 30), chance=.4)
    o += mosque(a + 130, HZ - 40, .92, '#2d3668', '#ffd48a') + mosque(a + 340, HZ - 30, .56, '#333d70', '#ffd48a', 2)
    tx = a + 1010; o += blocks(a + 800, a + 1240, HZ + 4, 16, 62, 64, '#414b80', '#ffd48a', (18, 38), chance=.35) + R(tx - 21, HZ - 128, 42, 132, '#333d70') + R(tx - 26, HZ - 138, 52, 11, '#333d70') + P(f'M{tx - 24} {HZ - 138}L{tx} {HZ - 188}L{tx + 24} {HZ - 138}Z', '#2d3668') + ''.join(R(tx - 17 + i * 9, HZ - 128, 4, 9, '#ffd48a') for i in range(4))
    for u, sd in ((a + 1500, 1), (a + 2400, 2), (200, 3)): o += mosque(u, HZ + 2, .5, '#3b457a', '#ffd48a', 2) + blocks(u + 90, u + 520, HZ + 4, 16, 44, 70 + sd, '#414b80', '#ffd48a', (16, 34), chance=.3)
    return o


def ist_mid(w, h):
    s = 150
    def thing(x, r):
        k = r.random()
        if k < .45: return ferry(x + 100, 310 + r.randint(-6, 14), .8, '#1b2148', '#e6dcc4', '#ffb24a', '#c24a3a')
        if k < .75: return blocks(x, x + 180, HZ + 8, 26, 70, r.randint(0, 999), '#252d5e', '#ffd48a', chance=.55)
        return ''.join(gull(x + i * 46, 90 + r.randint(-20, 60), .9, '#f4f0ea') for i in range(4))
    o = elsewhere(s, 65, thing, (260, 440))
    o += at(s, 270, lambda x: ferry(x, 297, .92, '#1b2148', '#e6dcc4', '#ffb24a', '#c24a3a')) + at(s, 850, lambda x: ferry(x, 292, .56, '#1b2148', '#d8cbb0', '#ffb24a', '#c24a3a')) + at(s, 1130, lambda x: ferry(x, 299, .66, '#1b2148', '#e6dcc4', '#ffb24a', '#c24a3a'))
    for sx, y, z in ((120, 120, 1.), (170, 148, .8), (420, 196, .7), (660, 100, .9), (640, 150, .6), (450, 232, .55)): o += at(s, sx, lambda x: gull(x, y, z, '#f7f3ec'))
    return o


def ist_near(w, h): return railing(w, h, '#141a3a', 40, 348) + ''.join(lamppost(x, h, '#141a3a', top=238) for x in range(200, w - 60, 690)) + ''.join(gull(x, 318, 1.5, '#e9e4dc') for x in range(520, w - 100, 870))


# ---------------- athens
def parthenon(x, base, s, stone, shade, lit):
    o = R(-120, -10, 240, 10, shade) + R(-112, -17, 224, 7, stone)
    for i in range(9):
        u = -104 + i * 26; broken = i in (5,)
        o += P(f'M{u - 7} -17L{u - 5} {-58 if broken else -92}H{u + 5}L{u + 7} -17Z', stone) + L(f'M{u} -20V{-56 if broken else -88}', shade, 2) + ('' if broken else R(u - 9, -97, 18, 6, stone))
    o += R(-113, -111, 122, 14, stone) + R(44, -111, 70, 14, stone) + P('M-113 -111L-34 -138L-6 -128L-14 -111Z', stone) + P('M44 -111L70 -124L114 -111Z', stone) + R(-113, -101, 122, 3, shade) + R(44, -101, 70, 3, shade)
    return G(x, base, s, o)


def sheep(x, y, s, wool, dark): return G(x, y, s, L('M-12 0v-12M-4 0v-12M8 0v-12M15 0v-12', dark, 3) + E(2, -18, 19, 12, wool) + C_(-12, -22, 8, wool) + C_(14, -22, 8, wool) + C_(2, -27, 9, wool) + E(-21, -24, 7, 8, dark) + L('M-23 -30l-6 -2', dark, 3))
def goat(x, y, s, c): return G(x, y, s, L('M-13 0v-15M-5 0v-15M9 0v-15M15 0v-15', c, 3) + E(2, -20, 18, 9, c) + P('M-10 -24L-20 -38L-30 -34L-31 -29L-20 -28L-14 -16Z', c) + L('M-21 -38q2 -12 12 -12M-25 -37q0 -10 8 -14', c, 2.5) + L('M-27 -29v7', c, 2) + L('M19 -23l6 -8', c, 4))
def cypress(x, base, h, c): return P(f'M{x} {base - h}Q{x + h * .17:.0f} {base - h * .4:.0f} {x + h * .09:.0f} {base}H{x - h * .09:.0f}Q{x - h * .17:.0f} {base - h * .4:.0f} {x} {base - h}Z', c)


ATH_SKY = [('#4f7fc4', '#a9c6da', '#ffd29a', '#fff6e8'), ('#33549e', '#d993ad', '#ff8660', '#ffe3cc'), ('#23306f', '#8c579c', '#f0705c', '#ffc0a8'), ('#0d1644', '#262a6e', '#6b4a94', '#5f67b6')]


def ath_far(w, h):
    s = 140; a = foff(s); o = ridge(w, HZ + 6, 46, 71, '#6a6098', '#b58498', h) + river(w, h, '#3b4a86', '#ffc292', 72)
    o += P(f'M{a - 90} {HZ + 6}C{a + 10} {HZ - 6} {a + 50} {HZ - 80} {a + 108} {HZ - 92}L{a + 330} {HZ - 98}C{a + 372} {HZ - 86} {a + 380} {HZ - 30} {a + 460} {HZ + 6}Z', '#5a4a72')
    o += L(f'M{a + 92} {HZ - 82}l26 -12h218l20 14', '#8a6a86', 7) + parthenon(a + 220, HZ - 96, 1.02, '#f0c9a2', '#a9758a', '#ffd48a')
    o += blocks(a - 80, a + 440, HZ + 6, 8, 24, 73, '#4a4478', '#ffd48a', (14, 28), chance=.45) + ''.join(cypress(a + u, HZ - v, 36, '#2f2c5a') for u, v in ((66, 26), (84, 34), (360, 30), (386, 16), (30, 8)))
    for u in (900, 1900, 2900): o += P(f'M{a + u} {HZ + 6}q90 -46 190 -34q70 6 150 34Z', '#544c80')
    return o


def ath_mid(w, h):
    s = 140; dk = '#262250'
    def thing(x, r):
        k = r.random()
        if k < .4: return P(f'M{x} {HZ + 50}q110 -76 240 -28v50H{x}Z', '#2c2858') + ''.join(sheep(x + 40 + i * 44, HZ + 14 - (i % 2) * 6, .9, '#d9cfd8', '#1d1a40') for i in range(3)) + cypress(x + 210, HZ + 28, 70, dk)
        if k < .75: return blocks(x, x + 170, HZ + 10, 24, 56, r.randint(0, 999), '#463a68', '#ffd48a', chance=.6, tank=.5) + cypress(x + 184, HZ + 10, 60, dk)
        return ferry(x + 110, 318, .7, '#1d1a40', '#efe4d2', '#ffb24a', '#3f6ab0')
    o = elsewhere(s, 74, thing, (280, 470))
    o += at(s, -10, lambda x: P(f'M{x} 300V286q120 -34 260 -18q110 8 180 32Z', '#2c2858'))
    for sx, y, z in ((78, 272, 1.18), (146, 264, 1.05), (212, 270, 1.12)): o += at(s, sx, lambda x: sheep(x, y, z, '#f3e8ea', '#1d1a40'))
    o += at(s, 246, lambda x: sheep(x, 272, .62, '#fff6f2', '#1d1a40'))                                                             # and the child, beside its mother
    o += at(s, 318, lambda x: goat(x, 268, 1.35, '#1d1a40')) + at(s, 36, lambda x: cypress(x, 300, 92, dk)) + at(s, 414, lambda x: cypress(x, 298, 58, dk))
    o += at(s, 840, lambda x: ferry(x, 296, .72, '#1d1a40', '#efe4d2', '#ffb24a', '#3f6ab0')) + at(s, 1150, lambda x: cypress(x, 302, 80, dk))
    return o


def ath_near(w, h):
    o = R(0, h - 22, w, 24, '#171436')
    for x in range(40, w - 80, 210): o += E(x, h - 26, 52, 22, '#171436') + E(x + 34, h - 34, 30, 22, '#171436')
    return o + ''.join(cypress(x, h - 10, 150, '#131030') + cypress(x + 34, h - 10, 104, '#131030') for x in range(400, w - 100, 990))


def cat(x, y, s, c): return G(x, y, s, P('M-14 0Q-18 -30 -2 -34Q14 -32 16 0Z', c) + C_(-2, -40, 11, c) + P('M-12 -44L-11 -58L-3 -49ZM1 -49L9 -58L9 -43Z', c) + L('M14 -3q18 2 14 -18', c, 5) + C_(-6, -41, 1.8, '#ffd48a') + C_(3, -41, 1.8, '#ffd48a'))


# ---------------- paris
def eiffel(x, base, h, c):
    o = P(f'M{x - h * .2:.0f} {base}Q{x - h * .075:.0f} {base - h * .26:.0f} {x - h * .052:.0f} {base - h * .34:.0f}L{x - h * .03:.0f} {base - h * .58:.0f}L{x - 3} {base - h * .9:.0f}H{x + 3}L{x + h * .03:.0f} {base - h * .58:.0f}L{x + h * .052:.0f} {base - h * .34:.0f}Q{x + h * .075:.0f} {base - h * .26:.0f} {x + h * .2:.0f} {base}H{x + h * .12:.0f}Q{x} {base - h * .26:.0f} {x - h * .12:.0f} {base}Z', c)
    return o + R(x - h * .085, base - h * .24, h * .17, h * .026, c) + R(x - h * .058, base - h * .355, h * .116, h * .024, c) + R(x - h * .026, base - h * .9, h * .052, h * .04, c) + L(f'M{x} {base - h * .9:.0f}V{base - h}', c, 3)


def zinc(x0, x1, base, seed, lo=30, hi=62):
    """a paris block: stone, windows, the grey-blue roof with its dormers, and a row of pots"""
    r = random.Random(seed); o = ''; x = x0
    while x < x1:
        w, hh, rf = r.randint(90, 170), r.randint(lo, hi), r.randint(24, 32); y = base - hh; wall = r.choice(['#6d5a72', '#5d4f6e', '#7a6276']); roof = r.choice(['#46557e', '#3d4a72', '#515f88'])
        o += R(x, y, w, hh + 60, wall) + P(f'M{x} {y}L{x + 12} {y - rf}H{x + w - 12}L{x + w} {y}Z', roof) + R(x + 10, y - rf - 3, w - 20, 4, '#8a93b4') + ''.join(L(f'M{u} {y}l3 {-rf}', '#6a76a0', 1.5) for u in range(x + 14, x + w - 14, 15))
        for u in range(x + 18, x + w - 24, 34):
            o += P(f'M{u} {y - 3}v{-13}q8 -9 16 0v13Z', '#7d86a8') + R(u + 4, y - 14, 8, 10, '#ffd48a' if r.random() < .55 else '#2a3358')
        for j in range(y + 8, base - 6, 22):
            for u in range(x + 12, x + w - 14, 24): o += R(u, j, 9, 15, '#ffd48a' if r.random() < .4 else '#35305a')
        cx = x + r.randint(10, 30)
        while cx < x + w - 36: o += R(cx, y - rf - 15, 24, 14, '#8a5a5a') + ''.join(R(cx + 2 + k * 8, y - rf - 24, 5, 10, '#c4674a') for k in range(3)); cx += r.randint(50, 90)
        x += w + 2
    return o


def par_far(w, h):
    s = 100; a = foff(s); o = ridge(w, HZ + 4, 26, 81, '#5d6598', '#9c829c', h) + blocks(0, w, HZ + 6, 12, 40, 82, '#4d5488', '#ffd48a', (30, 70), chance=.3)
    o += eiffel(a + 250, HZ + 4, 254, '#2f3562') + dome(a + 1040, HZ - 44, 40, '#3c4274') + R(a + 996, HZ - 46, 88, 52, '#3c4274') + R(a + 1034, HZ - 94, 12, 14, '#3c4274') + R(a + 900, HZ - 24, 300, 30, '#444b80')
    return o


def par_mid(w, h):
    s = 100; a = moff(s)
    o = elsewhere(s, 83, lambda x, r: zinc(x, x + 260, HZ + 40, r.randint(0, 999), 36, 84), (300, 420))
    for x0, x1, lo, hi, sd in ((-150, 140, 44, 62, 2), (150, 470, 26, 34, 3), (480, 690, 18, 22, 4), (700, 1010, 36, 58, 5), (1030, 1300, 30, 44, 6)): o += at(s, x0, lambda x: zinc(x, x + x1 - x0 - 100, 312, sd, lo, hi))
    return o


def par_near(w, h):
    o = R(0, h - 26, w, 28, '#161a38') + ''.join(L(f'M{x} {h - 24}V{h - 52}', '#161a38', 4) for x in range(0, w, 22)) + L(f'M0 {h - 52}H{w}', '#161a38', 4)
    for x in range(380, w - 80, 870): o += R(x, h - 120, 46, 100, '#161a38') + ''.join(R(x + 4 + k * 14, h - 134, 10, 18, '#161a38') for k in range(3))
    return o + ''.join(lamppost(x, h, '#161a38', top=236) for x in range(120, w - 60, 1040))


# ---------------- lisbon
def redbridge(x, deck, c, dk):
    a, b = x + 130, x + 470; top = deck - 160; o = ''
    def cable(u0, v0, u1, v1, sag): return L(f'M{u0} {v0}Q{(u0 + u1) / 2} {(v0 + v1) / 2 + sag} {u1} {v1}', c, 4)
    o += cable(a, top, b, top, 250) + cable(x - 90, deck - 8, a, top, 50) + cable(b, top, x + 700, deck - 8, 50)
    for u in range(a + 14, b, 15):
        q = (u - a) / (b - a); v = top + 4 * q * (1 - q) * 125; o += L(f'M{u} {v:.0f}V{deck}', c, 1.4)
    for t in (a, b): o += R(t - 13, top - 8, 6, deck - top + 40, c) + R(t + 7, top - 8, 6, deck - top + 40, c) + ''.join(R(t - 9, top + k, 18, 6, c) for k in (0, 44, 90))
    return o + R(x - 100, deck - 2, 810, 12, c) + L(f'M{x - 100} {deck + 10}' + ''.join(f'l12 9l12 -9' for _ in range(34)), dk, 2.5) + ''.join(R(u, deck + 16, 10, 24, dk) for u in (x - 60, x + 640))


def lis_far(w, h):
    s = 40; a = foff(s); o = ridge(w, HZ + 2, 22, 91, '#5a6398', '#a0839e', h) + river(w, h, '#3a4c84', '#ffc48e', 92, 520) + blocks(0, a - 140, HZ + 2, 8, 30, 93, '#48528a', '#ffd48a', (12, 28), chance=.3) + blocks(a + 860, w, HZ + 2, 8, 30, 94, '#48528a', '#ffd48a', (12, 28), chance=.3)
    o += redbridge(a - 10, 260, '#cf4a38', '#8f3040')
    o += ''.join(P(f'M{a + u} {HZ + 1}q22 -12 44 0Z', '#3b4478') for u in (150, 720))
    return o


def lishouses(x0, n, base, seed):
    r = random.Random(seed); o = ''; x = x0
    for i in range(n):
        w, hh = r.randint(44, 74), r.randint(34, 70); wall = r.choice(['#c98f86', '#d8b48a', '#b9a3b4', '#d9cbb8', '#9fa9c4', '#c9a06a'])
        o += R(x, base - hh, w, hh + 60, wall) + P(f'M{x - 3} {base - hh}L{x + 8} {base - hh - 15}H{x + w - 8}L{x + w + 3} {base - hh}Z', '#a5503f')
        for j in range(base - hh + 7, base - 8, 20):
            for u in range(x + 8, x + w - 12, 18): o += R(u, j, 8, 12, '#ffd48a' if r.random() < .5 else '#4a3f66')
        x += w
    return o


def tram(x, y, s):
    o = P('M-70 -8V-52Q-70 -60 -58 -60H58Q70 -60 70 -52V-8Z', '#f2b41f') + R(-72, -8, 144, 8, '#8a5a16') + R(-60, -67, 120, 8, '#f4e6c0') + ''.join(R(-58 + i * 24, -51, 18, 22, '#fff0b8') + R(-58 + i * 24, -40, 18, 2, '#a8741a') for i in range(5)) + R(-70, -24, 140, 4, '#fff0c8') + C_(-42, 2, 8, '#2a2030') + C_(42, 2, 8, '#2a2030') + L('M6 -67L30 -92', '#2a2030', 3) + C_(64, -16, 3.5, '#fff6df')
    return G(x, y, s, o)


def lis_mid(w, h):
    s = 40
    def thing(x, r):
        if r.random() < .65: return lishouses(x, 4, HZ + 14, r.randint(0, 999))
        return tram(x + 90, HZ + 30, 1.05) + L(f'M{x - 40} {HZ + 40}h260', '#2a2650', 6)
    o = elsewhere(s, 95, thing, (280, 460), (-200, 1300))
    o += at(s, -30, lambda x: lishouses(x, 2, 310, 4)) + at(s, 660, lambda x: R(x, 290, 560, 30, '#33305c') + lishouses(x + 560, 3, 300, 7))
    o += at(s, 840, lambda x: tram(x, 287, 1.)) + at(s, 1060, lambda x: tram(x, 287, 1.))
    o += at(s, 240, lambda x: ferry(x, 297, .5, '#22254e', '#e9ddc6', '#ffb24a', '#e07a2e'))
    return o


def lis_near(w, h): return railing(w, h, '#1a1734', 34, 350) + ''.join(lamppost(x, h, '#1a1734', top=240) for x in range(260, w - 60, 720)) + ''.join(L(f'M{x} 0V{h}', '#1a1734', 6) + L(f'M{x} 40h-60', '#1a1734', 4) for x in range(640, w - 80, 1440))


# ---------------- new york
NY_SKY = [('#566b96', '#8f9cb8', '#d9b9a8', '#c9c8d6'), ('#3d4a7c', '#8a7596', '#d98a72', '#b7a4b8'), ('#262f62', '#5c4f82', '#a9636c', '#8d7798'), ('#0e1538', '#232a5a', '#4a4478', '#4a5290')]


def stonebridge(x, deck, c, cable, lit):
    a, b = x + 150, x + 500; top = deck - 172; o = ''
    def arc(u0, v0, u1, v1, sag): return L(f'M{u0} {v0}Q{(u0 + u1) / 2} {(v0 + v1) / 2 + sag} {u1} {v1}', cable, 3.5)
    o += arc(a, top + 6, b, top + 6, 262) + arc(x - 80, deck - 4, a, top + 6, 56) + arc(b, top + 6, x + 730, deck - 4, 56)
    for t in (a, b): o += ''.join(L(f'M{t} {top + 12}L{t + d * k * 24} {deck}', cable, 1.2) for k in range(1, 8) for d in (-1, 1))
    for u in range(a + 14, b, 14):
        q = (u - a) / (b - a); v = top + 6 + 4 * q * (1 - q) * 131; o += L(f'M{u} {v:.0f}V{deck}', cable, 1)
    for t in (a, b):
        o += P(f'M{t - 34} {deck + 44}V{top}H{t + 34}V{deck + 44}ZM{t - 23} {deck - 4}V{top + 62}Q{t - 22} {top + 40} {t - 12} {top + 26}Q{t - 3} {top + 40} {t - 3} {top + 62}V{deck - 4}ZM{t + 3} {deck - 4}V{top + 62}Q{t + 4} {top + 40} {t + 12} {top + 26}Q{t + 22} {top + 40} {t + 23} {top + 62}V{deck - 4}Z', c, 'fill-rule="evenodd"') + R(t - 39, top - 6, 78, 9, c) + R(t - 36, top + 14, 72, 4, c)
    return o + R(x - 90, deck - 2, 830, 10, c) + lamps(x - 90, x + 740, deck - 5, 11, lit, (22, 28), 1.8)


def ny_far(w, h):
    s = 56; a = foff(s); o = blocks(0, a + 40, HZ + 4, 30, 120, 101, '#434a76', '#ffd48a', (20, 46), (0, 3), (5, 7, 11, 13)) + blocks(a + 40, a + 480, HZ + 4, 36, 170, 102, '#4a5180', '#ffd48a', (20, 40), (0, 3), (5, 7, 11, 13)) + blocks(a + 480, a + 600, HZ + 4, 4, 12, 105, '#4a5180', '#ffd48a', (18, 30), (0, 2), (5, 7, 11, 13)) + blocks(a + 600, w, HZ + 4, 36, 180, 103, '#434a76', '#ffd48a', (20, 46), (0, 3), (5, 7, 11, 13))
    o += needle(a + 330, HZ - 100, 120, '#565d8c', '#ffd48a') + river(w, h, '#333f70', '#e9b49c', 104) + stonebridge(a - 220, 262, '#8a6468', '#cfc4d4', '#ffd48a')
    return o


def watertank(x, y, s, c, roof): return G(x, y, s, L('M-20 0L-13 -34M20 0L13 -34M-7 0L-5 -34M7 0L5 -34M-18 -8L13 -30M18 -8L-13 -30', c, 2.5) + R(-22, -76, 44, 44, c) + L('M-22 -66h44M-22 -54h44M-22 -42h44', roof, 2) + P('M-25 -76L0 -96L25 -76Z', roof))


def nyroofs(x0, x1, base, seed):
    r = random.Random(seed); o = ''; x = x0
    while x < x1:
        w, hh = r.randint(90, 160), r.randint(22, 50); wall = r.choice(['#5a3f52', '#4d3a58', '#6a4650', '#3f3a5c']); y = base - hh
        o += R(x, y, w, hh + 70, wall) + R(x - 3, y - 5, w + 6, 6, '#2b2444')
        for j in range(y + 8, base + 20, 22):
            for u in range(x + 10, x + w - 14, 26): o += R(u, j, 11, 15, '#ffd48a' if r.random() < .45 else '#2b2444')
        if r.random() < .7: o += watertank(x + r.randint(30, w - 30), y - 3, r.choice([.7, .85, 1.]), '#2b2444', '#1d1934')
        x += w + r.randint(0, 6)
    return o


def ny_mid(w, h):
    s = 56
    o = elsewhere(s, 106, lambda x, r: nyroofs(x, x + 250, HZ + 34, r.randint(0, 999)) if r.random() < .7 else ferry(x + 110, 312, .75, '#1d1934', '#e7dcc8', '#ffb24a', '#3a4f88'), (300, 440))
    o += at(s, -60, lambda x: nyroofs(x, x + 150, 306, 3)) + at(s, 880, lambda x: nyroofs(x, x + 320, 304, 5))
    o += at(s, 360, lambda x: ferry(x, 296, .72, '#1d1934', '#e7dcc8', '#ffb24a', '#3a4f88'))
    return o


def ny_near(w, h):
    r = random.Random(107)
    rain = ''.join(L(f'M{x} {y}l-7 24', '#cfd8ee', 1.6, 'opacity=".5"') for x, y in ((r.randint(0, w), r.randint(20, 330)) for _ in range(900)))
    return rain + railing(w, h, '#141632', 40, 350) + ''.join(lamppost(x, h, '#141632', top=236) for x in range(200, w - 60, 780))


# ---------------------------------------------------------------- the stops
def stop(**k): return dict(dict(sky=DUSK, temp=None), **k)


WEST = {}
WEST['kolkata'] = stop(
    name='কলকাতা', en='Kolkata', font="'Tiro Bangla', J", sunset='16:58', at='03:24', pt='03:28:25', zone='Asia/Kolkata', lat=22.57, lon=88.36, stop=150., go=300., ad=306.,
    sign=('ব্যাংকক', 'কলকাতা', 'মুম্বই'), signen=('Bangkok', 'Kolkata', 'Mumbai'), band='#c9713d', sun=540,
    led=['পরের স্টেশন কলকাতা   next stop, Kolkata', 'আজ ২৫ ডিগ্রি, বৃষ্টি নেই   25 degrees today and no rain. warm, for christmas eve', 'সকালের দিকে হালকা থেকে মাঝারি কুয়াশা   light to middling fog in the mornings', 'গত রাতের পূর্ণিমা ২০১৮-র পর সবচেয়ে বড়, আজও প্রায় গোল। উল্টো দিকের জানলায়   last night was the biggest full moon since 2018. still nearly round. other window', 'সূর্য ডোবে ৪টে ৫৮-য়   the sun goes down at 4:58. we will wait for it', 'চা মাটির ভাঁড়ে   tea comes in a clay cup, and the cup is yours'],
    far=kol_far, mid=kol_mid, near=kol_near,
    crew=[MUG, NIG, ('teal', 'dictionary', 'square-honey'), ('orange-yellow', 'fan', 'square-black')],
    lines=[(8, 0, 'নদীটা দেখছ?', 'see the river?'), (16, 1, 'কত চওড়া!', 'how wide it is.'), (25, 0, 'ওটাই হুগলি।', 'that is the Hooghly.'), (38, 1, 'আর ওই লোহার ব্রিজটা?', 'and the iron bridge?'), (48, 0, 'হাওড়া ব্রিজ। একটাও নাট-বল্টু নেই।', 'Howrah bridge. not one nut or bolt in it.'), (60, 1, 'তাহলে দাঁড়িয়ে আছে কী করে?', 'then what holds it up?'), (69, 0, 'রিভেট। আর অভ্যেস।', 'rivets. and habit.'),
           (101, 0, 'সামনে কলকাতা।', 'Kolkata, coming up.'), (113, 1, 'গন্ধটা পাচ্ছ? কেক।', 'smell that? cake.'), (162, 2, 'দাদা, এই ট্রেনটা কোথায় যায়?', 'excuse me, where does this train go?'), (171, 0, 'পশ্চিমে। সূর্যের সঙ্গে।', 'west. with the sun.'), (182, 3, 'আমি তো এক স্টেশন যাব বলে উঠেছি।', 'i only got on for one stop.'),
           (246, 2, 'পশ্চিমের জানলাটা দেখুন।', 'look out of the west window.'), (255, 0, 'চুপ। ডুবছে।', 'quiet. it is going.'), (273, 3, 'কাল আবার উঠবে?', 'will it come up again?'), (281, 1, 'উঠবে। আমাদের জন্য ওঠার দরকার নেই।', 'it will. it need not bother for us.'), (291, 0, 'এবার মুম্বই।', 'Mumbai next.'), (344, 2, 'ভাঁড়টা রেখে দিলাম।', 'i kept the clay cup.')],
    poem=dict(at=190, vert=0, cols=['দিনের শেষে ঘুমের দেশে ঘোমটা-পরা ওই ছায়া', 'ভুলালো রে ভুলালো মোর প্রাণ।', 'ও পারেতে সোনার কূলে আঁধারমূলে কোন্ মায়া', 'গেয়ে গেল কাজ-ভাঙানো গান।'], font="'Tiro Bangla'", size=34, y=58, lead=1.13, who='রবি', year='1906', en=['day ends, and in the land of sleep a veiled shadow', 'has carried off, carried off my heart.', 'on the golden bank across, where the dark begins,', 'some spell went singing a song that stops all work.'], by='rabindranath tagore, the last ferry, 1906'),
    yoga=('চুরাশিটা আসন। একটা ব্যাঙ।', 'কীভাবে করতে হয়, সে দেখিয়ে দেয়।', 'বিনা পয়সায়। বসে বসেও শুরু করা যায়।'),
    music=dict(voice='koto', low='guitar', songvoice='blown', beat=.55, vol=.16, echo=True,
               tune=[(71, 1), (74, 1), (78, 2), (76, 1), (74, 1), (71, 2), (69, 1), (71, 1), (74, 1), (71, 1), (67, 4), (66, 1), (67, 1), (71, 2), (74, 1), (76, 1), (78, 1), (79, 1), (78, 2), (74, 2), (76, 1), (74, 1), (71, 1), (69, 1), (67, 4), (None, 4)],
               chords=[(43, 50, 59), (43, 50, 62), (45, 52, 62), (43, 50, 59)], song=[(67, 3), (71, 2), (74, 4), (76, 1.5), (78, 3.5), (74, 3), (71, 4), (69, 1.5), (71, 2.5), (74, 3), (71, 2), (69, 2), (67, 5), (71, 3), (74, 3), (67, 6)],
               bell=(110., 11.), door=[(78, 0), (74, .42)], leave=[(67, .3), (71, .3), (74, .3), (78, .6), (79, .3), (78, .3), (74, .3), (76, .3), (74, .6), (71, .3), (69, .3), (67, 1.2)]))

WEST['mumbai'] = stop(
    name='मुंबई', en='Mumbai', font="'Mukta', J", sunset='18:07', at='04:36', pt='04:37:15', zone='Asia/Kolkata', lat=19.08, lon=72.88, stop=40., go=190.,
    sign=('कोलकाता', 'मुंबई', 'दुबई'), signen=('Kolkata', 'Mumbai', 'Dubai'), band='#8a2f4a', sun=520,
    led=['अगला स्टेशन मुंबई   next stop, Mumbai', 'आज 31 डिग्री, आसमान साफ़। दिसंबर ही है   31 degrees and a clear sky. it is december, honestly', 'कल रात का पूरा चाँद 2018 के बाद सबसे बड़ा था। आज भी लगभग गोल है   last night was the biggest full moon since 2018. still nearly round', 'सूरज 6:07 पर डूबेगा   the sun sets at 6:07. no rush', 'चौथी सीट पर आधा ही बैठा जाता है   the fourth seat takes half of you', 'पहले उतरने दीजिए   let people off first'],
    far=mum_far, mid=mum_mid, near=mum_near,
    crew=[MUG, NIG, ('green', 'backpack', 'square-black'), ('darkpink', 'wave', 'square-blue')],
    lines=[(8, 0, 'मुंबई आने वाली है।', 'Mumbai, any minute now.'), (16, 1, 'कितनी बत्तियाँ!', 'so many lights.'), (24, 0, 'इसे रानी का हार कहते हैं।', "they call that the queen's necklace."), (51, 2, 'भाई, थोड़ा सरकना।', 'shift up a bit, friend.'), (60, 1, 'चौथी सीट हमेशा होती है।', 'there is always a fourth seat.'), (72, 3, 'देखो, अभी।', 'look. now.'), (81, 0, 'गया।', 'gone.'), (90, 1, 'रुको, एक बात सुनो।', 'wait. listen to this.'),
           (156, 2, 'माँ भी यही कहती थीं।', 'my mother used to say that.'), (164, 3, 'कि जल्दी मत करो?', 'not to hurry?'), (172, 2, 'कि पौधे को पानी दो।', 'to water the plants.'), (194, 0, 'चलो।', 'off we go.'), (204, 1, 'वो लोकल हमसे आगे निकल गई।', 'that local is beating us.'), (214, 0, 'उसे सूरज के साथ नहीं चलना।', "it isn't keeping pace with the sun."), (224, 3, 'वड़ा पाव लोगे?', 'vada pav?'), (231, 1, 'हाँ, एक।', 'yes. one.'), (282, 2, 'अब आगे क्या?', 'what comes next?'), (291, 0, 'समंदर, काफ़ी सारा।', 'a great deal of sea.'), (310, 3, 'खिड़की खुली रहने दो।', 'leave the window open.')],
    poem=dict(at=100, vert=0, cols=['धीरे-धीरे रे मना,', 'धीरे सब कुछ होय,', 'माली सींचे सौ घड़ा,', 'ऋतु आए फल होय।'], font="'Yatra One'", size=38, y=58, lead=1.06, who='कबीर', year='15th century', en=['slowly, slowly, my heart.', 'everything happens slowly.', 'the gardener may pour a hundred pots;', 'the fruit comes when it is the season.'], by='kabir, about five hundred years ago'),
    yoga=('चौरासी आसन। एक मेंढक।', 'कैसे करना है, वो करके दिखाता है।', 'मुफ़्त। बैठे-बैठे भी शुरू कर सकते हैं।'),
    music=dict(voice='keys', low='guitar', songvoice='bowed', beat=.5, vol=.15,
               tune=[(69, 1), (73, 1), (76, 1), (78, 1), (76, 2), (73, 2), (71, 1), (73, 1), (71, 1), (69, 1), (68, 4), (69, 1), (73, 1), (76, 1), (80, 1), (81, 2), (78, 2), (76, 1), (78, 1), (76, 1), (73, 1), (71, 2), (69, 4), (None, 2)],
               chords=[(45, 52, 61), (50, 57, 66), (47, 54, 62), (52, 59, 68)], song=[(64, 3), (69, 2), (73, 4), (71, 2), (73, 2), (76, 5), (78, 2), (76, 3), (73, 4), (71, 2), (69, 3), (68, 2), (71, 3), (73, 2), (71, 2), (69, 7)],
               bell=(98., 11.), door=[(81, 0), (76, .42)], leave=[(69, .3), (73, .3), (76, .3), (81, .6), (80, .3), (76, .3), (78, .3), (76, .3), (73, .6), (71, .3), (68, .3), (69, 1.2)]))

WEST['istanbul'] = stop(
    name='İstanbul', en='Istanbul', font="J", sunset='17:40', at='06:36', pt='06:40:07', zone='Europe/Istanbul', lat=41.01, lon=28.98, stop=150., go=300., ad=306.,
    sign=('Dubai', 'İstanbul', 'Atina'), signen=('Dubai', 'Istanbul', 'Athens'), band='#c24a3a', sun=540,
    led=['Sıradaki istasyon İstanbul   next stop, Istanbul', 'Bugün 14 derece, yağmur görünmüyor   14 degrees today, no rain to speak of', 'Dün geceki dolunay 2018’den beri en büyüğüydü, bu akşam hâlâ neredeyse tam   last night was the biggest full moon since 2018. still nearly round', 'Güneş 17.40’ta batıyor. Vapur bekleyebilir   the sun sets at 17:40. the ferry can wait', 'Martılara simit serbest, trenden değil   feeding the gulls is fine, but not from the train', 'Çay taze   the tea is fresh'],
    far=ist_far, mid=ist_mid, near=ist_near,
    crew=[MUG, NIG, ('orange', 'cat', 'square-green-blue-multi'), ('gold', 'doughnut', 'square-black')],
    lines=[(8, 0, 'Deniz göründü.', 'there is the sea.'), (16, 1, 'Deniz mi, Boğaz mı?', 'the sea, or the strait?'), (25, 0, 'Burada sorma, uzun sürer.', "don't ask that here. it takes all night."), (40, 1, 'Martılar bizimle geliyor.', 'the gulls are coming with us.'), (50, 0, 'Sana bakıyorlar.', "it's you they're looking at."), (59, 1, 'Ben pirincim. Simit değilim.', 'i am rice. i am not a simit.'), (100, 0, 'Birazdan İstanbul.', 'Istanbul shortly.'), (114, 1, 'Şu ışıklar vapur mu?', 'are those lights a ferry?'), (123, 0, 'Karşıya geçiyor.', "it's crossing over."),
           (161, 2, 'Burası boş mu?', 'is this seat free?'), (225, 3, 'Çay var mı?', 'is there any tea?'), (232, 2, 'Şimdi değil. Bak.', 'not now. look.'), (251, 1, 'Battı.', "it's down."), (259, 3, 'Işıklar hemen yandı.', 'and the lights came straight on.'), (270, 0, 'Tanıştık işte.', "well, now we've met."), (279, 2, 'Ben Tekir.', "i'm Tekir."), (287, 3, 'Ben Halka.', "i'm Halka."), (344, 1, 'Görüşürüz, İstanbul.', 'see you, Istanbul.')],
    poem=dict(at=172, vert=0, cols=['Gelin tanış olalım,', 'işi kolay kılalım,', 'sevelim sevilelim,', 'dünya kimseye kalmaz.'], font="'Cormorant Garamond'", size=40, y=58, lead=1.02, style='italic', who='YE', year='c. 1300', en=['come, let us get to know each other,', 'let us make things easy,', 'let us love and be loved.', 'nobody gets to keep the world.'], by='yunus emre, about seven hundred years ago'),
    yoga=('Seksen dört duruş. Bir kurbağa.', 'Nasıl yapılacağını o gösteriyor.', 'Ücretsiz. Oturarak da başlanır.'),
    music=dict(voice='guitar', low='guitar', songvoice='blown', beat=.5, vol=.17, echo=True,
               tune=[(69, 1), (70, 1), (73, 2), (74, 1), (73, 1), (70, 1), (69, 1), (73, 1), (74, 1), (76, 2), (74, 1), (73, 1), (70, 2), (69, 2), (76, 1), (77, 1), (76, 1), (74, 1), (73, 2), (74, 1), (73, 1), (70, 1), (73, 1), (70, 1), (68, 1), (69, 4), (None, 4)],
               chords=[(45, 52, 57), (46, 53, 58), (43, 50, 58), (45, 52, 61)], song=[(69, 4), (70, 1.5), (73, 3.5), (74, 2), (76, 5), (74, 1.5), (77, 2), (76, 3), (74, 2), (73, 4), (70, 2), (73, 1.5), (70, 2.5), (68, 2), (69, 8)],
               bell=(92., 12.), door=[(76, 0), (73, .42)], leave=[(69, .3), (73, .3), (76, .3), (81, .6), (80, .3), (77, .3), (76, .3), (74, .3), (73, .6), (70, .3), (68, .3), (69, 1.2)]))

WEST['athens'] = stop(
    name='Αθήνα', en='Athens', font="'GFS Didot', J", sunset='17:10', at='07:06', pt='07:10:16', zone='Europe/Athens', lat=37.98, lon=23.73, stop=140., go=300., ad=306., sky=ATH_SKY,
    sign=('Πόλη', 'Αθήνα', 'Παρίσι'), signen=('Istanbul', 'Athens', 'Paris'), band='#3f6ab0', sun=540,
    led=['Επόμενη στάση: Αθήνα   next stop, Athens', 'Σήμερα μπόρες, ως 14 βαθμοί. Η ομπρέλα καλά έκανε και ήρθε   showers today, 14 at most. good call on the umbrella', 'Η χθεσινή πανσέληνος ήταν η μεγαλύτερη από το 2018. Απόψε είναι ακόμα σχεδόν γεμάτη   last night was the biggest full moon since 2018. still nearly full', 'Ο ήλιος δύει στις 17:10   the sun sets at 5:10', 'Τα κάλαντα ειπώθηκαν. Τα μελομακάρονα τελειώνουν   the carols have been sung. the honey biscuits are running out', 'Αριστερά ο λόφος. Δεν χρειάζεται συστάσεις   the hill, on your left. it needs no introduction'],
    far=ath_far, mid=ath_mid, near=ath_near,
    plat=cat(832, 303, .9, '#2b2440') + cat(868, 303, .66, '#c9804a') + cat(1125, 303, .8, '#e6d8c4'),
    crew=[MUG, NIG, ('blue-sky', 'owl', 'square-honey'), ('rust', 'goat', 'square-black')],
    lines=[(8, 0, 'Μυρίζει βρεγμένο χώμα.', 'it smells of wet earth.'), (17, 1, 'Έβρεξε.', "it's been raining."), (28, 0, 'Τώρα άνοιξε.', "it's cleared now."), (44, 1, 'Κοίτα, πρόβατα.', 'look. sheep.'), (52, 0, 'Γυρίζουν σπίτι.', "they're going home."), (72, 1, 'Και μια κατσίκα.', 'and a goat.'), (81, 0, 'Πάντα υπάρχει μια κατσίκα.', "there's always a goat."), (110, 1, 'Φτάνουμε Αθήνα.', "we're coming into Athens."),
           (153, 2, 'Καλησπέρα. Έχει θέση;', 'good evening. is there room?'), (161, 0, 'Κάτσε, κάτσε.', 'sit, sit.'), (173, 3, 'Η μαμά μου ξέρει ότι θα αργήσω.', "my mum knows i'll be late."), (184, 2, 'Δεν θα αργήσεις. Εδώ είναι πάντα απόγευμα.', "you won't be. it's always early evening here."), (199, 1, 'Κοιτάξτε δυτικά.', 'everybody, look west.'), (211, 0, 'Σσς.', 'shh.'),
           (279, 3, 'Πάω σπίτι.', "i'm going home."), (286, 2, 'Με αυτό το τρένο;', 'on this train?'), (294, 0, 'Όλοι σπίτι πάμε.', "we're all going home."), (345, 1, 'Καλό βράδυ, Αθήνα.', 'good evening, Athens.')],
    poem=dict(at=222, vert=0, cols=['Ἔσπερε πάντα φέρων', 'ὄσα φαίνολις ἐσκέδασ᾽ Αὔως,', 'φέρεις ὄιν, φέρεις αἶγα,', 'φέρεις ἄπυ μάτερι παῖδα.'], font="'GFS Didot'", size=36, y=66, lead=0.98, who='Σαπφώ', year='c. 600 BC', en=['evening star, you bring home everything', 'the bright dawn scattered.', 'you bring the sheep, you bring the goat,', 'you bring the child back to its mother.'], by='sappho, about two thousand six hundred years ago'),
    yoga=('Ογδόντα τέσσερις στάσεις. Ένας βάτραχος.', 'Σου δείχνει πώς φτάνει εκεί.', 'Δωρεάν. Αρχίζεις και καθιστός.'),
    music=dict(voice='koto', low='guitar', songvoice='bowed', beat=.66, vol=.16,
               tune=[(76, 2), (74, 1), (72, 1), (71, 2), (69, 2), (72, 1), (74, 1), (76, 3), (None, 1), (77, 2), (76, 1), (74, 1), (76, 2), (72, 2), (74, 1), (72, 1), (71, 1), (68, 1), (69, 4), (None, 3)],
               chords=[(45, 52, 60), (41, 48, 57), (43, 50, 59), (40, 47, 56), (45, 52, 60), (50, 57, 65), (40, 47, 56), (45, 52, 60)], song=[(69, 4), (72, 2), (76, 6), (74, 2), (72, 2), (74, 5), (71, 3), (72, 2), (76, 3), (77, 3), (76, 6), (72, 2), (71, 2), (68, 2), (69, 8)],
               bell=(87., 13.), bellvol=.12, door=[(76, 0), (72, .42)], leave=[(69, .3), (72, .3), (76, .3), (81, .6), (79, .3), (76, .3), (77, .3), (76, .3), (74, .6), (72, .3), (71, .3), (69, 1.2)]))

WEST['paris'] = stop(
    name='Paris', en='Paris', font="J", sunset='16:57', at='07:54', pt='07:57:27', zone='Europe/Paris', lat=48.85, lon=2.35, stop=100., go=250., ad=256.,
    sign=('Athènes', 'Paris', 'Lisbonne'), signen=('Athens', 'Paris', 'Lisbon'), band='#33488f', sun=540,
    led=['Prochain arrêt : Paris   next stop, Paris', 'Ciel couvert, 11 degrés au mieux, pas de pluie   overcast, 11 at best, no rain', 'La pleine lune d’hier était la plus grosse depuis 2018. Ce soir, elle est encore presque ronde   last night was the biggest full moon since 2018. still nearly round', 'Le soleil se couche à 16 h 57   the sun sets at 4:57', 'La bûche est au frais. Ne demandez pas où   the yule log is somewhere cold. do not ask where', 'Il reste une baguette. Une.   one baguette left. one.'],
    far=par_far, mid=par_mid, near=par_near,
    crew=[MUG, NIG, ('foggrey', 'paintbrush', 'square-red'), ('cold', 'cloud', 'square-blue')],
    lines=[(8, 0, 'Voilà les toits.', 'here come the roofs.'), (16, 1, 'Que des cheminées.', 'nothing but chimneys.'), (26, 0, 'Il y en a des milliers.', 'thousands of them.'), (42, 1, 'La tour n’est pas allumée ?', "isn't the tower lit up?"), (50, 0, 'Il fait encore jour.', "it's still daylight."), (80, 1, 'On arrive.', "we're pulling in."),
           (112, 2, 'Pardon, c’est libre ?', 'sorry, is this free?'), (120, 0, 'Oui, installez-vous.', 'yes, make yourself at home.'), (131, 3, 'Je ne reste pas longtemps.', "i won't be staying long."), (194, 2, 'Le voici.', 'here it is.'), (202, 0, 'Regardez.', 'look.'), (212, 1, 'Bonne nuit, soleil.', 'good night, sun.'), (221, 3, 'Je peux passer devant, si vous voulez.', 'i can go in front of it, if you like.'), (230, 2, 'Surtout pas.', 'please do not.'), (240, 1, 'C’est très bien comme ça.', "it's very good as it is."),
           (300, 0, 'Prochain arrêt, Lisbonne.', 'next stop, Lisbon.'), (309, 3, 'Ce sera encore le soir ?', 'will it still be evening?'), (318, 0, 'Toujours.', 'always.')],
    poem=dict(at=140, vert=0, cols=['Sois sage, ô ma Douleur,', 'et tiens-toi plus tranquille.', 'Tu réclamais le Soir ;', 'il descend ; le voici :'], font="'Cormorant Garamond'", size=40, y=58, lead=1.02, style='italic', who='CB', year='1861', en=['be good, my sorrow,', 'and keep a little stiller.', 'you asked for the evening.', 'it is coming down. here it is.'], by='charles baudelaire, recueillement'),
    yoga=('Quatre-vingt-quatre postures. Une grenouille.', 'Elle vous montre comment on y arrive.', 'Gratuit. On peut commencer assis.'),
    music=dict(voice='keys', low='keys', songvoice='bowed', beat=.46, bar=3, vol=.15,
               tune=[(76, 2), (74, 1), (72, 2), (69, 1), (71, 1), (72, 1), (74, 1), (76, 3), (77, 2), (76, 1), (74, 2), (71, 1), (72, 1), (71, 1), (68, 1), (69, 3), (72, 2), (76, 1), (81, 3), (79, 2), (77, 1), (76, 3), (74, 1), (76, 1), (74, 1), (72, 2), (71, 1), (69, 3), (None, 3)],
               chords=[(45, 52, 60), (45, 52, 60), (50, 57, 65), (45, 52, 60), (40, 47, 56), (43, 50, 59), (48, 55, 64), (40, 47, 56)], song=[(64, 3), (69, 3), (72, 4), (71, 2), (72, 2), (76, 6), (77, 2), (76, 2), (74, 5), (72, 2), (71, 3), (76, 3), (74, 2), (71, 2), (69, 7)],
               bell=(98., 11.), door=[(81, 0), (76, .42)], leave=[(69, .3), (72, .3), (76, .3), (81, .6), (80, .3), (81, .3), (84, .3), (83, .3), (81, .6), (80, .3), (76, .3), (81, 1.2)]))

WEST['lisbon'] = stop(
    name='Lisboa', en='Lisbon', font="J", sunset='17:19', at='09:18', pt='09:19:36', zone='Europe/Lisbon', lat=38.72, lon=-9.14, stop=40., go=190.,
    sign=('Paris', 'Lisboa', 'Dakar'), signen=('Paris', 'Lisbon', 'Dakar'), band='#2f8f5b', sun=620,
    led=['Próxima estação: Lisboa   next stop, Lisbon', 'Hoje 15 graus e quase sem nuvens   15 today and hardly a cloud', 'A lua cheia de ontem foi a maior desde 2018. Hoje ainda está quase inteira   last night was the biggest full moon since 2018. still nearly round', 'O sol põe-se às 17h19   the sun sets at 5:19', 'Noite de consoada: o bacalhau está de molho há dois dias   christmas eve: the salt cod has been soaking for two days', 'Há um elétrico cheio. Há sempre um elétrico cheio   there is a full tram. there is always a full tram'],
    far=lis_far, mid=lis_mid, near=lis_near,
    crew=[MUG, NIG, ('teal-light', 'sailboat', 'square-black'), ('purple', 'boombox', 'square-honey')],
    lines=[(8, 0, 'Olha o rio.', 'look at the river.'), (16, 1, 'Isso é um rio? Parece o mar.', 'that is a river? it looks like the sea.'), (26, 0, 'É o Tejo. Ele sabe.', "it's the Tagus. it knows."), (34, 1, 'Que ponte tão vermelha.', 'that is a very red bridge.'), (52, 2, 'Boa tarde. Cabe mais um?', 'afternoon. room for one more?'), (62, 0, 'Cabe sempre.', 'there is always room.'), (72, 3, 'Eu trago a música.', "i've brought the music."), (82, 2, 'Agora não. Olha o sol.', 'not now. look at the sun.'), (99, 1, 'Foi-se.', 'gone.'),
           (165, 3, 'Isso dava uma canção.', 'that would make a song.'), (174, 2, 'Já deu várias.', "it's made several."), (194, 0, 'Lá vamos nós.', 'off we go.'), (204, 1, 'Vai haver rabanadas?', 'will there be rabanadas?'), (214, 0, 'No fim da linha há uma lareira.', 'there is a fire at the end of the line.'), (282, 3, 'Próxima paragem?', 'next stop?'), (291, 0, 'Do outro lado do mar.', 'over the sea.'), (308, 2, 'Eu sei o caminho.', 'i know the way.'), (318, 1, 'Todos dizem isso.', 'they all say that.')],
    poem=dict(at=108, vert=0, cols=['Mudam-se os tempos, mudam-se as vontades,', 'muda-se o ser, muda-se a confiança;', 'todo o mundo é composto de mudança,', 'tomando sempre novas qualidades.'], font="'Cormorant Garamond'", size=32, y=50, lead=1.1, style='italic', who='LC', year='1595', en=['the times change, and what we want changes.', 'what we are changes, and what we trust.', 'the whole world is made of change,', 'always taking on new ways to be.'], by='luís de camões, sixteenth century'),
    yoga=('Oitenta e quatro posturas. Um sapo.', 'Ele mostra como lá chega.', 'De graça. Pode começar sentado.'),
    music=dict(voice='guitar', low='guitar', songvoice='one', beat=.44, bar=3, vol=.17, echo=True,
               tune=[(69, 1), (71, 1), (72, 1), (76, 3), (74, 1), (72, 1), (71, 1), (72, 3), (71, 1), (69, 1), (68, 1), (71, 3), (69, 1), (68, 1), (69, 1), (64, 3), (72, 1), (74, 1), (76, 1), (81, 3), (79, 1), (77, 1), (76, 1), (74, 3), (76, 1), (74, 1), (71, 1), (69, 6), (None, 3)],
               chords=[(45, 52, 60), (45, 52, 60), (40, 47, 56), (40, 47, 56), (40, 47, 56), (45, 52, 60), (50, 57, 65), (45, 52, 60)], song=[(64, 2), (69, 3), (71, 2), (72, 5), (76, 4), (74, 2), (72, 2), (71, 5), (68, 3), (71, 2), (74, 4), (72, 2), (71, 3), (68, 2), (69, 8)],
               bell=(104., 11.), door=[(76, 0), (72, .42)], leave=[(69, .3), (72, .3), (76, .3), (81, .6), (80, .3), (76, .3), (77, .3), (76, .3), (74, .6), (71, .3), (68, .3), (69, 1.2)]))

WEST['newyork'] = stop(
    name='New York', en='New York', font="J", sunset='16:32', at='13:30', pt='13:33:00', zone='America/New_York', lat=40.70, lon=-73.99, sky=NY_SKY,
    sign=('Rio', '', 'Mexico City'), signen=('', '', ''), band='#ff8a2a', sun=540,
    plat='<text x="1250" y="140" font-size="56" font-weight="900" fill="#191b26" text-anchor="middle" font-family="J">New York</text>',
    led=['next stop, New York', 'heavy rain and wind in New York today. it is dry on this train', 'last night was the biggest full moon since 2018. it is still nearly round, somewhere above all that', 'the sun sets at 4:32, rain or no rain', 'christmas eve. somebody is still looking for the tape', 'stand clear of the closing doors'],
    far=ny_far, mid=ny_mid, near=ny_near,
    crew=[MUG, NIG, ('yellow', 'taxi', 'square-black'), ('red', 'firehydrant', 'square-blue')],
    lines=[(at_, who, a, '') for at_, who, a in ((8, 0, 'there’s the city.'), (16, 1, 'it’s pouring on it.'), (25, 0, 'not in here.'), (36, 1, 'every roof has a barrel on legs.'), (45, 0, 'that’s the drinking water.'),
           (68, 2, 'is this the uptown train?'), (76, 0, 'it’s the west one.'), (88, 3, 'i’ve been on a corner since june.'), (95, 1, 'sit down. please.'), (156, 3, 'he saw this?'), (163, 2, 'same river. more windows.'), (172, 1, 'here it goes.'), (184, 0, 'there.'), (194, 2, 'i know a faster way.'), (201, 0, 'that’s not the idea.'), (213, 3, 'did anyone bring tape?'), (223, 1, 'i’m sitting on it.'), (282, 0, 'mexico city next.'), (290, 2, 'long fare.'), (299, 3, 'good. i like sitting now.'))],
    poem=dict(at=100, vert=0, cols=['Flood-tide below me! I see you face to face!', 'Clouds of the west—sun there half an hour high—', 'I see you also face to face.'], font="'Cormorant Garamond'", size=34, y=58, lead=1.25, who='WW', year='1881', en=[''], by='walt whitman, crossing brooklyn ferry'),
    yoga=('eighty-four poses. one frog.', "he'll show you how he gets there.", 'free. you can start sitting down.'),
    music=dict(voice='keys', low='guitar', songvoice='blown', beat=.56, vol=.15,
               tune=[(67, 1), (70, 1), (74, 2), (72, 1), (70, 1), (67, 2), (65, 1), (67, 1), (70, 1), (72, 1), (74, 4), (77, 2), (74, 1), (72, 1), (70, 2), (67, 2), (69, 1), (70, 1), (69, 1), (65, 1), (67, 4), (None, 4)],
               chords=[(43, 53, 58), (48, 55, 64), (41, 52, 57), (46, 53, 62)], song=[(62, 3), (67, 2), (70, 4), (72, 2), (74, 5), (70, 2), (72, 2), (74, 3), (77, 4), (74, 3), (72, 2), (70, 3), (67, 2), (65, 2), (67, 8)],
               bell=(82., 13.), door=[(79, 0), (75, .42)], leave=[(67, .3), (70, .3), (74, .3), (79, .6), (77, .3), (74, .3), (75, .3), (74, .3), (72, .6), (70, .3), (65, .3), (67, 1.2)]))


# ---------------------------------------------------------------- tonight's four: manila, hong kong, hanoi, bangkok
def parol(x, y, r, c, core='#fff6cf', tails=True):
    """a star lantern, lit: the glow, the ring, the five points, two paper tails"""
    pts = ' '.join(f'{x + (r if i % 2 == 0 else r * .44) * math.sin(i * math.pi / 5):.1f},{y - (r if i % 2 == 0 else r * .44) * math.cos(i * math.pi / 5):.1f}' for i in range(10))
    o = C_(x, y, r * 1.5, c, 'opacity=".22"') + L(f'M{x - r * 1.12:.0f} {y}a{r * 1.12:.0f} {r * 1.12:.0f} 0 1 0 {r * 2.24:.0f} 0a{r * 1.12:.0f} {r * 1.12:.0f} 0 1 0 {-r * 2.24:.0f} 0', c, max(1.5, r * .09)) + f'<polygon points="{pts}" fill="{c}"/>' + C_(x, y, r * .3, core)
    if tails: o += ''.join(L(f'M{x + d * r * .66:.0f} {y + r * .9:.0f}q{d * r * .3:.0f} {r * .4:.0f} {d * r * .1:.0f} {r * .95:.0f}', c, max(2, r * .16)) for d in (-1, 1))
    return o


PC = ('#ffd34d', '#ff6f61', '#5fd0c0', '#fff2b0', '#ff9ec4')


def garland(x0, x1, y, seed, step=92, r=12):
    o = ''
    for i, x in enumerate(range(x0, x1, step)): o += L(f'M{x} {y - 12}q{step / 2} 16 {step} 0', '#2a2444', 1.5) + parol(x + step / 2, y + 6, r, PC[(i + seed) % len(PC)], tails=False)
    return o


def jeepney(x, y, s, body, stripe):
    o = P('M-96 -10V-50Q-96 -58 -86 -58H44V-10Z', body) + P('M44 -38H84Q96 -36 96 -24V-10H44Z', body) + P('M44 -58L58 -36H44Z', body) + R(-100, -66, 150, 9, '#e8e4da') + ''.join(R(-88 + i * 26, -50, 19, 18, '#ffe7a6') for i in range(5)) + R(-96, -28, 140, 6, stripe) + R(-96, -19, 140, 4, '#fff3d0') + R(44, -27, 50, 5, stripe) + R(88, -34, 8, 24, '#d9dde4') + C_(95, -20, 4, '#fff6cf') + C_(-62, -6, 13, '#17142a') + C_(-62, -6, 5, '#c9c4d0') + C_(62, -6, 13, '#17142a') + C_(62, -6, 5, '#c9c4d0')
    return G(x, y, s, o)


def bangka(x, y, s, hull, stripe):
    o = L('M-92 8H96', '#3a2f3f', 4) + L('M-60 -6L-70 8M50 -6L60 8M-20 -6L-24 8', '#3a2f3f', 3) + P('M-96 -20Q-40 0 40 -4Q80 -8 104 -28L86 2Q20 14 -76 2Z', hull) + P('M-80 -12Q0 2 90 -16L87 -11Q0 8 -76 -7Z', stripe) + L('M8 -4V-58', hull, 3) + P('M10 -56L44 -44L10 -30Z', stripe) + R(-34, -20, 30, 14, hull) + L('M-80 18h90M20 22h60', '#ffd2a4', 3, 'opacity=".4"')
    return G(x, y, s, o)


def man_far(w, h):
    s = 60; a = foff(s); o = ridge(w, HZ + 6, 34, 111, '#6a5c98', '#c08a9a', h) + river(w, h, '#46477f', '#ffbd84', 112, 560)
    o += blocks(a + 700, a + 1250, HZ + 3, 14, 62, 113, '#4a4a80', '#ffd48a', (16, 40), chance=.45) + blocks(a + 1500, w, HZ + 3, 12, 56, 114, '#4a4a80', '#ffd48a', (16, 44), chance=.35) + blocks(0, a - 120, HZ + 3, 12, 50, 115, '#4a4a80', '#ffd48a', (16, 40), chance=.35)
    o += P(f'M{a + 390} {HZ + 6}C{a + 470} {HZ - 2} {a + 505} {HZ - 24} {a + 540} {HZ - 22}C{a + 590} {HZ - 24} {a + 640} {HZ - 4} {a + 730} {HZ + 6}Z', '#5a4c88')                   # the mountains over the bay: the sun goes behind them
    deck = 281; o += R(a - 90, deck, 520, 9, '#2c2650') + ''.join(R(u, deck + 8, 6, 26, '#2c2650') for u in range(a - 80, a + 430, 34)) + L(f'M{a - 90} {deck - 12}H{a + 430}', '#2c2650', 3) + ''.join(L(f'M{u} {deck}V{deck - 26}', '#2c2650', 3) + C_(u, deck - 29, 5, '#ffe2a0') + L(f'M{u} {deck - 24}h22v5', '#2c2650', 2) + parol(u + 22, deck - 9, 12, PC[((u - a) // 84) % 5]) for u in range(a - 40, a + 390, 84)) + R(a + 386, deck - 34, 40, 34, '#2c2650') + P(f'M{a + 378} {deck - 34}L{a + 406} {deck - 56}L{a + 434} {deck - 34}Z', '#2c2650') + R(a + 396, deck - 24, 20, 14, '#ffd48a')
    return o


def man_mid(w, h):
    s = 60; dk = '#1f1a44'
    def thing(x, r):
        k = r.random()
        if k < .35: return palms(x, x + 200, HZ + 46, r.randint(0, 999), dk, 110, 170, (80, 120)) + L(f'M{x} 150q110 40 220 0', dk, 1.5) + ''.join(parol(x + 40 + i * 70, 176 + (i == 1) * 12, 19, PC[r.randrange(5)]) for i in range(3))
        if k < .6: return jeepney(x + 100, 332, 1.1, r.choice(['#c9473d', '#2f7fa8', '#d59a2a']), '#f2b61f')
        if k < .8: return bangka(x + 110, 314, .9, dk, r.choice(['#e0603f', '#4fb7a8', '#f2b61f']))
        return blocks(x, x + 180, HZ + 12, 30, 76, r.randint(0, 999), '#2d2a5e', '#ffd48a', chance=.55) + parol(x + 60, HZ - 50, 17, PC[r.randrange(5)])
    o = elsewhere(s, 116, thing, (270, 430))
    o += at(s, 6, lambda x: palms(x, x + 60, 302, 4, dk, 150, 175, (70, 90))) + at(s, 26, lambda x: parol(x, 196, 25, '#ffd34d'))
    o += at(s, 90, lambda x: bangka(x, 290, .66, dk, '#4fb7a8')) + at(s, 330, lambda x: bangka(x, 291, .82, dk, '#e0603f')) + ''.join(at(s, px, lambda x: L(f'M{x} {py - 34}v16', dk, 1.5) + parol(x, py, pr, pc)) for px, py, pr, pc in ((148, 214, 17, '#ff9ec4'), (232, 238, 14, '#5fd0c0'), (430, 222, 20, '#ffd34d'), (330, 196, 12, '#fff2b0'))) + at(s, -20, lambda x: L(f'M{x} 180q130 50 240 6q110 46 230 -10', dk, 1.5))
    o += at(s, 662, lambda x: palms(x, x + 40, 302, 7, dk, 140, 160, (60, 80))) + at(s, 668, lambda x: parol(x, 214, 27, '#ff6f61'))
    o += at(s, 790, lambda x: jeepney(x, 290, .92, '#c9473d', '#f2b61f') + parol(x - 30, 214, 15, '#ffd34d', tails=False)) + at(s, 1000, lambda x: jeepney(x, 290, .86, '#2f7fa8', '#ff6f61') + parol(x - 30, 219, 14, '#ff9ec4', tails=False)) + at(s, 1180, lambda x: palms(x, x + 40, 302, 9, dk, 160, 180, (60, 80)))
    return o


def man_near(w, h): return railing(w, h, '#171336', 56, 352) + ''.join(lamppost(x, h, '#171336', top=236) + parol(x + 34, 244, 20, PC[i % 5]) + L(f'M{x} 228h34', '#171336', 4) for i, x in enumerate(range(360, w - 80, 620)))


def tower(x, base, w, hh, c, seed, lit='#ffd48a'):
    r = random.Random(seed); o = R(x, base - hh, w, hh, hexmix(c, '#000000', r.random() * .2))
    for j in range(base - hh + 6, base - 6, 9):
        for i in range(x + 3, x + w - 5, 7):
            if r.random() < .34: o += R(i, j, 3, 4, r.choice([lit, lit, '#bfe6ff', '#fff6df']))
    return o


def hillcity(x0, x1, peak, base, seed, c, hill):
    """a steep dark hill with towers standing all the way up it"""
    r = random.Random(seed); wd = x1 - x0
    o = P(f'M{x0 - 60} {base}C{x0 + wd * .14} {base - 40} {x0 + wd * .26} {peak + 8} {x0 + wd * .46} {peak}C{x0 + wd * .64} {peak + 4} {x0 + wd * .74} {base - 96} {x0 + wd * .86} {base - 56}L{x1} {base}Z', hill)
    top = lambda u: peak + abs((u - x0) / wd - .46) * 300
    for row in (.98, .74, .5, .26, 0):
        u = x0 + r.randint(0, 14)
        while u < x1 - 40:
            tw = r.randint(14, 24); b = int(base - (base - top(u)) * row * .82); o += tower(u, b, tw, r.randint(20, 46) if row else r.randint(34, 96), c, r.randint(0, 9999)); u += tw + r.randint(3, 16)
    return o


def hk_far(w, h):
    s = 80; a = foff(s); o = ridge(w, HZ + 4, 22, 121, '#4c5590', '#8c7398', h) + river(w, h, '#33427a', '#ffb98a', 122, 560)
    o += hillcity(a - 90, a + 450, 118, HZ + 2, 123, '#2b3264', '#3c3f70') + hillcity(a + 640, a + 1300, 96, HZ + 2, 124, '#2b3264', '#3c3f70') + hillcity(a + 1560, a + 2400, 130, HZ + 2, 125, '#333a6c', '#454878') + hillcity(0, max(100, a - 260), 140, HZ + 2, 126, '#333a6c', '#454878')
    return o


def neon(x, y, kind, c):
    g = R(x - 4, y - 4, 40, 70, c, 'opacity=".2" rx="8"') + R(x, y, 32, 62, '#141230', f'rx="5" stroke="{c}" stroke-width="3"')
    if kind == 0: g += C_(x + 16, y + 18, 8, 'none', f'stroke="{c}" stroke-width="3"') + L(f'M{x + 8} {y + 40}h16M{x + 10} {y + 50}h12', c, 3)
    elif kind == 1: g += L(f'M{x + 8} {y + 14}q8 -8 16 0t0 14t-16 14t16 10', c, 3)
    else: g += P(f'M{x + 16} {y + 8}l4 10h10l-8 6l3 10l-9 -6l-9 6l3 -10l-8 -6h10Z', c) + L(f'M{x + 8} {y + 46}h16', c, 3)
    return g


def hk_mid(w, h):
    s = 80; dk = '#1a1a40'; SAIL = '#c4432f'
    star = lambda x, y, z: ferry(x, y, z, '#2c6e4c', '#efe9d6', '#ffb24a', '#2c6e4c')
    def thing(x, r):
        k = r.random()
        if k < .3: return star(x + 100, 316, .85)
        if k < .5: return junk(x + 90, 318, 1.15, dk, SAIL)
        o = blocks(x, x + 190, HZ + 16, 50, 130, r.randint(0, 999), '#232558', '#ffd48a', chance=.55)
        return o + ''.join(neon(x + 24 + i * 62, HZ - 70 + r.randint(-30, 14), r.randrange(3), r.choice(['#ff5fa2', '#4fe0e0', '#ffcf4d', '#7dff9a'])) for i in range(r.randint(1, 3)))
    o = elsewhere(s, 127, thing, (260, 420))
    o += at(s, 40, lambda x: junk(x, 298, .95, dk, SAIL)) + at(s, 250, lambda x: star(x, 296, .88)) + at(s, 430, lambda x: junk(x, 290, .45, dk, SAIL)) + at(s, 700, lambda x: junk(x, 299, .72, dk, SAIL))
    o += at(s, 800, lambda x: blocks(x, x + 420, 306, 40, 70, 128, '#232558', '#ffd48a', (50, 90), chance=.55)) + at(s, 850, lambda x: neon(x, 232, 0, '#ff5fa2') + neon(x + 116, 224, 2, '#ffcf4d') + neon(x + 250, 236, 1, '#4fe0e0'))
    return o


def laundry(x, y, seed, n=5):
    r = random.Random(seed); o = L(f'M{x - 14} {y - 4}L{x + n * 40 + 14} {y + 8}', '#b58a4a', 6) + ''.join(L(f'M{x + k} {y - 9 + k * .045:.0f}v10', '#7a5a30', 3) for k in range(20, n * 40, 66))
    for i in range(n):
        u = x + i * 40; v = y + i * 12 // n; c = r.choice(['#e8e2d4', '#c9554a', '#5a86b8', '#e0b04f', '#8fae8a'])
        if r.random() < .55: o += P(f'M{u + 4} {v}h28l10 12l-8 7l-4 -5v30h-24v-30l-4 5l-8 -7Z', c)
        else: o += R(u + 4, v, 28, r.randint(36, 54), c) + R(u + 4, v + 6, 28, 4, '#fff6e8')
    return o


def hk_near(w, h):
    q = int((80 - 11) * 250) % NW_
    o = railing(w, h, '#12102c', 48, 352)
    for i, dx in enumerate((-110, 1280, 1900, 2560, 3300, 4050)):
        x = (q + dx) % NW_; o += laundry(x, 66 + (i % 3) * 22, 130 + i) + L(f'M{x - 14} {62 + (i % 3) * 22}V{h}', '#12102c', 6)
    return o


def longtail(x, y, s, hull, seed=0):
    r = random.Random(seed)
    o = P('M-86 -12Q-20 4 60 -4Q86 -10 104 -46L112 -44Q100 -4 66 8H-66Z', hull) + ''.join(L(f'M{102 - i * 3} {-38 + i * 8}q14 {4 + i * 3} {6 + i * 2} {22}', c, 3.5) for i, c in enumerate(('#ff5fa2', '#ffcf4d', '#4fe0b0'))) + L('M-50 -34H40', '#e9d3a5', 5) + L('M-44 -34V-8M34 -34V-6', hull, 3) + R(-86, -24, 22, 14, hull) + L('M-78 -20L-150 6', hull, 5) + C_(-64, -34, 7, hull) + L('M-64 -28V-12', hull, 6) + L('M-150 12h-30M-100 16h130', '#ffe0b0', 3, 'opacity=".45"')
    return G(x, y, s, o)


def prang(x, base, hh, c, lit):
    o = ''
    for i in range(6): o += R(x - hh * (.26 - .03 * i), base - hh * (.1 * (i + 1)), hh * (.52 - .06 * i), hh * .1 + 1, c) + R(x - hh * (.26 - .03 * i) - 2, base - hh * (.1 * (i + 1)), hh * (.52 - .06 * i) + 4, 2.5, lit)
    return o + P(f'M{x - hh * .09:.0f} {base - hh * .6:.0f}Q{x - hh * .08:.0f} {base - hh * .86:.0f} {x} {base - hh * .9:.0f}Q{x + hh * .08:.0f} {base - hh * .86:.0f} {x + hh * .09:.0f} {base - hh * .6:.0f}Z', c) + L(f'M{x} {base - hh * .9:.0f}V{base - hh:.0f}', c, 3)


def bkk_far(w, h):
    s = 56; a = foff(s); o = ridge(w, HZ + 4, 12, 131, '#6d5684', '#b07c7c', h) + river(w, h, '#6e4c58', '#ffbc6e', 132, 620)
    o += blocks(a - 80, a + 420, HZ + 3, 10, 30, 133, '#554478', '#ffd48a', (18, 40), chance=.3) + prang(a + 150, HZ - 6, 150, '#45366a', '#ffd48a') + ''.join(prang(a + 150 + d, HZ - 4, 70, '#4b3c70', '#ffd48a') for d in (-66, 66)) + chedi(a + 340, HZ - 4, 128, '#4b3c70', '#ffd48a') + chedi(a + 34, HZ, 84, '#554478', '#ffd48a')
    for u in (290, 392): o += P(f'M{a + u - 40} {HZ - 6}L{a + u} {HZ - 44}L{a + u + 40} {HZ - 6}Z', '#45366a') + L(f'M{a + u} {HZ - 44}q-4 -12 4 -20M{a + u - 40} {HZ - 6}l-10 -10M{a + u + 40} {HZ - 6}l10 -10', '#45366a', 3)
    o += blocks(a + 660, a + 1400, HZ + 3, 30, 150, 134, '#4d4376', '#ffd48a', (22, 46), chance=.35) + blocks(a + 1500, w, HZ + 3, 20, 120, 135, '#4d4376', '#ffd48a', (22, 50), chance=.3) + chedi(a + 2000, HZ, 110, '#45366a', '#ffd48a')
    return o


def stilt(x, base, wd, wall, roof):
    return ''.join(L(f'M{u} {base}v26', '#2a1c34', 5) for u in range(int(x + 8), int(x + wd), 28)) + R(x, base - 40, wd, 42, wall) + P(f'M{x - 14} {base - 38}L{x + wd * .3} {base - 76}H{x + wd * .7}L{x + wd + 14} {base - 38}Z', roof) + ''.join(R(x + 12 + i * 34, base - 28, 16, 20, '#ffd48a') for i in range(int((wd - 12) // 34)))


def bkk_mid(w, h):
    s = 56; dk = '#2a1c38'
    def thing(x, r):
        k = r.random()
        if k < .4: return longtail(x + 130, 322 + r.randint(-6, 14), .9, dk, x)
        if k < .75: return stilt(x, HZ + 12, 150, '#4a3458', '#8a4a42') + palms(x + 160, x + 220, HZ + 30, r.randint(0, 999), dk, 90, 130, (60, 80))
        return trees(x, x + 200, HZ + 20, r.randint(0, 999), dk, 30, 66, (24, 46))
    o = elsewhere(s, 136, thing, (260, 430))
    o += at(s, -20, lambda x: stilt(x, 270, 156, '#4a3458', '#8a4a42')) + at(s, 70, lambda x: cat(x, 196, .9, '#17101f'))
    o += at(s, 270, lambda x: longtail(x, 284, .85, dk, 5)) + at(s, 800, lambda x: longtail(x, 288, .7, dk, 9)) + at(s, 920, lambda x: stilt(x, 276, 190, '#4a3458', '#9a5640')) + at(s, 1140, lambda x: palms(x, x + 50, 302, 12, dk, 150, 170, (60, 80)))
    return o


def knot(x, h, seed, pole='#1b1228'):
    r = random.Random(seed); o = L(f'M{x} {h}V84', pole, 9) + L(f'M{x - 22} 98h44M{x - 18} 116h36', pole, 4)
    for _ in range(16):
        u, v = x + r.randint(-16, 16), r.randint(100, 148); o += L(f'M{u} {v}c{r.randint(-46, 46)} {r.randint(-22, 34)} {r.randint(-46, 46)} {r.randint(-22, 34)} {r.randint(-18, 18)} {r.randint(-12, 22)}', pole, 1.6)
    return o


def bkk_near(w, h):
    q = int((56 - 11) * 250) % NW_
    o = R(0, 42, w, 15, '#3d3150') + R(0, 55, w, 3, '#1b1228')                                                                  # the skytrain's beam, keeping pace
    o += ''.join(R((q + d) % NW_, 56, 40, h, '#3d3150') + R((q + d) % NW_ - 14, 56, 68, 12, '#3d3150') for d in (905, 2300, 3700))
    poles = [(q + d) % NW_ for d in (18, 700, 1500, 2100, 3000, 3600, 4300)]
    for i, x in enumerate(sorted(poles)):
        nx = sorted(poles)[(i + 1) % len(poles)]; nx = nx if nx > x else nx + NW_
        o += ''.join(L(f'M{x} {96 + k * 9}Q{(x + nx) / 2} {120 + k * 17} {nx} {98 + k * 8}', '#1b1228', 1.4) for k in range(4)) + knot(x, h, 140 + i)
    return o + railing(w, h, '#1b1228', 52, 354)


# ---------------------------------------------------------------- their entries
SN = lambda rows: [tuple(r) for r in rows]

WEST['manila'] = stop(
    name='Maynila', en='Manila', font="J", sunset='17:33', at='01:30', pt='01:33:17', zone='Asia/Manila', lat=14.60, lon=120.98, stop=60., go=214., ad=240.,
    sign=('', 'Maynila', 'Noche Buena'), signen=('', 'Manila', 'midnight dinner'), band='#f2b61f', sun=540,
    plat=garland(300, 990, 50, 0, 92, 15) + '<text x="1023" y="221" font-size="15" font-weight="700" fill="#191b26">Setyembre</text><text x="1023" y="238" font-size="11" font-weight="500" fill="#191b26">september</text>',
    led=['Susunod na istasyon: Maynila   next stop, Manila', 'Huling biyahe ng LRT-1 ngayon: alas-8 at alas-8:15, para makauwi rin sila   LRT-1 stops at 8 and 8:15 tonight, so its people can get home too', 'Libre ang sakay sa LRT-1 bukas, araw ng Pasko   LRT-1 is free to ride on christmas day', 'Hanggang 35 degrees ngayon. Pasko pa rin   up to 35 degrees today. still christmas', 'Kagabi ang pinakamalaking kabilugan ng buwan mula 2018. Bilog pa rin ngayon   last night was the biggest full moon since 2018. still nearly round', 'Ang bibingka ay mainit pa   the bibingka is still warm'],
    far=man_far, mid=man_mid, near=man_near,
    crew=[MUG, NIG, ('orange', 'basketball', 'square-black'), ('darkpink', 'star-sparkles', 'square-yellow-saturated')],
    lines=[(8, 1, 'Maynila na.', 'this is Manila.'), (16, 0, 'Setyembre pa lang, Pasko na rito.', "it's been christmas here since september."), (26, 1, 'Tama lang pala ang dating natin.', "then we're right on time."),
           (92, 2, 'Kumpleto na ba? Kulang pa kami ng isa.', "is that everybody? we're one player short."), (99, 0, 'Hindi ako tumatalon.', "i don't jump."), (106, 3, 'Pasensya na, ako yung parol.', "sorry, i'm the lantern."), (113, 1, 'Ang liwanag mo naman.', "you're very bright."), (120, 3, 'Hanggang Enero lang.', 'only until january.'), (127, 2, 'Alas-otso ang huling tren ngayon, para makauwi rin ang mga taga-tren.', "last train's at eight tonight, so the train people get home too."),
           (218, 0, 'Lumingon ka na ba?', 'have you looked back?'), (227, 1, 'Nakaharap ako sa unahan.', "i'm sitting facing forward."),
           (280, 2, 'Ang lambot ng katawan ng palaka.', "that frog's flexible."), (290, 3, 'Walang trapik sa kanila.', "there's no traffic where he lives."), (300, 2, 'Saan na ang sunod?', 'where next?'), (336, 0, 'Hong Kong. Sampung minuto na lang.', 'Hong Kong. ten more minutes.')],
    poem=dict(at=140, vert=0, cols=['Ang hindi marunong lumingon', 'sa pinanggalingan', 'ay hindi makararating', 'sa paroroonan.'], font="'Cormorant Garamond'", size=36, y=66, lead=1.0, who='bayan', year='', en=["if you don't know how to look back", 'at where you came from,', "you won't get to", "where you're going."], by='a filipino proverb'),
    yoga=('Walumpu’t apat na posisyon. Isang palaka.', 'Ipapakita niya kung paano.', 'Libre. Puwedeng magsimula nang nakaupo.'),
    music=dict(voice='guitar', low='guitar', songvoice='one', beat=.4, bar=3, vol=.17, echo=True,
               tune=[(74, 1), (78, 1), (81, 1), (83, 2), (81, 1), (78, 3), (76, 1), (78, 1), (79, 1), (76, 3), (73, 1), (76, 1), (79, 1), (81, 2), (79, 1), (78, 1), (74, 1), (69, 1), (74, 3), (78, 2), (81, 1), (86, 3), (85, 1), (83, 1), (81, 1), (79, 2), (76, 1), (74, 6), (None, 3)],
               chords=[(50, 57, 66), (50, 57, 66), (45, 55, 61), (45, 55, 61), (45, 55, 61), (50, 57, 66), (43, 50, 59), (50, 57, 66)], song=[(62, 3), (66, 2), (69, 4), (71, 2), (69, 5), (67, 3), (64, 4), (66, 2), (67, 3), (69, 4), (74, 3), (71, 2), (69, 2), (64, 2), (62, 7)],
               bell=(104., 10.), door=[(81, 0), (78, .42)], leave=[(74, .3), (78, .3), (81, .3), (86, .6), (85, .3), (83, .3), (81, .3), (79, .3), (78, .6), (76, .3), (73, .3), (74, 1.2)]))

WEST['hongkong'] = stop(
    name='香港', en='Hong Kong', font=TC, sunset='17:45', at='01:42', pt='01:45:44', zone='Asia/Hong_Kong', lat=22.30, lon=114.17, stop=80., go=238., ad=262.,
    sign=('返工', '香港', '食飯'), signen=('work', 'Hong Kong', 'dinner'), band='#8f2f3f', sun=540,
    led=['下一站 香港   next stop, Hong Kong', '今日最高23度，冇雨   23 degrees at most today, and no rain', '尋晚係2018年之後最大嘅滿月，今晚仲好圓   last night was the biggest full moon since 2018. still nearly round', '五點四十五分日落   the sun sets at 5:45', '蛋撻趁熱食   eat the egg tart while it is warm', '請勿靠近車門   please stand clear of the doors'],
    far=hk_far, mid=hk_mid, near=hk_near,
    crew=[MUG, NIG, ('yellow', 'pie', 'square-black'), ('teal', 'ducky', 'square-red')],
    lines=[(8, 1, '香港喺邊度？', "where's Hong Kong?"), (16, 0, '喺上面。', 'up there.'), (24, 1, '啲樓好高呀。', 'the buildings are tall.'), (34, 0, '冇位坐，咪企喺度囉。', "there's no room to sit, so they stand."), (58, 0, '請企穩，緊握扶手。', 'please hold the handrail.'), (66, 1, '你都冇手。', "you don't have hands."), (73, 0, '我有耳。', 'i have an ear.'),
           (112, 2, '唔該借借，熱㗎。', 'excuse me, coming through, hot.'), (119, 1, '啱啱出爐？', 'fresh out of the oven?'), (125, 2, '啱啱收工。', 'fresh out of work.'), (131, 3, '我其實唔使搭車。', "i don't really need a train."), (138, 0, '點解？', 'why not?'), (144, 3, '我識游水。', 'i can swim.'),
           (206, 2, '夕陽無限好。', 'the setting sun is endlessly fine.'), (213, 1, '就嚟食得飯喇。', "and it's nearly dinner."), (243, 0, '下一站河內，三十五分鐘。', 'next, Hanoi. thirty-five minutes.'),
           (302, 3, '隻青蛙啲筋骨好鬼軟。', 'that frog is ridiculously bendy.'), (312, 2, '佢冇樓供。', 'he has no mortgage.')],
    poem=dict(at=150, x=330, cols=['向晚意不適', '驅車登古原', '夕陽無限好', '只是近黃昏'], font="'LXGW WenKai TC'", size=44, who='李商隱', year='800s', en=['toward evening, out of sorts,', 'i drove up to the old plain.', 'the setting sun is endlessly fine.', "it's only that it's nearly night."], by='li shangyin, 800s'),
    yoga=('八十四個姿勢。一隻青蛙。', '佢會做俾你睇。', '免費。坐住開始都得。'),
    music=dict(voice='box', low='guitar', songvoice='bowed', beat=.48, vol=.14, echo=True,
               tune=[(79, 1), (81, 1), (84, 2), (86, 1), (84, 1), (81, 2), (79, 1), (76, 1), (79, 1), (81, 1), (79, 4), (76, 1), (79, 1), (81, 2), (84, 1), (88, 1), (86, 2), (84, 1), (81, 1), (79, 1), (76, 1), (72, 4), (None, 4)],
               chords=[(48, 55, 64), (45, 52, 60), (41, 48, 57), (43, 50, 62)], song=[(64, 3), (67, 2), (69, 4), (72, 3), (74, 2), (76, 5), (74, 2), (72, 3), (69, 3), (67, 2), (69, 2), (72, 4), (69, 2), (67, 3), (64, 2), (60, 7)],
               bell=(96., 11.), door=[(84, 0), (79, .42)], leave=[(72, .3), (76, .3), (79, .3), (84, .6), (86, .3), (84, .3), (81, .3), (79, .3), (76, .6), (79, .3), (74, .3), (72, 1.2)]))


VN = "'Be Vietnam Pro'"


def nhaong(x, base, hh, wd, seed):
    """a tube house: narrow, yellow, tall, a shutter and a balcony to each floor, plants"""
    r = random.Random(seed); wall = r.choice(['#e0a83c', '#d9973a', '#e8bc55', '#c98a3c', '#dcae5c']); o = R(x, base - hh, wd, hh + 70, wall) + R(x - 3, base - hh - 7, wd + 6, 9, '#8a4a34') + R(x + wd - 5, base - hh, 5, hh + 70, '#a4672c')
    for j in range(int(base - hh + 14), int(base - 20), 56):
        lit = r.random() < .65; o += R(x + wd * .2, j, wd * .6, 30, '#ffdc8a' if lit else '#3d6a5c') + ''.join(R(x + wd * .2 + k, j, 2.5, 30, '#2f5a50') for k in (wd * .02, wd * .29, wd * .56)) + R(x + wd * .1, j + 30, wd * .8, 5, '#6a3c2c') + L(f'M{x + wd * .12} {j + 18}H{x + wd * .88}', '#3a2430', 2) + ''.join(L(f'M{u:.0f} {j + 18}v13', '#3a2430', 1.5) for u in (x + wd * (.12 + .095 * k) for k in range(9)))
        if r.random() < .7: u = x + wd * r.choice([.16, .74]); o += R(u, j + 22, 11, 9, '#b9553c') + ''.join(C_(u + dx, j + 18 + dy, 6, '#2f6a44') for dx, dy in ((1, 0), (9, -3), (6, 4))) + (L(f'M{u + 8} {j + 30}q6 14 -2 24', '#2f6a44', 2.5) if r.random() < .5 else '')
    return o


def street(x0, x1, base, seed, lo=130, hi=220):
    r = random.Random(seed); o = ''; x = x0
    while x < x1: wd = r.randint(62, 92); o += nhaong(x, base, r.randint(lo, hi), wd, r.randint(0, 9999)); x += wd + r.randint(0, 5)
    return o


def nonla(x, y, s): return G(x, y, s, P('M-30 8L0 -18L30 8Q0 18 -30 8Z', '#f1dfae') + L('M-30 8Q0 17 30 8M-15 -5Q0 1 15 -5', '#b99a5a', 2) + L('M-12 12q12 26 24 0', '#c0473a', 2.5) + C_(0, -18, 2.5, '#6a4a2a'))


def dinner(x, y, s):
    """the table a metre away: a low table, rice bowls, a pot, a lamp over it"""
    o = L('M0 -96V-70', '#2a1c20', 2) + P('M-18 -58Q0 -84 18 -58Z', '#3c6a58') + E(0, -56, 9, 5, '#fff0b8') + P('M-48 -58H48L78 4H-78Z', '#ffe0a0', 'opacity=".18"') + L('M-42 -4V26M42 -4V26', '#5a2f22', 6) + R(-58, -12, 116, 10, '#8a4a30') + ''.join(P(f'M{u - 12} -22h24q-2 10 -12 10q-10 0 -12 -10Z', '#eef2f6') + E(u, -22, 11, 3.5, '#ffffff') for u in (-36, 34)) + P('M-16 -30h30q0 18 -15 18q-15 0 -15 -18Z', '#3a3550') + E(-1, -31, 15, 4, '#d9723a') + L('M-6 -38q-6 -8 0 -16M6 -38q6 -8 0 -16', '#fff6e8', 2, 'opacity=".7"') + L('M38 -26l22 -8M40 -22l22 -6', '#e9c98a', 2)
    return G(x, y, s, o)


def longbien(x0, x1, deck, c, lit):
    """the old bridge: humps of steel, and flat stretches where humps used to be"""
    o = R(x0, deck - 3, x1 - x0, 11, c) + ''.join(P(f'M{u - 7} {deck + 8}h14l5 34h-24Z', '#5a3a48') for u in range(x0 + 20, x1, 150))
    x = x0 + 20; k = 0
    while x < x1 - 100:
        if k % 4 == 2: o += L(f'M{x} {deck - 16}H{x + 150}', c, 3) + ''.join(L(f'M{u} {deck}v-16', c, 3) for u in range(x, x + 151, 30))
        else:
            hh = 92 if k % 2 == 0 else 62; pts = [(x, deck), (x + 30, deck - hh * .62), (x + 75, deck - hh), (x + 120, deck - hh * .62), (x + 150, deck)]
            o += L('M' + 'L'.join(f'{u:.0f} {v:.0f}' for u, v in pts), c, 6) + ''.join(L(f'M{u:.0f} {v:.0f}V{deck}', c, 3) for u, v in pts[1:-1]) + L(f'M{x + 30} {deck - hh * .62:.0f}L{x + 75} {deck}L{x + 120} {deck - hh * .62:.0f}M{x} {deck}L{x + 30} {deck - hh * .62:.0f}', c, 2.5)
        x += 150; k += 1
    return o + lamps(x0, x1, deck - 7, 12, lit, (46, 60), 2.2)


def han_far(w, h):
    s = 64; a = foff(s); o = ridge(w, HZ + 4, 16, 151, '#63649a', '#b0849a', h) + river(w, h, '#7a5366', '#ffc084', 152, 620) + trees(0, w, HZ + 6, 153, '#4a4c7c', 8, 22, (12, 40))
    o += blocks(a + 1150, w, HZ + 3, 16, 70, 154, '#50507e', '#ffd48a', (18, 44), chance=.4) + longbien(a + 180, a + 1230, 272, '#4a2f4c', '#ffe2a0')
    return o


def han_mid(w, h):
    s = 64
    def thing(x, r): return street(x, x + 260, HZ + 36, r.randint(0, 9999))
    o = elsewhere(s, 155, thing, (264, 290), (330, 720))
    o += at(s, -190, lambda x: street(x, x + 190, 330, 3, 200, 250)) + at(s, 6, lambda x: nhaong(x, 340, 250, 84, 5)) + at(s, 92, lambda x: nhaong(x, 340, 196, 130, 9))
    o += at(s, 92, lambda x: R(x, 278, 138, 10, '#6a3c2c') + ''.join(L(f'M{x + k} 288v22', '#3a2430', 3) for k in range(6, 140, 14)))
    o += at(s, 158, lambda x: R(x - 44, 196, 90, 82, '#ffd98a') + R(x - 50, 190, 102, 9, '#8a4a34') + dinner(x, 270, .82)) + at(s, 50, lambda x: nonla(x, 236, .9) + L(f'M{x} 210v9', '#3a2430', 3))
    o += at(s, 226, lambda x: nhaong(x, 340, 122, 70, 14))
    o += at(s, 760, lambda x: street(x, x + 520, 330, 8, 100, 190))
    o += at(s, 480, lambda x: dinghy(x, 299, .5, '#2a1c38', '#8d4a3c'))
    return o


def han_near(w, h):
    q = int((64 - 11) * 250) % NW_
    o = R(0, h - 24, w, 26, '#241626')
    for x in range(30, w - 40, 130): o += R(x, h - 44, 26, 24, '#8a4030') + ''.join(C_(x + dx, h - 52 + dy, 13, '#1d3a30') for dx, dy in ((4, 0), (22, -8), (16, 8)))
    for i, d in enumerate((-40, 900, 1750, 2600, 3450, 4200)):
        x = (q + d) % NW_; o += L(f'M{x} {h}V60', '#241626', 8) + ''.join(L(f'M{x} {66 + k * 9}q{220 + i * 30} {40 + k * 7} {440 + i * 40} {4 + k * 3}', '#241626', 1.3) for k in range(3))
    return o


WEST['hanoi'] = stop(
    name='Hà Nội', en='Hanoi', font=VN, sunset='17:21', at='02:18', pt='02:21:33', zone='Asia/Ho_Chi_Minh', lat=21.03, lon=105.85, stop=64., go=230., ad=254.,
    sign=('', 'Hà Nội', 'Cơm tối'), signen=('', 'Hanoi', 'dinner'), plat='<text x="1023" y="221" font-size="14.5" font-weight="700" fill="#191b26" font-family="Be Vietnam Pro">Sáng sớm</text><text x="1023" y="238" font-size="10.5" font-weight="500" fill="#191b26">early morning</text>', band='#2c8f7a', sun=540,
    led=['Ga tiếp theo: Hà Nội   next stop, Hanoi', 'Tối nay 16 đến 19 độ, ít khả năng mưa   16 to 19 degrees tonight, little chance of rain', 'Từ tối mai trời rét thật, 9 đến 12 độ. Nhớ mặc ấm   properly cold from tomorrow night, 9 to 12. wrap up', 'Trăng tròn đêm qua to nhất từ năm 2018, tối nay vẫn gần tròn   last night was the biggest full moon since 2018. still nearly round', 'Mặt trời lặn lúc 17:21   the sun sets at 5:21', 'Xin đừng thò đũa ra ngoài cửa sổ   please keep your chopsticks inside the window'],
    far=han_far, mid=han_mid, near=han_near,
    crew=[MUG, NIG, ('red', 'noodles', 'square-black'), ('darkbrown', 'coffeebean', 'square-honey')],
    lines=[(8, 1, 'Hà Nội đây rồi.', "here's Hanoi."), (17, 0, 'Đường tàu đi sát cửa nhà người ta.', "the track goes right past people's doors."), (29, 1, 'Nhà người ta đang ăn cơm kìa.', "they're having dinner."), (38, 0, 'Mình chào một tiếng đi.', "let's say hello."), (48, 1, 'Cháu chào cả nhà ạ.', 'good evening, everybody.'),
           (78, 2, 'Nhanh lên, không mình trương mất.', "hurry up, i'm going soggy."), (87, 1, 'Mình hiểu mà.', 'i understand.'), (99, 3, 'Cho mình hỏi, ai có nước sôi không ạ?', 'excuse me, has anybody got boiling water?'), (108, 0, 'Mình có.', 'i have.'), (116, 3, 'Vậy là đúng tàu rồi.', 'then this is the right train.'),
           (236, 1, 'Nửa kia ở cửa sổ bên kia.', "the other half's in the other window."), (294, 2, 'Con ếch này chẳng vội gì.', "that frog isn't in a hurry."), (302, 3, 'Như cà phê phin.', 'like drip coffee.'), (312, 0, 'Ga tiếp theo: Băng Cốc.', 'next stop, Bangkok.')],
    poem=dict(at=150, vert=0, cols=['Vầng trăng ai xẻ làm đôi,', 'Nửa in gối chiếc,', 'nửa soi dặm trường.'], font="'Cormorant Garamond'", size=42, y=70, lead=1.12, style='italic', who='阮攸', year='c. 1820', en=['who cut the moon in two?', 'half on a lonely pillow,', 'half on the long road.'], by='nguyễn du, the tale of kiều, about 1820'),
    yoga=('Tám mươi tư tư thế. Một con ếch.', 'Nó làm mẫu cho bạn xem.', 'Miễn phí. Ngồi mà bắt đầu cũng được.'),
    music=dict(voice='koto', low='guitar', songvoice='one', beat=.56, vol=.16, echo=True,
               tune=[(74, 1.5), (77, .5), (79, 2), (81, 1), (79, 1), (77, 2), (74, 1), (72, 1), (74, 4), (81, 1.5), (84, .5), (86, 2), (84, 1), (81, 1), (79, 2), (77, 1), (79, 1), (81, 1), (77, 1), (74, 4), (None, 4)],
               chords=[(50, 57, 65), (43, 50, 60), (48, 55, 64), (45, 52, 60)], song=[(62, 3), (65, 2), (67, 4), (69, 2), (67, 2), (65, 5), (62, 3), (60, 2), (62, 3), (69, 4), (72, 2), (74, 5), (72, 2), (69, 3), (67, 2), (65, 2), (62, 8)],
               bell=(90., 12.), door=[(81, 0), (77, .42)], leave=[(62, .3), (67, .3), (69, .3), (74, .6), (72, .3), (69, .3), (67, .3), (69, .3), (65, .6), (67, .3), (60, .3), (62, 1.2)]))


TH = "'Kanit'"
WEST['bangkok'] = stop(
    name='กรุงเทพฯ', en='Bangkok', font=TH, sunset='17:56', at='02:54', pt='02:56:46', zone='Asia/Bangkok', lat=13.75, lon=100.50,
    sign=('รถติด', 'กรุงเทพฯ', 'ถึงบ้าน'), signen=('traffic', 'Bangkok', 'home'), band='#6b4aa0', sun=540,
    led=['สถานีต่อไป กรุงเทพฯ   next stop, Bangkok', 'วันนี้สูงสุด 34 องศา ไม่มีฝน   34 degrees at most today, no rain', 'พระจันทร์เต็มดวงเมื่อคืนใหญ่ที่สุดตั้งแต่ปี 2018 คืนนี้ก็ยังเกือบเต็ม   last night was the biggest full moon since 2018. still nearly round', 'พระอาทิตย์ตก 17.56 น.   the sun sets at 5:56', 'แมวขึ้นฟรี ไม่ต้องถาม   cats ride free. no need to ask', 'โปรดเอื้อเฟื้อที่นั่งให้คนที่ร้อนกว่า   please give your seat to someone hotter than you'],
    far=bkk_far, mid=bkk_mid, near=bkk_near,
    crew=[MUG, NIG, ('teal-light', 'fan', 'square-blue'), ('peachy-a', 'cat', 'square-black')],
    lines=[(8, 1, 'ร้อนจัง', "it's hot."), (16, 0, 'เราร้อนมาตั้งแต่โตเกียวแล้ว', "i've been hot since Tokyo."), (26, 1, 'อีกไกลไหม', 'is it far?'), (33, 0, 'อีกห้านาทีถึง', 'five minutes.'), (41, 1, 'ห้านาทีแบบไหน', 'what kind of five minutes?'),
           (70, 2, 'ผมส่ายหน้าตลอด ไม่ได้ปฏิเสธนะครับ', "i shake my head all the time. it doesn't mean no."), (81, 1, 'เย็นดีจัง', "that's nice and cool."), (92, 3, 'เมี้ยว', 'meow.'), (99, 0, 'ตั๋วล่ะ', 'and your ticket?'), (106, 3, 'แมวขึ้นฟรี', 'cats ride free.'),
           (212, 2, 'แน่นไปไหมครับ', 'is it too crowded?'), (219, 0, 'กำลังดี', "it's just right."), (280, 1, 'กบตัวนี้เหงื่อไม่ออกเลย', "this frog doesn't even sweat."), (289, 2, 'ผมช่วยเป่าให้เองครับ', 'i was helping.'), (300, 3, 'สถานีหน้าล่ะ', 'and the next stop?'), (310, 0, 'โกลกาตา', 'Kolkata.')],
    poem=dict(at=116, vert=0, cols=['คับที่อยู่ได้', 'คับใจอยู่ยาก'], font="'Charmonman'", size=50, y=68, lead=1.2, who='ไทย', year='', en=['in a tight space you can live.', "with a tight heart, it's hard."], by='a thai proverb'),
    yoga=('แปดสิบสี่ท่า กบหนึ่งตัว', 'เขาจะทำให้ดู', 'ฟรี เริ่มจากนั่งก็ได้'),
    music=dict(voice='wood', low='guitar', songvoice='blown', beat=.42, vol=.14, echo=True,
               tune=[(72, 1), (74, 1), (76, 1), (79, 1), (81, 2), (79, 1), (76, 1), (79, 1), (81, 1), (84, 2), (81, 1), (79, 1), (76, 2), (74, 1), (76, 1), (79, 1), (76, 1), (74, 2), (72, 1), (69, 1), (72, 1), (74, 1), (76, 2), (74, 2), (72, 4), (None, 4)],
               chords=[(48, 55, 64), (45, 52, 60), (43, 50, 59), (48, 55, 64)], song=[(60, 3), (64, 2), (67, 4), (69, 3), (72, 5), (69, 2), (67, 3), (64, 3), (67, 2), (69, 3), (72, 4), (67, 2), (64, 3), (62, 3), (60, 7)],
               bell=(100., 10.), door=[(84, 0), (79, .42)], leave=[(72, .3), (76, .3), (79, .3), (84, .6), (81, .3), (79, .3), (76, .3), (79, .3), (74, .6), (76, .3), (69, .3), (72, 1.2)]))


# ---------------- between stops: the south. palms, limestone in the water, boats with lamps, houses on legs. everybody speaks their own language
def isle(x, base, wd, hh, c, foot, seed):
    """a limestone tooth standing in the sea, with bush on top and its shadow under it"""
    r = random.Random(seed)
    d = f'M{x - wd} {base}C{x - wd * 1.12:.0f} {base - hh * .45:.0f} {x - wd * .72:.0f} {base - hh * .98:.0f} {x - wd * .3:.0f} {base - hh:.0f}C{x + wd * .05:.0f} {base - hh * 1.14:.0f} {x + wd * .55:.0f} {base - hh * .9:.0f} {x + wd * .7:.0f} {base - hh * .66:.0f}C{x + wd * 1.1:.0f} {base - hh * .4:.0f} {x + wd * .8:.0f} {base - hh * .14:.0f} {x + wd} {base}Z'
    o = f'<linearGradient id="is{seed}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{c}"/><stop offset="1" stop-color="{foot}"/></linearGradient>' + P(d, f'url(#is{seed})')
    o += ''.join(C_(x - wd * .3 + r.uniform(-.34, .72) * wd, base - hh + r.uniform(0, .13) * hh, r.randint(5, 11), c) for _ in range(int(wd / 6)))
    o += ''.join(L(f'M{x + r.uniform(-.7, .6) * wd:.0f} {base - r.uniform(.2, .7) * hh:.0f}v{r.uniform(.1, .28) * hh:.0f}', '#e8b9a0', 2, 'opacity=".28"') for _ in range(int(wd / 16)))
    return o + E(x, base, wd * 1.04, 3, '#2a2a58') + ''.join(R(x + r.uniform(-.9, .5) * wd, base + 7 + i * 7, wd * r.uniform(.2, .6), 3, foot, 'opacity=".5"') for i in range(4))


def lampboat(x, y, s, stripe, seed):
    r = random.Random(seed); hull = '#1d1a3a'
    o = P('M-76 -14Q0 4 70 -14Q88 -20 96 -34L82 2Q10 14 -60 2Z', hull) + L('M-68 -6Q0 8 80 -8', stripe, 3) + R(-40, -30, 34, 18, hull) + L('M24 -8V-62M24 -58H58', hull, 3.5)
    o += C_(58, -46, 24, '#ffd97a', 'opacity=".2"') + C_(58, -46, 13, '#ffd97a', 'opacity=".4"') + C_(58, -46, 7, '#fff3c4') + L('M58 -58V-52', hull, 2)
    o += ''.join(R(44 + r.randint(-4, 8), 10 + i * 8, r.randint(10, 24), 3, '#ffd97a', f'opacity="{.7 - .15 * i:.2f}"') for i in range(4))
    o += C_(-58, -30, 7, hull) + L('M-58 -24V-10', hull, 6)
    return G(x, y, s, o)


def south_far(w, h):
    o = water(0, w, HZ + 4, h, '#2f4c80', '#ffc492', 311, 520)
    for i, (x, wd, hh) in enumerate(((150, 74, 150), (262, 40, 66), (800, 46, 58), (1010, 96, 176), (1150, 50, 90), (1420, 62, 112), (1760, 120, 196), (1950, 44, 70), (2280, 80, 140), (2420, 36, 52), (2750, 104, 164), (3080, 60, 96), (3330, 90, 186), (3600, 52, 74))):
        o += isle(x, HZ + 9, wd, hh, ('#3f4f84', '#4b5590', '#565c94')[i % 3], '#8d7499', 400 + i)
    return o


def south_mid(w, h):
    o = ''.join(R((i * 397) % (w - 200), 320 + (i * 53) % 62, 36 + (i * 31) % 110, 3, '#ffd2a4', 'opacity=".45" rx="1.5"') for i in range(90))
    for x0 in (1050, 3150, 4550):                                                        # three villages, on legs
        o += R(x0 - 18, 326, 340, 7, '#241c3e') + ''.join(L(f'M{u} 332v24', '#241c3e', 4) for u in range(x0 - 8, x0 + 320, 40))
        o += stilt(x0, 300, 92, '#43325a', '#2c1f42') + stilt(x0 + 118, 300, 68, '#3a2d55', '#6a3440') + stilt(x0 + 214, 300, 88, '#453760', '#2c1f42')
        o += ''.join(R(x0 + 14 + i * 64, 362 + i % 2 * 7, 22, 3, '#ffd48a', 'opacity=".5"') for i in range(5))
    for i, (x, y, s, c) in enumerate(((170, 334, .8, '#c9553d'), (640, 322, .55, '#e0b04f'), (860, 352, 1., '#3f9c9a'), (1700, 328, .7, '#e9d3a5'), (2130, 350, .95, '#c9553d'), (2520, 320, .5, '#3f9c9a'), (2860, 340, .85, '#e0b04f'), (3760, 330, .7, '#c9553d'), (4120, 354, 1.05, '#e9d3a5'), (4960, 324, .55, '#3f9c9a'))):
        o += lampboat(x, y - 30, s * 1.35, c, 500 + i)
    return o


def south_near(w, h):
    c = '#111630'
    o = P(f'M0 {h}V{h - 20}' + ''.join(f'Q{x + 120} {h - 34 if (x // 240) % 2 else h - 14} {x + 240} {h - 20}' for x in range(0, w, 240)) + f'V{h}Z', c)
    o += palms(160, w - 200, h - 18, 517, c, 170, 300, (330, 900))
    o += palms(300, w - 200, h - 10, 518, c, 60, 110, (260, 800))
    return o


WEST['south'] = dict(
    name='南の海', en='the south sea', font=TH, stop=None, map=150., ad=238., aboard=4, sky=DUSK, sun=585, sunline=HZ - 8, band='#1f8a8a',
    led=['この電車は夕日と同じ速さで西へまいります   this train goes west at the speed of the sunset',
         'Huwag pong pakainin ang mga isla   please do not feed the islands',
         'พระจันทร์เต็มดวงอยู่ที่หน้าต่างอีกฝั่ง   the full moon is in the other window',
         'ヤシの葉は車内に持ち込まないでください   please leave the palm leaves outside',
         'ลูกบอลกรุณาอย่ากลิ้งตอนเข้าโค้ง   balls are asked not to roll on the bends',
         'Wala pong bababa dito. Puro dagat.   nobody gets off here. it is all sea',
         '次の停車駅は時間が決めます   the clock decides the next stop'],
    far=south_far, mid=south_mid, near=south_near,
    crew=[MUG, NIG, ('orange', 'basketball', 'square-black'), ('teal-light', 'fan', 'square-blue')],
    lines=[(9, 2, 'Dagat.', 'the sea.'), (15, 3, 'ภูเขายืนอยู่ในน้ำครับ', 'the mountains are standing in the water.'), (24, 0, '冷えないんでしょうか。', "don't they get cold?"), (31, 2, 'Sanay na sila.', "they're used to it."),
           (42, 1, '私は濡れると、くずれます。', 'if i get wet, i fall apart.'), (49, 3, 'ผมโดนน้ำก็แย่เหมือนกันครับ', 'water is no good for me either.'), (62, 2, 'Ako, lumulutang lang.', 'me, i just float.'),
           (82, 0, '舟に明かりがつきました。', 'the boats have lit their lamps.'), (89, 2, "Panghuli ng pusit 'yan. Lumalapit sila sa ilaw.", "they're for squid. squid come to the light."), (97, 1, 'わかります。', 'i understand them.'),
           (105, 3, 'บ้านหลังนั้นมีขาครับ', 'that house has legs.'), (112, 0, '潮が来てもいいように。', 'so the tide can come in.'), (120, 2, 'May nagsasaing doon.', "somebody's cooking rice over there."), (128, 1, '……知り合いかもしれません。', '...could be somebody i know.'),
           (191, 3, 'ให้ผมส่ายหน้าให้ไหมครับ', 'would you like a breeze?'), (198, 0, 'お願いします。', 'please.'), (207, 2, 'Ang sarap ng hangin.', "that's a nice breeze."), (216, 1, 'ご飯が、かたくなります。', 'i am going a bit hard.'), (224, 3, 'ขอโทษครับ', 'sorry.'),
           (298, 1, 'あのカエル、足が長いですね。', 'that frog has long legs.'), (307, 2, 'Magaling siyang maglaro, siguro.', "he'd be good at basketball."), (317, 3, 'ถึงไหนแล้วครับ', 'where are we now?'), (324, 0, '西のほうです。', 'west.'), (333, 2, 'Sige.', 'all right.')],
    yoga=('ポーズが84。カエルが一匹。', 'どうやるのか、見せてくれます。', '無料。すわったままでも。'),
    music=dict(voice='wood', low='guitar', beat=.6, vol=.16, echo=True,
               tune=[(72, 1), (74, 1), (76, 2), (79, 2), (76, 2), (74, 1), (72, 1), (69, 4), (None, 2), (67, 1), (69, 1), (72, 2), (74, 2), (76, 1), (74, 1), (72, 2), (74, 4), (None, 4), (79, 2), (81, 1), (79, 1), (76, 2), (72, 2), (74, 1), (76, 1), (74, 2), (72, 4), (None, 4)],
               chords=[(48, 55, 64), (45, 52, 60), (41, 48, 57), (43, 50, 59), (48, 55, 64), (40, 47, 55), (41, 48, 57), (43, 50, 59)]),
)
