"""homeward: the whole office goes home for the holidays, including the stapler. a linocut.   python3 homeward.py big.png small.png"""
import sys, math, random
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/penny']
from crates import *
from striker import pull
W3, H3 = 2400, 3000; NIGHT, DEEP, MID, LITE, MOON_, AMB, PAP3 = '#13204d', '#0b1533', '#33488f', '#8fb4ff', '#ffeecb', '#ffb81f', '#f7eed9'
X0, Y0, X1, Y1 = 130, 130, 2270, 2700                  # where the ink goes; the rest is margin
MX, MY, MR = 1130, 1060, 690                           # the moon
ridge = lambda x: 1700 - 175 * math.sin(math.pi * (x - 40) / 2050) + max(0, x - 1500) ** 1.62 * .0125      # the hill they're walking over
def cut(x, y, a, L, w, c):
    """one stroke of the gouge: fat in the middle, sharp at both ends"""
    dx, dy = math.cos(a), math.sin(a); nx, ny = -dy * w / 2, dx * w / 2
    return f'<path d="M{x-dx*L/2:.1f} {y-dy*L/2:.1f}Q{x+nx:.1f} {y+ny:.1f} {x+dx*L/2:.1f} {y+dy*L/2:.1f}Q{x-nx:.1f} {y-ny:.1f} {x-dx*L/2:.1f} {y-dy*L/2:.1f}Z" fill="{c}"/>'
def house(x, y, z, lit, c='#0a1230'):
    o = [f'<g transform="translate({x} {y}) scale({z})">', f'<path d="M-92 0V-96L0 -176L92 -96V0Z" fill="{c}"/>', f'<path d="M-112 -84L0 -184L112 -84L96 -68L0 -152L-96 -68Z" fill="{MOON_}"/>', f'<rect x="40" y="-186" width="26" height="60" fill="{c}"/><rect x="34" y="-194" width="38" height="14" fill="{MOON_}"/>']
    if lit: o += [f'<rect x="-52" y="-78" width="44" height="44" fill="{AMB}"/><path d="M-30 -78v44M-52 -56h44" stroke="{c}" stroke-width="6"/>', f'<rect x="20" y="-70" width="40" height="70" fill="{AMB}"/>']
    else: o += [f'<rect x="-52" y="-78" width="44" height="44" fill="{MID}"/><path d="M-30 -78v44M-52 -56h44" stroke="{c}" stroke-width="6"/>', f'<rect x="20" y="-70" width="40" height="70" fill="{MID}"/>']
    return ''.join(o) + '</g>'
def pine(x, y, z, c, e):
    o = [f'<g transform="translate({x:.0f} {y:.0f}) scale({z:.2f})"><rect x="-9" y="-30" width="18" height="34" fill="{c}"/>']
    for k, (w, t, b) in enumerate(((92, -120, -22), (74, -186, -84), (52, -246, -150))): o.append(f'<path d="M0 {t}L{w} {b}Q0 {b+20} {-w} {b}Z" fill="{c}"/><path d="M{w} {b}L{w*.2:.0f} {t+(b-t)*.3:.0f}L{w*.42:.0f} {b+4}Z" fill="{e}"/>')
    return ''.join(o) + '</g>'
