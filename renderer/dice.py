"""two dice from the machine, thrown for somebody. the roll comes from the number x gave their post, so nobody picks it.   python3 dice.py NAME POSTID out.png"""
import hashlib, math, os, random, sys
os.environ['SHOTDIR'] = '/tmp/wk/vend/o'; sys.path[:0] = ['/tmp/live/renderer']
import cv2, numpy as np
from punch import FACE, b64, noun, Shot, CA
NAME, PID, OUT = sys.argv[1], sys.argv[2], sys.argv[3]; H5 = hashlib.sha256(PID.encode()).digest(); A, B = H5[0] % 6 + 1, H5[1] % 6 + 1
SAY = {(1, 1): 'snake eyes. the stapler saw it and won’t say anything.', (1, 2): 'three. you may leave three minutes early.', (1, 3): 'four. one for each leg of the chair.', (1, 4): 'five. there were five biscuits. there are four.', (1, 5): 'six. somebody says “good question” to you today.', (1, 6): 'seven. you get the window seat.',
       (2, 2): 'double two. a cup in each hand. use your elbow for the door.', (2, 3): 'five. high.', (2, 4): 'six. half a dozen doughnuts, in the kitchen, unattended.', (2, 5): 'seven. the printer works first time.', (2, 6): 'eight. the wifi password’s on the fridge.',
       (3, 3): 'double three. take the stairs, it’s only three.', (3, 4): 'seven. there’s still cake.', (3, 5): 'eight. you’re excused from the eight o’clock. there wasn’t one.', (3, 6): 'nine. that’s when we open. no rush.',
       (4, 4): 'double four. your chair goes down slowly, by itself, all day.', (4, 5): 'nine. one for each life. spend one on a nap.', (4, 6): 'ten. out of ten.', (5, 5): 'double five. that’s a high ten.', (5, 6): 'eleven. elevenses. it’s a real thing, have a biscuit.', (6, 6): 'boxcars. somebody ring the bell.'}[tuple(sorted((A, B)))]
