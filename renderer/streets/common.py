"""what the four street posters share: the address, whole nouns as svg, the type, and the browser."""
import os, sys
os.environ['SHOTDIR'] = '/tmp/wk/streets/tmp'; os.makedirs('/tmp/wk/streets/tmp', exist_ok=True); sys.path[:0] = ['/tmp/live/renderer/train']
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
def small(im, name):                                                                    # how it looks on a phone
    cv2.imwrite(f'{OUT}/tmp/{name}-400.png', cv2.resize(im, (400, round(im.shape[0] * 400 / im.shape[1])), interpolation=cv2.INTER_AREA))
