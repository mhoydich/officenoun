"""the q4 expense report. somebody's put a word on every line.   python3 expenses.py OUT.jpg"""
import os, sys
os.environ.setdefault('SHOTDIR', '/tmp/wk/tree/shot'); sys.path[:0] = ['/tmp/live/renderer']
import cv2
from punch import FACE, b64, noun, Shot, CA
W, H = 1200, 1500; NAVY, CREAM, RED, SOFT = '#13204d', '#ffeecb', '#c92c12', '#6f7a9c'
T = lambda x, y, z, t, fill=NAVY, w=700, an='start', fam='J', ex='': f'<text x="{x}" y="{y}" font-size="{z}" font-weight="{w}" fill="{fill}" text-anchor="{an}" font-family="{fam}" {ex}>{t}</text>'
R = lambda x, y, w, h, c, r=0, ex='': f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{c}" {ex}/>'
MONO = "'IBM Plex Mono'"
o = R(0, 0, W, H, '#8fb4ff') + '<g transform="rotate(-1.2 600 750)">' + R(74, 62, 1060, 1390, '#0b1533', 4, 'opacity=".22"') + R(60, 46, 1060, 1390, '#fbf8f0', 4)
o += R(60, 46, 1060, 132, NAVY, 4) + T(104, 134, 66, 'expense report', CREAM, ex='letter-spacing="-2"') + T(1076, 118, 36, 'q4', '#ffb81f', 700, 'end') + T(1076, 152, 24, 'form 24-C', CREAM, 500, 'end')
o += T(104, 236, 25, 'what', SOFT, 500) + T(1076, 236, 25, 'how much', SOFT, 500, 'end')
rows = [('staples, one box', '4.12', 418), ('coffee, the good kind', '38.00', 506), ('coffee, the other kind', '6.50', 530), ('a chair. it only spins left', '89.00', 612), ('postage', '2.20', 226), ('a plant (sick leave)', '14.75', 480), ('batteries, for the quiet robot', '11.40', 688), ('miscellaneous', '0.00', 366)]; tot = sum(float(a) for _, a, _ in rows)
y = 256
tilt = [-3, 2, -1, 3, -2, 1, -3, 2]
for i, (a, b, x) in enumerate(rows):
    o += R(104, y, 972, 2, '#d5dbe9') + T(104, y + 62, 34, a, NAVY, 500, fam=MONO, ex='letter-spacing="-.5"') + T(1076, y + 62, 34, b, NAVY, 500, 'end', MONO)
    cx = min(104 + len(a) * 20 + 24, 742); o += f'<g transform="rotate({tilt[i]} {cx} {y + 56})">' + T(cx, y + 64, 43, 'christmas', RED, 700, ex='letter-spacing="-1"') + f'<path d="M{cx - 15} {y + 80}l8 -17 8 17" stroke="{RED}" stroke-width="4.5" fill="none"/></g>'; y += 92
o += R(104, y, 972, 5, NAVY) + T(104, y + 72, 46, 'total', NAVY) + T(1076, y + 72, 46, f'{tot:.2f}', NAVY, 700, 'end', MONO) + f'<g transform="rotate(-4 330 {y + 66})">' + T(262, y + 76, 58, 'christmas', RED, 700, ex='letter-spacing="-1.6"') + '</g>'
o += R(104, 1136, 972, 2, '#d5dbe9') + T(104, 1182, 25, 'reason for spending', SOFT, 500) + T(104, 1232, 38, 'it’s an office.', NAVY, 500, fam=MONO) + f'<g transform="rotate(2 520 1230)">' + T(470, 1234, 43, 'christmas', RED, 700, ex='letter-spacing="-1"') + '</g>'
o += T(104, 1318, 25, 'approved by', SOFT, 500) + R(104, 1392, 330, 3, NAVY) + T(118, 1382, 40, 'accounts', NAVY, 500, ex='font-style="italic"')
p = noun(('red', 'moose', 'square-black'), 7); o += R(800, 1412, 276, 8, NAVY) + f'<g transform="rotate(-9 640 1350)"><rect x="520" y="1300" width="246" height="92" rx="8" fill="none" stroke="#1c7a5c" stroke-width="7"/>' + T(643, 1342, 32, 'received', '#1c7a5c', 700, 'middle') + T(643, 1378, 28, 'dec 24', '#1c7a5c', 700, 'middle') + '</g>'
o += '</g>' + f'<image x="838" y="1182" width="224" height="224" href="{b64(p)}" style="image-rendering:pixelated"/>' + T(60, 1482, 19, 'serial no. ' + CA, NAVY, 500, fam=MONO) + T(1140, 1484, 32, '@officenoun', NAVY, 700, 'end')
with Shot() as h: cv2.imwrite(sys.argv[1], h.svg(W, H, '<defs>' + FACE + '</defs>' + o, 'exp', False)[..., :3], [1, 91])
