"""the scale, fixed.   python3 replies4.py out.png"""
import sys, math
from badge import *
im = lambda a, x, y, s: f'<image href="{a}" x="{x}" y="{y}" width="{s}" height="{s}" {PIX}/>'
P = lambda d, f, more='': f'<path d="{d}" fill="{f}" {more}/>'
def scale(W=1600, H=1600):
    fl = 1290; s = [R(0, 0, W, H, '#8fb4ff'), T(56, 232, 'fixed.', 250, 700, INK, sp=-12), T(64, 340, 'it was reading nine pounds light.', 84, 500, INK, sp=-2.6)]
    cx, cy, r = 470, 720, 250; s += [R(cx - 30, cy + 200, 60, fl - cy - 300, '#a51c33'), O(cx, cy, r + 26, '#c92c12'), O(cx, cy, r, PAPER)]
    for i in range(41):
        a = math.radians(135 + i * 270 / 40); l = 40 if i % 5 == 0 else 20; s.append(f'<path d="M{cx+(r-14)*math.cos(a):.1f} {cy+(r-14)*math.sin(a):.1f}L{cx+(r-14-l)*math.cos(a):.1f} {cy+(r-14-l)*math.sin(a):.1f}" stroke="{INK}" stroke-width="{8 if i%5==0 else 4}"/>')
    a = math.radians(135 + 270 * .604); s += [P(f'M{cx+14*math.cos(a+1.57):.1f} {cy+14*math.sin(a+1.57):.1f}L{cx+186*math.cos(a):.1f} {cy+186*math.sin(a):.1f}L{cx-14*math.cos(a+1.57):.1f} {cy-14*math.sin(a+1.57):.1f}Z', RED), O(cx, cy, 24, INK), T(cx, cy + 138, '1,207', 96, 700, INK, 'middle', sp=-4), T(cx, cy + 186, 'pounds', 40, 500, INK, 'middle', sp=-.8)]
    s += [R(170, fl - 96, 1010, 34, '#c92c12'), R(210, fl - 62, 930, 62, '#a51c33')]
    z = 13; s += [im(N('cow', 'body-green', 'none', 'square-black'), 700, fl - 96 - 32 * z, 32 * z), im(N('hardhat', 'body-gold', 'none', 'square-black'), 1228, fl - 32 * 11, 352)]
    s += [R(0, fl, W, H - fl, INK), T(56, fl + 142, 'so all 787 people', 118, 700, CREAM, sp=-5.4), T(56, fl + 262, 'were right.', 118, 700, SUN, sp=-5.4)]
    return svg(''.join(s), W, H), W, H
if __name__ == '__main__':
    a, W, H = scale(); shoot([(a, W, H, '/tmp/r4.png')]); Image.open('/tmp/r4.png').convert('RGB').quantize(200, dither=0).save(sys.argv[1])