if len(sys.argv) > 4 and sys.argv[4] == 'say': print(A, B, SAY); sys.exit()
W, H = 1200, 900; r = random.Random(int.from_bytes(H5[2:6], 'big')); R3 = '/tmp/wk/streets3-fonts/node_modules/@fontsource/'
FELT, DARK = r.choice([('#1f7a55', '#0f4a33'), ('#24508f', '#122c57'), ('#a5291b', '#5f120a'), ('#5b3f9a', '#321f61'), ('#c77a1c', '#7c430a')])
T = lambda x, y, z, t, fill, w=700, an='start', fam='J', ex='': f'<text x="{x}" y="{y}" font-size="{z}" font-weight="{w}" fill="{fill}" text-anchor="{an}" font-family="{fam}" {ex}>{t}</text>'
PIPS = {1: [(0, 0)], 2: [(-1, -1), (1, 1)], 3: [(-1, -1), (0, 0), (1, 1)], 4: [(-1, -1), (1, -1), (-1, 1), (1, 1)], 5: [(-1, -1), (1, -1), (0, 0), (-1, 1), (1, 1)], 6: [(-1, -1), (1, -1), (-1, 0), (1, 0), (-1, 1), (1, 1)]}
def face(m, n, c, pc): return f'<g transform="matrix({" ".join(f"{v:.4f}" for v in m)})"><rect x="-50" y="-50" width="100" height="100" rx="15" fill="{c}"/>' + ''.join(f'<circle cx="{x * 26}" cy="{y * 26}" r="{13 if n == 1 else 9.6}" fill="{pc}"/><path d="M{x * 26 - 7} {y * 26 + 5}A9 9 0 0 0 {x * 26 + 7} {y * 26 + 5}" stroke="#fff" stroke-opacity=".35" stroke-width="2" fill="none"/>' for x, y in PIPS[n]) + '</g>'
def die(cx, cy, s, yaw, top, c, c2, c3, pc):
    # a cube seen from above, turned by yaw. two sides show, and they add up the way real dice do
    p = math.radians(52); sy, cyy = math.sin(yaw), math.cos(yaw)
    pr = lambda x, y, z: (cx + s * (x * cyy - y * sy), cy + s * ((x * sy + y * cyy) * math.sin(p) - z * math.cos(p)))
    P = {k: pr(*k) for k in [(x, y, z) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]}; o = []
    hull = cv2.convexHull(np.array(list(P.values()), np.float32)).reshape(-1, 2); o.append('<path d="M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in hull) + f'Z" fill="{c2}" stroke="{c2}" stroke-width="{s * .2:.1f}" stroke-linejoin="round"/>')
    def m(o0, u, v): a, b, d = pr(*o0), pr(*[o0[i] + u[i] for i in range(3)]), pr(*[o0[i] + v[i] for i in range(3)]); k = 1 / 50; return ((b[0] - a[0]) * k, (b[1] - a[1]) * k, (d[0] - a[0]) * k, (d[1] - a[1]) * k, a[0], a[1])
    side = [n for n in range(1, 7) if n not in (top, 7 - top)]; f1 = side[H5[6] % 4]; f2 = [n for n in side if n not in (f1, 7 - f1)][H5[7] % 2]
    S = [((0, 1, 0), (1, 0, 0), (0, 0, -1), f1, sy * 0 + cyy), ((1, 0, 0), (0, -1, 0), (0, 0, -1), f2, sy), ((-1, 0, 0), (0, 1, 0), (0, 0, -1), f2, -sy), ((0, -1, 0), (-1, 0, 0), (0, 0, -1), f1, -cyy)]
    for o0, u, v, n, d in S:
        if d > .02: o.append(face(m(o0, u, v), n, c2 if d > .7 else c3, pc))
    o.append(face(m((0, 0, 1), (1, 0, 0), (0, 1, 0)), top, c, pc)); return ''.join(o)
o = [FACE + f'<style>@font-face{{font-family:Hand;src:url(file://{R3}caveat/files/caveat-latin-700-normal.woff2);font-weight:700}}</style>']; a = o.append
a(f'''<defs><radialGradient id="f" cx=".36" cy=".42" r=".85"><stop offset="0" stop-color="{FELT}"/><stop offset="1" stop-color="{DARK}"/></radialGradient><linearGradient id="wd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a5f2e"/><stop offset="1" stop-color="#5f3414"/></linearGradient><filter id="bl" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="15"/></filter><filter id="b2"><feGaussianBlur stdDeviation="5"/></filter></defs>
<rect width="1200" height="900" fill="url(#wd)"/>''' + ''.join(f'<path d="M0 {y}Q{300 + r.random() * 500:.0f} {y + r.uniform(-9, 9):.0f} 1200 {y + r.uniform(-5, 5):.0f}" stroke="#3f200a" stroke-opacity="{r.uniform(.08, .3):.2f}" stroke-width="{r.uniform(1, 4):.1f}" fill="none"/>' for y in range(6, 900, 13)))
a('<rect x="44" y="44" width="1112" height="812" rx="54" fill="#2c1405"/><rect x="58" y="58" width="1084" height="784" rx="44" fill="url(#f)"/><path d="M58 102Q58 58 102 58H1098Q1142 58 1142 102V150Q1142 96 1090 96H110Q58 96 58 150Z" fill="#000" opacity=".34"/>')
a(f'<rect x="96" y="100" width="1008" height="700" rx="26" fill="none" stroke="#fff" stroke-opacity=".34" stroke-width="3"/>' + T(600, 788, 24, CA, '#fff', 700, 'middle', "'IBM Plex Mono'", 'opacity=".62" letter-spacing=".5"'))
y1, y2 = r.uniform(.25, 1.25), r.uniform(.25, 1.25); x1, x2 = 296 + r.uniform(-26, 26), 588 + r.uniform(-20, 20); q1, q2 = 342 + r.uniform(-20, 26), 402 + r.uniform(-34, 18)
for x, y in ((x1, q1), (x2, q2)): a(f'<ellipse cx="{x + 22:.0f}" cy="{y + 74:.0f}" rx="150" ry="76" fill="#000" opacity=".5" filter="url(#bl)"/>')
# where they rolled from
a(f'<path d="M118 190Q{x1 - 90:.0f} {q1 - 190:.0f} {x1 - 46:.0f} {q1 - 122:.0f}M{x1 + 130:.0f} {q1 - 30:.0f}Q{(x1 + x2) / 2:.0f} {q1 - 150:.0f} {x2 - 60:.0f} {q2 - 124:.0f}" stroke="#fff" stroke-opacity=".34" stroke-width="5" stroke-dasharray="3 15" stroke-linecap="round" fill="none"/>')
CREAM = ('#fffaf0', '#e8dcc3', '#cdbd9f', '#13204d'); SUN = ('#ffc73f', '#eda312', '#c98305', '#13204d'); CORAL = ('#ff7a5c', '#e2512f', '#bb3a1c', '#fff6e4'); MINT = ('#8fe3cd', '#5fbfa6', '#439b84', '#13204d')
pair = [CREAM, SUN if FELT != '#c77a1c' else MINT] if H5[8] % 2 else [CREAM, CORAL if FELT != '#a5291b' else MINT]
a(die(x1, q1, 92, y1, A, *pair[0]) + die(x2, q2, 92, y2, B, *pair[1]))
# the card with the house rule on it
import textwrap; from PIL import ImageFont
JF = ImageFont.truetype('/tmp/wk/presents/public/lights/jost-latin-700-normal.woff2', 200); wide = lambda t, z: JF.getlength(t) / 200 * z
L, z = next((l, z) for z in (44, 42, 40, 38, 36, 34) for n in range(20, 44) for l in [textwrap.wrap(SAY, n)] if len(l) <= 2 and max(wide(t, z) for t in l) <= 552); Q = 24
a('<g transform="rotate(-1.4 430 650)"><rect x="140" y="556" width="600" height="190" rx="5" fill="#000" opacity=".4" filter="url(#b2)" transform="translate(6 10)"/><rect x="140" y="556" width="600" height="190" rx="5" fill="#fbf8f0"/>' + T(168, 594 + Q * .4, 24, f'rolled for {NAME}, once', '#c92c12') + ''.join(T(168, 640 + Q + i * (z + 3), z, l, '#13204d') for i, l in enumerate(L)) + '</g>')
a(f'<g transform="translate(930 214)"><circle r="82" fill="#fbf8f0"/><circle r="82" fill="none" stroke="#c92c12" stroke-width="7"/><circle r="68" fill="none" stroke="#c92c12" stroke-width="2.5"/>' + T(0, 30, 92, A + B, '#c92c12', 700, 'middle') + '</g>')
G = r.choice([('computerblue', 'lipstick2', 'square-red'), ('gold', 'clover', 'square-black'), ('teal', 'rabbit', 'square-red'), ('red', 'horse-deepfried', 'square-black'), ('orange', 'cat', 'square-blue-med-saturated'), ('green', 'moose', 'square-red'), ('purple', 'crown', 'square-yellow-saturated'), ('bluesky' if False else 'blue-sky', 'owl', 'square-black')])
a(f'<ellipse cx="944" cy="744" rx="150" ry="20" fill="#000" opacity=".45"/><image x="752" y="362" width="384" height="384" href="{b64(noun(G, 12))}" style="image-rendering:pixelated"/>')
a(T(1130, 886, 27, '@officenoun', '#ffeecb', 700, 'end') + T(70, 886, 25, 'dice, C1. no coins.', '#ffeecb'))
with Shot() as h: im = h.svg(W, H, ''.join(o), 'dice', False)[..., :3].astype(np.float32)
im += np.random.default_rng(3).normal(0, 3.2, im.shape[:2])[..., None]; cv2.imwrite(OUT, np.clip(im, 0, 255).astype(np.uint8)); print(OUT, A, B, SAY)
