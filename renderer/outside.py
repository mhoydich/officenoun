"""the outside department: a whole tree of a noun, seen through the office window.   python3 outside.py out.png"""
import sys, random
from badge import *
W, H = 1600, 2000
im = lambda h, b, g, x, y, z: f'<image href="{N(h, "body-" + b, "none", "square-" + g)}" x="{x:.1f}" y="{y:.1f}" width="{32*z:.1f}" height="{32*z:.1f}" {PIX}/>'
def scene():
    random.seed(26); s = [R(0, 0, W, H, '#ffeecb'), T(60, 236, 'new department:', 206, 700, INK, sp=-9.6), T(60, 436, 'outside.', 206, 700, '#c92c12', sp=-9.6)]
    x, y, w, h = 60, 560, 1480, 1010                                              # the window
    s += [R(x, y, w, h, '#fbf8f0'), f'<clipPath id="win"><rect x="{x+34}" y="{y+34}" width="{w-68}" height="{h-68}"/></clipPath><g clip-path="url(#win)">', R(x, y, w, h, '#8fb4ff')]
    s += [f'<path d="M{x} {y+760}q370 -170 740 -60t740 -80v500h-1480z" fill="#dfe9ff"/>', f'<path d="M{x} {y+840}q420 -110 860 -30t700 -50v400h-1560z" fill="#ffffff"/>']
    s += [O(random.randint(x, x + w), random.randint(y, y + h - 190), random.choice((6, 8, 11)), '#ffffff') for _ in range(110)]
    s += [im('fir', 'darkbrown', 'black', 800 - 16 * 25, y + h - 40 - 32 * 25, 25), '</g>']
    s += [R(x, y, w, 34, INK), R(x, y + h - 34, w, 34, INK), R(x, y, 34, h, INK), R(x + w - 34, y, 34, h, INK), R(x - 30, y + h - 6, w + 60, 46, INK)]
    z = 7.4; row = [('mug', 'gold', 'blue'), ('owl', 'teal', 'red'), ('calendar', 'red', 'black'), ('laptop', 'purple', 'black')]
    s += [im(a, b, g, qx, 1604 + 6 - 32 * z + 210, z) for (a, b, g), qx in zip(row, (90, 330, 1020, 1270))] if False else []
    s += [T(60, 1744, 'hours: always open.', 92, 700, INK, sp=-3.8), T(60, 1846, 'dress code: a coat.', 92, 700, INK, sp=-3.8), T(60, 1948, 'one small thing a day.', 92, 700, '#c92c12', sp=-3.8)]
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(), W, H, '/tmp/ou.png')]); Image.open('/tmp/ou.png').convert('RGB').quantize(255, dither=0).save(sys.argv[1])
