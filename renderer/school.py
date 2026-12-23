"""night school: one true, strange thing at a time, with our name on the bottom edge.   python3 school.py outdir [name ...]"""
import sys, json, math, base64, re
import floors
from daypass import *
from fontTools.ttLib import TTFont
W, H = 1600, 2000; PAPER = '#fbf8f0'; LIT = '#8fb4ff'; DEEP = '#0b1533'; RED = '#c92c12'
_mk = base64.b64encode(open('data/marker.woff2', 'rb').read()).decode(); _f = floors.fonts
floors.fonts = lambda: _f() + '@font-face{font-family:Marker;src:url(data:font/woff2;base64,' + _mk + ')}'
_t = {w: TTFont('../public/lights/jost-latin-%d-normal.woff2' % w) for w in (500, 700)}
def wide(s, z, w=700, sp=0):
    t = _t[w]; c = t.getBestCmap(); m = t['hmtx']; u = t['head'].unitsPerEm
    return sum(m[c.get(ord(x), 'space')][0] for x in s) / u * z + sp * len(s)
def fit(lines, room, most, w=700, k=-.038):
    z = most
    while max(wide(l, z, w, z * k) for l in lines) > room: z -= 1
    return z
def flap(s, x, y, w=52, h=76, z=56, c='#22336f'):
    return ''.join('' if q == ' ' else R(x + i * (w + 6), y, w, h, c) + T(x + i * (w + 6) + w / 2, y + h * .74, q, z, 600, CREAM, 'middle', fam='Plex') + R(x + i * (w + 6), y + h / 2 - 1.5, w, 3, DEEP) for i, q in enumerate(s))
def frame(no, bg, fg, head, cap, src, link, who, body, coin=True, tail=None, most=168, ac=SUN):
    """head, then body(top) draws between the headline and the caption"""
    z = fit(head, 1472, most); o = [R(0, 0, W, H, bg)]; y = 118 + 62 + z * .74
    top = y + (len(head) - 1) * z * .96 + z * .30
    o.append(body(top)); o.append(R(0, 0, W, 118, DEEP) + flap('night school', 64, 21) + flap('no ' + str(no), W - 64 - (3 + len(str(no))) * 58 + 6, 21))
    for i, l in enumerate(head): o.append(T(64, y + i * z * .96, l, z, 700, fg, sp=-z * .038))
    cz = fit(cap, 1200, 50, 500, 0); cy = 1772 - (len(cap) - 1) * cz * 1.28
    for i, l in enumerate(cap): o.append(T(64, cy + i * cz * 1.28, l, cz, 500, fg))
    foot = '#13204d' if bg not in (INK,) else DEEP
    o.append(R(0, 1812, W, 188, foot) + R(0, 1804, W, 8, ac))
    if who: o.append(f'<image href="{who}" x="1282" y="1548" width="256" height="256" {PIX}/>')
    o.append(T(64, 1890, link, 66, 700, SUN, sp=-1.8))
    o.append(T(64, 1934, '$OFFICENOUN ' + MINTA, 27, 600, CREAM, fam='Plex') + T(64, 1972, tail or 'a memecoin we made. it promises nothing.', 29, 500, CREAM) if coin else T(64, 1950, tail or 'another day at the office', 36, 500, CREAM))
    o.append(T(W - 64, 1972, src, 21, 600, '#9fb0e6', 'end', fam='Plex'))
    return svg(''.join(o), W, H)

def lo(top):
    o = [T(44, 1262, 'lo', 900, 700, SUN, sp=-36), R(880, 640, 270, 622, '#33488f')]
    y = 1420; o.append(R(150, y - 7, 1300, 14, LIT) + O(150, y, 34, MINT) + O(1450, y, 34, MINT))
    o.append(T(116, y + 86, 'ucla, los angeles', 40, 700, CREAM) + T(1484, y + 86, 'stanford research institute', 40, 700, CREAM, 'end'))
    o.append(flap('l', 1330, y - 38, 58, 76, 60, BLUE) + flap('o', 1250, y - 38, 58, 76, 60, BLUE) + f'<g transform="rotate(24 700 {y + 74})">{flap("g", 670, y + 34, 58, 76, 60, CORAL)}</g>' + D(f'M640 {y + 22}l-16 -34M676 {y + 12}l4 -36M716 {y + 20}l22 -28', 'none', S_(8, CORAL)))
    return ''.join(o)
