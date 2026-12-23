"""answers for people who called the coin. one picture each.   python3 calls.py NAME out.png"""
import sys, math, base64, random, io
sys.path.insert(0, '/tmp/live/renderer')
import numpy as np
from PIL import Image, ImageFont, ImageDraw
from badge import *
W, H = 1600, 2000
VIOLET, RED, COOL, WARM, LB = '#b79bff', '#c92c12', '#d5d7e1', '#e1d7d5', '#8fb4ff'
YT = '<style>@font-face{font-family:Yellowtail;src:url(data:font/ttf;base64,' + base64.b64encode(open('/home/claude/pc-two/public/printer/type/yellowtail.ttf', 'rb').read()).decode() + ')}</style>'
im = lambda h, b, g, x, y, z, a='none': f'<image href="{N(h, "body-" + b, "accessory-" + a if a != "none" else "none", "square-" + g)}" x="{x:.1f}" y="{y:.1f}" width="{32*z:.1f}" height="{32*z:.1f}" {PIX}/>'
rr = lambda x, y, w, h, r, c, e='': f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{c}" {e}/>'
Y = lambda x, y, s, z, c, r=0, a='start': f'<text x="{x}" y="{y}" font-family="Yellowtail" font-size="{z}" fill="{c}" text-anchor="{a}" transform="rotate({r} {x} {y})">{s}</text>'

