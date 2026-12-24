"""field notes on the ad.   python3 fieldnotes.py out.png"""
import os, random, sys
os.environ['SHOTDIR'] = '/tmp/wk/frame'; sys.path[:0] = ['/tmp/live/renderer']
import cv2, numpy as np
from punch import FACE, b64, noun, Shot
W, H = 1200, 900; r = random.Random(8); R3 = '/tmp/wk/streets3-fonts/node_modules/@fontsource/'
ad = b64(cv2.resize(cv2.imread('/tmp/live/public/live/cards/ad-dex-1000.png'), (500, 500), interpolation=cv2.INTER_AREA))
INK, PEN = '#2b2a33', '#5a5560'
T = lambda x, y, z, t, fill=INK, an='start', ex='': f'<text x="{x}" y="{y}" font-size="{z}" font-weight="700" fill="{fill}" text-anchor="{an}" font-family="Hand" {ex}>{t}</text>'
o = [FACE + f"<style>@font-face{{font-family:Hand;src:url(file://{R3}caveat/files/caveat-latin-700-normal.woff2);font-weight:700}}</style>"]; a = o.append
a('<defs><filter id="p" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5"/></filter><linearGradient id="gut" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5a4320" stop-opacity="0"/><stop offset=".5" stop-color="#5a4320" stop-opacity=".42"/><stop offset="1" stop-color="#5a4320" stop-opacity="0"/></linearGradient></defs><rect width="1200" height="900" fill="#6b4a30"/>')
for i in range(8): a(f'<path d="M0 {60 + i * 112}q300 {r.randint(-14, 14)} 600 0t600 0" stroke="#573a24" stroke-width="5" fill="none"/>')
a('<g transform="rotate(-1.2 600 450)"><rect x="58" y="62" width="1100" height="790" rx="14" fill="#000" opacity=".4"/><rect x="44" y="44" width="1112" height="796" rx="16" fill="#2f4a3a"/><rect x="60" y="56" width="1080" height="770" rx="8" fill="#f6eed6"/>')
for j in range(26): a(''.join(f'<circle cx="{84 + i * 30}" cy="{80 + j * 29}" r="1.7" fill="#b9ab84"/>' for i in range(36)))
# left page: the animal
a('<g transform="translate(34 0)">'); a('<g filter="url(#p)" fill="none" stroke="#5a5560" stroke-width="5"><path d="M196 470V604M232 470V596M366 470V604M402 470V596" /><path d="M432 292q58 8 50 92l-10 24l22 -2z"/>' + ''.join(f'<path d="M{150 + i * 26} {612 + r.randint(-6, 8)}l{r.randint(-8, 8)} -{r.randint(20, 58)}" stroke-width="3"/>' for i in range(14)) + '</g>')
a(f'<rect x="166" y="212" width="272" height="272" fill="#2b1a20"/><image x="173" y="219" width="258" height="258" href="{ad}" opacity=".93"/></g>')
a('<g filter="url(#p)" stroke="#c92c12" stroke-width="3.5" fill="none"><path d="M126 252L190 268M128 408L190 392M524 232L482 268M536 560L446 560"/></g>' + T(76, 236, 31, 'calm eyes', '#c92c12') + T(76, 440, 31, 'says it’s', '#c92c12') + T(76, 470, 31, 'at work', '#c92c12') + T(500, 216, 34, 'tail?', '#c92c12') + T(462, 602, 32, 'four legs', '#c92c12'))
a(T(92, 134, 62, 'the ad') + T(238, 134, 34, '(adus officialis)', PEN) + T(92, 700, 36, 'fig. 1. drawn from memory.', PEN) + T(92, 742, 36, 'the artist has not seen one.', PEN))
# right page: what we know
a('<rect x="560" y="56" width="80" height="770" fill="url(#gut)"/>'); y = 132
for t, c in (('habitat: solana, near the top', INK), ('comes out at night. 10:28 pm', INK), ('about 20,000 expected', INK), ('confirmed sightings: 1', '#c92c12'), ('gets on with cats (see prints)', INK), ('does not bite', INK), ('do not feed', INK)): a(f'<circle cx="664" cy="{y - 13}" r="6" fill="{c}"/>' + T(684, y, 40, t, c)); y += 64
paw = '<g fill="#7a5a44" opacity=".8"><ellipse rx="17" ry="14"/><ellipse cx="-19" cy="-19" rx="6.5" ry="9"/><ellipse cx="-7" cy="-27" rx="6.5" ry="9.5"/><ellipse cx="7" cy="-27" rx="6.5" ry="9.5"/><ellipse cx="19" cy="-19" rx="6.5" ry="9"/></g>'
for i, (x, yy, q) in enumerate(((676, 776, 66), (730, 716, 58), (798, 744, 70), (858, 690, 62), (930, 716, 74), (992, 664, 66), (1064, 690, 76))): a(f'<g transform="translate({x} {yy}) rotate({q}) scale(1.05)">{paw}</g>')
a(T(664, 812, 32, 'a cat went by. it was fine.', PEN) + '</g>')
a('<g transform="translate(1000 40) rotate(6)"><rect width="150" height="46" fill="#ffd98a" opacity=".85"/></g><g transform="translate(40 34) rotate(-24)"><rect width="140" height="42" fill="#ffd98a" opacity=".85"/></g>')
a('<g transform="translate(1016 846) rotate(-7)"><rect x="-300" y="-10" width="330" height="20" fill="#ffb81f"/><rect x="-300" y="-10" width="330" height="7" fill="#ffd05a"/><path d="M30 -10L76 0L30 10Z" fill="#f0d9b0"/><path d="M62 -3.5L76 0L62 3.5Z" fill="#2b2a33"/><rect x="-330" y="-10" width="30" height="20" fill="#c9ced8"/><rect x="-354" y="-10" width="26" height="20" rx="5" fill="#ff9fb0"/></g>')
a('<text x="26" y="882" font-size="27" font-weight="700" fill="#ffeecb">@officenoun</text>')
with Shot() as h: im = h.svg(W, H, ''.join(o), 'notes', False)[..., :3].astype(np.float32)
im += np.random.default_rng(2).normal(0, 3, im.shape[:2])[..., None]; cv2.imwrite(sys.argv[1], np.clip(im, 0, 255).astype(np.uint8)); print(sys.argv[1], os.path.getsize(sys.argv[1]))
