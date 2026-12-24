"""the philippines: the front of a jeepney, chrome and house paint.   python3 ph.py"""
from common import *
import math, random
fonts('lilita-one/400', 'titan-one/400', 'bungee/400', 'bungee-shade/400', 'lobster/400', 'kanit/700', 'kanit/900', 'ibm-plex-mono/700')
RED, YEL, BLU, GRN, INK, CRM, ORG, PNK = '#d81f26', '#ffd21c', '#1457c9', '#0f9a52', '#171210', '#fff6de', '#ff7a18', '#ef2f86'
LIL = 'font-family="Lilita One"'; TIT = 'font-family="Titan One"'; BUN = 'font-family="Bungee"'; KB = 'font-family="Kanit" font-weight="700"'; MONO = "font-family=\"'IBM Plex Mono'\" font-weight=\"700\""
r = random.Random(7)

def t(x, y, s, size, fill, font=LIL, edge=None, ew=0, anchor='middle', fit=None, shade=None):
    a = f'x="{x}" y="{y}" font-size="{size}" text-anchor="{anchor}" {font}' + (f' textLength="{fit}" lengthAdjust="spacingAndGlyphs"' if fit else ''); o = ''
    if shade: o += ''.join(f'<text {a} transform="translate({k} {k})" fill="{shade}" stroke="{shade}" stroke-width="{ew}" stroke-linejoin="round">{s}</text>' for k in (7, 5, 3))
    if edge: o += f'<text {a} fill="{edge}" stroke="{edge}" stroke-width="{ew}" stroke-linejoin="round">{s}</text>'
    return o + f'<text {a} fill="{fill}">{s}</text>'
def rect(x, y, w, h, fill, rx=0, sw=0, st=INK, extra=''): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" stroke="{st}" stroke-width="{sw}" {extra}/>'
def circ(x, y, rr, fill, sw=0, st=INK): return f'<circle cx="{x}" cy="{y}" r="{rr}" fill="{fill}" stroke="{st}" stroke-width="{sw}"/>'
def curl(x, y, s, c, fx=1, fy=1, w=6):                        # the sign painter's pinstripe flourish
    return f'<g transform="translate({x} {y}) scale({s * fx} {s * fy})" fill="none" stroke="{c}" stroke-width="{w / s}" stroke-linecap="round"><path d="M0 0C30 -36 82 -34 96 -6C106 16 88 34 70 26C56 19 60 0 74 2"/><path d="M6 12C32 34 56 40 80 44"/><path d="M14 -14C20 -40 40 -52 60 -50"/></g>'
def bolts(pts): return ''.join(circ(x, y, 7, 'url(#chr)', 2) for x, y in pts)

d = '''<defs>
<linearGradient id="chr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".28" stop-color="#c3ced8"/><stop offset=".48" stop-color="#56616d"/><stop offset=".56" stop-color="#e9eef2"/><stop offset=".8" stop-color="#9aa6b2"/><stop offset="1" stop-color="#e2e8ec"/></linearGradient>
<linearGradient id="bar" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5b6570"/><stop offset=".3" stop-color="#ffffff"/><stop offset=".55" stop-color="#9aa6b2"/><stop offset="1" stop-color="#3f4750"/></linearGradient>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2fc3d6"/><stop offset=".6" stop-color="#ffd9a0"/><stop offset="1" stop-color="#ffb37a"/></linearGradient>
<linearGradient id="gls" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#bfe9ee"/><stop offset=".5" stop-color="#5fa9bd"/><stop offset="1" stop-color="#2d6a86"/></linearGradient>
<radialGradient id="lamp"><stop offset="0" stop-color="#fffef0"/><stop offset=".55" stop-color="#ffe99a"/><stop offset="1" stop-color="#c99a2e"/></radialGradient>
<linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3c9"/><stop offset="1" stop-color="#ffe08a"/></linearGradient></defs>'''
o = d + rect(0, 0, W, H, 'url(#sky)')
# the street behind: low houses, wires
x = -20
while x < W:
    w = r.randint(70, 150); h = r.randint(120, 330); c = r.choice(['#e58c6b', '#5da58f', '#d9b45a', '#8d86b8', '#c76b73'])
    o += rect(x, 1330 - h - 120, w, h + 120, c) + ''.join(rect(i, j, 18, 24, '#6a4a5a') for i in range(x + 14, x + w - 24, 38) for j in range(1330 - h - 100, 1100, 56)); x += w + 4