def turing(top):
    o = [''.join(R(0, y, W, 3, '#d9e3f7') for y in range(int(top) + 20, 1660, 74)) + R(300, top, 4, 1700 - top, '#f3b3a6')]
    z = 270; x = 1290; y = top + 268
    for s, d in (('34957', 0), ('70764', 1), ('105621', 2)): o.append(''.join(T(x - (len(s) - 1 - i) * 164, y + d * 266 + (26 if d == 2 else 0), c, z, 600, RED if (d == 2 and i == 3) else INK, 'middle', fam='Plex') for i, c in enumerate(s)))
    o.append(T(x - 5.6 * 164, y + 266, '+', z, 600, INK, 'middle', fam='Plex') + R(x - 5.9 * 164, y + 302, 5.9 * 164 + 96, 12, INK))
    cx = x - 2 * 164; o.append(f'<path d="M{cx - 92} {y + 474}C{cx - 100} {y + 300} {cx + 112} {y + 292} {cx + 100} {y + 470}C{cx + 92} {y + 640} {cx - 116} {y + 624} {cx - 84} {y + 430}" fill="none" stroke="{RED}" stroke-width="13" stroke-linecap="round"/>')
    o.append(f'<text x="{x + 40}" y="{y + 716}" font-family="Marker" font-size="96" fill="{RED}" text-anchor="end">should be a 7</text>')
    return ''.join(o)
def shannon(top):
    x0, x1, y0, h = 120, 1480, 1500, 1500 - top - 330; f = lambda p: 0 if p in (0, 1) else -(p * math.log2(p) + (1 - p) * math.log2(1 - p))
    pts = [(x0 + (x1 - x0) * i / 200, y0 - h * f(i / 200)) for i in range(201)]; o = []
    o.append(D('M' + 'L'.join(f'{a:.1f} {b:.1f}' for a, b in pts) + f'L{x1} {y0}Z', CREAM) + D('M' + 'L'.join(f'{a:.1f} {b:.1f}' for a, b in pts), 'none', S_(12, INK)))
    for i in range(1, 10): X = x0 + (x1 - x0) * i / 10; o.append(R(X - 2, y0 - h * f(i / 10), 4, h * f(i / 10), '#e6cf9d'))
    o.append(R(80, y0, 1440, 10, INK) + f'<image href="{N("goldcoin", "body-computerblue", "tie-black-on-white", "square-red")}" x="{800 - 160}" y="{y0 - h - 320 + 2}" width="320" height="320" {PIX}/>')
    o.append(T(800, y0 - h * .5, '1 bit', 210, 700, INK, 'middle', sp=-9) + T(800, y0 - h * .5 + 68, 'a fair flip', 54, 700, INK, 'middle'))
    o.append(T(80, y0 + 64, 'always tails: 0 bits', 44, 700, INK) + T(1520 - 240, y0 + 64, 'always heads: 0 bits', 44, 700, INK, 'end'))
    return ''.join(o)
def dots(top):
    n, m = 40, 25; p = 1472 / n; y = top + 24; o = []
    for r in range(m):
        for c in range(n):
            k = r == 11 and c == 15; o.append(O(64 + p * (c + .5), y + p * (r + .5), 16.6 if k else 13, SUN if k else '#33488f'))
    X, Y = 64 + p * 15.5, y + p * 11.5; o.append(O(X, Y, 30, 'none', S_(6, CREAM)))
    cx, cy, r = 840, y + p * m + 84, 150; a0, a1 = math.radians(-34), math.radians(-34 + 360 * .0264)
    o.append(D(f'M{X - 20} {Y + 24}L{cx - r * .97} {cy - 40}M{X + 26} {Y + 16}L{cx + r * .72} {cy - r * .72}', 'none', S_(5, CREAM)) + O(cx, cy, r + 12, INK) + O(cx, cy, r, SUN) + D(f'M{cx} {cy}L{cx + r * math.cos(a0)} {cy + r * math.sin(a0)}A{r} {r} 0 0 1 {cx + r * math.cos(a1)} {cy + r * math.sin(a1)}Z', RED) + O(cx, cy, r, 'none', S_(8, CREAM)))
    ex, ey = cx + (r + 16) * math.cos((a0 + a1) / 2), cy + (r + 16) * math.sin((a0 + a1) / 2); o.append(D(f'M{ex} {ey}L{ex + 96} {ey - 14}', 'none', S_(6, CORAL)) + T(ex + 112, ey - 6, 'us, today', 64, 700, CORAL, sp=-1.5) + T(cx - r - 34, cy + 6, 'one million', 64, 700, SUN, 'end', sp=-1.5))
    return ''.join(o)
