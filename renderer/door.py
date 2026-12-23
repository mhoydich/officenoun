"""the detective's door, from the hall.   python3 door.py out.png"""
import sys
from badge import *
import spithas, folk
W, H = 1600, 2000
WOOD, WOOD2, GLOW, SHADE, SHADE2 = '#8a2f1c', '#6d2213', '#ffd36b', '#d99a2e', '#c98722'
def shape(g, x, y, z, c): return f'<g transform="translate({x} {y}) scale({z})" fill="{c}" shape-rendering="crispEdges">' + ''.join(f'<rect x="{i}" y="{j}" width="1.02" height="1.02"/>' for j in range(32) for i in range(32) if g[j][i]) + '</g>'
def who(h): a = folk.spr(h); return [[bool(a[y, x, 3]) for x in range(32)] for y in range(32)]
def scene():
    s = [R(0, 0, W, H, INK), R(0, 1890, W, 110, '#0b1533')]
    s += [R(120, 60, 1360, 1850, '#0b1533'), R(140, 80, 1320, 1830, '#5a1b0e'), R(170, 110, 1260, 1800, WOOD)]                     # frame, door
    s += [R(262, 200, 1076, 1212, WOOD2), R(286, 224, 1028, 1164, GLOW)]                                                            # the glass
    s += [f'<clipPath id="g"><rect x="286" y="224" width="1028" height="1164"/></clipPath><g clip-path="url(#g)">']
    for i in range(7): s.append(f'<path d="M286 {250 + i * 172}h1028v64H286Z" fill="#ffdc85"/>')                                    # blinds behind it
    z = 17; s.append(R(286, 1300, 1028, 90, SHADE2)); s.append(shape(who('paraxenod'), 330, 1300 - 32 * z, z, SHADE)); s.append(R(300, 1210, 250, 92, SHADE2) + R(330, 1174, 190, 40, SHADE2) + R(352, 1096, 146, 80, '#e8b24a'))   # her, a typewriter with a page in it
    zc = 14; s.append(shape(spithas.grid(), 850, 1300 - 32 * zc, zc, SHADE)); s.append('</g>')
    s += [T(800, 452, 'skllzrmy', 226, 700, INK, 'middle', sp=-10.4), T(800, 566, 'missing cats', 104, 700, INK, 'middle', sp=-3.9), R(560, 612, 480, 7, INK), T(800, 706, 'christina, secretary', 84, 700, INK, 'middle', sp=-3)]
    s += [R(262, 1474, 1076, 372, WOOD2), R(286, 1498, 1028, 324, '#99371f'), R(520, 1562, 560, 116, '#0b1533'), R(536, 1578, 528, 84, SUN), T(800, 1642, 'LETTERS', 56, 700, INK, 'middle', sp=4)]
    s += [T(800, 1770, "come in. he won't move.", 76, 700, CREAM, 'middle', sp=-2.7)]
    s += [O(1384, 1140, 47, '#5a1b0e'), O(1378, 1132, 43, SUN), O(1364, 1118, 13, '#ffe3a0'), R(1366, 1210, 26, 58, SUN), O(1379, 1232, 7, INK)]
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(), W, H, '/tmp/dr.png')]); Image.open('/tmp/dr.png').convert('RGB').quantize(200, dither=0).save(sys.argv[1])
