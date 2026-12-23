"""is it a metaverse? no. it's an office.   python3 office28.py handle out.png"""
import sys
from badge import *
def scene(h, W=1600, H=1120):
    c = [CORAL, MINT, PINK, '#8fb4ff', CREAM, SUN, '#fbf8f0']; s = [R(0, 0, W, H, SUN), T(48, 186, "no. it's an office.", 178, 700, INK, sp=-8.4), T(56, 268, '28 doors. nobody has legs.', 66, 700, INK, sp=-2)]
    s.append(R(0, 312, W, H - 312, '#22336f'))
    for r in range(2):
        y = 312 + r * 206; s.append(R(0, y + 190, W, 16, INK))
        for i in range(14):
            x = 18 + i * 112.6; k = c[(i * 3 + r * 2) % 7]; s.append(R(x, y + 34, 88, 156, INK) + R(x + 7, y + 41, 74, 149, k) + R(x + 20, y + 56, 48, 40, INK if (i * 5 + r * 3) % 4 else '#ffe08a') + O(x + 70, y + 122, 5.5, INK))
    fl = 1052; s.append(R(0, 724, W, fl - 724, '#33488f') + R(0, fl, W, H - fl, INK) + ''.join(R(x, 724, 3, fl - 724, '#3d549f') for x in range(80, W, 160)))
    z = 9.6; S = 32 * z; nx = 520; s.append(f'<g transform="translate({nx} {fl-S}) scale({z})" shape-rendering="crispEdges">{noun(h)}</g>')
    def box(x, y, w, hh, k, t, a=INK): return R(x, y, w, hh, k) + R(x + w * .44, y, w * .12, hh, a) + R(x, y, w, 9, INK) + (T(x + 16, y + hh - 18, t, 34, 700, INK) if t else '')
    bx = nx + 224; s.append(box(bx, fl - 150, 236, 150, '#e9b872', '', '#fbf8f0') + box(bx + 22, fl - 270, 190, 120, '#d99f55', '', '#fbf8f0') + box(bx + 250, fl - 118, 180, 118, '#d99f55', '', '#fbf8f0'))
    s.append(''.join(R(x, y, w, 8, '#8fb4ff') for x, y, w in ((330, fl - 210, 140), (372, fl - 150, 120), (300, fl - 92, 170))))
    s.append(T(W - 40, fl + 47, 'officenoun.xyz/network', 40, 700, SUN, 'end', sp=-.8))
    return svg(''.join(s), W, H), W, H
if __name__ == '__main__':
    a, W, H = scene(sys.argv[1]); shoot([(a, W, H, '/tmp/o28.png')]); Image.open('/tmp/o28.png').convert('RGB').quantize(160, dither=0).save(sys.argv[2])
