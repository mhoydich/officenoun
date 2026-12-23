"""no12 handle | asked     python3 replies6.py no12 out.png chen77033 · python3 replies6.py asked out.png"""
import sys
from badge import *
DEEP, SKY = '#0b1533', '#8fb4ff'
W, H = 1600, 2000
def door(x, n, open_=False, who=None):
    y, w, h = 470, 470, 1130; s = [R(x - 34, y - 34, w + 68, h + 34, '#0f1a42'), R(x, y, w, h, SUN if open_ else '#4a61ad')]
    if open_:
        s += [f'<polygon points="{x},{y} {x-150},{y+60} {x-150},{y+h+50} {x},{y+h}" fill="{CORAL}"/>', O(x - 34, y + 640, 20, CREAM)]
        z = 14; s += [f'<g transform="translate({x+(w-32*z)/2} {y+h-32*z}) scale({z})" shape-rendering="crispEdges">{who}</g>']
    else:
        s += [R(x + 52, y + 70, w - 104, 420, '#3d529c'), R(x + 52, y + 560, w - 104, 480, '#3d529c'), O(x + w - 46, y + 620, 22, SUN)]
    return ''.join(s) + (R(x + w / 2 - 96, y + 96, 192, 120, CREAM) + T(x + w / 2, y + 188, str(n), 96, 700, INK, 'middle') if not open_ else R(x + w / 2 - 96, y + 60, 192, 120, CREAM) + T(x + w / 2, y + 152, str(n), 96, 700, INK, 'middle'))
def no12(h):
    s = [R(0, 0, W, H, '#33488f'), T(56, 236, 'no. 12.', 250, 700, CREAM, sp=-12), T(66, 352, "there's a door with your name on it.", 82, 500, SUN, sp=-2.8), R(0, 1600, W, 400, INK), R(0, 1600, W, 22, '#0b1533')]
    s += [door(-190, 11), door(1320, 13), door(565, 12, True, noun(h))]
    s += [T(56, 1782, 'you wrote about the office', 96, 700, CREAM, sp=-3.8), T(56, 1890, 'better than the office does.', 96, 700, SUN, sp=-3.8)]
    return svg(''.join(s), W, H)
def asked():
    s = [R(0, 0, W, H, SKY), T(56, 236, 'is anybody', 262, 700, INK, sp=-12.6), T(56, 480, 'in there?', 262, 700, INK, sp=-12.6), R(0, 1590, W, 410, INK)]
    z = 26; s += [f'<image href="{N("stapler", "body-teal", "none", "square-black")}" x="70" y="{1590-32*z}" width="{32*z}" height="{32*z}" {PIX}/>']
    s += [f'<rect x="850" y="640" width="690" height="290" fill="{PAPER}" stroke="{INK}" stroke-width="14"/>', f'<polygon points="900,922 1010,922 850,1040" fill="{PAPER}"/><path d="M 900 930 L 846 1046 L 1012 930" fill="none" stroke="{INK}" stroke-width="14" stroke-linejoin="round"/>', T(1195, 832, 'ka-chunk.', 150, 700, INK, 'middle', sp=-6.6)]
    s += [T(56, 1770, 'we asked the stapler.', 118, 700, CREAM, sp=-4.8), T(56, 1900, "it wasn't a yes.", 118, 700, SUN, sp=-4.8)]
    return svg(''.join(s), W, H)
if __name__ == '__main__':
    k, out = sys.argv[1:3]; a = no12(sys.argv[3]) if k == 'no12' else asked()
    shoot([(a, W, H, '/tmp/r6.png')]); Image.open('/tmp/r6.png').convert('RGB').quantize(200, dither=0).save(out)
