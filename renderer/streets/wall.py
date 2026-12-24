"""all twenty-four of them on one wall.   python3 wall.py out.png"""
import os, sys, random
os.environ['SHOTDIR'] = '/tmp/wk/streets/wallt'; os.makedirs('/tmp/wk/streets/wallt', exist_ok=True); sys.path[:0] = ['/tmp/live/renderer/train']
import cv2, numpy as np
from art import Shot, noun
import base64
S = '/tmp/wk/streets/'; r = random.Random(24); W, H = 2000, 2500
# five rows of five, west of the date line first
P = ['jp', 'tr', 'br', 'cn', 'de2', 'thn2', 'mx', 'kr', 'fr2', 'ng', 'eg', 'inn2', 'us', 'pl2', 'hk', 'it2', 'phn', 'gb2', 'vn', 'ar', 'tw', 'es2', 'idn', 'ke']
F = {'us': '/tmp/wk/memo/memo-en.png'}
b64 = lambda im: 'data:image/png;base64,' + base64.b64encode(cv2.imencode('.png', im)[1]).decode()
o = ['<rect width="2000" height="2500" fill="#8f3f2c"/>']; a = o.append
for j in range(51):
    for i in range(-1, 18): x, y = i * 124 + (62 if j % 2 else 0), j * 50; a(f'<rect x="{x + 3}" y="{y + 3}" width="118" height="44" rx="3" fill="{r.choice(["#a34a34", "#9a4430", "#ac5139", "#8f3d2b", "#b35a40"])}"/>')
a('<defs><radialGradient id="g" cx=".42" cy=".3" r=".95"><stop offset="0" stop-color="#ffd79a" stop-opacity=".42"/><stop offset=".6" stop-color="#5a1c10" stop-opacity=".1"/><stop offset="1" stop-color="#140408" stop-opacity=".6"/></radialGradient></defs><rect width="2000" height="2500" fill="url(#g)"/>')
with Shot() as s: im = s.svg(W, H, ''.join(o), 'wall', False)[..., :3].copy()
def paste(im, p, cx, cy, q):
    h, w = p.shape[:2]; M = cv2.getRotationMatrix2D((w / 2, h / 2), q, 1); M[0, 2] += cx - w / 2; M[1, 2] += cy - h / 2; m = np.full((h, w), 255, np.uint8)
    e = cv2.warpAffine(m, M, (W, H), flags=cv2.INTER_LINEAR); M2 = M.copy(); M2[0, 2] += 9; M2[1, 2] += 16; sh = cv2.GaussianBlur(cv2.warpAffine(m, M2, (W, H)), (0, 0), 9)
    k = (255 - (sh.astype(np.uint16) * 140 // 255)).astype(np.uint8); im = cv2.multiply(im, cv2.merge([k] * 3), scale=1 / 255); w2 = cv2.warpAffine(p, M, (W, H), flags=cv2.INTER_LINEAR); al = cv2.merge([e] * 3)
    return cv2.add(cv2.multiply(im, 255 - al, scale=1 / 255), cv2.multiply(w2, al, scale=1 / 255))
for n, k in enumerate(P):
    f = F.get(k, f'{S}{k}.png'); p = cv2.imread(f); assert p is not None, f; pw = 366; p = cv2.resize(p, (pw, round(p.shape[0] * pw / p.shape[1])), interpolation=cv2.INTER_AREA)
    i, j = n % 5, n // 5; im = paste(im, p, 210 + i * 395 + r.randint(-7, 7), 258 + j * 496 + r.randint(-9, 9), r.uniform(-2.4, 2.4))
# the one who put them up, with the bucket
N = b64(noun(("darkbrown" if False else "gold", "paintbrush", "square-black"), 12)); g = []
g.append('<ellipse cx="190" cy="456" rx="160" ry="18" fill="#000" opacity=".45"/>' + f'<image x="0" y="72" width="384" height="384" href="{N}" style="image-rendering:pixelated"/>')
g.append('<g transform="translate(330 380)"><path d="M-46 -34Q0 -92 46 -34" stroke="#c9ced8" stroke-width="6" fill="none"/><path d="M-50 -34H50L40 68H-40Z" fill="#8a8f9c"/><path d="M-50 -34H50L48 -12H-48Z" fill="#fbf8f0"/><path d="M-20 -12Q-16 16 -8 -12M10 -12Q16 30 24 -12" stroke="#fbf8f0" stroke-width="10" fill="none"/><text x="0" y="40" font-size="28" font-weight="700" fill="#13204d" text-anchor="middle">glue</text></g>')
with Shot() as s: q = s.svg(400, 490, ''.join(g), 'who', True)
x, y = 1588, 1930; al = cv2.merge([q[..., 3]] * 3); roi = im[y:y + 490, x:x + 400]; h, w = roi.shape[:2]; im[y:y + 490, x:x + 400] = cv2.add(cv2.multiply(roi, 255 - al[:h, :w], scale=1 / 255), cv2.multiply(q[:h, :w, :3], al[:h, :w], scale=1 / 255))
cv2.putText(im, '', (0, 0), 0, 1, (0, 0, 0)); cv2.imwrite('/tmp/wk/streets/wallt/raw.png', im)
im = cv2.resize(im, (1600, 2000), interpolation=cv2.INTER_AREA)
with Shot() as s: t = s.svg(1600, 2000, '<text x="1566" y="1968" font-size="42" font-weight="700" fill="#ffeecb" text-anchor="end" stroke="#3a0d08" stroke-width="8" paint-order="stroke">@officenoun</text>', 'tag', True)
al = cv2.merge([t[..., 3]] * 3); im = cv2.add(cv2.multiply(im, 255 - al, scale=1 / 255), cv2.multiply(t[..., :3], al, scale=1 / 255)); cv2.imwrite(sys.argv[1], im); print(sys.argv[1], im.shape, os.path.getsize(sys.argv[1]))
