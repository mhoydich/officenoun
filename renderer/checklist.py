"""somebody asked if they're missing something. we checked.   python3 checklist.py NAME out.png '[["done","label","note"], ...]' [title]"""
import json, os, sys
os.environ['SHOTDIR'] = '/tmp/wk/vend/o'; sys.path[:0] = ['/tmp/live/renderer']
import cv2, numpy as np
from punch import FACE, b64, noun, Shot, CA
NAME, OUT, ROWS = sys.argv[1], sys.argv[2], json.loads(sys.argv[3]); TITLE = sys.argv[4] if len(sys.argv) > 4 else 'missing something?'; W, H = 1200, 900; R3 = '/tmp/wk/streets3-fonts/node_modules/@fontsource/'
T = lambda x, y, z, t, fill, w=700, an='start', fam='J', ex='': f'<text x="{x}" y="{y}" font-size="{z}" font-weight="{w}" fill="{fill}" text-anchor="{an}" font-family="{fam}" {ex}>{t}</text>'
o = [FACE + f'<style>@font-face{{font-family:Hand;src:url(file://{R3}caveat/files/caveat-latin-700-normal.woff2);font-weight:700}}</style>']; a = o.append
a('''<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffc73f"/><stop offset="1" stop-color="#f59a1c"/></linearGradient><linearGradient id="bd" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a5642f"/><stop offset=".5" stop-color="#bb763a"/><stop offset="1" stop-color="#8d5122"/></linearGradient><filter id="bl" x="-20%" y="-20%" width="140%" height="150%"><feGaussianBlur stdDeviation="13"/></filter></defs><rect width="1200" height="900" fill="url(#bg)"/>''')
a(''.join(f'<path d="M{x} 0L{x - 420} 900" stroke="#fff" stroke-opacity=".10" stroke-width="46"/>' for x in range(60, 1800, 130)))
a('<g transform="rotate(-2.2 420 450)"><rect x="66" y="60" width="724" height="800" rx="26" fill="#6b3403" opacity=".45" filter="url(#bl)" transform="translate(10 20)"/><rect x="66" y="60" width="724" height="800" rx="26" fill="url(#bd)"/><rect x="98" y="116" width="660" height="712" fill="#e9e1cc" transform="rotate(.9 428 470)"/><rect x="98" y="116" width="660" height="712" fill="#fffdf6"/>')
a('<rect x="310" y="36" width="236" height="96" rx="14" fill="#c9ced8"/><rect x="310" y="96" width="236" height="36" rx="8" fill="#9aa0ad"/><circle cx="428" cy="62" r="24" fill="#8d5122"/><circle cx="428" cy="62" r="24" fill="none" stroke="#9aa0ad" stroke-width="9"/>')
a(T(136, 204, 62, TITLE, '#13204d', ex='letter-spacing="-1.5"') + T(136, 250, 29, f'{NAME} asked. we checked.', '#c92c12') + '<path d="M136 276H720" stroke="#13204d" stroke-width="4"/>')
n = len(ROWS); step = 510 / n
for i, (ok, lab, note) in enumerate(ROWS):
    y = 292 + i * step + step / 2; a(f'<rect x="138" y="{y - 27:.0f}" width="54" height="54" rx="6" fill="#fff" stroke="#13204d" stroke-width="5"/>' + (f'<path d="M150 {y:.0f}l15 17l34 -46" stroke="#c92c12" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' if ok else '') + T(222, y - 3 if note else y + 14, 40, lab, '#13204d') + (T(222, y + 31, 31, note, '#33488f', 700, 'start', 'Hand') if note else '') + (f'<path d="M136 {y + step / 2:.0f}H720" stroke="#d9d0b6" stroke-width="2"/>' if i < n - 1 else ''))
a('</g>')
a(f'<ellipse cx="972" cy="796" rx="190" ry="24" fill="#6b3403" opacity=".45"/><image x="750" y="352" width="448" height="448" href="{b64(noun(("computerblue", "pencil-tip", "square-red"), 14))}" style="image-rendering:pixelated"/>')
a('<g transform="translate(980 196)"><path d="M-172 -112H172Q190 -112 190 -94V66Q190 84 172 84H20L-36 142L-40 84H-172Q-190 84 -190 66V-94Q-190 -112 -172 -112Z" fill="#13204d"/>' + T(0, -34, 46, 'nope.', '#ffd45a', 700, 'middle') + T(0, 16, 36, 'you’ve got', '#ffeecb', 700, 'middle') + T(0, 58, 36, 'everything.', '#ffeecb', 700, 'middle') + '</g>')
a('<rect y="852" width="1200" height="48" fill="#13204d"/>' + T(28, 885, 24, 'serial no. ' + CA, '#ffd45a', 700, 'start', "'IBM Plex Mono'") + T(1172, 886, 28, '@officenoun', '#ffeecb', 700, 'end'))
with Shot() as h: im = h.svg(W, H, ''.join(o), 'check', False)[..., :3].astype(np.float32)
im += np.random.default_rng(6).normal(0, 2.6, im.shape[:2])[..., None]; cv2.imwrite(OUT, np.clip(im, 0, 255).astype(np.uint8)); print(OUT)
