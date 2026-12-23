"""the boss will see you now.   python3 boss.py out.png"""
import sys
from badge import *
import spithas
W, H = 1600, 2000
def scene():
    s = [R(0, 0, W, H, SUN)]
    # a big window with blinds down
    s += [R(0, 1330, W, 670, '#d9940f')]
    s += [T(48, 226, 'the boss will', 252, 700, INK, sp=-12.2), T(48, 452, 'see you now.', 252, 700, INK, sp=-12.2)]
    # ears over the top of the chair: spithas, sitting, seen from the front of the desk with the chair turned round
    z = 23; gx, gy = 800 - 15.5 * z, 566
    s.append(f'<g transform="translate({gx} {gy}) scale({z})" shape-rendering="crispEdges">{spithas.art().replace('#e3b79c', '#8b7763')}</g>')
    # the chair's back: a tall wing chair, buttoned
    CH, CH2, CH3 = '#c92c12', '#a5210b', '#e04a2c'
    s += [f'<path d="M430 1500V960C430 846 520 788 640 782H960C1080 788 1170 846 1170 960V1500Z" fill="{CH}"/>', f'<path d="M430 1500V960C430 846 520 788 640 782H664C544 800 478 852 478 966V1500Z" fill="{CH3}"/>', f'<path d="M1170 1500V960C1170 846 1080 788 960 782H936C1056 800 1122 852 1122 966V1500Z" fill="{CH2}"/>']
    for r in range(4):
        for c in range(4 if r % 2 == 0 else 3): x = (590 if r % 2 == 0 else 660) + c * 140; s += [O(x + 3, 900 + r * 128 + 5, 15, CH2), O(x, 900 + r * 128, 14, SUN)]
    s += [f'<path d="M352 1180H478V1500H352Z" fill="{CH2}"/><path d="M1122 1180H1248V1500H1122Z" fill="{CH2}"/>', R(352, 1160, 126, 44, CH3), R(1122, 1160, 126, 44, CH)]
    # the desk, right across
    s += [R(0, 1430, W, 60, '#5a1b0e'), R(0, 1490, W, 510, '#7a2716'), R(0, 1430, W, 14, '#8a2f1c')]
    for x in (60, 1140): s += [R(x, 1560, 400, 190, '#8a2f1c'), R(x, 1780, 400, 220, '#8a2f1c'), R(x + 140, 1640, 120, 20, SUN), R(x + 140, 1870, 120, 20, SUN)]
    # nameplate, a bell, a bowl
    s += [R(560, 1330, 480, 116, INK), R(572, 1342, 456, 92, SUN), T(800, 1412, 'the boss', 84, 700, INK, 'middle', sp=-3)]
    s += [f'<path d="M150 1346H430L398 1430H182Z" fill="#8fb4ff"/><path d="M150 1346H430L424 1362H156Z" fill="#6f97ea"/>', T(290, 1410, 'lunch', 52, 700, INK, 'middle', sp=-1.6), f'<path d="M176 1346C200 1312 260 1304 290 1312C330 1302 384 1316 404 1346Z" fill="#8a5a34"/>']
    s += [f'<path d="M1212 1412A86 86 0 0 1 1384 1412Z" fill="{CREAM}"/>', R(1196, 1408, 204, 24, INK), R(1288, 1306, 20, 22, INK), O(1298, 1304, 15, INK)]
    s += [T(800, 1690, 'question one:', 100, 700, SUN, 'middle', sp=-3.8), T(800, 1800, 'is that', 100, 700, CREAM, 'middle', sp=-3.8), T(800, 1910, 'for me?', 100, 700, CREAM, 'middle', sp=-3.8)]
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(), W, H, '/tmp/bs.png')]); Image.open('/tmp/bs.png').convert('RGB').quantize(200, dither=0).save(sys.argv[1])
