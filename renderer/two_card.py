"""the tell-two card and poster: every row has twice as many people and is half as tall, so it never runs out of wall"""
import sys
from floors import *
from two import noun
from PIL import Image
import numpy as np
PALC = [CREAM, CORAL, MINT, PINK, '#8fb4ff', '#c9a7ff', SUN, CREAM]
pic = lambda j: uri(Image.fromarray(noun(j)[:, :, [2, 1, 0, 3]]))

def wall(x0, y0, w, h, rows):
    """rows of 1, 2, 4, 8 ... each half the height of the last"""
    o = []; y = y0; q = h / (2 - 2 ** (1 - rows)); n = 0
    for r in range(rows):
        rh = q / 2 ** r; cw = w / 2 ** r; s = rh * .94; o.append(f'<rect x="{x0}" y="{y:.2f}" width="{w}" height="{rh + .6:.2f}" fill="{PALC[r]}"/>')
        for i in range(2 ** r): o.append(f'<image href="{pic(n)}" x="{x0 + cw * (i + .5) - s / 2:.2f}" y="{y + rh - s:.2f}" width="{s:.2f}" height="{s:.2f}" style="image-rendering:pixelated"/>'); n += 1
        y += rh
    return ''.join(o)

def card(W=2400, H=1260): return svg(f'<rect width="{W}" height="{H}" fill="{SUN}"/>' + T(90, 330, 'tell two', 270, 700, INK, sp=-13) + T(90, 560, 'people.', 270, 700, INK, sp=-13) + T(100, 760, 'you get a noun.', 78, 500, INK, sp=-1.5) + T(100, 856, 'they each get a noun.', 78, 500, INK, sp=-1.5) + T(100, 952, 'then they tell two.', 78, 500, INK, sp=-1.5) + T(98, 1160, 'officenoun.xyz/two', 92, 700, '#c92c12', sp=-3) + f'<rect x="1180" width="1220" height="{H}" fill="{INK}"/>' + wall(1196, 0, 1204, H, 7), W, H)
def poster(W=1600, H=2000): return svg(f'<rect width="{W}" height="{H}" fill="{SUN}"/>' + T(60, 250, 'tell two people.', 222, 700, INK, sp=-11) + f'<rect x="60" y="330" width="{W - 120}" height="1330" fill="{INK}"/>' + wall(72, 342, W - 144, 1306, 7) + T(62, 1786, 'round thirty is a billion.', 104, 700, '#c92c12', sp=-4) + T(64, 1904, 'officenoun.xyz/two', 84, 700, INK, sp=-3), W, H)

if __name__ == '__main__':
    out = sys.argv[1]; shoot([(card(), 2400, 1260, 'two/card.png'), (poster(), 1600, 2000, 'two/poster.png')])
    Image.open('two/card.png').convert('RGB').resize((1200, 630), Image.LANCZOS).save(out + '/card.jpg', quality=86); Image.open('two/poster.png').convert('RGB').quantize(96, dither=0).save(out + '/wall.png')
