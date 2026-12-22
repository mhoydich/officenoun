"""the preview card for the /upstairs page"""
import sys
from floors import *
from PIL import Image

def card(W=2400, H=1260):
    o = [f'<rect width="{W}" height="{H}" fill="{SUN}"/>', T(96, 250, 'you came in for the coin.', 196, 700, INK, sp=-9), T(100, 450, 'everything else is upstairs.', 170, 700, '#c92c12', sp=-7)]; w = (W - 160) / 7
    for i, f in enumerate(reversed(FLOORS)):
        x = 80 + i * w; bg = {'L': INK, '5': '#fff3d6', '2': '#ffd994'}.get(f['n'], f['bg'])
        o.append(f'<rect x="{x:.0f}" y="560" width="{w - 14:.0f}" height="600" fill="{bg}"/>' + T(x + 26, 660, f['n'], 92, 700, CREAM if f['n'] in 'L4' else INK) + f'<image href="{uri(sprite(f))}" x="{x + (w - 14 - 300) / 2:.0f}" y="860" width="300" height="300" style="image-rendering:pixelated"/>')
    o.append(f'<rect x="80" y="1160" width="{W - 174}" height="16" fill="{INK}"/>')
    return svg(''.join(o), W, H)

if __name__ == '__main__':
    shoot([(card(), 2400, 1260, 'card.png')]); Image.open('card.png').convert('RGB').resize((1200, 630), Image.LANCZOS).save(sys.argv[1], quality=86)
