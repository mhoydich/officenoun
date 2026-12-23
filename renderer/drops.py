"""a day of the drip: 288 drops, 24 hours by 12.   python3 drops.py out.png HH:MM(first) HH:MM(now)"""
import sys
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/penny']
from special import *
from badge import sig
W, H = 1600, 2000
m = lambda t: int(t[:2]) * 60 + int(t[3:])
def drop(x, y, s, fill, line=None):
    return f'<path transform="translate({x:.1f} {y:.1f}) scale({s})" d="M0 -22C10 -8 15 0 15 8A15 15 0 0 1 -15 8C-15 0 -10 -8 0 -22Z" fill="{fill}"' + (f' stroke="{line}" stroke-width="2.6"' if line else '') + '/>'
def scene(a, b):
    s = [R(0, 0, W, H, SUN), T(56, 236, 'a day of drips.', 232, 700, INK, sp=-11), T(64, 330, 'one every five minutes. 4.7 cents each.', 66, 700, INK, sp=-2.4)]
    x0, y0, dx, dy = 246, 440, 117, 53.5; n = 0
    for h in range(24):
        y = y0 + h * dy; lab = ('midnight' if h == 0 else 'noon' if h == 12 else f'{h % 12} {"am" if h < 12 else "pm"}')
        s += [T(180, y + 15, lab, 36, 700 if h % 6 == 0 else 500, INK, 'end', sp=-.6)]
        for k in range(12):
            t = h * 60 + k * 5; hit = m(a) - 4 <= t <= m(b)
            n += hit; s += [drop(x0 + k * dx, y, 1.12, '#33488f' if hit else '#ffd67a')]
    s += [R(0, 1748, W, 252, INK), T(60, 1858, '288 drops. $13.59 a day.', 96, 700, CREAM, sp=-3.6), T(60, 1946, f'the blue ones have gone in: {n} so far.', 52, 500, CREAM, sp=-1.4), sig(1540, 1946, SUN, 50)]
    return svg(''.join(s), W, H), n
if __name__ == '__main__':
    q, n = scene(sys.argv[2], sys.argv[3]); shoot([(q, W, H, '/tmp/dr.png')]); Image.open('/tmp/dr.png').convert('RGB').quantize(128, dither=0).save(sys.argv[1]); print(n)
