"""we bought an ad. this is us with it.   python3 weboughtanad.py out.png"""
import os, sys, base64, random
os.environ['SHOTDIR'] = '/tmp/wk/dexad'; sys.path[:0] = ['/tmp/live/renderer/train']
import cv2, numpy as np
from art import Shot, noun
W, H = 1200, 1500; R3 = '/tmp/wk/streets3-fonts/node_modules/@fontsource/'
b64 = lambda im: 'data:image/png;base64,' + base64.b64encode(cv2.imencode('.png', im)[1]).decode()
N = lambda b, h, g, s=10: b64(noun((b, h, g), s))
ad = b64(cv2.imread('/tmp/live/public/live/cards/ad-dex-1000.png')); o = []; a = o.append; r = random.Random(4)
def who(x, y, s, spec, tilt=0): a(f'<ellipse cx="{x + s / 2}" cy="{y + s - 4}" rx="{s * .3}" ry="{s * .035}" fill="#1a0f0a" opacity=".4"/><image x="{x}" y="{y}" width="{s}" height="{s}" href="{N(*spec)}" style="image-rendering:pixelated" transform="rotate({tilt} {x + s / 2} {y + s})"/>')
a(f'''<defs><style>@font-face{{font-family:Hand;src:url(file://{R3}caveat/files/caveat-latin-700-normal.woff2);font-weight:700}}@font-face{{font-family:Seg;src:url(file:///tmp/wk/train/f/node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-600-normal.woff2);font-weight:600}}</style>
<radialGradient id="fl" cx=".5" cy=".44" r=".72"><stop offset="0" stop-color="#ffffff" stop-opacity=".34"/><stop offset=".45" stop-color="#ffffff" stop-opacity=".06"/><stop offset="1" stop-color="#0b1533" stop-opacity=".5"/></radialGradient>
<clipPath id="ph"><rect x="60" y="60" width="1080" height="1120"/></clipPath><clipPath id="sc"><path d="M362 322Q600 306 838 322Q852 520 838 760Q600 776 362 760Q348 520 362 322Z"/></clipPath>
<linearGradient id="gl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".3" stop-color="#fff" stop-opacity="0"/></linearGradient><pattern id="sl" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="1.3" fill="#1a0f00" opacity=".10"/></pattern></defs>
<rect width="{W}" height="{H}" fill="#13204d"/><rect x="14" y="18" width="1176" height="1470" fill="#000" opacity=".25"/><rect x="10" y="10" width="1180" height="1480" fill="#fdfbf4"/><g clip-path="url(#ph)"><rect x="60" y="60" width="1080" height="870" fill="#3f7f86"/>''')
for i in range(14): a(f'<rect x="{60 + i * 80}" y="60" width="2" height="820" fill="#2f666d" opacity=".55"/>')
a('<rect x="60" y="868" width="1080" height="16" fill="#e8dcc0"/><rect x="60" y="884" width="1080" height="330" fill="#a9683f"/>'); [a(f'<path d="M60 {884 + 14 + int(i ** 1.7 * 8)}H1140" stroke="#7d4627" stroke-width="{2 + i * .4}" opacity=".7"/>') for i in range(8)]
pts = [(60 + i * 90, 128 + (34 if i % 2 else 0) + 26 * ((i - 6) / 6) ** 2 * -1 + 26) for i in range(13)]; a('<path d="M60 130' + ''.join(f'Q{x - 45} {y + 40} {x} {y - 8}' for x, y in pts[1:]) + '" stroke="#17383c" stroke-width="4" fill="none"/>')
for i, (x, y) in enumerate(pts): a(f'<circle cx="{x - 45}" cy="{y + 22}" r="26" fill="{["#ffb81f", "#ff5f3f", "#ffeecb", "#ff9fb0"][i % 4]}" opacity=".22"/><circle cx="{x - 45}" cy="{y + 22}" r="10" fill="{["#ffb81f", "#ff5f3f", "#ffeecb", "#ff9fb0"][i % 4]}"/>')
# the cart from the av room
a('<g><ellipse cx="600" cy="1104" rx="330" ry="22" fill="#1a0f0a" opacity=".45"/><path d="M346 800V1082M854 800V1082" stroke="#16181f" stroke-width="20"/><rect x="316" y="798" width="568" height="24" rx="5" fill="#23262f"/><rect x="330" y="1012" width="540" height="20" rx="5" fill="#23262f"/><circle cx="346" cy="1090" r="17" fill="#0c0d11"/><circle cx="854" cy="1090" r="17" fill="#0c0d11"/><circle cx="346" cy="1090" r="6" fill="#8a8d96"/><circle cx="854" cy="1090" r="6" fill="#8a8d96"/>')
a('<rect x="440" y="946" width="320" height="66" rx="6" fill="#30333d"/><rect x="456" y="962" width="150" height="20" rx="3" fill="#15171c"/><rect x="636" y="960" width="106" height="36" rx="4" fill="#0a1512"/><text x="689" y="988" font-family="Seg" font-weight="600" font-size="28" fill="#6dffb0" text-anchor="middle">10:28</text></g>')
# the television
a('<rect x="318" y="270" width="564" height="532" rx="34" fill="#2a2d36"/><rect x="330" y="282" width="540" height="508" rx="26" fill="#3a3e4a"/><rect x="340" y="300" width="520" height="482" rx="40" fill="#101218"/>')
a(f'<g clip-path="url(#sc)"><image x="348" y="300" width="504" height="504" href="{ad}" preserveAspectRatio="xMidYMid slice"/><rect x="340" y="300" width="520" height="490" fill="url(#sl)"/><rect x="340" y="300" width="520" height="490" fill="url(#gl)"/></g>')
# the bow
a('<g transform="translate(600 262)"><path d="M0 0C-60 -92 -176 -104 -178 -40C-180 26 -70 34 0 6Z" fill="#e0321a"/><path d="M0 0C60 -92 176 -104 178 -40C180 26 70 34 0 6Z" fill="#e0321a"/><path d="M-18 -8C-70 -62 -142 -72 -146 -38C-148 0 -70 10 -14 2Z" fill="#a81f0d"/><path d="M18 -8C70 -62 142 -72 146 -38C148 0 70 10 14 2Z" fill="#a81f0d"/><path d="M-10 8L-84 38L-62 44L-58 66L8 14ZM10 8L84 38L62 44L58 66L-8 14Z" fill="#c92813"/><rect x="-32" y="-26" width="64" height="52" rx="16" fill="#ff4b2e"/><path d="M-14 -22Q-8 0 -14 22M12 -22Q6 0 12 22" stroke="#c92813" stroke-width="4" fill="none"/></g>')
for x, y, s, sp, t in [(40, 560, 330, ('teal', 'mug', 'square-black'), 0), (830, 552, 336, ('red', 'cat', 'square-yellow-saturated'), 0), (96, 872, 300, ('gold', 'frog', 'square-red'), -3), (806, 878, 296, ('computerblue', 'cake', 'square-black'), 3)]: who(x, y, s, sp, t)
a('<rect x="60" y="60" width="1080" height="1120" fill="url(#fl)"/></g>')
a('<text x="600" y="1268" font-family="Hand" font-weight="700" font-size="92" fill="#13204d" text-anchor="middle">we bought an ad. this is us with it.</text><text x="600" y="1340" font-size="34" font-weight="500" fill="#13204d" text-anchor="middle">on tonight: dexscreener, the solana page. if you spot it, send a picture.</text><text x="600" y="1388" font-size="34" font-weight="700" fill="#c92c12" text-anchor="middle">the first one gets framed.</text>')
a('<text x="70" y="1458" font-family="Seg" font-weight="600" font-size="25" fill="#33488f">8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu</text><text x="1130" y="1458" font-size="30" font-weight="700" fill="#13204d" text-anchor="end">@officenoun</text>')
with Shot() as s: im = s.svg(W, H, ''.join(o), 'ad', False)
im = im[..., :3].copy(); g = np.random.default_rng(3).normal(0, 3.2, im.shape[:2]).astype(np.float32); m = np.zeros(im.shape[:2], np.float32); m[60:1180, 60:1140] = 1; im = np.clip(im.astype(np.float32) + (g * m)[..., None], 0, 255).astype(np.uint8)
cv2.imwrite(sys.argv[1], im); print(sys.argv[1], os.path.getsize(sys.argv[1]))
