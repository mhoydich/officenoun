"""the last night of candy cane lane, el segundo. noun town's busker has the corner.   python3 candycane.py big.png small.png"""
import sys, math, random
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/penny']
from crates import *
from daypass import N as NN
W5, H5 = 1600, 2000; DK, VP = '#141a4a', (800, 1118); BULB = ['#ff5f3f', '#ffd23f', '#79e0c0', '#8fb4ff', '#ff9fd0', '#fff2c0']
def tx(x, y, s, z, fam='Jost', w=700, f='#ffeecb', a='middle', sp=0, e=''): return f'<text x="{x}" y="{y}" font-family="{fam}" font-weight="{w}" font-size="{z}" fill="{f}" text-anchor="{a}" letter-spacing="{sp}" {e}>{html.escape(s, quote=False)}</text>'
def bulbs(pts, r, k0=0, glow=True):
    o = []
    for k, (x, y) in enumerate(pts):
        c = BULB[(k + k0) % 6]
        if glow: o.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{r*2.5:.1f}" fill="{c}" opacity=".22"/>')
        o.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{r:.1f}" fill="{c}"/>')
    return ''.join(o)
def seg(a, b, d):
    n = max(1, round(math.dist(a, b) / d)); return [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n + 1)]
def swag(a, b, dip, r, k0=0):
    n = max(6, round(math.dist(a, b) / (r * 5.2))); P = [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n + dip * 4 * (i / n) * (1 - i / n)) for i in range(n + 1)]
    return f'<path d="M' + 'L'.join(f'{x:.0f} {y:.0f}' for x, y in P) + f'" fill="none" stroke="{DK}" stroke-width="{max(1.5, r*.34):.1f}"/>' + bulbs(P, r, k0)
def cane(x, y, s, flip=1):
    d = f'M{x:.0f} {y:.0f}V{y-150*s:.0f}a{30*s:.1f} {30*s:.1f} 0 0 {1 if flip > 0 else 0} {60*s*flip:.1f} 0v{14*s:.0f}'; w = 25 * s
    return f'<ellipse cx="{x+8*s:.0f}" cy="{y+2*s:.0f}" rx="{30*s:.0f}" ry="{7*s:.0f}" fill="#0b0f33" opacity=".5"/><path d="{d}" fill="none" stroke="#fffaf0" stroke-width="{w:.1f}" stroke-linecap="round"/><path d="{d}" fill="none" stroke="#e02a2f" stroke-width="{w:.1f}" stroke-dasharray="{w*.62:.1f} {w*.78:.1f}"/>'
def home(x, y, s, wall, roof, k, side, kind=0):
    """front on, like a stage flat. (x, y) is the middle of the doorstep"""
    w, h = 330 * s, 200 * s; T0 = y - h; ap = T0 - 150 * s; L, Rr = x - w / 2, x + w / 2; ov = 34 * s; o = []
    ch = x + (70 if side < 0 else -110) * s
    o += [f'<rect x="{ch:.0f}" y="{ap+10*s:.0f}" width="{40*s:.0f}" height="{110*s:.0f}" fill="{roof}"/><rect x="{ch-6*s:.0f}" y="{ap+4*s:.0f}" width="{52*s:.0f}" height="{16*s:.0f}" fill="{DK}"/>']
    o += [f'<path d="M{L:.0f} {y:.0f}V{T0:.0f}L{x:.0f} {ap+18*s:.0f}L{Rr:.0f} {T0:.0f}V{y:.0f}Z" fill="{wall}"/>', f'<path d="M{L-ov:.0f} {T0+26*s:.0f}L{x:.0f} {ap-18*s:.0f}L{Rr+ov:.0f} {T0+26*s:.0f}L{Rr+ov-20*s:.0f} {T0+46*s:.0f}L{x:.0f} {ap+26*s:.0f}L{L-ov+20*s:.0f} {T0+46*s:.0f}Z" fill="{roof}"/>']
    win = lambda a, b, ww, hh: f'<rect x="{a-8*s:.0f}" y="{b-8*s:.0f}" width="{ww+16*s:.0f}" height="{hh+16*s:.0f}" fill="#fff6dc"/><rect x="{a:.0f}" y="{b:.0f}" width="{ww:.0f}" height="{hh:.0f}" fill="#ffd169"/><path d="M{a+ww/2:.0f} {b:.0f}v{hh:.0f}M{a:.0f} {b+hh/2:.0f}h{ww:.0f}" stroke="#fff6dc" stroke-width="{6*s:.1f}"/>'
    dx = x + (62 if side < 0 else -62) * s; wx = x + (-112 if side < 0 else 16) * s
    o += [win(wx, T0 + 58 * s, 96 * s, 76 * s), f'<rect x="{dx-32*s:.0f}" y="{y-118*s:.0f}" width="{64*s:.0f}" height="{118*s:.0f}" fill="{("#c8293a", "#1f6b52", "#2f4fa3")[kind % 3]}"/>', f'<circle cx="{dx:.0f}" cy="{y-82*s:.0f}" r="{19*s:.0f}" fill="none" stroke="#3f9a5c" stroke-width="{9*s:.1f}"/><circle cx="{dx:.0f}" cy="{y-64*s:.0f}" r="{6*s:.0f}" fill="#ff5f3f"/>']
    o += [f'<circle cx="{x:.0f}" cy="{T0-16*s:.0f}" r="{27*s:.0f}" fill="#ffd169" stroke="#fff6dc" stroke-width="{8*s:.0f}"/>']
    r = 7.6 * s; e = seg((L - ov, T0 + 30 * s), (x, ap - 12 * s), 30 * s) + seg((x, ap - 12 * s), (Rr + ov, T0 + 30 * s), 30 * s)[1:]
    o += [bulbs(e, r, k), bulbs(seg((L + 6 * s, T0 + 44 * s), (L + 6 * s, y - 6 * s), 33 * s), r * .86, k + 2), bulbs(seg((Rr - 6 * s, T0 + 44 * s), (Rr - 6 * s, y - 6 * s), 33 * s), r * .86, k + 4), bulbs(seg((L + 26 * s, T0 + 34 * s), (Rr - 26 * s, T0 + 34 * s), 31 * s), r * .8, k + 1)]
    return ''.join(o)
