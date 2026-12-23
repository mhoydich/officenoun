"""a blackboard, for somebody called einstein.   python3 emc.py out.png"""
import sys, random
from badge import *
W, H = 1600, 2000
im = lambda h, b, g, x, y, z: f'<image href="{N(h, "body-" + b, "none", "square-" + g)}" x="{x:.1f}" y="{y:.1f}" width="{32*z:.1f}" height="{32*z:.1f}" {PIX}/>'
def scene():
    random.seed(8); s = [R(0, 0, W, H, '#b79bff'), R(70, 80, 1460, 1130, '#8b4a1f'), R(108, 118, 1384, 1054, '#1c4a3c')]
    s += [f'<path d="M{random.randint(120, 1300)} {random.randint(140, 1100)}q{random.randint(60, 200)} {random.randint(-30, 30)} {random.randint(120, 260)} {random.randint(-20, 20)}" stroke="#2d6152" stroke-width="{random.randint(18, 46)}" fill="none" stroke-linecap="round" opacity=".55"/>' for _ in range(15)]
    s += ['<clipPath id="bd"><rect x="108" y="118" width="1384" height="1054"/></clipPath>']
    s += [T(176, 520, 'E = m2¢', 322, 700, CREAM, sp=-9)]
    s += [T(186, 760, 'E', 100, 700, SUN, sp=-4), T(330, 760, 'a nice evening', 92, 500, CREAM, sp=-3.4), T(186, 890, 'm', 100, 700, SUN, sp=-4), T(330, 890, 'the moon', 92, 500, CREAM, sp=-3.4), T(186, 1020, '2¢', 100, 700, SUN, sp=-4), T(330, 1020, 'two cents', 92, 500, CREAM, sp=-3.4)]
    s += [R(70, 1210, 1460, 34, '#6b3512'), R(210, 1190, 110, 20, CREAM), R(350, 1194, 70, 16, '#ff9fb0')]
    z = 20; s += [R(0, 1840, W, 160, '#33488f'), R(0, 1840, W, 14, '#8fb4ff'), im('brain', 'grayscale-1', 'black', 1190 - 16 * z, 1842 - 32 * z, z)]
    s += [T(70, 1440, 'we checked', 138, 700, INK, sp=-6), T(70, 1574, 'the math.', 138, 700, INK, sp=-6), f'<text x="74" y="1712" font-family="Noto Sans CJK SC" font-weight="900" font-size="92" fill="#c92c12">验算过了。</text>']
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(), W, H, '/tmp/em.png')]); Image.open('/tmp/em.png').convert('RGB').quantize(200, dither=0).save(sys.argv[1])
