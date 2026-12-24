"""silent: the bell walks home. follow the footprints.   python3 silent.py big.png small.png   (goes with homeward.py: same paper, same pencil)"""
import sys, math, random, base64
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/penny']
from crates import *
from striker import pull
from homeward import cut, NIGHT, DEEP, MID, LITE, MOON_, AMB, PAP3, X0, Y0, X1, Y1, W3, H3
SNOW, HI, LO, SHA, PRT = '#aebdf0', '#d3dcfa', '#94a7e4', '#7388d2', '#4f64b4'; BRN = '#8a5a2c'; HZ = 640
s_ = lambda y: .40 + .86 * (y - HZ) / (Y1 - HZ)                       # how big things are, down the page
P = lambda d, c, e='': f'<path d="{d}" fill="{c}" {e}/>'
G = lambda x, y, z, body, e='': f'<g transform="translate({x:.1f} {y:.1f}) scale({z:.3f}) {e}">{body}</g>'
E = lambda x, y, a, b, c, e='': f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{a:.1f}" ry="{b:.1f}" fill="{c}" {e}/>'
S = lambda d, c, w, e='': f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" {e}/>'
def spline(pts, n=60):
    o = []
    for i in range(len(pts) - 1):
        a, b, c, d = pts[max(i - 1, 0)], pts[i], pts[i + 1], pts[min(i + 2, len(pts) - 1)]
        for k in range(n):
            t = k / n; f = lambda j: .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); o.append((f(0), f(1)))
    return o + [pts[-1]]
WAY = [(498, 742), (560, 776), (668, 806), (780, 850), (905, 872), (1130, 872), (1400, 880), (1660, 908), (1900, 990), (2050, 1120), (2030, 1270), (1850, 1368), (1610, 1398), (1430, 1452), (1275, 1530), (1090, 1540), (950, 1470), (800, 1436), (600, 1452), (400, 1520), (262, 1650), (246, 1820), (350, 1968), (560, 2048), (800, 2084), (1010, 2108), (1150, 2122)]
ICE = (742, 846)
def steps(way=WAY):
    """(x, y, heading, left or right, on tiptoe?)"""
    L = spline(way); out = []; go = 0; side = 1; past = False
    for (a, b) in zip(L, L[1:]):
        d = math.hypot(b[0] - a[0], (b[1] - a[1]) / .62); go += d; z = s_(a[1])
        if a[0] > ICE[0] + 30: past = True
        if go >= (66 if past else 92) * z:
            go = 0; h = math.atan2(b[1] - a[1], b[0] - a[0]); side = -side; q = (19 if past else 22) * z
            out.append((a[0] - math.sin(h) * q * side, a[1] + math.cos(h) * q * side * .7, h, side, past))
    return out
def foot(x, y, h, side, tip):
    z = s_(y); t = f'transform="translate({x:.1f} {y:.1f}) scale(1 .68) rotate({math.degrees(math.atan2(math.sin(h) / .68, math.cos(h))) + side * 5:.1f}) scale({z:.3f})"'
    if tip: return f'<g {t}>' + E(2, 4, 14, 11.5, HI) + E(0, 0, 14, 11.5, PRT) + '</g>'      # just the toes
    return f'<g {t}>' + E(12, 4, 23, 12.5, HI) + E(-23, 4, 11, 10.5, HI) + E(10, 0, 23, 12.5, PRT) + E(-25, 0, 11, 10.5, PRT) + '</g>'
def goose(flip=False, cap=True, nod=0, up=False):
    b = E(-34, 10, 128, 15, SHA) + S('M-6 -4V12M22 -4V12', BRN, 7) + P('M-74 -26Q-70 -76 -6 -78Q58 -78 86 -46L124 -56L100 -20Q70 4 6 4Q-62 4 -74 -26Z', MID)
    b += P('M-10 -58Q48 -62 84 -36Q52 -18 2 -22Q-22 -36 -10 -58Z', '#4a60ad') + ''.join(cut(16 + i * 22, -42 + i * 3, .2, 34, 6, LITE) for i in range(3)) + P('M86 -46L124 -56L100 -20Z', DEEP)
    if cap: b += P('M-22 -76Q14 -98 62 -70Q30 -74 6 -70Q-10 -68 -22 -76Z', '#f3f6ff')
    if up: b += S(f'M-56 -40Q-50 -96 -62 -{158+nod}', DEEP, 23) + E(-70, -164 - nod, 25, 18, DEEP) + S(f'M-60 -{160+nod}Q-58 -{150+nod} -62 -{146+nod}', '#f3f6ff', 10) + P(f'M-90 -{172+nod}L-122 -{162+nod}L-90 -{154+nod}Z', '#223374') + E(-78, -169 - nod, 4, 4, '#ffffff')
    else: b += S(f'M-58 -40Q-88 -96 -52 -{116+nod}Q-22 -{126+nod} -14 -92', DEEP, 23) + S(f'M-46 -{113+nod}Q-26 -{116+nod} -20 -98', '#f3f6ff', 9)    # the neck goes round and the bill goes under
    return f'<g transform="scale(-1 1)">{b}</g>' if flip else b