def art():
    q = random.Random(1223); o = [R(0, 0, W3, H3, PAP3), f'<clipPath id="ink"><rect x="{X0}" y="{Y0}" width="{X1-X0}" height="{Y1-Y0}"/></clipPath><g clip-path="url(#ink)">', R(X0, Y0, X1 - X0, Y1 - Y0, NIGHT)]
    # the sky is cut in rings round the moon
    r = MR + 46
    while r < 2300:
        n = int(2 * math.pi * r / 118); g = (r - MR) / 1500
        for i in range(n):
            a = 2 * math.pi * (i + q.random() * .7) / n + r; x, y = MX + r * math.cos(a), MY + r * math.sin(a)
            if X0 - 60 < x < X1 + 60 and Y0 - 60 < y < 1950 and q.random() > .1 + g * .42: o.append(cut(x, y, a + math.pi / 2 + q.uniform(-.05, .05), q.uniform(52, 104), q.uniform(9, 17) * max(.5, 1 - g * .5), LITE if r < MR + 60 else MID))
        r += 31 + g * 13
    for _ in range(46):
        x, y = q.uniform(X0 + 40, X1 - 40), q.uniform(Y0 + 40, 1350)
        if math.hypot(x - MX, y - MY) < MR + 120: continue
        z = q.choice((13, 17, 17, 26)); o += [f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{z*1.9:.0f}" fill="{NIGHT}"/>', f'<path d="M{x:.0f} {y-z:.0f}Q{x+z*.16:.1f} {y-z*.16:.1f} {x+z:.0f} {y:.0f}Q{x+z*.16:.1f} {y+z*.16:.1f} {x:.0f} {y+z:.0f}Q{x-z*.16:.1f} {y+z*.16:.1f} {x-z:.0f} {y:.0f}Q{x-z*.16:.1f} {y-z*.16:.1f} {x:.0f} {y-z:.0f}Z" fill="{MOON_}"/>']
    o += [O(MX, MY, MR, MOON_)]
    # its seas, cut out in the direction of the light
    for cx, cy, a, b in ((880, 800, 210, 140), (1290, 700, 150, 92), (1420, 980, 172, 118), (1010, 1160, 130, 84), (1240, 1270, 92, 60), (760, 1090, 74, 52), (1150, 930, 60, 40)):
        for _ in range(int(a * b / 330)):
            t, u = q.random() * 6.283, math.sqrt(q.random()); o.append(cut(cx + a * u * math.cos(t), cy + b * u * math.sin(t), -.34 + q.uniform(-.12, .12), q.uniform(40, 88), q.uniform(8, 15), '#e6cf9a'))
    # a far range, then the town at the bottom of the road
    o += [f'<path d="M{X0} 1790L{X0} 1650Q420 1540 760 1630T1400 1600T2000 1530T{X1} 1560V2300H{X0}Z" fill="#1b2a60"/>']
    for x, y, z in ((1770, 1990, .72), (2210, 1965, .7), (1900, 2036, .9), (2120, 2054, .96)): o.append(house(x, y, z, False))
    # the hill, dark, with the moon along its edge
    top = 'L'.join(f'{x} {ridge(x):.0f}' for x in range(X0 - 20, 1781, 20)); o += [f'<path d="M{top}V{Y1+20}H{X0}Z" fill="{DEEP}"/>', f'<path d="M1690 {ridge(1690):.0f}Q1800 1770 1830 1900T{X1+20} 2150V{Y1+20}H1500Z" fill="{DEEP}"/>']
    x = X0
    while x < 1760:
        a = math.atan2(ridge(x + 5) - ridge(x - 5), 10); o.append(cut(x, ridge(x) + 9, a, q.uniform(70, 120), q.uniform(13, 20), MOON_ if abs(x - MX) < 560 else LITE)); x += q.uniform(44, 74)
    for k in range(1, 21):
        x = X0 - 30 + q.random() * 80; d = 22 + k * 25 + k * k * 1.0
        while x < X1 + 40:
            y = ridge(min(x, 1690)) + d + max(0, x - 1690) * .62; a = math.atan2(ridge(min(x, 1690) + 5) - ridge(min(x, 1690) - 5), 10) * .8 + (.3 if x > 1690 else .04)
            if y < Y1 and q.random() > .1 + k * .016 and not (x > 1690 and y < 2330): o.append(cut(x, y, a, q.uniform(56, 128), q.uniform(7, 14), MID if k < 13 else '#2a3c80'))
            x += q.uniform(92, 178)
    # home. it's the one with the light on
    o += [f'<ellipse cx="2070" cy="2262" rx="226" ry="30" fill="{AMB}" opacity=".3"/>', house(2060, 2262, 1.5, True)]
    for i, (dx, dy, w) in enumerate(((78, -300, 17), (96, -346, 23), (74, -398, 30), (104, -462, 38))): o.append(f'<ellipse cx="{2060+dx}" cy="{2262+dy}" rx="{w}" ry="{w*.62:.0f}" fill="{LITE}" opacity="{.95-i*.16}"/>')
    for x, y, z in ((1700, 2300, .8), (2228, 2400, 1.05), (1610, 2420, 1.05), (560, 2230, .72), (690, 2290, .84), (330, 2300, 1.2), (200, 2430, 1.65), (470, 2490, 1.3), (840, 2440, .95), (2110, 2560, 1.3), (1800, 2590, 1.45), (1010, 2640, 1.5), (300, 2690, 1.9)): o.append(pine(x, y, z, '#070d24', MID))
    # the way down: prints in the grass
    pts = [(1700, 1712), (1742, 1768), (1752, 1838), (1786, 1900), (1786, 1970), (1818, 2036), (1826, 2104), (1862, 2168), (1888, 2234), (1948, 2282), (2020, 2300), (2092, 2290)]
    for i, (x, y) in enumerate(pts): (u, v) = pts[min(i + 1, len(pts) - 1)] if i < len(pts) - 1 else (2130, 2272); o.append(f'<ellipse cx="{x}" cy="{y}" rx="{17-i*.45:.1f}" ry="{9-i*.2:.1f}" fill="{AMB}" transform="rotate({math.degrees(math.atan2(v-y, u-x)):.0f} {x} {y})"/>')
    # everybody. the stapler's in front because it knows the way
    z = 8.8
    for i, (h, b, g) in enumerate((('paperclip', 'red', 'black'), ('cordlessphone', 'gold', 'black'), ('mailbox', 'green', 'black'), ('calculator', 'purple', 'red'), ('mug', 'red', 'black'), ('stapler', 'teal', 'black'))):
        x = 236 + i * 262; y = ridge(x + 16 * z) + 22 - 32 * z - (12 if i % 2 else 0); o.append(im(h, b, g, x, y, z))
    bx, by = 236 + 5 * 262 + 21.5 * z, ridge(236 + 5 * 262 + 16 * z) + 22 - 12 - 5.4 * z; lx, ly = bx + 142, by + 26        # the lantern, held well clear of its face
    o += [f'<circle cx="{lx:.0f}" cy="{ly:.0f}" r="112" fill="{AMB}" opacity=".18"/><circle cx="{lx:.0f}" cy="{ly:.0f}" r="68" fill="{AMB}" opacity=".32"/>', f'<path d="M{bx-6:.0f} {by+22:.0f}L{lx:.0f} {by-34:.0f}V{by-10:.0f}" fill="none" stroke="#8a5a2c" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>', f'<rect x="{lx-23:.0f}" y="{ly-30:.0f}" width="46" height="58" rx="7" fill="{AMB}" stroke="{DEEP}" stroke-width="9"/>', '</g>']
    # the pencil
    J = lambda x, s, a: f'<text x="{x}" y="2828" font-family="Yesteryear" font-size="82" fill="#5a5a66" text-anchor="{a}">{s}</text>'
    o += [J(X0 + 6, 'homeward', 'start'), J(X1 - 6, 'the office, december 2026', 'end')]
    return svg(''.join(o), W3, H3)
if __name__ == '__main__':
    shoot([(art(), W3, H3, '/tmp/crt/homeward.png')]); pull('/tmp/crt/homeward.png', sys.argv[1], (2400, 3000)); a = cv2.imread(sys.argv[1]); cv2.imwrite(sys.argv[2], cv2.resize(a, (1080, 1350), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_PNG_COMPRESSION, 6])
