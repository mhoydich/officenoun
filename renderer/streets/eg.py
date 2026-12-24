"""egypt: a hand painted cinema poster from old cairo.   python3 eg.py"""
from common3 import *
fonts('rakkas/400', 'lalezar/400', 'aref-ruqaa/700', 'ibm-plex-mono/700')
BK, CREAM, YEL, RED, DRED, TEAL, DTEAL, ORANGE = '#1a0f12', '#fdf0cf', '#ffc61a', '#d3261f', '#7c1016', '#127a7d', '#0a3f4a', '#f07818'
RK, LZ, RQ, M = 'Rakkas', 'Lalezar', "'Aref Ruqaa'", "'IBM Plex Mono'"
def A(x, y, s, size, fill, fam=LZ, a='right', mx=None, edge=None, ew=10, wt=400):
    """arabic, right to left. a: where x is."""
    anc = {'right': 'start', 'middle': 'middle', 'left': 'end'}[a]; o = ''
    if edge: o += T(x, y, s, size, edge, fam, wt, anc, mx, extra=f'direction="rtl" stroke="{edge}" stroke-width="{ew}" stroke-linejoin="round"')
    return o + T(x, y, s, size, fill, fam, wt, anc, mx, extra='direction="rtl"')

def brush(rng, f, n, cols, box, length, width, ang, spread):
    x0, y0, x1, y1 = box
    for _ in range(n):
        x = rng.uniform(x0, x1); y = rng.uniform(y0, y1); a = ang(x, y) + rng.uniform(-spread, spread); l = rng.uniform(*length); w = int(rng.uniform(*width))
        c = cols[rng.integers(len(cols))]; k = rng.uniform(-9, 9); col = tuple(int(np.clip(int(c[i:i + 2], 16) + k, 0, 255)) for i in (5, 3, 1))
        bend = rng.uniform(-.2, .2); nx, ny = -math.sin(a), math.cos(a)
        for b in range(-w // 2, w // 2, 2):                         # one bristle at a time, each starting and giving out where it likes
            t0 = rng.uniform(0, .18); t1 = rng.uniform(.6, 1.0) * (1 - .5 * abs(b) / w); s = rng.uniform(-13, 13)
            pts = [(x + math.cos(a) * l * t + nx * (b + math.sin(t * 3.14) * bend * l * .4), y + math.sin(a) * l * t + ny * (b + math.sin(t * 3.14) * bend * l * .4)) for t in (t0, (t0 + t1) / 2, t1)]
            cv2.polylines(f, [np.array(pts, np.int32)], False, tuple(int(np.clip(v + s, 0, 255)) for v in col), 3, cv2.LINE_AA)

# the painted ground
rng = np.random.default_rng(12); g = np.zeros((H, W, 3), np.uint8); g[:] = (74, 63, 10)
brush(rng, g, 900, ['#0a3f4a', '#0e5560', '#127a7d', '#0c4a55'], (-100, -50, 1200, 850), (90, 260), (22, 54), lambda x, y: math.atan2(y - 620, x - 600) , .15)
brush(rng, g, 230, ['#f07818', '#d3261f', '#ffc61a', '#c2451c'], (190, 420, 1010, 800), (60, 180), (20, 44), lambda x, y: math.atan2(y - 660, x - 600), .12)
brush(rng, g, 700, ['#7c1016', '#8c1a1c', '#6d0d15'], (-100, 850, 1200, 1500), (120, 300), (26, 52), lambda x, y: -.08, .08)
cv2.imwrite(f'{TMPD}/ground.png', g)

# the title, painted flat and then laid back in perspective
def layer(body):
    with Shot() as s: return s.svg(W, H, body, 'layer')
def flat(fill, edge, ew):
    return A(600, 250, 'تعالى اقعد', 250, fill, RK, 'middle', 1040, edge, ew) + A(600, 470, 'معانا', 270, fill, RK, 'middle', 1000, edge, ew)
def ttl(fill, edge, ew): return A(600, 320, 'تعالى اقعد معانا', 190, fill, RK, 'middle', 1100, edge, ew)
face = layer(ttl(YEL, BK, 16)); side = layer(ttl(RED, BK, 16))
src = np.float32([[40, 100], [1160, 100], [1160, 430], [40, 430]]); dst = np.float32([[55, 165], [1150, 70], [1150, 445], [55, 345]])
P = cv2.getPerspectiveTransform(src, dst)
face, side = (cv2.warpPerspective(i, P, (W, H), flags=cv2.INTER_CUBIC) for i in (face, side))
def over(base, top, dx=0, dy=0):
    t = np.roll(np.roll(top, dy, 0), dx, 1); a = t[..., 3:].astype(np.float32) / 255
    base[:] = (base * (1 - a) + t[..., :3] * a).astype(np.uint8)
for k in range(20, 0, -2): over(g, side, -k // 2, k)
over(g, face)

# everything painted on top of the ground
o = ''
o += f'<rect x="0" y="0" width="{W}" height="76" fill="{BK}"/>' + A(600, 54, 'أفلام أوفيس ناون تقدّم', 42, CREAM, RQ, 'middle', wt=700)
def big(spec, x, base, s):
    w = 32 * s; return f'<ellipse cx="{x + w / 2}" cy="{base}" rx="{w * .38}" ry="14" fill="{BK}" opacity=".45"/>' + nsvg(spec, x, base - w, s)
o += big(('teal', 'rose' if 'head-rose' in PART['heads'] else 'rosebud', 'square-black'), 42, 806, 10) + big(('computerblue', 'camcorder', 'square-red'), 838, 806, 10)
o += big(('red', 'mug', 'square-black'), 392, 820, 13)
# a burst: starting today
o += f'<g transform="translate(0 -44) rotate(-9 150 462)">' + ''.join(f'<path d="M150 462L{150 + 128 * math.cos(i * math.pi / 9):.0f} {462 + 74 * math.sin(i * math.pi / 9):.0f}L{150 + 96 * math.cos((i + .5) * math.pi / 9):.0f} {462 + 54 * math.sin((i + .5) * math.pi / 9):.0f}Z" fill="{CREAM}"/>' for i in range(18)) + f'<ellipse cx="150" cy="462" rx="100" ry="57" fill="{CREAM}"/>' + A(150, 455, 'العرض', 36, RED, a='middle') + A(150, 496, 'مستمر', 36, RED, a='middle') + '</g>'
o += f'<g transform="translate(0 -46) rotate(7 1050 468)"><ellipse cx="1050" cy="468" rx="112" ry="62" fill="{YEL}" stroke="{BK}" stroke-width="5"/>' + A(1050, 461, 'الشاي', 40, BK, RQ, 'middle', wt=700) + A(1050, 506, 'بيبرد', 40, BK, RQ, 'middle', wt=700) + '</g>'
# the plain line
o += f'<path d="M0 838L{W} 826V944L0 952Z" fill="{CREAM}"/>'
o += A(600, 884, 'دي مش وظيفة بجد.', 50, RED, a='middle') + A(600, 933, 'لا مرتب، ولا إنترفيو، ولا ورق تملاه.', 42, BK, a='middle', mx=1120)
def num(y, n): return f'<circle cx="1128" cy="{y}" r="36" fill="{YEL}" stroke="{BK}" stroke-width="5"/>' + A(1128, y + 17, n, 52, BK, a='middle')
def url(y, s): return f'<rect x="34" y="{y - 36}" width="600" height="58" rx="8" fill="{CREAM}" stroke="{BK}" stroke-width="4"/>' + T(334, y + 6, s, 38, BK, M, 700, 'middle', mx=576)
o += num(984, '١') + A(1076, 1001, 'اعمل عنوان Solana', 48, CREAM, edge=BK) + url(988, 'phantom.com/download')
o += num(1062, '٢') + A(1076, 1079, 'اعمل عنوان Tezos', 48, CREAM, edge=BK) + url(1066, 'wallet.kukai.app')
o += num(1142, '٣') + A(1076, 1158, 'رد هنا بأي عنوان منهم', 48, CREAM, edge=BK, mx=1030)
o += A(1076, 1212, 'وهدية راس السنة ببلاش، واحدة لكل واحد', 44, YEL, edge=BK, mx=1030)
o += f'<rect x="34" y="1228" width="1042" height="78" rx="8" fill="{BK}" opacity=".82"/>'
o += A(1060, 1260, 'على Solana:', 29, CREAM) + T(50, 1260, '1 OFFICENOUN + 1 TEAMMOON + 100 TEAMOO + 2¢', 27, YEL, M, 700, mx=820)
o += A(1060, 1296, 'على Tezos:', 29, CREAM) + A(875, 1296, 'صورة Office Noun', 29, YEL)
o += num(1346, '٤') + A(1076, 1362, 'وموجودين كمان على pump.fun', 44, CREAM, edge=BK)
o += f'<rect x="34" y="1374" width="1042" height="44" rx="6" fill="{CREAM}"/>' + T(555, 1406, CA, 34, BK, M, 700, 'middle', mx=1000)
o += A(600, 1448, 'دي ميم كوين ومفيهاش أي وعود.', 34, CREAM, a='middle') + A(600, 1482, 'محدش من المكتب هيطلب منك باسورد ولا كلمات سرية.', 34, YEL, a='middle', mx=1100)
o += T(20, 46, '@officenoun', 24, YEL, M, 700)
with Shot() as s: top = s.svg(W, H, o, 'top')
over(g, top)
# cheap paper, four stones, and years on a wall
f = g.astype(np.float32); tooth = cv2.resize(rng.normal(0, 1, (500, 400)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC); f *= 1 + tooth[..., None] * .028
for y in (500, 1000):
    d = np.arange(H, dtype=np.float32) - y; f += (np.exp(-(d / 1.8) ** 2) * 18 - np.exp(-((d - 4) / 3) ** 2) * 12)[:, None, None]
save(paper(np.clip(f, 0, 255).astype(np.uint8), 6, .025))