o += ''.join(f'<path d="M0 {y}Q600 {y + 60} {W} {y - 20}" stroke="#2b2730" stroke-width="3" fill="none"/>' for y in (60, 100, 135))
o += rect(0, 1356, W, 144, '#39343c') + ''.join(rect(i, 1362, 90, 8, '#d8c46a') for i in range(20, W, 160))
# tyres
for x in (52, 1028): o += rect(x, 1200, 120, 190, '#141116', 30) + ''.join(rect(x + 14 + 34 * k, 1300, 22, 90, '#2a262d', 6) for k in range(3))
# roof: horns and aerials with pompoms
for x, s in ((150, 1), (1050, -1)):
    o += f'<path d="M{x} 150L{x - 70 * s} 112V188Z" fill="url(#chr)" stroke="{INK}" stroke-width="4"/>' + rect(x - 6, 134, 44 if s > 0 else 44, 32, 'url(#chr)', 8, 4) if s > 0 else f'<path d="M{x} 150L{x + 70} 112V188Z" fill="url(#chr)" stroke="{INK}" stroke-width="4"/>' + rect(x - 38, 134, 44, 32, 'url(#chr)', 8, 4)
for x, c in ((52, PNK), (102, YEL), (1098, GRN), (1148, PNK)):
    o += f'<path d="M{x} 268L{x} {40 if x in (52, 1148) else 66}" stroke="#d8dee4" stroke-width="5"/>' + circ(x, 40 if x in (52, 1148) else 66, 17, c, 4) + ''.join(f'<path d="M{x} {56 if x in (52, 1148) else 82}q{k} 20 {k * 2} 34" stroke="{c}" stroke-width="4" fill="none"/>' for k in (-7, 0, 7))
# the name board
o += f'<path d="M200 186V92Q600 -30 1000 92V186Z" fill="url(#chr)" stroke="{INK}" stroke-width="6"/><path d="M218 172V104Q600 -6 982 104V172Z" fill="{RED}" stroke="{INK}" stroke-width="4"/>'
o += ''.join(f'<path d="M600 172L{600 + 420 * math.cos(a):.0f} {172 + 150 * math.sin(a):.0f}" stroke="{ORG}" stroke-width="14"/>' for a in (math.pi * (1.1 + .1 * k) for k in range(9)))
o += f'<clipPath id="nb"><path d="M218 172V104Q600 -6 982 104V172Z"/></clipPath>'
o += t(600, 154, 'OFFICE NOUN', 92, YEL, TIT, INK, 18, fit=640, shade='#6d0b10')
# roof edge and the headline board
o += rect(40, 182, 1120, 30, 'url(#chr)', 14, 4) + ''.join(circ(72 + 66 * k, 197, 9, [RED, YEL, GRN, BLU][k % 4], 3) for k in range(17))
o += rect(48, 212, 1104, 128, BLU, 14, 6) + rect(62, 224, 1076, 104, 'none', 10, 4, YEL)
o += t(600, 307, 'SAKAY NA, MAY UPUAN PA', 78, CRM, BUN, INK, 16, fit=1000, shade='#06255e')
# cab and windscreen
o += f'<path d="M48 340H1152L1138 712H62Z" fill="{RED}" stroke="{INK}" stroke-width="6"/>'
for x in (92, 612):
    o += rect(x, 356, 496, 334, 'url(#chr)', 22, 5) + rect(x + 14, 370, 468, 306, 'url(#gls)', 14, 4)
    o += f'<path d="M{x + 60} 372L{x + 16} 470V420L{x + 36} 372ZM{x + 470} 560L{x + 420} 674H{x + 456}L{x + 480} 620Z" fill="#fff" opacity=".35"/>'
