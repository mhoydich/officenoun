"""assembly instructions for an office chair.   python3 assembly.py out.png"""
import math, sys
from _a import *
W, H = 1200, 1500; INK = '#161616'; ACC = '#f0521f'; PAPER = '#fbfaf6'
o = []; a = o.append
def tube(d, w=20, fill=PAPER):
    return f'<path d="{d}" stroke="{INK}" stroke-width="{w + 7}" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="{d}" stroke="{fill}" stroke-width="{w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
def shape(d, fill=PAPER, w=4): return f'<path d="{d}" fill="{fill}" stroke="{INK}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round"/>'
ENDS = [(0, -52), (-96, -26), (96, -26), (-58, -3), (58, -3)]
def wheel(x, y, up=0): return shape(f'M{x-11} {y-up}h22v9h-22z') + f'<ellipse cx="{x}" cy="{y+17-up}" rx="13" ry="12" fill="{PAPER}" stroke="{INK}" stroke-width="4"/><circle cx="{x}" cy="{y+17-up}" r="3" fill="{INK}"/>'
def base(wheels=True):
    s = ''.join((wheel(x, y) if wheels else '') + tube(f'M0 -40L{x} {y}', 15) for x, y in ENDS)
    return s + f'<ellipse cx="0" cy="-40" rx="24" ry="11" fill="{PAPER}" stroke="{INK}" stroke-width="4"/>'
def post(dy=0): return f'<g transform="translate(0 {dy})">' + shape('M-13 -42V-78H13V-42Q0 -36 -13 -42Z') + shape('M-8 -78V-112H8V-78Z') + '</g>'
def seat(dy=0): return f'<g transform="translate(0 {dy})">' + shape('M-84 -134Q-86 -146 -68 -147L68 -147Q86 -146 84 -134L98 -118Q100 -108 86 -108H-86Q-100 -108 -98 -118Z') + shape('M-98 -116V-103Q-98 -96 -86 -96H86Q98 -96 98 -103V-116Q96 -108 86 -108H-86Q-96 -108 -98 -116Z') + shape('M-18 -96H18V-88H-18Z') + '</g>'
def back(dy=0): return f'<g transform="translate(0 {dy})">' + tube('M0 -142V-176', 18) + shape('M-62 -278Q0 -296 62 -278Q74 -275 72 -260L66 -182Q64 -170 50 -170H-50Q-64 -170 -66 -182L-72 -260Q-74 -275 -62 -278Z') + f'<path d="M-50 -262Q0 -274 50 -262L47 -188Q0 -182 -47 -188Z" fill="none" stroke="{INK}" stroke-width="2.5"/></g>'
def arm(k, dx=0): return f'<g transform="translate({k*dx} 0)">' + tube(f'M{k*88} -108L{k*112} -120V-170', 12) + tube(f'M{k*112} -172V-172M{k*118} -176L{k*96} -172', 15) + '</g>'
def chair(): return base() + post() + back() + seat() + arm(-1) + arm(1)
def arrow(x1, y1, x2, y2, w=8):
    t = math.atan2(y2 - y1, x2 - x1); h = 20
    p = lambda da: f'{x2 - h*math.cos(t+da):.1f} {y2 - h*math.sin(t+da):.1f}'
    return f'<path d="M{x1} {y1}L{x2 - 12*math.cos(t):.1f} {y2 - 12*math.sin(t):.1f}" stroke="{ACC}" stroke-width="{w}" stroke-linecap="round"/><path d="M{x2} {y2}L{p(.52)}L{p(-.52)}Z" fill="{ACC}"/>'
