"""a corridor with our name on every door, and a note on the one that isn't ours.   python3 notus.py OUT.png"""
import os, sys
os.environ.setdefault('SHOTDIR', '/tmp/wk/notus/shot'); os.makedirs(os.environ['SHOTDIR'], exist_ok=True); sys.path[:0] = ['/tmp/live/renderer']
import cv2
from punch import FACE, b64, noun, Shot, CA
W, H = 1200, 1500; NAVY, DEEP, CREAM, SUN, CORAL, MINT = '#13204d', '#0b1533', '#ffeecb', '#ffb81f', '#ff5f3f', '#79d3bd'
T = lambda x, y, z, t, fill=NAVY, w=700, an='start', fam='J', ex='': f'<text x="{x}" y="{y}" font-size="{z}" font-weight="{w}" fill="{fill}" text-anchor="{an}" font-family="{fam}" {ex}>{t}</text>'
R = lambda x, y, w, h, c, r=0, ex='': f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{c}" {ex}/>'
him = lambda x, y, s, k: f'<ellipse cx="{x + 17 * s}" cy="{y + 32 * s}" rx="{12 * s}" ry="{1.5 * s}" fill="#0b1533" opacity=".3"/><image x="{x}" y="{y}" width="{32 * s}" height="{32 * s}" href="{b64(noun(k, s))}" style="image-rendering:pixelated"/>'
FL = 1130
def door(x, c, top, sub, ours=True):
    o = R(x - 14, 556, 268, FL - 556, '#c98d1c', 4) + R(x, 570, 240, FL - 570, c, 2) + R(x + 24, 600, 192, 150, '#fff6df' if ours else '#2a3263', 4)
    if ours: o += R(x + 24, 600, 192, 150, SUN, 4, 'opacity=".55"') + f'<path d="M{x - 14} {FL}h268l60 90h-388Z" fill="#ffd36b" opacity=".5"/>'
    o += R(x + 24, 784, 192, 78, '#fbf8f0', 4) + T(x + 120, 818, 25, top, NAVY, 700, 'middle') + T(x + 120, 849, 21, sub, '#4a5488', 500, 'middle') + f'<circle cx="{x + 212}" cy="905" r="10" fill="#ffb81f"/>'
    return o
def draw():
    o = R(0, 0, W, H, CREAM) + R(0, 480, W, FL - 480, '#e8cf9d') + R(0, FL, W, 120, '#b9804a') + R(0, FL, W, 8, '#8a5a34')
    o += T(56, 160, 132, 'that telegram', NAVY, 700, ex='letter-spacing="-5"') + T(56, 296, 132, 'isn’t us.', CORAL, 700, ex='letter-spacing="-5"') + T(60, 378, 40, 'it has our name on the door and our picture in the window.', NAVY, 500) + T(60, 430, 40, 'about 220 people are in there. we don’t know whose it is.', NAVY, 500)
    o += door(56, '#ff5f3f', 'officenoun.xyz', 'the site') + door(340, '#79d3bd', '@officenoun', 'on x') + door(624, '#8fb4ff', 'the discord', 'link on the site') + door(908, '#6a7296', 'office noun', 'on telegram', False)
    o += '<g transform="rotate(-5 1028 960)">' + R(934, 884, 190, 176, '#fff176') + R(988, 872, 84, 24, '#e1d7d5', 0, 'opacity=".9"') + T(1029, 966, 54, 'not', NAVY, 700, 'middle') + T(1029, 1024, 54, 'ours', NAVY, 700, 'middle') + '</g>'
    o += him(600, 966, 7, ('red', 'calculator', 'square-black'))
    o += R(0, 1250, W, 250, NAVY) + T(56, 1318, 44, 'the three with the lights on are ours.', CREAM, 700) + T(56, 1366, 32, 'nobody from the office messages you first or asks for secret words.', '#c9d4ff', 500)
    o += T(56, 1424, 26, 'our coin’s only address: ' + CA, SUN, 500, fam="'IBM Plex Mono'") + T(56, 1470, 27, 'a memecoin. it promises nothing.', '#c9d4ff', 500) + T(1144, 1470, 34, '@officenoun', CREAM, 700, 'end')
    return o
if __name__ == '__main__':
    with Shot() as h: cv2.imwrite(sys.argv[1], h.svg(W, H, '<defs>' + FACE + '</defs>' + draw(), 'notus', False))
