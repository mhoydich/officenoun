"""wednesday's card out of the fishbowl: specialist, parallel parking. he skates, so that's what he parks.   python3 fishbowl23.py -> /tmp/hi/fishbowl-23.png"""
import sys, os
sys.path[:0] = ['/tmp/live/renderer']; os.chdir('/tmp/live/renderer')
from calls import *
W, H = 1600, 2000; NIGHT = '#0b1533'; noun = open('/tmp/one/noun.svg').read()
P = lambda d, f, more='': f'<path d="{d}" fill="{f}" {more}/>'
def car(x, c, d, flip=False):
    b = P('M0 300Q0 210 90 200L230 190L330 60Q350 34 390 34H690Q730 34 756 62L872 196L960 214Q1010 224 1010 290V420H0Z', c) + P('M280 190L362 84Q372 74 388 74H500V190Z', '#bfe0ff') + P('M530 74H680Q696 74 708 86L798 190H530Z', '#bfe0ff') + R(0, 330, 1010, 26, d) + R(505, 210, 12, 200, d) + R(560, 236, 74, 16, d) + R(-14, 372, 60, 40, '#c9d3ea') + R(966, 372, 60, 40, '#c9d3ea') + O(966, 278, 30, '#ffeecb') + R(0, 262, 26, 46, '#ff5f3f') + ''.join(O(q, 424, 98, '#0b1020') + O(q, 424, 50, '#c9d3ea') + O(q, 424, 16, '#0b1020') for q in (230, 780))
    return f'<g transform="translate({x} 1150)' + (' translate(1010 0) scale(-1 1)' if flip else '') + f'">{b}</g>'
r = np.random.default_rng(23); s = [R(0, 0, W, H, NIGHT)] + [O(int(r.integers(0, W)), int(r.integers(20, 900)), int(r.integers(3, 7)), '#8fb4ff') for _ in range(38)]
for x, w, h, c in ((-20, 330, 560, '#152350'), (290, 300, 700, '#1b2d63'), (570, 380, 480, '#152350'), (930, 300, 640, '#1b2d63'), (1210, 420, 540, '#152350')):
    s.append(R(x, 1420 - h, w, h, c)); s += [R(x + 44 + i * 78, 1420 - h + 56 + j * 96, 40, 54, SUN if r.random() < .3 else '#2a3f80') for i in range((w - 60) // 78) for j in range(h // 96)]
s += [P('M800 690L330 1580H1270Z', SUN, 'opacity=".2"'), R(792, 640, 16, 780, '#33488f'), P('M720 690Q800 590 880 690Z', '#33488f'), O(800, 694, 46, '#ffeecb')]
s += [R(0, 1400, W, 130, '#5f6f9e'), R(0, 1526, W, 22, '#8c9bc6'), R(0, 1548, W, 340, '#232c4d')] + [R(60 + i * 330, 1790, 190, 20, '#ffeecb') for i in range(5)]
s += [car(-600, '#ffb81f', '#dd9408'), car(1190, '#ff5f3f', '#c92c12', True)]
s += [R(1118, 1240, 18, 300, '#c9d3ea'), P('M1080 1250V1170A47 47 0 0 1 1174 1170V1250Z', '#c9d3ea'), R(1098, 1168, 58, 34, NIGHT), T(1127, 1196, '0:15', 30, 700, MINT if 'MINT' in globals() else '#79d3bd', 'middle', sp=-1)]
z = 17; x0 = 800 - 16 * z; y0 = 1592 - 32 * z; s.append(f'<g transform="translate({x0} {y0}) scale({z})">{noun}</g>')
s += [P('M500 1572Q470 1572 456 1548L440 1556Q462 1604 506 1604H1094Q1138 1604 1160 1556L1144 1548Q1130 1572 1100 1572Z', '#ff9fb0')] + [O(q, 1632, 30, '#ffeecb') + O(q, 1632, 10, '#c92c12') for q in (590, 1010)]
s += [T(52, 226, 'specialist,', 230, 700, CREAM, sp=-10.6), T(52, 440, 'parallel parking.', 205, 700, SUN, sp=-9.4)]
s += [R(0, H - 118, W, 118, '#ffb81f'), T(56, H - 40, "@Sansfomo's card, out of the fishbowl", 58, 700, INK, sp=-1.9), sig(W - 56, H - 42, INK, 42)]
os.makedirs('/tmp/hi', exist_ok=True); shoot([(svg(''.join(s), W, H), W, H, '/tmp/hi/fishbowl-23.png')]); print('drawn')
