"""a fortune cookie from the machine, cracked open for somebody.   python3 cookie.py NAME POSTID "the fortune" "7 16 24" out.png"""
import hashlib, os, random, sys, textwrap
os.environ['SHOTDIR'] = '/tmp/wk/vend/o'; sys.path[:0] = ['/tmp/live/renderer']
import cv2, numpy as np
from punch import FACE, b64, noun, Shot, CA
NAME, PID, SAY, NUM, OUT = sys.argv[1:6]; q = hashlib.sha256(PID.encode()).digest(); r = random.Random(q); W, H = 1200, 900; R3 = '/tmp/wk/streets3-fonts/node_modules/@fontsource/'
BG, CK = r.choice([('#c92c12', '#a81f0a'), ('#13204d', '#0b1533'), ('#2c8f7c', '#1f6d5e'), ('#ffb81f', '#ec9d00'), ('#b06fd0', '#9353b4'), ('#e8748a', '#cf5570')])
T = lambda x, y, z, t, fill, w=700, an='start', fam='J', ex='': f'<text x="{x}" y="{y}" font-size="{z}" font-weight="{w}" fill="{fill}" text-anchor="{an}" font-family="{fam}" {ex}>{t}</text>'
o = [FACE]; a = o.append; dark = '#13204d' if BG in ('#ffb81f',) else '#ffeecb'
a(f'''<defs><pattern id="ck" width="120" height="120" patternUnits="userSpaceOnUse"><rect width="120" height="120" fill="{BG}"/><rect width="60" height="120" fill="{CK}" opacity=".55"/><rect width="120" height="60" fill="{CK}" opacity=".55"/></pattern>
<radialGradient id="lt" cx=".3" cy=".2" r="1"><stop offset="0" stop-color="#fff" stop-opacity=".26"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".32"/></radialGradient>
<linearGradient id="c1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd78a"/><stop offset=".5" stop-color="#eeb04c"/><stop offset="1" stop-color="#b87420"/></linearGradient><linearGradient id="c2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a5214"/><stop offset="1" stop-color="#d99a3d"/></linearGradient>
<filter id="bl" x="-40%" y="-80%" width="180%" height="260%"><feGaussianBlur stdDeviation="17"/></filter><filter id="b2" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="6"/></filter></defs><rect width="1200" height="900" fill="url(#ck)"/><rect width="1200" height="900" fill="url(#lt)"/>''')
# the plate
a('<ellipse cx="560" cy="470" rx="520" ry="300" fill="#000" opacity=".38" filter="url(#bl)"/><ellipse cx="548" cy="440" rx="508" ry="292" fill="#f4efe2"/><ellipse cx="548" cy="434" rx="508" ry="290" fill="#fffdf6"/><ellipse cx="548" cy="440" rx="392" ry="212" fill="#efe8d6"/><ellipse cx="548" cy="446" rx="386" ry="206" fill="#fbf7ea"/>' + ''.join(f'<ellipse cx="548" cy="434" rx="{x}" ry="{y}" fill="none" stroke="#c92c12" stroke-width="{w}"/>' for x, y, w in ((484, 274, 7), (468, 262, 2))))
def half(cx, cy, rot, fl):
    s = f'<g transform="translate({cx} {cy}) rotate({rot}) scale({fl} 1)">'
    s += '<path d="M-14 66Q-6 -10 40 -44Q62 -66 96 -82Q176 -92 214 -8Q230 40 186 92Q150 118 112 84Q84 54 52 74Q18 92 -14 66Z" fill="url(#c1)" stroke="#8f5710" stroke-width="5" stroke-linejoin="round"/>'
    s += '<path d="M-14 66Q-6 -10 40 -44L30 -20L44 -6L22 14L34 32L10 44L14 58Z" fill="url(#c2)" stroke="#8f5710" stroke-width="4" stroke-linejoin="round"/><path d="M92 -62Q160 -72 192 -10" stroke="#fff2c4" stroke-width="11" fill="none" stroke-linecap="round" opacity=".85"/><path d="M112 84Q120 40 162 14" stroke="#9c6016" stroke-width="6" fill="none" stroke-linecap="round" opacity=".75"/>'
    return s + ''.join(f'<circle cx="{x}" cy="{y}" r="{z}" fill="#9c6016" opacity=".5"/>' for x, y, z in ((70, -30, 3), (124, -34, 2.4), (150, 40, 3), (88, 20, 2.2), (176, 8, 2.6), (60, 44, 2.6))) + '</g>'
