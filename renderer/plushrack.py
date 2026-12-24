"""the rack by the register.   python3 plushrack.py OUT.jpg"""
import os, sys
os.environ.setdefault('SHOTDIR', '/tmp/wk/notus/shot'); sys.path[:0] = ['/tmp/live/renderer']
import cv2, numpy as np
from punch import FACE, b64, noun, Shot, CA
W, H = 1200, 900; NAVY, DEEP, CREAM, SUN, CORAL, MINT, RED = '#13204d', '#0b1533', '#ffeecb', '#ffb81f', '#ff5f3f', '#79d3bd', '#c92c12'
T = lambda x, y, z, t, fill=NAVY, w=700, an='start', fam='J', ex='': f'<text x="{x}" y="{y}" font-size="{z}" font-weight="{w}" fill="{fill}" text-anchor="{an}" font-family="{fam}" {ex}>{t}</text>'
R = lambda x, y, w, h, c, r=0, ex='': f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{c}" {ex}/>'
o = R(0, 0, W, H, '#ffd9b0') + ''.join(R(i * 100, 720 + j * 60, 100, 60, ['#fbf8f0', '#e9c9a4'][(i + j) % 2]) for i in range(12) for j in range(3)) + ''.join(R(i * 60, 0, 30, 62, '#33488f') + R(i * 60 + 30, 0, 30, 62, CREAM) for i in range(20)) + R(0, 60, W, 6, NAVY)
o += T(48, 188, 110, 'the rack.', NAVY, ex='letter-spacing="-5"') + T(52, 246, 40, 'one so far. he’s a sample.', RED, 700)
# the spinner
o += '<ellipse cx="800" cy="822" rx="190" ry="30" fill="#0b1533" opacity=".22"/>' + R(788, 170, 24, 640, '#5b6684', 10) + R(660, 800, 280, 26, '#3f4966', 13) + '<circle cx="800" cy="164" r="26" fill="#5b6684"/>'
o += ''.join(R(560, y, 480, 14, '#7c88a8', 7) + ''.join(f'<path d="M{x} {y + 10}v26q0 16 16 16" stroke="#7c88a8" stroke-width="8" fill="none" stroke-linecap="round"/>' for x in (590, 740, 890, 1010) if not (y == 250 and x == 740)) for y in (250, 480))
# the plush one: whole, with a loop and a tag
s = 6; x, y = 724 - 32, 292; p = noun(('teal', 'panda', 'square-red'), s)
a = np.asarray(p)[..., 3] if np.asarray(p).shape[-1] == 4 else np.ones(np.asarray(p).shape[:2], np.uint8) * 255
c, _ = cv2.findContours((cv2.dilate(a, np.ones((13, 13), np.uint8)) > 0).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
d = ''.join('M' + 'L'.join(f'{int(q[0][0]) + x} {int(q[0][1]) + y}' for q in k[::2]) + 'Z' for k in c)
o += f'<path d="M800 {y + 6}q-16 -48 0 -34q16 -14 0 34" stroke="{NAVY}" stroke-width="5" fill="none"/>' + f'<path d="{d}" fill="#fbf8f0" stroke="#fbf8f0" stroke-width="10" stroke-linejoin="round"/><path d="{d}" fill="none" stroke="#b9a37c" stroke-width="3" stroke-dasharray="9 8"/>' + f'<image x="{x}" y="{y}" width="{32 * s}" height="{32 * s}" href="{b64(p)}" style="image-rendering:pixelated"/>'
o += '<path d="M834 432l40 20" stroke="#13204d" stroke-width="3"/><g transform="translate(880 448) rotate(12)">' + R(-6, -16, 104, 54, SUN, 8) + '<circle cx="6" cy="10" r="5" fill="#13204d"/>' + T(54, 20, 25, 'sample', NAVY, 700, 'middle') + '</g>'
# the counter
o += R(0, 520, 520, 230, '#8a5a34') + R(0, 500, 546, 30, '#a97448', 6) + R(70, 360, 220, 142, '#e6e9f0', 12) + R(92, 380, 176, 54, '#1c7a5c', 6) + T(180, 420, 38, '0.00', '#a8f0c6', 700, 'middle') + ''.join(R(96 + i * 44, 446 + j * 24, 34, 17, '#9aa4b8', 4) for i in range(4) for j in range(2)) + R(330, 446, 120, 56, CORAL, 8) + T(390, 484, 28, 'gum', CREAM, 700, 'middle')
o += T(48, 640, 40, 'nothing’s on order yet.', CREAM, 700) + T(48, 690, 34, 'the spot’s very clean, though.', CREAM, 500) + T(1160, 876, 34, '@officenoun', NAVY, 700, 'end') + T(40, 876, 19, 'serial no. ' + CA, NAVY, 500, fam="'IBM Plex Mono'")
with Shot() as h: cv2.imwrite(sys.argv[1], h.svg(W, H, '<defs>' + FACE + '</defs>' + o, 'rack', False)[..., :3], [1, 90])
