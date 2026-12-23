"""the verdict.   python3 notguilty.py attorney out.png"""
import sys, random
from badge import *
def scene(h, W=1600, H=1160):
    r = random.Random(12); z = 14; S = 32 * z; base = 1010
    s = [R(0, 0, W, H, SUN)]
    for _ in range(120):
        x, y, c, a = r.randint(0, W), r.randint(0, 960), r.choice([CORAL, INK, MINT, PINK, '#33488f', '#fbf8f0']), r.randint(0, 90)
        if 40 < x < 1390 and 40 < y < 330: continue
        s.append(f'<rect x="{x}" y="{y}" width="{r.choice([16,22,30])}" height="{r.choice([10,14])}" fill="{c}" transform="rotate({a} {x} {y})"/>')
    s.append(T(48, 270, 'not guilty.', 296, 700, INK, sp=-15) + R(0, base, W, H - base, INK))
    s.append(f'<g transform="translate(250 {base-S}) scale({z})" shape-rendering="crispEdges">{noun(h)}</g><image href="{N("pineapple", "body-teal", "tie-black-on-white", "square-blue")}" x="850" y="{base-S}" width="{S}" height="{S}" {PIX}/>')
    s.append(T(48, 1112, 'pizza v. pineapple, december 22, 2026', 66, 700, CREAM, sp=-1.8))
    return svg(''.join(s), W, H), W, H
if __name__ == '__main__':
    a, W, H = scene(sys.argv[1]); shoot([(a, W, H, '/tmp/ng.png')]); Image.open('/tmp/ng.png').convert('RGB').quantize(200, dither=0).save(sys.argv[2])
