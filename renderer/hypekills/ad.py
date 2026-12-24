"""hype kills: a three-minute commercial about a balloon.   python3 ad.py out.mp4   or   python3 ad.py out.png T [T ...]"""
import sys, os, math, random, subprocess, time, ctypes; os.environ['SHOTDIR'] = '/tmp/wk/hk/shot'
sys.path[:0] = ['/tmp/live/renderer/train']
from art import *
W, H, FPS, T = 1280, 720, 30, 180; S, FOOT = 8, 612; f32 = np.float32; rgb = lambda c: tuple(int(c[i:i + 2], 16) for i in (5, 3, 1)); ease = lambda u: (lambda q: q * q * (3 - 2 * q))(max(0., min(1., u)))
LIB = ctypes.CDLL('/tmp/wk/train/over.so'); PT = ctypes.POINTER(ctypes.c_uint8); D = '/tmp/wk/hk'; G2 = '/tmp/wk/train/f/node_modules/@fontsource/'
import art; art.LINKS += ''.join(f'<link rel="stylesheet" href="file://{G2}{p}">' for p in ('ibm-plex-mono/500.css', 'ibm-plex-mono/700.css', 'alfa-slab-one/index.css', 'jost/900.css')); MONO, SLAB = "'IBM Plex Mono'", "'Alfa Slab One'"
OR, BL, DK, CR, INK = '#e0761a', '#7286dc', '#1c2140', '#f7f0df', '#14161f'
def over(im, t, x, y, k=1.):
    x, y = int(round(x)), int(round(y)); h, w = t.shape[:2]; y0, y1, x0, x1 = max(0, y), min(im.shape[0], y + h), max(0, x), min(im.shape[1], x + w)
    if y1 <= y0 or x1 <= x0 or k <= 0: return
    t = t[y0 - y:y1 - y, x0 - x:x1 - x]; q = im[y0:y1, x0:x1]; LIB.over(q.ctypes.data_as(PT), q.strides[0], t.ctypes.data_as(PT), t.strides[0], x1 - x0, y1 - y0, int(min(1, k) * 256))
# ---- who says what, and when. L lips, T taxi, P pizza, M mouse, Q the quiet one
SAY = [(12.2, 'P', "you're doing it again."), (15.6, 'M', 'sorry. long day.'), (20.6, 'L', 'hey. you heard about this?'), (24.2, 'T', 'no.'), (26.4, 'L', 'exactly.'), (30, 'L', 'it drops friday.'), (33, 'P', 'what does?'), (35.6, 'L', "i can't say."), (39.4, 'L', "there's a waitlist."), (43, 'L', 'the waitlist has a waitlist.'), (47.2, 'T', 'what does it do?'), (49.8, 'L', "it's limited."), (53.2, 'T', "it's pretty big for something limited."), (58.4, 'M', "my cousin's been on line since tuesday."), (63.4, 'P', 'for what?'), (65.6, 'M', "he didn't ask."), (69.6, 'L', "it's a collab."), (72.6, 'P', 'with who?'), (74.8, 'L', 'with another collab.'),
       (85.6, 'T', 'can you put that down?'), (88.4, 'L', 'it only goes up.'), (92.6, 'P', 'my face is on the window.'), (96.4, 'M', 'my face is on your face.'), (100, 'P', "don't."), (103.2, 'L', 'this is the last one ever.'), (107.4, 'T', 'you said that about the last one.'), (111.6, 'L', 'that was the last last one.'),
       (132.4, 'T', 'is that a pigeon?'), (135.2, 'Q', 'let him work.'), (146.4, 'M', 'what was in it?'), (149.2, 'L', 'nothing.'), (152, 'P', 'all that, and nothing?'), (154.8, 'T', 'in this city? twice a week.'), (158.8, 'P', 'hey. nice jersey.'), (161.2, 'Q', 'thanks.'), (162.8, 'P', 'where did you get it?'), (165, 'Q', 'hype kills.'), (167, 'P', 'yeah, i just saw. where did you get it?')]