def cans(up=False):
    can = lambda x, lid, c='#33488f': P(f'M{x-56} -128L{x-46} 0Q{x} 16 {x+46} 0L{x+56} -128Z', c) + ''.join(S(f'M{x+k*22} -112L{x+k*18.5:.0f} -4', '#4a60ad' if k > -2 else '#223374', 7) for k in (-2, -1, 0, 1, 2)) + E(x, -128, 57, 14, DEEP) + (P(f'M{x-64} -134Q{x} -112 {x+64} -134Q{x+60} -160 {x} -162Q{x-60} -160 {x-64} -134Z', '#5d73c4') + S(f'M{x-60} -138Q{x} -118 {x+60} -138', LITE, 4) if lid else '')
    b = P('M-60 6L-226 78Q-120 96 -10 70L130 8Z', SHA) + can(74, False, '#2a3c80') + can(-62, True)
    b += G(150, 6, 1, E(0, -46, 62, 18, '#5d73c4', 'transform="rotate(-66 0 -46)"') + E(4, -47, 50, 12, MID, 'transform="rotate(-66 4 -47)"'))      # the other lid. don't
    # the cat
    c = P('M-52 0Q-58 -54 -6 -58Q50 -58 54 -14Q54 2 40 2H-44Z', AMB) + P('M-50 -26L-60 -66L-34 -52L-14 -68L-8 -38Q-8 -14 -30 -12Q-50 -12 -50 -26Z', AMB) + S('M50 -8Q28 14 -26 0', AMB, 17) + ''.join(S(f'M{8+k*15} -55Q{14+k*15} -42 {10+k*15} -30', BRN, 6) for k in range(3))
    c += (E(-42, -34, 8, 9, '#fff6d8') + E(-20, -35, 8, 9, '#fff6d8') + E(-42, -34, 3.4, 7, DEEP) + E(-20, -35, 3.4, 7, DEEP) if up else S('M-46 -32Q-41 -27 -37 -32M-25 -33Q-20 -28 -16 -33', DEEP, 4)) + S('M-32 -22Q-30 -19 -27 -22', DEEP, 3.4)
    return b + G(-60, -150, 1.0, c)
def wrap(x, y, w, h, sk, nx, ny):
    """a sheet of bubble wrap, lying where anybody could step on it"""
    pt = lambda u, v: (x + u * w + (1 - v) * sk, y + v * h); q = ' '.join(f'{a:.0f},{b:.0f}' for a, b in (pt(0, 0), pt(1, 0), pt(1, 1), pt(0, 1)))
    o = [f'<polygon points="{" ".join(f"{a-16:.0f},{b+13:.0f}" for a, b in (pt(0, 0), pt(1, 0), pt(1, 1), pt(0, 1)))}" fill="{SHA}"/><polygon points="{q}" fill="#e6ecfd"/>']
    for j in range(ny):
        v = (j + .5) / ny; k = .88 + .24 * v; n = nx - (j % 2)
        for i in range(n):
            a, b = pt((i + .5 + (.5 if j % 2 else 0)) / nx, v); o += [E(a, b, 17 * k, 11 * k, '#8093da'), E(a + .6, b - 2.2, 16 * k, 9.6 * k, '#c6d1f8'), E(a + 5 * k, b - 5 * k, 5 * k, 2.7 * k, '#ffffff')]
    a, b = pt(1, 1); o.append(P(f'M{a-104:.0f} {b:.0f}L{a+13:.0f} {b-52:.0f}Q{a+18:.0f} {b-82:.0f} {a-30:.0f} {b-74:.0f}Q{a-86:.0f} {b-56:.0f} {a-104:.0f} {b:.0f}Z', '#f7f9ff') + S(f'M{a-104:.0f} {b:.0f}Q{a-86:.0f} {b-56:.0f} {a-30:.0f} {b-74:.0f}', '#8093da', 5)); return ''.join(o)
