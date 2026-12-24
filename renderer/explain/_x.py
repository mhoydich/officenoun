"""what set one of the office explains shares: type, whole nouns, the small marks, the render."""
import os, sys
os.environ['SHOTDIR'] = '/tmp/wk/explain/shot1'; sys.path[:0] = ['/tmp/live/renderer']
os.makedirs(os.environ['SHOTDIR'], exist_ok=True)
import cv2, numpy as np
from punch import FACE, b64, noun, Shot, CA
R3 = '/tmp/wk/streets3-fonts/node_modules/@fontsource/'; G = '/tmp/wk/train/f/node_modules/@fontsource/'
MONO = "'IBM Plex Mono'"
def face(family, pkg, weight=400, style='normal', root=G):
    return f"<style>@font-face{{font-family:{family};src:url(file://{root}{pkg}/files/{pkg}-latin-{weight}-{style}.woff2);font-weight:{weight};font-style:{style}}}</style>"
def T(x, y, z, t, fill, w=700, an='start', fam='J', ex=''):
    return f'<text x="{x}" y="{y}" font-size="{z}" font-weight="{w}" fill="{fill}" text-anchor="{an}" font-family="{fam}" {ex}>{t}</text>'
def N(spec, cx, foot, s, shadow=0.25):
    """a whole noun, 32x32 times s, its feet on y=foot"""
    sh = f'<ellipse cx="{cx}" cy="{foot}" rx="{11 * s}" ry="{1.6 * s}" fill="#000" opacity="{shadow}"/>' if shadow else ''
    return sh + f'<image x="{cx - 16 * s}" y="{foot - 32 * s}" width="{32 * s}" height="{32 * s}" href="{b64(noun(spec, s))}" style="image-rendering:pixelated"/>'
def marks(W, H, serial, handle, so=.85):
    return (T(40, H - 26, 18, 'serial no. ' + CA, serial, 500, 'start', MONO, f'opacity="{so}"') + T(W - 40, H - 24, 30, '@officenoun', handle, 700, 'end'))
def render(body, out, W=1200, H=1500, grain=1.8, seed=5):
    with Shot() as h: im = h.svg(W, H, FACE + body, os.path.basename(out).replace('.', '_'), False)[..., :3]
    if grain:
        n = np.random.default_rng(seed).normal(0, grain, im.shape[:2]).astype(np.int16)[..., None]
        im = np.clip(im.astype(np.int16) + n, 0, 255).astype(np.uint8)
    cv2.imwrite(out, im); print(out, os.path.getsize(out))
