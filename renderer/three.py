"""three frames for three pieces somebody's giving away. the pictures go in in the browser.   python3 three.py out.png"""
import sys
from badge import *
W, H = 1600, 2000
FR = [(56, 500, 726, 726), (818, 500, 726, 726), (56, 1318, 726, 545)]; NAMES = ['just because', 'liquidated #1', 'the dark self']
def scene():
    s = [R(0, 0, W, H, '#b79bff'), T(56, 210, "christina's giving", 186, 700, INK, sp=-9), T(56, 396, 'three of these away.', 176, 700, INK, sp=-8.6)]
    for i, ((x, y, w, h), n) in enumerate(zip(FR, NAMES)):
        s += [R(x + 12, y + 14, w, h, '#8f70d8'), R(x, y, w, h, CREAM), R(x + 18, y + 18, w - 36, h - 36, INK), O(x + 66, y + 66, 54, SUN), T(x + 66, y + 92, str(i + 1), 74, 700, INK, 'middle'), T(x + 4, y + h + 58, n, 50, 700, INK, sp=-1.8)]
    s += [T(824, 1396, 'reply with a', 104, 700, INK, sp=-4.6), T(824, 1498, 'number and your', 92, 700, INK, sp=-4), T(824, 1600, '.tez name.', 104, 700, INK, sp=-4.6), T(828, 1690, "she'll send it to you herself.", 52, 500, INK, sp=-1.4), T(828, 1752, 'free, through christmas day.', 52, 500, INK, sp=-1.4)]
    s += [f'<g transform="translate(1290 {H-32*9}) scale(9)" shape-rendering="crispEdges">{noun("paraxenod")}</g>', T(828, 1920, 'glitch art by', 40, 500, INK, sp=-.8), T(828, 1968, 'christina savvatianou', 40, 700, INK, sp=-1.2)]
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(), W, H, '/tmp/th.png')]); Image.open('/tmp/th.png').convert('RGB').quantize(128, dither=0).save(sys.argv[1])
