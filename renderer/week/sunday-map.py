"""an old map of a sunday, drawn as an island.   python3 sunday-map.py out.png"""
from _b import *
W, H = 1200, 1500; OUT = sys.argv[1]; r = random.Random(27)
INK = '#4a2f1b'; RED = '#a4341f'; SEA = '#dcc99c'; LAND = '#f4e6c1'
o = []; a = o.append
I = lambda x, y, z, t, fill=INK, an='middle', ex='', w=400, st='italic': a(T(x, y, z, t, fill, w, an, 'Fell', f'font-style="{st}" ' + ex))
halo = 'stroke="#f4e6c1" stroke-width="9" stroke-linejoin="round" paint-order="stroke"'
a(f'<defs><radialGradient id="age" cx=".5" cy=".45" r=".75"><stop offset=".55" stop-color="#8a5a20" stop-opacity="0"/><stop offset="1" stop-color="#5a3208" stop-opacity=".55"/></radialGradient></defs><rect width="{W}" height="{H}" fill="{SEA}"/>')
for _ in range(60): a(f'<ellipse cx="{r.randint(0, W)}" cy="{r.randint(0, H)}" rx="{r.randint(20, 120)}" ry="{r.randint(14, 80)}" fill="#a97a35" opacity="{r.uniform(.03, .09):.2f}"/>')
isle = [(250, 300), (380, 272), (500, 318), (640, 330), (760, 392), (812, 486), (900, 560), (1010, 640), (1040, 760), (990, 870), (1028, 960), (1128, 1050), (1132, 1150), (1050, 1222), (930, 1196), (850, 1112), (744, 1138), (650, 1238), (500, 1262), (350, 1228), (190, 1150), (112, 1030), (140, 900), (92, 800), (118, 700), (230, 668), (326, 628), (332, 560), (270, 508), (160, 500), (108, 428), (148, 338)]
path = wob(isle, 4, 7, 16); a(f'<clipPath id="land"><path d="{path}"/></clipPath>')
for w, op in ((52, .16), (32, .26), (16, .4)): a(f'<path d="{path}" fill="none" stroke="{INK}" stroke-width="{w}" opacity="{op}"/><path d="{path}" fill="none" stroke="{SEA}" stroke-width="{w - 4}"/>')
for y in range(232, 1300, 46):
    for x in range(64, 1150, 88): 
        if r.random() < .5: a(f'<path d="M{x + r.randint(-20, 20)} {y}q9 -9 18 0q9 9 18 0q9 -9 18 0" fill="none" stroke="{INK}" stroke-width="2" opacity=".42"/>')
a(f'<path d="{path}" fill="{LAND}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>')
# the cape, where it has got dark
a('<g clip-path="url(#land)"><radialGradient id="dk" gradientUnits="userSpaceOnUse" cx="1085" cy="1150" r="290"><stop offset=".4" stop-color="#1d2a55" stop-opacity=".97"/><stop offset="1" stop-color="#1d2a55" stop-opacity="0"/></radialGradient><rect x="0" y="0" width="1200" height="1500" fill="url(#dk)"/></g>')
for x, y in ((1088, 1076), (1052, 1052), (1100, 1146), (990, 1180), (940, 1150), (1070, 1188), (1012, 1036)): a(f'<path d="M{x} {y - 9}L{x + 2.5} {y - 2.5}L{x + 9} {y}L{x + 2.5} {y + 2.5}L{x} {y + 9}L{x - 2.5} {y + 2.5}L{x - 9} {y}L{x - 2.5} {y - 2.5}Z" fill="#ffe9a8"/>')
a('<path d="M1040 1140l8 -62h16l8 62Z" fill="#f4e6c1" stroke="#20160c" stroke-width="3"/><rect x="1045" y="1060" width="22" height="18" fill="#ffd45a" stroke="#20160c" stroke-width="3"/><path d="M1042 1060l14 -16l14 16Z" fill="#a4341f"/><path d="M1045 1068L968 1044M1067 1068L1130 1046" stroke="#ffd45a" stroke-width="5" opacity=".55"/>')
# title
a(f'<rect x="190" y="58" width="820" height="158" rx="6" fill="{LAND}" stroke="{INK}" stroke-width="5"/><rect x="202" y="70" width="796" height="134" fill="none" stroke="{INK}" stroke-width="1.5"/>')
for sx, d in ((190, -1), (1010, 1)): a(f'<path d="M{sx} 90q{d * 66} -6 {d * 58} 34q{-d * 6} 26 {-d * 30} 14M{sx} 184q{d * 66} 6 {d * 58} -34" fill="none" stroke="{INK}" stroke-width="5"/>')
I(600, 142, 76, 'a map of a sunday'); I(600, 186, 30, 'surveyed from the sofa, not to scale', RED)
# the route
route = [(236, 368), (330, 420), (440, 430), (500, 520), (430, 620), (330, 708), (262, 800), (330, 930), (470, 950), (600, 900), (720, 940), (800, 1030), (900, 1070), (985, 1100), (900, 1130), (790, 1090), (660, 1150), (520, 1180)]
d = f'M{route[0][0]} {route[0][1]}'
for i in range(len(route) - 1):
    p0, p1, p2, p3 = route[max(i - 1, 0)], route[i], route[i + 1], route[min(i + 2, len(route) - 1)]
    d += f'C{p1[0] + (p2[0] - p0[0]) / 6:.0f} {p1[1] + (p2[1] - p0[1]) / 6:.0f} {p2[0] - (p3[0] - p1[0]) / 6:.0f} {p2[1] - (p3[1] - p1[1]) / 6:.0f} {p2[0]} {p2[1]}'
