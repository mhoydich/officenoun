"""a blueprint of the last week of the year.   python3 last-week.py out.png"""
from _b import *
W, H = 1200, 1500; OUT = sys.argv[1]; r = random.Random(30)
BG, WH, SOFT = '#14489a', '#eef6ff', '#a9cbf5'
o = [f'<rect width="{W}" height="{H}" fill="{BG}"/>']; a = o.append
a(''.join(f'<path d="M{x} 0V{H}" stroke="#fff" stroke-width="{2 if x % 150 == 0 else 1}" opacity="{.16 if x % 150 == 0 else .08}"/>' for x in range(0, W + 1, 30)) + ''.join(f'<path d="M0 {y}H{W}" stroke="#fff" stroke-width="{2 if y % 150 == 0 else 1}" opacity="{.16 if y % 150 == 0 else .08}"/>' for y in range(0, H + 1, 30)))
a('<defs><radialGradient id="v" cx=".5" cy=".45" r=".75"><stop offset=".5" stop-color="#001840" stop-opacity="0"/><stop offset="1" stop-color="#001840" stop-opacity=".55"/></radialGradient><filter id="wh" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0.13 0.25 0.05 0 0.55  0.13 0.25 0.05 0 0.62  0.06 0.11 0.02 0 0.8  0 0 0 1 0"/></filter></defs><rect width="1200" height="1500" fill="url(#v)"/>')
a(f'<rect x="28" y="28" width="1144" height="1444" fill="none" stroke="{WH}" stroke-width="4"/><rect x="40" y="40" width="1120" height="1420" fill="none" stroke="{WH}" stroke-width="1.5"/>')
F = "'IBM Plex Mono'"
def t(x, y, z, s, an='start', c=WH, w=600, fam=F, ex=''): a(T(x, y, z, s, c, w, an, fam, ex))
def P(d, w=4, fill='none', dash='', c=WH): a(f'<path d="{d}" fill="{fill}" stroke="{c}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round"' + (f' stroke-dasharray="{dash}"' if dash else '') + '/>')
def C(x, y, q, w=4, fill='none', dash=''): a(f'<circle cx="{x}" cy="{y}" r="{q}" fill="{fill}" stroke="{WH}" stroke-width="{w}"' + (f' stroke-dasharray="{dash}"' if dash else '') + '/>')
t(70, 130, 64, 'the last week of the year', fam='J', w=700)
t(70, 184, 30, 'a small machine. general arrangement.', c=SOFT)
# hopper
P('M250 310H650L520 462H380Z', 5, 'rgba(255,255,255,.06)'); P('M236 292H664V310H236Z', 4)
for x in range(290, 640, 40): P(f'M{x} 310L{380 + (x - 250) * .35:.0f} 462', 1.5, dash='7 9', c=SOFT)
# loose ends going in
for x, y in ((300, 262), (385, 244), (470, 268), (540, 240), (590, 272), (430, 290), (520, 288)):
    P(f'M{x} {y}c{r.randint(10, 40)} {r.randint(-34, -10)} {r.randint(-30, 20)} {r.randint(10, 34)} {r.randint(14, 40)} {r.randint(4, 26)}s{r.randint(-20, 30)} {r.randint(-20, 14)} {r.randint(-6, 30)} {r.randint(2, 16)}', 4)
P('M332 214l40 8l-8 32l-40 -8ZM492 208l44 -10l6 30l-44 10Z', 3)
P('M380 462V500H520V462', 5)
# casing
P('M230 500H790V1010H230Z', 5, 'rgba(255,255,255,.04)'); P('M244 514H776V996H244Z', 1.5, c=SOFT)
for x, y in ((262, 532), (758, 532), (262, 978), (758, 978)): C(x, y, 9, 3); P(f'M{x - 6} {y}H{x + 6}', 3)
def gear(x, y, q, n, ph=0):
    pts = []
    for i in range(n):
        for k, rr in ((0, q), (.18, q + 24), (.45, q + 24), (.63, q)):
            th = (i + k) / n * 6.2832 + ph; pts.append(f'{x + rr * math.cos(th):.1f} {y + rr * math.sin(th):.1f}')
    P('M' + 'L'.join(pts) + 'Z', 4, 'rgba(255,255,255,.09)'); C(x, y, q * .68, 2, dash='10 8'); C(x, y, q * .24, 4); C(x, y, 7, 4, WH)
    for i in range(4): th = i * 1.5708 + ph; P(f'M{x + q * .24 * math.cos(th):.0f} {y + q * .24 * math.sin(th):.0f}L{x + q * .68 * math.cos(th):.0f} {y + q * .68 * math.sin(th):.0f}', 3)
    P(f'M{x - q - 44} {y}H{x + q + 44}M{x} {y - q - 44}V{y + q + 44}', 1, dash='22 6 4 6', c=SOFT)
