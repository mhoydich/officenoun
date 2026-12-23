"""a string light factory followed us.   python3 cords.py out.png"""
import sys, json
from badge import *
W, H = 1600, 2000
def scene():
    s = [R(0, 0, W, H, INK), T(46, 206, 'we were followed', 200, 700, CREAM, sp=-9.6), T(46, 396, 'by a string light', 206, 700, CREAM, sp=-9.8), T(46, 586, 'factory.', 206, 700, SUN, sp=-9.8)]
    import random; r = random.Random(4); cx = 1090; top = 700
    tiers = [(0, 300, 40, 190), (170, 560, 90, 300), (400, 840, 160, 420)]
    s += [R(cx - 40, top + 830, 80, 120, '#a4552f')]
    for y0, y1, a, b in reversed(tiers): s += [f'<path d="M{cx} {top+y0}H{cx-a}L{cx-b} {top+y1}H{cx}Z" fill="#1c7a68"/><path d="M{cx} {top+y0}H{cx+a}L{cx+b} {top+y1}H{cx}Z" fill="#155f55"/>']
    pts = []; hw = lambda y: max([a + (b - a) * (y - y0) / (y1 - y0) for y0, y1, a, b in tiers if y0 <= y <= y1] or [0]) - 20
    y = 40
    while y < 830:
        w = hw(y); n = max(1, int(2 * w / 34)); pts += [(cx - w + (i + .5) * 2 * w / n, top + y + 10 * (1 - ((i + .5) / n * 2 - 1) ** 2)) for i in range(n)]; y += 31
    C = [SUN, SUN, SUN, PINK, CORAL, '#b79bff', '#8fb4ff', CREAM]; s += [O(x, yy, 8.4, r.choice(C)) for x, yy in pts]
    import math; star = ''.join(('L' if i else 'M') + f'{cx+math.cos(i*math.pi/8-math.pi/2)*(76*.2 if i%2 else 76*.55 if i%4 else 76):.1f} {top-10+math.sin(i*math.pi/8-math.pi/2)*(76*.2 if i%2 else 76*.55 if i%4 else 76):.1f}' for i in range(16)); s += [f'<path d="{star}Z" fill="{CREAM}"/>']
    fl = 1650; s += [R(0, fl, W, 350, '#0b1533')]
    s += [f'<path d="M{cx} {fl-6}C{cx-60} {fl+62} {cx-250} {fl-70} {cx-380} {fl-4}S{cx-560} {fl+20} 470 {fl-96}" fill="none" stroke="{CORAL}" stroke-width="16" stroke-linecap="round"/>', R(430, fl - 126, 74, 60, CORAL), R(414, fl - 116, 20, 12, CREAM), R(414, fl - 92, 20, 12, CREAM)]
    z = 13; s += [f'<image href="{N("outlet", "body-teal", "none", "square-black")}" x="10" y="{fl-32*z}" width="{32*z}" height="{32*z}" {PIX}/>']
    s += [T(46, 1812, 'they make extension cords too.', 100, 700, CREAM, sp=-3.9), T(46, 1922, "we've got 1,265 lights. it's time.", 100, 700, SUN, sp=-3.9)]
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(), W, H, '/tmp/cd.png')]); Image.open('/tmp/cd.png').convert('RGB').quantize(220, dither=0).save(sys.argv[1])
