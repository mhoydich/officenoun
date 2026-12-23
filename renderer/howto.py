"""tell two in three steps, for somebody who asked.   python3 howto.py handle out.png"""
import sys
from badge import *
def howto(h, W=1600, H=1000):
    k = H < 900  # the link card: X lays the title over the bottom left corner, so nothing goes there
    x = [50, 560, 1070]; w = 480; y = 196 if k else 250; hh = 540 if k else 560; s = [R(0, 0, W, H, MINT), T(50, 146 if k else 178, 'what do i do?', 140 if k else 168, 700, INK, sp=-6 if k else -7)]
    cap = ['be yourself.', 'pick two people.', 'press the button.']; bg = [PINK, CREAM, SUN]
    for i in range(3):
        s.append(R(x[i], y, w, hh, INK) + R(x[i] + 14, y + 14, w - 28, hh - 118, bg[i]) + T(x[i] + w / 2, y + hh - 34, cap[i], 56, 700, CREAM, 'middle', sp=-1.6))
    z = 12; s.append(f'<g transform="translate({x[0]+w/2-16*z} {y+hh-104-32*z}) scale({z})" shape-rendering="crispEdges">{noun(h)}</g>')
    for j in (0, 1): X = x[1] + 42 + j * 206; s.append(R(X, y + 98, 190, 268, INK) + R(X + 10, y + 108, 170, 196, '#8fb4ff' if j else '#ffd994') + T(X + 95, y + 262, '?', 170, 700, INK, 'middle') + T(X + 95, y + 350, '@', 44, 700, CREAM, 'middle'))
    s.append(R(x[2] + 56, y + 170, w - 112, 132, '#c44') .replace('#c44', '#b3341c') + R(x[2] + 56, y + 156, w - 112, 128, CORAL) + T(x[2] + w / 2, y + 244, 'tell two', 78, 700, CREAM, 'middle', sp=-2))
    s.append(f'<g transform="translate({x[2]+w/2+30} {y+(236 if k else 262)}) scale(1.5)"><path d="M0 0L0 96L24 74L42 116L62 107L44 67L76 64Z" fill="#fbf8f0" stroke="{INK}" stroke-width="9" stroke-linejoin="round"/></g>')
    s.append(T(W - 50, 136, "that's all of it.", 62, 700, INK, 'end', sp=-2) + T(W - 50, 808, 'officenoun.xyz/two', 54, 700, INK, 'end', sp=-1.6) if k else T(50, 932, "that's all of it.", 76, 700, INK, sp=-2.4) + T(W - 50, 932, 'officenoun.xyz/two', 76, 700, INK, 'end', sp=-2.4))
    return svg(''.join(s), W, H), W, H
if __name__ == '__main__':
    a, W, H = howto(sys.argv[1], H=int(sys.argv[3]) if len(sys.argv) > 3 else 1000); shoot([(a, W, H, '/tmp/ht.png')]); Image.open('/tmp/ht.png').convert('RGB').quantize(160, dither=0).save(sys.argv[2])