o += rect(92 + 14, 370, 468, 34, '#0f7a45') + rect(626, 370, 468, 34, '#0f7a45') + ''.join(f'<path d="M{x} 404q13 22 26 0" fill="{YEL}" stroke="{INK}" stroke-width="2"/>' for x0 in (106, 626) for x in range(x0, x0 + 468, 26))
o += t(340, 397, 'HATID SUNDO', 26, CRM, TIT) + t(860, 397, 'INGAT PO', 26, CRM, TIT)
# who is inside: three riding, one driving. seats first, so nothing sits in front of anyone
for spec, x, y, s in ((('red', 'taco-classic', 'square-black'), 118, 450, 5), (('computerblue', 'frog', 'square-red'), 268, 450, 5), (('gold', 'mug', 'square-black'), 420, 450, 5), (('teal', 'cake', 'square-red'), 764, 418, 6)):
    o += nsvg(spec, x, y, s)
for x in (106, 626): o += rect(x, 610, 468, 66, '#3a2420') + rect(x, 610, 468, 10, '#8a5a3c')
o += f'<path d="M860 660L860 636" stroke="{INK}" stroke-width="20"/><ellipse cx="860" cy="632" rx="120" ry="19" fill="none" stroke="{INK}" stroke-width="17"/><ellipse cx="860" cy="632" rx="120" ry="19" fill="none" stroke="#e3e9ee" stroke-width="7"/><path d="M742 632H978" stroke="{INK}" stroke-width="7"/>' + circ(860, 634, 15, 'url(#chr)', 4)
o += rect(1006, 448, 76, 46, CRM, 6, 4) + t(1044, 468, 'PARA', 19, RED, TIT) + t(1044, 488, 'PO', 19, RED, TIT)
# the route, on a plank in the windscreen
o += rect(110, 588 if False else 596, 440, 0, 'none')
o += rect(120, 652, 960, 66, 'url(#wood)', 8, 6) + bolts([(140, 685), (1060, 685)]) + t(600, 700, 'HINDI TOTOONG TRABAHO: WALANG SAHOD, WALANG INTERVIEW', 40, RED, TIT, fit=884)
# the hood: paint, flourishes, chrome ledge
o += f'<path d="M150 722H1050L1086 1262H114Z" fill="{GRN}" stroke="{INK}" stroke-width="6"/>'
o += rect(62, 716, 1076, 26, 'url(#chr)', 12, 4)
for x in range(176, 1040, 34): o += rect(x, 752, 16, 500, 'url(#bar)', 8, 2)
# fenders and lamps
for x, fx, c in ((24, 1, YEL), (1176, -1, YEL)):
    o += f'<path d="M{x} 1262Q{x} 838 {x + 92 * fx} 838Q{x + 168 * fx} 850 {x + 158 * fx} 1262Z" fill="{c}" stroke="{INK}" stroke-width="6"/>' + curl(x + 26 * fx, 1130, .95, RED, fx, 1) + curl(x + 24 * fx, 1205, .8, BLU, fx, -1)
    o += circ(x + 82 * fx, 940, 70, 'url(#chr)', 5) + circ(x + 82 * fx, 940, 52, 'url(#lamp)', 4) + ''.join(f'<path d="M{x + 82 * fx - 46} {940 + k}h92" stroke="#fff" stroke-width="3" opacity=".5"/>' for k in (-20, 0, 20))
    o += circ(x + 82 * fx, 1048, 25, ORG, 5) + circ(x + 75 * fx, 1041, 7, '#ffe3b0')
    # side mirrors on stalks, as many as will fit
    o += f'<path d="M{x + 40 * fx} 660L{x + 24 * fx} 520M{x + 40 * fx} 660L{x + 36 * fx} 430" stroke="#dfe5ea" stroke-width="9" fill="none"/>'
    for yy, rr in ((420, 30), (510, 24)): o += circ(x + (36 if yy == 420 else 24) * fx, yy, rr, 'url(#chr)', 4) + circ(x + (36 if yy == 420 else 24) * fx, yy, rr - 10, 'url(#gls)', 2)
