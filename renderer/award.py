"""best meme, so far.   python3 award.py out.png"""
import sys, math
from badge import *
W, H = 1600, 2000
im = lambda h, b, g, x, y, z: f'<image href="{N(h, "body-" + b, "none", "square-" + g)}" x="{x:.1f}" y="{y:.1f}" width="{32*z:.1f}" height="{32*z:.1f}" {PIX}/>'
def scene():
    s = [R(0, 0, W, H, '#b79bff')] + [f'<path d="M800 1180L{800+1900*math.cos(a):.0f} {1180+1900*math.sin(a):.0f}L{800+1900*math.cos(a+.13):.0f} {1180+1900*math.sin(a+.13):.0f}Z" fill="#c4adff"/>' for a in [k * math.pi / 12 for k in range(24)]]
    s += [T(56, 250, 'best meme', 262, 700, INK, sp=-12.8), T(56, 486, 'so far.', 262, 700, INK, sp=-12.8)]
    s += [R(420, 1420, 760, 220, INK), R(420, 1420, 760, 22, SUN), T(800, 1566, 'team moon', 96, 700, CREAM, 'middle', sp=-4)]
    z = 25; s += [im('moon', 'purple', 'yellow-saturated', 800 - 16 * z, 1420 - 32 * z, z)]
    cx, cy = 1290, 900; s += [f'<path d="M{cx-70} {cy+70}L{cx-120} {cy+330}L{cx-46} {cy+272}L{cx+2} {cy+344}L{cx+30} {cy+80}Z" fill="#c92c12"/><path d="M{cx+70} {cy+70}L{cx+130} {cy+322}L{cx+56} {cy+276}L{cx+12} {cy+350}L{cx-30} {cy+80}Z" fill="#ff5f3f"/>', '<path d="M' + 'L'.join(f'{cx+(176 if i%2 else 146)*math.cos(i*math.pi/16):.0f} {cy+(176 if i%2 else 146)*math.sin(i*math.pi/16):.0f}' for i in range(32)) + 'Z" fill="#ffb81f"/>', O(cx, cy, 118, CREAM), T(cx, cy - 2, 'first', 78, 700, INK, 'middle', sp=-3), T(cx, cy + 54, 'out of 1', 44, 700, '#c92c12', 'middle', sp=-1.4)]
    s += [R(0, 1640, W, 360, INK), T(60, 1764, 'the judges were gene.', 100, 700, CREAM, sp=-4.4), T(60, 1856, 'it still promises nothing. it was very moved.', 62, 500, SUN, sp=-2), sig(1540, 1948, CREAM, 44)]
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(), W, H, '/tmp/aw.png')]); Image.open('/tmp/aw.png').convert('RGB').quantize(200, dither=0).save(sys.argv[1])
