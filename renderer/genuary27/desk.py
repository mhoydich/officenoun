"""genuary 5, 2027: city map. the city is a desk.   python3 desk.py out.png [scale]"""
import sys, os, math, base64
OUT = sys.argv[1]; SC = float(sys.argv[2]) if len(sys.argv) > 2 else 2; sys.argv = ['x']
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/fifteen', '/tmp/live/renderer/receipts']
import numpy as np, cv2
from scipy.spatial import Voronoi
from shapely.geometry import Polygon, LineString, Point, MultiPolygon, box
from shapely.ops import unary_union, linemerge
from shapely import affinity
from show import PART, folk
from playwright.sync_api import sync_playwright
W, H, TMP = 1080, 1350, '/tmp/wk/desk'; r = np.random.default_rng(5)
LAND, BLOCK, SEA, SEA2, ROAD, CASE, MAIN, MCASE, PARK, PARK2, INKC, GREY, COFFEE, NAVY, RED = '#f4eddc', '#e9dfc8', '#a9cbe0', '#93bbd4', '#ffffff', '#d8cdb4', '#ffd25e', '#d9a326', '#bfe0b4', '#9fcf95', '#3b3a4a', '#cfd3dc', '#b98a5e', '#13204d', '#c92c12'
o = []; add = o.append
def P(g):
    """a shape as a path"""
    if g.is_empty: return ''
    gs = getattr(g, 'geoms', [g]); d = ''
    for q in gs:
        if q.geom_type == 'Polygon': d += ''.join('M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in ring.coords) + 'z' for ring in [q.exterior, *q.interiors])
        elif q.geom_type in ('LineString', 'LinearRing'): d += 'M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in q.coords)
        elif hasattr(q, 'geoms'): d += P(q)
    return d
def fill(g, c, e=''): add(f'<path d="{P(g)}" fill="{c}" fill-rule="evenodd" {e}/>')
def line(g, c, w, e=''): add(f'<path d="{P(g)}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" {e}/>')
def spline(pts, n=24):
    p = np.array([pts[0], *pts, pts[-1]], float); out = []
    for i in range(1, len(p) - 2):
        for u in np.linspace(0, 1, n, endpoint=False): a, b, c, d = p[i-1:i+3]; out.append(.5 * ((2*b) + (c-a)*u + (2*a-5*b+4*c-d)*u*u + (3*b-a-3*c+d)*u**3))
    return LineString([*out, p[-2]])
def blob(cx, cy, rx, ry, k=.12, seed=1, n=90):
    q = np.random.default_rng(seed); ph = q.random(5) * 6.28; am = q.random(5) * k; return Polygon([(cx + rx * (1 + sum(am[j] * math.sin((j + 2) * a + ph[j]) for j in range(5))) * math.cos(a), cy + ry * (1 + sum(am[j] * math.sin((j + 2) * a + ph[j]) for j in range(5))) * math.sin(a)) for a in np.linspace(0, 2 * math.pi, n, endpoint=False)])
def halo(x, y, s, size, c=INKC, w=700, a='middle', sp=0, e='', h=LAND, hw=None): add(f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{w}" text-anchor="{a}" letter-spacing="{sp}" {e} style="paint-order:stroke" stroke="{h}" stroke-width="{hw or size * .26:.1f}" stroke-linejoin="round" fill="{c}">{s}</text>')
rid = [0]
def along(g, s, size, c=INKC, w=500, off='50%', h=ROAD, dy=None, sp=.2):
    """a street's name, written along the street and never upside down"""
    x = list(g.coords)
    if x[0][0] > x[-1][0]: x = x[::-1]
    rid[0] += 1; i = f's{rid[0]}'; add(f'<path id="{i}" d="M{"L".join(f"{a:.1f} {b:.1f}" for a, b in x)}" fill="none"/><text font-size="{size}" font-weight="{w}" fill="{c}" letter-spacing="{sp}" dy="{size * .34 if dy is None else dy}" style="paint-order:stroke" stroke="{h}" stroke-width="{size * .28:.1f}" stroke-linejoin="round"><textPath href="#{i}" startOffset="{off}" text-anchor="middle">{s}</textPath></text>')
# ------------------------------------------------ the coast: the edge of the desk. after that it's the floor
desk = box(44, 236, 1036, 1206).buffer(14); add(f'<rect width="{W}" height="{H}" fill="{SEA}"/>')
for d, c in ((46, SEA2), (28, '#9dc3da'), (13, '#b7d5e6')): fill(desk.buffer(d), c, 'opacity=".7"')
fill(affinity.translate(desk, 0, 9), '#c9b48a'); fill(desk, LAND); line(desk.exterior, '#b59c6c', 2.5)
# ------------------------------------------------ what's on it
kb = affinity.rotate(box(236, 640, 806, 884).buffer(12), -2, origin=(520, 760)); lake = Point(214, 446); ring = lake.buffer(118).difference(lake.buffer(97)); ring2 = Point(276, 512).buffer(106).difference(Point(276, 512).buffer(92)); water = unary_union([ring, ring2, blob(186, 420, 40, 26, .3, 4), blob(330, 446, 13, 9, .3, 8)])
drip = spline([(118, 512), (100, 566), (120, 610), (92, 668), (104, 730), (60, 776), (26, 800)]).buffer(7); water = unary_union([water, drip.intersection(desk)]); cup = Point(848, 404)
plant = blob(918, 1064, 104, 102, .16, 12); mouse = affinity.rotate(affinity.scale(Point(908, 748).buffer(1, 64), 56, 88), 8); hill = [blob(168, 1024, 116 - 22 * k, 104 - 20 * k, .13, 21, 120) for k in range(5)]; tower = box(392, 262, 706, 330).buffer(8)
notes = [affinity.rotate(box(472 + i * 92, 1000 + (i % 2) * 20, 472 + i * 92 + 80, 1080 + (i % 2) * 20), a) for i, a in enumerate((-6, 5, -3))]; stapler = affinity.rotate(box(604, 404, 742, 446).buffer(8), -24); phone = affinity.rotate(box(424, 402, 510, 566).buffer(10), 9)
big = unary_union([kb.buffer(10), water.buffer(6), cup.buffer(98), plant.buffer(6), mouse.buffer(10), hill[0].buffer(4), tower.buffer(6), stapler.buffer(10), phone.buffer(10)] + [n.buffer(7) for n in notes])
# ------------------------------------------------ the main roads
ROADS = [('cable street', [(560, 336), (572, 400), (548, 470), (566, 560), (556, 640)]), ('elbow road', [(44, 926), (200, 930), (380, 916), (560, 918), (760, 908), (900, 888), (1036, 902)]), ('monday street (one way)', [(70, 250), (66, 330), (62, 460), (74, 560), (150, 640), (196, 760), (190, 860), (150, 930), (120, 990)]),
         ('tail road', [(908, 664), (900, 600), (948, 540), (1000, 470), (1000, 384), (990, 300), (962, 240)]), ('biro road', [(396, 300), (330, 310), (250, 300), (160, 296), (66, 330)]), ('crumb lane', [(806, 700), (850, 640), (900, 600)]), ('password lane (closed)', [(706, 300), (790, 290), (880, 290), (996, 346)]),
         ('friday street', [(700, 908), (690, 960), (780, 1010), (800, 1090), (780, 1204)]), ('old receipt row', [(300, 920), (330, 1000), (440, 1110), (560, 1130), (690, 1130), (790, 1120)]), ('lost lid avenue', [(558, 560), (660, 530), (760, 520), (850, 512), (978, 516)]), ('meeting street (no through road)', [(330, 1000), (300, 1090), (320, 1150), (300, 1186)])]
main = [(n, spline(p)) for n, p in ROADS]; trunk = unary_union([g for _, g in main])
# ------------------------------------------------ the back streets: whoever was nearest
pts = r.random((1500, 2)) * [1140, 1110] + [-30, 170]; keep = []
for p in pts:
    if all((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 > 33 ** 2 for q in keep) and not big.contains(Point(p)): keep.append(p)
V = Voronoi(np.array(keep)); cells = [Polygon(V.vertices[g]) for g in (V.regions[i] for i in V.point_region) if g and -1 not in g]; free = desk.buffer(-7).difference(big).difference(trunk.buffer(9))
for c in cells:
    b = c.buffer(-3.6).buffer(-1.4).buffer(1.4).intersection(free)
    if b.is_empty or b.area < 60: continue
    v = r.random(); fill(b, PARK if v < .055 else '#efe6d2' if v < .5 else BLOCK, 'stroke="#d9cdb2" stroke-width=".9"')
    if v >= .055 and b.area > 260:                        # a few buildings
        for _ in range(int(b.area / 300)):
            a = b.representative_point() if r.random() < .3 else Point(b.bounds[0] + r.random() * (b.bounds[2] - b.bounds[0]), b.bounds[1] + r.random() * (b.bounds[3] - b.bounds[1])); s = affinity.rotate(box(a.x - 4 - 4 * r.random(), a.y - 3 - 3 * r.random(), a.x + 4 + 4 * r.random(), a.y + 3 + 3 * r.random()), r.random() * 90)
            if b.buffer(-2).contains(s): fill(s, '#dccfae')
# small streets with small names, for whoever comes in close
NAMES = ['sticky street', 'thumb lane', 'the scenic route', 'paperclip way', 'undo crescent', 'left-handers’ close', 'snack pass', 'old password mews', 'lid lane', 'the long way round', 'stamp street', 'dust end', 'spare key row', 'wednesday', 'borrowed pen lane', 'dead battery yard', 'loose change', 'warranty walk', 'spoon street', 'tangle', 'quiet corner', 'draft lane', 'bent staple bend', 'blu tack hill']
rail = spline([(52, 1176), (240, 1142), (420, 962), (640, 968), (838, 936), (1000, 962), (1034, 966)])
clear = free.buffer(-3).difference(unary_union([rail.buffer(15), box(430, 915, 580, 950), box(890, 915, 990, 950), box(66, 1135, 176, 1166), box(515, 1086, 690, 1112), box(290, 592, 450, 616), box(596, 592, 724, 616), box(140, 700, 210, 722), box(236, 540, 340, 566)]))
RID = []
for (a, b), vs in zip(V.ridge_points, V.ridge_vertices):
    if -1 in vs: continue
    g = LineString(V.vertices[vs]); (g.length > 37 and clear.contains(g)) and RID.append(g)
RID.sort(key=lambda g: -g.length); used = []; LATER = []
for g in RID:
    c = g.centroid
    if len(used) < len(NAMES) and all(c.distance(u) > 74 for u in used): n = NAMES[len(used)]; used.append(c); LATER.append((affinity.scale(g, 1.6, 1.6), n))
# ------------------------------------------------ paint the big things
for k, h_ in enumerate(hill): fill(h_, ['#ece6d6', '#e6dec9', '#dfd5bb', '#d8ccad', '#d0c29f'][k]); line(h_.exterior, '#b8a67e', 1.3 if k else 1.8)
line(spline([(120, 990), (134, 1010), (118, 1034), (150, 1050), (166, 1028), (170, 1020)]), RED, 2.2, 'stroke-dasharray="1 5"')
fill(water, COFFEE); line(water.boundary, '#9a6d43', 1.6)
fill(plant, PARK); line(plant.exterior, PARK2, 3)
for a in range(0, 360, 40):                               # leaves, from above
    q = math.radians(a + 11); fill(affinity.rotate(Polygon([(918, 1064), (948, 1044), (996, 1056), (1012, 1064), (996, 1072), (948, 1084)]), a + 11, origin=(918, 1064)), PARK2 if a % 80 else '#8cc383'); line(LineString([(918 + 14 * math.cos(q), 1064 + 14 * math.sin(q)), (918 + 86 * math.cos(q), 1064 + 86 * math.sin(q))]), '#74ae6c', 1.4)
fill(Point(918, 1064).buffer(17), '#b98a5e')
fill(cup.buffer(92), '#ffffff', 'stroke="#c9bfa6" stroke-width="3"'); fill(cup.buffer(76), COFFEE); fill(cup.buffer(76).intersection(affinity.translate(cup.buffer(76), 7, 9)), '#a8794e'); hnd = affinity.rotate(affinity.scale(Point(0, 0).buffer(1).difference(Point(0, 0).buffer(.62)), 30, 24), 0); fill(affinity.translate(hnd, 958, 420).difference(cup.buffer(91)), '#ffffff', 'stroke="#c9bfa6" stroke-width="3"')
fill(tower, GREY); fill(tower.buffer(-7), '#dfe3ea'); fill(box(514, 268, 584, 324), GREY)
fill(phone, NAVY); fill(phone.buffer(-7), '#8fb4ff')
fill(stapler, RED); fill(affinity.rotate(box(612, 414, 700, 424), -24, origin=stapler.centroid), '#e0604a')
for n, c in zip(notes, ('#ffe27a', '#ffb0bd', '#ffe27a')): fill(n, c, 'stroke="#d9b545" stroke-width="1.2"')
fill(mouse, '#e7e2d6', 'stroke="#c4b897" stroke-width="2.5"'); line(affinity.rotate(LineString([(908, 660), (908, 716)]), 8, origin=(908, 748)), '#c4b897', 2.5); [line(affinity.rotate(affinity.scale(Point(908, 772).buffer(1, 64).exterior, a, a * 1.18), 8, origin=(908, 748)), ROAD, 5) for a in (15, 30, 45)]
# the keyboard: a proper grid, like they'd planned it
add('<g transform="rotate(-2 520 760)">'); fill(box(228, 632, 814, 892).buffer(10), '#d3cab5'); fill(box(228, 632, 814, 892).buffer(10).buffer(-3), '#f7f2e6')
def key(x, y, w, s, c='#e2d9c3', f=INKC, size=17, h=42): fill(box(x, y, x + w, y + h).buffer(-3).buffer(3), c); add(f'<text x="{x + w / 2}" y="{y + h / 2 + size * .34}" font-size="{size}" font-weight="700" text-anchor="middle" fill="{f}">{s}</text>')
for i, c in enumerate(['esc', *'1234567890']): key(236 + i * 47, 640, 41 if i else 41, c, '#ffb0bd' if i == 0 else '#e2d9c3', size=15 if i == 0 else 17)
key(753, 640, 55, 'delete', '#f7f2e6', '#b9ae95', 14)
for i, c in enumerate('qwertyuiop'): key(260 + i * 47, 690, 41, c)
for i, c in enumerate('asdfghjkl'): key(272 + i * 47, 740, 41, c, '#d8cdb0' if c in 'fj' else '#e2d9c3')
key(695, 740, 113, 'enter', '#ff8a70', '#5a1205', 19); key(730, 690, 78, '\\', size=16)
for i, c in enumerate('zxcvbnm'): key(296 + i * 47, 790, 41, c)
key(236, 790, 54, 'shift', size=14); key(625, 790, 41, '?', '#ffe27a'); key(672, 790, 136, 'the other shift', size=15)
key(368, 840, 276, 'space bar park', PARK, '#3d7a38', 21); key(236, 840, 60, 'fn', size=14); key(302, 840, 60, 'ctrl', size=14); key(650, 840, 74, 'alt', size=14); key(730, 840, 78, '← ↑ ↓ →', size=14)
add('</g>')
for g, n in LATER: along(g, n, min(8.2, g.length / 1.6 / len(n) * 2.0), '#8d8060', 700, h='#f4eddc', sp=.1)
# ------------------------------------------------ the main roads, the railway, and everybody's name
for _, g in main: line(g, MCASE, 15)
for _, g in main: line(g, MAIN, 11)
line(rail, '#ffffff', 8); line(rail, INKC, 5); line(rail, '#ffffff', 2.6, 'stroke-dasharray="9 9"')
for u, n, dx, dy in ((.06, 'sharpener', 6, -14), (.50, 'eraser junction', 0, -15), (.93, 'hb central', -22, -15)):
    q = rail.interpolate(u, normalized=True); fill(q.buffer(8), '#ffffff', f'stroke="{INKC}" stroke-width="3.5"'); halo(q.x + dx, q.y + dy, n, 16, h='#ffffff')
SZ = {'elbow road': (15, '27%'), 'cable street': (13.5, '36%'), 'monday street (one way)': (12.5, '36%'), 'tail road': (13.5, '58%'), 'biro road': (13.5, '46%'), 'crumb lane': (12.5, '46%'), 'password lane (closed)': (12.5, '54%'), 'friday street': (13, '66%'), 'old receipt row': (13, '52%'), 'lost lid avenue': (13.5, '50%'), 'meeting street (no through road)': (10.5, '50%')}
for n, g in main: s, off = SZ[n]; along(g, n, s, INKC, 700, off, MAIN)
halo(208, 430, 'lake', 30, '#5b3413', h=LAND); halo(208, 460, 'coffee', 30, '#5b3413', h=LAND); halo(300, 560, 'tuesday’s', 15, '#7a5230'); halo(150, 716, 'the drip', 15, '#7a5230', 500, 'start')
halo(848, 402, 'the mug', 27, '#ffffff', h='#8a5f39', hw=5); halo(848, 428, 'stadium. holds one.', 14.5, '#ffffff', 500, h='#8a5f39', hw=4)
halo(549, 303, 'the monitor', 26, '#565e72', h='#dfe3ea')
halo(168, 1024, 'mount', 21, '#6e5c34', h='#dfd5bb'); halo(168, 1047, 'paperwork', 21, '#6e5c34', h='#dfd5bb'); halo(168, 1068, '14 cm and rising', 13.5, '#6e5c34', 500, h='#e6dec9')
halo(918, 1070, 'the plant', 25, '#2f6b2b', h='#d5ecce', hw=8); halo(918, 1092, 'national park. one leaf a day.', 13.5, '#2f6b2b', 500, h='#d5ecce', hw=5)
halo(908, 768, 'mouse', 17, h='#e7e2d6'); halo(908, 787, 'estate', 17, h='#e7e2d6')
for (x, y), s in zip(((512, 1036), (604, 1056), (696, 1036)), ('call', 'call', 'done?')): halo(x, y + 10, s, 21, '#6b4b00' if s != 'done?' else '#6b4b00', h='none', hw=0)
halo(604, 1106, 'the post-it quarter', 17)
c = phone.centroid; halo(c.x, c.y - 4, 'the phone', 15.5, NAVY, h='#8fb4ff', hw=3); halo(c.x, c.y + 14, 'arrivals', 13, NAVY, 500, h='#8fb4ff', hw=3); halo(c.x, c.y + 29, 'mostly', 13, NAVY, 500, h='#8fb4ff', hw=3)
halo(684, 486, 'stapler works', 15.5, RED); halo(372, 610, 'in tray (congested)', 15); halo(660, 610, 'out tray (quiet)', 15)
for x, y, s, n in ((846, 600, 7, 'great crumb'), (838, 846, 5, 'little crumb'), (214, 610, 4, 'crumb')): fill(blob(x, y, s, s * .8, .3, int(x)), '#c99a4e', 'stroke="#a87a30" stroke-width="1.4"'); halo(x + (12 if x < 900 else 0), y + 5, n, 13.5, '#7d5a1e', 500, 'start')
# ------------------------------------------------ off the edge
def sea(x, y, s, size, a='middle', e=''): add(f'<text x="{x}" y="{y}" font-size="{size}" font-weight="500" font-style="italic" text-anchor="{a}" fill="#2f5f80" letter-spacing="1" {e}>{s}</text>')
sea(1062, 760, 'the floor', 19, 'middle', 'transform="rotate(90 1062 760)"'); sea(560, 219, 'the gap. mind it.', 16); sea(18, 1010, 'here be hairbands', 15, 'middle', 'transform="rotate(-90 18 1010)"')
add(f'<ellipse cx="22" cy="900" rx="10" ry="7" fill="none" stroke="#c92c12" stroke-width="3.4"/>')
add(f'<text x="44" y="112" font-size="104" font-weight="700" fill="{NAVY}" letter-spacing="-3">city map.</text><text x="48" y="168" font-size="37" font-weight="500" fill="{NAVY}">it’s a desk. population: one, and a mug.</text>')
# compass, scale, and somebody to say where you are
add(f'<g transform="translate(972 124)"><circle r="48" fill="#ffffff"/><path d="M0 -40L10 0L0 9L-10 0z" fill="{RED}"/><path d="M0 40L10 0L0 9L-10 0z" fill="{NAVY}"/><text y="-54" x="0" text-anchor="middle" font-size="19" font-weight="700" fill="{NAVY}">window</text></g>')
add(f'<path d="M48 1262v10h224v-10" fill="none" stroke="{NAVY}" stroke-width="4"/><text x="48" y="1300" font-size="26" font-weight="700" fill="{NAVY}">20 cm, or about a morning</text><text x="1032" y="1272" text-anchor="end" font-size="30" font-weight="700" fill="{NAVY}">@officenoun</text><text x="1032" y="1304" text-anchor="end" font-size="24" font-weight="500" fill="{NAVY}">genuary 5, 2027</text>')
gr = folk.grid([PART['bodies']['body-red'], PART['heads']['head-taxi'], PART['glasses']['glasses-square-black']]); im = np.zeros((32, 32, 4), np.uint8)
for j in range(32):
    for i in range(32):
        if gr[j][i]: im[j, i] = [int(gr[j][i][k:k + 2], 16) for k in (4, 2, 0)] + [255]
u = base64.b64encode(cv2.imencode('.png', cv2.resize(im, (96, 96), interpolation=cv2.INTER_NEAREST))[1]).decode(); nx, ny = 112, 926
add(f'<ellipse cx="{nx}" cy="{ny}" rx="24" ry="7" fill="#000" opacity=".22"/><image href="data:image/png;base64,{u}" x="{nx-48}" y="{ny-96}" width="96" height="96" style="image-rendering:pixelated"/>'); halo(nx, ny + 24, 'you are here', 17, RED, h='#ffffff')
F = '/tmp/wk/presents/public/lights/jost-latin-%d-normal.woff2'; CSS = f'<meta charset="utf-8"><style>@font-face{{font-family:J;src:url(file://{F % 700});font-weight:700}}@font-face{{font-family:J;src:url(file://{F % 500});font-weight:500}}body{{margin:0}}svg{{display:block;font-family:J}}</style>'
open(TMP + '/p.html', 'w').write(CSS + f'<svg width="{W}" height="{H}" viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg">{"".join(o)}</svg>')
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files']); g = b.new_page(viewport={'width': W, 'height': H}, device_scale_factor=SC); g.goto(f'file://{TMP}/p.html'); g.evaluate('document.fonts.ready'); g.wait_for_timeout(400); g.screenshot(path=OUT); b.close()
print(OUT, len(cells), 'blocks', len(LATER), 'small names')