a('<ellipse cx="330" cy="352" rx="190" ry="40" fill="#5c3a10" opacity=".4" filter="url(#b2)"/><ellipse cx="742" cy="330" rx="190" ry="40" fill="#5c3a10" opacity=".4" filter="url(#b2)"/>' + half(398, 252, -10, -1) + half(640, 240, 12, 1))
for i in range(26): x, y, z = 548 + r.gauss(0, 130), 372 + r.gauss(0, 46), r.uniform(3, 11); a(f'<path d="M{x:.0f} {y:.0f}l{z:.1f} {-z * .5:.1f}l{z * .6:.1f} {z * .9:.1f}l{-z * 1.1:.1f} {z * .4:.1f}z" fill="{r.choice(["#e8a740", "#c98429", "#f6cc7a"])}"/>')
# the slip
L = textwrap.wrap(SAY, 26); z = {1: 62, 2: 58, 3: 48}.get(len(L), 41); h = 92 + len(L) * (z + 7) + 64; y0 = 470 if len(L) < 4 else 452
a(f'<g transform="rotate(-3.2 500 {y0 + h / 2})"><rect x="96" y="{y0}" width="820" height="{h}" fill="#3a1c05" opacity=".45" filter="url(#b2)" transform="translate(8 14)"/><path d="M96 {y0}H916V{y0 + h}H96Z" fill="#fffef8"/><path d="M96 {y0}H916" stroke="#e4dcc4" stroke-width="3"/><path d="M364 {y0}V{y0 + h}M640 {y0}V{y0 + h}" stroke="#d9d0b6" stroke-width="2" opacity=".75"/>' + T(132, y0 + 48, 27, f'for {NAME}', '#c92c12') + T(880, y0 + 48, 25, 'office noun', '#8a8f9c', 700, 'end')
  + ''.join(T(506, y0 + 62 + (i + 1) * (z + 7) - 8, z, l, '#13204d', 700, 'middle') for i, l in enumerate(L)) + T(506, y0 + h - 22, 27, f'your numbers: {NUM}', '#c92c12', 700, 'middle', "'IBM Plex Mono'") + '</g>')
# the takeaway box, with the serial number on it, and whoever brought it
a(f'<g transform="translate(1032 176)"><ellipse cx="4" cy="112" rx="112" ry="18" fill="#000" opacity=".4"/><path d="M-84 -28H84L62 108H-62Z" fill="#fffdf6"/><path d="M-84 -28L-52 -78L0 -48L52 -78L84 -28Z" fill="#efe8d6"/><path d="M-84 -28L-52 -78L0 -48L-10 -28Z" fill="#fffdf6"/><path d="M-60 -30Q0 -170 60 -30" stroke="#9aa0ad" stroke-width="5" fill="none"/>' + T(0, 22, 36, 'office', '#c92c12', 700, 'middle') + T(0, 56, 36, 'noun', '#c92c12', 700, 'middle') + '<path d="M-50 74H50" stroke="#c92c12" stroke-width="4"/></g>')
G = r.choice([('red', 'nigiri', 'square-black'), ('gold', 'chefhat', 'square-red'), ('teal', 'porkbao', 'square-black'), ('computerblue', 'noodles', 'square-red'), ('green', 'panda', 'square-red'), ('orange', 'teapot' if False else 'mug', 'square-black'), ('purple', 'cookie', 'square-red'), ('blue-sky', 'goldfish', 'square-black')])
a(f'<ellipse cx="1036" cy="796" rx="124" ry="18" fill="#000" opacity=".42"/><image x="874" y="478" width="320" height="320" href="{b64(noun(G, 10))}" style="image-rendering:pixelated"/>')
a('<rect y="834" width="1200" height="66" fill="#0b1533"/>' + T(30, 875, 24, CA, '#ffd45a', 700, 'start', "'IBM Plex Mono'") + T(1172, 876, 28, '@officenoun', '#ffeecb', 700, 'end') + T(720, 875, 23, 'fortune, C2. it’s flour.', '#8fb4ff'))
with Shot() as s: im = s.svg(W, H, ''.join(o), 'cookie', False)[..., :3].astype(np.float32)
im += np.random.default_rng(4).normal(0, 2.8, im.shape[:2])[..., None]; cv2.imwrite(OUT, np.clip(im, 0, 255).astype(np.uint8)); print(OUT)
