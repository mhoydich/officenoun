"""the crystal ball's been booked for service.   python3 ballout.py OUT.jpg"""
import os, sys
os.environ.setdefault('SHOTDIR', '/tmp/wk/notus/shot'); sys.path[:0] = ['/tmp/live/renderer']
import cv2
from punch import FACE, b64, noun, Shot, CA
W, H = 1200, 900
T = lambda x, y, z, t, fill='#13204d', w=700, an='start', fam='J', ex='': f'<text x="{x}" y="{y}" font-size="{z}" font-weight="{w}" fill="{fill}" text-anchor="{an}" font-family="{fam}" {ex}>{t}</text>'
o = f'<rect width="{W}" height="{H}" fill="#2a1f55"/><path d="M0 0h190q-30 420 40 900H0zM1200 0h-190q30 420 -40 900h230z" fill="#6a3fb0"/>' + ''.join(f'<path d="M{x} 0q-20 430 {d} 900" stroke="#4c2c88" stroke-width="12" fill="none"/>' for x, d in ((60, 40), (130, 50), (1070, -50), (1140, -40)))
o += ''.join(f'<path d="M{x} {y}l5 13 13 5 -13 5 -5 13 -5 -13 -13 -5 13 -5z" fill="#ffb81f"/>' for x, y in ((280, 90), (920, 120), (330, 330), (880, 380), (600, 60)))
s = 15; x0 = 600 - 16 * s; y0 = 156
o += f'<image x="{x0}" y="{y0}" width="{32*s}" height="{32*s}" href="{b64(noun(("teal", "crystalball", "square-red"), s))}" style="image-rendering:pixelated"/>'
o += '<path d="M150 640H1050L1110 900H90Z" fill="#c92c12"/><path d="M150 640H1050L1056 668H144Z" fill="#ff5f3f"/>' + ''.join(f'<circle cx="{x}" cy="676" r="13" fill="#ffb81f"/>' for x in range(160, 1060, 55))
o += '<g transform="translate(600 756) rotate(-2)"><rect x="-330" y="-62" width="660" height="150" rx="8" fill="#0b1533" opacity=".3" transform="translate(8 10)"/><rect x="-330" y="-62" width="660" height="150" rx="8" fill="#ffeecb"/>' + T(0, 4, 56, 'the future', '#13204d', 700, 'middle', ex='letter-spacing="-1.5"') + T(0, 60, 42, 'we don’t know either.', '#c92c12', 700, 'middle') + '</g>'
o += T(1160, 58, 34, '@officenoun', '#ffeecb', 700, 'end') + T(40, 878, 19, 'serial no. ' + CA, '#ffeecb', 500, fam="'IBM Plex Mono'")
with Shot() as h: cv2.imwrite(sys.argv[1], h.svg(W, H, '<defs>' + FACE + '</defs>' + o, 'ball', False)[..., :3], [1, 90])
