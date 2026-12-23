"""a boarding pass, and a horse in the lobby.   python3 replies2.py pass|horse out.png [handle name]"""
import sys, random
from badge import *
DEEP = '#0b1533'
im = lambda a, x, y, s: f'<image href="{a}" x="{x}" y="{y}" width="{s}" height="{s}" {PIX}/>'
P = lambda d, f, more='': f'<path d="{d}" fill="{f}" {more}/>'
def bpass(h, name, W=1600, H=1240):
    r = random.Random(3); mx, my = 1310, 290
    s = [R(0, 0, W, H, INK)] + [O(r.randint(0, W), r.randint(0, 560), r.choice([2.4, 3.2, 4.4]), CREAM) for _ in range(60)] + [O(mx, my, 232, '#ffeecb')] + [O(mx + a, my + b, c, '#ecd6a4') for a, b, c in ((-110, -90, 46), (70, -140, 28), (120, 20, 60), (-150, 70, 24), (40, 150, 32), (-60, 160, 20))]
    s += [T(56, 214, 'good night', 214, 700, CREAM, sp=-10.4), T(56, 414, 'for it.', 214, 700, CREAM, sp=-10.4)]
    x, y, w, hh = 56, 560, 1488, 610; s += [R(x + 12, y + 16, w, hh, DEEP), R(x, y, w, hh, PAPER), R(x, y, w, 96, CORAL), T(x + 40, y + 66, 'boarding pass', 56, 700, CREAM, sp=-2), T(x + 1110, y + 64, 'window seat', 46, 500, CREAM, sp=-1)]
    s += [''.join(R(x + 1070, y + 110 + k * 26, 5, 14, '#c9bfa8') for k in range(19)), O(x + 1072, y, 24, INK), O(x + 1072, y + hh, 24, INK)]
    lab = lambda a, b, X, Y, z=76: T(X, Y, a, 32, 500, '#6b7392', sp=-.4) + T(X, Y + z * .98, b, z, 700, INK, sp=-z * .04)
    s += [lab('passenger', name, x + 40, y + 160, 96), lab('from', 'the lobby', x + 40, y + 310, 70), lab('to', 'the moon', x + 420, y + 310, 70), lab('gate', '13', x + 40, y + 452, 84), lab('seat', '1A', x + 230, y + 452, 84), lab('leaves', '5:28 pm wed', x + 420, y + 452, 84)]
    z = 9; s += [f'<g transform="translate({x+1138} {y+hh-32*z}) scale({z})" shape-rendering="crispEdges">{noun(h)}</g>', T(x + 1110, y + 160, 'bring a jacket.', 42, 700, INK, sp=-1.4), T(x + 1110, y + 212, "it's cold up there.", 34, 500, INK, sp=-.6)]
    return svg(''.join(s), W, H), W, H
def horse(h=None, name=None, W=1600, H=1240):
    fl = 1010; s = [R(0, 0, W, H, '#79d3bd'), R(0, 0, W, 300, INK), T(56, 210, "he's in the lobby.", 196, 700, CREAM, sp=-9.6)]
    door = lambda x: R(x, 380, 300, fl - 380, '#ffeecb') + R(x + 14, 394, 129, fl - 394, '#e7cf9a') + R(x + 157, 394, 129, fl - 394, '#e7cf9a') + O(x + 132, 720, 8, INK) + O(x + 168, 720, 8, INK) + R(x + 90, 326, 120, 42, INK) + T(x + 150, 359, '13', 34, 700, SUN, 'middle')
    s += [door(80), R(1110, 700, 440, fl - 700, CORAL), R(1096, 700, 468, 28, '#d8482b'), T(1330, 870, 'front desk', 72, 700, CREAM, 'middle', sp=-3), R(1010, 500, 26, fl - 500, '#7d4a2a')]
    s += [im(N('bell', 'body-peachy-a', 'tie-red', 'square-black'), 1330 - 144, 700 - 288, 288), im(N('horse-deepfried', 'body-gold', 'none', 'square-black'), 480, fl - 480, 480)]
    s += [P('M860 470H1096V610H1000L930 672L948 610H860Z', '#fff', f'stroke="{INK}" stroke-width="12" stroke-linejoin="round"').replace('M860 470H1096', 'M830 420H1150').replace('V610H1000', 'V586H960').replace('L930 672L948 610H860Z', 'L880 660L896 586H830Z'), T(990, 494, 'is there', 60, 700, INK, 'middle', sp=-2.4), T(990, 556, 'parking?', 60, 700, INK, 'middle', sp=-2.4)]
    s += [R(0, fl, W, H - fl, SUN), T(56, fl + 154, 'fastest one in all day.', 140, 700, INK, sp=-6.6)]
    return svg(''.join(s), W, H), W, H
if __name__ == '__main__':
    k = sys.argv[1]; a, W, H = bpass(*sys.argv[3:5]) if k == 'pass' else horse(); shoot([(a, W, H, '/tmp/r2.png')]); Image.open('/tmp/r2.png').convert('RGB').quantize(220, dither=0).save(sys.argv[2])