PA = [(6.4, 11.4, 'this is a downtown train. the next stop is soon.'), (79, 84.8, 'we are being held momentarily by the hype ahead of us.'), (116, 121, 'please stand clear of the hype.')]
GROW = [(19.4, 46, None), (27, 60, None), (36.6, 80, 'DROPS FRIDAY'), (40.4, 100, 'WAITLIST'), (44.4, 122, 'WAITLIST 2'), (50.6, 148, 'LIMITED'), (60.4, 172, 'LINE STARTS HERE'), (66.6, 198, 'EXCLUSIVE'), (70.6, 226, 'COLLAB'), (76, 258, 'COLLAB x COLLAB'), (89.6, 312, 'ONLY GOES UP'), (104.6, 374, 'LAST ONE EVER'), (112.8, 446, 'LAST LAST ONE')]
POP, PIG, END = 140.2, 122.6, 170.2; HOME = dict(Q=(290, 0), T=(478, 0), L=(672, 0), M=(900, 0), P=(1102, 0))
def speed(t): return 1. if t < 72 else 1 - ease((t - 72) / 7) if t < 80 else 0. if t < 111 else .55 * ease((t - 111) / 3) * (1 - ease((t - 114) / 6.5)) if t < 121 else 0. if t < 156 else ease((t - 156) / 9)
P_ = np.cumsum([0.] + [speed(i / FPS) / FPS for i in range(T * FPS)]); pos = lambda t: float(P_[min(len(P_) - 1, int(t * FPS))])
def tiles(grid, t, seed, grout=(196, 206, 212)):                                          # a picture made of little square tiles
    r = np.random.default_rng(seed); g = np.clip(grid.astype(f32) * (1 + r.normal(0, .055, grid.shape[:2]))[..., None] + r.normal(0, 3, grid.shape), 0, 255); a = np.repeat(np.repeat(g, t, 0), t, 1); sh = np.ones((t, t), f32); sh[1, 1:-1] = 1.13; sh[1:-1, 1] = 1.08; sh[-2, 1:-1] = .86; sh[1:-1, -2] = .9
    a *= np.tile(sh, grid.shape[:2])[..., None]; gm = np.zeros((t, t), bool); gm[0] = gm[:, 0] = True; a[np.tile(gm, grid.shape[:2])] = np.array(grout, f32) * .82; return np.clip(a, 0, 255).astype(np.uint8)
def letters(s, lines, cols, rows, font=SLAB):                                              # words, sampled one tile at a time
    b = ''.join(f'<text x="{cols * 4}" y="{y * 8}" font-size="{z * 8}" font-family="{font}" text-anchor="middle" fill="#000" textLength="{ln * 8}" lengthAdjust="spacingAndGlyphs">{tx}</text>' for tx, y, z, ln in lines); a = s.svg(cols * 8, rows * 8, f'<rect width="100%" height="100%" fill="#fff"/>{b}', 'let', False); return cv2.resize(a, (cols, rows), interpolation=cv2.INTER_AREA)[..., 0] < 128
def sign(s, lines, cols, rows, t, seed):
    g = np.zeros((rows, cols, 3), f32); g[:] = rgb('#22336e'); m = letters(s, lines, cols, rows); g[m] = rgb(CR)
    for k, c in enumerate((CR, OR, OR, BL, CR)): g[k, k:cols - k] = g[rows - 1 - k, k:cols - k] = rgb(c); g[k:rows - k, k] = g[k:rows - k, cols - 1 - k] = rgb(c)
    for i in range(6, cols - 6, 4): g[2, i] = g[rows - 3, i] = rgb(CR)
    return tiles(g, t, seed)
