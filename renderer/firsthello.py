"""the first hello out of the tap: one lit window at 3:35 in the morning.   python3 firsthello.py OUT"""
import os, sys, random
os.environ.setdefault('SHOTDIR', '/tmp/wk/firsthello'); os.makedirs(os.environ['SHOTDIR'], exist_ok=True); sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/train']
import cv2, numpy as np
from punch import FACE, b64, noun, Shot
out = sys.argv[1]; r = random.Random(335); W, H = 1080, 1350
T = lambda x, y, z, t, fill='#ffeecb', w=700, an='start', fam='J', ex='': f'<text x="{x}" y="{y}" font-size="{z}" font-weight="{w}" fill="{fill}" text-anchor="{an}" font-family="{fam}" {ex}>{t}</text>'
o = ['<defs>' + FACE + '<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#060a1c"/><stop offset="1" stop-color="#16224f"/></linearGradient><radialGradient id="g"><stop offset="0" stop-color="#ffb81f" stop-opacity=".42"/><stop offset="1" stop-color="#ffb81f" stop-opacity="0"/></radialGradient></defs>' + f'<rect width="{W}" height="{H}" fill="url(#s)"/>']; a = o.append
for _ in range(90): a(f'<circle cx="{r.uniform(0, W):.0f}" cy="{r.uniform(0, 640):.0f}" r="{r.choice([1.2, 1.6, 2.2, 3])}" fill="#fff8e0" opacity="{r.uniform(.25, .85):.2f}"/>')
# the street behind: roofs, all asleep
x = -30
while x < W:
    w = r.randint(90, 170); h = r.randint(150, 300); a(f'<path d="M{x} 1080V{1080 - h}' + (f'l{w / 2} -{r.randint(36, 64)}l{w / 2} {0}' if False else '') + f'H{x + w}V1080Z" fill="#0f1a40"/>' + (f'<path d="M{x - 6} {1080 - h}L{x + w / 2} {1080 - h - 58}L{x + w + 6} {1080 - h}Z" fill="#0f1a40"/>' if r.random() < .6 else f'<rect x="{x + 14}" y="{1080 - h - 34}" width="22" height="36" fill="#0f1a40"/>'))
    for yy in range(1080 - h + 24, 1040, 50):
        for xx in range(x + 18, x + w - 24, 38): a(f'<rect x="{xx}" y="{yy}" width="18" height="24" fill="#18265a"/>')
    x += w + r.choice([0, 0, 8])
# the one that's awake
a('<circle cx="540" cy="838" r="420" fill="url(#g)"/>')
a('<path d="M330 1110V690H750V1110Z" fill="#24357a"/><path d="M300 696L540 540L780 696Z" fill="#1a2759"/><rect x="650" y="560" width="46" height="96" fill="#1a2759"/>')
a('<rect x="396" y="726" width="288" height="250" rx="4" fill="#0b1533"/><rect x="408" y="738" width="264" height="226" fill="#ffcf57"/>')
s = 6; a(f'<image x="{540 - 16 * s}" y="{964 - 32 * s}" width="{32 * s}" height="{32 * s}" href="{b64(noun(("computerblue", "mug", "square-red"), s))}" style="image-rendering:pixelated"/>')
a('<path d="M408 738h40v226h-40zM632 738h40v226h-40z" fill="#ff5f3f"/><path d="M448 738q-14 120 0 226h-40v-226zM632 738q14 120 0 226h40v-226z" fill="#e04a2c"/><rect x="384" y="964" width="312" height="18" rx="4" fill="#0b1533"/><rect x="486" y="1016" width="108" height="94" fill="#1a2759"/><circle cx="576" cy="1066" r="5" fill="#ffb81f"/>')
for xx in (346, 700): a(f'<rect x="{xx}" y="1022" width="34" height="42" fill="#1a2759"/>')
# hello
a('<path d="M560 300H980q30 0 30 30v150q0 30 -30 30H708l-76 92l6 -92h-78q-30 0 -30 -30V330q0 -30 30 -30z" fill="#ffeecb"/>' + T(770, 452, 148, 'hello.', '#13204d', 700, 'middle', ex='letter-spacing="-5"'))
a(T(60, 150, 118, '3:35 am.', '#ffeecb', ex='letter-spacing="-4"') + T(64, 208, 38, 'somebody ordered a hello.', '#8fb4ff', 500))
a(f'<rect y="1080" width="{W}" height="{H - 1080}" fill="#0b1533"/><rect y="1080" width="{W}" height="6" fill="#ffb81f"/>')
for k, (l, v) in enumerate((('what', '250 hello, a coin from 2019'), ('what it does', 'it says hello'), ('postage', 'under a penny. we paid it'))): a(T(60, 1148 + k * 52, 34, l, '#8fb4ff', 500) + T(300, 1148 + k * 52, 34, v))
a(T(60, 1314, 20, 'hello’s on ethereum: 0x1fda96405dd8ee22631abcf4f61282eae802012f', '#8fb4ff', 500, fam="'IBM Plex Mono'") + T(1020, 1150, 32, '@officenoun', '#ffb81f', 700, 'end'))
with Shot() as h_: im = h_.svg(W, H, ''.join(o), 'firsthello', False)[..., :3]
cv2.imwrite(out, im, [1, 92] if out.endswith('.jpg') else []); print(out, os.path.getsize(out))
