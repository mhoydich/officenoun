"""the building at night with one window on.   python3 quiet-building.py out.png"""
import random, sys
from _a import *
W, H = 1200, 1500; r = random.Random(25)
o = ['''<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070d26"/><stop offset=".5" stop-color="#14214f"/><stop offset=".86" stop-color="#3b4480"/><stop offset="1" stop-color="#6b5a8c"/></linearGradient>
<radialGradient id="glow"><stop offset="0" stop-color="#ffc861" stop-opacity=".62"/><stop offset=".45" stop-color="#ffb04a" stop-opacity=".18"/><stop offset="1" stop-color="#ffb04a" stop-opacity="0"/></radialGradient>
<linearGradient id="room" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a8"/><stop offset="1" stop-color="#ffc45c"/></linearGradient></defs>''']; a = o.append
a(f'<rect width="{W}" height="{H}" fill="url(#sky)"/>')
for i in range(230):
    y = r.uniform(20, 1080); sx = r.uniform(10, 1190)
    if 190 < sx < 1010 and 270 < y < 470: continue
    a(f'<circle cx="{sx:.0f}" cy="{y:.0f}" r="{r.choice([1, 1, 1.4, 1.4, 2, 2.8])}" fill="#fff6dd" opacity="{r.uniform(.25, .85) * (1 - y/1700):.2f}"/>')
a('<mask id="mm"><rect width="1200" height="1500" fill="#000"/><circle cx="1014" cy="170" r="62" fill="#fff"/><circle cx="986" cy="152" r="56" fill="#000"/></mask><circle cx="1014" cy="170" r="62" fill="#ffeecb" mask="url(#mm)"/>')
a(T(600, 372, 104, 'there’s a light on.', '#ffeecb', 700, 'middle', 'J', 'letter-spacing="-3"') + T(600, 448, 50, 'say hi.', '#ffc45c', 500, 'middle'))
# the town behind, low and far
x = -20
while x < W:
    bw, bh = r.randint(70, 170), r.randint(60, 190); a(f'<rect x="{x}" y="{1384-bh}" width="{bw}" height="{bh}" fill="#141c45"/>'); x += bw + r.randint(0, 20)
BX, BY, BW = 214, 620, 772
a(f'<rect x="{BX-18}" y="{BY-22}" width="{BW+36}" height="30" fill="#0c1233"/><rect x="{BX}" y="{BY}" width="{BW}" height="{1384-BY}" fill="#0f1640"/><rect x="{BX+96}" y="{BY-62}" width="110" height="42" fill="#0c1233"/><path d="M{BX+566} {BY-20}l8 -34M{BX+650} {BY-20}l-8 -34" stroke="#0c1233" stroke-width="7"/><path d="M{BX+564} {BY-52}v-46l44 -18l44 18v46Z" fill="#0c1233"/>')
WW, WHt = 144, 158; lit = (2, 1)
cells = [(c, j, BX + 40 + c * (WW + 38.6), BY + 42 + j * (WHt + 40)) for j in range(3) for c in range(4)]
lx, ly = next((x, y) for c, j, x, y in cells if (c, j) == lit)
a(f'<circle cx="{lx+WW/2}" cy="{ly+WHt/2}" r="330" fill="url(#glow)"/>')
for c, j, x, y in cells:
    if (c, j) == lit:
        a(f'<rect x="{x-9}" y="{y-9}" width="{WW+18}" height="{WHt+18}" rx="4" fill="#fff3cf"/><rect x="{x}" y="{y}" width="{WW}" height="{WHt}" fill="url(#room)"/>')
        a(N(('red', 'mug', 'square-black'), x + WW/2, y + WHt, 4))
    else:
        a(f'<rect x="{x}" y="{y}" width="{WW}" height="{WHt}" fill="#1c2657"/><path d="M{x} {y+WHt*.7:.0f}L{x+WW*.72:.0f} {y}H{x+WW}L{x} {y+WHt}Z" fill="#8fb4ff" opacity=".05"/><path d="M{x+WW/2} {y}V{y+WHt}" stroke="#0f1640" stroke-width="5"/>')
    a(f'<rect x="{x-12}" y="{y+WHt+(9 if (c, j) == lit else 0)}" width="{WW+24}" height="10" fill="#2b356c"/>')
a(f'<rect x="{600-72}" y="1248" width="144" height="136" fill="#1c2657"/><path d="M600 1248V1384" stroke="#0f1640" stroke-width="6"/><rect x="{600-96}" y="1232" width="192" height="18" fill="#2b356c"/>')
a(f'<rect y="1384" width="{W}" height="{H-1384}" fill="#090e29"/><path d="M0 1384H{W}" stroke="#2b356c" stroke-width="4"/>')
a(marks(W, H, '#c9c4e0', '#ffeecb', .8))
render(''.join(o), W, H, sys.argv[1], 1.8)