def dog(up=False):
    if up:
        b = E(-30, 8, 190, 20, SHA) + P('M-110 -8Q-130 -96 -20 -108Q104 -114 134 -44Q148 4 104 6H-90Q-104 6 -110 -8Z', BRN) + P('M-6 -104Q92 -108 126 -44Q136 -8 112 2Q124 -62 -6 -104Z', '#6b4320') + S('M122 -52Q176 -84 164 -140', '#6b4320', 24)
        b += S('M-70 -40L-104 -92', BRN, 74) + P('M-186 -108Q-190 -156 -138 -164Q-80 -168 -72 -126Q-68 -86 -120 -80Q-176 -78 -186 -108Z', '#a06c38') + P('M-112 -162Q-62 -170 -54 -122Q-56 -92 -78 -94Q-104 -112 -112 -162Z', '#4c2f16') + E(-186, -114, 13, 10, DEEP) + E(-140, -134, 9, 10, '#fff6d8') + E(-143, -134, 4.6, 6, DEEP)
        return b
    b = E(-30, 8, 190, 20, SHA) + P('M-146 -8Q-160 -96 -30 -108Q104 -114 134 -44Q148 4 104 6H-120Q-140 6 -146 -8Z', BRN) + P('M-6 -104Q92 -108 126 -44Q136 -8 112 2Q124 -62 -6 -104Z', '#6b4320')
    b += S('M126 -18Q70 22 -44 -2', '#6b4320', 24) + P('M-150 -14Q-160 -60 -112 -70Q-58 -78 -44 -42Q-34 -4 -86 4Q-140 8 -150 -14Z', '#a06c38') + P('M-86 -72Q-38 -86 -30 -40Q-30 -10 -52 -12Q-78 -26 -86 -72Z', '#4c2f16') + E(-148, -20, 13, 10, DEEP) + S('M-122 -40Q-112 -32 -102 -40', DEEP, 5.5)
    return b
def office():
    b = P('M-20 6L-150 40H150L200 6Z', SHA) + R(0, -372, 330, 378, DEEP) + R(-14, -392, 358, 30, MOON_) + R(196, -436, 62, 46, DEEP) + R(190, -446, 74, 16, MOON_)
    for r in range(3):
        for c in range(4): b += R(30 + c * 72, -338 + r * 92, 52, 58, '#223374') + P(f'M{30+c*72} {-338+r*92+58}L{30+c*72+52} {-338+r*92}V{-338+r*92+58}Z', '#1a2a63')
    return b + R(128, -74, 74, 80, MID) + R(163, -74, 4, 80, DEEP) + P('M112 -74H218L206 -96H124Z', MOON_)
def home():
    """the one with the light on"""
    lay = lambda u, v: (-150 + u * 132 - (62 + v * 124) * 1.02, 16 + (62 + v * 124) * .72)            # where a bit of the window lands on the snow
    g = '<polygon points="' + ' '.join(f'{x:.0f},{y:.0f}' for x, y in (lay(-.16, -.12), lay(1.16, -.12), lay(1.16, 1.12), lay(-.16, 1.12))) + f'" fill="{HI}" stroke="{HI}" stroke-width="16" stroke-linejoin="round"/>'
    for a, b in ((0, 0), (.53, 0), (0, .53), (.53, .53)): g += '<polygon points="' + ' '.join(f'{x:.0f},{y:.0f}' for x, y in (lay(a, b), lay(a + .47, b), lay(a + .47, b + .47), lay(a, b + .47))) + '" fill="#ffe09a"/>'
    g += E(-262, 12, 26, 6, SHA) + S('M-262 10V-62', '#6b4320', 13) + P('M-304 -62V-92Q-304 -112 -284 -112H-236Q-216 -112 -216 -92V-62Z', MID) + P('M-304 -92Q-304 -112 -284 -112H-236Q-216 -112 -216 -92Q-260 -104 -304 -92Z', '#f3f6ff') + '<text x="-260" y="-71" font-family="Jost" font-weight="700" font-size="25" fill="#ffeecb" text-anchor="middle" letter-spacing="1">bell</text>'
    b = g + R(-210, -238, 420, 246, '#0a1230') + P('M-210 -236L0 -420L210 -236Z', '#0a1230') + P('M-262 -204L0 -440L262 -204L228 -170L0 -368L-228 -170Z', MOON_) + P('M-262 -204L0 -440L262 -204L252 -194L0 -420L-252 -194Z', '#ffffff')
    b += R(96, -444, 60, 130, '#0a1230') + R(84, -462, 84, 32, MOON_) + R(-150, -176, 124, 118, AMB) + S('M-88 -176V-58M-150 -117H-26', '#0a1230', 12) + R(-166, -58, 156, 17, MOON_)
    b += R(58, -170, 98, 178, '#c92c12') + S('M58 8V-170H156V8', MOON_, 9) + E(138, -76, 6.5, 6.5, AMB) + f'<circle cx="107" cy="-118" r="22" fill="none" stroke="#1f7a55" stroke-width="13"/>' + P('M107 -98L92 -84L104 -86L107 -78L110 -86L122 -84Z', AMB)
    for i, (dx, dy, w) in enumerate(((132, -500, 22), (150, -556, 30), (124, -622, 38), (154, -700, 46))): b += E(dx, dy, w, w * .62, '#eef2ff', f'opacity="{.95-i*.15:.2f}"')
    return b
