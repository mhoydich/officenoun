"""how to fold a fitted sheet, as an old engraving.   python3 sheet.py out.png"""
import math, random, sys
from _a import *
W, H = 1200, 1500; INK = '#33251a'; PAPER = '#f1e6c8'; r = random.Random(1788)
o = [face('Fell', 'im-fell-english'), face('Fell', 'im-fell-english', 400, 'italic'),
     '<defs><filter id="wob" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="4.5" xChannelSelector="R" yChannelSelector="G"/></filter></defs>']; a = o.append
def F(x, y, z, t, it=False, an='middle', ex=''): return T(x, y, z, t, INK, 400, an, 'Fell', ('font-style="italic" ' if it else '') + ex)
def line(d, w=2.4, fill='none'): return f'<path d="{d}" fill="{fill}" stroke="{INK}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round"/>'
n = [0]
def hatch(d, ang, gap, w=1.3, op=.85):
    n[0] += 1; k = n[0]
    return f'<clipPath id="h{k}"><path d="{d}"/></clipPath><g clip-path="url(#h{k})"><g transform="rotate({ang} 270 220)" stroke="{INK}" stroke-width="{w}" opacity="{op}">' + ''.join(f'<path d="M-300 {y}H840" />' for y in range(-320, 760, gap)) + '</g></g>'
def cloth(d, shade=None, cross=None):
    s = f'<path d="{d}" fill="{PAPER}"/>' + hatch(d, -58, 15, .9, .45)
    if shade: s += hatch(shade, 34, 7, 1.2)
    if cross: s += hatch(cross, -52, 7, 1.1)
    return s + line(d, 3.2)
def folds(x, y, x2, y2, bend=30, k=4):
    # one crease, drawn as an engraver would: a long line and a few short strokes beside it
    mx, my = (x+x2)/2 + bend, (y+y2)/2 - bend*.3; s = line(f'M{x} {y}Q{mx} {my} {x2} {y2}', 2.2)
    for i in range(1, k*3):
        t = i / (k*3); px = (1-t)**2*x + 2*(1-t)*t*mx + t*t*x2; py = (1-t)**2*y + 2*(1-t)*t*my + t*t*y2
        s += line(f'M{px:.0f} {py:.0f}l{7 + 14*math.sin(math.pi*t):.0f} {5 + 6*math.sin(math.pi*t):.0f}', 1.3)
    return s
def gather(x, y, x2, y2, k=11):
    # the elastic: a tight little frill
    s = f'M{x} {y}'
    for i in range(k):
        t0, t1 = (i+.5)/k, (i+1)/k; dx, dy = x2-x, y2-y; L = math.hypot(dx, dy); nx, ny = -dy/L*13, dx/L*13
        s += f'Q{x+dx*t0+nx:.1f} {y+dy*t0+ny:.1f} {x+dx*t1:.1f} {y+dy*t1:.1f}'
    return line(s, 2.2)
def hand(x, y, flip=1, ang=0):
    # a hand with a cuff, pinching the cloth at (x, y)
    g = line('M-12 -6C-20 -34 2 -46 20 -40L52 -34C66 -30 72 -12 66 4L58 22C50 34 34 32 24 24L2 16C-10 12 -6 2 6 2L28 4C18 -2 0 0 -8 4C-18 6 -18 -2 -12 -6Z', 2.6, PAPER)
    g += line('M22 -18q18 -2 30 6M24 24q-6 -8 6 -12M38 28q-4 -10 8 -14', 1.8) + line('M58 -34L98 -52L116 -8L72 14Z', 2.8, PAPER) + ''.join(line(f'M{68+k*8} {-38-k*3.6:.0f}L{84+k*8} {6-k*4:.0f}', 1.4) for k in range(5))
    return f'<g transform="translate({x} {y}) scale({flip} 1) rotate({ang})">{g}</g>'
def arrow(d, x, y, ang): return f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="3.5" stroke-dasharray="14 9" stroke-linecap="round"/><path d="M{x} {y}l-22 -10l5 10l-5 10Z" fill="{INK}" transform="rotate({ang} {x} {y})"/>'
# the paper
a(f'<rect width="{W}" height="{H}" fill="{PAPER}"/>')
for i in range(900): a(f'<circle cx="{r.uniform(0, W):.0f}" cy="{r.uniform(0, H):.0f}" r="{r.choice([.7, 1, 1.4, 2.2])}" fill="#9a7a4a" opacity="{r.uniform(.12, .4):.2f}"/>')
a(f'<rect x="30" y="30" width="{W-60}" height="{H-96}" fill="none" stroke="{INK}" stroke-width="5"/><rect x="42" y="42" width="{W-84}" height="{H-120}" fill="none" stroke="{INK}" stroke-width="1.6"/>')
a(F(600, 134, 76, 'how to fold a fitted sheet.') + F(600, 188, 34, 'in four steps, by somebody who has seen it done.', True) + line('M330 220H560M640 220H870', 2) + line('M600 208l14 12l-14 12l-14 -12Z', 2, INK))
def plate(x, y, i, art, cap):
    a(f'<g transform="translate({x} {y})"><g filter="url(#wob)"><g transform="translate(270 230) scale({.93 if i == 1 else 1}) translate(-270 -230)">{art}</g></g>' + F(270, 448, 33, cap) + F(34, 34, 32, f'fig. {i}.', True, 'start') + '</g>')
