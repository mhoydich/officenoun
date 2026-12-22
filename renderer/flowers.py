"""flowers in the lobby, for somebody who said a kind thing:  python3 flowers.py handle out.png"""
import math, sys
import numpy as np
from floors import *
from folk import spr
from PIL import Image
who, out = sys.argv[1], sys.argv[2]
P = lambda a: uri(Image.fromarray(a[:, :, [2, 1, 0, 3]]))
def bloom(x, y, r, c, m=SUN, n=8): return ''.join(f'<ellipse cx="{x + r * .62 * math.cos(2 * math.pi * i / n):.1f}" cy="{y + r * .62 * math.sin(2 * math.pi * i / n):.1f}" rx="{r * .44:.1f}" ry="{r * .27:.1f}" transform="rotate({360 * i / n:.1f} {x + r * .62 * math.cos(2 * math.pi * i / n):.1f} {y + r * .62 * math.sin(2 * math.pi * i / n):.1f})" fill="{c}"/>' for i in range(n)) + f'<circle cx="{x}" cy="{y}" r="{r * .3:.1f}" fill="{m}"/>'
W = H = 1600; o = [f'<rect width="{W}" height="{H}" fill="{MINT}"/>', f'<rect y="1290" width="{W}" height="310" fill="{INK}"/><rect y="1290" width="{W}" height="10" fill="{CORAL}"/>']
F = [(800, 610, 128, CORAL, SUN), (590, 690, 112, PINK, INK), (1010, 690, 112, CREAM, CORAL), (690, 480, 96, CREAM, CORAL), (930, 470, 100, PINK, INK), (800, 350, 104, SUN, INK), (480, 560, 78, SUN, CORAL), (1130, 560, 80, CORAL, CREAM)]
for x, y, r, c, m in F: o.append(f'<path d="M800 1010Q{(x + 800) / 2:.0f} {(y + 1010) / 2 + 60:.0f} {x} {y}" fill="none" stroke="#1f6f5e" stroke-width="13"/>')
for x, y, s in ((640, 860, -1), (960, 860, 1), (720, 790, -1), (884, 800, 1)): o.append(f'<ellipse cx="{x}" cy="{y}" rx="64" ry="24" fill="#1f6f5e" transform="rotate({-38 * s} {x} {y})"/>')
for x, y, r, c, m in F: o.append(bloom(x, y, r, c, m))
o.append(f'<path d="M694 900H906L874 1130H726Z" fill="{BLUE}"/><rect x="678" y="882" width="244" height="30" fill="{INK}"/><path d="M708 1000H892L888 1034H712Z" fill="{SUN}"/>')
o.append(f'<rect x="560" y="1130" width="480" height="30" fill="{INK}"/><rect x="600" y="1160" width="30" height="132" fill="{INK}"/><rect x="970" y="1160" width="30" height="132" fill="{INK}"/>')
o.append(f'<image href="{P(spr(who))}" x="40" y="778" width="512" height="512" style="image-rendering:pixelated"/><image href="{ROOF}" x="1048" y="778" width="512" height="512" style="image-rendering:pixelated"/>')
o.append(T(60, 190, 'flowers received.', 176, 700, INK, sp=-8) + T(60, 1448, 'from @' + who + '.', 104, 700, SUN, sp=-4) + T(62, 1538, 'they are in the lobby, by the elevator.', 58, 500, CREAM, sp=-1))
shoot([(svg(''.join(o), W, H), W, H, out)])
