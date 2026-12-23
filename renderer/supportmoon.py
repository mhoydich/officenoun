"""do we support the moon.   python3 supportmoon.py out.png"""
import sys, random
from badge import *
W, H = 1600, 2000
im = lambda h, b, g, x, y, z: f'<image href="{N(h, "body-" + b, "none", "square-" + g)}" x="{x:.1f}" y="{y:.1f}" width="{32*z:.1f}" height="{32*z:.1f}" {PIX}/>'
def scene():
    random.seed(8); s = [R(0, 0, W, H, '#0b1533')] + [O(random.randint(0, W), random.randint(0, 1500), random.choice((3, 4, 6)), CREAM) for _ in range(110)]
    s += [O(800, 1010, 690, '#16245a'), O(800, 1010, 610, '#ffeecb')] + [O(800 + a, 1010 + b, c, '#ecd6a4') for a, b, c in ((-330, -250, 96), (190, -370, 62), (380, 60, 130), (-430, 170, 54), (250, 330, 70), (-180, 420, 48), (440, -210, 40), (-90, -470, 36))]
    z = 17; s += [im('moon', 'purple', 'yellow-saturated', 800 - 16 * z, 1560 - 32 * z, z), R(0, 1560, W, 440, INK), R(0, 1560, W, 16, SUN)]
    s += [T(56, 226, 'we support', 230, 700, CREAM, sp=-11), T(56, 438, 'the moon.', 230, 700, SUN, sp=-11).replace('<text', '<text paint-order="stroke" stroke="#0b1533" stroke-width="26" stroke-linejoin="round"')]
    s += [T(60, 1694, "it's full on wednesday at 5:28pm pacific.", 78, 700, CREAM, sp=-3), T(60, 1788, 'the closest one since 2018. looking is free.', 72, 500, CREAM, sp=-2.4), T(60, 1938, 'officenoun.xyz/moon', 56, 700, SUN, sp=-1.6), sig(1540, 1938, CREAM, 46)]
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(), W, H, '/tmp/sm.png')]); Image.open('/tmp/sm.png').convert('RGB').quantize(200, dither=0).save(sys.argv[1])
