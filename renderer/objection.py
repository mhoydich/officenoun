"""the client heard that.   python3 objection.py out.png"""
import sys
from badge import *
def scene(h='paraxenod', W=1600, H=1060):
    fl = 1060; z = 15; S = 32 * z; base = fl - 196
    s = [R(0, 0, W, H, '#33488f')] + [R(x, 0, 96, fl, '#3d549f') for x in (110, 760, 1400)]
    s.append(R(60, base, 1480, fl - base, CREAM) + R(44, base, 1512, 30, '#e7cf9a') + T(800, fl - 50, 'the defense', 84, 700, INK, 'middle', sp=-2.4))
    s.append(f'<g transform="translate(180 {base-S}) scale({z})" shape-rendering="crispEdges">{noun(h)}</g><image href="{N("pineapple", "body-teal", "tie-black-on-white", "square-blue")}" x="930" y="{base-S}" width="{S}" height="{S}" {PIX}/>')
    s.append(f'<path d="M700 60H1500V286H1190L1130 372L1120 286H700Z" fill="{INK}"/><path d="M714 74H1486V272H1180L1141 330L1134 272H714Z" fill="#ffffff"/>' + T(1100, 214, 'you said what?', 126, 700, INK, 'middle', sp=-5.4))
    return svg(''.join(s), W, H), W, H
if __name__ == '__main__':
    a, W, H = scene(); shoot([(a, W, H, '/tmp/ob.png')]); Image.open('/tmp/ob.png').convert('RGB').quantize(200, dither=0).save(sys.argv[1])
