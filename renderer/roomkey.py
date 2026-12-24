"""a room key from the motel, with somebody's name on it.   python3 roomkey.py spec.json out.png     {"name", "room", "sound", "book": [[time, line], ...], "noun"}"""
import json, os, sys
os.environ['SHOTDIR'] = '/tmp/wk/keys'; sys.path[:0] = ['/tmp/live/renderer']
import cv2, numpy as np
from punch import FACE, b64, noun, Shot
R3 = '/tmp/wk/streets3-fonts/node_modules/@fontsource/'; s = json.load(open(sys.argv[1])); W, H = 1200, 900
T = lambda x, y, z, t, fill, w=700, an='start', fam='J', ex='': f'<text x="{x}" y="{y}" font-size="{z}" font-weight="{w}" fill="{fill}" text-anchor="{an}" font-family="{fam}" {ex}>{t}</text>'
o = [FACE + f'<style>@font-face{{font-family:Hand;src:url(file://{R3}caveat/files/caveat-latin-700-normal.woff2);font-weight:700}}@font-face{{font-family:Neon;src:url(file:///tmp/wk/train/f/node_modules/@fontsource/lobster/files/lobster-latin-400-normal.woff2)}}</style>']; a = o.append
a('<defs><radialGradient id="g" cx=".72" cy=".1" r=".9"><stop offset="0" stop-color="#ff5fa0" stop-opacity=".55"/><stop offset=".5" stop-color="#7a2a7a" stop-opacity=".25"/><stop offset="1" stop-color="#0b1533" stop-opacity="0"/></radialGradient><filter id="n" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="9"/></filter><linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe3a0"/><stop offset=".5" stop-color="#d79b34"/><stop offset="1" stop-color="#8f5c14"/></linearGradient></defs><rect width="1200" height="900" fill="#0f1c3f"/>')
for i in range(7): a(f'<rect y="{250 + i * 96}" width="1200" height="94" fill="{["#5a2f22", "#623527"][i % 2]}"/>')
a('<rect y="244" width="1200" height="12" fill="#3a1c14"/><rect width="1200" height="900" fill="url(#g)"/>')
for f, c, w in (('url(#n)', '#ff4f97', 10), ('', '#ffd9ea', 1)): a(f'<text x="780" y="168" font-size="118" font-family="Neon" fill="{c}" stroke="{c}" stroke-width="{w}" text-anchor="middle" {"filter=" + chr(34) + f + chr(34) if f else ""}>vacancy</text>')
# the guest book
a('<g transform="translate(64 330) rotate(-4)"><rect x="8" y="14" width="560" height="480" rx="8" fill="#000" opacity=".4"/><rect width="560" height="480" rx="6" fill="#fbf5e4"/><path d="M96 0V480" stroke="#ff9fa8" stroke-width="3"/>' + T(118, 58, 34, 'guests', '#13204d') + ''.join(f'<path d="M0 {96 + i * 54}H560" stroke="#a9c3e6" stroke-width="2"/>' for i in range(8)))
for i, (t, l) in enumerate(s['book']): a(T(12, 138 + i * 54, 24, t, '#c92c12', 700, fam="'IBM Plex Mono'") + T(118, 140 + i * 54, 42, l, '#24408f', fam='Hand'))
a('</g>')
# the key and its tag
a('<g transform="translate(884 560) rotate(9)"><path d="M0 -262L190 0L0 262L-190 0Z" transform="translate(10 18)" fill="#000" opacity=".42" stroke="#000" stroke-width="30" stroke-linejoin="round"/><path d="M0 -262L190 0L0 262L-190 0Z" fill="#ff5f3f" stroke="#ff5f3f" stroke-width="34" stroke-linejoin="round"/><path d="M0 -246L176 0L0 246L-176 0Z" fill="none" stroke="#ffeecb" stroke-width="4" stroke-linejoin="round"/><circle cy="-226" r="15" fill="#2a1216"/><path d="M-60 -200L-10 -216" stroke="none"/>')
a(T(0, -118, 26, 'the motel', '#ffeecb', 700, 'middle') + T(0, 22, 150, s['room'], '#ffeecb', 700, 'middle') + T(0, 70, 34, s['sound'], '#13204d', 700, 'middle') + T(0, 120, 30, s['name'], '#ffeecb', 700, 'middle') + '</g>')
a('<g transform="translate(796 298) rotate(-168) scale(1 -1)"><g transform="translate(-8 12)" opacity=".4" fill="#000"><circle cx="0" cy="0" r="62"/><rect x="50" y="-13" width="196" height="26"/><rect x="190" y="8" width="20" height="38"/><rect x="222" y="8" width="20" height="28"/></g><circle r="62" fill="url(#b)"/><circle r="26" fill="#5a2f22"/><rect x="50" y="-13" width="196" height="26" rx="4" fill="url(#b)"/><rect x="190" y="8" width="20" height="38" rx="3" fill="url(#b)"/><rect x="222" y="8" width="20" height="28" rx="3" fill="url(#b)"/></g><circle cx="872" cy="316" r="54" fill="none" stroke="#c9ced8" stroke-width="9"/>')
a(f'<ellipse cx="640" cy="868" rx="92" ry="11" fill="#000" opacity=".45"/><image x="494" y="582" width="292" height="292" href="{b64(noun(tuple(s["noun"]), 10))}" style="image-rendering:pixelated"/>' + T(1176, 872, 28, '@officenoun', '#ffeecb', 700, 'end'))
with Shot() as h: im = h.svg(W, H, ''.join(o), 'key', False)[..., :3].astype(np.float32)
im += np.random.default_rng(2).normal(0, 3, im.shape[:2])[..., None]; cv2.imwrite(sys.argv[2], np.clip(im, 0, 255).astype(np.uint8)); print(sys.argv[2], os.path.getsize(sys.argv[2]))
