"""the pictures for the last train home: skies, hills, towns, platforms and the carriage itself. everything is drawn once, as wide strips, and the train does the rest."""
import sys, os, math, random, glob, base64
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/fifteen', '/tmp/live/renderer/receipts']
import numpy as np, cv2
from show import PART, folk
from playwright.sync_api import sync_playwright
WX, WY, WW, WH, HZ = 40, 92, 1200, 388, 292                                       # the window, and where the horizon is in it
J = '/tmp/wk/tickets/f/node_modules/@fontsource/'; G = '/tmp/wk/train/f/node_modules/@fontsource/'; TMP = os.environ.get('SHOTDIR', '/tmp/wk/train')
CSS = ''.join(f"@font-face{{font-family:J;src:url(file://{J}{p});font-weight:{w};unicode-range:{u}}}" for p, w, u in [(f'jost/files/jost-latin-ext-{w}-normal.woff2', w, 'U+0100-024F,U+1E00-1EFF,U+20A0-20CF') for w in (500, 700)] + [(f'jost/files/jost-latin-{w}-normal.woff2', w, 'U+0000-00FF,U+2000-206F,U+2116,U+2190-21FF') for w in (500, 700)])
LINKS = ''.join(f'<link rel="stylesheet" href="file://{f}">' for d, names in ((G, ['yuji-syuku', 'ma-shan-zheng', 'lxgw-wenkai-tc', 'gowun-batang', 'playfair-display', 'charmonman', 'tiro-bangla', 'yatra-one', 'gfs-didot', 'cormorant-garamond']), (J, ['be-vietnam-pro', 'kanit', 'mukta'])) for n in names for f in sorted(glob.glob(f'{d}{n}/index.css') + glob.glob(f'{d}{n}/700.css') + glob.glob(f'{d}{n}/500.css') + glob.glob(f'{d}{n}/500-italic.css') + glob.glob(f'{d}{n}/400-italic.css')))
class Shot:
    def __enter__(s): s.p = sync_playwright().start(); s.b = s.p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files']); return s
    def __exit__(s, *a): s.b.close(); s.p.stop()
    def svg(s, w, h, body, name, clear=True):
        g = s.b.new_page(viewport={'width': int(w), 'height': int(h)}); f = f'{TMP}/_{name}.html'
        open(f, 'w').write(f'<meta charset="utf-8">{LINKS}<style>{CSS}body{{margin:0;background:transparent}}svg{{display:block;font-family:J}}</style><svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}">{body}</svg>'); g.goto('file://' + f); g.evaluate('document.fonts.ready'); g.wait_for_timeout(120); o = f'{TMP}/_{name}.png'; g.screenshot(path=o, omit_background=clear); g.close(); os.remove(f)
        a = cv2.imread(o, -1); os.remove(o); return a if clear else a[..., :3]
def noun(spec, s):
    b, h, g = spec; gr = folk.grid([PART['bodies']['body-' + b], PART['heads']['head-' + h], PART['glasses']['glasses-' + g]]); im = np.zeros((32, 32, 4), np.uint8)
    for j in range(32):
        for i in range(32):
            if gr[j][i]: im[j, i] = [int(gr[j][i][k:k + 2], 16) for k in (4, 2, 0)] + [255]
    return cv2.resize(im, (32 * s, 32 * s), interpolation=cv2.INTER_NEAREST)
