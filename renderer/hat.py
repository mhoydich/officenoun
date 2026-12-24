"""somebody's number, in the hat.   python3 hat.py NUMBER NAME OUT [seed]"""
import os, sys, random
os.environ.setdefault('SHOTDIR', '/tmp/wk/hat'); os.makedirs(os.environ['SHOTDIR'], exist_ok=True); sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/train']
import cv2, numpy as np
from punch import FACE, b64, noun, Shot, CA
num, name, out = sys.argv[1:4]; r = random.Random(sys.argv[4] if len(sys.argv) > 4 else name + num); W, H = 1200, 900
BG = r.choice([('#79d3bd', '#2f8f78'), ('#ff9fb0', '#d4506a'), ('#ffb81f', '#d98500'), ('#8fb4ff', '#33488f'), ('#b79bff', '#6b48c8')])
T = lambda x, y, z, t, fill='#13204d', w=700, an='start', fam='J', ex='': f'<text x="{x}" y="{y}" font-size="{z}" font-weight="{w}" fill="{fill}" text-anchor="{an}" font-family="{fam}" {ex}>{t}</text>'
him = lambda x, y, s, k: f'<ellipse cx="{x + 17 * s}" cy="{y + 32 * s}" rx="{12 * s}" ry="{1.7 * s}" fill="#0b1533" opacity=".3"/><image x="{x}" y="{y}" width="{32 * s}" height="{32 * s}" href="{b64(noun(k, s))}" style="image-rendering:pixelated"/>'
slip = lambda x, y, a, t, c, s=1.0, z=66: f'<g transform="translate({x} {y}) rotate({a}) scale({s})"><path d="M-86 -60H86V60H-86Z" fill="#0b1533" opacity=".22" transform="translate(5 8)"/><path d="M-86 -60H86V60H-86Z" fill="{c}"/><path d="M0 -60V60" stroke="#0b1533" stroke-opacity=".08" stroke-width="3"/>' + (T(0, 24, z, t, '#13204d', 700, 'middle') if t else '') + '</g>'
o = ['<defs>' + FACE + f'</defs><rect width="{W}" height="{H}" fill="{BG[0]}"/><rect y="660" width="{W}" height="240" fill="{BG[1]}"/>']; a = o.append
a('<ellipse cx="500" cy="784" rx="280" ry="34" fill="#0b1533" opacity=".3"/><ellipse cx="500" cy="452" rx="330" ry="78" fill="#0b1533"/><ellipse cx="500" cy="440" rx="330" ry="78" fill="#1c2560"/><ellipse cx="500" cy="440" rx="216" ry="50" fill="#0b1533"/>')
for i in range(9): a(slip(500 + r.randint(-150, 150), 424 + r.randint(-14, 16), r.randint(-60, 60), '', r.choice(['#ffeecb', '#fbf8f0', '#ffe08a', '#ffd9cc']), .62))
a(f'<g transform="translate(500 236) rotate({r.choice([-7, -5, 6, 8])})"><path d="M-190 -170H190V200H-190Z" fill="#0b1533" opacity=".25" transform="translate(9 14)"/><path d="M-190 -170H190V200H-190Z" fill="#fbf8f0"/><path d="M-190 14H190" stroke="#0b1533" stroke-opacity=".1" stroke-width="4"/>' + T(0, 66, 250 if len(num) < 3 else 190, num, '#ff5f3f', 700, 'middle', ex='letter-spacing="-8"') + T(0, 148, 40, name, '#13204d', 700, 'middle') + '</g>')
a('<path d="M170 440A330 78 0 0 0 830 440L830 452A330 78 0 0 1 170 452Z" fill="#33408f"/><path d="M284 482C286 600 292 700 300 772Q500 822 700 772C708 700 714 600 716 482Q500 548 284 482Z" fill="#1c2560"/><path d="M288 640Q500 700 712 640L707 706Q500 764 293 706Z" fill="#c92c12"/>')
a(him(840, 470, 10, (r.choice(['red', 'teal', 'computerblue', 'gold', 'purple', 'orange']), r.choice(['rabbit', 'wizardhat', 'crown', 'owl', 'cat', 'fox', 'panda']), r.choice(['square-red', 'square-black', 'square-blue', 'square-magenta']))))
a(T(1160, 60, 34, '@officenoun', '#13204d', 700, 'end') + T(40, 868, 20, 'serial no. ' + CA, '#ffeecb', 500, fam="'IBM Plex Mono'"))
with Shot() as h: im = h.svg(W, H, ''.join(o), 'hat', False)[..., :3]
cv2.imwrite(out, im, [1, 90]); print(out, os.path.getsize(out))
