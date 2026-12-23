"""for somebody who's had it with robots.   python3 filing.py out.png"""
import sys
from badge import *
def filing(W=1600, H=1060):
    fl = 930; z = 11; S = 32 * z; s = [R(0, 0, W, H, PINK), T(50, 196, 'oh. us?', 210, 700, INK, sp=-10), T(58, 330, "we're the filing kind.", 104, 700, INK, sp=-4)]
    s.append(R(0, fl, W, H - fl, INK))
    def cab(x, k, d, o=None):
        r = R(x, fl - 470, 196, 470, k)
        for i in range(3):
            y = fl - 456 + i * 152; r += R(x + 14, y, 168, 138, d) + R(x + 62, y + 56, 72, 14, INK) + R(x + 70, y + 20, 56, 22, CREAM)
        return r
    s.append(cab(424, MINT, '#5ebfa8') + cab(934, SUN, '#e59d00') + cab(1360, '#8fb4ff', '#6f97ee'))
    A = [('robot', 'body-grayscale-8', 'tie-red', 'square-frog-green', 60), ('robot', 'body-gold', 'tie-black-on-white', 'square-black', 606), ('robot', 'body-computerblue', 'tie-purple-on-white', 'square-red', 1086)]
    for h, b, a, g, x in A: s.append(f'<image href="{N(h, b, a, g)}" x="{x}" y="{fl-S}" width="{S}" height="{S}" {PIX}/>')
    s.append(T(56, 1016, "it's mostly alphabetical.", 62, 700, SUN, sp=-1.4))
    return svg(''.join(s), W, H), W, H
if __name__ == '__main__':
    a, W, H = filing(); shoot([(a, W, H, '/tmp/fl.png')]); Image.open('/tmp/fl.png').convert('RGB').quantize(200, dither=0).save(sys.argv[1])
