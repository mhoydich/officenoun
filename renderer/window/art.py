"""the holiday window: everything that gets drawn. the room, the beach outside it, and the things that go past.
the light is a palette, so one drawing does dawn, noon, sunset and three in the morning."""
import base64, io, math, os, random, sys
import numpy as np, cv2
HERE = os.path.dirname(os.path.abspath(__file__)); _c = os.getcwd(); os.chdir(os.path.dirname(HERE)); sys.path.insert(0, os.path.dirname(HERE))
from folk import grid, IMGS
os.chdir(_c)
FONT = {w: base64.b64encode(open(f'/tmp/fauc/public/lights/jost-latin-{w}-normal.woff2', 'rb').read()).decode() for w in (500, 700)}
W, H = 1280, 720; VX, VY, VW, VH = 60, 32, 800, 376; FL = 630     # the window's glass, and the floor line people stand on
NAVY, DEEP, CREAM, SUN, CORAL, BLUE, SKY, MINT, PINK, PAPER = '#13204d', '#0b1533', '#ffeecb', '#ffb81f', '#ff5f3f', '#33488f', '#8fb4ff', '#79d3bd', '#ff9fb0', '#fbf8f0'
R = lambda x, y, w, h, c, r=0, e='': f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{c}" {e}/>'
P = lambda d, c, e='': f'<path d="{d}" fill="{c}" {e}/>'
S = lambda d, c, w, e='': f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" {e}/>'
O = lambda x, y, r, c, e='': f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{c}" {e}/>'
E_ = lambda x, y, a, b, c, e='': f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{a}" ry="{b}" fill="{c}" {e}/>'
G = lambda x, y, z, b, a=0: f'<g transform="translate({x} {y}) rotate({a}) scale({z})">{b}</g>'
T = lambda x, y, z, t, c, w=700, a='start', ls=0: f'<text x="{x}" y="{y}" font-size="{z}" font-weight="{w}" fill="{c}" text-anchor="{a}" letter-spacing="{ls}">{t}</text>'
hexa = lambda c: tuple(int(c[i:i + 2], 16) for i in (1, 3, 5))
def mix(a, b, t): return '#' + ''.join(f'{round(x + (y - x) * t):02x}' for x, y in zip(hexa(a), hexa(b)))

