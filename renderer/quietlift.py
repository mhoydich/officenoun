"""two coins in an elevator.   python3 quietlift.py out.png"""
import sys
from badge import *
W, H = 1600, 2000
im = lambda h, b, g, x, y, z: f'<image href="{N(h, "body-" + b, "none", "square-" + g)}" x="{x:.1f}" y="{y:.1f}" width="{32*z:.1f}" height="{32*z:.1f}" {PIX}/>'
def scene():
    s = [R(0, 0, W, H, '#33488f'), T(56, 226, "they've never", 226, 700, CREAM, sp=-10.8), T(56, 432, 'spoken.', 226, 700, SUN, sp=-10.8)]
    x, y, w, h = 60, 520, 1480, 1000; s += [R(x, y, w, h, '#c9a24b'), R(x + 26, y + 26, w - 52, h - 52, '#d9ccff'), R(x + 26, y + 26, w - 52, 128, '#b79bff')]
    s += [R(x + 26 + i * 238, y + 154, 5, h - 300, '#a88be8') for i in range(1, 6)] + [R(x + 26, y + 520, w - 52, 26, '#e3c36c'), R(x + 26, y + 546, w - 52, 8, '#a9823a'), R(x + 26, y + h - 120, w - 52, 94, '#c92c12'), R(x + 26, y + h - 120, w - 52, 10, '#8a1c0a')]
    s += [R(660, y + 44, 280, 92, '#0b1533'), T(836, y + 120, '13', 88, 700, '#ff5f3f', 'middle', sp=-2), f'<path d="M716 {y+114}l28-46 28 46Z" fill="#ff5f3f"/>']
    z = 16.4; s += [im('fax-machine', 'computerblue', 'red', 330 - 16 * z, y + h - 72 - 32 * z, z), im('cloud', 'bluegrey', 'black', 1270 - 16 * z, y + h - 72 - 32 * z, z)]
    s += [T(60, 1652, 'one coin going up', 118, 700, CREAM, sp=-5.2), T(60, 1770, "doesn't tell the other one anything.", 87, 700, SUN, sp=-3.6), T(60, 1928, 'we made both. they promise nothing.', 56, 500, CREAM, sp=-1.4), sig(1540, 1928, CREAM, 46)]
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(), W, H, '/tmp/ql.png')]); Image.open('/tmp/ql.png').convert('RGB').quantize(200, dither=0).save(sys.argv[1])
