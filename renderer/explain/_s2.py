"""shared bits for set 2 of "the office explains" (no. 7 to 11)."""
import os, sys, math, random
os.environ['SHOTDIR'] = '/tmp/wk/explain/shot2'; sys.path[:0] = ['/tmp/live/renderer']
os.makedirs(os.environ['SHOTDIR'], exist_ok=True)
import cv2, numpy as np
from punch import FACE, b64, noun, Shot, CA
R3 = '/tmp/wk/streets3-fonts/node_modules/@fontsource/'; G = '/tmp/wk/train/f/node_modules/@fontsource/'
def face(fam, pkg, w=400, st='normal', root=R3):
    return f"@font-face{{font-family:{fam};src:url(file://{root}{pkg}/files/{pkg}-latin-{w}-{st}.woff2);font-weight:{w};font-style:{st}}}"
FONTS = '<style>' + ''.join([face('Fell', 'im-fell-english'), face('Fell', 'im-fell-english', st='italic'), face('Patrick', 'patrick-hand'), face('Elite', 'special-elite'),
    face('Osw', 'oswald', 500), face('Osw', 'oswald', 700), face('Alfa', 'alfa-slab-one', root=G), face('Lilita', 'lilita-one', root=G), face('Play', 'playfair-display', 700, root=G),
    face('Corm', 'cormorant-garamond', 700, root=G), face('Corm', 'cormorant-garamond', 500, root=G)]) + '</style>'
M = "'IBM Plex Mono'"
def T(x, y, z, t, fill='#13204d', w=700, an='start', fam='J', ex=''):
    t = str(t).replace('&', '&amp;').replace('<', '&lt;')
    return f'<text x="{x}" y="{y}" font-size="{z}" font-weight="{w}" fill="{fill}" text-anchor="{an}" font-family="{fam}" {ex}>{t}</text>'
def L(x, y, z, lines, fill='#13204d', w=500, lh=1.18, **k):
    return ''.join(T(x, round(y + i * z * lh), z, s, fill, w, **k) for i, s in enumerate(lines))
def R(x, y, w, h, c, rx=0, ex=''):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{c}" {ex}/>'
def C(x, y, q, c, ex=''):
    return f'<circle cx="{x}" cy="{y}" r="{q}" fill="{c}" {ex}/>'
def P(d, c='none', s='none', w=3, ex=''):
    return f'<path d="{d}" fill="{c}" stroke="{s}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" {ex}/>'
def N(g, x, y, z, sh=.3):
    """a whole noun standing with its feet at (x, y), 32z square."""
    s = f'<ellipse cx="{x}" cy="{y}" rx="{z * 12}" ry="{z * 1.6:.1f}" fill="#000" opacity="{sh}"/>' if sh else ''
    return s + f'<image x="{x - 16 * z}" y="{y - 32 * z}" width="{32 * z}" height="{32 * z}" href="{b64(noun(tuple(g), z))}" style="image-rendering:pixelated"/>'
def serial(x, y, c, z=19, ex=''): return T(x, y, z, 'serial no. ' + CA, c, 600, fam=M, ex=ex)
def render(body, out, grain=2.2, seed=7, W=1200, H=1500):
    with Shot() as h: im = h.svg(W, H, FACE + FONTS + body, os.path.basename(out).replace('.', '_'), False)[..., :3]
    if grain:
        n = np.random.default_rng(seed).normal(0, grain, im.shape[:2]).astype(np.int16)[..., None]
        im = np.clip(im.astype(np.int16) + n, 0, 255).astype(np.uint8)
    cv2.imwrite(out, im); print(out, os.path.getsize(out))
