"""winnie-the-pooh, 1926: a. a. milne's words and e. h. shepard's drawings, from project gutenberg's edition. public domain in the united states.
the drawings are his, redrawn in nothing but size and ink colour, with one of ours standing in them.   python3 book.py [woozle breakfast]"""
import sys, os, base64
sys.path[:0] = ['/tmp/live/renderer']; os.chdir('/tmp/live/renderer'); os.makedirs('/tmp/hi', exist_ok=True)
from calls import *
from PIL import Image
import cv2, numpy as np
W, H = 1600, 2000; PAGE, SEPIA, OX = '#fbf1da', '#2c2017', '#b3261a'; TY = '/home/claude/pc-two/public/printer/type/'
b64 = lambda p: base64.b64encode(open(p, 'rb').read()).decode()
FONT = f"<style>@font-face{{font-family:Bod;font-weight:700;src:url(data:font/ttf;base64,{b64(TY+'bodoni-moda-700.ttf')})}}@font-face{{font-family:Bod;font-weight:500;font-style:italic;src:url(data:font/ttf;base64,{b64(TY+'bodoni-moda-500-italic.ttf')})}}</style>"
B = lambda x, y, s, z, c=SEPIA, a='start', it=False, sp=0: f'<text x="{x}" y="{y}" font-family="Bod" font-weight="{500 if it else 700}" font-style="{"italic" if it else "normal"}" font-size="{z}" fill="{c}" text-anchor="{a}" letter-spacing="{sp}">{s}</text>'
def ink(n, w, c=SEPIA, box=None):
    """his line, big enough to print: the scan's enlarged and its edges are smoothed, and nothing's added"""
    g = cv2.imread(f'/tmp/pd/gut/illus{n}.jpg', 0); g = g if box is None else g[box[1]:box[3], box[0]:box[2]]; k = 8; a = cv2.resize(255 - g, None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC).astype(np.float32); a = cv2.GaussianBlur(a, (0, 0), k * .52); a = np.clip((a - 104) / 46, 0, 1)
    a = cv2.resize(a, (w * 1, round(w * g.shape[0] / g.shape[1])), interpolation=cv2.INTER_AREA); o = np.zeros(a.shape + (4,), np.uint8); o[:, :, 0], o[:, :, 1], o[:, :, 2] = int(c[5:7], 16), int(c[3:5], 16), int(c[1:3], 16); o[:, :, 3] = (a * 255).astype(np.uint8)
    ok, b = cv2.imencode('.png', o); return 'data:image/png;base64,' + base64.b64encode(b).decode(), a.shape[0]
def page(): return [FONT, R(0, 0, W, H, PAGE), f'<rect x="44" y="44" width="{W-88}" height="{H-88}" fill="none" stroke="{SEPIA}" stroke-width="5"/><rect x="58" y="58" width="{W-116}" height="{H-116}" fill="none" stroke="{SEPIA}" stroke-width="1.6"/>']
foot = lambda a: [B(100, H - 98, a, 37, '#7b6a55', it=True), T(W - 100, H - 98, '@officenoun', 38, 700, OX, 'end', sp=-.8)]
def woozle():
    d, h = ink(30, 1290); s = page() + [B(800, 190, 'chapter three', 70, OX, 'middle', True)]
    for i, l in enumerate(('they followed', 'the tracks round a tree.', 'every time round,', 'there were more.')): s += [B(800, 350 + i * 136, l, 128, SEPIA, 'middle', sp=-3)]
    x, y = 90, 860; s += [f'<image href="{d}" x="{x}" y="{y}" width="1290" height="{h}"/>']
    z = 12; nx, ny = 1130, 846; s += [im('chart-bars', 'red', 'black', nx, ny, z)]                     # one of ours, going round as well
    sq = lambda a, b, r=0: f'<rect x="{a}" y="{b}" width="34" height="17" fill="{SEPIA}" transform="rotate({r} {a} {b})"/>'
    s += [sq(1180 - i * 74 - (i % 2) * 6, 1262 + i * 30 + (i % 2) * 34, -20) for i in range(0)] + [sq(nx + 330 + 0 * i, ny + 368 + 14 * i, 0) for i in range(0)]
    s += [B(800, 1800, 'it was them.', 214, OX, 'middle', True, -4)] + foot('winnie-the-pooh, 1926. drawn by e. h. shepard.'); return s
def breakfast():
    d, h = ink(112, 1360); s = page() + [f'<defs><clipPath id="hz"><rect x="0" y="0" width="1600" height="655"/></clipPath></defs><circle cx="962" cy="738" r="203" fill="#ffc94d" clip-path="url(#hz)"/>', f'<image href="{d}" x="120" y="420" width="1360" height="{h}"/>']
    s += [B(800, 236, '“what’s the first thing', 104, SEPIA, 'middle', sp=-2), B(800, 352, 'you say to yourself?”', 104, SEPIA, 'middle', sp=-2)]
    return s + [B(800, 1330, '“what’s for breakfast?”', 104, SEPIA, 'middle', sp=-2), B(800, 1470, '“i wonder what’s going to', 84, SEPIA, 'middle', sp=-1.6), B(800, 1566, 'happen exciting today?”', 84, SEPIA, 'middle', sp=-1.6), B(800, 1764, '“it’s the same thing.”', 140, OX, 'middle', True, -3)] + foot('winnie-the-pooh, 1926. drawn by e. h. shepard.')
A = dict(woozle=woozle, breakfast=breakfast)
if __name__ == '__main__':
    q = sys.argv[1:] or list(A); shoot([(svg(''.join(A[k]()), W, H), W, H, f'/tmp/hi/b-{k}.big.png') for k in q])
    for k in q: a = Image.open(f'/tmp/hi/b-{k}.big.png').convert('RGB'); a.resize((1080, 1350), Image.LANCZOS).save(f'/tmp/hi/b-{k}.png'); a.resize((720, 900), Image.LANCZOS).save(f'/tmp/hi/b-{k}.jpg', quality=88)
    o = Image.new('RGB', (740 * len(q), 900), '#fff'); [o.paste(Image.open(f'/tmp/hi/b-{k}.jpg'), (i * 740, 0)) for i, k in enumerate(q)]; o.save('/tmp/hi/b-all.jpg', quality=86)
