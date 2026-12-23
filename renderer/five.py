"""the next two christina brought. the pictures go in in the browser.   python3 five.py out.png"""
import sys
from badge import *
W, H = 1600, 1500
FR = [(56, 330, 726, 726), (818, 330, 726, 726)]; NAMES = ['a new year ahead', 'winter solstice 2026']
def scene():
    s = [R(0, 0, W, H, '#b79bff'), T(56, 218, 'and two more.', 224, 700, INK, sp=-11)]
    for i, ((x, y, w, h), n) in enumerate(zip(FR, NAMES)):
        s += [R(x + 12, y + 14, w, h, '#8f70d8'), R(x, y, w, h, CREAM), R(x + 18, y + 18, w - 36, h - 36, INK), O(x + 66, y + 66, 54, SUN), T(x + 66, y + 92, str(i + 4), 74, 700, INK, 'middle'), T(x + 4, y + h + 62, n, 54, 700, INK, sp=-1.9)]
    s += [T(56, 1272, 'same as before. a number, and', 80, 700, INK, sp=-3), T(56, 1362, 'your .tez name.', 80, 700, INK, sp=-3), T(58, 1444, 'glitch art by christina savvatianou', 44, 500, INK, sp=-1)]
    s += [f'<g transform="translate(1290 {H-32*8}) scale(8)" shape-rendering="crispEdges">{noun("paraxenod")}</g>']
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(), W, H, '/tmp/fv.png')]); Image.open('/tmp/fv.png').convert('RGB').quantize(128, dither=0).save(sys.argv[1])
