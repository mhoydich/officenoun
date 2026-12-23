"""employee of the night.   python3 plaque.py out.png handle "no. 12" "for telling us what to do with the money" "今晚最佳员工"  """
import sys
from badge import *
W, H = 1600, 2000
def scene(h, name, why, extra=''):
    WOOD, WD2, BR, BR2 = '#a4552f', '#7f3f21', '#f3c04d', '#c98f1e'
    s = [R(0, 0, W, H, '#33488f'), ''.join(R(x, 0, 6, H, '#2c4085') for x in range(80, W, 150))]
    s += [R(146, 104, 1340, 1820, '#22336f'), f'<rect x="120" y="70" width="1360" height="1830" rx="34" fill="{WOOD}"/><rect x="150" y="100" width="1300" height="1770" rx="22" fill="none" stroke="{WD2}" stroke-width="12"/>']
    s += [T(800, 262, 'employee', 176, 700, CREAM, 'middle', sp=-8), T(800, 414, 'of the night', 176, 700, CREAM, 'middle', sp=-8)]
    s += [R(330, 474, 940, 806, BR), R(346, 490, 908, 774, BR2), R(366, 510, 868, 734, MINT), f'<g transform="translate({800-16*22} {1244-32*22}) scale(22)" shape-rendering="crispEdges">{noun(h)}</g>']
    s += [f'<rect x="230" y="1330" width="1140" height="470" rx="16" fill="{BR}"/><rect x="250" y="1350" width="1100" height="430" rx="10" fill="none" stroke="{BR2}" stroke-width="6"/>'] + [O(x, y, 13, BR2) for x in (278, 1322) for y in (1378, 1752)]
    z = min(190, 980 / (len(name) * .5)); s += [T(800, 1512, name, z, 700, INK, 'middle', sp=-.046 * z)]
    ws = why.split(); m = min(range(1, len(ws)), key=lambda i: abs(len(' '.join(ws[:i])) - len(' '.join(ws[i:])))); L = [' '.join(ws[:m]), ' '.join(ws[m:])]; q = min(62, 1000 / max(map(len, L)) / .46)
    s += [T(800, 1596 + i * q * 1.08, l, q, 500, INK, 'middle', sp=-.03 * q) for i, l in enumerate(L)]
    if extra: s += [f'<text x="800" y="1752" font-family="Noto Sans CJK SC" font-weight="700" font-size="58" fill="{INK}" text-anchor="middle">{extra}</text>']
    return svg(''.join(s), W, H)
if __name__ == '__main__':
    out, *a = sys.argv[1:]; shoot([(scene(*a), W, H, '/tmp/pq.png')]); Image.open('/tmp/pq.png').convert('RGB').quantize(220, dither=0).save(out)
