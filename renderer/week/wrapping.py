"""a sheet of wrapping paper with one corner turned over a parcel.   python3 wrapping.py out.png"""
import math, sys
from _a import *
W, H = 1200, 1500; INK = '#13204d'
o = ['''<defs><filter id="bl" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="12"/></filter>
<linearGradient id="fl" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#d9d3c2"/><stop offset=".25" stop-color="#fffdf6"/><stop offset="1" stop-color="#ece6d6"/></linearGradient></defs>''']; a = o.append
a(f'<rect width="{W}" height="{H}" fill="#a97b4f"/>' + ''.join(f'<path d="M0 {y}H{W}" stroke="#8d623b" stroke-width="{2 + (y % 7) // 3}" opacity=".5"/>' for y in range(20, H, 53)))
a(T(600, 112, 82, 'wrapping paper.', '#fff6e0', 700, 'middle') + T(600, 168, 36, 'cc0. print it. wrap something.', '#fff6e0', 500, 'middle'))
X0, Y0, X1, Y1 = 40, 208, 1160, 1420
# the fold runs from (X1, FY) to (FX, Y1); the corner below it has been lifted off and turned up over the parcel
FX, FY = 760, 1020
SHEET = f'M{X0} {Y0}H{X1}V{FY}L{FX} {Y1}H{X0}Z'
a(f'<path d="{SHEET}" fill="#000" opacity=".35" filter="url(#bl)" transform="translate(8 14)"/><path d="{SHEET}" fill="#b8301c"/>')
def tree(x, y): return f'<rect x="{x-11}" y="{y+40}" width="22" height="24" fill="#6b4226"/>' + ''.join(f'<path d="M{x-w} {y+b}L{x} {y+t}L{x+w} {y+b}Z" fill="#79d3bd"/>' for w, t, b in ((56, -8, 46), (46, -36, 14), (35, -62, -16))) + f'<circle cx="{x}" cy="{y-64}" r="7" fill="#ffd45a"/>'
def star(x, y, s=48, c='#ffd45a'): return '<path d="M' + 'L'.join(f'{x + s*(1 if k % 2 == 0 else .46)*math.sin(k*math.pi/5):.1f} {y - s*(1 if k % 2 == 0 else .46)*math.cos(k*math.pi/5):.1f}' for k in range(10)) + f'Z" fill="{c}" stroke="{c}" stroke-width="7" stroke-linejoin="round"/>'
def stapler(x, y): return f'<g transform="translate({x} {y}) rotate(-12)"><path d="M-64 24H64V40H-64Z" fill="#ffeecb"/><path d="M-60 24V-2H-36V24Z" fill="#ffeecb"/><path d="M-64 -6Q-64 -30 -36 -30H52Q68 -30 68 -16V-2H-64Z" fill="#8fb4ff"/><path d="M26 6H62V16H26Z" fill="#c9ced8"/><circle cx="-48" cy="-16" r="6" fill="{INK}"/></g>'
FOLK = [('green', 'frog', 'square-red'), ('gold', 'mug', 'square-black'), ('teal', 'cake', 'square-black'), ('computerblue', 'snowman', 'square-red'), ('grayscale-9', 'rabbit', 'square-blue-med-saturated'), ('orange', 'cat', 'square-green-blue-multi')]
CW, RH = 182, 158; nn = 0
def fits(x, y, m=80):
    # the whole motif on the sheet, clear of the fold and of the parcel
    if x + m - 8 > 750 and y + 74 > 1040: return False
    return X0 + m - 4 <= x <= X1 - m + 4 and Y0 + 78 <= y <= Y1 - 74 and (x - FX) * (Y1 - FY) + (y - Y1) * (X1 - FX) + m * math.hypot(X1 - FX, Y1 - FY) * 1.0 <= 0
# a straight repeat that steps half a cell each row
for j in range(8):
    y = 292 + j * RH
    for i in range(-1, 7):
        x = 130 + i * CW + (CW // 2 if j % 2 else 0)
        kind = (i - j // 2) % 4
        if not fits(x, y): continue
        if kind == 0: a(N(FOLK[(i + 2 * j) % len(FOLK)], x, y + 64, 4))
        elif kind == 1: a(tree(x, y + 4))
        elif kind == 2: a(stapler(x, y))
        else: a(star(x, y))
        for dx, dy in ((CW / 2, RH / 2),):
            if fits(x + dx, y + dy, 22): a(f'<circle cx="{x+dx}" cy="{y+dy}" r="7" fill="#ffeecb" opacity=".85"/>')
# the parcel, set down near the corner
def poly(p, fill): return '<path d="M' + 'L'.join(f'{x} {y}' for x, y in p) + f'Z" fill="{fill}" stroke="#4a2d14" stroke-width="4" stroke-linejoin="round"/>'
a('<path d="M768 1296L1010 1320L1108 1220L1080 1120Z" fill="#000" opacity=".4" filter="url(#bl)"/>')
a(poly([(752, 1116), (990, 1116), (990, 1306), (752, 1306)], '#d9a866') + poly([(990, 1116), (1082, 1050), (1082, 1236), (990, 1306)], '#b98646') + poly([(752, 1116), (844, 1050), (1082, 1050), (990, 1116)], '#ecc78a'))
# the corner of the sheet, brought up over it: the plain side shows
flap = 'M760 1420L850 1196L884 1118L968 1064L1066 1092L1160 1020Z'
a(f'<path d="{flap}" fill="#000" opacity=".25" filter="url(#bl)" transform="translate(-10 10)"/><path d="{flap}" fill="#f6f1e2" stroke="#bdb6a2" stroke-width="3" stroke-linejoin="round"/>')
for d, c in (('M884 1118L968 1064L1066 1092L990 1126Z', '#fffdf6'), ('M760 1420L850 1196L884 1118L990 1126L990 1300Z', '#efe9d8'), ('M990 1126L1066 1092L1160 1020L990 1300Z', '#d6cfba')):
    a(f'<path d="{d}" fill="{c}" stroke="#bdb6a2" stroke-width="2.5" stroke-linejoin="round"/>')
a('<rect x="930" y="1052" width="84" height="30" fill="#ffd45a" opacity=".85" transform="rotate(14 972 1067)"/>')
a(marks(W, H, '#fff6e0', '#fff6e0', .9))
render(''.join(o), W, H, sys.argv[1], 1.6)
