"""the holiday special, new menu: a hundred team moo join the tray. ninety-nine in the pasture, one over the moon.   python3 moo.py out.png"""
import sys, math
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/penny']
from special import *
COW = ('cow', 'purple', 'yellow-orange-multi')
cow = lambda x, y, z, e='': f'<image href="{N("cow", "body-magenta", "none", "square-yellow-orange-multi")}" x="{x:.1f}" y="{y:.1f}" width="{32*z:.1f}" height="{32*z:.1f}" {PIX} {e}/>'
def scene():
    s = [R(0, 0, W, H, RED)]
    s += [T(60, 214, 'now with a', 236, 700, CREAM, sp=-11), T(60, 428, 'hundred cows.', 236, 700, SUN, sp=-11)]
    x, y, w, h = 60, 520, 1480, 1130
    s += [rr(x + 18, y + 26, w, h, 96, '#8a1c0a'), rr(x, y, w, h, 96, FOIL), rr(x + 16, y + 16, w - 32, h - 32, 82, RIM), rr(x + 26, y + 26, w - 52, h - 52, 74, FOIL)]
    s += [''.join(f'<path d="M{x+150+i*42} {y+7}v9M{x+150+i*42} {y+h-16}v9" stroke="{DEEP}" stroke-width="4"/>' for i in range(29))]
    s += [well(124, 586, 520, 470, '#ff9fb0'), well(706, 586, 420, 470, '#0b1533'), well(1188, 586, 288, 470, '#ffeecb'), well(124, 1118, 1352, 466, '#79d3bd')]
    z = 13; s += [im('fax-machine', 'computerblue', 'red', 384 - 16 * z, 1050 - 32 * z, z)]
    s += [O(740 + (i * 173) % 350, 630 + (i * 97) % 240, 4 if i % 3 else 6, '#ffeecb') for i in range(12)]
    z = 8.4; s += [im('moon', 'gold', 'black', 916 - 16 * z, 1050 - 32 * z, z)]
    s += [f'<g transform="translate(958 700) rotate(-14)">{cow(-16 * 4.2, -20 * 4.2, 4.2)}</g>']                                      # the hundredth
    s += [''.join(O(820 + i * 21, 742 - math.sin((i + .4) / 6.2 * math.pi * .55) * 40, 4, '#8fb4ff') for i in range(5))]
    s += [penny(1332, 708, 100, 'brain', 'ONE CENT', 'OFFICE NOUN', '2026', -10, shadow=False), penny(1332, 934, 100, 'queencrown', 'ONE CENT', 'NOUNS MONEY', '2026', 9, shadow=False)]
    n = 0; z = 2.9; cols = 20                                                                                                       # ninety-nine in the pasture
    for r in range(5):
        for c in range(cols):
            if n == 99: break
            px = 144 + c * 63.4 + (r % 2) * 14; py = 1576 - (4 - r) * 86 - 32 * z + 4
            s += [cow(px, py, z)]; n += 1
    assert n == 99, n
    s += [T(60, 1756, 'one office noun. one team moon. two cents.', 74, 700, CREAM, sp=-3), T(60, 1846, 'and a hundred team moo. one of them got out.', 66, 700, SUN, sp=-2.6)]
    s += [T(60, 1946, 'free, one each: officenoun.xyz/special', 54, 500, CREAM, sp=-1.6)]
    s += [f'<text x="1540" y="1946" text-anchor="end" font-family="Jost" font-size="54" font-weight="700" fill="{SUN}" letter-spacing="-1.6">@officenoun</text>']
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(), W, H, '/tmp/moo.png')]); Image.open('/tmp/moo.png').convert('RGB').quantize(255, dither=0).save(sys.argv[1])
