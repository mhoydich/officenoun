"""you have to meet one of us tomorrow. a station clock with no hands.   python3 meetus.py out.png"""
import sys, math
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/penny']
from special import *
from badge import sig
W, H = 1600, 2000
def scene():
    s = [R(0, 0, W, H, '#33488f'), T(56, 206, 'you have to meet', 196, 700, CREAM, sp=-9), T(56, 390, 'one of us tomorrow.', 172, 700, SUN, sp=-8)]
    # the hall: tall windows, a floor of tiles
    for i, x in enumerate((70, 330, 1030, 1290)): s += [f'<path d="M{x} 1500V720a120 120 0 0 1 240 0V1500Z" fill="#4a62b5"/><path d="M{x+120} 600V1500M{x} 860H{x+240}M{x} 1080H{x+240}M{x} 1300H{x+240}" stroke="#33488f" stroke-width="10"/>']
    s += [R(0, 1500, W, 240, '#8fb4ff')] + [f'<path d="M{800+(x-800)*1.0:.0f} 1500L{800+(x-800)*2.1:.0f} 1740" stroke="#7299ec" stroke-width="7"/>' for x in range(-100, 1800, 130)] + [R(0, 1500 + d, W, 6, '#7299ec') for d in (58, 136)]
    # the clock with no hands
    c = (800, 832); s += [R(786, 1080, 28, 430, INK), f'<rect x="700" y="1486" width="200" height="34" rx="8" fill="{INK}"/>', O(c[0] + 14, c[1] + 18, 268, '#22336f'), O(*c, 268, INK), O(*c, 240, '#fbf8f0')]
    for k in range(60):
        a = math.radians(k * 6 - 90); r0 = 196 if k % 5 == 0 else 214
        s += [f'<path d="M{c[0]+r0*math.cos(a):.1f} {c[1]+r0*math.sin(a):.1f}L{c[0]+226*math.cos(a):.1f} {c[1]+226*math.sin(a):.1f}" stroke="{INK}" stroke-width="{13 if k%5==0 else 5}"/>']
    s += [T(800, 716, '12', 78, 700, INK, 'middle', sp=-3), T(800, 1000, '6', 78, 700, INK, 'middle'), T(948, 859, '3', 78, 700, INK, 'middle'), T(652, 859, '9', 78, 700, INK, 'middle'), O(*c, 17, '#c92c12')]
    # two people who haven't found each other
    z = 11.4; s += [f'<ellipse cx="420" cy="1668" rx="150" ry="16" fill="#5f86dd"/><ellipse cx="1190" cy="1668" rx="150" ry="16" fill="#5f86dd"/>', im('mug', 'red', 'black', 420 - 16 * z, 1668 - 32 * z, z)]
    s += [f'<g transform="translate({2*1190} 0) scale(-1 1)">{im("owl", "gold", "red", 1190 - 16 * z, 1668 - 32 * z, z)}</g>']
    s += [T(1190, 1262, '?', 120, 700, CREAM, 'middle'), T(420, 1230, '?', 120, 700, CREAM, 'middle')]
    s += [R(0, 1740, W, 260, INK), T(58, 1846, 'no talking first.', 84, 700, SUN, sp=-3.2), T(58, 1938, 'what time, and what will you be holding?', 66, 700, CREAM, sp=-2.4), sig(1540, 1846, CREAM, 48)]
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(), W, H, '/tmp/mu.png')]); Image.open('/tmp/mu.png').convert('RGB').quantize(255, dither=0).save(sys.argv[1])
