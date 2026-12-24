"""a museum drawer of single gloves.   python3 gloves.py out.png"""
import random, sys
from _a import *
W, H = 1200, 1500; INK = '#2a1c10'; r = random.Random(9)
o = [face('Fell', 'im-fell-english'), face('Fell', 'im-fell-english', 400, 'italic'),
     '<defs><filter id="bl" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="6"/></filter><linearGradient id="in" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".35"/><stop offset=".05" stop-color="#000" stop-opacity="0"/></linearGradient></defs>']; a = o.append
a(f'<rect width="{W}" height="{H}" fill="#6b3f20"/>' + ''.join(f'<path d="M0 {y}Q600 {y + r.uniform(-16, 16):.0f} 1200 {y}" stroke="#4a2912" stroke-width="{r.uniform(1, 4):.1f}" fill="none" opacity=".6"/>' for y in range(8, 1500, 19)))
a(f'<rect x="34" y="186" width="1132" height="1248" rx="10" fill="#3c210f"/><rect x="52" y="204" width="1096" height="1212" fill="#1f4a3e"/><rect x="52" y="204" width="1096" height="1212" fill="url(#in)"/>')
# the plate on the drawer front, and its brass knob
a('<rect x="160" y="30" width="880" height="134" rx="12" fill="#d9b566" stroke="#8a6a28" stroke-width="5"/>' + ''.join(f'<circle cx="{x}" cy="97" r="8" fill="#8a6a28"/>' for x in (184, 1016)))
a(T(600, 100, 62, 'the single gloves.', INK, 400, 'middle', 'Fell') + T(600, 144, 30, 'drawer four. pairs are not collected.', INK, 400, 'middle', 'Fell', 'font-style="italic"'))
FIVE = 'M-44 70V4L-70 -22Q-80 -36 -68 -42Q-58 -46 -48 -34L-40 -26V-74Q-39 -86 -29 -86Q-20 -86 -19 -74L-17 -34L-15 -96Q-14 -108 -4 -108Q7 -108 7 -96L8 -36L12 -90Q14 -101 23 -100Q33 -99 32 -88L29 -30L37 -66Q40 -76 49 -73Q57 -70 55 -60L46 -6V70Z'
MITT = 'M-42 70V10L-68 -14Q-82 -34 -66 -44Q-54 -50 -42 -28V-46Q-40 -104 8 -104Q52 -104 50 -40V70Z'
k = [0]
def glove(x, y, shape, fill, deco, cuff, rot):
    k[0] += 1; i = k[0]
    g = f'<path d="{shape}" transform="translate(7 10)" fill="#000" opacity=".4" filter="url(#bl)"/><clipPath id="g{i}"><path d="{shape}"/></clipPath><path d="{shape}" fill="{fill}"/><g clip-path="url(#g{i})">{deco}</g><path d="{shape}" fill="none" stroke="#14100c" stroke-width="3.5" stroke-linejoin="round"/>'
    g += f'<rect x="-48" y="64" width="100" height="34" rx="7" fill="{cuff}" stroke="#14100c" stroke-width="3.5"/>' + ''.join(f'<path d="M{v} 70v22" stroke="#14100c" stroke-width="2" opacity=".45"/>' for v in range(-36, 46, 13))
    a(f'<g transform="translate({x} {y}) rotate({rot})">{g}</g>')
    px, py = x, y + 4
    a(f'<ellipse cx="{px+9}" cy="{py+9}" rx="11" ry="7" fill="#000" opacity=".4"/><circle cx="{px}" cy="{py}" r="11" fill="#e8e2d2" stroke="#6d675a" stroke-width="2.5"/><circle cx="{px-3}" cy="{py-4}" r="3.5" fill="#fff"/>')