# the light. sky runs top to bottom; tint is what it does to anything standing outside
LIGHT = dict(
    dawn=dict(sky='#1a2a66 #2c3f85 #4a5aa3 #7177b8 #9d93c2 #c9adc4 #e9c4bd #f7d7b5', hill='#2b3a78', sea='#3c56a4 #324a94 #2a3f83', glint='#f7d7b5', foam='#e6ecff', sand='#a99cb5 #8f86a8', path='#8c88ad', grass='#2d5560', tint=(150, 152, 196), wall='#111d47', floor='#0d1739', shaft=0),
    sunup=dict(sky='#5f86e0 #7f9fea #a3b5ee #c9c4ea #ecc7d6 #fbcfc4 #ffd9b8 #ffe3c0', hill='#5a6fb5', sea='#5a86dc #4b76cc #3f66b8', glint='#ffe3c0', foam='#ffffff', sand='#ffe3bd #f3cfa0', path='#c5bfd8', grass='#4a8a78', tint=(255, 238, 226), wall='#182759', floor='#121d48', shaft=.05),
    morn=dict(sky='#8fb4ff #9dbdff #b5c8fb #cfcdf0 #e8cbdd #f8c9c6 #ffd2b0 #ffdfb4', hill='#7f93cf', sea='#4f7fd6 #3f6cc4 #335bb0', glint='#ffe9c4', foam='#ffffff', sand='#ffeecb #f6d9a4', path='#c9c3d9', grass='#4f9a80', tint=(256, 250, 244), wall='#1b2b64', floor='#142052', shaft=.07),
    day=dict(sky='#5f97f5 #74a7fa #8ab7ff #a1c6ff #b8d5ff #cfe3ff #e3efff #f1f6ff', hill='#7ea3de', sea='#2f74d6 #2a66c4 #2458ae', glint='#dcebff', foam='#ffffff', sand='#fff0cf #f8dfae', path='#cfcbe0', grass='#4fa57f', tint=(256, 256, 256), wall='#1f3172', floor='#16245a', shaft=.09),
    late=dict(sky='#6f9cf0 #8aaef5 #a9c0f4 #c6cff0 #e2d6e6 #f6dcd0 #ffe2b8 #ffe6a8', hill='#7d8fc6', sea='#3f73cc #3866bb #2f58a6', glint='#ffeebd', foam='#fffaf0', sand='#ffe9bf #f6d59a', path='#cfc3d2', grass='#5a9a72', tint=(256, 246, 226), wall='#1c2c66', floor='#152154', shaft=.1),
    gold=dict(sky='#6f8fe0 #97a5e6 #c0b4e2 #e3c0d0 #f8c9ac #ffcf8c #ffcf6e #ffca58', hill='#7d74ae', sea='#6a7ccb #5b6cbb #4b5ba8', glint='#ffd97a', foam='#fff0d2', sand='#ffd79a #eebc78', path='#c9aebf', grass='#6b8a5c', tint=(256, 226, 186), wall='#1a2759', floor='#141d4a', shaft=.11),
    red=dict(sky='#3d468f #5d529e #8a5aa0 #bd6398 #e6717f #ff8c5e #ffa84c #ffc34a', hill='#5b4384', sea='#7a5aa4 #654c96 #523f88', glint='#ffc25a', foam='#ffd9b8', sand='#d99a86 #b97a78', path='#9a7898', grass='#4f5a5c', tint=(226, 168, 164), wall='#141f4c', floor='#101840', shaft=.06),
    dusk=dict(sky='#131f52 #1c2a68 #2f397e #4b448f #724f97 #a16096 #d07988 #ee9478', hill='#2c2a62', sea='#36407f #2c3672 #242d65', glint='#ee9a80', foam='#b9b4de', sand='#5b4f7c #4a4270', path='#4c4a7c', grass='#1f3350', tint=(118, 112, 172), wall='#0e1940', floor='#0b1434', shaft=0),
    night=dict(sky='#060b1f #081029 #0a1533 #0c1a3e #0f2049 #132755 #172e61 #1c366d', hill='#0a1330', sea='#10204f #0d1b45 #0a163b', glint='#5f7fd0', foam='#7f93cf', sand='#26305f #1f2852', path='#2a3568', grass='#0d1a3c', tint=(92, 104, 168), wall=DEEP, floor='#0a1230', shaft=0),
    deep=dict(sky='#040817 #050b1f #070f28 #091331 #0b183a #0e1d44 #11234e #142a59', hill='#070d24', sea='#0c1940 #0a1538 #081130', glint='#4a67b4', foam='#5f73b4', sand='#1b2450 #161e46', path='#1f2959', grass='#0a1431', tint=(66, 78, 140), wall='#090f28', floor='#080d24', shaft=0))
for v in LIGHT.values(): v['sky'] = v['sky'].split(); v['sea'] = v['sea'].split(); v['sand'] = v['sand'].split()
def between(a, b, t):
    """a light part way from one to the other"""
    a, b = (LIGHT[x] if isinstance(x, str) else x for x in (a, b)); o = {}
    for k in a: o[k] = [mix(x, y, t) for x, y in zip(a[k], b[k])] if isinstance(a[k], list) else mix(a[k], b[k], t) if isinstance(a[k], str) else tuple(x + (y - x) * t for x, y in zip(a[k], b[k])) if isinstance(a[k], tuple) else a[k] + (b[k] - a[k]) * t
    return o

SEA, BEACH, STRAND = 208, 286, 332     # where each one starts, inside the view
def view(p):
    """the part of the view that keeps still"""
    o = [''.join(R(0, k * 28 - (0 if k else 4), VW, 400, c) for k, c in enumerate(p['sky']))]
    o += [P(f'M0 {SEA}V170Q46 158 92 166T170 182T250 {SEA-6}L276 {SEA}Z', p['hill']), P(f'M{VW} {SEA}V192Q742 184 690 191T588 201T520 {SEA}Z', p['hill'], 'opacity=".75"')]
    a, b, c = p['sea']; o += [R(0, SEA, VW, 90, a), R(0, SEA + 26, VW, 70, b), R(0, SEA + 54, VW, 50, c)]
    o += [G(336, SEA + 1, .62, P('M-104 0L-96 -30H84L96 0Z', mix(p['hill'], '#24367a', .55)) + R(56, -72, 22, 44, mix(p['hill'], '#eef2ff', .62), 2) + R(60, -64, 14, 6, '#24367a') + R(-78, -40, 118, 11, mix(p['hill'], '#c9352c', .6)))]     # the tanker
    o += [P(f'M0 {BEACH+6}Q200 {BEACH-6} 420 {BEACH+4}T{VW} {BEACH}V{VH}H0Z', p['sand'][0]), P(f'M0 {BEACH+30}Q240 {BEACH+16} 470 {BEACH+28}T{VW} {BEACH+22}V{VH}H0Z', p['sand'][1])]
    q = random.Random(5); o += [E_(q.uniform(0, VW), q.uniform(BEACH + 14, STRAND - 4), q.choice((3, 4, 6)), 1.4, p['sand'][1] if k % 2 else mix(p['sand'][1], '#000000', .12), 'opacity=".7"') for k in range(46)]
    o += [R(0, STRAND, VW, 34, p['path']), R(0, STRAND, VW, 3, mix(p['path'], '#ffffff', .3)), ''.join(R(24 + k * 88, STRAND + 17, 44, 3.6, mix(p['path'], '#ffffff', .62), 2) for k in range(9))]
    o += [R(0, STRAND + 34, VW, 14, p['grass']), ''.join(P(f'M{x} {STRAND+38}q-3 -9 -7 -10q6 0 8 8q1 -10 6 -13q-2 7 -1 14Z', p['grass']) for x in range(8, VW, 23))]
    return ''.join(o)
