"""shared by the second batch. set SHOTDIR before importing this."""
import os, sys, math, random
assert os.environ.get('SHOTDIR'); os.makedirs(os.environ['SHOTDIR'], exist_ok=True); sys.path[:0] = ['/tmp/live/renderer/train']
from art import *
import art
CA = '8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu'; OUT = '/tmp/wk/streets'; W, H = 1200, 1500
def fonts(*names): art.LINKS += ''.join(f'<link rel="stylesheet" href="file://{d}{n}.css">' for n in names for d in (G, J) if os.path.exists(f'{d}{n}.css'))
def nsvg(spec, x, y, s):                                                                # a whole noun, top left at x, y, s px a square
    b, h, g = spec; gr = folk.grid([PART['bodies']['body-' + b], PART['heads']['head-' + h], PART['glasses']['glasses-' + g]]); o = []
    for j in range(32):
        i = 0
        while i < 32:
            e = i + 1
            while e < 32 and gr[j][e] == gr[j][i]: e += 1
            if gr[j][i]: o.append(f'<path d="M{x + i * s} {y + j * s}h{(e - i) * s}v{s}h{-(e - i) * s}z" fill="#{gr[j][i].lstrip("#")}"/>')
            i = e
    return f'<g shape-rendering="crispEdges">{"".join(o)}</g>'
def tx(x, y, s, size, fill, fam, w=400, anchor='start', extra=''):
    return f'<text x="{x}" y="{y}" font-size="{size}" fill="{fill}" font-family="{fam}" font-weight="{w}" text-anchor="{anchor}" {extra}>{s}</text>'
def grain(im, k=.03, seed=24):
    rng = np.random.default_rng(seed); h, w = im.shape[:2]; g = cv2.resize(rng.normal(0, 1, (h // 2, w // 2)).astype(np.float32), (w, h))
    return cv2.convertScaleAbs(im.astype(np.float32) * (1 + g[..., None] * k))
def save(im, name):
    cv2.imwrite(f'{OUT}/{name}.png', im); cv2.imwrite(f'{os.environ["SHOTDIR"]}/{name}-400.png', cv2.resize(im, (400, round(im.shape[0] * 400 / im.shape[1])), interpolation=cv2.INTER_AREA))