hexmix = lambda a, b, k: '#' + ''.join(f'{int(int(a[i:i + 2], 16) * (1 - k) + int(b[i:i + 2], 16) * k):02x}' for i in (1, 3, 5))
# ---- skies: one printed gradient with the clouds cut out of it, four times over as the light goes
def sky(p, seed):
    r = random.Random(seed); a, b, c, cl = p; o = [f'<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{a}"/><stop offset=".46" stop-color="{b}"/><stop offset=".76" stop-color="{c}"/><stop offset="1" stop-color="{c}"/></linearGradient><linearGradient id="k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{cl}" stop-opacity=".95"/><stop offset="1" stop-color="{cl}" stop-opacity=".15"/></linearGradient></defs><rect width="{WW}" height="{WH}" fill="url(#g)"/>']
    for i in range(9):                                                                 # the long flat clouds of a woodblock print
        y = 60 + i * 25 + r.randint(-8, 8); x = r.randint(-200, 1000); w = r.randint(260, 620); h = r.randint(9, 17); o.append(f'<path d="M{x} {y}h{w}a{h / 2} {h / 2} 0 0 1 0 {h}h{-w * .36:.0f}a{h / 2} {h / 2} 0 0 0 0 {h}h{w * .22:.0f}a{h / 2} {h / 2} 0 0 1 0 {h}h{-w * .62:.0f}a{h / 2} {h / 2} 0 0 1 0 {-h}h{-w * .24:.0f}a{h / 2} {h / 2} 0 0 1 0 {-2 * h}Z" fill="url(#k)" opacity="{.75 - i * .05:.2f}"/>')
    return ''.join(o)
# ---- things to look at. every one is a silhouette with a lighter foot, as if there were mist
def ridge(w, y, amp, seed, c, foot, h, step=46, rough=.5):
    r = random.Random(seed); n = int(w / step) + 1; v = [0.] * (n + 1)
    for k, a in ((3, 1.), (7, .5), (17, .24), (41, .1 * rough * 2)):
        ph = r.random() * 6.28
        for i in range(n + 1): v[i] += a * math.sin(i / n * 6.2832 * k + ph)
    pts = ' '.join(f'L{i * step} {y - amp * (v[i] * .5 + .5):.1f}' for i in range(n + 1)); return f'<linearGradient id="r{seed}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{c}"/><stop offset="1" stop-color="{foot}"/></linearGradient><path d="M0 {h}{pts}L{w} {h}Z" fill="url(#r{seed})"/>'
def blocks(x0, x1, base, lo, hi, seed, c, lit, w=(34, 92), gap=(0, 14), win=(7, 9, 15, 19), chance=.4, tank=.25):
    r = random.Random(seed); o = []; x = x0
    while x < x1:
        bw, bh = r.randint(*w), r.randint(lo, hi); k = hexmix(c, '#000000', r.random() * .18); o.append(f'<rect x="{x}" y="{base - bh}" width="{bw}" height="{bh}" fill="{k}"/>')
        if r.random() < tank: o.append(f'<rect x="{x + bw * .3:.0f}" y="{base - bh - 10}" width="{bw * .32:.0f}" height="10" fill="{k}"/>')
        if r.random() < .3: o.append(f'<path d="M{x + bw * .7:.0f} {base - bh}v-{r.randint(12, 30)}" stroke="{k}" stroke-width="2"/>')
        ww, wh, dx, dy = win
        for j in range(base - bh + 9, base - 8, dy): o.append(''.join(f'<rect x="{i}" y="{j}" width="{ww}" height="{wh}" fill="{lit}" opacity="{r.choice([1, .85, .6])}"/>' for i in range(x + 7, x + bw - ww - 3, dx) if r.random() < chance))
        x += bw + r.randint(*gap)
    return ''.join(o)
