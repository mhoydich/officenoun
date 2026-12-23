"""the colors on the tree so far, as paint chips. three are taken.   python3 chips.py out.png"""
import sys
from badge import *
TAKEN = [('red', '#ff5f3f', 'skllzarmy', 'skllzrmy', '51 lights'), ('pink', PINK, 'nounsmoneyxyz', 'Nouns Money', '160 lights'), ('gold', SUN, 'officenoun', 'Office Noun', '1,000 and change')]
OPEN = [('sea', MINT), ('sky', '#8fb4ff'), ('violet', '#b79bff')]
def chips(W=1600, H=1500):
    s = [R(0, 0, W, H, INK), T(56, 196, 'pick a color.', 196, 700, CREAM, sp=-9.4)]
    for i in range(6):
        x = 56 + (i % 3) * 506; y = 268 + (i // 3) * 560; w, h = 476, 530
        if i < 3:
            n, c, who, name, k = TAKEN[i]; s.append(R(x, y, w, h, '#fbf8f0') + R(x, y, w, 372, c) + f'<g transform="translate({x+w/2-16*10} {y+372-320}) scale(10)" shape-rendering="crispEdges">{noun(who)}</g>' + T(x + 24, y + 436, n, 58, 700, INK, sp=-2) + T(x + 24, y + 494, name + ', ' + k, 34, 700, INK, sp=-.7))
        else:
            n, c = OPEN[i - 3]; s.append(R(x, y, w, h, '#fbf8f0') + R(x, y, w, 372, c) + f'<rect x="{x+w/2-92}" y="{y+94}" width="184" height="184" fill="none" stroke="{INK}" stroke-width="8" stroke-dasharray="20 15"/>' + T(x + w / 2, y + 228, '?', 130, 700, INK, 'middle') + T(x + 24, y + 436, n, 58, 700, INK, sp=-2) + T(x + 24, y + 494, 'nobody yet', 34, 700, '#5b678f', sp=-.7))
    s.append(T(56, 1444, 'officenoun.xyz/lastchristmas', 58, 700, SUN, sp=-1.4))
    return svg(''.join(s), W, H), W, H
if __name__ == '__main__':
    a, W, H = chips(); shoot([(a, W, H, '/tmp/ch.png')]); Image.open('/tmp/ch.png').convert('RGB').quantize(200, dither=0).save(sys.argv[1])
