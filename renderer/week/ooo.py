"""out of office replies, ranked, on a printed certificate.   python3 ooo.py out.png"""
from _b import *
W, H = 1200, 1500; OUT = sys.argv[1]; r = random.Random(1)
P, G, GOLD, INK = '#f6efd9', '#1d4a3a', '#a87f24', '#1f2a24'
o = [f'<rect width="{W}" height="{H}" fill="{P}"/>']; a = o.append
# engraved border: two bands of woven waves and a rosette at each corner
def wave(x0, y0, x1, y1, ph, c):
    d = math.hypot(x1 - x0, y1 - y0); ux, uy = (x1 - x0) / d, (y1 - y0) / d; p = []
    for i in range(int(d / 3) + 1):
        t = i * 3; s = 17 * math.sin(t / 34 * 2 * math.pi + ph); p.append(f'{x0 + ux * t - uy * s:.1f} {y0 + uy * t + ux * s:.1f}')
    a(f'<path d="M{"L".join(p)}" fill="none" stroke="{c}" stroke-width="1.6"/>')
for k in range(4):
    for x0, y0, x1, y1 in ((58, 58, 1142, 58), (1142, 58, 1142, 1442), (1142, 1442, 58, 1442), (58, 1442, 58, 58)): wave(x0, y0, x1, y1, k * math.pi / 2, G)
for x, y in ((58, 58), (1142, 58), (58, 1442), (1142, 1442)):
    a(f'<circle cx="{x}" cy="{y}" r="36" fill="{P}" stroke="{G}" stroke-width="3"/>' + ''.join(f'<ellipse cx="{x}" cy="{y}" rx="33" ry="11" fill="none" stroke="{G}" stroke-width="1.3" transform="rotate({q} {x} {y})"/>' for q in range(0, 180, 22)))
a(f'<rect x="28" y="28" width="1144" height="1444" fill="none" stroke="{G}" stroke-width="4"/><rect x="88" y="88" width="1024" height="1324" fill="none" stroke="{GOLD}" stroke-width="3"/>')
F = lambda x, y, z, t, c=INK, w=400, st='normal', fam='Fell', ex='': a(T(x, y, z, t, c, w, 'middle', fam, f'font-style="{st}" ' + ex))
F(600, 168, 37, 'the office certifies that these are', G, st='italic')
F(600, 268, 84, 'the best out-of-office', G, 700, fam='Play'); F(600, 362, 84, 'replies of the year', G, 700, fam='Play')
a(f'<path d="M330 402H560M640 402H870" stroke="{GOLD}" stroke-width="3"/><path d="M600 386l16 16l-16 16l-16 -16Z" fill="{GOLD}"/>')
F(600, 462, 34, 'ranked by the front desk, who had time.', st='italic')
BASE = 1190
def step(cx, h, rank, note):
    x, y = cx - 116, BASE - h
    a(f'<rect x="{x}" y="{y}" width="232" height="{h}" fill="#e9dfbf" stroke="{G}" stroke-width="4"/>' + ''.join(f'<path d="M{xx} {y + 4}V{BASE - 4}" stroke="{G}" stroke-width="1" opacity=".35"/>' for xx in list(range(x + 8, x + 40, 6)) + list(range(x + 196, x + 228, 4))))
    a(f'<rect x="{x - 6}" y="{y}" width="244" height="18" fill="{G}"/>')
    F(cx, y + 86, 62, rank, G, 700, fam='Play')
    for i, l in enumerate(note): F(cx, y + 130 + i * 32, 28, l, st='italic')
def card(cx, top, lines, gold=False):
    x = cx - 112; y = BASE - top - 196
    if gold:
        a(''.join(f'<path d="M{cx} {y + 90}L{cx + 260 * math.cos(q):.0f} {y + 90 + 190 * math.sin(q):.0f}L{cx + 260 * math.cos(q + .09):.0f} {y + 90 + 190 * math.sin(q + .09):.0f}Z" fill="#e8c35a" opacity=".3"/>' for q in [i * math.pi / 9 for i in range(9, 18)]))
    a(f'<rect x="{x + 6}" y="{y + 8}" width="224" height="180" fill="#000" opacity=".18"/><rect x="{x}" y="{y}" width="224" height="180" fill="#fffdf6" stroke="{GOLD if gold else G}" stroke-width="{7 if gold else 3}"/><rect x="{x}" y="{y}" width="224" height="42" fill="{GOLD if gold else G}"/>')
    a(T(cx, y + 29, 24, 'automatic reply', '#fffdf6', 700, 'middle', 'Courier'))
    for i, l in enumerate(lines): a(T(cx, y + 126 - (len(lines) - 1) * 20 + i * 40, 33, l, INK, 700, 'middle', 'Courier'))
step(228, 330, '2nd', ['no date.', 'no promises.']); card(228, 330, ['back.'])
step(476, 430, '1st', ['says nothing.', 'means it.', 'flawless.']); card(476, 430, [], True)
step(724, 270, '3rd', ['bold. vague.', 'we respect it.']); card(724, 270, ['back in', 'the new', 'year.'])
step(972, 220, '4th', ['too specific.', 'they’ll check.']); card(972, 220, ['back', 'monday.'])
a(f'<path d="M84 {BASE}H1116" stroke="{G}" stroke-width="6"/>')
a(f'<path d="M150 1300H470" stroke="{INK}" stroke-width="2"/>')
a(T(310, 1288, 50, 'the front desk', '#1c3f94', 700, 'middle', 'Hand')); F(310, 1332, 25, 'signed, eventually', st='italic')
a(N(('gold', 'mailbox', 'square-black'), 930, 1348, 5, .2))
a(T(108, 1394, 17, 'serial no. ' + CA, G, 600, fam=M) + T(1092, 1396, 28, '@officenoun', G, 700, 'end'))
render(W, H, ''.join(o), 'ooo', OUT, 2.4)