def houses(x0, x1, base, seed, wall, roof, lit, s=1.):
    r = random.Random(seed); o = []; x = x0
    while x < x1:
        w, h = r.randint(90, 170) * s, r.randint(38, 62) * s; p = r.randint(26, 40) * s; k = hexmix(wall, '#000000', r.random() * .2); o.append(f'<rect x="{x:.0f}" y="{base - h:.0f}" width="{w:.0f}" height="{h:.0f}" fill="{k}"/><path d="M{x - 12 * s:.0f} {base - h + 3:.0f}L{x + w * .22:.0f} {base - h - p:.0f}H{x + w * .78:.0f}L{x + w + 12 * s:.0f} {base - h + 3:.0f}Z" fill="{roof}"/>')
        for i in range(int(w // (34 * s))):
            if r.random() < .62: o.append(f'<rect x="{x + 12 * s + i * 34 * s:.0f}" y="{base - h + 13 * s:.0f}" width="{17 * s:.0f}" height="{19 * s:.0f}" fill="{lit}"/>')
        x += w + r.randint(6, 60) * s
    return ''.join(o)
def trees(x0, x1, base, seed, c, lo=26, hi=62, gap=(16, 90)):
    r = random.Random(seed); o = []; x = x0
    while x < x1: h = r.randint(lo, hi); o.append(f'<path d="M{x} {base}v-{h * .5:.0f}" stroke="{c}" stroke-width="5"/><ellipse cx="{x}" cy="{base - h * .72:.0f}" rx="{h * .42:.0f}" ry="{h * .5:.0f}" fill="{c}"/><ellipse cx="{x + h * .3:.0f}" cy="{base - h * .56:.0f}" rx="{h * .3:.0f}" ry="{h * .34:.0f}" fill="{c}"/>'); x += r.randint(*gap)
    return ''.join(o)
def pines(x0, x1, base, seed, c, lo=40, hi=96, gap=(24, 120)):
    r = random.Random(seed); o = []; x = x0
    while x < x1: h = r.randint(lo, hi); o.append(f'<path d="M{x} {base}V{base - h * .4:.0f}" stroke="{c}" stroke-width="6"/>' + ''.join(f'<path d="M{x - h * (.42 - .1 * k):.0f} {base - h * (.22 + .24 * k):.0f}L{x} {base - h * (.62 + .22 * k):.0f}L{x + h * (.42 - .1 * k):.0f} {base - h * (.22 + .24 * k):.0f}Z" fill="{c}"/>' for k in range(3))); x += r.randint(*gap)
    return ''.join(o)
def palms(x0, x1, base, seed, c, lo=90, hi=180, gap=(60, 260)):
    r = random.Random(seed); o = []; x = x0
    while x < x1:
        h = r.randint(lo, hi); b = r.randint(-18, 18); tx, ty = x + b, base - h; o.append(f'<path d="M{x} {base}Q{x + b * 1.4:.0f} {base - h * .5:.0f} {tx} {ty}" stroke="{c}" stroke-width="6" fill="none"/>')
        for k in range(9): t = -2.9 + k * .33; l = h * .36; ex, ey = tx + l * math.cos(t), ty + l * .8 * math.sin(t) + l * .34; o.append(f'<path d="M{tx} {ty}Q{tx + l * .55 * math.cos(t):.0f} {ty + l * .8 * math.sin(t) - 5:.0f} {ex:.0f} {ey:.0f}Q{tx + l * .5 * math.cos(t):.0f} {ty + l * .55 * math.sin(t) + 4:.0f} {tx} {ty}" fill="{c}"/>')
        x += r.randint(*gap)
    return ''.join(o)
fuji = lambda x, base, c, snow, s=1.: f'<linearGradient id="fu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{c}"/><stop offset="1" stop-color="{hexmix(c, "#f3b08c", .75)}"/></linearGradient><path d="M{x - 430 * s} {base}C{x - 220 * s} {base - 40 * s} {x - 110 * s} {base - 160 * s} {x - 44 * s} {base - 208 * s}L{x - 20 * s} {base - 203 * s}L{x + 4 * s} {base - 210 * s}L{x + 40 * s} {base - 205 * s}C{x + 118 * s} {base - 150 * s} {x + 230 * s} {base - 36 * s} {x + 450 * s} {base}Z" fill="url(#fu)"/><path d="M{x - 44 * s} {base - 208 * s}L{x - 20 * s} {base - 203 * s}L{x + 4 * s} {base - 210 * s}L{x + 40 * s} {base - 205 * s}C{x + 66 * s} {base - 184 * s} {x + 84 * s} {base - 166 * s} {x + 104 * s} {base - 146 * s}L{x + 78 * s} {base - 150 * s}L{x + 60 * s} {base - 128 * s}L{x + 34 * s} {base - 156 * s}L{x + 8 * s} {base - 122 * s}L{x - 18 * s} {base - 154 * s}L{x - 46 * s} {base - 130 * s}L{x - 66 * s} {base - 152 * s}L{x - 96 * s} {base - 148 * s}C{x - 78 * s} {base - 172 * s} {x - 62 * s} {base - 192 * s} {x - 44 * s} {base - 208 * s}Z" fill="{snow}"/>'
lattice = lambda x, base, h, c, c2: f'<path d="M{x - h * .15:.0f} {base}Q{x - h * .035:.0f} {base - h * .42:.0f} {x - 3} {base - h * .9:.0f}H{x + 3}Q{x + h * .035:.0f} {base - h * .42:.0f} {x + h * .15:.0f} {base}H{x + h * .09:.0f}Q{x + h * .02:.0f} {base - h * .3:.0f} {x} {base - h * .62:.0f}Q{x - h * .02:.0f} {base - h * .3:.0f} {x - h * .09:.0f} {base}Z" fill="{c}"/><path d="M{x} {base - h * .88:.0f}V{base - h}" stroke="{c}" stroke-width="3"/><rect x="{x - h * .052:.0f}" y="{base - h * .47:.0f}" width="{h * .104:.0f}" height="{h * .05:.0f}" fill="{c2}"/><rect x="{x - h * .028:.0f}" y="{base - h * .73:.0f}" width="{h * .056:.0f}" height="{h * .03:.0f}" fill="{c2}"/>' + ''.join(f'<path d="M{x - h * (.13 - .1 * k / 5):.0f} {base - h * (.06 + .075 * k):.0f}H{x + h * (.13 - .1 * k / 5):.0f}" stroke="{c}" stroke-width="2"/>' for k in range(5))
needle = lambda x, base, h, c, c2: f'<path d="M{x - 9} {base}L{x - 4} {base - h * .72:.0f}H{x + 4}L{x + 9} {base}Z" fill="{c}"/><path d="M{x} {base - h * .72:.0f}V{base - h}" stroke="{c}" stroke-width="3"/><ellipse cx="{x}" cy="{base - h * .7:.0f}" rx="{h * .062:.0f}" ry="{h * .03:.0f}" fill="{c}"/><rect x="{x - h * .05:.0f}" y="{base - h * .71:.0f}" width="{h * .1:.0f}" height="4" fill="{c2}"/>'
pearls = lambda x, base, h, c, c2: f'<path d="M{x - 20} {base}L{x - 5} {base - h * .26:.0f}M{x + 20} {base}L{x + 5} {base - h * .26:.0f}M{x} {base}V{base - h}" stroke="{c}" stroke-width="5"/><circle cx="{x}" cy="{base - h * .26:.0f}" r="{h * .085:.0f}" fill="{c2}"/><circle cx="{x}" cy="{base - h * .62:.0f}" r="{h * .058:.0f}" fill="{c2}"/><circle cx="{x}" cy="{base - h * .78:.0f}" r="{h * .02:.0f}" fill="{c}"/>'
pagodatower = lambda x, base, h, c, lit: ''.join(f'<path d="M{x - 13 - (k % 2) * 0} {base - h * (.24 + .082 * k):.0f}L{x - 19} {base - h * (.24 + .082 * (k + 1)):.0f}H{x + 19}L{x + 13} {base - h * (.24 + .082 * k):.0f}Z" fill="{c}"/><rect x="{x - 12}" y="{base - h * (.24 + .082 * (k + .62)):.0f}" width="24" height="3" fill="{lit}"/>' for k in range(8)) + f'<path d="M{x - 26} {base}L{x - 13} {base - h * .24:.0f}H{x + 13}L{x + 26} {base}Z" fill="{c}"/><path d="M{x} {base - h * .89:.0f}V{base - h}" stroke="{c}" stroke-width="5"/>'
twist = lambda x, base, h, c: f'<path d="M{x - 24} {base}C{x - 30} {base - h * .5:.0f} {x - 12} {base - h * .8:.0f} {x - 8} {base - h:.0f}L{x + 12} {base - h * .97:.0f}C{x + 16} {base - h * .7:.0f} {x + 30} {base - h * .4:.0f} {x + 24} {base}Z" fill="{c}"/>'
opener = lambda x, base, h, c, sk: f'<path d="M{x - 22} {base}L{x - 12} {base - h}H{x + 12}L{x + 24} {base}Z" fill="{c}"/><path d="M{x - 7} {base - h + 7}H{x + 7}L{x + 5} {base - h + 28}H{x - 5}Z" fill="{sk}"/>'
chedi = lambda x, base, h, c, lit: f'<path d="M{x - h * .26:.0f} {base}h{h * .52:.0f}l{-h * .05:.0f} {-h * .1:.0f}h{-h * .42:.0f}ZM{x - h * .2:.0f} {base - h * .1:.0f}C{x - h * .19:.0f} {base - h * .34:.0f} {x - h * .06:.0f} {base - h * .36:.0f} {x - h * .045:.0f} {base - h * .5:.0f}L{x} {base - h}L{x + h * .045:.0f} {base - h * .5:.0f}C{x + h * .06:.0f} {base - h * .36:.0f} {x + h * .19:.0f} {base - h * .34:.0f} {x + h * .2:.0f} {base - h * .1:.0f}Z" fill="{c}"/>' + ''.join(f'<rect x="{x - h * w:.0f}" y="{base - h * y:.0f}" width="{2 * h * w:.0f}" height="3" fill="{lit}"/>' for w, y in ((.2, .11), (.1, .33), (.045, .5), (.024, .7)))
junk = lambda x, y, s, hull, sail: f'<path d="M{x - 44 * s} {y - 12 * s}Q{x} {y + 8 * s} {x + 50 * s} {y - 18 * s}L{x + 38 * s} {y + 8 * s}H{x - 32 * s}Z" fill="{hull}"/>' + ''.join(f'<path d="M{x + dx * s} {y - 8 * s}V{y - (h + 8) * s}" stroke="{hull}" stroke-width="{3 * s}"/><path d="M{x + (dx + 3) * s} {y - 12 * s}L{x + (dx + 30 * k) * s} {y - 20 * s}Q{x + (dx + 40 * k) * s} {y - h * .55 * s} {x + (dx + 8) * s} {y - h * s}Z" fill="{sail}"/>' + ''.join(f'<path d="M{x + (dx + 3) * s} {y - h * q * s:.0f}h{26 * k * s:.0f}" stroke="{hull}" stroke-width="{1.4 * s}"/>' for q in (.3, .48, .66, .82)) for dx, h, k in ((-22, 62, .8), (8, 84, 1.)))
truss = lambda x0, n, y, w, h, c: ''.join(f'<path d="M{x0 + i * w} {y}L{x0 + (i + .25) * w:.0f} {y - h}H{x0 + (i + .75) * w:.0f}L{x0 + (i + 1) * w} {y}" stroke="{c}" stroke-width="6" fill="none"/><path d="M{x0 + (i + .25) * w:.0f} {y - h}L{x0 + (i + .5) * w:.0f} {y}L{x0 + (i + .75) * w:.0f} {y - h}M{x0 + (i + .25) * w:.0f} {y - h}V{y}M{x0 + (i + .75) * w:.0f} {y - h}V{y}" stroke="{c}" stroke-width="3" fill="none"/><rect x="{x0 + i * w - 9}" y="{y}" width="18" height="70" fill="{c}"/>' for i in range(n)) + f'<rect x="{x0}" y="{y - 3}" width="{n * w}" height="9" fill="{c}"/>'
karst = lambda x, base, w, h, c, f_: f'<linearGradient id="k{x}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{c}"/><stop offset="1" stop-color="{f_}"/></linearGradient><path d="M{x - w} {base}C{x - w * .8:.0f} {base - h * .7:.0f} {x - w * .5:.0f} {base - h:.0f} {x - w * .1:.0f} {base - h:.0f}C{x + w * .4:.0f} {base - h * .98:.0f} {x + w * .7:.0f} {base - h * .6:.0f} {x + w} {base}Z" fill="url(#k{x})"/>'
def water(x0, x1, y0, y1, c, glint, seed, n=120):
    r = random.Random(seed); return f'<rect x="{x0}" y="{y0}" width="{x1 - x0}" height="{y1 - y0}" fill="{c}"/>' + ''.join(f'<rect x="{r.randint(x0, x1)}" y="{r.randint(y0 + 3, y1 - 4)}" width="{r.randint(20, 120)}" height="3" rx="1.5" fill="{glint}" opacity="{r.choice([.25, .4, .6])}"/>' for _ in range(n))