gear(410, 660, 104, 14, .1); gear(600, 800, 90, 12, .33); gear(420, 884, 56, 9, .2)
# the dial
C(975, 660, 142, 5); C(975, 660, 128, 1.5)
for i in range(13):
    th = math.pi + i / 12 * math.pi; q = 100 if i % 6 == 0 else 112; P(f'M{975 + q * math.cos(th):.0f} {660 + q * math.sin(th):.0f}L{975 + 124 * math.cos(th):.0f} {660 + 124 * math.sin(th):.0f}', 3)
th = math.pi * 1.2; P(f'M975 660L{975 + 98 * math.cos(th):.0f} {660 + 98 * math.sin(th):.0f}', 8); C(975, 660, 13, 4, BG)
t(916, 704, 27, 'soon', 'middle'); t(1027, 704, 27, 'january', 'middle')
P('M790 650H833M790 672H833', 4)
# chute and tray, and the one pie
P('M560 1010V1062L700 1150M640 1010V1036L748 1104', 5)
P('M640 1226H1000L1030 1176M640 1226L610 1176M610 1176H1030', 5); P('M640 1226V1246H1000V1226', 3)
P('M762 1176q0 8 10 14h96q10 -6 10 -14', 4); P('M752 1176h136l-6 -14h-124Z', 4, 'rgba(255,255,255,.2)')
P('M764 1162q56 -52 112 0', 4, 'rgba(255,255,255,.14)')
P('M820 1120l6 12l13 2l-9 9l2 13l-12 -6l-12 6l2 -13l-9 -9l13 -2Z', 3, WH)
P('M792 1104q-10 -14 0 -28M848 1104q-10 -14 0 -28', 3)
# crank and operator
P('M230 750H176M176 750V836M176 836H132', 9); C(176, 750, 16, 4, BG); C(126, 836, 13, 4, BG)
a(N(('grayscale-7', 'hardhat', 'square-black'), 135, 1226, 5, 0, 'filter="url(#wh)"')); P('M50 1228H230', 3); P(''.join(f'M{x} 1230l-12 16' for x in range(62, 240, 24)), 2, c=SOFT)
# call-outs
def call(letter, fx, fy, tx, ty, lines, lx, ly, an='start'):
    P(f'M{fx} {fy}L{tx} {ty}', 2); C(fx, fy, 5, 2, WH); C(tx, ty, 24, 3, BG); t(tx, ty + 10, 27, letter, 'middle', w=700)
    for i, s in enumerate(lines): t(lx, ly + i * 34, 27, s, an, WH if i == 0 else SOFT)
call('A', 610, 352, 726, 300, ['hopper: loose ends', 'assorted. some knotted.'], 764, 296)
call('B', 500, 610, 800, 420, ['gears: that thing,', 'the other thing'], 838, 416)
call('C', 975, 800, 975, 866, ['dial: how soon', 'stuck on “soon”'], 975, 934, 'middle')
call('D', 176, 800, 108, 956, [], 0, 0); t(70, 1018, 27, 'crank,'); t(70, 1052, 27, 'optional', c=SOFT)
call('E', 764, 1180, 544, 1196, ['output: one', 'mince pie'], 506, 1192, 'end')
call('F', 250, 996, 300, 1088, ['spare screw.', 'no idea.'], 340, 1086)
P('M250 1140l18 -18M254 1144l18 -18M262 1122l-6 -6l-14 14l6 6', 3)
# title block
P('M70 1280H1130V1432H70ZM70 1356H1130M560 1280V1432M850 1356V1432', 3)
t(90, 1328, 30, 'title: the last week'); t(580, 1328, 30, 'scale: about a week'); t(90, 1404, 30, 'drawn by: the office'); t(580, 1404, 28, 'checked: no'); t(870, 1404, 28, 'sheet 1 of 1')
a(T(70, 1455, 15.5, 'serial no. ' + CA, SOFT, 600, fam=M) + T(1134, 1456, 24, '@officenoun', WH, 700, 'end'))
render(W, H, ''.join(o), 'blue', OUT, 3.2)
