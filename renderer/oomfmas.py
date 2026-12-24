"""everybody who's had lunch with us, on one tree.   python3 oomfmas.py OUT.jpg"""
import os, sys, json, base64, random, html
os.environ['SHOTDIR'] = '/tmp/wk/tree/shot'; os.makedirs('/tmp/wk/tree/shot', exist_ok=True); sys.path[:0] = ['/tmp/live/renderer']
import cv2, numpy as np
from punch import FACE, Shot, noun, b64
W, H = 2400, 3000; NIGHT, GREEN, DARK, SUN, CREAM, RED, SKY = '#0f1a3d', '#1f7a4d', '#17603c', '#ffb81f', '#ffeecb', '#ff5f3f', '#8fb4ff'
names = json.load(open('/tmp/wk/tree/names.json')); px = np.fromfile('/tmp/wk/tree/px.bin', np.uint8).reshape(-1, 32, 32, 4); N = len(names)
rows, left, k = [], N + 1, 2   # one hook more than there are of them
while left > 0: rows.append(min(k, left)); left -= rows[-1]; k += 1
CW, CH, S = 90, 95, 2; TOP = 392; print(N, rows)
T = lambda x, y, z, t, fill=CREAM, w=700, an='start', ex='': f'<text x="{x}" y="{y}" font-size="{z}" font-weight="{w}" fill="{fill}" text-anchor="{an}" font-family="J" {ex}>{t}</text>'
img = lambda i, s: 'data:image/png;base64,' + base64.b64encode(cv2.imencode('.png', cv2.cvtColor(cv2.resize(px[i], None, fx=s, fy=s, interpolation=cv2.INTER_NEAREST), cv2.COLOR_RGBA2BGRA))[1].tobytes()).decode()
r = random.Random(24); o = f'<rect width="{W}" height="{H}" fill="{NIGHT}"/>' + ''.join(f'<circle cx="{r.random() * W:.0f}" cy="{r.random() * 2700:.0f}" r="{r.choice([2, 3, 3, 4])}" fill="{r.choice([CREAM, SKY, SUN])}" opacity=".7"/>' for _ in range(240))
o += f'<rect y="2812" width="{W}" height="188" fill="#0a1230"/><rect y="2812" width="{W}" height="6" fill="#2a3b7c"/>'
bot = TOP + len(rows) * CH
o += f'<rect x="1130" y="{bot - 10}" width="140" height="{2812 - bot + 10}" fill="#6b4427"/>'
# the tree: tiers a bit wider than who's on them, with a ragged hem
def tier(a, b):
    ya, yb = TOP + a * CH - 46, TOP + b * CH + 30; wa, wb = rows[a] * CW / 2 + 26, rows[b - 1] * CW / 2 + 66; n = max(6, int(wb / 52)); hem = ''.join(f'L{1200 + wb - (i + .5) * 2 * wb / n:.0f} {yb + 34} L{1200 + wb - (i + 1) * 2 * wb / n:.0f} {yb - 8} ' for i in range(n))
    return f'M{1200 - wa:.0f} {ya}L{1200 + wa:.0f} {ya}L{1200 + wb:.0f} {yb - 8} {hem}Z'
cuts = [0, 5, 10, 15, 20, len(rows)]; assert sum(rows) == N + 1, rows; tiers = list(zip(cuts, cuts[1:]))
for i, (a, b) in reversed(list(enumerate(tiers))): o += f'<path d="{tier(a, b)}" fill="{DARK}" transform="translate(0 16)"/><path d="{tier(a, b)}" fill="{GREEN}"/>'
i = 0
for y, n in enumerate(rows):
    x0 = 1200 - n * CW / 2; Y = TOP + y * CH
    o += f'<path d="M{x0 - 14:.0f} {Y - 12}Q1200 {Y + 6} {x0 + n * CW + 14:.0f} {Y - 12}" stroke="#0f4a2d" stroke-width="3" fill="none"/>'
    for q in range(n):
        X = x0 + q * CW + (CW - 64) / 2; dip = 5 * (1 - ((2 * (q + .5) / n) - 1) ** 2)
        if i == N: o += f'<path d="M{X + 32:.0f} {Y - 10}v26q0 12 12 12" stroke="{SUN}" stroke-width="5" fill="none" stroke-linecap="round"/>' + T(f'{X + 32:.0f}', f'{Y + 56:.0f}', 17, 'one hook', SUN, 700, 'middle') + T(f'{X + 32:.0f}', f'{Y + 74:.0f}', 17, 'left', SUN, 700, 'middle'); continue
        nm = names[i][1]; nm = nm if len(nm) <= 15 else nm[:14].rstrip() + '…'; z = 13.5 if len(nm) < 11 else 11.6
        o += f'<path d="M{X + 32:.0f} {Y - 10 + dip:.1f}v12" stroke="{SUN}" stroke-width="2.5"/><circle cx="{X + 32:.0f}" cy="{Y - 9 + dip:.1f}" r="4.5" fill="{[SUN, RED, SKY, CREAM][(i * 3) % 4]}"/><image x="{X:.0f}" y="{Y + dip:.1f}" width="64" height="64" href="{img(i, S)}" style="image-rendering:pixelated"/>' + T(f'{X + 32:.0f}', f'{Y + dip + 76:.1f}', z - .6, html.escape(nm), CREAM, 700, 'middle'); i += 1
star = ' '.join(f'{1200 + (150 if j % 2 == 0 else 66) * np.sin(j * np.pi / 5):.0f},{222 - (150 if j % 2 == 0 else 66) * np.cos(j * np.pi / 5):.0f}' for j in range(10))
o += f'<polygon points="{star}" fill="{SUN}"/>'
o += T(110, 280, 215, 'the tree’s', CREAM, ex='letter-spacing="-12"') + T(110, 472, 215, 'up.', CREAM, ex='letter-spacing="-12"') + T(118, 572, 58, f'the first {N} of you.', SUN) + T(118, 638, 58, 'zoom in.', SUN)
# one outlet
o += f'<path d="M1268 2800C1440 2900 1500 2860 1700 2905" stroke="{CREAM}" stroke-width="9" fill="none"/><rect x="1700" y="2852" width="112" height="104" rx="14" fill="{CREAM}"/><rect x="1726" y="2880" width="12" height="32" fill="{NIGHT}"/><rect x="1774" y="2880" width="12" height="32" fill="{NIGHT}"/><circle cx="1756" cy="2932" r="9" fill="{NIGHT}"/>' + T(1846, 2898, 48, 'one outlet.', CREAM) + T(1846, 2948, 40, 'please don’t touch it.', SKY, 500)
o += T(110, 2928, 64, '@officenoun', CREAM)
with Shot() as h: cv2.imwrite(sys.argv[1], h.svg(W, H, '<defs>' + FACE + '</defs>' + o, 'tree', False)[..., :3], [1, 91])
