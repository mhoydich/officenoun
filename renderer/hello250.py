"""250 hellos. one of them says hi.   python3 hello250.py OUT.png"""
import os, sys, random, glob
os.environ.setdefault('SHOTDIR', '/tmp/wk/notus/shot'); sys.path[:0] = ['/tmp/live/renderer']
import cv2
from punch import FACE, b64, noun, Shot
W, H = 1200, 1500; NAVY, DEEP, CREAM, SUN = '#13204d', '#0b1533', '#ffeecb', '#ffb81f'; HELLO = '0x1fda96405dd8ee22631abcf4f61282eae802012f'
T = lambda x, y, z, t, fill=NAVY, w=700, an='start', fam='J', ex='': f'<text x="{x}" y="{y}" font-size="{z}" font-weight="{w}" fill="{fill}" text-anchor="{an}" font-family="{fam}" {ex}>{t}</text>'
him = lambda x, y, s, k: f'<ellipse cx="{x + 17 * s}" cy="{y + 32 * s}" rx="{12 * s}" ry="{1.5 * s}" fill="#0b1533" opacity=".25"/><image x="{x}" y="{y}" width="{32 * s}" height="{32 * s}" href="{b64(noun(k, s))}" style="image-rendering:pixelated"/>'
def draw(cols=10, rows=25, odd=(6, 15)):
    r = random.Random(2019); C = ['#13204d', '#c92c12', '#33488f', '#1f7a5c', '#7a3fb0', '#13204d']; o = f'<rect width="{W}" height="{H}" fill="{SUN}"/>'
    o += T(52, 152, 150, '250 hello.', NAVY, 700, ex='letter-spacing="-6"') + T(56, 222, 40, 'one of them says hi.', NAVY, 700)
    x0, x1, y0, y1 = 56, 1144, 296, 1180; n = 0
    for j in range(rows):
        for i in range(cols):
            w = 'hi' if (i, j) == odd else 'hello'; x = x0 + (x1 - x0) / cols * i; y = y0 + (y1 - y0) / (rows - 1) * j; n += 1
            o += T(round(x, 1), round(y, 1), 33, w, C[r.randrange(len(C))], 700)
    assert n == 250
    o += f'<rect y="1228" width="{W}" height="272" fill="{NAVY}"/>' + him(48, 1196, 7, ('red', 'calculator', 'square-black'))
    o += T(300, 1290, 40, 'a coin from 2019 that says hello.', CREAM, 700) + T(300, 1342, 40, 'that’s the whole coin.', CREAM, 700) + T(300, 1396, 31, 'free on ethereum. officenoun.xyz/special', SUN, 700)
    o += T(300, 1438, 22, 'serial no. ' + HELLO, '#8fb4ff', 500, fam="'IBM Plex Mono'") + T(300, 1474, 25, 'it isn’t worth anything.', '#c9d4ff', 500) + T(1152, 1474, 32, '@officenoun', CREAM, 700, 'end')
    return o
if __name__ == '__main__':
    with Shot() as h: cv2.imwrite(sys.argv[1], h.svg(W, H, '<defs>' + FACE + '</defs>' + draw(), 'h250', False))
