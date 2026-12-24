"""where your things are: a department store floor guide.   python3 storeguide.py NAME OUT"""
import os, sys
os.environ.setdefault('SHOTDIR', '/tmp/wk/guide/shot'); os.makedirs(os.environ['SHOTDIR'], exist_ok=True); sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/train']
import cv2, numpy as np
from punch import FACE, b64, noun, Shot, CA
W, H = 1200, 1200; CREAM, GOLD, RED = '#fff6df', '#e8b84a', '#e0402c'; name = sys.argv[1]; o = []; a = o.append
OSW = '/tmp/wk/streets3-fonts/node_modules/@fontsource/oswald/files/oswald-latin-%d-normal.woff2'
T = lambda x, y, z, t, fill=CREAM, w=500, an='start', fam='O', ex='': f'<text x="{x}" y="{y}" font-size="{z}" font-weight="{w}" fill="{fill}" text-anchor="{an}" font-family="{fam}" {ex}>{t}</text>'
a('<defs>' + FACE + '<style>' + ''.join(f"@font-face{{font-family:O;src:url(file://{OSW % k});font-weight:{k}}}" for k in (400, 500, 600, 700) if os.path.exists(OSW % k)) + '</style><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6d98a"/><stop offset=".5" stop-color="#b9842a"/><stop offset="1" stop-color="#f0cf78"/></linearGradient><pattern id="r" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#1c2431"/><rect y="9" width="12" height="3" fill="#141a25"/></pattern></defs>')
a('<rect width="1200" height="1200" fill="#7d9a8c"/>' + ''.join(f'<rect x="{x}" width="3" height="1200" fill="#6d8a7c"/>' for x in range(0, 1200, 100)) + '<rect y="1080" width="1200" height="120" fill="#5b3a28"/><rect y="1080" width="1200" height="8" fill="#7a5238"/>')
a('<rect x="56" y="50" width="1088" height="940" rx="10" fill="#2a1c10" opacity=".35" transform="translate(10 14)"/><rect x="56" y="50" width="1088" height="940" rx="10" fill="url(#g)"/><rect x="84" y="78" width="1032" height="884" fill="url(#r)"/>')
a(T(600, 156, 62, 'WHERE YOUR THINGS ARE', CREAM, 600, 'middle', ex='letter-spacing="7"') + T(600, 200, 30, f'store guide, for {name}', GOLD, 400, 'middle', ex='letter-spacing="2"') + f'<path d="M120 226H1080" stroke="{GOLD}" stroke-width="3"/>')
def floor(y, no, head, lines, here=False):
    a(T(172, y + 74, 104, no, GOLD, 700, 'middle') + T(262, y + 34, 46, head, CREAM, 600, ex='letter-spacing="2"')); [a(T(262, y + 84 + k * 43, 33, t, '#d8dfe8', 400)) for k, t in enumerate(lines)]
    if here: a(f'<circle cx="1036" cy="{y + 20}" r="17" fill="{RED}"/><circle cx="1036" cy="{y + 20}" r="27" fill="none" stroke="{RED}" stroke-width="4"/>' + T(998, y + 31, 31, 'your things', '#ff9a87', 600, 'end'))
    a(f'<path d="M120 {y + (184 if len(lines) == 3 else 142)}H1080" stroke="#3a4557" stroke-width="2"/>')
floor(286, '3', 'OPENSEA', ['we’re not on this floor. nice up here, though.']); floor(462, '2', 'PICTURES, ON TEZOS', ['one whole noun, framed, free. it’s waiting.', 'leave a tezos address: officenoun.xyz/wallet'])
floor(652, '1', 'COINS, ON SOLANA', ['one office noun. one team moon. two cents.', 'they’re in your wallet, under tokens. if one’s hiding,', 'look in “manage token list”.'], True)
a(T(600, 926, 30, 'coins aren’t pictures. it catches everybody once.', GOLD, 400, 'middle'))
him = lambda x, y, s, k: f'<ellipse cx="{x + 17 * s}" cy="{y + 32 * s}" rx="{12 * s}" ry="{1.7 * s}" fill="#2a1408" opacity=".45"/><image x="{x}" y="{y}" width="{32 * s}" height="{32 * s}" href="{b64(noun(k, s))}" style="image-rendering:pixelated"/>'
a(him(70, 918, 6, ('teal', 'goldfish', 'square-black')) + him(938, 918, 6, ('computerblue', 'shower', 'square-red')))
a(T(600, 1140, 34, '@officenoun', '#ffeecb', 700, 'middle', 'J') + T(600, 1180, 19, 'serial no. ' + CA, '#d9b99a', 500, 'middle', "'IBM Plex Mono'"))
with Shot() as h: im = h.svg(W, H, ''.join(o), 'guide', False)[..., :3].astype(np.float32)
im += np.random.default_rng(3).normal(0, 2.4, im.shape[:2])[..., None]; cv2.imwrite(sys.argv[2], np.clip(im, 0, 255).astype(np.uint8), [1, 90]); print(sys.argv[2], os.path.getsize(sys.argv[2]))
