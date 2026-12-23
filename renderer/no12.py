"""the menu board: a dish named after a regular.   python3 no12.py out.png"""
import sys
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/penny']
from badge import *
from coin import penny
W, H = 1600, 2000
im = lambda h, b, g, x, y, z: f'<image href="{N(h, "body-" + b, "none", "square-" + g)}" x="{x:.1f}" y="{y:.1f}" width="{32*z:.1f}" height="{32*z:.1f}" {PIX}/>'
CJK = lambda x, y, s, z, c, a='start': f'<text x="{x}" y="{y}" font-family="Noto Sans CJK SC" font-weight="900" font-size="{z}" fill="{c}" text-anchor="{a}">{s}</text>'
def bulbs(x, y, w, h, n=17, m=20):
    P = [(x + w * i / n, y) for i in range(n + 1)] + [(x + w * i / n, y + h) for i in range(n + 1)] + [(x, y + h * i / m) for i in range(1, m)] + [(x + w, y + h * i / m) for i in range(1, m)]
    return ''.join(O(round(a, 1), round(b, 1), 15, SUN if (i % 2) else CREAM) for i, (a, b) in enumerate(P))
def scene():
    s = [R(0, 0, W, H, '#ff5f3f'), R(70, 70, 1460, 1860, '#0b1533'), bulbs(112, 112, 1376, 1776), R(154, 154, 1292, 1692, INK)]
    s += [T(214, 262, "today's special", 82, 500, CREAM, sp=-2.6), T(1386, 262, 'dec 22', 82, 500, '#8fb4ff', 'end', sp=-2.6), R(214, 296, 1172, 8, '#8fb4ff')]
    s += [T(204, 560, 'the no. 12', 278, 700, SUN, sp=-13.6), CJK(212, 742, '十二号套餐', 148, CREAM)]
    z = 9.6
    for i, (pic, a) in enumerate(((im('fax-machine', 'computerblue', 'red', 214 + 160 - 16 * z, 1190 - 32 * z, z), 'one office noun'), (im('moon', 'gold', 'black', 214 + 160 - 16 * z, 1190 - 32 * z, z), 'one team moon'))):
        s += [f'<g transform="translate(0 {i*316})">', R(214, 868, 320, 322, ['#79d3bd', '#33488f'][i]), pic, T(580, 1066, a, 104, 700, CREAM, sp=-4.6), '</g>']
    s = s[:-0 or None]
    s += [R(214, 1500, 320, 270, CREAM), penny(300, 1635, 74, 'brain', 'ONE', 'CENT', '', -10, shadow=False), penny(448, 1635, 74, 'queencrown', 'ONE', 'CENT', '', 9, shadow=False), T(580, 1672, 'two cents', 104, 700, CREAM, sp=-4.6)]
    s += [T(1386, 1756, 'free', 84, 700, '#ff5f3f', 'end', sp=-3)]
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(), W, H, '/tmp/n12.png')]); Image.open('/tmp/n12.png').convert('RGB').quantize(255, dither=0).save(sys.argv[1])
