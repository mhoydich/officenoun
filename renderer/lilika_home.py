"""lilika, between two houses.   python3 lilika_home.py out.png"""
import sys, random
from badge import *
W, H = 1600, 2000
A = open('/tmp/lil_art.txt').read()
im = lambda h, b, g, x, y, z: f'<image href="{N(h, "body-" + b, "none", "square-" + g)}" x="{x:.1f}" y="{y:.1f}" width="{32*z:.1f}" height="{32*z:.1f}" {PIX}/>'
def house(x, w, h, wall, roof, lit, flip=1):
    y = 1400 - h; s = [f'<path d="M{x-40} {y+8}L{x+w/2} {y-210}L{x+w+40} {y+8}Z" fill="{roof}"/>', R(x, y, w, h, wall)]
    for i, (a, b) in enumerate(((.16, .16), (.58, .16), (.16 if flip > 0 else .58, .56))): s += [R(x + a * w, y + b * h, w * .27, w * .27, SUN if lit[i] else '#22356f'), R(x + a * w + w * .125, y + b * h, 8, w * .27, wall), R(x + a * w, y + b * h + w * .125, w * .27, 8, wall)]
    dx = x + (.58 if flip > 0 else .16) * w; return ''.join(s + [R(dx, 1400 - h * .4, w * .27, h * .4, '#5a2a12'), O(dx + w * .22, 1400 - h * .19, 8, SUN)])
def scene():
    random.seed(12); s = [R(0, 0, W, H, '#101a42')] + [O(random.randint(0, W), random.randint(0, 1100), random.choice((3, 4, 6)), CREAM) for _ in range(90)] + [O(800, 740, 330, '#1b2a63'), O(800, 740, 276, '#ffeecb'), O(700, 640, 40, '#f3dfb2'), O(900, 800, 54, '#f3dfb2'), O(880, 600, 22, '#f3dfb2')]
    s += [T(56, 244, 'thank you,', 236, 700, CREAM, sp=-11.4), T(56, 452, 'christina.', 236, 700, '#b79bff', sp=-11.4)]
    s += [house(50, 420, 520, '#c9583c', '#7a2a1a', (1, 0, 1)), house(1130, 420, 580, '#33788f', '#1c4a5c', (0, 1, 1), -1)]
    s += [R(0, 1400, W, 600, '#0b1533'), R(0, 1400, W, 14, '#33488f'), R(500, 1330, 600, 70, '#8a836f'), R(488, 1312, 624, 24, '#b5ad97')] + [R(500 + i * 100, 1352, 4, 48, '#6d6757') for i in range(1, 6)]
    z = 21; s += [f'<g transform="translate({800-16*z} {1314-32*z}) scale({z})" shape-rendering="crispEdges">{A}</g>']
    s += [T(60, 1546, 'lilika', 150, 700, CREAM, sp=-7), T(60, 1642, 'acting manager. two houses, no rats.', 78, 700, SUN, sp=-3)]
    s += [T(60, 1760, 'brought in by christina and her cousin next door,', 58, 500, CREAM, sp=-1.8), T(60, 1826, 'who feed her and get guarded for it.', 58, 500, CREAM, sp=-1.8), T(60, 1938, 'officenoun.xyz/pets', 54, 700, SUN, sp=-1.6), sig(1540, 1938, CREAM, 46)]
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(), W, H, '/tmp/lh.png')]); Image.open('/tmp/lh.png').convert('RGB').quantize(230, dither=0).save(sys.argv[1])
