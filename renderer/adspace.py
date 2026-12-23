"""thirty seconds, free.   python3 adspace.py out.png"""
import sys, math
from badge import *
W, H = 1600, 2000
im = lambda h, b, g, x, y, z: f'<image href="{N(h, "body-" + b, "none", "square-" + g)}" x="{x:.1f}" y="{y:.1f}" width="{32*z:.1f}" height="{32*z:.1f}" {PIX}/>'
rr = lambda x, y, w, h, r, c, e='': f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{c}" {e}/>'
def scene():
    s = [R(0, 0, W, H, '#79d3bd'), T(56, 262, 'thirty seconds,', 250, 700, INK, sp=-12.6), T(56, 500, 'free.', 250, 700, '#c92c12', sp=-12)]
    x, y, w, h = 170, 670, 1000, 730                                               # a television, on legs
    s += [f'<path d="M{x+190} {y+h-10}L{x+110} {y+h+176}M{x+w-190} {y+h-10}L{x+w-110} {y+h+176}" stroke="#5a2a12" stroke-width="26" stroke-linecap="round"/>', f'<path d="M{x+w/2} {y+20}L{x+w/2-96} {y-120}M{x+w/2} {y+20}L{x+w/2+150} {y-170}" stroke="{INK}" stroke-width="12" stroke-linecap="round"/>', O(x + w / 2 - 96, y - 120, 17, CORAL), O(x + w / 2 + 150, y - 170, 17, CORAL)]
    s += [rr(x + 16, y + 22, w, h, 70, '#2f8a77'), rr(x, y, w, h, 70, '#96471f'), rr(x + 18, y + 18, w - 36, h - 36, 56, '#a4552f'), rr(x + 56, y + 56, 720, h - 112, 60, '#13204d'), rr(x + 76, y + 76, 680, h - 152, 48, SUN)]
    cx, cy = x + 416, y + h / 2; s += [f'<clipPath id="tv"><rect x="{x+76}" y="{y+76}" width="680" height="{h-152}" rx="48"/></clipPath><g clip-path="url(#tv)">' + ''.join(f'<path d="M{cx} {cy+40}L{cx+900*math.cos(a):.0f} {cy+40+900*math.sin(a):.0f}L{cx+900*math.cos(a+.16):.0f} {cy+40+900*math.sin(a+.16):.0f}Z" fill="#ffc64c"/>' for a in [k * math.pi / 10 for k in range(20)]) + '</g>', T(cx, cy - 44, 'your', 190, 700, INK, 'middle', sp=-9), T(cx, cy + 112, 'thing here.', 118, 700, INK, 'middle', sp=-5.2)]
    s += [O(x + 886, y + 170, 62, '#ffeecb'), f'<path d="M{x+886} {y+170}L{x+920} {y+126}" stroke="{INK}" stroke-width="12" stroke-linecap="round"/>', O(x + 886, y + 330, 44, '#ffeecb'), f'<path d="M{x+886} {y+330}V{y+296}" stroke="{INK}" stroke-width="10" stroke-linecap="round"/>'] + [R(x + 826, y + 440 + i * 34, 120, 14, '#5a2a12') for i in range(6)]
    z = 12.6; s += [im('film-35mm', 'red', 'black', 1380 - 16 * z, 1576 - 32 * z, z), R(0, 1576, W, 424, INK), R(0, 1576, W, 18, CREAM)]
    s += [T(60, 1706, 'made something? a song, a soup, a robot.', 80, 700, CREAM, sp=-3.2), T(60, 1800, "we'll write it, draw it and read it out loud.", 72, 500, CREAM, sp=-2.4), T(60, 1938, 'officenoun.xyz/commercials', 64, 700, SUN, sp=-2.2), sig(1540, 1938, CREAM, 46)]
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(), W, H, '/tmp/as.png')]); Image.open('/tmp/as.png').convert('RGB').quantize(230, dither=0).save(sys.argv[1])