def tilewall(w, h, seed, tw=64, th=32):
    r = np.random.default_rng(seed); a = np.zeros((h, w, 3), np.uint8); a[:] = (188, 197, 202)
    for j in range(h // th + 1):
        for i in range(-1, w // tw + 1): x, y = i * tw + (tw // 2 if j % 2 else 0), j * th; c = np.clip(np.array((226, 236, 240)) * (1 + r.normal(0, .018)), 0, 255); cv2.rectangle(a, (x + 1, y + 1), (x + tw - 2, y + th - 2), tuple(c.tolist()), -1); cv2.line(a, (x + 3, y + 3), (x + tw - 5, y + 3), (248, 252, 253), 1); cv2.line(a, (x + 3, y + th - 4), (x + tw - 5, y + th - 4), (204, 214, 220), 1)
    return a
def layers():
    f = f'{D}/ad.npz'
    if os.path.exists(f) and os.path.getmtime(f) > os.path.getmtime(os.path.abspath(__file__)): return dict(np.load(f))
    L = {}
    with Shot() as s:
        a = tilewall(W, H, 1); p = sign(s, [('HYPE KILLS', 26.5, 22, 100)], 128, 36, 8, 2); a[190:190 + p.shape[0], 128:128 + p.shape[1]] = p; band = np.zeros((6, 160, 3), f32); band[:] = rgb(BL); band[0] = band[5] = rgb(OR); band[2:4, ::4] = rgb(CR); b = tiles(band, 8, 3); a[88:136] = b; a[560:608] = b; L['title'] = a
        L['titletxt'] = s.svg(W, 60, f'<text x="640" y="38" font-size="27" font-weight="700" fill="{INK}" text-anchor="middle" font-family="{MONO}">a three-minute commercial. nothing in it is limited.</text>', 'tt')
        a = tilewall(W, H, 4); p = sign(s, [("DON'T BELIEVE", 26, 19, 118), ('THE HYPE.', 49, 19, 92)], 140, 58, 8, 5); a[40:40 + p.shape[0], 80:80 + p.shape[1]] = p; L['end'] = a
        L['endtxt'] = s.svg(W, 190, f'<text x="640" y="56" font-size="50" font-weight="700" fill="{INK}" text-anchor="middle" font-family="{MONO}">hypekillsnyc.com</text><text x="640" y="92" font-size="24" font-weight="500" fill="{INK}" text-anchor="middle" font-family="{MONO}">new york. since 2015.</text><text x="1220" y="56" font-size="24" font-weight="700" fill="#b4520c" text-anchor="end" font-family="{MONO}">@hypekillsnyc</text><text x="1220" y="92" font-size="17" font-weight="500" fill="{INK}" text-anchor="end" font-family="{MONO}">a free commercial by @officenoun</text>', 'et')
        c = cv2.imread(f'{D}/ref/hk-worldwide-crest-still.png', -1); L['crest'] = cv2.resize(c, (132, 132), interpolation=cv2.INTER_AREA)
        o = f'<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6f86d6"/><stop offset=".5" stop-color="#f3b777"/><stop offset="1" stop-color="#ef8a2c"/></linearGradient></defs><rect width="{W}" height="260" fill="url(#s)"/><circle cx="420" cy="196" r="40" fill="#fff1cf"/>'; L['sky'] = s.svg(W, 260, o, 'sky', False)
        spire = lambda x, h, c: f'<path d="M{x - 22} 260V{260 - h * .55:.0f}h6V{260 - h * .7:.0f}h7V{260 - h * .82:.0f}h6L{x} {260 - h}L{x + 3} {260 - h * .82:.0f}h6V{260 - h * .7:.0f}h7V{260 - h * .55:.0f}h6V260Z" fill="{c}"/>'
        L['far'] = s.svg(3400, 260, blocks(0, 3400, 260, 40, 120, 7, '#5a66a8', '#ffe1a6', w=(26, 60), win=(3, 4, 9, 10), chance=.3) + ''.join(spire(x, h, '#4f5a9b') for x, h in ((620, 214), (1480, 178), (2300, 226), (3000, 190))), 'far')
        r = random.Random(8); o = ''; x = 0; cols = ['#8f3f2a', '#a34f30', '#7a3a2e', '#b0603a', '#6e4a3c']
        while x < 5200:                                                                    # walk-ups, water tanks, and things written on walls
            w, h = r.randint(190, 330), r.randint(96, 172); c = r.choice(cols); y = 260 - h; o += f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{c}"/><rect x="{x - 4}" y="{y}" width="{w + 8}" height="9" fill="{hexmix(c, "#000000", .3)}"/>' + ''.join(f'<rect x="{i}" y="{j}" width="19" height="27" fill="{r.choice(["#ffd48a", "#ffe9bd", "#2b2f52", "#2b2f52", "#3a3f66"])}"/><rect x="{i - 2}" y="{j + 27}" width="23" height="4" fill="{hexmix(c, "#ffffff", .3)}"/>' for i in range(x + 18, x + w - 30, 42) for j in range(y + 24, 236, 44))
            if r.random() < .6: tx = x + r.randint(30, w - 60); o += f'<path d="M{tx + 4} {y}v-20M{tx + 34} {y}v-20" stroke="#3a2c26" stroke-width="4"/><rect x="{tx}" y="{y - 52}" width="38" height="34" fill="#5b4334"/><path d="M{tx - 4} {y - 52}L{tx + 19} {y - 70}L{tx + 42} {y - 52}Z" fill="#3a2c26"/>'
            x += w + r.randint(0, 26)
        for x, tx, c, e, z in ((420, 'NO HYPE', '#ffd23f', '#1c2140', 62), (1290, 'HK', '#7fe3c8', '#1c2140', 88), (2100, '26', '#ff9a3d', '#1c2140', 92), (2960, 'SLEPT ON', '#ff6f91', '#fff', 58), (3840, 'THE BRONX', '#8fb4ff', '#1c2140', 60), (4620, 'EARNED IT', '#ffd23f', '#1c2140', 58)): o += f'<text x="{x}" y="246" font-size="{z}" font-weight="900" fill="{c}" stroke="{e}" stroke-width="9" stroke-linejoin="round" style="paint-order:stroke;letter-spacing:-3px" transform="rotate(-4 {x} 246)">{tx}</text>'
        L['mid'] = s.svg(5200, 260, o, 'mid')
        pw = tilewall(3000, 260, 6, 48, 24); q = sign(s, [('HYPE KILLS', 16.4, 14, 66)], 86, 23, 6, 9)
        for x in (330, 1130, 1930, 2730): z = min(q.shape[1], 3000 - x); pw[60:60 + q.shape[0], x:x + z] = q[:, :z]
        band = np.zeros((4, 500, 3), f32); band[:] = rgb(OR); band[1:3, ::3] = rgb(BL); pw[8:32] = tiles(band, 6, 10); pw[226:] = (60, 66, 74); pw[222:228] = rgb('#f2b61f'); L['plat'] = cv2.cvtColor(pw, cv2.COLOR_BGR2BGRA)
        wins = ((86, 168, 510, 244), (684, 168, 510, 244)); m = ''.join(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="22" fill="#000"/>' for x, y, w, h in wins); seat = [OR, '#f3ab3c', '#d9601a', '#f3ab3c']
        o = f'<defs><mask id="m"><rect width="{W}" height="{H}" fill="#fff"/>{m}</mask><linearGradient id="st" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9dce1"/><stop offset="1" stop-color="#a7adb8"/></linearGradient><linearGradient id="po" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8d94a1"/><stop offset=".4" stop-color="#fbfcfd"/><stop offset="1" stop-color="#7b828f"/></linearGradient></defs><g mask="url(#m)"><rect width="{W}" height="{H}" fill="url(#st)"/>' + ''.join(f'<path d="M{x} 150V600" stroke="#fff" stroke-width="1" opacity=".35"/>' for x in range(10, W, 14)) + f'<rect width="{W}" height="62" fill="#c3c7ce"/><rect y="60" width="{W}" height="92" fill="#8f96a3"/><rect y="150" width="{W}" height="4" fill="#6d7482"/>' + ''.join(f'<rect x="{x - 9}" y="{y - 9}" width="{w + 18}" height="{h + 18}" rx="30" fill="#7d8491"/><rect x="{x - 4}" y="{y - 4}" width="{w + 8}" height="{h + 8}" rx="25" fill="#23262f"/>' for x, y, w, h in wins) + '</g>'
        o += ''.join(f'<path d="M{x + 60} {y + 1}L{x + 6} {y + h * .6:.0f}V{y + 22}q0 -21 22 -21Z" fill="#fff" opacity=".13"/>' for x, y, w, h in wins)
        o += f'<rect y="438" width="{W}" height="168" fill="#7f5a34"/>' + ''.join(f'<rect x="{x}" y="430" width="100" height="92" rx="16" fill="{seat[i % 4]}"/><rect x="{x + 8}" y="438" width="84" height="66" rx="14" fill="#fff" opacity=".12"/><rect x="{x - 2}" y="514" width="104" height="38" rx="12" fill="{hexmix(seat[i % 4], "#000000", .14)}"/><rect x="{x + 40}" y="552" width="20" height="50" fill="#4a5060"/>' for i, x in enumerate(range(12, W, 106))) + f'<rect y="600" width="{W}" height="120" fill="#262a38"/><rect y="600" width="{W}" height="6" fill="#4a5060"/>'
        r = random.Random(3); o += ''.join(f'<rect x="{r.randint(0, W)}" y="{r.randint(610, 718)}" width="3" height="3" fill="{r.choice(["#49506a", "#5d6584", "#3a4058"])}"/>' for _ in range(420)) + ''.join(f'<rect x="{x}" y="60" width="13" height="546" fill="url(#po)"/>' for x in (34, 636, 1234))
        cards = [(OR, '#fff', 'COMING SOON', 'since march'), (BL, INK, 'ONLY 3 LEFT*', '*there were 4'), (CR, INK, 'DR. HYPE', "he can't fix it. he can announce it."), (INK, CR, 'HYPE OR NOT', ''), ('#22336e', '#ffb35c', "DON'T BELIEVE", 'the hype. hypekillsnyc.com')]
        for i, (bg, fg, a1, a2) in enumerate(cards): x = 18 + i * 250; o += f'<rect x="{x}" y="66" width="240" height="80" rx="3" fill="{bg}"/><text x="{x + 120}" y="{102 if a2 else 96}" font-size="26" font-weight="900" fill="{fg}" text-anchor="middle">{a1}</text><text x="{x + 120}" y="129" font-size="{14.5 if len(a2) > 24 else 17}" font-weight="500" fill="{fg}" text-anchor="middle">{a2}</text>'
        x = 18 + 3 * 250; o += ''.join(f'<rect x="{x + 12 + j}" y="112" width="13" height="13" fill="none" stroke="{CR}" stroke-width="2"/><text x="{x + 30 + j}" y="123" font-size="13" font-weight="500" fill="{CR}">{tx}</text>' for j, tx in ((0, 'overhyped'), (86, 'earned it'), (158, 'slept on')))
        o += '<rect x="140" y="8" width="1000" height="46" rx="6" fill="#120f10"/><rect x="140" y="8" width="1000" height="46" rx="6" fill="none" stroke="#5b606d" stroke-width="3"/>'; L['car'] = s.svg(W, H, o, 'car')
        L['tick'] = s.svg(40, 40, '<path d="M6 20L16 32L36 4" stroke="#ff3b30" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>', 'tick')
        for i, (a, b, tx) in enumerate(PA): L[f'pa{i}'] = s.svg(1000, 46, f'<text x="500" y="31" font-size="26" font-weight="700" fill="#ffb02e" text-anchor="middle" font-family="{MONO}">{tx}</text>', 'pa')
        for n in range(0, 181): L[f'n{n}'] = s.svg(1000, 46, f'<text x="500" y="31" font-size="24" font-weight="500" fill="#c98a24" text-anchor="middle" font-family="{MONO}">limited time offer. ends in {n // 60}:{n % 60:02d}</text>', 'n') if n in range(8, 176) else np.zeros((46, 1000, 4), np.uint8)
        for i, (t, w, tx) in enumerate(SAY): L[f's{i}'] = s.svg(W, 74, f'<rect x="{640 - len(tx) * 9.6 - 34:.0f}" y="6" width="{len(tx) * 19.2 + 68:.0f}" height="62" rx="31" fill="{INK}" opacity=".9"/><text x="640" y="49" font-size="37" font-weight="700" fill="#fffaf0" text-anchor="middle">{tx}</text>', 's')
        st = [(-12, 330, 258), (9, 690, 322), (-7, 262, 708), (10, 742, 712), (-4, 500, 822), (5, 570, 128), (-10, 812, 408), (4, 372, 392), (-6, 676, 218), (3, 470, 916), (-9, 470, 322)]
        base = '<defs><radialGradient id="b" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="#ff9fb4"/><stop offset=".35" stop-color="#ff4b74"/><stop offset=".8" stop-color="#e01f55"/><stop offset="1" stop-color="#a50f3e"/></radialGradient></defs><path d="M500 1068l-34 38h68Z" fill="#a50f3e"/><ellipse cx="500" cy="540" rx="490" ry="532" fill="url(#b)"/><ellipse cx="300" cy="230" rx="88" ry="130" fill="#fff" opacity=".5" transform="rotate(32 300 230)"/><ellipse cx="206" cy="400" rx="20" ry="44" fill="#fff" opacity=".45" transform="rotate(12 206 400)"/><text x="500" y="640" font-size="300" font-weight="900" fill="#fff" text-anchor="middle" style="letter-spacing:-12px">HYPE</text>'; g = [x for x in GROW if x[2]]
        for k in range(len(g) + 1): L[f'b{k}'] = s.svg(1000, 1110, base + ''.join(f'<g transform="translate({x} {y}) rotate({a})"><rect x="{-len(tx) * 17 - 22}" y="-34" width="{len(tx) * 34 + 44}" height="68" rx="10" fill="{(CR, "#ffd23f", BL)[i % 3]}" stroke="{INK}" stroke-width="5"/><text y="17" font-size="46" font-weight="700" fill="{INK}" text-anchor="middle" font-family="{MONO}" textLength="{len(tx) * 34}">{tx}</text></g>' for i, ((a, x, y), (_, _, tx)) in enumerate(zip(st, g[:k]))), 'b')
        L['scrap'] = s.svg(150, 90, f'<path d="M6 40Q30 4 66 22T144 30Q132 60 104 58T52 82Q10 76 6 40Z" fill="#e01f55"/><text x="72" y="56" font-size="34" font-weight="900" fill="#fff" text-anchor="middle" transform="rotate(-8 72 50)">HY</text>', 'scrap')
    np.savez(f, **L); return L
L = layers()
# ---- the cast
who = dict(L=('gold', 'lips', 'square-black'), T=('grayscale-8', 'taxi', 'square-black'), P=('orange-yellow', 'pizza', 'square-red'), M=('foggrey', 'mouse', 'square-blue'), Q=('blue-sky', 'beanie', 'square-black')); SP = {k: noun(v, 1) for k, v in who.items()}
def jersey(n):                                                                         # number 26, blue in the middle, orange down the sides
    a = n.copy(); ys, xs = np.nonzero(np.all(a[21:, :, :3] == noun(who['Q'], 1)[28, 15, :3], 2) & (a[21:, :, 3] > 0)); lo, hi = xs[ys > 2].min(), xs[ys > 2].max(); 
    for y, x in zip(ys, xs): a[21 + y, x, :3] = rgb(BL) if lo + 1 < x < hi - 1 else rgb(OR) if x in (lo + 1, hi - 1) else rgb('#23253a')
    d = {'2': ('111', '001', '111', '100', '111'), '6': ('111', '100', '111', '101', '111')}; cx = (lo + hi) // 2 - 3
    for i, ch in enumerate('26'):
        for j, row in enumerate(d[ch]):
            for k, b in enumerate(row):
                if b == '1' and a[24 + j, cx + i * 4 + k, 3]: a[24 + j, cx + i * 4 + k, :3] = rgb('#ff9a3a')
    return a
SP['Q'] = jersey(SP['Q']); big = {k: cv2.resize(v, (256, 256), interpolation=cv2.INTER_NEAREST) for k, v in SP.items()}
PG = '''..............ggg...
.............ggggg..
.............googg..
.............googgbb
.............ggggg..
.............ttppg..
............ttpptt..
...........gttppt...
......ggggggggppg...
....ggglllllgggggg..
...ggllllllllgggg...
..gglllddlllggggg...
.ddggllllddlgggg....
dddd.ggggggggg......
dd.....gggggg.......'''.split('\n'); PC = dict(g='#8b93a3', o='#ff8a1f', b='#3a3d49', t='#2fa58c', p='#8a5bb0', l='#a9b1c0', d='#4c5262')
def pigeon(leg, bob, peck=0, flip=False):
    a = np.zeros((20, 24, 4), np.uint8)
    for j, row in enumerate(PG):
        for i, ch in enumerate(row):
            if ch == '.': continue
            y, x = j + 1, i + 1
            if j <= 7: x += bob + (2 if peck else 0); y += (3 if peck else 0) if j <= 4 else (1 if peck else 0)
            a[min(19, y), min(23, x)] = (*rgb(PC[ch]), 255)
    for x0, k in ((9, leg), (12, -leg)):
        for y in (16, 17): a[y, x0 + (k if y == 17 else 0)] = (*rgb('#e0603a'), 255)
        a[18, x0 + k:x0 + k + 3] = (*rgb('#e0603a'), 255)
    a = cv2.resize(a, (24 * 6, 20 * 6), interpolation=cv2.INTER_NEAREST); return a[:, ::-1].copy() if flip else a
spring = lambda u: 1 - math.exp(-5.5 * u) * math.cos(11 * u) if u > 0 else 0.
def radius(t):
    r = 0.; k = 0
    for i, (a, q, tx) in enumerate(GROW):
        if t >= a: r += (q - r if i == 0 else q - GROW[i - 1][1]) * spring(t - a) if i else q * spring(t - a); k += bool(tx)
    return r, k
SH = [(random.Random(i).uniform(-1, 1), random.Random(i + 99).uniform(-1.2, .5), random.Random(i + 7).uniform(16, 62), random.Random(i + 3).uniform(-5, 5)) for i in range(34)]
def frame(t):
    if t < 6.2:
        im = L['title'].copy(); over(im, L['titletxt'], 0, 494, ease((t - 1.2) / .6)); k = ease((t - 4.7) / 1.4)                                        # the train comes in over the wall
        if k > 0: c = car(6.2, t); x = int(W * (1 - k)); im[:, x:] = c[:, :W - x]; cv2.rectangle(im, (x - 10, 0), (x, H), (120, 112, 104), -1)
        return im if t > .5 else cv2.convertScaleAbs(im, alpha=t / .5)
    if t >= END:
        u = t - END; im = L['end'].copy(); over(im, L['endtxt'], 0, 528, ease((u - .5) / .5)); over(im, L['crest'], 62, 532, ease((u - .5) / .5)); x = -170 + u * 178; over(im, pigeon((1 if int(u * 7) % 2 else -1), int(u * 7) % 2), x, 600)
        if u < .12: im = cv2.addWeighted(im, u / .12, np.full_like(im, 255), 1 - u / .12, 0)
        return im if t < 179.4 else cv2.convertScaleAbs(im, alpha=max(0, (180 - t) / .6))
    return car(t, t)
def car(t, clock):
    p = pos(t); im = np.zeros((H, W, 3), np.uint8); v = speed(t); win = L['sky'].copy(); over(win, L['far'][:, int(p * 9) % 2000:][:, :W], 0, 0); x = int(p * 58) % 5200; q = L['mid']; over(win, q[:, x:x + W], 0, 0); x + W > 5200 and over(win, q[:, :W - (5200 - x)], 5200 - x, 0)
    if 100 < t < 175: X = 1500 - (pos(t) - pos(111)) * 760 if t < 156 else 1500 - (pos(121) - pos(111)) * 760 - (pos(t) - pos(156)) * 900; over(win, L['plat'], X - 60, 0)
    if v > .02:
        for n in range(-1, 3): xx = int(n * 900 - (p * 900) % 900); wd = int(8 + 34 * v); a0, a1 = max(0, xx), min(W, xx + wd); a1 > a0 and win.__setitem__((slice(None), slice(a0, a1)), cv2.addWeighted(win[:, a0:a1], .55, np.full_like(win[:, a0:a1], 30), .45, 0))
    j = int(round(1.4 * math.sin(t * 11) * v)); im[160 + j:420 + j] = win; over(im, L['car'], 0, 0)
    n = 180 - int(clock); led = None
    for i, (a, b, _) in enumerate(PA):
        if a <= t < b: led = L[f'pa{i}']
    if led is None: led = L[f'n{max(8, min(175, n))}']
    over(im, led, 140, 8)
    if t > POP + 3.4: over(im, L['tick'], 770, 92, 1)
    r, k = radius(t); alive = t < POP; r = r if alive else 0.; wob = 1 + .012 * math.sin(t * 2.3); cx, cy = 672 + 74 * max(0, 1 - r / 230) + 5 * math.sin(t * 1.1) * max(0, 1 - r / 380), 262 - 66 * max(0, 1 - r / 200) + 60 * max(0, (r - 260) / 190); rx, ry = r * .98 * wob, r * 1.066 / wob
    # the balloon decides where everybody can be
    half = 88; edge = rx * math.sqrt(max(0, 1 - ((500 - cy) / max(1, ry)) ** 2)) if r > 60 else 0; X = {}; Z = {}
    if t > POP: back = spring(t - POP); r0, _ = radius(POP - .01); e0 = r0 * .98; edge = e0 * (1 - back) if back < 1 else 0
    for side, names in ((-1, 'QT'), (1, 'MP')):
        lim = (cx - edge - 4) if side < 0 else (cx + edge + 4); room = (lim - 8) if side < 0 else (W - 8 - lim); sq = max(.4, min(1.1, room / (len(names) * half * 2 + 8)))
        if side < 0: hi = lim; order = names[::-1]
        else: lo = lim; order = names
        for nme in order:
            h = HOME[nme][0]; w = half * min(1, sq)
            if side < 0: x = min(h, hi - w); x = max(x, 0); hi = x - w
            else: x = max(h, lo + w); lo = x + w
            X[nme] = x; Z[nme] = min(1, sq)
        if side > 0:                                                                     # nobody goes through the wall
            ex = X['P'] + half * Z['P'] - (W - 6)
            if ex > 0: X['P'] -= ex; X['M'] = min(X['M'], X['P'] - half * (Z['P'] + Z['M']) + 6)
        else:
            ex = 6 - (X['Q'] - half * Z['Q'])
            if ex > 0: X['Q'] += ex; X['T'] = max(X['T'], X['Q'] + half * (Z['Q'] + Z['T']) - 6)
    enter = ease((t - 17.6) / 2.2); X['L'] = 1420 + (HOME['L'][0] - 1420) * enter; Z['L'] = 1.
    if t > 17.6 and r > 0:
        if r < 230: cv2.line(im, (int(X['L'] + 52), 500), (int(cx + (X['L'] - HOME['L'][0])), int(cy + ry)), (250, 250, 250), 2, cv2.LINE_AA)
        b = L[f'b{k}']; w, h = max(2, int(1000 * rx / 490)), max(2, int(1110 * ry / 532)); over(im, cv2.resize(b, (w, h), interpolation=cv2.INTER_AREA if w < 1000 else cv2.INTER_LINEAR), cx + (X['L'] - HOME['L'][0]) - w / 2, cy - h * 540 / 1110)
    say = None
    for i, (a, w_, tx) in enumerate(SAY):
        nx = SAY[i + 1][0] if i + 1 < len(SAY) else 170.
        if a <= t < min(nx - .08, a + max(2.3, 1.2 + .075 * len(tx))): say = (i, w_, t - a)
    for nme in 'QTMPL':
        if nme == 'L' and t < 17.6: continue
        sp = big[nme]; w = int(256 * Z[nme]); sp = sp if w == 256 else cv2.resize(sp, (w, 256), interpolation=cv2.INTER_NEAREST); y = 1.5 * math.sin(t * 11 + ord(nme)) * v
        if nme == 'L' and enter < 1: y -= abs(math.sin(t * 9)) * 13
        if say and say[1] == nme and say[2] < .45: y -= 13 * math.sin(say[2] / .45 * math.pi)
        if nme == 'M' and 9 < t < 17: X['M'] = HOME['M'][0] + 16 * ease((t - 9) / 1) * (1 - ease((t - 15.4) / .6))
        q = im[FOOT - 8:FOOT + 8, max(0, int(X[nme] - 78 * Z[nme])):int(X[nme] + 78 * Z[nme])]; q.size and q.__setitem__(slice(None), cv2.convertScaleAbs(q, alpha=.68)); over(im, sp, X[nme] - w / 2, FOOT - 256 + y)
    if PIG < t < 172:
        u = t - PIG; go = 250.; tgt = 214. if t < POP + 6 else 214 + (t - POP - 6) * 70; x = -190 + min(1, u / 9.) * (tgt + 190) if t < POP + 6 else tgt; walk = u < 9 or t > POP + 6; pk = abs(t - (POP - .12)) < .12 or abs(t - (POP - 1.05)) < .1; st = int(t * 6) % 2; over(im, pigeon((1 if st else -1) if walk else 0, st if walk else 0, pk), x, 594)
    if t >= POP:
        u = t - POP
        if u < .07: im[:] = 255
        elif u < .3: im = cv2.addWeighted(im, 1 - (.3 - u) / .3, np.full_like(im, 255), (.3 - u) / .3, 0)
        if u < 2.6:
            for i, (a, b, z, w) in enumerate(SH): px, py = 672 + a * 260 + a * 900 * u, 300 + b * 160 + b * 760 * u + 900 * u * u; q = np.array([[px + z * math.cos(w * u * 3 + n * 2.2 + i) * (1, .6, .9)[n], py + z * math.sin(w * u * 3 + n * 2.2 + i)] for n in range(3)]); cv2.fillPoly(im, [np.int32(q * 8)], ((85, 31, 224), (116, 75, 255), (62, 15, 165))[i % 3], cv2.LINE_AA, 3)
        if u > .4: f = min(1, (u - .4) / 4.6); a = math.sin(u * 2.6) * (1 - f); M = cv2.getRotationMatrix2D((75, 45), a * 38, 1); over(im, cv2.warpAffine(L['scrap'], M, (150, 90)), 1000 + 90 * a, 180 + (606 - 180) * f)
        if u < .8: j = int(9 * math.sin(u * 60) * (1 - u / .8)); im = np.roll(im, j, 0)
    if say: i, w_, a = say; over(im, L[f's{i}'], 0, 636, min(1, a / .15)); x = X[w_]; cv2.fillPoly(im, [np.array([[x - 11, 640], [x + 11, 640], [x, 626]], np.int32)], rgb('#ffb02e'), cv2.LINE_AA)
    return im
if __name__ == '__main__':
    OUT = sys.argv[1]; AT = [float(a) for a in sys.argv[2:]]
    if AT: t0 = time.time(); F = [frame(a) for a in AT]; print(round((time.time() - t0) / len(AT) * 1000), 'ms a frame'); F += [F[0] * 0] * (len(F) % 2); cv2.imwrite(OUT, cv2.vconcat([cv2.hconcat(F[i:i + 2]) for i in range(0, len(F), 2)])); sys.exit()
    ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-maxrate', '3400k', '-bufsize', '6800k', '-g', '180', '-keyint_min', '180', '-sc_threshold', '0', '-bf', '2', '-pix_fmt', 'yuv420p', OUT + '.tmp.mp4'], stdin=subprocess.PIPE); t0 = time.time()
    for n in range(T * FPS):
        ff.stdin.write(frame(n / FPS).tobytes())
        if n % 1200 == 0: print(n, round(n / max(.01, time.time() - t0)), 'fps', flush=True)
    ff.stdin.close(); assert ff.wait() == 0; os.replace(OUT + '.tmp.mp4', OUT); print(OUT, os.path.getsize(OUT) // 1000000, 'MB', round(time.time() - t0), 's')
