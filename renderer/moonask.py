"""the closest moon of the year, and a blank to fill in.   python3 moonask.py out.png"""
import sys, random
from badge import *
def scene(W=1600, H=2000):
    r = random.Random(23); hz = 1420; s = [R(0, 0, W, H, '#13204d'), R(0, 760, W, 330, '#33488f'), R(0, 1090, W, 200, '#8a5fa8'), R(0, 1250, W, 170, '#ff9fb0'), R(0, 1370, W, 50, '#ffc27a')]
    s += [O(x, y, q, CREAM) for x, y, q in ((r.randint(20, W - 20), r.randint(500, 900), r.choice([2.6, 3.4, 4.4])) for _ in range(40)) if not (330 < x < 1270 and y > 560)]
    mx, my, mr = 800, 1010, 410; s.append(O(mx, my, mr, '#ffeecb') + ''.join(O(mx + a, my + b, c, '#ecd6a4') for a, b, c in ((-190, -140, 78), (120, -230, 48), (210, 30, 104), (-60, 110, 62), (-260, 120, 40), (20, -60, 30), (90, 240, 54), (-130, 290, 34), (300, -140, 30))))
    s.append(R(0, hz, W, 330, '#1b2b66') + ''.join(R(mx - w / 2 + d, hz + 14 + i * 34, w, 13, '#ffeecb') for i, (w, d) in enumerate(((620, 0), (520, 26), (560, -30), (400, 14), (430, -22), (290, 10), (300, -8), (170, 4), (120, 0)))))
    s.append(f'<path d="M0 1700C420 1640 1100 1650 1600 1720V{H}H0Z" fill="#e9c68a"/>')
    z = 11; S = 32 * z; s.append(f'<image href="{N("wave", "body-orange", "none", "square-black")}" x="110" y="{1792-S}" width="{S}" height="{S}" {PIX}/>')
    s.append(T(56, 196, 'closest moon', 214, 700, CREAM, sp=-11) + T(56, 388, 'of the year.', 214, 700, CREAM, sp=-11))
    bx, by, bw, bh = 520, 1486, 1020, 270; s.append(f'<path d="M{bx} {by}H{bx+bw}V{by+bh}H{bx+110}L{bx-34} {by+bh+30}L{bx} {by+bh-60}Z" fill="{INK}"/><path d="M{bx+13} {by+13}H{bx+bw-13}V{by+bh-13}H{bx+100}L{bx+4} {by+bh+4}L{bx+13} {by+bh-70}Z" fill="#fff"/>')
    s.append(T(bx + 48, by + 108, "in 2027 i'm going to", 86, 700, INK, sp=-3) + R(bx + 48, by + 206, bw - 120, 9, INK))
    s.append(T(56, 1930, 'officenoun.xyz/moon', 78, 700, INK, sp=-2.2))
    return svg(''.join(s), W, H), W, H
if __name__ == '__main__':
    a, W, H = scene(); shoot([(a, W, H, '/tmp/mq.png')]); Image.open('/tmp/mq.png').convert('RGB').quantize(200, dither=0).save(sys.argv[1])