def tower():
    """feet at 0,0"""
    return S('M-34 0L-26 -38M34 0L26 -38M-11 0V-38M11 0V-38', '#d9e4f7', 5.4) + R(-44, -44, 88, 8, '#d9e4f7', 2) + R(-31, -88, 62, 45, '#5fa8e8', 2) + R(-23, -80, 46, 20, '#1b2a5c', 2) + P('M-42 -87L-34 -102H34L42 -87Z', '#eef2ff') + S('M30 -102V-132', '#d9e4f7', 3) + P('M31 -132h23l-6 6.500 6 6.500h-23Z', SUN) + S('M44 -38L70 0', '#d9e4f7', 5.4)
def palm(x, y, h, lean, c='#1c6b5a', t='#6b4a2f'):
    tx, ty = x + lean, y - h; o = S(f'M{x} {y}Q{x+lean*.15:.0f} {y-h*.55:.0f} {tx} {ty}', t, 11)
    for a in (-165, -140, -100, -62, -28, 8, 172):
        r = math.radians(a); L = 78 if a not in (8, 172) else 62; ex, ey = tx + L * math.cos(r), ty + L * math.sin(r) * .62 + 29; o += P(f'M{tx} {ty}Q{tx+L*.55*math.cos(r):.0f} {ty+L*.75*math.sin(r)-7:.0f} {ex:.0f} {ey:.0f}Q{tx+L*.5*math.cos(r):.0f} {ty+L*.4*math.sin(r)+10:.0f} {tx} {ty}Z', c)
    return o + O(tx - 4, ty + 6, 5, '#4a3220') + O(tx + 6, ty + 7, 5, '#4a3220')

def pot(x, y, k=1):
    """the office plant, who's the tree this year. stands at x,y"""
    L = lambda a, n, c: G(0, -92, 1, P(f'M0 0Q-{n*.2:.0f} -{n*.45:.0f} 0 -{n}Q{n*.2:.0f} -{n*.45:.0f} 0 0Z', c) + S(f'M0 -6V-{n*.86:.0f}', '#2f8a6c', 2.4, 'opacity=".5"'), a)
    leaves = ''.join(L(a, n, c) for a, n, c in ((-78, 132, '#226b56'), (80, 128, '#226b56'), (-54, 168, '#2b7f64'), (56, 164, '#2b7f64'), (-30, 196, '#33947a'), (31, 192, '#33947a'), (-8, 214, '#3da588'), (12, 200, '#2f8a6c'), (-66, 100, '#3da588'), (68, 96, '#3da588')))
    return G(x, y, k, leaves + P('M-46 -86H46L36 0H-36Z', '#e8683f') + R(-52, -98, 104, 20, '#ff7f52', 4) + P('M-46 -78H46L45 -70H-45Z', '#c9502b', 'opacity=".6"') + P('M0 -330L7 -313L25 -311L12 -299L15 -281L0 -290L-15 -281L-12 -299L-25 -311L-7 -313Z', SUN))
PLANT = (1128, FL, .84)
BULBS = [(-96, -128, 0), (-70, -168, 1), (-44, -204, 2), (-15, -236, 3), (18, -252, 4), (46, -222, 0), (70, -186, 1), (92, -146, 2), (60, -132, 3), (28, -160, 4), (-6, -178, 0), (-38, -150, 1), (-62, -122, 2), (4, -128, 3)]     # on the plant
WIRE = [(VX + 6 + k * (VW - 12) / 14, VY + 4) for k in range(15)]
def drop(i):     # the bulb in the middle of one swag along the top of the window
    (a, y), (b, _) = WIRE[i], WIRE[i + 1]; return (a + b) / 2, y + 17