def art():
    q = random.Random(1200); o = [f'<defs><linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#101848"/><stop offset=".45" stop-color="#363a8c"/><stop offset=".8" stop-color="#8d63ab"/><stop offset="1" stop-color="#e59ab0"/></linearGradient><linearGradient id="road" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a4a8a"/><stop offset="1" stop-color="#1c2253"/></linearGradient><pattern id="candy" width="74" height="74" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><rect width="74" height="74" fill="#fffaf0"/><rect width="38" height="74" fill="#e02a2f"/></pattern></defs>', R(0, 0, W5, H5, 'url(#dusk)')]
    for _ in range(80): x, y = q.uniform(0, W5), q.uniform(0, 760); o.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{q.uniform(1.4,3.8):.1f}" fill="#fff8e0" opacity="{q.uniform(.35,.95):.2f}"/>')
    # she comes up at the end of the street tonight, a bit to the left
    o += [''.join(f'<circle cx="664" cy="838" r="{r}" fill="#fff3cf" opacity="{a}"/>' for r, a in ((226, .10), (186, .15))), '<circle cx="664" cy="838" r="148" fill="#fff3cf"/>'] + [f'<ellipse cx="{x}" cy="{y}" rx="{a}" ry="{b}" fill="#ecd9a8"/>' for x, y, a, b in ((620, 790, 42, 32), (706, 776, 26, 20), (716, 860, 36, 28), (640, 880, 24, 18))]
    o += [f'<path d="M0 1120Q200 1040 420 1096T800 1090T1200 1088T1600 1100V2000H0Z" fill="#2d2f73"/>']
    o += [f'<path d="M0 1240L770 1130H830L1600 1240V2000H0Z" fill="#23405e"/>', f'<path d="M764 1128H836L1480 2000H120Z" fill="url(#road)"/>', f'<path d="M764 1128L120 2000H60L752 1128Z" fill="#a9a3cc"/><path d="M836 1128L1480 2000H1540L848 1128Z" fill="#a9a3cc"/>']
    WL = ['#f3e2c0', '#c9dbe6', '#f0b9a8', '#dfe6b8', '#e7c9e2']; RF = ['#2a2561', '#35205a', '#1f3363', '#3b2350']
    o.append(home(800, 1150, .3, WL[0], RF[0], 0, -1))
    rows = [(660, 1168, .36), (560, 1212, .53), (404, 1296, .8), (150, 1452, 1.22)]
    for i, (x, y, s) in enumerate(rows):
        o += [home(x, y, s, WL[(i + 1) % 5], RF[i % 4], i * 2, -1, i), home(1600 - x + 6, y, s, WL[(i + 3) % 5], RF[(i + 2) % 4], i * 3 + 1, 1, i + 1)]
        tp = lambda X: (X, y - 350 * s)
        if i > 0: o.append(swag((x + 10, y - 356 * s), (1600 - x - 4, y - 356 * s), 70 + 62 * s, 8.6 * s + 1.6, i))
    # light on the road
    for _ in range(46):
        t = q.random() ** .7; y = 1180 + t * 740; hw = 40 + (y - 1128) * .69; x = 800 + q.uniform(-hw, hw) * .92; o.append(f'<ellipse cx="{x:.0f}" cy="{y:.0f}" rx="{6+26*t:.0f}" ry="{2+6*t:.0f}" fill="{q.choice(BULB)}" opacity="{q.uniform(.12,.34):.2f}"/>')
    # everybody who came, a long way up the street
    def who(h, b, a, g, x, y, z): return f'<ellipse cx="{x+16*z:.0f}" cy="{y+32*z:.0f}" rx="{12*z:.0f}" ry="{2.2*z:.0f}" fill="#0b0f33" opacity=".45"/><image href="{NN(h, "body-"+b, a, "square-"+g)}" x="{x:.0f}" y="{y:.0f}" width="{32*z:.1f}" height="{32*z:.1f}" {PIX}/>'
    for h, b, g, x, y, z in (('mug', 'red', 'black', 742, 1136, 1.7), ('owl', 'teal', 'red', 800, 1140, 1.8), ('fir', 'gold', 'black', 676, 1190, 2.6), ('snowman', 'purple', 'red', 838, 1246, 3.7), ('cone', 'green', 'black', 1090, 1300, 4.6)):
        try: o.append(who(h, b, 'none', g, x, y, z))
        except Exception as e: print('no', h, b, e)
    for t in (.06, .13, .23, .38, .6, .93):
        y = 1140 + t * 800; s = .16 + t * 1.12; d = (y - 1128) * .739; o += [cane(764 - d - 34 * s, y, s, 1), cane(836 + d + 34 * s, y, s, -1)]
    # the busker. he's got the corner
    z = 13.6; bx, by = 372, 1746 - 32 * z; o.append(who('tuba', 'redpinkish', 'snowflake', 'honey', bx, by, z))
    # his case, and the two cents that are always in it
    o += ['<g transform="translate(838 1742)"><ellipse cx="150" cy="6" rx="196" ry="20" fill="#0b0f33" opacity=".5"/><path d="M-30 -128L330 -128L306 -44H-6Z" fill="#6b2f2a"/><path d="M-14 -118H314L294 -50H6Z" fill="#c23b46"/><path d="M-22 -46H322L300 4H0Z" fill="#4a1f1e"/><path d="M-22 -46H322L316 -32H-16Z" fill="#8a4038"/><ellipse cx="112" cy="-58" rx="25" ry="10" fill="#e8955a" stroke="#8a4a22" stroke-width="4"/><ellipse cx="172" cy="-66" rx="25" ry="10" fill="#e8955a" stroke="#8a4a22" stroke-width="4"/></g>']
    o += ['<g transform="translate(1016 1522) rotate(3)"><path d="M116 96v66" stroke="#6b4a2a" stroke-width="12"/><rect x="-6" y="-46" width="250" height="150" fill="#d9b27a"/><rect x="-6" y="-46" width="250" height="150" fill="none" stroke="#b58a50" stroke-width="5"/>', tx(119, 14, 'requests:', 48, 'Comic Relief', 700, '#3a2210'), tx(119, 72, 'he knows one', 38, 'Comic Relief', 700, '#3a2210'), '</g>']
    # the name of the street, in what it's made of
    o += [tx(800, 128, 'the last night of', 104, 'Lobster', 400, '#ffe9b0')]
    z1 = 1440 / wid('candy cane', 'Chango'); z2 = z1 * .98
    for s, x, y in (('candy cane', 800, 330), ('lane', 800, 556)):
        o += [f'<text x="{x+9}" y="{y+13}" font-family="Chango" font-size="{z1:.1f}" text-anchor="middle" fill="#0b0f33" stroke="#0b0f33" stroke-width="34" stroke-linejoin="round" opacity=".75">{s}</text>', f'<text x="{x}" y="{y}" font-family="Chango" font-size="{z1:.1f}" text-anchor="middle" fill="url(#candy)" stroke="#7c0f1c" stroke-width="22" stroke-linejoin="round" paint-order="stroke">{s}</text>']
    # where, when, and a word about the neighbors
    o += [R(0, 1812, W5, 188, DK), R(0, 1812, W5, 9, '#ffd23f'), tx(60, 1892, 'tonight, 5 to 10. 1200 block of east acacia, el segundo.', 55, a='start', sp=-1), tx(60, 1960, 'it’s free. take the shuttle, the neighbors have had a long month.', 45, w=500, a='start', sp=-.6), tx(1546, 1960, '@officenoun', 40, f='#ffd23f', a='end', sp=-.6)]
    return svg(''.join(o), W5, H5)
if __name__ == '__main__':
    shoot([(art(), W5, H5, '/tmp/crt/cane.png')]); a = cv2.imread('/tmp/crt/cane.png'); cv2.imwrite(sys.argv[1], a, [cv2.IMWRITE_PNG_COMPRESSION, 6]); cv2.imwrite(sys.argv[2], cv2.resize(a, (1080, 1350), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_PNG_COMPRESSION, 6])