# 1: held up by two corners
d = 'M104 110Q270 152 436 110Q420 230 456 352Q380 388 340 362Q300 396 260 366Q214 398 170 368Q128 392 84 356Q122 230 104 110Z'
a_ = cloth(d, 'M330 130Q420 130 436 110Q420 230 456 352Q410 372 380 362Q372 240 330 130Z', 'M84 356Q128 392 170 368Q214 398 260 366Q300 396 340 362Q380 388 456 352L450 320Q270 356 96 322Z')
a_ += folds(130, 126, 180, 350, 34) + folds(214, 140, 262, 354, -26) + folds(400, 128, 344, 350, 24) + gather(110, 122, 430, 122, 17) + hand(108, 106, -1, -8) + hand(432, 106, 1, -8)
plate(56, 236, 1, a_, 'take two corners.')
# 2: one corner in the other
d = 'M170 122Q270 96 372 130Q392 214 448 330Q372 392 318 352Q270 398 226 356Q170 384 96 336Q156 222 170 122Z'
a_ = cloth(d, 'M300 128Q372 130 372 130Q392 214 448 330Q408 362 374 356Q352 230 300 128Z', 'M170 122Q214 108 268 112Q232 180 170 196Z')
a_ += folds(196, 150, 160, 340, -30) + folds(262, 160, 298, 348, 28) + gather(174, 126, 270, 112, 7) + gather(96, 336, 226, 356, 8) + hand(176, 118, -1, -4) + hand(366, 126, 1, -4)
a_ += arrow('M128 74Q270 -6 404 70', 408, 73, 36)
plate(604, 236, 2, a_, 'tuck one into the other.')
# 3: the other two, somehow
d = 'M150 140C200 96 254 156 300 118C352 84 420 130 396 186C460 214 440 290 394 300C420 370 320 390 292 340C262 398 170 388 176 322C108 330 82 262 138 236C94 200 100 152 150 140Z'
a_ = cloth(d, 'M396 186C460 214 440 290 394 300C420 370 320 390 292 340C320 300 368 270 396 186Z', 'M176 322C170 388 262 398 292 340C250 320 212 318 176 322Z')
a_ += folds(152, 160, 340, 320, 50) + folds(372, 150, 176, 300, -40) + folds(200, 130, 260, 370, 46) + folds(140, 240, 392, 240, 8) + gather(152, 138, 296, 120, 9) + gather(398, 190, 392, 298, 7) + gather(174, 324, 140, 238, 6)
a_ += hand(146, 138, -1, -20) + hand(400, 308, 1, 30) + arrow('M430 130Q492 190 468 252', 467, 256, 108) + arrow('M108 342Q60 290 70 232', 70, 228, -86) + F(270, 74, 56, '?', True)
plate(56, 730, 3, a_, 'now the other two. somehow.')
# 4: a ball
ball = 'M270 112C322 96 352 130 382 148C420 170 414 208 424 240C436 290 396 308 378 336C348 372 312 360 270 374C222 388 200 352 166 336C128 316 134 272 116 240C104 196 144 176 162 146C190 108 226 128 270 112Z'
a_ = hatch('M140 392a170 30 0 1 0 340 0a170 30 0 1 0 -340 0Z', 0, 6, 1.4) + cloth(ball, 'M424 240C436 290 396 308 378 336C348 372 312 360 270 374C222 388 200 352 166 336C260 350 370 320 388 186C420 200 414 208 424 240Z', 'M424 240C436 290 396 308 378 336C348 372 312 360 270 374C330 340 392 300 400 232Z')
for x1, y1, x2, y2, b in ((164, 160, 330, 236, 40), (382, 154, 224, 270, -36), (124, 246, 286, 326, 30), (216, 128, 208, 250, -44), (330, 250, 260, 366, 26), (300, 130, 392, 270, -22), (156, 312, 250, 214, -20)):
    a_ += folds(x1, y1, x2, y2, b, 3)
a_ += gather(176, 190, 300, 176, 8) + gather(268, 316, 368, 280, 7) + line('M96 150l-30 -18M92 196h-34M446 150l30 -20M452 200h34', 2.6)
plate(604, 730, 4, a_, 'make a ball.')
a(line('M76 708H1124M600 244V1196', 1.6))
# where it goes
c = line('M0 0H250V190H0Z', 3.5, PAPER) + line('M-14 0H264L250 -26H0Z', 3, PAPER) + line('M12 12H125V178H12Z', 2.6) + hatch('M12 12H125V178H12Z', -58, 7, 1.2) + line('M125 12L212 -8V206L125 178', 3, PAPER) + line('M140 24L196 12V182L140 166Z', 1.8) + line('M136 104h10', 5) + line('M14 190v16h16v-16M220 190v16h16v-16', 3)
c += line('M22 128H115', 3) + line('M36 126C24 100 42 80 62 84C82 74 108 90 102 108C108 120 98 128 88 126Z', 2.8, PAPER) + line('M44 102q24 -12 46 14M52 90q4 24 34 30', 1.6)
a(line('M76 1208H1124', 2) + f'<g transform="translate(150 1244) scale(.78)" filter="url(#wob)">{c}</g>')
a(F(470, 1308, 52, 'it goes in the cupboard.', False, 'start') + F(470, 1366, 40, 'close the door. tell no one.', True, 'start'))
a(marks(W, H, INK, INK, .8))
render(''.join(o), W, H, sys.argv[1], 2.0)