def gift(x, y, k=1, lid=0):
    return G(x, y, k, R(-46, -58, 92, 58, '#c92c12', 3) + R(-9, -58, 18, 58, SUN) + (G(0, -58 - lid, 1, R(-51, -18, 102, 20, '#e0432a', 3) + R(-9, -18, 18, 20, '#ffcb52') + S('M0 -18Q-30 -50 -36 -28Q-34 -16 0 -18Q30 -50 36 -28Q34 -16 0 -18', SUN, 6)) if lid is not None else ''))
def couch():
    return G(0, -20, 1, E_(460, 650, 344, 17, '#22357c') + E_(460, 650, 300, 12, '#2c4290') + R(206, 640, 14, 14, '#5b2d1c', 3) + R(700, 640, 14, 14, '#5b2d1c', 3) + R(196, 516, 528, 124, '#b93a24', 26) + R(196, 516, 528, 40, '#cc4a30', 20) + R(212, 596, 496, 46, '#d9543a', 10) + ''.join(R(212 + k * 165.300 + 1, 596, 163, 40, '#e8684c', 10) for k in range(3)) + R(168, 550, 56, 96, '#cc4a30', 20) + R(696, 550, 56, 96, '#cc4a30', 20) + R(174, 554, 44, 24, '#e8684c', 12) + R(702, 554, 44, 24, '#e8684c', 12))
def lamp(x, y, k=1):
    return G(x, y, k, R(-26, -10, 52, 10, '#c9442a', 4) + S('M0 -8V-126L22 -148', CORAL, 9) + P('M62 -108L44 -156Q22 -170 4 -152L-4 -122Z', CORAL) + P('M62 -108L-4 -122L-2 -113L58 -99Z', '#fff1c2'))
def radio(x, y, k=1):
    return G(x, y, k, S('M26 -44L46 -78', '#d9e4f7', 3) + O(46, -79, 3, '#d9e4f7') + R(-42, -46, 84, 46, '#2fa39a', 7) + R(-42, -46, 84, 10, '#46bdb2', 5) + O(-19, -20, 13.5, '#1b2a5c') + ''.join(R(-29, -28 + 5 * i, 20, 2, '#5c74c4') for i in range(4)) + R(4, -32, 30, 11, CREAM, 2) + R(17, -32, 2.4, 11, '#e0342b') + O(11, -11, 4.6, SUN) + O(27, -11, 4.6, SUN))
def globe(x, y, k=1):
    return G(x, y, k, O(0, -36, 26, '#bcd3ff', 'opacity=".32"') + P('M-24 -28Q0 -36 24 -28A26 26 0 0 1 -18 -17H18Z', '#eef2ff') + R(-9, -46, 18, 20, '#33488f', 1) + ''.join(R(-6 + 7 * i, -43 + 7 * j, 5, 4.4, SUN if (i + j) % 2 else '#1b2a5c') for i in range(2) for j in range(2)) + S('M-15 -50Q-10 -58 -2 -59', '#ffffff', 3, 'opacity=".8"') + P('M-24 -12H24L28 0H-28Z', '#8a5a34'))
def cactus(x, y, k=1):
    return G(x, y, k, S('M0 -20V-62', '#3da588', 17) + S('M0 -36H17V-50', '#3da588', 9) + S('M0 -30H-16V-42', '#3da588', 9) + ''.join(R(-3 + (i % 2) * 5, -62 + i * 7, 2, 3, '#c8f0dd') for i in range(6)) + P('M-13 -21H13L10 0H-10Z', CORAL) + P('M-10 -68Q4 -96 22 -78L16 -76Q8 -80 10 -68Z', '#c92c12') + R(-13, -71, 26, 7, PAPER, 3.5) + O(20, -77, 5, PAPER))
CARD = [('thursday', None), ('4:49', 'the sun goes down'), ('5:12', 'cows'), ('8:00', 'carols'), ('11:53', 'a sleigh'), ('midnight', 'one snowflake'), ('friday', None), ('8:30', 'the box gets opened'), ('noon', 'the plant gets watered'), ('4:50', 'the sun, again'), ('5:12', 'cows, again'), ('midnight', 'lights off')]
def card():
    o = [P('M906 34L1238 28L1242 350L902 354Z', '#050918', 'opacity=".45"'), G(1070, 196, 1, R(-166, -170, 332, 322, PAPER, 4) + R(-50, -184, 100, 26, SUN, 2, 'opacity=".92"') + T(-146, -128, 27.5, 'two days at the window', NAVY, ls=-.6), .6)]; y = 94; b = []
    for a, c in CARD:
        if c is None: b.append(T(924, y + 1, 20, a, CORAL)); y += 22
        else: b += [T(1008, y, 19.500, a, NAVY, 700, 'end'), T(1020, y, 19.500, c, '#3a4a86', 500)]; y += 21.600
    return o[0] + o[1] + f'<g transform="rotate(.6 1070 196)">{"".join(b)}</g>'