# the boards with the steps
def board(y, h, n, c): return rect(190, y, 820, h, 'url(#wood)', 12, 7) + rect(201, y + 10, 98, h - 20, c, 8, 4) + t(250, y + h / 2 + 26, n, 72, CRM, TIT, INK, 12) + bolts([(988, y + 20), (988, y + h - 20)])
o += board(756, 96, '1', RED) + t(316, 794, 'Kumuha ng Solana address', 36, INK, LIL, anchor='start') + t(316, 838, 'phantom.com/download', 36, BLU, MONO, anchor='start')
o += board(862, 96, '2', BLU) + t(316, 900, 'Kumuha ng Tezos address', 36, INK, LIL, anchor='start') + t(316, 944, 'wallet.kukai.app', 36, BLU, MONO, anchor='start')
o += board(968, 182, '3', ORG) + t(316, 1008, 'I-reply ang kahit aling address.', 38, INK, LIL, anchor='start') + t(316, 1051, 'Libre ang holiday bundle, tig-isa lang', 38, RED, LIL, anchor='start', fit=660)
o += rect(312, 1064, 660, 76, INK, 8) + t(324, 1095, 'Solana: 1 OFFICENOUN, 1 TEAMMOON,', 28, YEL, KB, anchor='start') + t(324, 1130, '100 TEAMOO at 2 US cents   •   Tezos: Office Noun picture', 27, CRM, KB, anchor='start', fit=638)
o += rect(190, 1158, 820, 102, 'url(#wood)', 12, 7) + rect(201, 1167, 98, 46, PNK, 8, 4) + t(250, 1208, '4', 46, CRM, TIT, INK, 10) + t(316, 1204, 'Nasa pump.fun din kami', 38, INK, LIL, anchor='start') + t(600, 1248, CA, 30, BLU, MONO, fit=794)
# the bumper, the plate, the drivers' stickers
o += rect(16, 1262, 1168, 100, 'url(#chr)', 26, 6) + ''.join(circ(x, 1312, 13, 'url(#lamp)', 4) for x in (52, 1148))
o += rect(92, 1278, 448, 68, YEL, 10, 5) + t(316, 1324, 'BARYA LANG PO SA UMAGA', 32, RED, TIT, fit=416)
o += f'<g transform="rotate(-2 700 1312)">' + rect(566, 1282, 232, 60, CRM, 6, 4) + t(682, 1323, 'OFFICE 24', 34, INK, BUN, fit=200) + '</g>'
o += f'<g transform="rotate(1.5 960 1312)">' + rect(820, 1280, 290, 64, PNK, 30, 5) + t(965, 1322, 'Basta driver, sweet lover', 30, CRM, 'font-family="Lobster"', fit=256) + '</g>'
# the small print, on the road
o += t(600, 1406, 'Memecoin ito, walang ipinapangako.   •   @officenoun', 31, CRM, KB, INK, 8)
o += t(600, 1450, 'Walang taga-opisina na hihingi ng password o secret words.', 31, YEL, KB, INK, 8)

with Shot() as s: im = s.svg(W, H, o, 'phn', False)
rng = np.random.default_rng(3); f = im.astype(np.float32)
grain = cv2.resize(rng.normal(0, 1, (H // 3, W // 3)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC); f *= (1 + grain[..., None] * .022)
im = np.clip(f, 0, 255).astype(np.uint8)
cv2.imwrite(f'{OUT}/phn.png', im); small(im, 'phn')