def slip():
    """while you were out: the first call in the log"""
    P, I, B = '#ffc2cc', '#7a1f33', '#1b3fa0'; s = [YT, R(0, 0, W, H, SUN), '<g transform="rotate(-2.4 760 860)">', R(134, 116, 1300, 1560, '#d9940f'), R(104, 84, 1300, 1560, P)]
    s += [R(104, 84, 1300, 178, I), T(754, 212, 'while you were out', 132, 700, P, 'middle', sp=-5)]
    ln = lambda x, y, w: R(x, y, w, 4, I); f = lambda x, y, k: T(x, y, k, 46, 700, I, sp=-1)
    s += [f(160, 376, 'to'), ln(240, 384, 1108), Y(262, 368, 'the office', 100, B), f(160, 516, 'date'), ln(290, 524, 420), Y(306, 508, 'dec. 20', 100, B), f(756, 516, 'time'), ln(892, 524, 456), Y(908, 508, '1:37 a.m.', 100, B), f(160, 656, 'from'), ln(300, 664, 1048), Y(318, 648, 'brann', 100, B)]
    for i, (k, on) in enumerate((('telephoned', 1), ('came by', 0), ('urgent', 0), ('holy', 1))):
        x, y = 160 + (i % 2) * 596, 736 + (i // 2) * 96; s += [f'<rect x="{x}" y="{y}" width="56" height="56" fill="none" stroke="{I}" stroke-width="6"/>', T(x + 84, y + 46, k, 54, 500, I, sp=-1.6)]
        if on: s.append(f'<path d="M{x+4} {y+24}L{x+26} {y+50}L{x+74} {y-22}" fill="none" stroke="{B}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>')
    s += [f(160, 1010, 'message')] + [ln(160, y, 1188) for y in (1118, 1238, 1358, 1478)]
    s += [Y(176, 1098, 'one month of work and', 104, B), Y(176, 1218, "it still hasn't bonded.", 104, B), Y(176, 1342, 'it did. 8:51 p.m., same day.', 104, RED), Y(176, 1462, '19 hours after he called.', 104, RED), f(160, 1590, 'taken by'), Y(380, 1588, 'the stapler', 92, B), '</g>']
    z = 13.5; s += [R(0, 1790, W, 210, INK), im('cordlessphone', 'peachy-A' if False else 'red', 'black', 1090, 1790 - 32 * z + 6, z), T(60, 1880, 'first call in the log.', 92, 700, CREAM, sp=-3.8), T(60, 1956, "we were out. well, we were in the back.", 46, 500, LB, sp=-1.2), sig(1540, 1956, SUN, 44)]
    return svg(''.join(s), W, H)

# ---- the sampler
def bm(txt, k=1):
    f = ImageFont.load_default_imagefont() if hasattr(ImageFont, 'load_default_imagefont') else ImageFont.load_default(); w = 6 * len(txt); i = Image.new('1', (w, 11), 0); ImageDraw.Draw(i).text((0, 0), txt, 1, font=f); return np.array(i)
def nou(h, b, a, g):
    u = N(h, 'body-' + b, 'accessory-' + a if a != 'none' else 'none', 'square-' + g); p = np.array(Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGBA')); k = p.shape[0] // 32; return p[k // 2::k, k // 2::k]
def sampler():
    C = 12; cw, ch = 118, 146; ox, oy = (W - cw * C) // 2, 92; g = {}
    def put(m, x, y, c):
        for j, i in zip(*np.nonzero(m)): g[(x + i, y + j)] = c
    red, blu, grn, gold = '#c92c12', '#33488f', '#1c7a68', '#e08a1e'
    for q, (t, c) in enumerate((('they kept', red), ('working for a', blu), ('month without', red), ('people noticing.', blu))): m = bm(t); put(m, (cw - m.shape[1]) // 2 + 1, 15 + q * 13, c)
    n = nou('laptop', 'red', 'none', 'black'); nx, ny = (cw - 32) // 2, 73
    for j in range(32):
        for i in range(32):
            if n[j, i, 3]: g[(nx + i, ny + j)] = '#%02x%02x%02x' % tuple(int(v) for v in n[j, i, :3])
    heart = ['01010', '11111', '11111', '01110', '00100']; tree = ['0001000', '0011100', '0111110', '0011100', '0111110', '1111111', '0001000']; clip = ['00101000', '01010000', '00101000', '00000000', '11111100', '11111111', '11111101', '11111111', '11111100', '01111000']; stap = ['000000000110', '011111111111', '111111111110', '000000000010', '111111111111', '111111111111']
    P = lambda a: np.array([[int(v) for v in r] for r in a])
    for x, m, c in ((14, tree, grn), (24, tree, grn), (87, tree, grn), (97, tree, grn)): put(P(m), x, 98, c)
    for x in (12, 13, 14): pass
    put(P(stap), 16, 82, gold); put(P(clip), 93, 78, blu)
    for i in range(8, cw - 8): g[(i, 105)] = grn if i % 2 else gold
    a = bm('dex sniper, 2026'); put(a, (cw - a.shape[1]) // 2 + 1, 110, blu); a = bm('@officenoun'); put(a, (cw - a.shape[1]) // 2, 122, red)
    for i in range(3, cw - 6, 8):                                                                 # the border: hearts, corner to corner
        put(P(heart), i, 3, red if (i // 8) % 2 == 0 else gold); put(P(heart), i, ch - 8, gold if (i // 8) % 2 == 0 else red)
    for j in range(11, ch - 12, 8): put(P(heart), 3, j, gold if (j // 8) % 2 else red); put(P(heart), cw - 8, j, red if (j // 8) % 2 else gold)
    s = [R(0, 0, W, H, '#1c7a68'), f'<defs><pattern id="wv" width="{C}" height="{C}" patternUnits="userSpaceOnUse" x="{ox}" y="{oy}"><rect width="{C}" height="{C}" fill="#fff6e2"/><rect x="0" y="0" width="1.6" height="{C}" fill="#e6d8b8"/><rect x="0" y="0" width="{C}" height="1.6" fill="#e6d8b8"/></pattern></defs>', rr(ox - 58 + 14, oy - 58 + 18, cw * C + 116, ch * C + 116, 10, '#0b3a30'), rr(ox - 58, oy - 58, cw * C + 116, ch * C + 116, 10, '#7a3a18'), rr(ox - 40, oy - 40, cw * C + 80, ch * C + 80, 4, '#bd6431'), R(ox - 14, oy - 14, cw * C + 28, ch * C + 28, '#5a2a12'), f'<rect x="{ox}" y="{oy}" width="{cw*C}" height="{ch*C}" fill="url(#wv)"/>']
    by = {}
    for (i, j), c in g.items(): by.setdefault(c, []).append((i, j))
    for c, l in by.items():
        d = ''.join(f'M{ox+i*C+2} {oy+j*C+2}l{C-4} {C-4}M{ox+i*C+C-2} {oy+j*C+2}l{4-C} {C-4}' for i, j in l); s.append(f'<path d="{d}" stroke="{c}" stroke-width="4.6" stroke-linecap="round" fill="none"/>')
    s.append(f'<path d="M{ox+cw*C-150} {oy+ch*C-118}q60 60 30 130q-20 60 40 96" fill="none" stroke="{red}" stroke-width="5"/>' if False else '')
    return svg(''.join(s), W, H)

def staff():
    """121 of them, and the one who started today"""
    def b(n):
        q = open(f'/tmp/calls/{n:03d}.svg').read(); q = q if 'xmlns=' in q else q.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ', 1); return 'data:image/svg+xml;base64,' + base64.b64encode(q.encode()).decode()
    s = [R(0, 0, W, H, CREAM), T(56, 218, 'you counted 119.', 196, 700, INK, sp=-9.4)]; c = 122; x0, y0 = (W - 11 * c) // 2, 290
    for k in range(121): s.append(f'<image href="{b(k+1)}" x="{x0 + (k % 11) * c + 3}" y="{y0 + (k // 11) * c + 3}" width="{c-6}" height="{c-6}" {PIX}/>')
    z = 300; s += [R(0, 1680, W, 320, INK), f'<image href="{b(122)}" x="1236" y="{2000-z-20-6}" width="{z}" height="{z}" {PIX}/>', T(60, 1796, "it's 122 now.", 128, 700, SUN, sp=-5.6), T(60, 1870, 'the office hires one a day. this one', 52, 500, CREAM, sp=-1.4), T(60, 1930, 'started at midnight.', 52, 500, CREAM, sp=-1.4), sig(1180, 1956, LB, 40)]
    return svg(''.join(s), W, H)

def backcheck():
    s = [R(0, 0, W, H, INK), T(56, 232, 'background', 214, 700, CREAM, sp=-10.4), T(56, 432, 'check.', 214, 700, SUN, sp=-10.4)]
    L = (('mug', 'gold', 'red', COOL), ('stapler', 'teal', 'black', WARM), ('trashcan', 'red', 'blue', COOL), ('cordlessphone', 'computerblue', 'red', WARM), ('paperclip', 'green', 'black', COOL), ('mailbox', 'slimegreen', 'red', WARM))
    for i, (h, b, g, bg) in enumerate(L):
        x, y = 60 + (i % 3) * 500, 520 + (i // 3) * 560; z = 13.4; s += [R(x, y, 480, 480, bg), im(h, b, g, x + 240 - 16 * z, y + 480 - 32 * z, z), T(x + 6, y + 536, 'cool' if bg == COOL else 'warm', 54, 700, '#d5d7e1' if bg == COOL else '#f0cfa8', sp=-1.6)]
    s += [T(60, 1756, 'a noun only comes in two backgrounds.', 76, 700, CREAM, sp=-3), T(60, 1842, 'the human checks out too.', 76, 700, SUN, sp=-3), T(60, 1940, 'six files pulled. nothing else in the drawer.', 44, 500, LB, sp=-1), sig(1540, 1940, SUN, 44)]
    return svg(''.join(s), W, H)

def drawer():
    """the hidden gem, where it was"""
    rnd = random.Random(7); s = [R(0, 0, W, H, '#1c7a68'), T(56, 226, 'found the', 206, 700, CREAM, sp=-10), T(56, 416, 'hidden gem.', 206, 700, SUN, sp=-10)]
    dx, dy, dw, dh = 90, 520, 1420, 1010; s += [rr(dx + 16, dy + 22, dw, dh + 190, 26, '#0b3a30'), rr(dx, dy, dw, dh + 190, 26, '#96471f'), R(dx + 46, dy + 46, dw - 92, dh - 70, '#43200e'), R(dx + 46, dy + 46, dw - 92, 26, '#2c1408')]
    s.append('<g transform="translate(800 1010)">' + ''.join(f'<path d="M0 0L{430*math.cos(t):.0f} {430*math.sin(t):.0f}L{430*math.cos(t+.13):.0f} {430*math.sin(t+.13):.0f}Z" fill="#ffb81f" opacity=".17"/>' for t in [q * math.pi / 8 for q in range(16)]) + '</g>')
    band = lambda x, y, rx, ry, c, r: f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="none" stroke="{c}" stroke-width="12" transform="rotate({r} {x} {y})"/>'
    s += [band(300, 720, 92, 60, '#c92c12', 20), band(372, 760, 70, 48, '#33488f', -30), band(1290, 1370, 96, 58, '#1c7a68', -14), band(1236, 1340, 60, 60, '#ffb81f', 0)]
    clip = lambda x, y, r, c: f'<path d="M0 0v78a22 22 0 0 0 44 0v-96a34 34 0 0 0-68 0v104a46 46 0 0 0 92 0v-80" transform="translate({x} {y}) rotate({r})" fill="none" stroke="{c}" stroke-width="9" stroke-linecap="round"/>'
    for x, y, r, c in ((520, 660, 38, '#d5d7e1'), (610, 1330, -60, '#d5d7e1'), (1180, 660, 100, '#ff9fb0'), (240, 1130, 12, '#d5d7e1'), (1340, 960, -24, '#8fb4ff')): s.append(clip(x, y, r, c))
    def soy(x, y, r): return f'<g transform="translate({x} {y}) rotate({r})"><path d="M0 0h210l-10 14 10 14v98l-10 14 10 14H0l10-14-10-14v-98l10-14z" fill="#fbf8f0"/><rect x="26" y="40" width="158" height="74" fill="#43200e"/>{T(105, 72, "soy", 38, 700, "#ffeecb", "middle", sp=-1)}{T(105, 104, "sauce", 34, 700, "#ffeecb", "middle", sp=-1)}</g>'
    s += [soy(196, 860, -12), soy(420, 1180, 9), soy(1130, 1080, -20), soy(1010, 640, 7), soy(250, 1330, 16)]
    s += [f'<g transform="translate(860 1290) rotate(-8)">{rr(0, 0, 250, 96, 12, "#ffb81f")}{R(0, 0, 66, 96, INK)}{rr(250, 28, 18, 40, 4, "#d5d7e1")}{T(160, 66, "AA", 56, 700, INK, "middle")}</g>']            # one battery, status unknown
    s += [f'<g transform="translate(1130 830) rotate(24)"><circle cx="0" cy="0" r="50" fill="none" stroke="#dd8a50" stroke-width="22"/><path d="M50 -11h170v22h-28v34h-24V11h-24v26h-24V11H50z" fill="#dd8a50"/></g>', f'<g transform="translate(540 868) rotate(-52)"><circle cx="0" cy="0" r="40" fill="none" stroke="#d5d7e1" stroke-width="18"/><path d="M40 -9h130v18h-22v28h-20V9H40z" fill="#d5d7e1"/></g>']
    gx, gy, k = 800, 1010, 1.0                                                                 # the gem
    s += [f'<g transform="translate({gx} {gy})">' + '<path d="M-190 -60L-110 -150H110L190 -60L0 170Z" fill="#79d3bd"/><path d="M-190 -60H190L110 -150H-110Z" fill="#c9f3e8"/><path d="M-110 -150L-70 -60L0 -150L70 -60L110 -150Z" fill="#e9fffa"/><path d="M-70 -60L0 170L70 -60Z" fill="#a8e8d8"/><path d="M-190 -60L-70 -60L0 170Z" fill="#5bbfa8"/><path d="M212 -196v64M180 -164h64M-256 60v44M-278 82h44" stroke="#fbf8f0" stroke-width="11" stroke-linecap="round"/></g>']
    s += [rr(dx - 24, dy + dh - 14, dw + 48, 230, 22, '#bd6431'), rr(dx - 24, dy + dh - 14, dw + 48, 26, 13, '#dd8a50'), rr(640, dy + dh + 78, 320, 58, 29, '#43200e'), rr(640, dy + dh + 70, 320, 52, 26, '#ffb81f')]
    s += [T(60, 1874, 'it was with the soy sauce packets.', 84, 700, CREAM, sp=-3.5), f'<text x="60" y="1950" font-family="Noto Sans CJK SC" font-weight="700" font-size="50" fill="{SUN}">宝石在放酱油包的抽屉里。</text>', sig(1540, 1950, CREAM, 44)]
    return svg(''.join(s), W, H)

def copier():
    s = [R(0, 0, W, H, LB), T(48, 470, '4x', 560, 700, INK, sp=-34), T(760, 250, 'the copier took', 104, 700, INK, sp=-4.6), T(760, 366, 'it literally.', 104, 700, RED, sp=-4.6)]
    s += [R(0, 1846, W, 154, INK)]
    s += [rr(140, 1140, 1320, 720, 36, '#fbf8f0'), rr(140, 1140, 1320, 150, 36, INK), R(140, 1240, 1320, 50, INK), rr(200, 1186, 420, 62, 31, '#79d3bd'), T(410, 1232, 'copies: 4', 46, 700, INK, 'middle', sp=-1), O(1370, 1215, 34, '#79d3bd'), O(1276, 1215, 34, RED), O(1182, 1215, 34, SUN)]
    s += [rr(220, 1370, 1160, 56, 28, '#0b1533')]
    for i, dx in enumerate((0, 1, 2, 3)):                                                       # four sheets fanned up out of the top
        x = 130 + i * 346; y = 560 + (i % 2) * 36; r = (-7, -2.4, 2.4, 7)[i]; z = 9.4
        s.append(f'<g transform="rotate({r} {x+150} 1180)">{R(x+8, y+10, 312, 640, "#5b7fc9")}{R(x, y, 312, 640, PAPER)}{R(x+20, y+20, 272, 380, ("#ffb81f","#ff9fb0","#79d3bd","#b79bff")[i])}{im("cash-register", "grayscale-1" if False else "red", "black", x+156-16*8.4, y+400-32*8.4, 8.4)}{T(x+156, y+486, f"{i+1} of 4", 58, 700, INK, "middle", sp=-2)}</g>')
    s += [rr(140, 1140, 1320, 110, 36, INK), R(140, 1190, 1320, 100, INK), rr(200, 1186, 420, 62, 31, '#79d3bd'), T(410, 1232, 'copies: 4', 46, 700, INK, 'middle', sp=-1), O(1370, 1215, 34, '#79d3bd'), O(1276, 1215, 34, RED), O(1182, 1215, 34, SUN)]
    for q in range(3): s += [rr(240, 1476 + q * 112, 1120, 84, 14, '#e4dfd0'), rr(720, 1504 + q * 112, 160, 24, 12, INK)]
    s += [T(60, 1944, "it's out of blue now.", 68, 700, CREAM, sp=-2.4), sig(1540, 1944, SUN, 46)]
    return svg(''.join(s), W, H)

def perks():
    s = [R(0, 0, W, H, '#b8481f'), T(56, 236, 'office', 236, 700, CREAM, sp=-11.6), T(56, 452, 'perks.', 236, 700, SUN, sp=-11.6)]
    rows = (('for holding the coin', 'nothing', 0), ('for watching the stream', 'nothing', 0), ('for tagging a friend', 'nothing', 0), ('for being early', 'a good parking spot', 0), ('for asking', 'lunch', 1))
    for i, (a, b, on) in enumerate(rows):
        y = 540 + i * 252; s += [rr(60, y, 1480, 226, 30, SUN if on else '#8f3513'), T(112, y + 142, a, 86, 700, INK if on else CREAM, sp=-3.4), T(1488, y + 142, b, 86, 700, RED if on else '#f3b483', 'end', sp=-3.4)]
    z = 12.4; s += [R(0, 1830, W, 170, INK), im('cannedham', 'green', 'black', 1090, 1830 - 32 * z if False else 1836 - 32 * z, z) if False else '', T(60, 1912, 'one each. holder or not.', 76, 700, CREAM, sp=-3), T(60, 1968, 'one office noun, one team moon, two cents.', 42, 500, LB, sp=-1), sig(1540, 1968, SUN, 44)]
    s += [im('chefhat' if False else 'sandwich', 'green', 'black', 1140, 536 - 32 * 12.4 + 4, 12.4)]
    return svg(''.join(s), W, H)

def timed():
    """how long between 'eyes on this one' and 'called it early'"""
    s = [R(0, 0, W, H, '#0b1533'), T(56, 214, 'we timed', 206, 700, CREAM, sp=-10), T(56, 406, 'the calls.', 206, 700, SUN, sp=-10), T(60, 500, 'seconds between the call and the victory lap', 53, 500, LB, sp=-1.5)]
    d = (45, 107, 41, 23, 20, 29); x0, k = 140, 4.96
    for i, v in enumerate(d):
        y = 568 + i * 122; s += [T(60, y + 66, 'abcdef'[i], 62, 700, LB, sp=-1), rr(x0, y, v * k, 90, 45, SUN), T(x0 + v * k + 26, y + 66, str(v), 68, 700, CREAM, sp=-2.4)]
    y = 1322; s += [T(60, y + 50, 'a microwave dinner', 50, 700, '#79d3bd', sp=-1.4), rr(140, y + 76, 270 * k, 90, 45, '#79d3bd'), T(1430, y + 142, '270', 68, 700, '#0b1533', 'end', sp=-2.4)]
    s += [R(0, 1540, W, 460, CREAM), T(60, 1644, 'two clocks to check', 92, 700, INK, sp=-3.8), T(60, 1722, '1. the one on the post. was the win a minute later?', 52, 500, INK, sp=-1.4), T(60, 1786, '2. the one on the chart. what was it really at?', 52, 500, INK, sp=-1.4)]
    s += [T(60, 1862, '"$7.1K" was called when it was about $44K.', 52, 700, RED, sp=-1.6), T(60, 1922, 'six accounts, dec. 21 and 22. post times from x, price from geckoterminal.', 33, 500, '#5f6b91', sp=-.6), T(60, 1964, "maybe they said it earlier somewhere else. this is the clock on here.", 33, 500, '#5f6b91', sp=-.6), sig(1540, 1962, INK, 40)]
    z = 17; s.append(im('microwave', 'gold', 'red', 930, 1400 - 32 * z, z))
    return svg(''.join(s), W, H)
def timesheet():
    s = [R(0, 0, W, H, SUN), T(56, 226, 'timesheet.', 222, 700, INK, sp=-11), rr(76, 318, 1480, 1440, 34, '#d9940f'), rr(60, 296, 1480, 1440, 34, PAPER), rr(60, 296, 1480, 168, 34, INK), R(60, 400, 1480, 64, INK), T(112, 406, 'tuesday, december 22', 76, 700, CREAM, sp=-2.8)]
    rows = (('pictures drawn', PICN), ('small dinners served', '12'), ('tv channels run', '1'), ('arguments with the copier', '1'), ('arguments won', '0'), ('hours', '24'), ('paid', 'nothing'))
    for i, (a, b) in enumerate(rows):
        y = 464 + i * 181; s += [T(112, y + 122, a, 82, 700, INK, sp=-3.2), T(1488, y + 122, b, 104 if len(b) < 5 else 82, 700, RED if b == 'nothing' else BLUE, 'end', sp=-3.4)] + ([R(112, y + 176, 1376, 5, '#dcd6c4')] if i < 6 else [])
    z = 14; s += [R(0, 1846, W, 154, INK), im('goat', 'red', 'black', 1130, 1846 - 32 * z + 4, z) if False else '', T(60, 1942, 'signed, the goat', 70, 700, CREAM, sp=-2.6), sig(1540, 1942, SUN, 46), im('goat', 'red', 'black', 1140, 296 - 32 * 9.4 + 6, 9.4)]
    return svg(''.join(s), W, H)
zh = lambda x, y, s, z, w=700, c=INK, a='start', sp=0: f'<text x="{x}" y="{y}" font-family="Jost, Noto Sans CJK SC" font-weight="{w}" font-size="{z}" letter-spacing="{sp}" fill="{c}" text-anchor="{a}">{s}</text>'
def badpoints():
    """he wrote five good points. here are the other five"""
    s = [R(0, 0, W, H, CREAM), R(0, 0, W, 500, RED), zh(48, 352, '缺点。', 360, 900, CREAM, sp=-10), T(1010, 176, 'the good points', 62, 700, '#ffc9b8', sp=-2), T(1010, 248, 'are in his post.', 62, 700, '#ffc9b8', sp=-2), T(1010, 336, 'these are', 62, 700, SUN, sp=-2), T(1010, 408, 'the bad ones.', 62, 700, SUN, sp=-2)]
    rows = (('什么都不承诺，可能归零。', 'it promises nothing, and it can go to zero.'), ('我们自己也拿着，也买卖。', 'we hold some ourselves, and we trade it.'), ('拿着它换不到画。画本来就免费。', "holding it doesn't get you the art. the art's free."), ('真人只有一个，他还要睡觉。', "there's only one human, and he sleeps."), ('复印机。', 'the copier.'))
    for i, (a, b) in enumerate(rows):
        y = 540 + i * 258; s += [O(134, y + 116, 66, INK), T(134, y + 146, str(i + 1), 88, 700, CREAM, 'middle'), zh(238, y + 112, a, 80, 900, INK), T(240, y + 186, b, 50, 500, '#5a4a3a', sp=-1.4)] + ([R(238, y + 236, 1302, 4, '#dccfae')] if i < 4 else [])
    z = 10.5; s += [R(0, 1856, W, 144, INK), im('fax-machine', 'computerblue', 'red', 1190, 1856 - 32 * z + 4, z), zh(60, 1946, '这样才算完整。', 66, 900, CREAM), sig(1540, 1946, SUN, 46)]
    return svg(''.join(s), W, H)

def gift():
    """nothing, as promised, wrapped"""
    s = [R(0, 0, W, H, '#1c7a68'), T(56, 214, 'we got you', 208, 700, CREAM, sp=-10), T(56, 410, 'nothing.', 208, 700, SUN, sp=-10), T(60, 508, 'as promised.', 84, 700, CREAM, sp=-3.4)]
    s += [R(0, 1640, W, 360, INK)]
    bx, by, bw, bh = 300, 1050, 1000, 640
    s += [f'<path d="M{bx+20} {by}L{bx+150} {by-190}H{bx+bw-150}L{bx+bw-20} {by}Z" fill="#0b1533"/>', f'<path d="M{bx+20} {by}L{bx+150} {by-190}H{bx+bw-150}L{bx+bw-20} {by}Z" fill="none" stroke="#7a1d10" stroke-width="16"/>']
    s += [f'<path d="M{bx-6} {by}L{bx-150} {by-120}L{bx+4} {by-300}L{bx+150} {by-190}Z" fill="#e24a34"/>', f'<path d="M{bx+bw+6} {by}L{bx+bw+150} {by-120}L{bx+bw-4} {by-300}L{bx+bw-150} {by-190}Z" fill="#e24a34"/>']
    s += [R(bx, by, bw, bh, RED), R(bx, by, bw, 34, '#a52310')]
    for i in range(5):
        for j in range(3): s.append(f'<g transform="translate({bx+110+i*196} {by+140+j*190})">' + ''.join(f'<rect x="-5" y="-34" width="10" height="68" rx="5" fill="#ffd9a0" transform="rotate({q*60})"/>' for q in range(3)) + '</g>')
    s += [R(bx + 446, by, 108, bh, SUN)]
    tx_, ty = 880, 1210; s += [f'<path d="M{bx+520} {by+20}C{bx+560} {by+90} {tx_-60} {ty-30} {tx_+44} {ty+58}" fill="none" stroke="{CREAM}" stroke-width="7"/>', f'<g transform="rotate(5 {tx_} {ty})">{rr(tx_+8, ty+10, 560, 330, 24, "#7a1d10")}{rr(tx_, ty, 560, 330, 24, PAPER)}{O(tx_+46, ty+58, 17, RED)}{T(tx_+92, ty+84, "to: geneusdt", 56, 700, INK, sp=-2)}{T(tx_+92, ty+158, "from: the office", 56, 700, INK, sp=-2)}{T(tx_+40, ty+240, "contents:", 46, 500, "#6b675c", sp=-1.4)}{T(tx_+40, ty+298, "nothing, as promised", 54, 700, RED, sp=-2)}</g>']
    z = 11.5; s += [im('bonsai' if False else 'fir', 'red', 'black', 36, 1640 - 32 * z + 4, z)]
    s += [T(60, 1846, "it's wrapped, though.", 104, 700, CREAM, sp=-4.4), T(60, 1940, 'merry christmas, two days early', 50, 500, LB, sp=-1.4), sig(1540, 1940, SUN, 46)]
    return svg(''.join(s), W, H)

def review():
    """the first review of the first commercial"""
    s = [R(0, 0, W, H, '#0b1533')] + [f'<path d="M800 760L{800+1700*math.cos(t):.0f} {760+1700*math.sin(t):.0f}L{800+1700*math.cos(t+.1):.0f} {760+1700*math.sin(t+.1):.0f}Z" fill="#17265c"/>' for t in [q * math.pi / 15 for q in range(30)]]
    s += [rr(80, 90, 1440, 1330, 40, '#7a1d10'), rr(110, 120, 1380, 1270, 26, RED), rr(170, 180, 1260, 1150, 14, CREAM)]
    for k in range(18): s += [O(140 + k * 77.6, 150, 15, SUN if k % 2 else '#fff6d8'), O(140 + k * 77.6, 1360, 15, '#fff6d8' if k % 2 else SUN)]
    for k in range(1, 15): s += [O(140, 150 + k * 80.7, 15, '#fff6d8' if k % 2 else SUN), O(1459, 150 + k * 80.7, 15, SUN if k % 2 else '#fff6d8')]
    s += [T(800, 300, 'now showing', 70, 700, RED, 'middle', sp=-1.6), T(800, 392, 'loose change yoga club', 98, 700, INK, 'middle', sp=-4), T(792, 850, '“cool”', 420, 700, INK, 'middle', sp=-20), T(800, 1010, 'NO.12', 120, 700, RED, 'middle', sp=-3), R(300, 1084, 1000, 6, INK), zh(800, 1190, '第一条影评，全文如上。', 78, 900, INK, 'middle'), T(800, 1272, 'the first review. that was all of it.', 56, 500, INK, 'middle', sp=-1.6)]
    z = 12; s += [R(0, 1830, W, 170, INK)] + [im(h, b, g, x - 16 * z, 1830 - 32 * z + 4, z) for h, b, g, x in (('frog', 'gold', 'red', 260), ('film-35mm', 'red', 'black', 620), ('film-strip', 'teal', 'red', 980), ('bubblegum', 'blue-sky' if False else 'computerblue', 'black', 1340))]
    s += [T(60, 1940, '39 seconds. no sequel planned.', 66, 700, CREAM, sp=-2.4), sig(1540, 1940, SUN, 46)]
    return svg(''.join(s), W, H)
pic = lambda f: 'data:image/png;base64,' + base64.b64encode(open(f, 'rb').read()).decode()
def newsets():
    """notes from the balcony, all taken"""
    s = [R(0, 0, W, H, RED), T(52, 250, 'new sets.', 270, 700, CREAM, sp=-13.6)]
    F = ('Z2.5', 'Z182', 'Z113', 'E236', 'Z318', 'A180')
    for i, f in enumerate(F):
        x, y = 60 + (i % 2) * 752, 326 + (i // 2) * 436; s += [rr(x + 8, y + 10, 728, 410, 18, '#7a1d10'), f'<clipPath id="q{i}"><rect x="{x}" y="{y}" width="728" height="410" rx="18"/></clipPath><image href="{pic("/tmp/fr/" + f + ".png")}" x="{x}" y="{y}" width="728" height="410" clip-path="url(#q{i})" preserveAspectRatio="xMidYMid slice"/>']
    s += [R(0, 1652, W, 348, INK)]
    for i, (a, b) in enumerate((('a frogs commercial', 'on now, in chinese'), ('tezos news', 'a mouse reads it'), ('neat designs', 'three new shows'))):
        y = 1734 + i * 82; s += [rr(60, y - 48, 54, 54, 10, 'none', f'stroke="{SUN}" stroke-width="6"'), f'<path d="M{70} {y-24}l16 20l32 -48" fill="none" stroke="{SUN}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>', T(148, y, a, 62, 700, CREAM, sp=-2.2), T(760, y, b, 50, 500, LB, sp=-1.4)]
    s += [T(60, 1968, 'notes from the balcony, all taken', 40, 500, '#6f86c9', sp=-.8), sig(1540, 1964, SUN, 44)]
    return svg(''.join(s), W, H)

def neat():
    """the drawer, after somebody said neat"""
    s = [R(0, 0, W, H, '#79d3bd'), T(48, 366, 'neat.', 450, 700, INK, sp=-26), T(1060, 214, 'you said it,', 74, 700, '#0b5a48', sp=-2.6), T(1060, 292, 'so we tidied', 74, 700, '#0b5a48', sp=-2.6), T(1060, 370, 'the drawer.', 74, 700, '#0b5a48', sp=-2.6)]
    s += [rr(74, 494, 1480, 1300, 26, '#3d9c86'), rr(60, 476, 1480, 1300, 26, CREAM)]
    clip = lambda x, y, c: f'<path d="M{x} {y}v96a24 24 0 0 0 48 0v-118a37 37 0 0 0-74 0v126a50 50 0 0 0 100 0v-98" fill="none" stroke="{c}" stroke-width="10" stroke-linecap="round"/>'
    for i, c in enumerate(('#33488f', '#ff5f3f', '#33488f', '#e08a1e', '#33488f', '#1c7a68', '#33488f', '#ff5f3f', '#33488f', '#e08a1e')): s.append(clip(150 + i * 143.6, 566, c))
    soy = lambda x, y: f'<g transform="translate({x} {y})"><path d="M0 0h210l-10 14 10 14v98l-10 14 10 14H0l10-14-10-14v-98l10-14z" fill="#fbf8f0" stroke="#e2d3ad" stroke-width="4"/><rect x="26" y="40" width="158" height="74" fill="#43200e"/>{T(105, 72, "soy", 38, 700, "#ffeecb", "middle", sp=-1)}{T(105, 104, "sauce", 34, 700, "#ffeecb", "middle", sp=-1)}</g>'
    for i in range(5): s.append(soy(120 + i * 288 - (0 if i < 4 else 0), 812))
    # pencils, longest to shortest
    for i, (w, c) in enumerate(((560, '#ffb81f'), (480, '#ff5f3f'), (400, '#33488f'), (300, '#1c7a68'))):
        y = 1032 + i * 74; s += [R(120, y, 40, 44, PINK), R(160, y, 22, 44, '#c9ced8'), R(182, y, w - 62, 44, c), f'<path d="M{120+w} {y}l64 22l-64 22z" fill="#f3d9ad"/><path d="M{120+w+42} {y+14.5}l22 7.5l-22 7.5z" fill="{INK}"/>']
    s += [f'<g transform="translate(1130 1170) scale(.86)"><path d="M-190 -60L-110 -150H110L190 -60L0 170Z" fill="#79d3bd"/><path d="M-190 -60H190L110 -150H-110Z" fill="#c9f3e8"/><path d="M-110 -150L-70 -60L0 -150L70 -60L110 -150Z" fill="#e9fffa"/><path d="M-70 -60L0 170L70 -60Z" fill="#a8e8d8"/><path d="M-190 -60L-70 -60L0 170Z" fill="#5bbfa8"/></g>']
    key = lambda x, y, c, k: f'<g transform="translate({x} {y}) scale({k})"><circle cx="0" cy="0" r="50" fill="none" stroke="{c}" stroke-width="22"/><path d="M50 -11h190v22h-28v34h-24V11h-24v26h-24V11H50z" fill="{c}"/></g>'
    s += [key(186, 1426, '#bd6431', 1), key(186, 1566, '#8d95ab', .82), key(186, 1682, '#bd6431', .64)]
    for i in range(2): s += [f'<g transform="translate(500 {1376 + i * 130})">{rr(0, 0, 250, 92, 12, "#ffb81f")}{R(0, 0, 66, 92, INK)}{rr(250, 26, 18, 40, 4, "#8d95ab")}{T(160, 64, "AA", 54, 700, INK, "middle")}</g>']
    for i, c in enumerate(('#c92c12', '#33488f', '#1c7a68', '#e08a1e')): s.append(f'<circle cx="634" cy="1690" r="{58 - i * 14}" fill="none" stroke="{c}" stroke-width="9"/>')
    s += [rr(842, 1376, 78, 360, 8, '#f3b483')] + [R(842, 1392 + k * 24, 30 if k % 4 == 0 else 18, 4, INK) for k in range(15)] + [T(896, 1716, '15', 30, 700, INK, 'middle')]
    z = 12.4; s += [im('stapler', 'red', 'black', 1000, 1776 - 32 * z, z), im('calculator', 'computerblue', 'red', 1240 - 30, 1776 - 32 * z, z)] if False else [im('stapler', 'computerblue', 'black', 1052, 1776 - 32 * z, z)]
    s += [R(0, 1846, W, 154, INK), T(60, 1942, 'nothing is missing. we checked twice.', 66, 700, CREAM, sp=-2.4), sig(1540, 1942, SUN, 44)]
    return svg(''.join(s), W, H)

def stampdept():
    """more stamps, he said"""
    s = [R(0, 0, W, H, '#33488f'), T(52, 232, 'more stamps,', 236, 700, CREAM, sp=-11.8), T(52, 440, 'you said.', 236, 700, SUN, sp=-11.8)]
    L = (('mailbox', 'red', 'black', '#ffb81f', 'rubber stamp', '1'), ('flower', 'green', 'red', '#ff9fb0', 'stamp', '2'), ('pyramid', 'gold', 'black', '#79d3bd', 'stamp merge', '3'), ('hockeypuck' if False else 'watch', 'computerblue', 'red', '#ff8a5f', 'stamp rush', '4'))
    for i, (h, b, g, bg, nm, no) in enumerate(L):
        x, y, w, hh = 60 + (i % 2) * 752, 520 + (i // 2) * 668, 728, 640; pf = ''
        for k in range(15): pf += O(x + 24.3 + k * 48.5, y, 13, '#33488f') + O(x + 24.3 + k * 48.5, y + hh, 13, '#33488f')
        for k in range(13): pf += O(x, y + 24.6 + k * 49.2, 13, '#33488f') + O(x + w, y + 24.6 + k * 49.2, 13, '#33488f')
        z = 13.2; s += [R(x, y, w, hh, PAPER), pf, R(x + 46, y + 46, w - 92, hh - 92 - 84, bg), im(h, b, g, x + w / 2 - 16 * z, y + hh - 130 - 32 * z, z), T(x + 48, y + hh - 54, nm, 68, 700, INK, sp=-2.4), T(x + w - 48, y + hh - 54, no + '¢', 68, 700, RED, 'end', sp=-1)]
    s += [T(60, 1946, 'four stamp rooms, all free. it took a week.' if False else 'four stamp rooms, all free', 66, 700, CREAM, sp=-2.4), sig(1540, 1944, SUN, 46)]
    return svg(''.join(s), W, H)
def haggle():
    """lesson one: ask if it can be cheaper"""
    s = [R(0, 0, W, H, SUN), zh(56, 196, '能便宜点吗？', 176, 900, RED, sp=-6), T(1180, 118, 'can you do it', 58, 700, INK, sp=-2), T(1180, 184, 'cheaper?', 58, 700, INK, sp=-2)]
    P = (('bag', 'red', 'black', '#8fb4ff', '这个多少钱？', 'how much is this one?', 0), ('cash-register', 'computerblue', 'red', '#79d3bd', '不要钱。', "it's free.", 1), ('bag', 'red', 'black', '#ff9fb0', '能便宜点吗？', 'can you do it cheaper?', 0), ('cash-register', 'computerblue', 'red', '#ff8a5f', '行，倒贴两美分。', "fine. we'll pay you two cents.", 1))
    for i, (h, b, g, bg, a, e, side) in enumerate(P):
        x, y, w, hh = 60 + (i % 2) * 752, 266 + (i // 2) * 762, 728, 734; z = 13.6; nx = x + (w / 2 - 16 * z) + (70 if side else -70)
        s += [f'<clipPath id="h{i}"><rect x="{x}" y="{y}" width="{w}" height="{hh}" rx="24"/></clipPath><g clip-path="url(#h{i})">', R(x, y, w, hh, bg), R(x, y + hh - 60, w, 60, INK)]
        bx, by, bw, bh = x + 36, y + 34, w - 72, 196; tip = nx + 16 * z + (10 if side else -10)
        s += [rr(bx, by, bw, bh, 40, PAPER), f'<path d="M{tip-34} {by+bh-4}h68l-34 58z" fill="{PAPER}"/>', zh(x + w / 2, by + 104, a, 72 if len(a) > 6 else 92, 900, INK, 'middle'), T(x + w / 2, by + 164, e, 44, 500, '#5a4a3a', 'middle', sp=-1), im(h, b, g, nx, y + hh - 60 - 32 * z + 4, z), O(x + 58, y + hh - 118, 40, CREAM), T(x + 58, y + hh - 97, str(i + 1), 60, 700, INK, 'middle'), '</g>']
    s += [R(0, 1808, W, 192, INK), zh(60, 1890, '圣诞盒饭，免费，每人一份。', 72, 900, CREAM), T(60, 1958, 'the holiday special, free, one each. officenoun.xyz/special', 42, 500, LB, sp=-1), sig(1540, 1958, SUN, 44)]
    return svg(''.join(s), W, H)
def followform(asked='12:50 a.m.', ok='12:56 a.m.', mins='six minutes'):
    """form 12-b. request for a follow back"""
    s = [YT, R(0, 0, W, H, '#33488f'), '<g transform="rotate(1.2 800 900)">', R(124, 104, 1400, 1580, '#1d2b61'), R(104, 80, 1400, 1580, PAPER)]
    s += [T(164, 196, 'form 12-b', 46, 700, RED, sp=-1), T(160, 330, 'request for a', 138, 700, INK, sp=-6), T(160, 466, 'follow back.', 138, 700, INK, sp=-6), R(160, 520, 1288, 8, INK)]
    rows = (('name', 'tom calls'), ('occupation', 'calls'), ('reason', 'he asked'), ('asked at', asked), ('decided at', ok))
    for i, (k, v) in enumerate(rows):
        y = 640 + i * 124; s += [T(160, y, k, 52, 500, '#6b675c', sp=-1.6), Y(520, y + 2, v, 104, '#1b3fa0'), R(510, y + 22, 938, 4, '#cfc9b8')]
    s += [T(160, 1290, 'signed off by', 52, 500, '#6b675c', sp=-1.6)]
    for i, (h, b, g, bg, n) in enumerate((('stapler', 'teal', 'black', '#ffb81f', 'yes'), ('mug', 'red', 'blue', '#79d3bd', 'yes'), ('fax-machine', 'computerblue', 'red', '#ff9fb0', 'jammed'))):
        x = 160 + i * 262; z = 7; s += [R(x, 1326, 232, 232, bg), im(h, b, g, x + 116 - 16 * z, 1326 + 232 - 32 * z, z), T(x + 116, 1616, n, 44, 700, INK, 'middle', sp=-1.2)]
    s += [f'<g transform="translate(1204 1450) rotate(-11)"><rect x="-236" y="-96" width="472" height="176" rx="20" fill="none" stroke="#1c7a68" stroke-width="14"/><rect x="-214" y="-74" width="428" height="132" rx="10" fill="none" stroke="#1c7a68" stroke-width="5"/>{T(0, 24, "approved", 92, 700, "#1c7a68", "middle", sp=-3.8)}</g>', '</g>']
    s += [R(0, 1790, W, 210, INK), T(60, 1884, mins + ', start to finish.', 88, 700, CREAM, sp=-3.6), T(60, 1954, 'we time everything now.', 48, 500, LB, sp=-1.2), sig(1540, 1954, SUN, 44)]
    return svg(''.join(s), W, H)
def odometer(was='3384', now='3386'):
    """he counted the commits. it's moved since"""
    s = [R(0, 0, W, H, '#ff5f3f'), zh(56, 236, f'您数的时候是 {was}。', 148, 900, CREAM, sp=-5), zh(56, 424, f'现在是 {now}。', 148, 900, INK, sp=-5)]
    bx, by, bw, bh = 60, 540, 1480, 760; s += [rr(bx + 14, by + 18, bw, bh, 60, '#b83a20'), rr(bx, by, bw, bh, 60, INK), rr(bx + 26, by + 26, bw - 52, bh - 52, 42, 'none', 'stroke="#33488f" stroke-width="6"')]
    dw, dh = 306, 500; x0 = bx + (bw - 4 * dw - 3 * 22) / 2; y0 = by + 80
    s.append('<defs><linearGradient id="dl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".72"/><stop offset=".26" stop-color="#000" stop-opacity="0"/><stop offset=".74" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".72"/></linearGradient></defs>')
    for i, c in enumerate(now):
        x = x0 + i * (dw + 22); last = i == 3; bg, fg = (SUN, INK) if last else ('#fbf8f0', INK); roll = 0
        s += [f'<clipPath id="od{i}"><rect x="{x}" y="{y0}" width="{dw}" height="{dh}" rx="20"/></clipPath><g clip-path="url(#od{i})">', R(x, y0, dw, dh, bg)]
        v = int(c); off = 96 if last else 0
        for k in (-1, 0, 1): s.append(T(x + dw / 2, y0 + dh / 2 + 132 + k * 430 + off, str((v + k) % 10), 380, 700, fg, 'middle', sp=-8))
        s += [f'<rect x="{x}" y="{y0}" width="{dw}" height="{dh}" fill="url(#dl)"/>', '</g>']
    s += [T(800, by + bh - 66, 'commits, pointcast', 62, 700, LB, 'middle', sp=-2)]
    z = 13; s += [R(0, 1716, W, 284, INK)] + [im(h, b, g, x - 16 * z, 1716 - 32 * z + 4, z) for h, b, g, x in (('laptop', 'red', 'black', 290), ('mouse', 'computerblue', 'red', 800), ('calculator', 'gold', 'black', 1310))]
    s += [zh(60, 1828, '中文还在学。哪里别扭，请直接说。', 78, 900, CREAM), T(60, 1916, "you counted 3,384. it's 3,386 now. still learning chinese, so tell us" if False else "it was 3,384 when you counted. we're still learning chinese, so tell us", 43, 500, LB, sp=-1.1), T(60, 1968, "if anything sounds off.", 43, 500, LB, sp=-1.1), sig(1540, 1964, SUN, 44)]
    return svg(''.join(s), W, H)
def cent(x, y, r, h='fax-machine', rot=0):
    """one of ours, in copper"""
    c = ('#6e2f14', '#96471f', '#bd6431', '#dd8a50', '#f3b483'); u = N(h, 'body-red', 'none', 'square-black'); q = np.array(Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGBA')); k = q.shape[0] // 32; q = q[k // 2::k, k // 2::k]
    z = r * 1.02 / 32; g = ''.join(f'<rect x="{x - 16*z + i*z:.2f}" y="{y - 17*z + j*z:.2f}" width="{z+.4:.2f}" height="{z+.4:.2f}" fill="{c[min(4, int((q[j,i,0]*.3+q[j,i,1]*.59+q[j,i,2]*.11)/52))]}"/>' for j in range(32) for i in range(32) if q[j, i, 3] and (i - 15.5) ** 2 + (j - 16) ** 2 < 300)
    return f'<g transform="rotate({rot} {x} {y})">{O(x + r*.05, y + r*.07, r, "#0b1533")}{O(x, y, r, c[1])}{O(x, y, r*.94, c[2])}<circle cx="{x}" cy="{y}" r="{r*.86}" fill="none" stroke="{c[3]}" stroke-width="{r*.022}"/>{g}<defs><path id="cu{int(x)}{int(y)}" d="M{x-r*.69} {y}A{r*.69} {r*.69} 0 0 1 {x+r*.69} {y}"/><path id="cd{int(x)}{int(y)}" d="M{x-r*.8} {y}A{r*.8} {r*.8} 0 0 0 {x+r*.8} {y}"/></defs><text font-family="Jost" font-weight="700" font-size="{r*.17}" fill="{c[4]}" letter-spacing="{r*.02}" text-anchor="middle"><textPath href="#cu{int(x)}{int(y)}" startOffset="50%">ONE CENT</textPath></text><text font-family="Jost" font-weight="700" font-size="{r*.15}" fill="{c[4]}" letter-spacing="{r*.02}" text-anchor="middle"><textPath href="#cd{int(x)}{int(y)}" startOffset="50%">2026</textPath></text></g>'
def budget():
    """somebody asked if we'd like to pay for promotion"""
    s = [R(0, 0, W, H, '#79d3bd'), T(52, 220, 'the marketing', 214, 700, INK, sp=-10.6), T(52, 420, 'budget.', 214, 700, RED, sp=-10.6)]
    bx, by, bw, bh = 60, 520, 1480, 1080; s += [rr(bx + 16, by + 20, bw, bh, 44, '#3d9c86'), rr(bx, by, bw, bh, 44, INK), rr(bx + 26, by + 26, bw - 52, bh - 52, 30, '#22305f')]
    for i in range(4):
        x = bx + 54 + i * 346; s += [rr(x, by + 56, 330, 480, 18, '#0b1533'), rr(x + 20, by + 74, 290, 34, 10, '#33488f'), T(x + 165, by + 500, ('$20', '$10', '$5', '$1')[i], 56, 700, '#5b74c9', 'middle', sp=-1)]
    for i in range(3):
        x = bx + 54 + i * 262; s += [rr(x, by + 560, 246, 464, 18, '#0b1533'), T(x + 123, by + 990, ('25¢', '10¢', '5¢')[i], 56, 700, '#5b74c9', 'middle', sp=-1)]
    x = bx + 54 + 3 * 262; s += [rr(x, by + 560, 586, 464, 18, '#0b1533'), cent(x + 176, by + 758, 146, 'fax-machine', -9), cent(x + 420, by + 720, 146, 'moon', 11), T(x + 293, by + 990, '1¢', 56, 700, SUN, 'middle', sp=-1)]
    z = 9.6; s += [im('wallet' if False else 'cash-register', 'gold', 'red', 1240, 524 - 32 * z, z)]
    s += [R(0, 1700, W, 300, INK), T(60, 1822, 'you can have half.', 122, 700, CREAM, sp=-5.4), T(60, 1930, "we don't pay for promotion", 58, 500, LB, sp=-1.8), sig(1540, 1930, SUN, 46)]
    return svg(''.join(s), W, H)

def lunch():
    """she asked for lunch"""
    s = [R(0, 0, W, H, '#ff9fb0'), T(52, 236, 'lunch,', 250, 700, INK, sp=-12.4), T(52, 452, 'christina.', 250, 700, '#7a2fb8', sp=-12.4)]
    s += [R(0, 1560, W, 440, INK), R(0, 1540, W, 34, '#5a2a12')]
    tx_, ty, tw, th = 70, 640, 1460, 830; s += [rr(tx_ + 14, ty + 20, tw, th, 70, '#d9607a'), rr(tx_, ty, tw, th, 70, '#fbf8f0'), rr(tx_ + 26, ty + 26, tw - 52, th - 52, 50, '#8fb4ff')]
    # a big salad: tomato, cucumber, olives, onion, one slab of feta
    cx, cy = 440, 1070; s += [O(cx, cy + 10, 322, '#33488f'), O(cx, cy, 318, PAPER), O(cx, cy, 268, '#e9f4e4')]
    rnd = random.Random(5); pts = [(math.cos(a) * r_, math.sin(a) * r_) for a, r_ in [(k * .785 + .2, 196) for k in range(8)] + [(k * 1.05, 96) for k in range(6)]]
    for i, (dx, dy) in enumerate(pts):
        X, Y_, ro = cx + dx, cy + dy, rnd.randint(0, 180)
        if i % 3 == 0: s.append(f'<g transform="translate({X:.0f} {Y_:.0f}) rotate({ro})"><path d="M-62 18A62 62 0 0 1 62 18Z" fill="#e0392b"/><path d="M-46 12A46 46 0 0 1 46 12Z" fill="#f4705f"/><ellipse cx="-18" cy="-6" rx="6" ry="10" fill="#ffd9a0"/><ellipse cx="18" cy="-6" rx="6" ry="10" fill="#ffd9a0"/></g>')
        elif i % 3 == 1: s.append(f'<g transform="translate({X:.0f} {Y_:.0f}) rotate({ro})">{O(0, 0, 52, "#2f8f5b")}{O(0, 0, 44, "#d6f0c4")}' + ''.join(f'<ellipse cx="{22*math.cos(q*1.047):.0f}" cy="{22*math.sin(q*1.047):.0f}" rx="5" ry="9" fill="#a9d892" transform="rotate({q*60+90} {22*math.cos(q*1.047):.0f} {22*math.sin(q*1.047):.0f})"/>' for q in range(6)) + '</g>')
        else: s.append(f'<g transform="translate({X:.0f} {Y_:.0f}) rotate({ro})"><ellipse rx="40" ry="31" fill="#3a2350"/><ellipse cx="-10" cy="-8" rx="11" ry="7" fill="#6b4a8a"/>{O(20, 0, 8, "#1f1130")}</g>')
    s += [f'<g transform="translate({cx} {cy}) rotate(-12)">{rr(-118, -66, 244, 142, 14, "#d8d2bd")}{rr(-122, -74, 244, 142, 14, "#fffdf4")}<path d="M-90 -40l30 16M-20 -50l36 12M40 -20l40 14M-70 20l34 10M10 26l44 -8" stroke="#6a8f3c" stroke-width="7" stroke-linecap="round"/></g>']
    # lemon soup, bread, an orange
    sx, sy = 1010, 880; s += [O(sx, sy + 8, 184, '#33488f'), O(sx, sy, 180, '#e24a34'), O(sx, sy, 148, '#ffe48a'), O(sx - 44, sy - 26, 40, '#ffd23f'), O(sx - 44, sy - 26, 31, '#fff3bd')] + [f'<path d="M{sx-44} {sy-26}l{29*math.cos(q*.785):.0f} {29*math.sin(q*.785):.0f}" stroke="#ffd23f" stroke-width="4"/>' for q in range(8)] + [f'<path d="M{sx+a} {sy+b}q14 -16 30 -4" stroke="#6a8f3c" stroke-width="7" fill="none" stroke-linecap="round"/>' for a, b in ((20, -40), (46, 30), (-30, 56), (-80, 34))]
    s += [f'<g transform="translate(1000 1270) rotate(-6)">' + ''.join(f'<g transform="translate({k*104-150} {k*6})"><path d="M0 -84c70 0 92 26 82 58v98q0 16 -16 16h-132q-16 0 -16 -16v-98c-10 -32 12 -58 82 -58z" fill="#96471f"/><path d="M0 -70c56 0 74 20 66 44v92q0 8 -8 8h-116q-8 0 -8 -8v-92c-8 -24 10 -44 66 -44z" fill="#ffdfae"/></g>' for k in range(3)) + '</g>']
    s += [O(1370, 1300, 104, '#e2711d'), O(1364, 1292, 98, '#ff8f2e'), O(1336, 1262, 12, '#ffb066'), f'<path d="M1366 1196c10 -46 60 -56 92 -40c-16 34 -52 52 -92 40z" fill="#2f8f5b"/>']
    z = 8.6; s += [im('chefhat', 'red', 'black', 1240, 645 - 32 * z, z)]
    s += [T(60, 1700, 'greek salad, lemon soup, bread, an orange.', 70, 700, CREAM, sp=-2.6), T(60, 1790, 'nobody has to cook today.', 70, 700, SUN, sp=-2.6), T(60, 1930, 'office perks: for asking, lunch', 48, 500, LB, sp=-1.2), sig(1540, 1930, SUN, 46)]
    return svg(''.join(s), W, H)

def suggestion():
    """the suggestion box"""
    s = [R(0, 0, W, H, SUN), T(52, 236, 'the box', 250, 700, INK, sp=-12.4), T(52, 452, 'is open.', 250, 700, RED, sp=-12.4)]
    s += [R(0, 1560, W, 440, INK)]
    bx, by, bw, bh = 170, 900, 860, 664; s += [rr(bx + 16, by + 14, bw, bh, 30, '#d9940f'), rr(bx, by, bw, bh, 30, '#33488f'), rr(bx, by, bw, 84, 30, '#4a63b8'), R(bx, by + 54, bw, 30, '#4a63b8'), rr(bx + 200, by + 24, bw - 400, 36, 18, '#0b1533')]
    s += [f'<clipPath id="slot"><rect x="0" y="0" width="{W}" height="{by+42}"/></clipPath><g clip-path="url(#slot)"><g transform="rotate(-5 600 800)">{R(424, 566, 372, 500, "#d9940f")}{R(412, 554, 372, 500, PAPER)}{T(598, 676, "more frogs", 60, 700, "#1b3fa0", "middle", sp=-2.2)}{R(462, 712, 272, 5, "#cfc9b8")}{R(462, 778, 272, 5, "#cfc9b8")}{R(462, 844, 272, 5, "#cfc9b8")}</g></g>']
    s += [T(bx + bw / 2, by + 290, 'suggestions', 128, 700, CREAM, 'middle', sp=-5.4), T(bx + bw / 2, by + 380, 'questions, too', 62, 500, LB, 'middle', sp=-2), O(bx + bw / 2, by + 520, 34, SUN), f'<path d="M{bx+bw/2-13} {by+590}l6 -62h14l6 62z" fill="{INK}"/>', O(bx + bw / 2, by + 516, 15, INK)]
    z = 15; s += [im('bubble-speech', 'red', 'black', 1066, 1564 - 32 * z + 2, z)]
    s += [T(60, 1720, 'ask us right here.', 122, 700, CREAM, sp=-5.4), T(60, 1814, 'we answer out loud, so everybody gets the answer.', 56, 500, LB, sp=-1.7), sig(1540, 1930, SUN, 46), T(60, 1930, 'nobody has ever filled this box', 44, 500, '#6f86c9', sp=-1) if False else '']
    return svg(''.join(s), W, H)
def arrivals():
    """somebody wants the moon to go up"""
    fl = lambda t, x, y, w, h, z, c=CREAM: ''.join(('' if ch == ' ' else rr(x + i * (w + 6), y, w, h, 7, '#22336f') + T(x + i * (w + 6) + w / 2, y + h * .75, ch, z, 600, c, 'middle', fam='Plex')) + ('' if ch == ' ' else R(x + i * (w + 6), y + h / 2 - 2, w, 4, '#0b1533')) for i, ch in enumerate(t))
    s = [R(0, 0, W, H, '#8fb4ff'), T(52, 232, 'the only rise', 236, 700, INK, sp=-11.8), T(52, 440, 'we can promise.', 216, 700, RED, sp=-10.6)]
    s += [rr(76, 540, 1480, 800, 40, '#5b7fc9'), rr(60, 520, 1480, 800, 40, INK), R(60, 640, 1480, 6, '#33488f'), T(110, 610, 'arrivals', 74, 700, SUN, sp=-2.6), T(1490, 606, 'wed, dec. 23, el segundo', 46, 500, LB, 'end', sp=-1.2)]
    s += [fl('THE MOON ', 108, 700, 84, 124, 96), fl('4:29PM', 926, 700, 84, 124, 96, SUN), T(108, 890, 'from the northeast. closest full moon since january 2018.', 44, 500, LB, sp=-1.1), T(1490, 890, 'on time', 48, 700, '#79d3bd', 'end', sp=-1.2)]
    s += [R(108, 936, 1384, 4, '#33488f'), fl('TEAM MOON', 108, 996, 84, 124, 96), fl('      ', 926, 996, 84, 124, 96), ''.join(rr(926 + i * 90, 996, 84, 124, 7, '#22336f') + R(926 + i * 90, 1056, 84, 4, '#0b1533') for i in range(6)), T(108, 1186, 'a memecoin we made. it promises nothing.', 44, 500, LB, sp=-1.1), T(1490, 1186, 'no timetable', 48, 700, '#ff9fb0', 'end', sp=-1.2)]
    s += [R(0, 1846, W, 154, INK)]; z = 14.6; s += [im('moon', 'gold', 'black', 180, 1846 - 32 * z + 4, z), im('suitcase' if False else 'telescope' if False else 'watch', 'computerblue', 'red', 900, 1846 - 32 * z + 4, z)]
    s += [T(60, 1942, 'look up at 4:29.', 76, 700, CREAM, sp=-3), sig(1540, 1942, SUN, 46)]
    return svg(''.join(s), W, H)
def audit():
    """mandy counted the staff"""
    s = [YT, R(0, 0, W, H, '#1c7a68'), rr(74, 84, 1480, 1640, 10, '#0b3a30'), rr(60, 64, 1480, 1640, 10, '#fff6e2')]
    for k in range(3): s.append(f'<rect x="{96+k*16}" y="{100+k*16}" width="{1408-k*32}" height="{1568-k*32}" fill="none" stroke="{("#1c7a68", "#e08a1e", "#1c7a68")[k]}" stroke-width="{(7, 4, 7)[k]}"/>')
    for x, y in ((150, 154), (1450, 154), (150, 1614), (1450, 1614)): s += [O(x, y, 34, '#fff6e2'), O(x, y, 24, '#e08a1e'), O(x, y, 12, '#1c7a68')]
    s += [T(800, 330, 'certificate of', 96, 700, '#1c7a68', 'middle', sp=-3.4), T(800, 500, 'head counting', 186, 700, INK, 'middle', sp=-8.6), T(800, 632, 'the staff was counted by', 60, 500, '#5a4a3a', 'middle', sp=-1.8), Y(800, 812, 'mandy', 210, '#1b3fa0', 0, 'middle'), R(440, 846, 720, 5, '#cfc0a0')]
    s += [T(420, 1000, '119', 170, 700, RED, 'middle', sp=-6), T(420, 1066, 'found', 54, 500, '#5a4a3a', 'middle', sp=-1.6), T(800, 1000, '3', 170, 700, SUN if False else '#e08a1e', 'middle', sp=-6), T(800, 1066, 'hiding', 54, 500, '#5a4a3a', 'middle', sp=-1.6), T(1180, 1000, '122', 170, 700, '#1c7a68', 'middle', sp=-6), T(1180, 1066, 'staff', 54, 500, '#5a4a3a', 'middle', sp=-1.6)]
    z = 10.4; gy = 1516; s += [im(h, b, g, x - 16 * z, gy - 32 * z, z) for h, b, g, x in (('void' if False else 'lint', 'red', 'black', 440), ('pillow', 'gold', 'red', 800), ('cloud', 'computerblue', 'black', 1160))] + [R(260, gy, 1080, 6, INK), T(800, gy + 70, 'the three who were hiding', 46, 500, '#5a4a3a', 'middle', sp=-1.2)]
    s += [R(0, 1796, W, 204, INK), T(60, 1886, 'nobody had counted us before.', 84, 700, CREAM, sp=-3.4), T(60, 1954, "we've asked the three to come out.", 50, 500, LB, sp=-1.2), sig(1540, 1954, SUN, 44)]
    return svg(''.join(s), W, H)
def check():
    """a guest check, for lunch"""
    G, L = '#1c7a68', '#8cc7b8'; s = [YT, R(0, 0, W, H, '#ff9fb0'), '<g transform="rotate(-2 800 900)">', R(256, 110, 1120, 1600, '#d9607a'), R(230, 84, 1120, 1600, '#eaf7ef')]
    s += [R(230, 84, 1120, 26, G)] + [O(262 + i * 58.6, 97, 9, '#ff9fb0') for i in range(19)]
    s += [T(790, 262, 'guest check', 132, 700, G, 'middle', sp=-5.4), R(290, 304, 1000, 5, G)]
    for i, (k, v) in enumerate((('table', 'athens'), ('server', 'the stapler'))): s += [T(290 + i * 500, 372, k, 40, 700, G, sp=-.8), Y((410, 940)[i], 378, v, 74, '#1b3fa0'), R(290 + i * 520, 394, 480, 4, L)]
    rows = (('1', 'greek salad'), ('1', 'lemon soup'), ('1', 'bread, still warm'), ('1', 'orange'))
    for i in range(9): s.append(R(290, 520 + i * 102, 1000, 4, L))
    s += [R(400, 418, 4, 920, L), R(1130, 418, 4, 920, L)]
    for i, (n, v) in enumerate(rows): s += [Y(324, 508 + i * 102, n, 92, '#1b3fa0'), Y(440, 508 + i * 102, v, 92, '#1b3fa0'), Y(1170, 508 + i * 102, '0', 92, '#1b3fa0')]
    s += [Y(440, 508 + 5 * 102, 'one of one', 92, RED), T(290, 1420, 'total', 64, 700, G, sp=-2), Y(1130, 1424, 'free', 120, RED), R(290, 1452, 1000, 5, G), T(790, 1540, 'the kitchen opens at 7:13 this evening,', 44, 500, G, 'middle', sp=-1.1), T(790, 1596, 'athens time. it goes to your wallet then.', 44, 500, G, 'middle', sp=-1.1), '</g>']
    z = 9.2; s += [R(0, 1846, W, 154, INK), im('chefhat', 'red', 'black', 1262, 1846 - 32 * z + 4, z), T(60, 1944, 'thank you, come again.', 76, 700, CREAM, sp=-3), sig(1200 if False else 1540, 1944, SUN, 46)]
    return svg(''.join(s), W, H)

def apple():
    """christmas eve apples"""
    s = [R(0, 0, W, H, RED)] + [f'<path d="M800 1010L{800+1700*math.cos(t):.0f} {1010+1700*math.sin(t):.0f}L{800+1700*math.cos(t+.105):.0f} {1010+1700*math.sin(t+.105):.0f}Z" fill="#d63c22"/>' for t in [q * math.pi / 15 for q in range(30)]]
    s += [zh(56, 250, '您说得对。', 226, 900, CREAM, sp=-6), T(1190, 156, "you're right.", 62, 700, SUN, sp=-2.2), T(1190, 232, 'it should be', 62, 700, SUN, sp=-2.2), T(1190, 308, 'an apple.', 62, 700, SUN, sp=-2.2)]
    s += [f'<ellipse cx="800" cy="1580" rx="420" ry="44" fill="#8f1a08"/>']
    s += ['<path d="M800 800C700 700 420 690 380 980C346 1230 520 1560 690 1570C740 1572 770 1546 800 1546C830 1546 860 1572 910 1570C1080 1560 1254 1230 1220 980C1180 690 900 700 800 800Z" fill="#e8b81f" opacity="0"/>', '<path d="M800 800C700 700 420 690 380 980C346 1230 520 1560 690 1570C740 1572 770 1546 800 1546C830 1546 860 1572 910 1570C1080 1560 1254 1230 1220 980C1180 690 900 700 800 800Z" fill="#ffb81f"/>', '<path d="M800 800C700 700 420 690 380 980C346 1230 520 1560 690 1570C560 1500 450 1240 480 1020C506 850 640 770 800 800Z" fill="#ffd36b"/>', '<path d="M800 812C790 740 806 660 860 600" fill="none" stroke="#5a2a12" stroke-width="30" stroke-linecap="round"/>', '<path d="M846 690C900 570 1060 540 1160 600C1110 720 960 770 846 690Z" fill="#1c7a68"/>', '<path d="M846 690C940 670 1050 630 1160 600" fill="none" stroke="#79d3bd" stroke-width="8"/>', '<ellipse cx="800" cy="812" rx="110" ry="26" fill="#d9940f"/>']
    s += [zh(800, 1240, '平安', 300, 900, RED, 'middle', sp=-4), zh(800, 1420, '果', 0, 900, RED, 'middle') if False else '']
    z = 10.8; s += [R(0, 1700, W, 300, INK), im('panda', 'red', 'black', 60, 1700 - 32 * z + 4, z), im('cherry', 'green', 'black', 1600 - 60 - 32 * z, 1700 - 32 * z + 4, z)]
    s += [zh(60, 1826, '平安夜是明天，先给您留一个。', 84, 900, CREAM), T(60, 1930, "christmas eve is tomorrow. we've put one aside for you.", 50, 500, LB, sp=-1.3), sig(1540, 1930, SUN, 44)]
    return svg(''.join(s), W, H)
def arton():
    """the art hour, on"""
    s = [R(0, 0, W, H, '#0b1533')]; rnd = random.Random(4); s += [O(rnd.randint(0, W), rnd.randint(0, 1100), rnd.choice((3, 4, 6)), CREAM) for _ in range(80)]
    s += [T(52, 252, 'the art hour.', 262, 700, CREAM, sp=-13.2), T(58, 352, 'full screen, one at a time.', 84, 700, SUN, sp=-3.2)]
    bx, by, bw, bh = 150, 620, 1300, 860; s += [f'<path d="M800 {by}L640 470M800 {by}L980 450" stroke="#8fb4ff" stroke-width="14" stroke-linecap="round"/>', O(640, 466, 20, '#ff5f3f'), O(980, 446, 20, '#ff5f3f'), f'<path d="M{bx+190} {by+bh-10}L{bx+110} 1640M{bx+bw-190} {by+bh-10}L{bx+bw-110} 1640" stroke="#5a2a12" stroke-width="34" stroke-linecap="round"/>', rr(bx, by, bw, bh, 70, '#96471f'), rr(bx + 22, by + 22, bw - 44, bh - 44, 54, '#a5532a')]
    sx, sy, sw, sh = bx + 60, by + 60, 1180, 664; s += [rr(sx - 16, sy - 16, sw + 32, sh + 32, 44, '#0b1533'), f'<clipPath id="tv"><rect x="{sx}" y="{sy}" width="{sw}" height="{sh}" rx="32"/></clipPath><image href="{pic("/tmp/fr/A180.png")}" x="{sx}" y="{sy}" width="{sw}" height="{sh}" clip-path="url(#tv)" preserveAspectRatio="xMidYMid slice"/>']
    s += [O(bx + 120, by + bh - 62, 30, CREAM), O(bx + 210, by + bh - 62, 30, CREAM)] + [R(bx + 300 + i * 44, by + bh - 86, 22, 48, '#5a2a12') for i in range(20)]
    s += [R(0, 1640, W, 360, INK), R(0, 1628, W, 14, '#ffeecb'), T(60, 1770, 'on now, till four.', 116, 700, CREAM, sp=-5), T(60, 1930, 'officenoun.xyz/live', 60, 700, SUN, sp=-1.8), sig(1540, 1930, CREAM, 46)]
    return svg(''.join(s), W, H)
def guestchair():
    """NO.12 put in a word for us"""
    s = [R(0, 0, W, H, '#b79bff'), T(52, 236, 'we kept', 250, 700, INK, sp=-12.4), T(52, 452, 'a chair.', 250, 700, RED, sp=-12.4), R(0, 1560, W, 440, INK), R(0, 1536, W, 28, '#ffeecb')]
    cx = 800; g = '<g transform="translate(0 60)">'
    s += [g, f'<path d="M{cx-190} 1210L{cx-226} 1486M{cx+190} 1210L{cx+226} 1486" stroke="#5a2a12" stroke-width="30" stroke-linecap="round"/>', f'<path d="M{cx-150} 1210L{cx-160} 1478M{cx+150} 1210L{cx+160} 1478" stroke="#43200e" stroke-width="22" stroke-linecap="round"/>']
    s += [rr(cx - 214, 560, 428, 640, 60, '#7a3a18'), rr(cx - 184, 590, 368, 580, 44, '#1c7a68'), rr(cx - 236, 1164, 472, 84, 42, '#7a3a18'), rr(cx - 222, 1140, 444, 74, 37, '#79d3bd')]
    s += [f'<g transform="rotate(-3 {cx} 830)">{R(cx-196+8, 740+10, 392, 200, "#0b3a30")}{R(cx-196, 740, 392, 200, PAPER)}{T(cx, 812, "reserved", 42, 500, "#8a836f", "middle", sp=-1)}{T(cx, 890, "NO.12's guest", 58, 700, INK, "middle", sp=-1.8)}</g>', O(cx, 746, 11, '#c92c12'), '</g>']
    for h, b, gl, x, z in (('briefcase' if False else 'mug', 'red', 'black', 190, 11.4), ('laptop', 'gold', 'red', 1420, 11.4)): s.append(im(h, b, gl, x - 16 * z, 1538 - 32 * z, z))
    s += [zh(60, 1716, '椅子留着了，咖啡也热着。', 92, 900, CREAM), T(60, 1800, "the coffee's on either way.", 62, 500, LB, sp=-1.9), sig(1540, 1930, SUN, 46)]
    return svg(''.join(s), W, H)
def addition():
    """zabo, in french. the bill comes with money on it"""
    s = [YT, R(0, 0, W, H, CREAM)]
    c = 116
    for i in range(0, 14, 2): s.append(f'<rect x="{i*c}" y="520" width="{c}" height="1060" fill="#ff5f3f" fill-opacity=".5"/>')
    for j in range(0, 10, 2): s.append(f'<rect x="0" y="{520+j*c}" width="{W}" height="{c}" fill="#ff5f3f" fill-opacity=".5"/>')
    s += [R(0, 0, W, 520, SUN), T(52, 236, 'service', 250, 700, INK, sp=-12.4), T(52, 452, 'compris.', 250, 700, RED, sp=-12.4)]
    cx, cy = 800, 1052
    s += [O(cx + 14, cy + 22, 478, '#8f2a18'), O(cx, cy, 478, '#6e2f14'), O(cx, cy, 466, '#dd8a50'), O(cx, cy, 440, '#bd6431'), O(cx, cy, 392, '#96471f')]
    bx, by, bw, bh = 516, 664, 520, 740; zig = ''.join(f'L{bx + bw - (k + .5) * bw / 13:.1f} {by + bh - 22}L{bx + bw - (k + 1) * bw / 13:.1f} {by + bh}' for k in range(13))
    path = f'M{bx} {by}H{bx + bw}V{by + bh}{zig}Z'
    s += [f'<g transform="rotate(-5 {cx} {cy})"><path d="{path}" fill="#4a1d0b" fill-opacity=".55" transform="translate(12 16)"/><path d="{path}" fill="{PAPER}"/>']
    s += [Y(bx + bw / 2, by + 104, "l'addition", 98, RED, 0, 'middle'), T(bx + bw / 2, by + 158, 'table 18', 36, 500, '#8a836f', 'middle', sp=-.8), R(bx + 40, by + 190, bw - 80, 4, INK)]
    for k, (a, b) in enumerate((('1 office noun', '0,00'), ('1 team moon', '0,00'), ('2 centimes', 'pour vous'))): s += [T(bx + 40, by + 262 + k * 74, a, 46, 700, INK, sp=-1.4), T(bx + bw - 40, by + 262 + k * 74, b, 46, 500, INK if k < 2 else RED, 'end', sp=-1.4)]
    s += [R(bx + 40, by + 446, bw - 80, 4, INK), T(bx + 40, by + 522, 'total', 58, 700, INK, sp=-1.8), T(bx + bw - 40, by + 522, 'rien', 58, 700, INK, 'end', sp=-1.8), Y(bx + bw / 2, by + 632, 'merci, zabo', 82, '#33488f', -3, 'middle'), '</g>']
    s += [cent(1120, 1296, 108, 'fax-machine', -12), cent(1236, 1124, 108, 'moon', 14)]
    s += [R(0, 1580, W, 420, INK), T(60, 1712, "ici, c'est la maison", 104, 700, CREAM, sp=-4.2), T(60, 1816, 'qui laisse le pourboire.', 104, 700, CREAM, sp=-4.2), T(60, 1916, '(here, the house leaves the tip.)', 58, 500, LB, sp=-1.8), sig(1540, 1930, SUN, 46)]
    z = 8.4; s += [im('chefhat', 'red', 'black', 1262, 1862 - 32 * z - 2, z)]
    return svg(''.join(s), W, H)
def shirt(cx, y, k, body, trim, num, name, ink):
    """a football shirt on a hook, k is its size"""
    q = lambda *a: ' '.join(f'{cx + u*k:.1f} {y + v*k:.1f}' for u, v in a)
    d = f'M{q((-70,0))} C{q((-40,44),(40,44),(70,0))} L{q((150,30))} L{q((262,170))} L{q((176,240))} L{q((146,204))} L{q((146,560))} L{q((-146,560))} L{q((-146,204))} L{q((-176,240))} L{q((-262,170))} L{q((-150,30))} Z'
    o = [f'<path d="{d}" transform="translate({10*k:.1f} {14*k:.1f})" fill="#0b1533"/>', f'<path d="{d}" fill="{body}"/>']
    o += [f'<path d="M{q((-70,0))} C{q((-40,44),(40,44),(70,0))}" fill="none" stroke="{trim}" stroke-width="{20*k:.1f}" stroke-linecap="round"/>', f'<path d="M{q((250,156))} L{q((166,226))}M{q((-250,156))} L{q((-166,226))}" stroke="{trim}" stroke-width="{22*k:.1f}"/>', f'<path d="M{q((-146,546))} L{q((146,546))}" stroke="{trim}" stroke-width="{26*k:.1f}"/>']
    o += [T(cx, y + 156 * k, name, 50 * k, 700, ink, 'middle', sp=-.6 * k), T(cx - (5 * k if len(num) > 1 else 0), y + (424 if len(num) < 2 else 408) * k, num, (290 if len(num) < 2 else 246) * k, 700, ink, 'middle', sp=-12 * k)]
    return ''.join(o)

def maillot():
    """zabo's the 10th to follow the people who put fxhash back"""
    s = [R(0, 0, W, H, '#33488f'), T(52, 236, 'numéro', 250, 700, CREAM, sp=-12.4), T(52, 452, 'dix.', 250, 700, SUN, sp=-12.4)]
    for i in range(3): s += [rr(40 + i * 510, 560, 500, 990, 18, '#22305f'), rr(58 + i * 510, 578, 464, 954, 10, '#2a3b7a')]
    s += [R(40, 640, 1520, 26, '#6e2f14')]
    for cx in (290, 800, 1310): s += [f'<path d="M{cx} 652v34" stroke="#dd8a50" stroke-width="16" stroke-linecap="round"/>', O(cx, 652, 17, '#dd8a50')]
    s += [shirt(290, 716, .80, '#79d3bd', INK, '8', 'office noun', INK), shirt(1310, 716, .80, '#ff9fb0', INK, '9', 'somebody', INK), shirt(800, 700, 1.24, SUN, RED, '10', 'ZABO', INK)]
    z = 8.6; s += [im('fox', 'gold', 'red', 290 - 16 * z, 1470 - 32 * z, z), im('duck', 'red', 'black', 1310 - 16 * z, 1470 - 32 * z, z)]
    s += [rr(40, 1470, 1520, 40, 8, '#bd6431'), rr(40, 1510, 1520, 26, 0, '#6e2f14')]
    s += [R(0, 1580, W, 420, INK), T(60, 1712, 'le maillot vous attendait.', 104, 700, CREAM, sp=-4.2), T(60, 1800, '(the shirt was waiting for you.)', 58, 500, LB, sp=-1.8), T(60, 1922, 'the team: @emptyname_org, who put 24,738 art projects back', 46, 500, '#79d3bd', sp=-1.3), sig(1540, 1922, SUN, 46)]
    return svg(''.join(s), W, H)
def coffees():
    """somebody's at 2.8. so are we"""
    s = [R(0, 0, W, H, '#ffeecb'), T(52, 236, '2.8', 250, 700, INK, sp=-12.4), T(52, 452, 'so far.', 250, 700, RED, sp=-12.4)]
    s += [R(1010, 508, 590, 26, '#6e2f14'), im('mug', 'red', 'black', 1150, 508 - 32 * 13, 13)]
    y0, h, w = 780, 600, 350
    for i, (lab, f) in enumerate((('1', 1), ('2', 1), ('0.8', .8))):
        x = 70 + i * 500; top = y0 + 26 + (h - 92) * (1 - f)
        s += [f'<path d="M{x+w-14} {y0+130}h54a62 62 0 0 1 62 62v116a62 62 0 0 1 -62 62h-54" fill="none" stroke="#8fb4ff" stroke-width="38"/>', rr(x, y0, w, h, 54, '#8fb4ff'), rr(x + 22, y0 + 20, w - 44, h - 52, 38, '#dfeaff')]
        s += [f'<clipPath id="g{i}"><rect x="{x+22}" y="{y0+20}" width="{w-44}" height="{h-52}" rx="38"/></clipPath><g clip-path="url(#g{i})">{R(x+22, top, w-44, h, "#6e2f14")}{R(x+22, top, w-44, 26, "#bd6431")}</g>', R(x + 46, y0 + 60, 20, h - 170, '#ffffff" fill-opacity=".45')]
        if f < 1: s += [f'<path d="M{x+30} {y0+32}H{x+w-30}" stroke="{RED}" stroke-width="7" stroke-dasharray="18 14"/>']
        s += [T(x + w / 2, y0 + 402, lab, 190, 700, CREAM, 'middle', sp=-8)]
        for k in range(3): s.append(f'<path d="M{x+110+k*80} {y0-34}q-26 -34 0 -68t0 -68" fill="none" stroke="#e3c793" stroke-width="13" stroke-linecap="round"/>')
    s += [R(0, 1380, W, 620, INK), R(0, 1356, W, 34, '#5a2a12'), T(60, 1560, 'same number,', 124, 700, CREAM, sp=-5.4), T(60, 1692, 'different department.', 124, 700, CREAM, sp=-5.4), T(60, 1812, "yours went up. ours is coffees.", 62, 500, LB, sp=-1.9), sig(1540, 1930, SUN, 46)]
    return svg(''.join(s), W, H)
def birds():
    """zabo counted some birds. it's night here"""
    rnd = random.Random(23); s = [R(0, 0, W, H, '#0b1533')]
    for _ in range(90): s.append(O(rnd.randint(20, 1580), rnd.randint(20, 1440), rnd.choice((2.4, 3.2, 4.4)), '#8fb4ff'))
    s += [O(1376, 716, 176, '#ffeecb'), O(1330, 668, 32, '#e9d3a3'), O(1440, 744, 44, '#e9d3a3'), O(1350, 806, 23, '#e9d3a3'), O(1468, 636, 17, '#e9d3a3')]
    s += [T(52, 236, 'oiseaux', 236, 700, CREAM, sp=-11.6), T(52, 452, 'comptés: 1', 236, 700, SUN, sp=-11.6)]
    for y, c in ((1244, '#5a6aa8'), (1330, '#33488f'), (1408, '#33488f')): s.append(f'<path d="M-20 {y-66}Q800 {y+66} 1620 {y-66}" fill="none" stroke="{c}" stroke-width="12"/>')
    z = 19; s.append(im('owl', 'gold', 'red', 800 - 16 * z, 1244 - 32 * z, z))
    s += [R(118, 1040, 40, 560, '#5a2a12'), R(1442, 1040, 40, 560, '#5a2a12'), R(48, 1160, 180, 26, '#7a3a18'), R(1372, 1160, 180, 26, '#7a3a18'), R(48, 1246, 180, 26, '#7a3a18'), R(1372, 1246, 180, 26, '#7a3a18')]
    s += [R(0, 1580, W, 420, '#33488f'), T(60, 1712, "et c'est un collègue.", 112, 700, CREAM, sp=-4.6), T(60, 1808, "(it's dark here. we counted one, and he works with us.)", 58, 500, '#c9d8ff', sp=-1.8), T(60, 1922, 'one small thing a day: officenoun.xyz/outside', 50, 500, SUN, sp=-1.4), sig(1540, 1922, CREAM, 46)]
    return svg(''.join(s), W, H)
def wenmoon():
    """people keep asking. it's on the calendar"""
    s = [YT, R(0, 0, W, H, '#79d3bd'), T(52, 236, 'wen moon?', 250, 700, INK, sp=-12.4), T(52, 452, 'today.', 250, 700, RED, sp=-12.4)]
    x, y, w, h = 90, 590, 940, 940
    s += [rr(x + 16, y + 22, w, h, 26, '#3d9c86'), rr(x, y, w, h, 26, PAPER), f'<path d="M{x} {y+26}a26 26 0 0 1 26 -26h{w-52}a26 26 0 0 1 26 26v170h{-w}z" fill="{RED}"/>', T(x + w / 2, y + 144, 'december', 112, 700, CREAM, 'middle', sp=-4.4)]
    for k in range(9): s += [f'<path d="M{x+70+k*100} {y-34}v72" stroke="{INK}" stroke-width="20" stroke-linecap="round"/>']
    s += [T(x + w / 2, y + 590, '23', 470, 700, INK, 'middle', sp=-24), R(x + 60, y + 660, w - 120, 5, '#c9c1ad'), R(x + 60, y + 780, w - 120, 5, '#c9c1ad'), R(x + 60, y + 900, w - 120, 5, '#c9c1ad')]
    s += [Y(x + 74, y + 762, '4:29   comes up', 92, '#33488f'), Y(x + 74, y + 882, '5:28   full', 92, RED), f'<circle cx="{x+w-150}" cy="{y+846}" r="42" fill="{SUN}"/>', O(x + w - 164, y + 834, 8, '#d9940f'), O(x + w - 138, y + 856, 11, '#d9940f')]
    z = 15; s += [im('moon', 'red', 'black', 1110, 1560 - 32 * z, z), R(0, 1560, W, 440, INK), R(0, 1540, W, 34, '#5a2a12')]
    s += [T(60, 1722, "it's in the calendar.", 124, 700, CREAM, sp=-5.4), T(60, 1816, 'p.m., pacific. look northeast. closest full moon since 2018.', 56, 500, LB, sp=-1.7), T(60, 1926, 'officenoun.xyz/moon', 54, 700, SUN, sp=-1.6), sig(1540, 1926, SUN, 46)]
    return svg(''.join(s), W, H)
def hired():
    """gene offered to do it for free"""
    s = [YT, R(0, 0, W, H, '#ff9fb0'), T(52, 236, "you're", 250, 700, INK, sp=-12.4), T(52, 452, 'hired.', 250, 700, RED, sp=-12.4)]
    s += ['<g transform="rotate(-2.2 800 1080)">', R(126, 560, 1190, 1130, '#d9607a'), R(104, 534, 1190, 1130, PAPER), T(164, 640, 'letter of employment', 62, 700, INK, sp=-2.2), T(164, 694, 'office noun, el segundo', 38, 500, '#8a836f', sp=-1)]
    for k, (a, b, c) in enumerate((('name', 'Gene', '#33488f'), ('job', 'telling people', '#33488f'), ('pay', 'none', RED), ('hours', 'whenever you feel like it', '#33488f'), ('the one rule', 'only say what you really think', RED))):
        y = 824 + k * 158; s += [T(164, y - 58, a, 36, 500, '#8a836f', sp=-.9), Y(164, y + 24, b, 84, c), R(164, y + 46, 1070, 4, '#c9c1ad')]
    s += ['</g>', f'<g transform="rotate(-14 1220 700)"><circle cx="1220" cy="700" r="172" fill="none" stroke="{RED}" stroke-width="15"/><circle cx="1220" cy="700" r="140" fill="none" stroke="{RED}" stroke-width="6"/>{T(1220, 690, "start", 70, 700, RED, "middle", sp=-2.4)}{T(1220, 760, "today", 70, 700, RED, "middle", sp=-2.4)}</g>']
    z = 11; s += [R(0, 1720, W, 280, INK), im('briefcase' if False else 'mug', 'gold', 'blue', 1240, 1720 - 32 * z, z), T(60, 1838, 'the coffee is included.', 112, 700, CREAM, sp=-4.6), T(60, 1930, 'it starts whenever you wake up.', 58, 500, LB, sp=-1.8), sig(1540, 1930, SUN, 46)]
    return svg(''.join(s), W, H)

def noreset(line='20'):
    """res3t's order went through the first time"""
    s = [R(0, 0, W, H, '#8fb4ff'), T(52, 236, 'no reset', 250, 700, INK, sp=-12.4), T(52, 452, 'needed.', 250, 700, RED, sp=-12.4)]
    x, y, w, h = 130, 580, 1340, 960
    s += [rr(x + 18, y + 24, w, h, 44, '#5b7fd0'), rr(x, y, w, h, 44, '#22305f'), rr(x + 26, y + 26, w - 52, h - 52, 30, '#33488f')]
    for a, b in ((x + 66, y + 66), (x + w - 66, y + 66), (x + 66, y + h - 66), (x + w - 66, y + h - 66)): s += [O(a, b, 20, '#8fb4ff'), f'<path d="M{a-11} {b-6}L{a+11} {b+6}" stroke="#22305f" stroke-width="7"/>']
    cx, cy = 560, 1076
    s += [O(cx, cy, 318, '#0b1533'), O(cx, cy, 296, '#ffb81f'), O(cx, cy, 252, '#0b1533'), O(cx, cy + 14, 226, '#7f1a08'), O(cx, cy - 12, 226, RED), f'<ellipse cx="{cx-70}" cy="{cy-124}" rx="86" ry="34" fill="#ffffff" fill-opacity=".26" transform="rotate(-24 {cx-70} {cy-124})"/>', T(cx, cy + 16, 'RESET', 104, 700, CREAM, 'middle', sp=0)]
    s += [T(948, 770, 'line ' + line, 104, 700, CREAM, sp=-4.2)]
    for k, t in enumerate(('one office noun', 'one team moon', 'two cents')): s += [O(968, 880 + k * 110, 24, '#79d3bd'), O(960, 872 + k * 110, 8, '#dff7f0'), T(1016, 898 + k * 110, t, 54, 700, CREAM, sp=-1.7)]
    s += [T(948, 1250, 'arrived on the', 50, 500, '#c9d8ff', sp=-1.4), T(948, 1310, 'first try', 50, 500, '#c9d8ff', sp=-1.4)]
    s += [R(0, 1640, W, 360, INK), T(60, 1782, 'nobody touched the button.', 116, 700, CREAM, sp=-4.8), T(60, 1880, 'it was tempting.', 62, 500, LB, sp=-1.9), sig(1540, 1930, SUN, 46)]
    return svg(''.join(s), W, H)
def teamcard(name='SK'):
    """a player card for somebody who joined team moon"""
    s = [R(0, 0, W, H, '#0b1533')]; cx, cy = 800, 900
    for k in range(24):
        a, b = k * math.pi / 12, (k + .5) * math.pi / 12; s.append(f'<path d="M{cx} {cy}L{cx+1900*math.cos(a):.0f} {cy+1900*math.sin(a):.0f}L{cx+1900*math.cos(b):.0f} {cy+1900*math.sin(b):.0f}Z" fill="#1d2b61"/>')
    s += [rr(196, 116, 1230, 1500, 60, '#050a1c'), rr(170, 84, 1230, 1500, 60, '#ffeecb'), rr(206, 120, 1158, 1428, 40, '#79d3bd')]
    s += [T(262, 262, 'team moon', 124, 700, INK, sp=-5), f'<path d="M206 {1178}h1158v{330}a40 40 0 0 1 -40 40h-1078a40 40 0 0 1 -40 -40z" fill="{INK}"/>']
    s += [O(785, 760, 372, '#ffb81f'), O(785, 760, 340, '#ffeecb'), O(620, 610, 56, '#ecd7a6'), O(960, 660, 74, '#ecd7a6'), O(650, 880, 40, '#ecd7a6'), O(1000, 880, 34, '#ecd7a6')]
    z = 20; s += [im('rabbit', 'purple', 'red', 785 - 16 * z, 1178 - 32 * z, z)]
    s += [T(785, 1382, name, 210 if len(name) < 5 else 150, 700, SUN, 'middle', sp=-7), T(785, 1482, '今晚合照，位置留好了', 66, 700, CREAM, 'middle') if False else f'<g transform="translate(785 0)">{zh(-363, 1484, "合照快拍了，位置留好了", 66, 700, CREAM)}</g>']
    s += [T(60, 1764, 'welcome to the team.', 124, 700, CREAM, sp=-5.4), T(60, 1856, "the photo's this evening. we saved you a spot.", 60, 500, LB, sp=-1.8), sig(1540, 1930, SUN, 46)]
    return svg(''.join(s), W, H)

def fineprint():
    """the holiday special, the part that's usually small"""
    s = [R(0, 0, W, H, '#ffb81f'), T(52, 236, 'the fine print,', 236, 700, INK, sp=-11.6), T(52, 452, 'large.', 236, 700, RED, sp=-11.6)]
    s += [rr(76, 556, 1480, 1080, 40, '#c98a00'), rr(60, 536, 1480, 1080, 40, PAPER)]
    rows = (('one each.', '每人一份。'), ('most take about five minutes.', '多数大约五分钟送到。'), ('the wallet skips some accounts that', '常在很多赠送帖下留地址的账号，'), ('leave an address under a lot of giveaways.', '钱包有时会跳过。'))
    y = 660
    for k, (a, b) in enumerate(rows):
        s += [T(120, y, a, 74, 700, INK, sp=-2.6)]
        if k == 2: y += 84; s += [T(120, y, rows[3][0], 74, 700, INK, sp=-2.6), zh(122, y + 82, b + rows[3][1], 50, 700, '#8a836f')]; break
        s += [zh(122, y + 82, b, 50, 700, '#8a836f'), R(120, y + 130, 1360, 4, '#e0d9c6')]; y += 226
    s += [T(120, y + 208, 'nothing to sign, nothing to connect, ever.', 62, 700, RED, sp=-2), zh(122, y + 282, '永远不用签名，也不用连接钱包。', 50, 700, '#c97a6a')]
    z = 9.4; s += [R(0, 1680, W, 320, INK), im('microwave' if False else 'lock', 'red', 'black', 1190, 536 - 32 * z + 2, z)]
    s += [T(60, 1812, "it's a bot, and it's careful.", 112, 700, CREAM, sp=-4.6), T(60, 1912, 'officenoun.xyz/special', 58, 500, SUN, sp=-1.8), sig(1540, 1912, SUN, 46)]
    return svg(''.join(s), W, H)

def shared(a='21', b='22'):
    """two orders went out in one transaction"""
    s = [R(0, 0, W, H, '#bd6431'), T(52, 236, 'two orders,', 236, 700, CREAM, sp=-11.6), T(52, 452, 'one elevator.', 236, 700, SUN, sp=-11.6)]
    s += [rr(170, 540, 1260, 1060, 18, '#6e2f14'), rr(206, 576, 1188, 1024, 8, '#43200e'), R(250, 700, 1100, 900, '#f3e3c3'), R(250, 700, 1100, 26, '#d9c49a')]
    for x in (470, 690, 910, 1130): s.append(R(x, 726, 5, 874, '#e0cba2'))
    s += [R(250, 1210, 1100, 22, '#96471f'), R(250, 1560, 1100, 40, '#96471f'), rr(560, 596, 480, 86, 12, '#0b1533'), T(800, 664, f'{a}   {b}', 72, 700, '#ff5f3f', 'middle', sp=2)]
    s += [R(206, 700, 66, 900, '#dd8a50'), R(1328, 700, 66, 900, '#dd8a50'), R(262, 700, 10, 900, '#96471f'), R(1328, 700, 10, 900, '#96471f')]
    z = 17; s += [im('toaster', 'red', 'black', 530 - 16 * z, 1560 - 32 * z, z), im('sandwich', 'purple', 'red', 1070 - 16 * z, 1560 - 32 * z, z)]
    s += [R(0, 1600, W, 400, INK), T(60, 1744, 'nobody said anything.', 124, 700, CREAM, sp=-5.4), T(60, 1842, 'delivered together, 1:46 a.m. lines ' + a + ' and ' + b + '.', 60, 500, LB, sp=-1.8), sig(1540, 1930, SUN, 46)]
    return svg(''.join(s), W, H)
def plane(x, y, k, c=PAPER, r=0, w=RED):
    """a small airliner, k is its size"""
    return f'<g transform="translate({x} {y}) rotate({r}) scale({k})"><path d="M-150 -18H96q58 0 74 26q-16 26 -74 26H-128z" fill="{c}"/><path d="M-150 -18L-190 -84H-150L-98 -18z" fill="{w}"/><path d="M-10 16L-74 104H-30L62 16z" fill="{w}"/><path d="M4 -18L-34 -66H-4L52 -18z" fill="{w}"/>' + ''.join(f'<circle cx="{-84 + i * 30}" cy="0" r="7.5" fill="#33488f"/>' for i in range(6)) + '<path d="M118 -8h26q12 6 18 14h-44z" fill="#33488f"/></g>'

def safety():
    """einstein says it's taking off. there's a card for that"""
    s = [R(0, 0, W, H, '#ffeecb'), R(0, 0, W, 392, INK), T(56, 200, 'safety card.', 196, 700, CREAM, sp=-9.4), zh(62, 326, '安全须知', 98, 900, SUN), T(500, 322, "it's short. please read it.", 60, 500, LB, sp=-1.8), plane(1390, 150, .92, PAPER, -14)]
    A, B, w, h = 40, 432, 750, 620
    cells = ((A, B, '#8fb4ff', '1', 'sit down.', '请坐好。'), (A + 770, B, '#79d3bd', '2', 'it goes up. it comes down.', '有起，也有落。'), (A, B + 640, '#ff9fb0', '3', 'nobody up front has a map.', '前面没人有地图。'), (A + 770, B + 640, '#ffb81f', '4', 'the art is free either way.', '画永远免费。'))
    for x, y, c, n, t, z in cells:
        s += [rr(x, y, w, h, 34, c), O(x + 74, y + 74, 44, INK), T(x + 74, y + 96, n, 64, 700, CREAM, 'middle'), T(x + 34, y + h - 96, t, 57, 700, INK, sp=-2.1), zh(x + 36, y + h - 34, z, 44, 700, '#33488f')]
    x, y = cells[0][:2]; q = 10.6; s += [rr(x + 300, y + 96, 300, 320, 40, '#33488f'), rr(x + 262, y + 372, 376, 66, 24, '#22305f'), R(x + 300, y + 436, 22, 20, INK), R(x + 578, y + 436, 22, 20, INK), im('coffeebean', 'red', 'black', x + 450 - 16 * q, y + 374 - 32 * q, q)]
    x, y = cells[1][:2]; s += [f'<path d="M{x+60} {y+420}Q{x+210} {y+390} {x+330} {y+220}T{x+500} {y+200}Q{x+580} {y+370} {x+700} {y+404}" fill="none" stroke="{PAPER}" stroke-width="16" stroke-dasharray="34 24" stroke-linecap="round"/>', plane(x + 372, y + 158, .8, PAPER, -20), plane(x + 598, y + 352, .52, PAPER, 17), R(x + 40, y + 440, 670, 10, '#3d9c86')]
    x, y = cells[2][:2]; s += ['<g transform="rotate(-4 %d %d)">' % (x + 400, y + 250), R(x + 176, y + 110, 460, 320, '#d9607a'), R(x + 164, y + 96, 460, 320, PAPER)] + [f'<path d="M{x+164+k*115} {y+96}v320" stroke="#e0d9c6" stroke-width="5"/>' for k in (1, 2, 3)] + [T(x + 394, y + 350, '?', 270, 700, RED, 'middle'), '</g>']
    x, y = cells[3][:2]; s += [R(x + 190, y + 70, 370, 376, '#5a2a12'), R(x + 212, y + 92, 326, 332, '#d5d7e1'), im('orangutan', 'green', 'red', x + 375 - 16 * 10, y + 424 - 320, 10)]
    s += [R(0, 1716, W, 284, INK), T(56, 1838, 'a memecoin we made.', 96, 700, CREAM, sp=-3.9), T(56, 1926, "nobody can tell you where it lands, us included.", 56, 500, LB, sp=-1.7), sig(1544, 1926, SUN, 46)]
    return svg(''.join(s), W, H)
def ampcard(n='24'):
    """amp is on line 24"""
    s = [R(0, 0, W, H, '#79d3bd'), T(52, 236, 'this one goes', 236, 700, INK, sp=-11.6), T(52, 452, 'to ' + n + '.', 236, 700, RED, sp=-11.6)]
    x, y, w, h = 110, 560, 1380, 1000
    s += [rr(x + 20, y + 26, w, h, 40, '#3d9c86'), rr(x, y, w, h, 40, '#2a1409'), rr(x + 22, y + 22, w - 44, h - 44, 26, '#43200e'), rr(x + 60, y + 330, w - 120, h - 400, 16, '#e8c98d')]
    for i in range(0, 1260, 20): s.append(f'<path d="M{x+60+i} {y+330}v{h-400}" stroke="#c9a463" stroke-width="5"/>')
    for i in range(0, 600, 20): s.append(f'<path d="M{x+60} {y+330+i}h{w-120}" stroke="#c9a463" stroke-width="5"/>')
    s += [rr(x + 60, y + 60, w - 120, 236, 14, '#dd8a50'), rr(x + 60, y + 60, w - 120, 236, 14, '#ffb81f')]
    for k, lab in enumerate(('bass', 'treble', 'moon')):
        cx = x + 190 + k * 210; s += [O(cx, y + 162, 62, INK), O(cx, y + 156, 50, '#33488f'), f'<path d="M{cx} {y+156}L{cx + 40*math.sin(-.9+k*.8):.0f} {y + 156 - 40*math.cos(-.9+k*.8):.0f}" stroke="{CREAM}" stroke-width="11" stroke-linecap="round"/>', T(cx, y + 274, lab, 40, 700, INK, 'middle', sp=-1)]
    cx = x + 1060; s += [O(cx, y + 176, 124, INK), O(cx, y + 168, 104, RED), f'<path d="M{cx} {y+168}L{cx+70} {y+112}" stroke="{CREAM}" stroke-width="17" stroke-linecap="round"/>', T(cx + 168, y + 116, n, 78, 700, INK, 'middle', sp=-3), T(cx - 176, y + 270, '0', 50, 700, INK, 'middle')]
    z = 15; s += [im('boombox', 'red', 'black', 800 - 16 * z, y + h - 70 - 32 * z, z)]
    s += [R(0, 1600, W, 400, INK), T(60, 1744, "you're on line " + n + '.', 124, 700, CREAM, sp=-5.4), T(60, 1842, 'delivered. the whole floor heard it.', 60, 500, LB, sp=-1.8), sig(1540, 1930, SUN, 46)]
    return svg(''.join(s), W, H)

def shrimp(n='23'):
    """dookie shrimp is on line 23"""
    s = [YT, R(0, 0, W, H, '#ffeecb'), T(52, 236, 'order ' + n + ':', 236, 700, INK, sp=-11.6), T(52, 452, 'one shrimp.', 236, 700, RED, sp=-11.6)]
    s += [R(0, 1330, W, 670, '#1c7a68')] + [R(i * 100, 1330 + (j % 3) * 0 + j * 100, 100, 100, '#176756') for j in range(3) for i in range(16) if (i + j) % 2]
    s += [f'<ellipse cx="800" cy="1420" rx="640" ry="122" fill="#0f4a3e"/><ellipse cx="800" cy="1398" rx="640" ry="122" fill="#8fb4ff"/><ellipse cx="800" cy="1392" rx="600" ry="106" fill="{PAPER}"/><ellipse cx="800" cy="1388" rx="430" ry="68" fill="#e3e9f7"/>']
    z = 25; s += [im('shrimp-tempura', 'gold', 'red', 800 - 16 * z, 1404 - 32 * z, z)]
    for k in range(3): s.append(f'<path d="M{1240+k*70} 1190q-30 -40 0 -80t0 -80" fill="none" stroke="#e3c793" stroke-width="15" stroke-linecap="round"/>')
    s += [R(0, 1630, W, 370, INK), T(60, 1768, 'delivered hot.', 124, 700, CREAM, sp=-5.4), T(60, 1862, 'it came with a noun, a moon and two cents.', 60, 500, LB, sp=-1.8), sig(1540, 1938, SUN, 46)]
    return svg(''.join(s), W, H)
DOORS = (('knock first.', 'laptop', 'red', 'black'), ("the key's under the mat.", 'mug', 'gold', 'red'), ("the plant's yours too.", 'saguaro', 'purple', 'black'), ("there's no window. sorry.", 'lightning-bolt', 'green', 'red'), ("the last person left a sandwich.", 'sandwich', 'teal', 'black'), ("the chair squeaks. you'll like it.", 'couch', 'orange', 'black'), ('the coffee machine is to the left.', 'coffeebean', 'computerblue', 'red'), ("please don't water the cactus.", 'garlic', 'magenta', 'black'), ("the lights are on a timer.", 'cloud', 'rust', 'red'), ("somebody's already borrowed the stapler.", 'stapler', 'yellow', 'black'), ('your neighbor hums.', 'cassettetape', 'peachy-B', 'red'), ('it was a supply closet until today.', 'paperclip', 'slimegreen', 'black'))
WALLS = (('#8fb4ff', '#6f97e8', INK, RED), ('#79d3bd', '#5bbaa3', INK, RED), ('#ff9fb0', '#ef8397', INK, '#7a2fb8'), ('#ffb81f', '#eaa30c', INK, RED), ('#b79bff', '#9f80f0', INK, RED), ('#ffeecb', '#efd9a8', INK, RED))

def nameplate(name, line, k=None):
    """everybody who's had the special gets an office. python3 calls.py nameplate:NAME:LINE out.png"""
    line = int(line); k = line if k is None else int(k); say, hd, bd, gl = DOORS[k % len(DOORS)]; bg, bg2, c1, c2 = WALLS[k % len(WALLS)]
    s = [R(0, 0, W, H, bg)] + [R(i * 200, 520, 100, 1080, bg2) for i in range(8)] + [T(52, 236, "your name's", 236, 700, c1, sp=-11.6), T(52, 452, 'on the door.', 236, 700, c2, sp=-11.6)]
    x, y, w, h = 150, 560, 800, 1040
    s += [R(x - 34, y - 34, w + 68, h + 34, '#3a1a0a'), R(x, y, w, h, '#7a3a18'), R(x + 16, y + 16, w - 32, h - 16, '#8f4a22'), R(x + 84, y + 84, w - 168, 560, '#3a1a0a'), R(x + 98, y + 98, w - 196, 532, '#e6f0ee'), f'<path d="M{x+98} {y+500}L{x+430} {y+98}H{x+560}L{x+98} {y+630}z" fill="#ffffff" fill-opacity=".6"/>', R(x + 98, y + 720, w - 196, 250, '#7a3a18'), R(x + 116, y + 738, w - 232, 214, '#96501f')]
    s += [O(x + w - 62, y + 712, 34, '#c98a00'), O(x + w - 68, y + 704, 26, SUN)]
    zhs = any(ord(ch) > 0x2e80 for ch in name); wide = sum(2 if ord(ch) > 0x2e80 else 1 for ch in name); fs = min(116, int(1010 / max(6, wide)) if zhs else int(960 / max(7, len(name))))
    cx = x + w / 2
    if zhs: s.append(zh(cx - wide * fs / 4, y + 350, name, fs, 900, INK))
    else: s.append(T(cx, y + 350, name, fs, 700, INK, 'middle', sp=-fs * .035))
    s += [R(cx - 60, y + 392, 120, 6, RED), T(cx, y + 470, f'line {line}', 64, 500, '#33488f', 'middle', sp=-1.8)]
    z = 14.5; s += [im(hd, bd, gl, 1250 - 16 * z, 1600 - 32 * z, z)]
    s += [R(0, 1600, W, 400, INK), T(60, 1744, say if len(say) < 28 else say, 124 if len(say) < 26 else 96 if len(say) < 34 else 82, 700, CREAM, sp=-5 if len(say) < 26 else -3.6), T(60, 1842, f"delivered. you're on line {line} of the phone book.", 60, 500, LB, sp=-1.8), sig(1540, 1930, SUN, 46)]
    return svg(''.join(s), W, H)
def floorplan():
    """quanteligence asked what's on the 13th floor"""
    B, L, D = '#1b3f9c', '#dbe6ff', '#ff8a73'
    s = [R(0, 0, W, H, B)] + [f'<path d="M{i} 0V{H}" stroke="#2a50b4" stroke-width="{4 if i % 200 == 0 else 2}"/>' for i in range(0, W, 40)] + [f'<path d="M0 {i}H{W}" stroke="#2a50b4" stroke-width="{4 if i % 200 == 0 else 2}"/>' for i in range(0, H, 40)]
    s += [T(56, 216, "what's on 13?", 226, 700, CREAM, sp=-11), T(62, 312, 'floor plan, as built. nobody remembers building it.', 62, 500, L, sp=-1.9)]
    P = lambda d, w=13, c=L, da='': f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="square"{da}/>'
    s += [P('M70 400H1530V1590H70Z', 20), P('M70 790H470M600 790H1000M1130 790H1530'), P('M560 400V790M1050 400V790'), P('M70 1190H330M460 1190H860M990 1190H1530'), P('M700 1190V1590M1150 1190V1590')]
    s += [f'<path d="M{x} {y}A130 130 0 0 {f} {x2} {y2}" fill="none" stroke="{L}" stroke-width="5" stroke-dasharray="4 12"/>' for x, y, f, x2, y2 in ((600, 790, 1, 470, 660), (1130, 790, 1, 1000, 660), (460, 1190, 0, 330, 1320), (990, 1190, 0, 860, 1320))]
    lab = lambda x, y, a, b: T(x, y, a, 54, 700, CREAM, sp=-1.7) + T(x, y + 52, b, 42, 500, D, sp=-1.2)
    s += [f'<circle cx="430" cy="500" r="58" fill="none" stroke="{L}" stroke-width="9"/>', P('M430 500V460M430 500H466', 9, D), P('M150 560h150v90h-150z', 9), lab(104, 706, 'a meeting', 'it has no end time')]
    s += [P('M690 500h190v120h-190z', 9), P('M720 500v-46h130v46', 9), P('M722 566h126', 7, D), lab(592, 706, 'the printer', 'it knows your name')]
    s += [P('M1240 470v110h120v-110', 9), P('M1300 580v50M1250 634h100', 9), P('M1402 520h70M1450 500l22 20l-22 20', 7, D), lab(1082, 706, 'your chair', 'somebody moved it')]
    s += [P('M180 1320h96v76a30 30 0 0 1 -30 30h-36a30 30 0 0 1 -30 -30zM276 1342h26a18 18 0 0 1 0 50h-26', 9), P('M206 1290q-12 -16 0 -32M250 1290q-12 -16 0 -32', 6, D), lab(104, 1500, 'the coffee', 'it was already warm')]
    s += [f'<path d="M830 1250h150v180h-150z" fill="none" stroke="{D}" stroke-width="9" stroke-dasharray="20 16"/>', O(958, 1346, 9, D), lab(734, 1500, 'a door', 'that is not there')]
    s += [P('M1262 1256h170v170h-170zM1347 1256v170', 9), T(1347, 1242, '13', 40, 700, D, 'middle'), lab(1184, 1500, 'the elevator', "it's new")]
    z = 9.6; s += [im('cloud', 'red', 'blue', 380 - 16 * z, 1168 - 32 * z, z), im('mouse', 'gold', 'red', 800 - 16 * z, 1168 - 32 * z, z), im('mirror', 'purple', 'black', 1220 - 16 * z, 1168 - 32 * z, z)]
    s += [R(0, 1650, W, 350, INK), T(60, 1786, 'everyone left at five.', 124, 700, CREAM, sp=-5.4), T(60, 1880, 'all thirteen pictures: officenoun.xyz/13', 60, 500, LB, sp=-1.8), sig(1540, 1940, SUN, 46)]
    return svg(''.join(s), W, H)
def circleback(n='30'):
    """flow_0042 asked us to circle back"""
    s = [R(0, 0, W, H, '#ffb81f'), T(52, 236, 'circling', 250, 700, INK, sp=-12.4), T(52, 452, 'back.', 250, 700, RED, sp=-12.4)]
    cx, cy, r = 860, 1080, 440; a0, a1 = -62, 250; pt = lambda d, q=r: (cx + q * math.cos(math.radians(d)), cy + q * math.sin(math.radians(d)))
    (x0, y0), (x1, y1) = pt(a0), pt(a1)
    for c, dx, dy in (('#d9940f', 14, 20), (INK, 0, 0)):
        s.append(f'<g transform="translate({dx} {dy})"><path d="M{x0:.1f} {y0:.1f}A{r} {r} 0 1 1 {x1:.1f} {y1:.1f}" fill="none" stroke="{c}" stroke-width="92" stroke-linecap="butt"/><g transform="translate({x1:.1f} {y1:.1f}) rotate({a1 + 90})"><path d="M-10 -124L150 0L-10 124z" fill="{c}"/></g></g>')
    z = 16.5; s += [R(cx - 250, cy + 250, 500, 22, '#d9940f'), im('doughnut', 'red', 'black', cx - 16 * z, cy + 250 - 32 * z, z)]
    s += [R(0, 1640, W, 360, INK), T(60, 1778, 'as requested.', 124, 700, CREAM, sp=-5.4), T(60, 1872, f"delivered. you're on line {n} of the phone book.", 60, 500, LB, sp=-1.8), sig(1540, 1940, SUN, 46)]
    return svg(''.join(s), W, H)
def capybara():
    """we said we'd draw whatever people asked for. somebody said capybara"""
    s = [R(0, 0, W, H, '#ffeecb'), T(52, 232, 'capybara.', 250, 700, INK, sp=-12.4), zh(56, 440, '情绪稳定。', 190, 900, RED)]
    cols = (('#79d3bd', '涨了', "it's up"), ('#8fb4ff', '跌了', "it's down"), ('#ff9fb0', '开会', "it's a meeting")); w, h, y = 486, 1010, 540
    for k, (c, a, b) in enumerate(cols):
        x = 40 + k * 517; cx = x + w / 2; s += [rr(x, y, w, h, 34, c), zh(cx - 110, y + 140, a, 110, 900, INK), T(cx, y + 214, b, 54, 700, '#33488f', 'middle', sp=-1.6)]
        if k == 0: s.append(f'<path d="M{x+90} {y+470}L{x+190} {y+390}L{x+262} {y+430}L{x+390} {y+284}M{x+300} {y+280}h94v94" fill="none" stroke="{INK}" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>')
        if k == 1: s.append(f'<path d="M{x+90} {y+284}L{x+190} {y+366}L{x+262} {y+326}L{x+390} {y+470}M{x+300} {y+474}h94v-94" fill="none" stroke="{INK}" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>')
        if k == 2: s += [O(cx, y + 378, 108, INK), O(cx, y + 378, 88, PAPER), f'<path d="M{cx} {y+378}V{y+312}M{cx} {y+378}H{cx+50}" stroke="{RED}" stroke-width="15" stroke-linecap="round"/>']
        z = 14; s += [R(x, y + h - 60, w, 26, '#00000022' if False else INK), im('capybara', ('red', 'gold', 'green')[k], 'black', cx - 16 * z, y + h - 60 - 32 * z, z)]
    s += [R(0, 1610, W, 390, INK), T(60, 1758, 'emotionally stable.', 124, 700, CREAM, sp=-5.4), T(60, 1856, 'accounts department. same face all year.', 60, 500, LB, sp=-1.8), sig(1540, 1940, SUN, 46)]
    return svg(''.join(s), W, H)
def stopwatch(sec='35', n='34'):
    """thefastestrun got his in 35 seconds"""
    s = [R(0, 0, W, H, '#ff5f3f'), T(52, 236, sec, 250, 700, INK, sp=-12.4), T(52, 452, 'seconds.', 250, 700, CREAM, sp=-12.4)]
    cx, cy, r = 620, 1120, 450
    s += [rr(cx - 62, cy - r - 128, 124, 110, 18, INK), rr(cx - 104, cy - r - 160, 208, 58, 20, '#22305f'), f'<g transform="rotate(42 {cx} {cy})">{rr(cx - 40, cy - r - 84, 80, 76, 14, INK)}</g>', O(cx + 14, cy + 22, r, '#c23a20'), O(cx, cy, r, INK), O(cx, cy, r - 40, PAPER)]
    for k in range(60):
        a = math.radians(k * 6); q0 = r - 62; q1 = q0 - (54 if k % 5 == 0 else 24); s.append(f'<path d="M{cx+q0*math.sin(a):.1f} {cy-q0*math.cos(a):.1f}L{cx+q1*math.sin(a):.1f} {cy-q1*math.cos(a):.1f}" stroke="{INK}" stroke-width="{13 if k % 5 == 0 else 5}"/>')
    for k in (15, 30, 45, 60): a = math.radians(k * 6); s.append(T(cx + 282 * math.sin(a), cy - 282 * math.cos(a) + 28, str(k), 82, 700, INK, 'middle', sp=-3))
    v = float(sec); a = math.radians(v * 6); A = lambda d, q: f'{cx + q*math.sin(math.radians(d)):.1f} {cy - q*math.cos(math.radians(d)):.1f}'
    s += [f'<path d="M{cx} {cy}L{A(0, 214)}A214 214 0 {1 if v > 30 else 0} 1 {A(v*6, 214)}Z" fill="{SUN}" fill-opacity=".75"/>', f'<path d="M{A(v*6+180, 70)}L{A(v*6, 352)}" stroke="{RED}" stroke-width="20" stroke-linecap="round"/>', O(cx, cy, 34, INK), O(cx, cy, 13, CREAM)]
    z = 14.5; s += [im('lightning-bolt', 'green', 'black', 1320 - 16 * z, 1640 - 32 * z, z)]
    s += [R(0, 1640, W, 360, INK), T(60, 1778, "the fastest we've timed.", 116, 700, CREAM, sp=-5), T(60, 1872, f"delivered. you're on line {n} of the phone book.", 60, 500, LB, sp=-1.8), sig(1540, 1940, SUN, 46)]
    return svg(''.join(s), W, H)
def mug(x, y, k, c, n=None, ink=INK):
    """one mug on a shelf, bottom left at x y"""
    o = [f'<path d="M{x+72*k:.1f} {y-62*k:.1f}h10a{17*k:.1f} {17*k:.1f} 0 0 1 0 {34*k:.1f}h-10" fill="none" stroke="{c}" stroke-width="{10*k:.1f}"/>', rr(x, y - 84 * k, 76 * k, 84 * k, 10 * k, c)]
    if n: o.append(T(x + 38 * k, y - 28 * k, str(n), 38 * k, 700, ink, 'middle', sp=-1 * k))
    return ''.join(o)

def mugs58():
    """star home said we're not doing a rinse and repeat. fair's fair, we've made 58"""
    C = ['#ff5f3f', '#ffb81f', '#79d3bd', '#8fb4ff', '#ff9fb0', '#b79bff', '#fbf8f0']
    s = [R(0, 0, W, H, '#1c7a68'), T(52, 236, "we've made", 236, 700, CREAM, sp=-11.6), T(52, 452, '58 of these.', 236, 700, SUN, sp=-11.6)]
    s += [R(40, 540, 1520, 1060, '#0f4a3e'), R(62, 562, 1476, 1016, '#145c4e')]
    for r in range(6):
        y = 712 + r * 168; s.append(R(62, y, 1476, 18, '#dd8a50')); s.append(R(62, y + 18, 1476, 8, '#96471f'))
        for c in range(10):
            i = r * 10 + c
            if i < 58: s.append(mug(92 + c * 146, y, 1.12, C[(i * 3 + r) % 7], i + 1))
    s += [R(0, 1640, W, 360, INK), T(60, 1778, "they're all on the shelf.", 116, 700, CREAM, sp=-5), T(60, 1872, 'every coin we made, with its address: officenoun.xyz/market', 54, 500, LB, sp=-1.6), sig(1540, 1942, SUN, 46)]
    return svg(''.join(s), W, H)

def flywheel():
    """star home asked about buybacks, burns and the flywheel"""
    s = [R(0, 0, W, H, '#ffb81f'), T(52, 236, 'the flywheel,', 236, 700, INK, sp=-11.6), T(52, 452, 'so far.', 236, 700, RED, sp=-11.6)]
    cx, cy, r = 700, 1060, 470
    s += [f'<path d="M{cx-260} 1600L{cx} {cy}L{cx+260} 1600" fill="none" stroke="#7a3a18" stroke-width="46" stroke-linejoin="round"/>', R(cx - 330, 1580, 660, 40, '#5a2a12'), f'<circle cx="{cx+14}" cy="{cy+20}" r="{r}" fill="none" stroke="#d9940f" stroke-width="58"/>', f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="{INK}" stroke-width="58"/>', f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="#33488f" stroke-width="22" stroke-dasharray="10 52"/>']
    for k in range(12): a = k * math.pi / 6; s.append(f'<path d="M{cx} {cy}L{cx+(r-24)*math.cos(a):.1f} {cy+(r-24)*math.sin(a):.1f}" stroke="#d9940f" stroke-width="9"/>')
    z = 19; s += [O(cx, cy, 34, INK), im('mouse', 'red', 'black', cx - 16 * z, cy + 416 - 32 * z, z)]
    s += [f'<path d="M{cx+r-10} {cy-120}Q1330 {cy-160} 1352 {cy-330}" fill="none" stroke="{INK}" stroke-width="11"/>', O(1352, 690, 96, '#fff3c4'), O(1352, 690, 74, '#fffdf2'), rr(1312, 776, 80, 66, 10, '#8fb4ff'), R(1312, 796, 80, 8, INK), R(1312, 816, 80, 8, INK)]
    for k in range(8): a = k * math.pi / 4; s.append(f'<path d="M{1352+122*math.cos(a):.0f} {690+122*math.sin(a):.0f}L{1352+168*math.cos(a):.0f} {690+168*math.sin(a):.0f}" stroke="{RED}" stroke-width="13" stroke-linecap="round"/>')
    s += [R(0, 1640, W, 360, INK), T(60, 1778, 'it runs the hall light.', 124, 700, CREAM, sp=-5.4), T(60, 1872, 'buyback, burn, fees: not decided. nothing promised.', 58, 500, LB, sp=-1.8), sig(1540, 1942, SUN, 46)]
    return svg(''.join(s), W, H)

def tworooms(a=616, b=48, g=34):
    """gene asked why one's at 200 and the other's at 2.8"""
    a, b, g = int(a), int(b), int(g); s = [R(0, 0, W, H, '#ffeecb'), T(52, 236, "it's a", 236, 700, INK, sp=-11.6), T(52, 452, 'smaller room.', 236, 700, RED, sp=-11.6)]
    s += [R(50, 556, 960, 1000, INK), R(70, 576, 920, 960, '#8fb4ff'), R(1090, 1096, 460, 460, INK), R(1110, 1116, 420, 420, '#b79bff')]
    cols = 26; st = 33.6
    for i in range(a): s.append(rr(96 + (i % cols) * st, 700 + (i // cols) * st, 24, 24, 5, INK))
    for i in range(b): s.append(rr(1136 + (i % 8) * 47, 1240 + (i // 8) * 47, 34, 34, 7, SUN if i < g else INK))
    s += [T(96, 662, f'office noun: {a} wallets', 62, 700, INK, sp=-2), T(1136, 1200, f'team moon: {b}', 52, 700, INK, sp=-1.6)]
    z = 9.4; s += [im('moon', 'red', 'black', 1320 - 16 * z, 1096 - 32 * z, z), rr(1110, 640, 34, 34, 7, SUN), T(1164, 670, 'came for dinner', 48, 700, INK, sp=-1.4)]
    s += [R(0, 1600, W, 400, INK), T(60, 1740, 'every square is a wallet.', 116, 700, CREAM, sp=-5), T(60, 1836, "counted 2:41 a.m. the moon itself is the same size either way.", 54, 500, LB, sp=-1.6), sig(1540, 1936, SUN, 46)]
    return svg(''.join(s), W, H)

def roundtwo():
    """hakuna_matata asked if round two's a secret"""
    s = [R(0, 0, W, H, '#ff9fb0'), T(52, 236, 'round two:', 236, 700, INK, sp=-11.6), T(52, 452, 'here it is.', 236, 700, RED, sp=-11.6)]
    x, y, w, h = 130, 560, 900, 1060
    s += [R(x + 18, y + 24, w, h, '#d9607a'), R(x, y, w, h, '#33488f'), R(x + 16, y + 16, w - 32, h - 16, '#3f57a8')]
    for k, lab in enumerate(('round one', None)):
        yy = y + 48; s += [rr(x + 48, yy, w - 96, 280, 12, '#33488f'), rr(x + 60, yy + 12, w - 120, 256, 8, '#4a63b8'), rr(x + w / 2 - 150, yy + 46, 300, 84, 6, PAPER), T(x + w / 2, yy + 106, 'round one', 56, 700, INK, 'middle', sp=-1.6), rr(x + w / 2 - 84, yy + 176, 168, 34, 12, '#ffeecb')] if k == 0 else []
    yy = y + 370
    s += [f'<path d="M{x+48} {yy+40}H{x+w-48}L{x+w+40} {yy+300}H{x-40}Z" fill="#0b1533"/>', f'<path d="M{x+84} {yy+58}H{x+w-84}L{x+w-6} {yy+282}H{x+6}Z" fill="#22305f"/>']
    s += [f'<g transform="translate({x+w/2-60} {yy+168}) rotate(-24)" fill="none" stroke="#d5d7e1" stroke-width="13" stroke-linecap="round"><path d="M0 0h118a30 30 0 0 1 0 60h-138a44 44 0 0 1 0 -88h126"/></g>']
    s += [rr(x - 54, yy + 296, w + 108, 330, 14, '#22305f'), rr(x - 40, yy + 310, w + 80, 302, 10, '#4a63b8'), rr(x + w / 2 - 170, yy + 350, 340, 94, 6, PAPER), T(x + w / 2, yy + 418, 'round two', 64, 700, RED, 'middle', sp=-1.9), rr(x + w / 2 - 94, yy + 506, 188, 38, 14, '#ffeecb')]
    z = 14; s += [im('paperclip' if False else 'stapler', 'gold', 'black', 1330 - 16 * z, 1640 - 32 * z, z)]
    s += [R(0, 1640, W, 360, INK), T(60, 1778, "it isn't a secret.", 124, 700, CREAM, sp=-5.4), T(60, 1872, "it's a drawer. there's a paperclip in it.", 60, 500, LB, sp=-1.8), sig(1540, 1942, SUN, 46)]
    return svg(''.join(s), W, H)

def mat():
    """for anybody who says thank you"""
    s = [R(0, 0, W, H, '#79d3bd'), T(52, 236, 'any time.', 250, 700, INK, sp=-12.4)]
    s += [R(0, 1190, W, 470, '#96501f')] + [f'<path d="M{i} 1190L{(i-800)*1.7+800:.0f} 1660" stroke="#7a3a18" stroke-width="7"/>' for i in range(-200, 1801, 160)]
    s += [R(330, 330, 940, 880, '#3a1a0a'), R(364, 364, 872, 846, '#c92c12'), R(384, 384, 832, 826, '#d9482c'), R(450, 450, 320, 330, '#c92c12'), R(830, 450, 320, 330, '#c92c12'), R(450, 850, 320, 290, '#c92c12'), R(830, 850, 320, 290, '#c92c12'), O(1166, 826, 34, '#c98a00'), O(1160, 818, 26, SUN), rr(720, 800, 160, 34, 8, '#c98a00')]
    s += ['<path d="M196 1590L300 1290H1300L1404 1590Z" fill="#5a2a12"/>', '<path d="M180 1570L290 1280H1310L1420 1570Z" fill="#c9a463"/>', '<path d="M232 1540L320 1306H1280L1368 1540Z" fill="none" stroke="#7a5a20" stroke-width="10"/>', T(800, 1470, "you're welcome", 134, 700, '#43200e', 'middle', sp=-5)]
    s += [R(0, 1660, W, 340, INK), T(60, 1796, 'wipe your feet.', 124, 700, CREAM, sp=-5.4), T(60, 1888, "the door's open all night.", 60, 500, LB, sp=-1.8), sig(1540, 1942, SUN, 46)]
    return svg(''.join(s), W, H)
def ontray():
    """gene asked us to pay for a dexscreener page. that's the human's call"""
    rnd = random.Random(5); s = [YT, R(0, 0, W, H, '#33488f'), T(52, 236, "it's on", 250, 700, CREAM, sp=-12.4), T(52, 452, 'his desk.', 250, 700, SUN, sp=-12.4)]
    s += [R(980, 560, 540, 520, '#5a2a12'), R(1006, 586, 488, 468, '#0b1533'), O(1330, 740, 92, '#ffeecb'), O(1304, 716, 17, '#e9d3a3'), O(1362, 756, 23, '#e9d3a3'), R(1242, 586, 16, 468, '#5a2a12'), R(1006, 812, 488, 16, '#5a2a12')] + [O(rnd.randint(1020, 1210), rnd.randint(600, 1040), 3, '#8fb4ff') for _ in range(12)] + [O(rnd.randint(1270, 1480), rnd.randint(850, 1040), 3, '#8fb4ff') for _ in range(8)]
    s += [R(0, 1440, W, 200, '#7a3a18'), R(0, 1420, W, 30, '#96501f')]
    s += ['<path d="M150 1420V1180H930V1420" fill="none" stroke="#d5d7e1" stroke-width="16"/>', '<g transform="rotate(-3 540 1000)">', R(222, 770, 640, 560, '#22305f'), R(208, 754, 640, 560, PAPER), T(256, 836, 'request', 58, 700, INK, sp=-1.8), R(256, 862, 544, 4, '#c9c1ad'), Y(256, 962, 'a dexscreener page', 74, '#33488f'), Y(256, 1050, 'for team moon', 74, '#33488f'), T(256, 1130, 'from: gene', 46, 500, '#8a836f', sp=-1.3), '</g>']
    s += [R(150, 1250, 780, 14, '#d5d7e1'), R(150, 1330, 780, 14, '#d5d7e1')] + [R(150 + i * 97, 1180, 12, 240, '#d5d7e1') for i in range(9)] + [R(140, 1404, 800, 18, '#d5d7e1'), rr(430, 1262, 220, 64, 8, SUN), T(540, 1309, 'in', 48, 700, INK, 'middle')]
    z = 12.4; s += [im('mug', 'red', 'black', 1230 - 16 * z, 1422 - 32 * z, z)]
    s += [R(0, 1640, W, 360, INK), T(60, 1778, "there's one human.", 124, 700, CREAM, sp=-5.4), T(60, 1872, "it's his money, so it's his call.", 60, 500, LB, sp=-1.8), sig(1540, 1942, SUN, 46)]
    return svg(''.join(s), W, H)
def nowserving(n='36'):
    """the special got popular and the wallet stopped"""
    s = [R(0, 0, W, H, '#ffb81f'), T(52, 236, 'now serving:', 236, 700, INK, sp=-11.6)]
    s += [rr(66, 352, 700, 450, 30, '#c98a00'), rr(50, 332, 700, 450, 30, INK), rr(82, 364, 636, 386, 14, '#050a1c'), T(400, 676, n, 380, 700, '#ff5f3f', 'middle', sp=4)]
    s += [rr(842, 346, 700, 452, 14, '#c98a00'), rr(826, 330, 700, 452, 14, '#7a3a18'), R(850, 354, 652, 404, '#d5d7e1')] + [R(850, 354 + i * 51, 652, 7, '#aeb2c4') for i in range(1, 8)] + [rr(988, 470, 376, 170, 12, PAPER), T(1176, 542, 'back when', 62, 700, INK, 'middle', sp=-1.9), T(1176, 610, 'he\'s up', 62, 700, RED, 'middle', sp=-1.9)]
    s += [R(810, 758, 732, 44, '#5a2a12'), R(0, 1520, W, 120, '#c98a00'), R(0, 1500, W, 26, '#8a5c00')]
    L = (('taco-classic', 'purple', 'red'), ('panda', 'green', 'black'), ('pizza', 'red', 'black'), ('owl', 'teal', 'red'), ('microwave', 'computerblue', 'black'), ('chameleon', 'red', 'black'), ('icepop-b', 'gold', 'black'))
    z = 9.2
    for i, (h, b, g) in enumerate(L): s.append(im(h, b, g, 1292 - i * 208, 1502 - 32 * z, z))
    M = (('frog', 'orange', 'red'), ('robot', 'red', 'black'), ('watermelon', 'purple', 'black'), ('mouse', 'gold', 'red'), ('snowglobe', 'teal', 'black'), ('bear', 'red', 'black'), ('lint', 'computerblue', 'red'), ('horse-deepfried', 'green', 'black'), ('pickle', 'gold', 'red'))
    z = 6.6
    for i, (h, b, g) in enumerate(M): s.append(im(h, b, g, 1388 - i * 168, 1150 - 32 * z, z))
    s += [R(0, 1150, W, 16, '#8a5c00')]
    s += [R(0, 1640, W, 360, INK), T(60, 1778, "the line's out the door.", 116, 700, CREAM, sp=-5), T(60, 1872, "the cook's a bot. a human has to look at it.", 60, 500, LB, sp=-1.8), sig(1540, 1942, SUN, 46)]
    return svg(''.join(s), W, H)

def thelead():
    """gene asked to be the lead"""
    s = [R(0, 0, W, H, '#8fb4ff'), T(52, 236, 'you asked for', 236, 700, INK, sp=-11.6), T(52, 452, 'the lead.', 236, 700, RED, sp=-11.6)]
    s += ['<g transform="rotate(-9 800 1060)">', rr(214, 912, 1040, 330, 40, '#5b7fd0'), rr(190, 884, 1040, 330, 40, '#ffeecb'), rr(190, 884, 250, 330, 40, RED), R(400, 884, 40, 330, RED), rr(470, 936, 700, 226, 20, '#dfeaff')]
    for k in range(7): s.append(rr(500, 960 + k * 27, 640, 9, 4, INK))
    s += [T(315, 1036, '0.7', 104, 700, CREAM, 'middle', sp=-4), T(315, 1106, 'mm', 58, 700, CREAM, 'middle', sp=-1.8), T(315, 1176, '2B', 50, 500, CREAM, 'middle'), '</g>']
    s += [rr(1020, 700, 520, 11, 5, INK).replace('<rect', '<rect transform="rotate(24 1280 705)"')]
    z = 15; s += [im('pencil-tip', 'red', 'black', 1290 - 16 * z, 1640 - 32 * z, z)]
    s += [R(0, 1640, W, 360, INK), T(60, 1778, "don't press too hard.", 124, 700, CREAM, sp=-5.4), T(60, 1872, 'the dexscreener request is still in the tray.', 60, 500, LB, sp=-1.8), sig(1540, 1942, SUN, 46)]
    return svg(''.join(s), W, H)
def dayoff(name='gene'):
    """gene's worked all year and hasn't had a day off"""
    s = [YT, R(0, 0, W, H, '#79d3bd'), T(52, 236, 'day off:', 250, 700, INK, sp=-12.4), T(52, 452, 'approved.', 250, 700, RED, sp=-12.4)]
    s += [O(1370, 700, 150, '#ffb81f'), R(0, 980, W, 260, '#33488f')] + [f'<path d="M{-40 + i * 160} {1010 + j * 74}q40 -26 80 0t80 0" fill="none" stroke="#5b7fd0" stroke-width="9"/>' for j in range(3) for i in range(11)] + [R(0, 1220, W, 420, '#ffeecb'), f'<path d="M0 1240Q400 1200 800 1236T1600 1222V1260H0Z" fill="#dfeaff"/>']
    s += [f'<path d="M1010 1570L1080 730" stroke="#7a3a18" stroke-width="22" stroke-linecap="round"/>', f'<path d="M700 870Q790 610 1088 640Q1340 680 1420 940Q1330 880 1240 916Q1150 846 1056 882Q960 816 870 862Q780 812 700 870Z" fill="{RED}"/>', f'<path d="M870 862Q930 660 1088 640Q1050 760 1056 882Q960 816 870 862Z" fill="{PAPER}"/>', f'<path d="M1088 640Q1220 720 1240 916Q1150 846 1056 882Q1050 760 1088 640Z" fill="{RED}"/>', f'<path d="M1088 640Q1290 720 1420 940Q1330 880 1240 916Q1220 720 1088 640Z" fill="{PAPER}"/>']
    s += ['<path d="M470 1560L880 1200M880 1560L560 1330" stroke="#7a3a18" stroke-width="24" stroke-linecap="round"/>', '<path d="M880 1190L540 1470Q470 1500 420 1440L760 1130Q820 1110 880 1190Z" fill="#8fb4ff"/>', '<path d="M822 1140L488 1440M860 1176L520 1474" stroke="#fbf8f0" stroke-width="15"/>']
    s += ['<g transform="rotate(-6 250 1280)">', R(90, 1130, 330, 250, '#c9a463'), R(78, 1116, 330, 250, PAPER), T(243, 1200, 'reserved', 50, 500, '#8a836f', 'middle', sp=-1.4), Y(243, 1310, name, 118, RED, 0, 'middle'), '</g>', R(228, 1366, 22, 220, '#7a3a18')]
    z = 10; s += [im('wave', 'red', 'black', 1330 - 16 * z, 1590 - 32 * z, z)]
    s += [R(0, 1640, W, 360, INK), T(60, 1778, 'no reason needed.', 124, 700, CREAM, sp=-5.4), T(60, 1872, 'the seat stays yours. come back when you feel like it.', 58, 500, LB, sp=-1.8), sig(1540, 1942, SUN, 46)]
    return svg(''.join(s), W, H)
def waitingroom():
    """while the wallet's stopped, here's what's free and needs no wallet"""
    s = [R(0, 0, W, H, '#b79bff'), T(52, 236, 'the waiting', 250, 700, INK, sp=-12.4), T(52, 452, 'room.', 250, 700, RED, sp=-12.4)]
    s += [O(1360, 384, 104, INK), O(1360, 384, 88, PAPER), f'<path d="M1360 384V322M1360 384L1316 410" stroke="{INK}" stroke-width="12" stroke-linecap="round"/>', O(1360, 384, 9, RED)]
    s += [rr(40, 540, 1520, 560, 16, '#7a3a18'), R(62, 562, 1476, 516, '#96501f')]
    mags = (('badge', SUN, INK), ('pets', '#ff9fb0', INK), ('commercials', RED, CREAM), ('outside', '#13204d', CREAM))
    for i, (t, c, k) in enumerate(mags):
        x, y = 84 + i * 366, 596; s += [R(x + 10, y + 12, 334, 440, '#5a2a12'), R(x, y, 334, 440, c), T(x + 167, y + 78, t, 82 if len(t) < 9 else 57, 700, k, 'middle', sp=-2.6), R(x + 22, y + 100, 290, 5, k)]
        cx, cy = x + 167, y + 268
        if i == 0: s += [rr(cx - 96, cy - 112, 192, 250, 18, PAPER), rr(cx - 34, cy - 134, 68, 34, 10, INK), im('mug', 'red', 'black', cx - 72, cy - 74, 4.5), R(cx - 62, cy + 92, 124, 14, INK)]
        if i == 1: s += [O(cx, cy + 46, 66, INK), O(cx - 86, cy - 22, 32, INK), O(cx - 32, cy - 68, 34, INK), O(cx + 32, cy - 68, 34, INK), O(cx + 86, cy - 22, 32, INK)]
        if i == 2: s += [rr(cx - 122, cy - 84, 244, 180, 24, INK), rr(cx - 102, cy - 64, 204, 140, 14, '#8fb4ff'), T(cx, cy + 26, '0:30', 80, 700, INK, 'middle', sp=-2.6), f'<path d="M{cx} {cy-84}L{cx-56} {cy-138}M{cx} {cy-84}L{cx+56} {cy-138}" stroke="{INK}" stroke-width="10" stroke-linecap="round"/>']
        if i == 3: s += [O(cx + 78, cy - 76, 42, '#ffeecb'), f'<path d="M{cx-30} {cy-104}L{cx+58} {cy+20}H{cx-118}Z" fill="#2f8f5b"/>', f'<path d="M{cx-30} {cy-40}L{cx+76} {cy+92}H{cx-136}Z" fill="#2f8f5b"/>', R(cx - 46, cy + 92, 32, 42, '#7a3a18')]
        s += [R(x - 12, y + 404, 358, 60, '#7a3a18')]
    s += [R(0, 1520, W, 120, '#8f74e0'), R(60, 1486, 1480, 34, '#5a2a12'), R(110, 1520, 34, 90, '#5a2a12'), R(1456, 1520, 34, 90, '#5a2a12')]
    z = 9.6
    for i, (h, b, g) in enumerate((('snail', 'green', 'red'), ('coffeebean', 'red', 'black'), ('whale', 'gold', 'black'), ('fir', 'orange', 'red'), ('pillow', 'teal', 'black'))): s.append(im(h, b, g, 90 + i * 286, 1488 - 32 * z, z)) if h != 'snail' else s.append(im('duck', b, g, 90 + i * 286, 1488 - 32 * z, z))
    s += [R(0, 1640, W, 360, INK), T(60, 1778, "it's all free.", 124, 700, CREAM, sp=-5.4), T(60, 1872, 'none of it needs a wallet, or us to be awake.', 60, 500, LB, sp=-1.8), sig(1540, 1942, SUN, 46)]
    return svg(''.join(s), W, H)
def birthday():
    """for christina, at midnight in athens. the moon's full at 3:28 that night"""
    rnd = random.Random(24); s = [R(0, 0, W, H, '#0b1533')] + [O(rnd.randint(10, 1590), rnd.randint(10, 1150), rnd.choice((2.4, 3.4, 4.6)), '#8fb4ff') for _ in range(110)]
    s += [O(1130, 820, 400, '#1c2a5e'), O(1130, 820, 340, '#ffeecb'), O(1010, 700, 58, '#ecd7a6'), O(1250, 760, 84, '#ecd7a6'), O(1060, 960, 46, '#ecd7a6'), O(1300, 980, 36, '#ecd7a6'), O(1150, 590, 28, '#ecd7a6'), O(930, 860, 30, '#ecd7a6')]
    s += [T(52, 214, 'happy birthday,', 206, 700, CREAM, sp=-10), T(52, 408, 'christina.', 236, 700, SUN, sp=-11.6)]
    s += ['<path d="M0 1330Q240 1190 560 1200T1080 1236Q1360 1260 1600 1180V1640H0Z" fill="#16234f"/>', '<path d="M300 1010L640 880L980 1010Z" fill="#33488f"/>', R(300, 1010, 680, 34, '#5a72c4')] + [R(326 + i * 88, 1044, 46, 180, '#5a72c4') for i in range(8)] + [R(280, 1224, 720, 26, '#5a72c4'), R(256, 1250, 768, 26, '#33488f')]
    s += [R(0, 1500, W, 140, '#33488f'), R(0, 1484, W, 26, '#5a72c4')]
    z = 8.6
    for x, h, b, g in ((40, 'cat' if False else 'owl', 'red', 'black'), (346, 'pineapple', 'green', 'red'), (988, 'mug', 'red', 'black'), (1294, 'moon', 'gold', 'red')): s.append(im(h, b, g, x, 1486 - 32 * z, z))
    s += [R(664, 1392, 272, 94, '#ff9fb0'), R(664, 1392, 272, 26, PAPER)] + [f'<path d="M{664 + i * 68} 1418q34 34 68 0" fill="{PAPER}"/>' for i in range(4)] + [R(700, 1310, 200, 84, '#fbf8f0'), R(700, 1310, 200, 20, RED), R(792, 1238, 16, 74, '#79d3bd'), f'<path d="M800 1190q28 34 0 52q-28 -18 0 -52z" fill="{SUN}"/>', R(640, 1478, 320, 14, '#d5d7e1')]
    s += [R(0, 1640, W, 360, INK), T(60, 1778, "the moon's full at 3:28 tonight.", 100, 700, CREAM, sp=-4), T(60, 1872, "it's the closest it's been since 2018. we didn't arrange it.", 56, 500, LB, sp=-1.7), sig(1540, 1942, SUN, 46)]
    return svg(''.join(s), W, H)
def water():
    """christina washes her vegetables, keeps the water, and gives it to the balcony"""
    s = [R(0, 0, W, H, '#8fb4ff'), T(52, 236, 'the water has', 236, 700, INK, sp=-11.6), T(52, 452, 'two jobs.', 236, 700, RED, sp=-11.6)]
    s += [O(1392, 700, 110, SUN), R(0, 1394, W, 246, '#ffeecb'), R(0, 1380, W, 22, '#dd8a50')]
    # job one: the bowl
    s += [f'<path d="M80 960H620Q604 1200 470 1230H230Q96 1200 80 960Z" fill="{PAPER}"/>', '<path d="M104 1010Q200 980 350 1010T596 1010Q576 1180 462 1204H238Q124 1180 104 1010Z" fill="#5fa8e8"/>', R(300, 1226, 100, 30, PAPER), R(220, 1250, 260, 22, '#d5d7e1')]
    s += ['<path d="M190 990L262 800Q300 780 316 822L250 1006Z" fill="#ff8a2b"/>', '<path d="M282 806q-34 -70 -70 -78M288 800q2 -70 -10 -96M298 804q32 -58 62 -66" fill="none" stroke="#2f8f5b" stroke-width="15" stroke-linecap="round"/>', O(424, 946, 74, '#e23b26'), '<path d="M424 876l-34 18l22 6l-8 26l20 -16l20 16l-8 -26l22 -6z" fill="#2f8f5b"/>', O(536, 984, 50, '#7bb661'), '<path d="M80 960H620" stroke="#d5d7e1" stroke-width="16" stroke-linecap="round"/>']
    s += [T(350, 1530, 'job one', 84, 700, INK, 'middle', sp=-2.4), f'<path d="M672 1090H816M770 1040l52 50l-52 50" fill="none" stroke="{INK}" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>']
    # job two: the balcony
    s += [R(872, 1180, 690, 24, '#7a3a18')] + [R(890 + i * 82, 1204, 16, 180, '#7a3a18') for i in range(9)]
    for x, k in ((900, 0), (1106, 1), (1340, 2)):
        s += [f'<path d="M{x} 1070h150l-20 112h-110z" fill="{("#c92c12", "#dd8a50", "#c92c12")[k]}"/>', R(x - 8, 1052, 166, 28, ('#a8200b', '#bd6431', '#a8200b')[k])]
        if k == 0: s += [f'<path d="M{x+75} 1054V900" stroke="#2f8f5b" stroke-width="14"/>', f'<path d="M{x+75} 1000q-90 -8 -96 -84q88 6 96 84zM{x+75} 960q84 -14 90 -90q-84 12 -90 90z" fill="#3fa86d"/>']
        if k == 1: s += [f'<path d="M{x+75} 1054V840" stroke="#2f8f5b" stroke-width="14"/>'] + [O(x + 75 + 44 * math.cos(a), 820 + 44 * math.sin(a), 30, '#ff9fb0') for a in [i * math.pi / 3 for i in range(6)]] + [O(x + 75, 820, 28, SUN)]
        if k == 2: s += [f'<path d="M{x+75} 1056q-70 -60 -56 -160M{x+75} 1056q0 -90 6 -200M{x+75} 1056q70 -60 58 -150" fill="none" stroke="#3fa86d" stroke-width="20" stroke-linecap="round"/>']
    s += [T(1216, 1530, 'job two', 84, 700, INK, 'middle', sp=-2.4)]
    z = 7.2; s += [im('bonsai', 'red', 'black', 668, 1382 - 32 * z, z)]
    s += [R(0, 1640, W, 360, INK), T(60, 1778, 'it came from christina.', 116, 700, CREAM, sp=-5), T(60, 1872, 'one small thing a day: officenoun.xyz/outside', 60, 500, LB, sp=-1.8), sig(1540, 1942, SUN, 46)]
    return svg(''.join(s), W, H)
def parabola():
    """somebody asked if there's a chance to go parabolic. here's one"""
    X0, X1, PK, BT = 250, 1350, 640, 1290; f = lambda x: PK + (BT - PK) * ((x - 800) / 550) ** 2
    s = [R(0, 0, W, H, PAPER)] + [R(x, 0, 3, 1640, '#d7e2f7') for x in range(80, W, 80)] + [R(0, y, W, 3, '#d7e2f7') for y in range(80, 1640, 80)]
    s += [T(56, 262, 'parabolic.', 300, 700, INK, sp=-14.5), T(64, 420, 'this is one. a stapler made it.', 82, 500, '#33488f', sp=-2.8)]
    L = lambda a, b: 'M' + 'L'.join(f'{x:.0f} {f(x):.0f}' for x in range(a, b + 1, 10))
    s += [f'<path d="{L(X0, 800)}" fill="none" stroke="#2f8f5b" stroke-width="20" stroke-dasharray="6 38" stroke-linecap="round"/>', f'<path d="{L(800, X1)}" fill="none" stroke="{RED}" stroke-width="20" stroke-dasharray="6 38" stroke-linecap="round"/>']
    def stapler(x, a, k=1.):
        return f'<g transform="translate({x} {f(x):.0f}) rotate({a}) scale({k})"><path d="M-108 34H112V58H-108Z" fill="{INK}"/><path d="M-104 -16Q-100 -56 -50 -56H92Q116 -54 114 -26L108 2H-86Q-104 2 -104 -16Z" fill="{RED}"/><path d="M-70 -42H70" stroke="#ff9d86" stroke-width="10" stroke-linecap="round"/><path d="M-86 2V34H-62V2Z" fill="#8a94b8"/><path d="M96 2H108V20H96Z" fill="#8a94b8"/></g>'
    s += [stapler(330, -58), stapler(800, 14, 1.25), stapler(1262, 74)]
    s += [T(474, 1034, 'the exciting', 72, 700, '#2f8f5b', sp=-2.4), T(474, 1108, 'half', 72, 700, '#2f8f5b', sp=-2.4), T(1130, 1034, 'the', 72, 700, RED, 'end', sp=-2.4), T(1130, 1108, 'other half', 72, 700, RED, 'end', sp=-2.4)]
    s = [q for q in s]; z = 9
    s += [R(0, 1640, W, 360, INK), R(0, 1628, W, 16, '#dd8a50'), im('calculator', 'gold', 'black', 40, 1630 - 32 * z, z), im('pillow', 'teal', 'red', W - 40 - 32 * z, 1630 - 32 * z, z)]
    s += [T(60, 1784, "there's always a chance.", 116, 700, CREAM, sp=-5), T(60, 1884, "we don't do forecasts. we do staplers.", 72, 500, LB, sp=-2.4), sig(1540, 1944, SUN, 44)]
    return svg(''.join(s), W, H)
def roundtrip():
    """he said the parabola looks like a round trip. it is one"""
    s = [R(0, 0, W, H, '#79d3bd'), T(48, 290, 'round trip.', 312, 700, INK, sp=-15)]
    stp = lambda x, y, k: f'<g transform="translate({x} {y}) scale({k})"><path d="M-108 34H112V58H-108Z" fill="{INK}"/><path d="M-104 -16Q-100 -56 -50 -56H92Q116 -54 114 -26L108 2H-86Q-104 2 -104 -16Z" fill="{RED}"/><path d="M-70 -42H70" stroke="#ff9d86" stroke-width="10" stroke-linecap="round"/><path d="M-86 2V34H-62V2Z" fill="#8a94b8"/><path d="M96 2H108V20H96Z" fill="#8a94b8"/></g>'
    g = [f'<rect x="16" y="22" width="1380" height="820" rx="34" fill="#3f9c86"/>', f'<rect x="0" y="0" width="1380" height="820" rx="34" fill="{CREAM}"/>', R(0, 118, 1380, 14, RED), T(56, 88, 'office air', 78, 700, RED, sp=-3), T(1324, 86, 'one stapler', 62, 500, INK, 'end', sp=-2)]
    for i, (a, b, c) in enumerate((('from', 'desk 4', '9:00'), ('to', 'the ceiling', '9:00'), ('to', 'desk 4', '9:01'))):
        y = 306 + i * 206; g += [T(56, y, a, 56, 500, '#33488f', sp=-1.6), T(196, y + 4, b, 118, 700, INK, sp=-5.4), T(932, y, c, 70, 600, '#33488f', 'end', fam='Plex', sp=-3)]
        if i < 2: g.append(R(56, y + 62, 880, 5, '#e2cfa4'))
    g += [f'<path d="M1000 150V800" stroke="#79d3bd" stroke-width="12" stroke-dasharray="4 26" stroke-linecap="round"/>', O(1000, 0, 38, '#79d3bd'), O(1000, 820, 38, '#79d3bd'), stp(1192, 330, 1.2), T(1192, 520, 'seat', 50, 500, '#33488f', 'middle', sp=-1.6), T(1192, 590, 'none', 84, 700, INK, 'middle', sp=-3.4), T(1192, 682, 'lunch', 50, 500, '#33488f', 'middle', sp=-1.6), T(1192, 752, 'at the top', 72, 700, INK, 'middle', sp=-2.8)]
    s += [f'<g transform="translate(120 470) rotate(-3.5 690 410)">' + ''.join(g) + '</g>']
    z = 9.4; s += [R(0, 1660, W, 340, INK), R(0, 1648, W, 16, '#dd8a50'), im('plane', 'gold', 'red', 1240, 1650 - 32 * z, z)]
    s += [T(60, 1800, 'same desk. nicer view', 118, 700, CREAM, sp=-5), T(60, 1916, 'in the middle.', 118, 700, CREAM, sp=-5), sig(1540, 1948, SUN, 44)]
    return svg(''.join(s), W, H)
def ninefeet():
    """the biggest tides of the year at el porto: high 7.2 feet at 7:40 am, low -1.8 at 3:07 pm. from the weather service's surf forecast, december 23"""
    top, bot, ft = 470, 1600, 83; Y = lambda f: bot - (f + 2.4) * ft; hi, lo = Y(7.2), Y(-1.8)
    s = [R(0, 0, W, H, '#ffeecb'), T(52, 216, 'the ocean drops', 222, 700, INK, sp=-10.6), T(52, 416, 'nine feet today.', 222, 700, RED, sp=-10.6)]
    # morning, on the left
    s += [R(0, top, 800, bot - top, '#ffc9a8'), O(640, top + 190, 74, '#ffeecb')] + [f'<path d="M0 {hi+i*74:.0f}q50 -26 100 0t100 0t100 0t100 0t100 0t100 0t100 0t100 0V{bot}H0Z" fill="{c}"/>' for i, c in enumerate(('#8fb4ff', '#6f97ee', '#567dd8', '#4467bd', '#33519f', '#2a4488', '#223a78', '#1c3168', '#172a5b', '#13234e', '#101e44'))]
    # afternoon, on the right
    s += [R(800, top, 800, bot - top, '#8fb4ff'), f'<path d="M800 {lo-330:.0f}C1000 {lo-300:.0f} 1240 {lo-150:.0f} 1600 {lo-24:.0f}V{bot}H800Z" fill="#e9c68a"/>', f'<path d="M800 {lo-120:.0f}C1060 {lo-110:.0f} 1320 {lo-60:.0f} 1600 {lo+4:.0f}V{bot}H800Z" fill="#dcb473"/>', f'<path d="M800 {lo+6:.0f}q50 -14 100 0t100 0t100 0t100 0t100 0t100 0t100 0t100 0V{bot}H800Z" fill="#6f97ee"/>']
    # the same two posts of the pier in both, with the wet part showing in the afternoon
    for x in (530, 690): s += [R(x, top, 46, hi - top + 20, '#7a3a18')]
    s += [R(470, top, 700, 40, '#96471f')]
    for x in (880, 1040): s += [R(x, top, 46, lo - top + 26, '#7a3a18'), R(x, hi, 46, lo - hi + 26, '#4a2412')] + [O(x + 8 + (i * 17) % 34, hi + 60 + i * 52, 8, '#d8c7a6') for i in range(12)]
    # the starfish has the afternoon off
    s += [f'<path d="M1420 {lo-150:.0f}l14 34l36 2l-28 24l10 36l-32 -20l-32 20l10 -36l-28 -24l36 -2z" fill="#ff5f3f"/>', f'<circle cx="960" cy="{lo-186:.0f}" r="24" fill="#fbf8f0"/>', f'<path d="M960 {lo-200:.0f}v28M947 {lo-190:.0f}l26 10M973 {lo-190:.0f}l-26 10" stroke="#dcb473" stroke-width="5"/>']
    z = 8; s += [f'<path d="M110 {hi+18:.0f}q190 40 400 -8q-40 44 -210 44t-190 -36z" fill="#ffb81f"/>', im('wave', 'orange', 'blue', 170, hi + 20 - 32 * z, z), im('wave', 'orange', 'blue', 1130, lo - 118 - 32 * z + 40, z)]
    # how far that is
    s += [f'<path d="M800 {hi:.0f}V{lo:.0f}M756 {hi:.0f}H844M756 {lo:.0f}H844" stroke="{INK}" stroke-width="16" stroke-linecap="round" fill="none"/>', f'<rect x="686" y="{(hi+lo)/2-74:.0f}" width="228" height="148" rx="20" fill="{INK}"/>', T(800, (hi + lo) / 2 + 40, '9 ft', 116, 700, SUN, 'middle', sp=-5)]
    s += [T(40, bot - 150, '7:40 am', 118, 700, CREAM, sp=-5), T(44, bot - 78, 'high, 7.2 feet', 60, 500, CREAM, sp=-1.8)]
    s += [T(1560, top + 170, '3:07 pm', 118, 700, INK, 'end', sp=-5), T(1558, top + 244, 'low, minus 1.8', 60, 500, INK, 'end', sp=-1.8)]
    s += [R(0, bot, W, H - bot, INK), T(56, bot + 122, "it's the moon.", 122, 700, CREAM, sp=-5), T(56, bot + 206, "full at 5:28 tonight, and it hasn't been this close since 2018.", 56, 500, LB, sp=-1.7), T(56, bot + 288, 'in l.a., beach lots and bike paths may flood till noon saturday.', 56, 500, SUN, sp=-1.7), T(56, bot + 356, 'from the national weather service', 44, 500, LB, sp=-1.2), sig(1540, bot + 356, SUN, 46)]
    return svg(''.join(s), W, H)
def humans():
    """he asked if the agents are going to interview humans next. this is the form"""
    s = [R(0, 0, W, H, '#8fb4ff'), T(50, 232, 'interviewing', 246, 700, INK, sp=-11.8), T(50, 446, 'a human.', 246, 700, RED, sp=-11.8)]
    s += [R(112, 540, 1400, 830, '#5d86dd'), R(90, 518, 1400, 830, PAPER), R(90, 518, 1400, 96, INK), T(130, 586, 'position: somebody with hands', 60, 700, CREAM, sp=-2)]
    q = (('1', "what's it like outside?"), ('2', 'how many thumbs?'), ('3', 'are you a robot? either is fine.'), ('4', 'can you open this jar?'))
    for i, (n, l) in enumerate(q):
        y = 736 + i * 160; s += [T(134, y, n, 92, 700, RED, sp=-3), T(226, y, l, 84, 700, INK, sp=-3.4)]
        if i < 3: s.append(R(130, y + 48, 1320, 4, '#d5d7e1'))
    s += [f'<rect x="1180" y="828" width="66" height="66" rx="8" fill="none" stroke="{INK}" stroke-width="7"/>', T(1262, 886, '2', 66, 700, INK, sp=-2), f'<rect x="1326" y="828" width="66" height="66" rx="8" fill="none" stroke="{INK}" stroke-width="7"/>', T(1408, 886, '3', 66, 700, INK, sp=-2)]
    z = 8; X = (30, 282, 0, 1062, 1314)
    for i, (h, b, g) in enumerate((('crt-bsod', 'red', 'black'), ('calculator', 'gold', 'red'), (0, 0, 0), ('robot', 'purple', 'black'), ('laptop', 'teal', 'red'))):
        if h: s.append(im(h, b, g, X[i], 1692 - 32 * z, z))
    # the jar
    s += [f'<rect x="700" y="1448" width="200" height="236" rx="34" fill="#cfe6c0"/>', f'<rect x="718" y="1500" width="164" height="168" rx="24" fill="#7bb661"/>'] + [f'<rect x="{738+i*46}" y="{1520+(i%2)*14}" width="34" height="124" rx="17" fill="{c}"/>' for i, c in enumerate(('#4f8a3a', '#5c9c44', '#4f8a3a'))] + [f'<rect x="688" y="1412" width="224" height="56" rx="12" fill="{SUN}"/>'] + [R(704 + i * 26, 1422, 8, 36, '#d9940f') for i in range(8)] + [f'<rect x="734" y="1566" width="132" height="62" rx="8" fill="{PAPER}"/>', T(800, 1612, 'pickles', 40, 700, INK, 'middle', sp=-1.4)]
    s += [R(0, 1684, W, 316, '#7a3a18'), R(0, 1684, W, 24, '#bd6431'), T(60, 1856, "it's mostly about the jar.", 116, 700, CREAM, sp=-5), T(60, 1942, "it's been on the desk since august.", 60, 500, '#f3b483', sp=-1.8), sig(1540, 1944, SUN, 44)]
    return svg(''.join(s), W, H)
def whileout(*msg):
    """the pink slip every office used to have. what happened between midnight and gm"""
    msg = msg or ('38 names on page one.', '36 specials went out. then', 'the wallet stopped, at 2:22.', 'zabo has a commercial now,', 'and it speaks french.', 'the moon called. 5:28 tonight.')
    PK, DK = '#ffb3c1', '#7a1f4a'; HW = lambda x, y, q, z, c: T(x, y, q, z, 400, c, fam='Yellowtail'); s = [YT, R(0, 0, W, H, '#13204d'), '<g transform="rotate(-2.2 800 960)">', R(136, 96, 1364, 1700, '#0b1533'), R(112, 70, 1364, 1700, PK), R(112, 70, 1364, 210, DK), T(794, 222, 'while you were out', 150, 700, '#ffe4e9', 'middle', sp=-6.6)]
    for i, (a, b) in enumerate((('for', 'the day shift'), ('time', '12:38 to 6:39 am'))):
        y = 396 + i * 124; s += [T(172, y, a, 62, 500, DK, sp=-1.8), HW(340, y + 2, b, 104, INK), R(320, y + 24, 1096, 5, '#e58a9d')]
    for i, (l, on) in enumerate((('telephoned', 0), ('came by', 1), ('was asleep', 1), ('will call again', 1))):
        x, y = 172 + (i % 2) * 640, 676 + (i // 2) * 100; s += [f'<rect x="{x}" y="{y-54}" width="62" height="62" fill="#ffe4e9" stroke="{DK}" stroke-width="6"/>', T(x + 92, y, l, 66, 500, INK, sp=-2)] + ([f'<path d="M{x+8} {y-30}l20 26l44 -66" fill="none" stroke="#33488f" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>'] if on else [])
    s += [R(112, 838, 1364, 8, DK), T(172, 928, 'message', 62, 500, DK, sp=-1.8)]
    for i, l in enumerate(msg): y = 1040 + i * 108; s += [HW(172, y, l, 98, INK), R(172, y + 26, 1240, 4, '#e58a9d')]
    s += [T(172, 1722, 'signed', 62, 500, DK, sp=-1.8), HW(380, 1720, 'the night shift', 104, INK), '</g>']
    z = 8.4; s += [im('owl', 'rust', 'red', 1240, 1838 - 32 * z + 34, z), R(0, 1866, W, 134, '#dd8a50'), sig(60, 1956, INK, 52, 'start')]
    return svg(''.join(s), W, H)
def nightshift(now='137', at='7:00'):
    """the coin's night, as a mountain range. the ridge is the highest it got in each quarter hour, 10:30 pm to 7:00 am"""
    HI = (105, 150, 137, 115, 112, 112, 102, 102, 116, 147, 127, 167, 187, 234, 222, 231, 179, 173, 155, 145, 147, 146, 144, 140, 132, 151, 152, 147, 146, 180, 169, 150, 137, 139)
    n = len(HI); dx = W / n; Y = lambda v: 1690 - v * 3.72; X = lambda h, m: ((h * 60 + m - (22 * 60 + 30)) % 1440) / 15 * dx
    dawn = ('#0b1533',) * 25 + ('#101d48', '#1b2b66', '#33488f', '#5b6bb8', '#8a6fb8', '#c487b5', '#ff9fb0', '#ffbfa6', '#ffd9a0'); s = [R(i * dx, 0, dx + 1.5, 1700, c) for i, c in enumerate(dawn[:n])]
    import random; q = random.Random(12); s += [O(q.randint(10, 1140), q.randint(20, 1050), q.choice([2, 3, 4]), CREAM) for _ in range(90)]
    s += [O(X(6, 56), 1190, 120, '#ffb81f')]
    pts = [(0, Y(HI[0]))] + [((i + .5) * dx, Y(v)) for i, v in enumerate(HI)] + [(W, Y(HI[-1]))]
    s += [f'<path d="M0 1700L' + 'L'.join(f'{x:.0f} {y:.0f}' for x, y in pts) + 'L1600 1700Z" fill="#060b1d"/>', '<path d="M' + 'L'.join(f'{x:.0f} {y:.0f}' for x, y in pts) + f'" fill="none" stroke="{SUN}" stroke-width="13" stroke-linejoin="round" stroke-linecap="round"/>']
    s += [T(52, 262, 'the night', 290, 700, CREAM, sp=-14), T(52, 520, 'shift.', 290, 700, CREAM, sp=-14)]
    # the top, with somebody on it
    px, py = 13.5 * dx, Y(234); s += [R(px - 5, py - 300, 10, 302, CREAM), f'<path d="M{px+5:.0f} {py-300:.0f}h410l-44 57l44 57h-410z" fill="{RED}"/>', T(px + 28, py - 216, '$234,000', 76, 700, CREAM, sp=-3), im('mountain-snowcap', 'teal', 'red', 15.5 * dx - 78, Y(231) - 146, 5)]
    # the line for dinner
    for i, (h, b) in enumerate((('mug', 'red'), ('noodles', 'teal'), ('chefhat', 'gold'), ('pie', 'purple'), ('sandwich', 'green'), ('taco-classic', 'magenta'))): x = X(3, 16) + i * 62; k = min(n - 1, int((x + 32) / dx)); s.append(im(h, b, 'black', x, Y(HI[k]) - 62 - 6, 2))
    L = lambda x, y0, y1, t, a, al='start': [R(x - 3, y0 + 12, 6, y1 - y0 - 34, '#33488f'), T(x + (18 if al == 'start' else -18), y1 - 20, t, 60, 700, SUN, al, sp=-2)] + [T(x + (18 if al == 'start' else -18), y1 + 38 + i * 54, l, 52, 500, CREAM, al, sp=-1.6) for i, l in enumerate(a)]
    s += L(X(22, 58), Y(140), 1500, '10:58 pm', ('dinner is', 'free tonight')) + L(X(2, 22), Y(231), 1340, '2:22 am', ('the wallet stops.', '36 dinners out'), 'end') + L(X(3, 20), Y(145), 1340, '3:20 am', ('74 more people want', 'dinner, in 15 minutes')) + L(X(6, 39), Y(137), 1560, '6:39 am', ('gm',), 'end')
    s += [R(0, 1700, W, 300, CREAM), T(52, 1816, f'${now},000 at {at}. it does that.', 108, 700, INK, sp=-4.4), T(54, 1890, '$OFFICENOUN. a memecoin. we made it, we hold some, it promises nothing.', 46, 500, INK, sp=-1.2), T(54, 1956, '8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu', 42, 600, RED, fam='Plex', sp=-1.4), sig(1560, 1956, INK, 40)]
    return svg(''.join(s), W, H)
def served(n='128'):
    """the shutter's up again. everybody who was waiting got theirs"""
    s = [R(0, 0, W, H, '#ffb81f'), T(52, 236, 'now serving:', 236, 700, INK, sp=-11.6)]
    s += [rr(66, 352, 700, 450, 30, '#c98a00'), rr(50, 332, 700, 450, 30, INK), rr(82, 364, 636, 386, 14, '#050a1c'), T(400, 652, n, 300, 700, '#5ed06a', 'middle', sp=-4)]
    # the window, open. the cook's a microwave
    s += [rr(842, 346, 700, 452, 14, '#c98a00'), rr(826, 330, 700, 452, 14, '#7a3a18'), R(850, 354, 652, 404, '#ffe3a3')] + [R(850, 354 + i * 13, 652, 9, '#d5d7e1' if i % 2 else '#aeb2c4') for i in range(4)] + [O(1176, 560, 190, '#fff1cf'), im('microwave', 'red', 'black', 1040, 758 - 272, 8.5)]
    s += [R(810, 758, 732, 44, '#5a2a12')]
    tray = lambda x, y, k: f'<g transform="translate({x} {y}) scale({k})"><rect x="-120" y="-20" width="240" height="36" rx="12" fill="#c9ccd9"/><rect x="-104" y="-36" width="96" height="24" rx="6" fill="#dd8a50"/><rect x="2" y="-36" width="50" height="24" rx="6" fill="#ffeecb"/><rect x="60" y="-36" width="44" height="24" rx="6" fill="#5ed06a"/></g>'
    s += [tray(1420, 744, .62), tray(930, 744, .62)]
    # two long tables, and nobody's covered by one
    A = (('taco-classic', 'purple', 'red'), ('panda', 'green', 'black'), ('pizza', 'red', 'black'), ('owl', 'teal', 'red'), ('chameleon', 'red', 'black'), ('icepop-b', 'gold', 'black')); B = (('robot', 'red', 'black'), ('watermelon', 'purple', 'black'), ('mouse', 'gold', 'red'), ('snowglobe', 'teal', 'black'), ('bear', 'red', 'black'), ('pickle', 'gold', 'red'))
    for y, L in ((1130, A), (1500, B)):
        z = 6; s += [R(0, y, W, 34, '#96471f'), R(0, y + 34, W, 16, '#5a2a12')] + [R(x, y + 50, 26, 1640 - y - 50 if y > 1400 else 120, '#5a2a12') for x in (120, 787, 1454)]
        s += [im(h, b, g, 14 + i * 264, y - 32 * z, z) for i, (h, b, g) in enumerate(L)] + [tray(232 + i * 264, y - 5, .36) for i in range(6)]
    s += [R(0, 1640, W, 360, INK), T(60, 1778, "the line's moving again.", 118, 700, CREAM, sp=-5.2), T(60, 1872, 'the human had a coffee first. 92 dinners in four minutes.', 60, 500, LB, sp=-1.8), sig(1540, 1942, SUN, 46)]
    return svg(''.join(s), W, H)
PICN = '206'
if __name__ == '__main__':
    a = sys.argv[1].split('|'); shoot([(globals()[a[0]](*a[1:]), W, H, '/tmp/cl.png')]); Image.open('/tmp/cl.png').convert('RGB').quantize(int(sys.argv[3]) if len(sys.argv) > 3 else 230, dither=0).save(sys.argv[2])
