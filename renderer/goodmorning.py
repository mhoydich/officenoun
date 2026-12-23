"""the same street, in the morning, with the little trees.   python3 goodmorning.py out.png"""
import sys, random
from badge import *
W, H = 1600, 1700
A = open('/tmp/lil_art.txt').read()
def house(x, w, h, wall, roof, base, flip=1):
    y = base - h; s = [f'<path d="M{x-40} {y+8}L{x+w/2} {y-210}L{x+w+40} {y+8}Z" fill="{roof}"/>', R(x, y, w, h, wall)]
    for a, b in ((.16, .16), (.58, .16), (.16 if flip > 0 else .58, .56)): s += [R(x + a * w, y + b * h, w * .27, w * .27, '#ffeecb'), R(x + a * w + w * .125, y + b * h, 8, w * .27, wall), R(x + a * w, y + b * h + w * .125, w * .27, 8, wall)]
    dx = x + (.58 if flip > 0 else .16) * w; return ''.join(s + [R(dx, base - h * .4, w * .27, h * .4, '#7a3a18'), O(dx + w * .22, base - h * .19, 8, SUN)])
def tree(x, y, k, g='#1c7a68', l='#79d3bd'):
    leaf = lambda dx, dy, r, c: f'<path d="M0 0C{34} {-30} {76} {-26} {92} {6}C{62} {30} {24} {24} 0 0Z" fill="{c}" transform="translate({dx} {dy}) rotate({r})"/>'
    return f'<g transform="translate({x} {y}) scale({k})"><path d="M0 0C-4 -50 6 -100 0 -170" fill="none" stroke="{g}" stroke-width="11" stroke-linecap="round"/>{leaf(0,-60,-28,l)}{leaf(0,-60,208,g)}{leaf(0,-112,-34,g)}{leaf(0,-112,214,l)}{leaf(0,-168,-62,l)}{leaf(0,-168,242,g)}</g>'
def scene():
    base = 1300; s = [R(0, 0, W, H, '#ffd9b0'), R(0, 560, W, 240, '#ffc9a3'), R(0, 800, W, 240, '#ffb59a'), R(0, 1040, W, 300, '#ffa391')]
    s += [O(800, 700, 420, '#ffe3bb'), O(800, 700, 330, '#fff1d3'), O(800, 700, 250, '#ffb81f')]
    s += [T(56, 232, 'good morning,', 206, 700, INK, sp=-10), T(56, 424, 'christina.', 206, 700, '#8a5bd6', sp=-10)]
    s += [house(50, 420, 470, '#c9583c', '#7a2a1a', base), house(1130, 420, 530, '#33788f', '#1c4a5c', base, -1)]
    s += [R(0, base, W, H - base, '#3d9c86'), R(0, base, W, 16, '#79d3bd'), R(500, base - 70, 600, 70, '#c9bd9f'), R(488, base - 88, 624, 24, '#e6dcc1')] + [R(500 + i * 100, base - 48, 4, 48, '#ab9f82') for i in range(1, 6)]
    z = 19; s += [f'<g transform="translate({800-16*z} {base-86-32*z}) scale({z})" shape-rendering="crispEdges">{A}</g>']
    for x, y, k in ((150, 1540, 1.05), (330, 1470, .72), (500, 1580, .92), (690, 1500, .6), (880, 1590, 1.12), (1060, 1490, .78), (1240, 1570, .94), (1430, 1500, 1.2)): s += [f'<ellipse cx="{x}" cy="{y+4}" rx="{44*k}" ry="{12*k}" fill="#2b7a67"/>', tree(x, y, k, '#0b5a48', '#c9f3e8' if False else '#8fe0c4')]
    s += [sig(1540, 1660, CREAM, 40)]
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(), W, H, '/tmp/gm.png')]); Image.open('/tmp/gm.png').convert('RGB').quantize(230, dither=0).save(sys.argv[1])