a(f'<path d="{d}" fill="none" stroke="{LAND}" stroke-width="12" stroke-linecap="round" opacity=".8"/><path d="{d}" fill="none" stroke="{RED}" stroke-width="6" stroke-dasharray="4 15" stroke-linecap="round"/>')
for x, y in (route[0], route[-1]): a(f'<circle cx="{x}" cy="{y}" r="14" fill="{RED}" stroke="{LAND}" stroke-width="4"/>')
I(266, 344, 34, 'you wake up', RED, 'start', halo); I(520, 1224, 34, 'bed, eventually', RED, ex=halo)
# bay of second coffee
I(214, 560, 40, 'bay of', ex=halo); I(214, 604, 40, 'second coffee', ex=halo)
a(f'<g transform="translate(150 450)" stroke="{INK}" stroke-width="4" fill="{LAND}"><path d="M-22 -20H22L18 16Q0 26 -18 16Z"/><path d="M22 -12q20 0 14 14q-4 9 -18 8" fill="none"/><path d="M-8 -28q-8 -10 0 -18M8 -28q-8 -10 0 -18" fill="none"/></g>')
# breakfast village
for x, y in ((590, 420), (636, 440), (678, 414)): a(f'<path d="M{x - 17} {y}V{y - 22}L{x} {y - 40}L{x + 17} {y - 22}V{y}Z" fill="{LAND}" stroke="{INK}" stroke-width="4"/><path d="M{x - 17} {y - 22}L{x} {y - 40}L{x + 17} {y - 22}Z" fill="{RED}" stroke="{INK}" stroke-width="4"/>')
I(636, 486, 32, 'breakfast, still')
# forest of one more episode
for i in range(34):
    x, y = 590 + (i % 9) * 36 + (i // 9) * 14, 562 + (i // 9) * 36 + r.randint(-6, 6)
    if i < 27 or i % 9 < 7: a(f'<path d="M{x} {y - 30}L{x + 15} {y}H{x - 15}Z" fill="#8a7a4a" stroke="{INK}" stroke-width="2.5"/><path d="M{x} {y}v10" stroke="{INK}" stroke-width="3"/>')
I(780, 708, 34, 'forest of one more episode', ex=halo)
# the long afternoon
for x, y in ((420, 790), (560, 760), (700, 800), (860, 780), (930, 840), (210, 940), (250, 1000)):
    a(f'<path d="M{x} {y}L{x + 96} {y + 30}l8 -7L{x + 6} {y - 4}Z" fill="{INK}" opacity=".2"/><path d="M{x} {y}v-28" stroke="{INK}" stroke-width="4"/><circle cx="{x}" cy="{y - 38}" r="15" fill="#b9a55e" stroke="{INK}" stroke-width="3"/>')
I(590, 848, 62, 'the long afternoon', ex=halo + ' letter-spacing="3"')
a(N(('peachy-B', 'mug', 'square-black'), 500, 1112, 5))
I(726, 1052, 28, 'snack marsh', ex=halo)
for x, y in ((700, 1006), (748, 1014), (726, 984), (676, 1026)): a(f'<path d="M{x} {y}l-8 -18M{x} {y}v-24M{x} {y}l8 -18" stroke="{INK}" stroke-width="2.5"/>')
# mount laundry, off shore
mi = [(880, 438), (940, 408), (1090, 410), (1146, 446), (1096, 478), (940, 480)]
a(f'<path d="{wob(mi, 9, 5, 14)}" fill="{LAND}" stroke="{INK}" stroke-width="4"/>')
for pts, c in (([(922, 448), (962, 392), (1000, 368), (1030, 300), (1066, 346), (1080, 392), (1118, 448)], '#c9b98c'),):
    a(f'<path d="{wob(pts, 2, 7, 12)}" fill="{c}" stroke="{INK}" stroke-width="4"/>')
for x, y, c, q in ((990, 414, '#b4553c', -18), (1050, 388, '#6b7f8e', 24), (1026, 342, '#d9a441', -8), (1070, 428, '#8a7a9a', 10), (962, 438, '#6f8a5c', 6), (1028, 432, '#f4e6c1', -30)):
    a(f'<g transform="translate({x} {y}) rotate({q})" fill="{c}" stroke="{INK}" stroke-width="3"><path d="M-14 -14L-30 -4L-22 8L-14 4V18H14V4L22 8L30 -4L14 -14Q0 -4 -14 -14Z"/></g>')
a(f'<path d="M1034 300v-32" stroke="{INK}" stroke-width="3"/><path d="M1034 268q14 -4 20 2l-4 8q-8 -6 -16 -2Z" fill="{RED}" stroke="{INK}" stroke-width="2"/>')
I(1020, 522, 34, 'mount laundry', ex=halo.replace('#f4e6c1', SEA)); I(1020, 552, 25, '(seen from a distance)', RED, ex=halo.replace('#f4e6c1', SEA))
a(f'<path d="M786 422L898 380" stroke="{INK}" stroke-width="2.5" stroke-dasharray="10 9"/><circle cx="780" cy="424" r="7" fill="{INK}"/>')
# the cape
I(936, 1262, 38, 'the cape of', ex=halo.replace('#f4e6c1', SEA)); I(936, 1304, 38, '“it’s dark already”', ex=halo.replace('#f4e6c1', SEA))
# compass
cx, cy = 150, 1262
a(f'<circle cx="{cx}" cy="{cy}" r="50" fill="none" stroke="{INK}" stroke-width="2.5"/><circle cx="{cx}" cy="{cy}" r="40" fill="none" stroke="{INK}" stroke-width="1" stroke-dasharray="3 5"/>')
for q, l in ((0, 72), (90, 72), (180, 72), (270, 72), (45, 40), (135, 40), (225, 40), (315, 40)): a(f'<g transform="translate({cx} {cy}) rotate({q})"><path d="M0 {-l}L9 -9L0 0Z" fill="{INK}"/><path d="M0 {-l}L-9 -9L0 0Z" fill="{LAND}" stroke="{INK}" stroke-width="2"/></g>')
for dx, dy, t in ((0, -84, 'nap'), (0, 106, 'snack'), (110, 8, 'errand'), (-102, 8, 'tea')): I(cx + dx, cy + dy, 27, t)
a('<rect width="1200" height="1500" fill="url(#age)"/>')
a(f'<rect x="20" y="20" width="1160" height="1460" fill="none" stroke="{INK}" stroke-width="6"/><rect x="32" y="32" width="1136" height="1436" fill="none" stroke="{INK}" stroke-width="2"/>')
I(600, 1400, 66, 'where are you on it?')
a(foot(W, H, INK, INK, 1452, 50, 50))
render(W, H, ''.join(o), 'map', OUT, 3.2)