def room(p):
    """everything on our side of the glass, with a hole where the view goes"""
    hole = f'M0 0H{W}V{H}H0ZM{VX} {VY}V{VY+VH}H{VX+VW}V{VY}Z'; fy = 586; f = 16; yb = VY + VH
    o = [P(hole, p['wall'], 'fill-rule="evenodd"'), R(0, fy, W, H - fy, p['floor'])]
    if p['shaft']: o.append(P(f'M{VX+30} {yb+30}H{VX+VW-40}L{VX+VW+120} 640H{VX+170}Z', '#dfe9ff', f'opacity="{p["shaft"]:.3f}"'))
    o += [R(VX - f, VY - f, VW + 2 * f, f + 1, BLUE), R(VX - f, VY - f, f + 1, VH + 2 * f, BLUE), R(VX + VW - 1, VY - f, f + 1, VH + 2 * f, BLUE), R(VX - 34, yb, VW + 68, 24, '#4a60ad', 2), R(VX - 34, yb + 24, VW + 68, 8, '#223374')]
    o += [S(f'M{WIRE[0][0]:.1f} {WIRE[0][1]}' + ''.join(f'Q{(a+b)/2:.1f} {y+25} {b:.1f} {y}' for (a, y), (b, _) in zip(WIRE, WIRE[1:])), '#0b1533' if p['tint'][0] > 130 else '#33488f', 2.4)]
    o += [card(), couch(), R(66, 568, 92, 10, '#8a5a34', 3), R(74, 578, 8, 50, '#6b4526'), R(142, 578, 8, 50, '#6b4526'), lamp(104, 568, .92), pot(PLANT[0], FL, PLANT[2]), gift(976, FL, .92), radio(196, yb + 1, .86), globe(660, yb + 1, .92), cactus(742, yb + 1, .74)]
    o += [R(0, 640, W, 80, NAVY), R(0, 640, W, 3, '#22357c')]
    return ''.join(o)

# ---- things that move, each with its feet at the middle of the bottom edge unless it flies
def by(kind, want): return next(p for p in IMGS[kind] if p['filename'].split('-', 1)[1] == want)
def noun(head, body='teal', gl='square-black', acc=None, flip=False):
    g = grid([by('bodies', body)] + ([by('accessories', acc)] if acc else []) + [by('heads', head), by('glasses', gl)]); a = np.zeros((32, 32, 4), np.uint8)
    for y in range(32):
        for x in range(32):
            if g[y][x]: a[y, x] = tuple(int(g[y][x][i:i + 2], 16) for i in (0, 2, 4)) + (255,)
    return a[:, ::-1].copy() if flip else a
def big(a, z): return cv2.resize(a, None, fx=z, fy=z, interpolation=cv2.INTER_NEAREST)
def svg(body, w, h, x=0, y=0): return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="{x} {y} {w} {h}" font-family="J">{body}</svg>'
class Studio:
    """one browser for all the drawing. shoot(svg, w, h) gives premultiplied rgba at the size asked for"""
    def __enter__(s):
        from playwright.sync_api import sync_playwright
        s.p = sync_playwright().start(); s.b = s.p.chromium.launch(); s.g = s.b.new_page(viewport=dict(width=W, height=H), device_scale_factor=2)
        s.css = '<style>' + ''.join(f'@font-face{{font-family:J;font-weight:{w};src:url(data:font/woff2;base64,{f})}}' for w, f in FONT.items()) + 'body{margin:0;background:transparent}svg{display:block}</style>'; return s
    def __exit__(s, *a): s.b.close(); s.p.stop()
    def shoot(s, body, w=W, h=H, x=0, y=0):
        s.g.set_viewport_size(dict(width=int(w), height=int(h))); s.g.set_content(s.css + svg(body, w, h, x, y)); s.g.evaluate('document.fonts.ready')
        b = s.g.screenshot(omit_background=True); a = cv2.cvtColor(cv2.imdecode(np.frombuffer(b, np.uint8), cv2.IMREAD_UNCHANGED), cv2.COLOR_BGRA2RGBA).astype(np.float32)
        a[..., :3] *= a[..., 3:] / 255; return np.clip(cv2.resize(a, (int(w), int(h)), interpolation=cv2.INTER_AREA) + .5, 0, 255).astype(np.uint8)
