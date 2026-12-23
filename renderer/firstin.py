"""5:58 in the morning, and somebody's light is on.   python3 firstin.py handle time out.png"""
import sys, random
from badge import *
def scene(h, t, W=1600, H=1240):
    fl = 1080; r = random.Random(5); s = [R(0, 0, W, H, '#1b2b66'), R(0, 640, W, 440, '#33488f'), R(0, 860, W, 220, '#ff9fb0'), R(0, 980, W, 100, '#ffc27a')]
    s += [O(x, y, q, CREAM) for x, y, q in ((r.randint(20, W - 20), r.randint(20, 520), r.choice([2.6, 3.4, 4.4])) for _ in range(80)) if not (x < 850 and y < 390)]
    bx, by, bw = 880, 90, 620; s.append(R(bx, by, bw, fl - by, '#0b1533') + R(bx - 16, by - 14, bw + 32, 26, '#0b1533') + R(bx + 250, by - 74, 120, 66, '#0b1533'))
    for row in range(9):
        for c in range(8):
            on = (row, c) == (5, 2); s.append(R(bx + 34 + c * 71, by + 46 + row * 92, 50, 62, SUN if on else '#16235a'))
    s.append(R(bx + 262, fl - 122, 96, 122, '#16235a'))
    s.append(f'<path d="M{bx+34+2*71} {by+46+5*92+62}L{bx+34+2*71+50} {by+46+5*92+62}L{bx-20} {fl}L{bx-420} {fl}Z" fill="{SUN}" fill-opacity=".34"/>')
    s.append(R(0, fl, W, H - fl, INK)); z = 12; S = 32 * z; s.append(f'<g transform="translate(330 {fl-S}) scale({z})" shape-rendering="crispEdges">{noun(h)}</g>')
    s.append(T(52, 190, t, 190, 700, CREAM, sp=-8) + T(58, 330, 'first one in.', 128, 700, SUN, sp=-5))
    s.append(T(52, 1186, 'good morning from the office.', 72, 700, CREAM, sp=-2))
    return svg(''.join(s), W, H), W, H
if __name__ == '__main__':
    a, W, H = scene(sys.argv[1], sys.argv[2]); shoot([(a, W, H, '/tmp/fi.png')]); Image.open('/tmp/fi.png').convert('RGB').quantize(200, dither=0).save(sys.argv[3])
