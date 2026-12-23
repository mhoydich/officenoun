"""days without drama.   python3 nodrama.py out.png [days]"""
import sys
from badge import *
W, H = 1600, 2000
GRN, GRN2 = '#1f5a44', '#17463a'
def flip(x, y, d, w=300, h=420):
    return [R(x + 12, y + 14, w, h, '#0b1533'), R(x, y, w, h, INK), R(x, y, w, h / 2 - 4, '#1c2c63'), T(x + w / 2, y + h * .79, d, 400, 700, CREAM, 'middle', sp=-10), R(x, y + h / 2 - 5, w, 10, '#0b1533'), R(x - 12, y + h / 2 - 34, 24, 68, SUN), R(x + w - 12, y + h / 2 - 34, 24, 68, SUN)]
def scene(n=3):
    s = [R(0, 0, W, H, SUN), R(0, 1650, W, 350, '#d9940f')]
    s += [R(94, 84, 1440, 1290, '#c98408'), R(74, 64, 1440, 1290, CREAM), R(74, 64, 1440, 250, GRN)]
    s += [O(120, 110, 13, GRN2), O(1468, 110, 13, GRN2), O(120, 1308, 13, '#d8c79c'), O(1468, 1308, 13, '#d8c79c')]
    s += [T(794, 232, 'this office has gone', 142, 700, CREAM, 'middle', sp=-6)]
    for i, d in enumerate(f'{n:03d}'): s += flip(314 + i * 330, 390, d)
    s += [T(794, 1000, 'days without', 168, 700, INK, 'middle', sp=-7.6), T(794, 1160, 'any drama.', 168, 700, INK, 'middle', sp=-7.6)]
    s += [R(250, 1212, 1088, 6, GRN), T(794, 1294, 'the last one was about a stapler', 68, 500, INK, 'middle', sp=-1.8)]
    s += [R(420, 1354, 60, 300, '#8a5a34'), R(1108, 1354, 60, 300, '#8a5a34')]
    z = 15.5; s.append(f'<image href="{N("stapler", "body-red", "none", "square-black")}" x="{800-16*z}" y="{1852-32*z}" width="{32*z}" height="{32*z}" {PIX}/>')
    s += [f'<ellipse cx="800" cy="1856" rx="230" ry="20" fill="#b97a06"/>'] ; s[-1], s[-2] = s[-2], s[-1]
    s += [T(64, 1940, "(he's sorry.)", 84, 700, INK, sp=-3), T(1536, 1940, 'officenoun.xyz', 60, 700, INK, 'end', sp=-1.8)]
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(int(sys.argv[2]) if len(sys.argv) > 2 else 3), W, H, '/tmp/nd.png')]); Image.open('/tmp/nd.png').convert('RGB').quantize(200, dither=0).save(sys.argv[1])
