"""shared bits for set b of the week's posts."""
import os, sys, math, random, textwrap
os.environ['SHOTDIR'] = '/tmp/wk/week/_shots_b'; sys.path[:0] = ['/tmp/live/renderer']
import cv2, numpy as np
from punch import FACE, b64, noun, Shot, CA
R3 = '/tmp/wk/streets3-fonts/node_modules/@fontsource/'; R4 = '/tmp/wk/train/f/node_modules/@fontsource/'
def face(fam, pkg, w=400, st='normal', root=R3):
    return f"@font-face{{font-family:{fam};src:url(file://{root}{pkg}/files/{pkg}-latin-{w}-{st}.woff2);font-weight:{w};font-style:{st}}}"
FONTS = '<style>' + ''.join([face('Fell', 'im-fell-english'), face('Fell', 'im-fell-english', st='italic'), face('Hand', 'caveat', 700), face('Hand', 'caveat', 400), face('Patrick', 'patrick-hand'), face('Kalam', 'kalam'), face('Kalam', 'kalam', 700),
    face('Shadow', 'shadows-into-light-two'), face('Elite', 'special-elite'), face('Courier', 'courier-prime'), face('Courier', 'courier-prime', 700), face('Osw', 'oswald', 500), face('Osw', 'oswald', 700),
    face('Lob', 'lobster', root=R4), face('Alfa', 'alfa-slab-one', root=R4), face('Play', 'playfair-display', 700, root=R4), face('Play', 'playfair-display', 400, root=R4), face('Amatic', 'amatic-sc', 700)]) + '</style>'
M = "'IBM Plex Mono'"
def T(x, y, z, t, fill='#13204d', w=700, an='start', fam='J', ex=''):
    t = str(t).replace('&', '&amp;').replace('<', '&lt;')
    return f'<text x="{x}" y="{y}" font-size="{z}" font-weight="{w}" fill="{fill}" text-anchor="{an}" font-family="{fam}" {ex}>{t}</text>'
def N(g, x, y, z, sh=.3, ex=''):
    """a whole noun standing with its feet at (x, y), 32z square."""
    s = f'<ellipse cx="{x}" cy="{y}" rx="{z * 12}" ry="{z * 1.6:.1f}" fill="#000" opacity="{sh}"/>' if sh else ''
    return s + f'<image x="{x - 16 * z}" y="{y - 32 * z}" width="{32 * z}" height="{32 * z}" href="{b64(noun(tuple(g), z))}" style="image-rendering:pixelated" {ex}/>'
def foot(W, H, c='#13204d', at='#13204d', y=None, serial_x=28, right=28):
    y = y or H - 20
    return T(serial_x, y, 18, 'serial no. ' + CA, c, 600, fam=M) + T(W - right, y, 28, '@officenoun', at, 700, 'end')
def render(W, H, body, name, out, grain=2.6, post=None):
    with Shot() as h: im = h.svg(W, H, FACE + FONTS + body, name, False)[..., :3].astype(np.float32)
    if post: im = post(im)
    if grain: im += np.random.default_rng(7).normal(0, grain, im.shape[:2])[..., None]
    cv2.imwrite(out, np.clip(im, 0, 255).astype(np.uint8)); print(out, os.path.getsize(out))
def wob(pts, seed, amp=6, step=14, close=True):
    """a hand-drawn line through the points."""
    r = random.Random(seed); n = len(pts); out = []
    for i in range(n if close else n - 1):
        (x0, y0), (x1, y1) = pts[i], pts[(i + 1) % n]; d = math.hypot(x1 - x0, y1 - y0); k = max(1, int(d / step))
        for j in range(k):
            t = j / k; a = amp if j else amp * .5
            out.append((x0 + (x1 - x0) * t + r.uniform(-a, a), y0 + (y1 - y0) * t + r.uniform(-a, a)))
    if not close: out.append(pts[-1])
    return 'M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in out) + ('Z' if close else '')
