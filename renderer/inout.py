"""the in and out board by the door, for somebody who's always in.   python3 inout.py NAME OUT [head] [seed]"""
import os, sys, random
os.environ.setdefault('SHOTDIR', '/tmp/wk/inout'); os.makedirs(os.environ['SHOTDIR'], exist_ok=True); sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/train']
import cv2, numpy as np
from punch import FACE, b64, noun, Shot, CA
name, out = sys.argv[1:3]; head = sys.argv[3] if len(sys.argv) > 3 else None; r = random.Random(sys.argv[4] if len(sys.argv) > 4 else name); W, H = 1200, 900
T = lambda x, y, z, t, fill='#13204d', w=700, an='start', fam='J', ex='': f'<text x="{x}" y="{y}" font-size="{z}" font-weight="{w}" fill="{fill}" text-anchor="{an}" font-family="{fam}" {ex}>{t}</text>'
him = lambda x, y, s, k: f'<ellipse cx="{x + 17 * s}" cy="{y + 32 * s}" rx="{12 * s}" ry="{1.7 * s}" fill="#0b1533" opacity=".3"/><image x="{x}" y="{y}" width="{32 * s}" height="{32 * s}" href="{b64(noun(k, s))}" style="image-rendering:pixelated"/>'
others = r.sample([('the kettle', 1), ('the night desk', 1), ('the good stapler', 0), ('the ladder', 0), ('lunch', 0), ('the plant', 1), ('the other plant', 0), ('monday', 0), ('the elevator', 1), ('the cat from 12', 0), ('the photocopier', 1), ('the cookies', 0)][:11], 4)
rows = others[:2] + [(name, 2)] + others[2:]
o = ['<defs>' + FACE + f'<linearGradient id="w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b9783f"/><stop offset="1" stop-color="#9a5f2e"/></linearGradient></defs><rect width="{W}" height="{H}" fill="#79d3bd"/><rect y="770" width="{W}" height="130" fill="#2f8f78"/><rect y="762" width="{W}" height="14" fill="#fbf8f0"/>']; a = o.append
a('<rect x="62" y="62" width="790" height="660" rx="16" fill="#0b1533" opacity=".25" transform="translate(12 16)"/><rect x="62" y="62" width="790" height="660" rx="16" fill="url(#w)"/>' + ''.join(f'<path d="M80 {90 + k * 47}q200 {r.randint(-9, 9)} 380 0t374 {r.randint(-5, 5)}" stroke="#7c4a22" stroke-opacity=".28" stroke-width="3" fill="none"/>' for k in range(14)))
a('<rect x="92" y="92" width="730" height="84" rx="8" fill="#13204d"/>' + T(118, 150, 46, 'who’s in', '#ffeecb') + T(612, 150, 38, 'in', '#79d3bd', an='middle') + T(740, 150, 38, 'out', '#ff9fb0', an='middle'))
for i, (n, s) in enumerate(rows):
    y = 196 + i * 102; me = s == 2; z = 46
    while len(n) * z * .52 > 400: z -= 2
    a(f'<rect x="92" y="{y}" width="430" height="84" rx="6" fill="{"#ffb81f" if me else "#fbf8f0"}"/><rect x="92" y="{y + 78}" width="430" height="6" fill="#0b1533" opacity=".16"/>' + T(118, y + 57, z, n))
    a(f'<rect x="550" y="{y + 26}" width="252" height="32" rx="16" fill="#5a3416"/><rect x="550" y="{y + 26}" width="252" height="9" rx="4" fill="#3c220d"/>')
    if me: a(''.join(f'<path d="M{690 + r.randint(0, 70)} {y + 34 + r.randint(0, 16)}h{r.randint(8, 26)}" stroke="#b98a5c" stroke-width="2" opacity=".5"/>' for _ in range(5)))
    x = 612 if s else 740; c = '#79d3bd' if s else '#ff5f3f'
    a(f'<rect x="{x - 47}" y="{y + 12}" width="94" height="60" rx="9" fill="#0b1533" opacity=".3" transform="translate(4 6)"/><rect x="{x - 47}" y="{y + 12}" width="94" height="60" rx="9" fill="{c}"/>' + ''.join(f'<path d="M{x - 14 + k * 14} {y + 26}v32" stroke="#0b1533" stroke-opacity=".28" stroke-width="5" stroke-linecap="round"/>' for k in range(3)))
    if me: a(f'<path d="M{x - 47 + 12} {y + 16}l20 0 -9 12zM{x + 20} {y + 68}l22 0 -4 -14z" fill="#e8d9b8"/>')          # the paint's coming off this one
a(him(866, 452, 10, (r.choice(['red', 'teal', 'computerblue', 'gold', 'purple']), head or r.choice(['mug', 'owl', 'fox', 'cat', 'bear']), r.choice(['square-red', 'square-black', 'square-blue']))))
a(T(1160, 60, 34, '@officenoun', '#13204d', 700, 'end') + T(62, 838, 44, 'yours never moves.', '#ffeecb') + T(62, 876, 19, 'serial no. ' + CA, '#ffeecb', 500, fam="'IBM Plex Mono'"))
with Shot() as h: im = h.svg(W, H, ''.join(o), 'inout', False)[..., :3]
cv2.imwrite(out, im, [1, 90]); print(out, os.path.getsize(out))