def shadow(x, y, z, h, b, g):
    """the bell, laid out along the snow by the moon"""
    a = cv2.imdecode(np.frombuffer(base64.b64decode(re_(im(h, b, g, 0, 0, 1))), np.uint8), cv2.IMREAD_UNCHANGED); m = a[..., 3] > 0; o = np.zeros_like(a); o[m] = (0xd2, 0x88, 0x73, 255)
    return f'<g transform="matrix(1 0 .92 -.52 {x:.1f} {y:.1f})"><image href="data:image/png;base64,{base64.b64encode(cv2.imencode(".png", o)[1]).decode()}" x="{-16*z}" y="{-32*z}" width="{32*z}" height="{32*z}" {PIX}/></g>'
re_ = lambda s: s.split('base64,')[1].split('"')[0]
BELL = ('bell', 'red', 'black'); BX, BY, BZ = 1262, 2146, 12.5
def art(prints=None, bell=True, up=False, crack=True, way=None):
    q = random.Random(1224); o = [R(0, 0, W3, H3, PAP3), f'<clipPath id="ink"><rect x="{X0}" y="{Y0}" width="{X1-X0}" height="{Y1-Y0}"/></clipPath><g clip-path="url(#ink)">', R(X0, Y0, X1 - X0, Y1 - Y0, NIGHT)]
    mx, my, mr = 1790, 330, 128
    r = mr + 48
    while r < 620:                                                       # rings round the moon, and then nothing
        n = int(2 * math.pi * r / 104)
        for i in range(n):
            a = 2 * math.pi * (i + q.random() * .7) / n + r; x, y = mx + r * math.cos(a), my + r * math.sin(a)
            if y < HZ - 10 and q.random() > .12 + (r - mr) / 560: o.append(cut(x, y, a + math.pi / 2, q.uniform(44, 86), q.uniform(8, 13), LITE if r < mr + 60 else MID))
        r += 38
    for x, y, z in ((640, 210, 24), (930, 300, 16), (1180, 190, 18), (1430, 260, 13), (2120, 200, 18), (1010, 440, 12), (2160, 440, 14), (760, 400, 13)):
        o += [f'<circle cx="{x}" cy="{y}" r="{z*1.9:.0f}" fill="{NIGHT}"/>', P(f'M{x} {y-z}Q{x+z*.16:.1f} {y-z*.16:.1f} {x+z} {y}Q{x+z*.16:.1f} {y+z*.16:.1f} {x} {y+z}Q{x-z*.16:.1f} {y+z*.16:.1f} {x-z} {y}Q{x-z*.16:.1f} {y-z*.16:.1f} {x} {y-z}Z', MOON_)]
    o += [f'<circle cx="{mx}" cy="{my}" r="{mr+26}" fill="{NIGHT}"/>', O(mx, my, mr, MOON_)]
    for a, b, l in ((-46, -34, 60), (-20, -46, 74), (30, 20, 66), (44, 34, 50), (-30, 44, 56), (10, -8, 40)): o.append(cut(mx + a, my + b, -.34, l, 11, '#e6cf9a'))
    # the town's asleep
    from homeward import house, pine
    o.append(P(f'M{X0} {HZ+20}Q600 {HZ-24} 1050 {HZ-6}T1700 {HZ-14}T{X1} {HZ+4}V{Y1+20}H{X0}Z', SNOW))
    for x, y, z in ((1010, 650, .50), (1150, 640, .62), (1310, 652, .55), (1470, 640, .7), (1640, 650, .56), (1800, 642, .66), (1960, 654, .54), (2110, 646, .72), (2240, 656, .58)): o.append(E(x - 50 * z, y + 4, 150 * z, 11 * z, SHA) + house(x, y, z, up))
    for x, y, z in ((900, 664, .34), (842, 668, .42), (1230, 662, .3), (1390, 668, .36), (1722, 664, .34), (1890, 668, .32), (2040, 666, .34)): o.append(pine(x, y, z, '#0b1533', LITE))
    # drifts. fewer cuts the nearer you get to the middle of it
    free = lambda x, y: min(math.hypot((x - a) / rx, (y - b) / ry) for a, b, rx, ry in ((1262, 2010, 330, 260), (1700, 1130, 330, 170), (1190, 1360, 260, 190), (690, 1740, 440, 190), (1960, 2440, 380, 330), (742, 846, 150, 56)))
    dune = lambda x, y: math.sin(x / 520 + y / 390) * .22 + math.sin(x / 213 - y / 700) * .07
    for k in range(900):
        x, y = q.uniform(X0, X1), HZ + 60 + (Y1 - HZ) * q.random() ** 1.15; z = s_(y)
        if free(x, y) < 1.05: continue
        w = math.sin(x / 520 + y / 210) + math.sin(y / 97 + x / 900) * .6
        if w > .55: o.append(cut(x, y, dune(x, y), q.uniform(70, 150) * z, q.uniform(7, 13) * z, HI))
        elif w < -.75: o.append(cut(x, y, dune(x, y), q.uniform(60, 130) * z, q.uniform(6, 11) * z, LO))
    o.append(G(330, 716, .62, office()))
    # the ice. that's when it started going on tiptoe
    ix, iy = ICE; o += [P(f'M{ix-120} {iy+2}Q{ix-104} {iy-30} {ix-30} {iy-30}Q{ix+60} {iy-40} {ix+112} {iy-14}Q{ix+136} {iy+14} {ix+70} {iy+30}Q{ix-20} {iy+42} {ix-86} {iy+28}Q{ix-122} {iy+20} {ix-120} {iy+2}Z', '#eaf1ff'), S(f'M{ix-96} {iy+12}Q{ix-80} {iy-14} {ix-24} {iy-20}M{ix+30} {iy-26}Q{ix+70} {iy-26} {ix+92} {iy-10}', LITE, 5)]
    cx, cy = ix + 4, iy + 2; crack and o.append(S(''.join(f'M{cx} {cy}L{cx+a} {cy+b}L{cx+a*1.7:.0f} {cy+b*1.35+c:.0f}' for a, b, c in ((-34, -9, 5), (30, -14, 6), (40, 7, -4), (-22, 15, 2), (6, 17, 2), (-4, -17, 1))), PRT, 4))
    for x, y, f, c, n in ((1560, 1090, False, True, 0), (1760, 1072, True, True, 6), (1676, 1150, True, False, 0), (1500, 1186, False, True, 8), (1834, 1168, False, True, 2)): o.append(G(x, y, s_(y) * 1.32, goose(f, c, n, up)))
    o += [G(1200, 1420, 1.0, cans(up)), wrap(392, 1632, 560, 232, 66, 15, 9)]
    st = steps(way or WAY); o += [foot(*s) for s in (st if prints is None else st[:prints])]
    o += [E(BX - 6, BY + 4, 118, 17, SHA), shadow(BX - 4, BY - 2, BZ, *BELL), im(*BELL, BX - 16 * BZ, BY - 32 * BZ, BZ)] if bell else []
    o += [G(1968, 2484, 1.06, home()), G(1986, 2560, .94, dog(up)), '</g>']
    J = lambda x, s, a: f'<text x="{x}" y="2828" font-family="Yesteryear" font-size="82" fill="#5a5a66" text-anchor="{a}">{s}</text>'
    o += [J(X0 + 6, 'silent', 'start'), J(X1 - 6, 'the office, december 2026', 'end')]
    return svg(''.join(o), W3, H3)
if __name__ == '__main__':
    shoot([(art(), W3, H3, '/tmp/wk/silent/raw.png')])
    if len(sys.argv) > 1: pull('/tmp/wk/silent/raw.png', sys.argv[1], (2400, 3000)); a = cv2.imread(sys.argv[1]); cv2.imwrite(sys.argv[2], cv2.resize(a, (1080, 1350), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_PNG_COMPRESSION, 6])