def dash(x1, y1, x2, y2): return f'<path d="M{x1} {y1}L{x2} {y2}" stroke="{INK}" stroke-width="2.5" stroke-dasharray="7 8"/>'
def screw(x, y, s=1, r=0):
    return f'<g transform="translate({x} {y}) rotate({r}) scale({s})"><path d="M-7 0V46L0 58L7 46V0Z" fill="{PAPER}" stroke="{ACC}" stroke-width="4" stroke-linejoin="round"/>' + ''.join(f'<path d="M-11 {k+5}L11 {k-3}" stroke="{ACC}" stroke-width="3.5"/>' for k in (10, 22, 34, 44)) + f'<path d="M-18 0Q-18 -14 0 -14Q18 -14 18 0Z" fill="{PAPER}" stroke="{ACC}" stroke-width="4" stroke-linejoin="round"/><path d="M0 -14V-4" stroke="{ACC}" stroke-width="4"/></g>'
a(f'<rect width="{W}" height="{H}" fill="{PAPER}"/>')
a(T(48, 118, 96, 'office chair', INK, 700, 'start', 'J', 'letter-spacing="-3"') + T(52, 172, 34, 'assembly. one person. about an afternoon.', INK, 500))
# the parts box, top right
a(f'<rect x="860" y="42" width="292" height="138" fill="none" stroke="{INK}" stroke-width="4"/>' + T(880, 78, 24, 'in the box', INK, 700) + T(880, 118, 25, '1 chair, in pieces', INK, 500) + T(880, 156, 25, 'screws: plenty', INK, 500))
X = [40, 604]; Y = [204, 610, 1016]; PW, PH = 556, 394
CAP = ['wheels go on the feet.', 'post goes in the middle.', 'seat goes on the post.', 'back and arms. then screws.', 'left over: four.', 'done. stand next to it.']
def panel(i, art):
    x, y = X[i % 2], Y[i // 2]
    a(f'<rect x="{x}" y="{y}" width="{PW}" height="{PH}" fill="none" stroke="{INK}" stroke-width="4"/>')
    a(f'<circle cx="{x+44}" cy="{y+44}" r="29" fill="{ACC}"/>' + T(x+44, y+57, 38, i+1, '#fff', 700, 'middle'))
    a(f'<g transform="translate({x} {y})">{art}</g>')
    a(T(x + PW/2, y + PH - 24, 31, CAP[i], INK, 700, 'middle'))
# 1
panel(0, '<g transform="translate(278 240) scale(1.12)">' + base(False) + ''.join(dash(x, y, x, y + 40) + wheel(x, y + 46) for x, y in ENDS[1:]) + '</g>' + arrow(66, 306, 66, 236) + arrow(490, 306, 490, 236) + T(512, 66, 34, '×5', INK, 700, 'end'))
# 2
panel(1, '<g transform="translate(278 286) scale(1.15)">' + base() + dash(0, -92, 0, -46) + post(-92) + '</g>' + arrow(350, 100, 350, 208))
# 3
panel(2, '<g transform="translate(278 296) scale(1.05)">' + base() + post() + dash(0, -154, 0, -114) + seat(-70) + '</g>' + arrow(440, 108, 440, 220) + arrow(116, 108, 116, 220))
# 4
panel(3, '<g transform="translate(278 304) scale(.86)">' + base() + post() + back(-44) + seat() + arm(-1, 56) + arm(1, 56) + '</g>' + arrow(40, 190, 92, 190) + arrow(516, 190, 464, 190) + screw(96, 250, .8, 58) + screw(460, 250, .8, -58))
# 5
panel(4, ''.join(screw(x, 130, 1.9, r) for x, r in ((110, -9), (222, 7), (334, -5), (446, 11))) + f'<ellipse cx="278" cy="180" rx="250" ry="126" fill="none" stroke="{INK}" stroke-width="3" stroke-dasharray="9 10"/>' + T(510, 92, 72, '?', ACC, 700, 'middle'))
# 6
panel(5, f'<path d="M24 326H532" stroke="{INK}" stroke-width="3"/>' + '<g transform="translate(168 305) scale(.96)">' + chair() + '</g>' + N(('grayscale-9', 'drill', 'square-black'), 420, 326, 8))
a(marks(W, H, '#555', INK))
render(''.join(o), W, H, sys.argv[1], 1.2)