def worm(top):
    d = json.load(open('data/worm.json')); fx = lambda n: re.sub(r'^(AS|DA|DB|DD|VA|VB|VC|VD)0(\d)$', r'\1\2', n)
    P = {k: v for k, v in d['pos'].items()}; ed = {}
    for a, b, w, t in d['edges']:
        a, b = fx(a), fx(b)
        if a in P and b in P and a != b: q = ed.setdefault(tuple(sorted((a, b))), [0, t]); q[0] += w
    used = {x for e in ed for x in e}; lo_, hi = -311.65, 410.15; yc = (top + 1650) / 2 + 10
    def at(v, side=0):
        s = (hi - v) / (hi - lo_) if False else (v - lo_) / (hi - lo_); s = 1 - s; x = 120 + 1360 * s; A = 235; ph = s * 2 * math.pi * 1.12 + .35; y = yc + A * math.sin(ph); dx, dy = 1360, A * math.cos(ph) * 2 * math.pi * 1.12; L = math.hypot(dx, dy); return x - side * dy / L, y + side * dx / L
    body = [at(lo_ + (hi - lo_) * i / 120) for i in range(121)]; o = []
    th = lambda i: 74 * (math.sin(math.pi * min(1, max(0, (i + 3) / 126)) ) ** .42) + 8
    up, dn = [], []
    for i in range(121): v = lo_ + (hi - lo_) * i / 120; up.append(at(v, -th(i))); dn.append(at(v, th(i)))
    o.append(D('M' + 'L'.join(f'{a:.1f} {b:.1f}' for a, b in up + dn[::-1]) + 'Z', '#2a3f86', S_(6, '#8fb4ff')))
    pal = [SUN, CORAL, PINK, MINT, LIT]
    for i, ((a, b), (w, t)) in enumerate(sorted(ed.items(), key=lambda e: abs(P[e[0][0]][1] - P[e[0][1]][1]), reverse=True)):
        A_, B_ = at(P[a][1], P[a][2] * .95), at(P[b][1], P[b][2] * .95); L = abs(A_[0] - B_[0]); s = -1 if hash_(a + b) % 2 else 1; mx, my = (A_[0] + B_[0]) / 2, (A_[1] + B_[1]) / 2; r = 40 + L * .30
        o.append(D(f'M{A_[0]:.1f} {A_[1]:.1f}Q{mx:.1f} {my + s * r:.1f} {B_[0]:.1f} {B_[1]:.1f}', 'none', f'stroke="{pal[hash_(a) % 5]}" stroke-width="{min(3.4, 1.1 + w * .06):.2f}" opacity=".34"'))
    for k in P:
        if k == 'MDL08': continue
        x, y = at(P[k][1], P[k][2] * .95); o.append(O(round(x, 1), round(y, 1), 5.2, CREAM))
    worm.n = (len(used), len(ed)); return ''.join(o)
def hash_(s):
    h = 2166136261
    for c in s: h = (h ^ ord(c)) * 16777619 & 0xffffffff
    return h >> 7
PL = {
 'lo': lambda: frame(1, INK, CREAM, ['the first word on', 'the internet was'], ['october 29, 1969, 10:30 at night. somebody at', 'ucla typed LOGIN. it crashed at the G.'], 'ucla to sri, arpanet', 'pointcast.xyz/loom', N('computer' if False else 'crt-bsod', 'body-red', 'none', 'square-black'), lo, ac=CORAL),
 'turing': lambda: frame(2, PAPER, INK, ['alan turing dreamed up a', 'computer that could pass for', 'a person. it got its sum wrong.'], ["it's in his 1950 paper on thinking machines. it takes", 'about 30 seconds, then answers 105621.'], 'mind, october 1950', 'officenoun.xyz/pm', N('turing', 'body-computerblue', 'tie-red', 'square-black'), turing, ac=RED),
 'worm': lambda: frame(3, INK, CREAM, ['this is an entire mind.', '302 neurons, every wire.'], ['a worm one millimeter long. it finds food, dodges', 'trouble and remembers a smell.'], 'wiring: cook et al. 2019, via openworm', 'officenoun.xyz/live', N('brain', 'body-gold', 'none', 'square-blue'), worm, ac=PINK, tail='about 330 wallets hold our memecoin. it promises nothing.'),
 'shannon': lambda: frame(4, SUN, INK, ["what's a coin worth?", 'exactly one bit.'], ['claude shannon worked it out at bell labs in 1948.', "a flip only tells you something if you can't guess it."], 'a mathematical theory of communication', 'officenoun.xyz/desk', N('paperclip', 'body-red', 'none', 'square-black'), shannon, ac=CORAL, tail='a memecoin we made. nobody can guess it. it promises nothing.'),
 'dots': lambda: frame(5, INK, CREAM, ['the yellow dot is a million.', 'the whole picture is a billion.'], ['our coin is worth about $26 thousand today.', "that's a fortieth of the yellow dot."], '1,000 dots', 'the goal is the whole picture', N('goldcoin', 'body-red', 'tie-black-on-white', 'square-blue'), dots, ac=CORAL),
}
if __name__ == '__main__':
    out = sys.argv[1]; pick = sys.argv[2:] or list(PL)
    shoot([(PL[k](), W, H, f'/tmp/ns-{k}.png') for k in pick])
    for k in pick: Image.open(f'/tmp/ns-{k}.png').convert('RGB').quantize(200, dither=0).save(f'{out}/school-{k}.png')
    if 'worm' in pick: print('worm', worm.n)
