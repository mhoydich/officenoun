"""sixteen million el segundos: a desk drawer that's been shut since a saturday in 2022.   python3 elsegundos.py out.png"""
import sys, math
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/penny']
from special import *
from badge import sig
W, H = 1600, 2000
# the token's own picture, a wave drawn in squares in 2022
A = Image.open('/tmp/live/renderer/art/elseg.png').convert('RGBA'); K = 20; GW = A.width // K
px = [(x, y, A.getpixel((x * K + K // 2, y * K + K // 2))) for y in range(GW) for x in range(GW)]
px = [(x, y, '#%02x%02x%02x' % p[:3]) for x, y, p in px if p[3] > 128 and p[:3] != (255, 255, 255)]
def wave(cx, cy, w):
    z = w / GW; return ''.join(f'<rect x="{cx - w/2 + x*z:.2f}" y="{cy - w/2 + y*z:.2f}" width="{z+.4:.2f}" height="{z+.4:.2f}" fill="{c}"/>' for x, y, c in px)
def coin(cx, cy, r, face='#e8f7fb', full=False):
    return f'<circle cx="{cx}" cy="{cy+r*.09}" r="{r}" fill="#b98500"/><circle cx="{cx}" cy="{cy}" r="{r}" fill="{SUN}"/><circle cx="{cx}" cy="{cy}" r="{r*.86}" fill="{face}"/>' + wave(cx, cy + r * .02, r * 1.12)
def scene():
    s = [R(0, 0, W, H, '#79d3bd'), T(54, 226, 'sixteen million', 218, 700, INK, sp=-10), T(54, 424, 'el segundos.', 218, 700, '#fbf8f0', sp=-10)]
    # the desk
    s += [R(0, 1130, W, 560, '#8a5a33'), R(0, 1130, W, 34, '#6f4526'), R(0, 1656, W, 34, '#5a371d')]
    for x in (60, 1130): s += [f'<rect x="{x}" y="1206" width="410" height="190" rx="10" fill="#a06a3d"/><rect x="{x}" y="1430" width="410" height="190" rx="10" fill="#a06a3d"/>', f'<rect x="{x+145}" y="1286" width="120" height="26" rx="13" fill="#d7dce6"/><rect x="{x+145}" y="1510" width="120" height="26" rx="13" fill="#d7dce6"/>']
    # the open drawer, full of them
    s += [f'<path d="M500 1206H1100L1160 1330H440Z" fill="#3b2412"/>']
    P = [(560, 1262, 58), (690, 1244, 62), (830, 1256, 60), (960, 1240, 62), (1062, 1266, 56), (520, 1310, 60), (640, 1300, 64), (775, 1306, 66), (905, 1300, 64), (1030, 1312, 62)]
    s += [coin(*p) for p in P]
    s += [f'<rect x="424" y="1330" width="752" height="300" rx="14" fill="#b87a47"/><rect x="424" y="1330" width="752" height="20" rx="10" fill="#c98b56"/><rect x="720" y="1452" width="160" height="34" rx="17" fill="#d7dce6"/>']
    s += [f'<rect x="560" y="1520" width="480" height="74" rx="6" fill="{CREAM}"/>', T(800, 1573, 'sat, april 9, 2022', 48, 700, INK, 'middle', sp=-1.4)]
    # the first one out
    s += [f'<g transform="rotate(-8 800 830)">{coin(800, 800, 268)}</g>'] + [f'<path d="M{x1} {y1}L{x2} {y2}" stroke="{INK}" stroke-width="12" stroke-linecap="round"/>' for x1, y1, x2, y2 in ((470, 640, 410, 606), (446, 760, 376, 752), (1130, 640, 1190, 606), (1154, 760, 1224, 752))]
    s += [T(64, 1048 - 10, '', 40)]
    s += [R(0, 1690, W, 310, INK), T(60, 1796, "nobody else had ever had one. today they left the drawer.", 60, 700, CREAM, sp=-2.2), T(60, 1872, 'leave a tezos wallet at the door and 100 of them are yours.', 57, 700, SUN, sp=-2), T(60, 1950, "they don't do anything. neither does the beach.", 50, 500, CREAM, sp=-1.4), sig(1540, 1950, CREAM, 46)]
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(), W, H, '/tmp/els.png')]); Image.open('/tmp/els.png').convert('RGB').quantize(255, dither=0).save(sys.argv[1])