stripes = lambda c, gap=30: ''.join(f'<rect x="-90" y="{v}" width="180" height="{gap//2}" fill="{c}"/>' for v in range(-110, 80, gap))
dots = lambda c: ''.join(f'<circle cx="{u + (15 if (v//30) % 2 else 0)}" cy="{v}" r="7" fill="{c}"/>' for u in range(-90, 90, 30) for v in range(-105, 70, 30))
zig = lambda c, c2: ''.join(f'<path d="M-90 {v}' + 'l15 -16l15 16' * 6 + f'" stroke="{cc}" stroke-width="7" fill="none"/>' for v, cc in ((-30, c), (-6, c2), (18, c)))
check = lambda c: ''.join(f'<rect x="{u}" y="-120" width="14" height="200" fill="{c}" opacity=".5"/><rect x="-90" y="{u-10}" width="180" height="14" fill="{c}" opacity=".5"/>' for u in range(-90, 90, 34))
patch = '<path d="M-44 20Q0 0 46 20V70H-44Z" fill="#8a5a30"/><path d="M-30 30h60M-30 44h60" stroke="#f0d9ab" stroke-width="2.5" stroke-dasharray="6 7"/>'
G = [(FIVE, '#c92c12', stripes('#ffeecb'), '#8f1f0c', 'mittena solitaria', 'on the stairs'),
     (MITT, '#33488f', zig('#ffeecb', '#ff9fb0'), '#22336a', 'wollus sinister', 'on a radiator'),
     (FIVE, '#d9b98c', patch, '#5f7a3a', 'digitus muddii', 'by the back door'),
     (MITT, '#e58a3c', check('#7a2b12'), '#ffeecb', 'ovenus absentminda', 'in the bread bin'),
     (FIVE, '#ffc93c', '<path d="M-20 -20V44M6 -24V44M30 -20V44" stroke="#d99a10" stroke-width="5"/>', '#ffc93c', 'washus upwardii', 'behind the sink'),
     (MITT, '#8fd3c0', dots('#fffdf6'), '#3f8f7c', 'spottus minor', 'in the other coat'),
     (FIVE, '#2b2b33', '<path d="M-60 -52H70V-140H-60Z" fill="#e6b08a"/><path d="M-60 -52H70" stroke="#ff5f3f" stroke-width="9"/>', '#ff5f3f', 'typistus brevis', 'under desk four'),
     (FIVE, '#b79bff', stripes('#6a4fc0', 22), '#ffd45a', 'dexter optimisticus', 'on a fence, waving')]
XS = [240, 600, 960]; YS = [346, 752, 1158]
for n, (shape, fill, deco, cuff, latin, where) in enumerate(G + [None] * 0):
    x, y = XS[n % 3], YS[n // 3]
    glove(x, y, shape, fill, deco, cuff, r.uniform(-9, 9))
def card(n, latin, where):
    x, y = XS[n % 3], YS[n // 3] + 128
    a(f'<g transform="rotate({r.uniform(-1.6, 1.6):.2f} {x} {y+55})"><rect x="{x-160}" y="{y}" width="320" height="112" fill="#000" opacity=".3" transform="translate(5 7)"/><rect x="{x-160}" y="{y}" width="320" height="112" fill="#f4ead0"/><rect x="{x-151}" y="{y+9}" width="302" height="94" fill="none" stroke="#8a6a28" stroke-width="1.6"/>')
    a(T(x, y+50, 36, latin, INK, 400, 'middle', 'Fell', 'font-style="italic"') + T(x, y+90, 30, where, INK, 400, 'middle', 'Fell') + '</g>')
for n, g in enumerate(G): card(n, g[4], g[5])
x, y = XS[2], YS[2]
a(f'<g transform="translate({x} {y})"><path d="{FIVE}" fill="none" stroke="#f4ead0" stroke-width="4" stroke-dasharray="12 11" stroke-linejoin="round"/><circle cy="4" r="11" fill="#e8e2d2" stroke="#6d675a" stroke-width="2.5"/></g>')
card(8, 'yours, possibly', 'send a photo')
a(marks(W, H, '#f4ead0', '#ffeecb', .85))
render(''.join(o), W, H, sys.argv[1], 2.0)
