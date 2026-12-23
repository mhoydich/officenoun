"""would you like an hour on television?   python3 arthour_ask.py out.png noun "name" """
import sys, math
from badge import *
W, H = 1600, 2000
rr = lambda x, y, w, h, r, c, e='': f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{c}" {e}/>'
def scene(who, name):
    s = [R(0, 0, W, H, '#b79bff'), T(56, 256, 'the art hour.', 250, 700, INK, sp=-12.4), T(60, 372, 'one artist at a time, full screen, every night.', 78, 500, INK, sp=-2.8)]
    x, y, w, h = 90, 560, 900, 760
    s += [f'<path d="M{x+170} {y+h-10}L{x+96} {y+h+150}M{x+w-170} {y+h-10}L{x+w-96} {y+h+150}" stroke="#5a2a12" stroke-width="26" stroke-linecap="round"/>', f'<path d="M{x+w/2} {y+20}L{x+w/2-120} {y-100}M{x+w/2} {y+20}L{x+w/2+130} {y-110}" stroke="{INK}" stroke-width="12" stroke-linecap="round"/>', O(x + w / 2 - 120, y - 100, 16, CORAL), O(x + w / 2 + 130, y - 110, 16, CORAL)]
    s += [rr(x + 16, y + 22, w, h, 70, '#8f70d8'), rr(x, y, w, h, 70, '#96471f'), rr(x + 18, y + 18, w - 36, h - 36, 56, '#a4552f'), rr(x + 56, y + 56, w - 112, h - 190, 50, '#0b1533')]
    cx, cy = x + w / 2, y + 56 + (h - 190) / 2; s += [R(cx - 250, cy - 200, 500, 330, CREAM), R(cx - 232, cy - 182, 464, 294, INK), T(cx, cy - 20, 'yours', 130, 700, SUN, 'middle', sp=-6), T(cx, cy + 58, 'goes here', 60, 700, CREAM, 'middle', sp=-2.4), T(cx, cy + 196, name, 44, 700, CREAM, 'middle', sp=-1.4)]
    s += [O(x + 130, y + h - 66, 34, CREAM), O(x + 230, y + h - 66, 34, CREAM)] + [R(x + 330 + i * 44, y + h - 92, 22, 54, '#5a2a12') for i in range(11)]
    s += [R(0, 1470, W, 530, INK), R(0, 1470, W, 18, CREAM)]; z = 16.5; s += [f'<g transform="translate({1290-16*z} {1472-32*z}) scale({z})" shape-rendering="crispEdges">{noun(who)}</g>']
    s += [T(60, 1616, 'whole pictures, never cropped.', 92, 700, CREAM, sp=-3.8), T(60, 1722, 'your name and your link under every one.', 82, 700, SUN, sp=-3.4), T(60, 1826, 'only if you say yes.', 82, 500, CREAM, sp=-3), T(60, 1938, 'officenoun.xyz/live', 54, 700, SUN, sp=-1.6), sig(1540, 1938, CREAM, 46)]
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(sys.argv[2], sys.argv[3]), W, H, '/tmp/aa.png')]); Image.open('/tmp/aa.png').convert('RGB').quantize(230, dither=0).save(sys.argv[1])
