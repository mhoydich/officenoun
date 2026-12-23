"""how the office evolved tonight, in twenty-seven minutes.   python3 evolved.py out.png"""
import sys
from badge import *
W, H = 1600, 2000
im = lambda h, b, g, x, y, z: f'<image href="{N(h, "body-" + b, "none", "square-" + g)}" x="{x:.1f}" y="{y:.1f}" width="{32*z:.1f}" height="{32*z:.1f}" {PIX}/>'
CJK = lambda x, y, s, z, c, a='start': f'<text x="{x}" y="{y}" font-family="Noto Sans CJK SC" font-weight="900" font-size="{z}" fill="{c}" text-anchor="{a}">{s}</text>'
def scene():
    s = [R(0, 0, W, H, '#ffb81f'), T(56, 232, 'evolution,', 262, 700, INK, sp=-12.6), T(56, 462, 'one evening.', 262, 700, INK, sp=-12.6), CJK(64, 640, '一个晚上的进化史', 118, '#c92c12')]
    F = 1530; s += [R(0, F, W, H - F, '#c92c12'), R(0, F, W, 16, '#ff5f3f')]
    B = [('egg', 'grayscale-1', 'black', 5.2, '10:31', 'a phone book'), ('goldfish', 'computerblue', 'red', 7.4, '10:39', 'two cents'), ('frog', 'purple', 'black', 10.2, '10:42', "no. 12's idea"), ('fax-machine', 'computerblue', 'red', 17.2, '10:56', 'a tv dinner')]
    X = [150, 420, 746, 1262]
    for (h, b, g, z, t, w), x in zip(B, X): s += [im(h, b, g, x - 16 * z, F - 32 * z, z), T(x, F + 134, t, 84, 700, CREAM, 'middle', sp=-3.2)]
    for (h, b, g, z, t, w), x in zip(B, X): L = w.split(' '); a, c = (' '.join(L[:-1]), L[-1]); s += [T(x, F + 210, a, 62, 500, CREAM, 'middle', sp=-2), T(x, F + 276, c, 62, 500, CREAM, 'middle', sp=-2)]
    s += [T(56, 1946, 'next: legs.', 92, 700, SUN, sp=-3.8)]
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(), W, H, '/tmp/ev.png')]); Image.open('/tmp/ev.png').convert('RGB').quantize(200, dither=0).save(sys.argv[1])
