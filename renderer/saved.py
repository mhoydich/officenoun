"""24,738 projects, one square each. they spell out a noun with a tree growing out of it.   python3 saved.py out.png"""
import sys, io, base64, random
import numpy as np
from badge import *
import folk
from PIL import Image
W, H = 1600, 2000; N0 = 24738; CO, RO = 177, 140; p = 8.4; X0, Y0 = (W - CO * p) / 2, 520
def grid():
    P = {k: {q['filename']: q for q in folk.IMGS[k]} for k in ('bodies', 'heads', 'glasses')}; g = folk.grid([P['bodies']['body-orange'], P['heads']['head-bonsai'], P['glasses']['glasses-square-blue']]); return g
def scene():
    rnd = random.Random(817); g = grid(); im = Image.new('RGB', (W, H), INK); px = np.array(im); k = 4; ox, oy = (CO - 32 * k) // 2, RO - 32 * k; n = 0
    hx = lambda s: tuple(int(s[i:i + 2], 16) for i in (0, 2, 4))
    for r in range(RO):
        for c in range(CO):
            if n >= N0: break
            n += 1; x, y = round(X0 + c * p), round(Y0 + r * p); gx, gy = (c - ox) // k, (r - oy) // k; col = None
            if 0 <= gx < 32 and 0 <= gy < 32 and c >= ox and r >= oy: col = g[gy][gx]
            if col: v = hx(col); f = rnd.uniform(.86, 1.08); v = tuple(min(255, int(q * f)) for q in v)
            else: f = rnd.uniform(.72, 1.25); v = tuple(min(255, int(q * f)) for q in (48, 68, 140))
            if not col and rnd.random() < .045: v = hx(rnd.choice(['ffb81f', 'ff9fb0', '79d3bd', '8fb4ff', 'ff5f3f', 'ffeecb']))
            px[y:y + 7, x:x + 7] = v
    assert n == N0, n
    b = io.BytesIO(); Image.fromarray(px).save(b, 'PNG'); u = 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
    s = [f'<image href="{u}" x="0" y="0" width="{W}" height="{H}"/>', T(50, 220, 'somebody put', 246, 700, CREAM, sp=-12), T(50, 438, 'them all back.', 246, 700, CREAM, sp=-12)]
    s += [T(52, 1812, '24,738 art projects, one square each.', 86, 700, SUN, sp=-3.1), T(52, 1916, 'seeded.art, by @emptyname_org', 72, 500, CREAM, sp=-2)]
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(), W, H, '/tmp/sv.png')]); Image.open('/tmp/sv.png').convert('RGB').save(sys.argv[1], quality=91)
