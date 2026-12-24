"""a safety card for napping at somebody's house.   python3 nap.py out.png"""
import random, sys
from _a import *
W, H = 1200, 1500; INK = '#13204d'; r = random.Random(4)
o = []; a = o.append
def box(x, y, w, h, fill, rx=24, sw=5): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" stroke="{INK}" stroke-width="{sw}"/>'
def path(d, fill, sw=5): return f'<path d="{d}" fill="{fill}" stroke="{INK}" stroke-width="{sw}" stroke-linejoin="round" stroke-linecap="round"/>'
def zs(x, y): return ''.join(f'<path d="M{x+dx} {y+dy}h{s}l{-s} {s}h{s}" fill="none" stroke="{INK}" stroke-width="{s*.2:.1f}" stroke-linejoin="round" stroke-linecap="round"/>' for dx, dy, s in ((0, 40, 22), (38, 4, 30), (86, -42, 40)))
a(f'<rect width="{W}" height="{H}" fill="#f7f4ea"/><rect width="{W}" height="196" fill="{INK}"/><path d="M0 196H{W}v16H0Z" fill="#ffb81f"/>')
a(path('M106 46L172 158H40Z', '#ffb81f', 6) + '<path d="M90 100h32l-32 36h32" fill="none" stroke="#13204d" stroke-width="9" stroke-linejoin="round"/>')
a(T(212, 112, 86, 'in case of nap.', '#fff6e0', 700) + T(214, 164, 32, 'at somebody else’s house. read before sitting down.', '#ffd45a', 500))
ROWS = [(236, '#cfe6e1'), (626, '#dbe4fb'), (1016, '#ffe0d6')]
for i, (y, bg) in enumerate(ROWS):
    a(box(36, y, 1128, 368, '#fff', 30) + f'<rect x="52" y="{y+16}" width="528" height="336" rx="18" fill="{bg}"/>')
    a(f'<circle cx="650" cy="{y+82}" r="46" fill="{INK}"/>' + T(650, y+103, 62, i+1, '#fff', 700, 'middle'))
def check(x, y, t): return f'<circle cx="{x}" cy="{y-11}" r="17" fill="#1d9b6c"/><path d="M{x-8} {y-11}l6 7l11 -13" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>' + T(x+32, y, 33, t, INK, 500)
def words(y, title, l1, l2, z=50):
    a(T(716, y+101, z, title, INK, 700) + check(628, y+216, l1) + check(628, y+286, l2))
# 1 the armchair: the noun on the cushion, the arms out either side of them
y = 236; cx = 316
a(box(cx-150, y+40, 300, 250, '#c8503a', 70) + box(cx-160, y+270, 320, 52, '#e06a4c', 20))
a(box(cx-196, y+178, 68, 144, '#c8503a', 34) + box(cx+128, y+178, 68, 144, '#c8503a', 34))
a(path(f'M{cx-150} {y+322}v22h24v-22M{cx+126} {y+322}v22h24v-22', INK))
a(N(('gold', 'bear', 'square-black'), cx, y+270, 7) + zs(cx+128, y+80))
words(y, 'the armchair.', 'chin down.', 'wakes at every door.')
# 2 the coats: on top of the heap
y = 626
def coat(x, yy, w, h, c, flip=1):
    s = path(f'M{x} {yy+h}Q{x+w*.02} {yy+h*.2} {x+w*.3} {yy+8}Q{x+w*.5} {yy-6} {x+w*.7} {yy+8}Q{x+w*.98} {yy+h*.2} {x+w} {yy+h}Z', c)
    s += path(f'M{x+w*.38} {yy+4}L{x+w*.5} {yy+h*.42}L{x+w*.62} {yy+4}', 'none', 4)
    s += path(f'M{x+w*(.2 if flip>0 else .8)} {yy+h*.34}q{-flip*w*.2} {h*.5} {flip*w*.22} {h*.54}', 'none', 4)
    return s + ''.join(f'<circle cx="{x+w*.5+14}" cy="{yy+h*k}" r="6" fill="{INK}"/>' for k in (.55, .75))
a(box(70, y+306, 492, 36, '#8f6a48', 8))
a(coat(78, y+216, 230, 92, '#33488f') + coat(322, y+212, 234, 96, '#c98a2b', -1) + coat(186, y+234, 262, 74, '#2f7d62'))
a(N(('red', 'cat', 'square-blue'), cx, y+240, 6) + zs(cx+108, y+96))
words(y, 'the coats.', 'very warm.', 'somebody will need theirs.')
# 3 just resting my eyes: bolt upright on the sofa
y = 1016
a(box(96, y+110, 440, 180, '#4f6fc0', 40) + box(110, y+262, 412, 56, '#6b8ad8', 18) + box(64, y+200, 66, 120, '#4f6fc0', 30) + box(502, y+200, 66, 120, '#4f6fc0', 30))
a(f'<path d="M316 {y+120}V{y+262}" stroke="{INK}" stroke-width="4"/>' + path(f'M120 {y+320}v20h26v-20M486 {y+320}v20h26v-20', INK))
a(N(('teal', 'owl', 'square-red'), 224, y+262, 7))
a(f'<g transform="translate(432 {y+246}) rotate(-12)">' + box(-22, -10, 96, 34, '#2a2f3d', 12, 4) + ''.join(f'<circle cx="{x}" cy="7" r="5" fill="{c}"/>' for x, c in ((-4, '#ff5f3f'), (20, '#ddd'), (40, '#ddd'), (60, '#ddd'))) + '</g>' + zs(360, y+70))
words(y, '“just resting.”', 'definitely not asleep.', 'heard all of it.')
a(T(600, 1438, 52, 'which one are you? 1, 2 or 3.', INK, 700, 'middle'))
a(marks(W, H, INK, INK, .75))
render(''.join(o), W, H, sys.argv[1], 1.4)
