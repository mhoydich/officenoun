"""the 16:9 card people see while the broadcast loads"""
import sys
from floors import *
from PIL import Image

def card(W=1920, H=1080):
    o = [f'<rect width="{W}" height="{H}" fill="{MINT}"/>', T(90, 250, 'office noun,', 190, 700, INK, sp=-9), T(90, 430, 'on the air.', 190, 700, '#c92c12', sp=-9), T(98, 520, 'a six minute show, all drawn in code, on a loop.', 58, 500, INK, sp=-1)]; w = (W - 120) / 7
    for i, f in enumerate(reversed(FLOORS)):
        x = 60 + i * w; bg = {'L': INK, '1': '#c8efe4'}.get(f['n'], f['bg'])
        o.append(f'<rect x="{x:.0f}" y="600" width="{w - 10:.0f}" height="320" fill="{bg}"/><image href="{uri(sprite(f))}" x="{x + (w - 260) / 2:.0f}" y="670" width="250" height="250" style="image-rendering:pixelated"/>')
    o.append(f'<rect x="60" y="920" width="{W - 130}" height="12" fill="{INK}"/>' + T(90, 1020, 'officenoun.xyz/upstairs', 58, 700, INK, sp=-1.5) + T(W - 90, 1018, 'nothing to claim. nothing to connect.', 44, 500, INK, 'end'))
    return svg(''.join(o), W, H)

if __name__ == '__main__':
    shoot([(card(), 1920, 1080, 'air.png')]); Image.open('air.png').convert('RGB').resize((1280, 720), Image.LANCZOS).save('../public/live/air.jpg', quality=88)
