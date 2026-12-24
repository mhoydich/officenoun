"""2027, so far. the world in little squares, and which of them have got to 2027.
   python3 map.py out.png OFFSET [card]     OFFSET is the last midnight that's happened (14 first, -11 last; 99 is nobody yet)"""
import sys, json, math, os
HERE = os.path.dirname(os.path.abspath(__file__)); OUT, AT = sys.argv[1], float(sys.argv[2]); WIDE = 'card' in sys.argv[3:]; KEY = next((a[4:] for a in sys.argv[3:] if a.startswith('key=')), None); USIN = next((a[3:] for a in sys.argv[3:] if a.startswith('us=')), None); sys.argv = ['x']
sys.path[:0] = [HERE]
G = json.load(open(HERE + '/grid.json')); P = {float(k): v for k, v in json.load(open(HERE + '/people.json')).items()}
from playwright.sync_api import sync_playwright
import numpy as np, cv2, base64
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/fifteen', '/tmp/live/renderer/receipts']
from show import PART, folk
NAVY, DEEP, CREAM, SUN, CORAL, MINT, PINK, RED, PAPER, SKY, BLUE = '#13204d', '#0b1533', '#ffeecb', '#ffb81f', '#ff5f3f', '#79d3bd', '#ff9fb0', '#c92c12', '#fbf8f0', '#8fb4ff', '#33488f'
W, H = (1200, 630) if WIDE else (1080, 1350)
def noun(b, a, h, g, x, y, z):
    gr = folk.grid([PART['bodies']['body-' + b]] + ([PART['accessories']['accessory-' + a]] if a else []) + [PART['heads']['head-' + h], PART['glasses']['glasses-square-' + g]]); im = np.zeros((32, 32, 4), np.uint8)
    for j in range(32):
        for i in range(32):
            if gr[j][i]: im[j, i] = [int(gr[j][i][k:k + 2], 16) for k in (4, 2, 0)] + [255]
    s = 32 * z; u = base64.b64encode(cv2.imencode('.png', cv2.resize(im, (s, s), interpolation=cv2.INTER_NEAREST))[1]).decode()
    return f'<image href="data:image/png;base64,{u}" x="{x - s // 2}" y="{y - s}" width="{s}" height="{s}" style="image-rendering:pixelated"/>'
def t(x, y, s, size, fill=CREAM, w=700, a='start', sp=0): return f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{w}" fill="{fill}" text-anchor="{a}" letter-spacing="{sp}">{s}</text>'
def world(x0, y0, w):
    """the squares. returns svg and a function from (lon, lat) to the page"""
    n = len(G['lines'][0]); u = w / n; o = {'on': [], 'new': [], 'off': []}
    for j, row in enumerate(G['lines']):
        for i, z in enumerate(row):
            if z is None: continue
            o['new' if z == AT else 'on' if z > AT else 'off'].append(f'M{x0 + i * u:.2f} {y0 + j * u:.2f}h{u * .8:.2f}v{u * .8:.2f}h-{u * .8:.2f}z')
    s = ''.join(f'<path d="{"".join(o[k])}" fill="{c}"/>' for k, c in (('off', BLUE), ('on', SUN), ('new', CREAM)))
    return s, lambda lon, lat: (x0 + (lon + 180) / G['step'] * u, y0 + (G['top'] - lat) / G['step'] * u), len(G['lines']) * u
total = sum(P.values()); pct = 100 * sum(v for k, v in P.items() if k >= AT) / total
from places import midnights
from said import SAY
names = midnights(); hours = AT + 8          # how long until it's us, from this midnight
def us(h):
    if AT > 14: return 'us'
    if h <= 0: return 'us.'
    return 'in half an hour' if h == .5 else 'in an hour' if h == 1 else f"in {int(h)}{'½' if h % 1 == .5 else ''} hours"
o = [f'<rect width="{W}" height="{H}" fill="{DEEP}"/>']
if WIDE:
    s, at, h = world(0, 172, 1200); o += [t(40, 122, '2027,', 112, CREAM, sp=-4), t(352, 122, 'so far.', 112, SUN, sp=-4), t(1160, 122, SAY[AT][0], 112, SKY if AT > 14 else CREAM, a='end', sp=-4), s]
    x, y = at(-118.4, 33.9); o += [noun('computerblue', None, 'owl', 'red', int(x) - 58, int(y) + 12, 3), t(int(x) - 58, y + 50, 'us', 34, SKY, a='middle')]
else:
    s, at, h = world(18, 470, 1044); o += [t(54, 212, '2027,', 236, CREAM, sp=-8), t(54, 412, 'so far.', 236, SUN, sp=-8), s]
    x, y = at(-118.4, 33.9); x, y = int(x), int(y); home = AT <= -8; c = SUN if home else SKY; o += [noun('computerblue', None, 'owl', 'red', x - 56, y + 12, 3)]
    if AT == 14: kx, ky = at(-157.5, 1.9); kx, ky = int(kx) + 2, int(ky) + 2; o += [f'<circle cx="{kx}" cy="{ky}" r="15" fill="none" stroke="{CREAM}" stroke-width="4"/>', t(kx + 27, ky + 11, 'here.', 34, CREAM)]
    o += [t(x - 56, y + 52, 'us', 36, c, a='middle')] if AT >= 14 else [t(x - 56, y + 52, 'us.', 36, c, a='middle')] if home else [t(54, y + 52, 'us,', 36, SKY), t(54, y + 90, USIN or us(hours), 36, SKY)]
    big, lines = SAY[KEY or AT]; big = big or (f'{pct:.0f}%' if 1 <= pct < 99 else f'{int(pct * 10) / 10}%' if pct > 99 else f'{pct:.1f}%')   # never typed by hand
    if big == 'everybody.': o += [t(54, 1062, big, 186, SUN, sp=-6)] + [t(54, 1146 + 54 * k, l, 44, CREAM, 500 if k else 700) for k, l in enumerate(lines)]
    else: o += [f'<g id="big">{t(54, 1106, big, 186, SUN if AT <= 14 else SKY, sp=-6)}</g><g id="lines">'] + [t(0, 1106 - 54 * (len(lines) - 1 - k), l, 44, CREAM, 500 if k else 700) for k, l in enumerate(lines)] + ['</g>']
    o += [f'<rect y="1240" width="{W}" height="110" fill="{NAVY}"/>', t(54, 1310, '@officenoun', 40, CREAM), t(W - 54, 1310, 'officenoun.xyz/2027', 40, CREAM, 500, 'end')]
html = f'''<style>@font-face{{font-family:J;src:url(file:///tmp/wk/presents/public/lights/jost-latin-700-normal.woff2);font-weight:700}}@font-face{{font-family:J;src:url(file:///tmp/wk/presents/public/lights/jost-latin-500-normal.woff2);font-weight:500}}body{{margin:0}}svg{{display:block;font-family:J}}</style><svg width="{W}" height="{H}" viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg">{"".join(o)}</svg>'''
open('/tmp/wk/y27/p.html', 'w').write(html)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files']); g = b.new_page(viewport={'width': W, 'height': H}); g.goto('file:///tmp/wk/y27/p.html'); g.evaluate('document.fonts.ready'); g.wait_for_timeout(250); g.evaluate('() => { const b = document.getElementById("big"), l = document.getElementById("lines"); if (b && l) { const r = b.getBBox(), w = l.getBBox().width; l.setAttribute("transform", `translate(${r.x + r.width + 34} 0)`); document.title = String(Math.round(r.x + r.width + 34 + w)); } }'); print('words end at', g.title()); g.screenshot(path=OUT); b.close()
print(OUT, f'{pct:.2f}%')
