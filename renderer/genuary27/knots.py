"""genuary 14, 2027: ancient technology. the year, in string.   python3 knots.py out.png '{"pages": 131, ...}'"""
import sys, os, math, json, colorsys
OUT = sys.argv[1]; NUM = json.loads(sys.argv[2]); sys.argv = ['x']
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/fifteen', '/tmp/live/renderer/receipts']
import numpy as np, cairocffi as cairo, cv2
from show import PART, folk
from playwright.sync_api import sync_playwright
S = 2; W, H = 1080, 1350; r = np.random.default_rng(14); sf = cairo.ImageSurface(cairo.FORMAT_RGB24, W * S, H * S); c = cairo.Context(sf); c.scale(S, S); c.set_line_cap(1); c.set_line_join(1)
rgb = lambda h: tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)); mix = lambda a, b, k: tuple(x + (y - x) * k for x, y in zip(a, b)); INK = (.09, .07, .06)
c.set_source_rgb(*rgb('#e9d8b4')); c.paint()
for _ in range(2600): x, y, l = r.random() * W, r.random() * H, 8 + r.random() * 26; c.set_source_rgba(.42, .3, .16, .035 + .03 * r.random()); c.set_line_width(1); c.move_to(x, y); c.line_to(x + l, y + r.normal(0, .6)); c.stroke()      # plaster
def rope(p, w, col, ply=1, sh=True):
    """a cord along the points p: an edge, a body, and the twist"""
    p = np.array(p, float); d = np.hypot(*np.diff(p, axis=0).T); L = np.concatenate([[0], np.cumsum(d)]); n = max(2, int(L[-1] / 2)); s = np.linspace(0, L[-1], n); q = np.stack([np.interp(s, L, p[:, k]) for k in (0, 1)], 1); t = np.gradient(q, axis=0); t /= np.hypot(*t.T)[:, None] + 1e-9; nrm = np.stack([-t[:, 1], t[:, 0]], 1)
    def go(dx=0, dy=0): c.move_to(q[0, 0] + dx, q[0, 1] + dy); [c.line_to(a + dx, b + dy) for a, b in q[1:]]
    if sh: go(7, 9); c.set_source_rgba(.25, .15, .05, .20); c.set_line_width(w + 2); c.stroke()
    go(); c.set_source_rgb(*mix(col, INK, .55)); c.set_line_width(w + 2.4); c.stroke(); go(); c.set_source_rgb(*col); c.set_line_width(w); c.stroke()
    pitch = w * .78
    for a in np.arange(0, L[-1], pitch):                                                 # every turn of the twist: a dark groove with a light shoulder
        i = min(n - 1, int(a / max(1e-6, L[-1]) * (n - 1))); o = q[i]; u, v = nrm[i], t[i] * ply
        for k, off, lw, al in ((mix(col, INK, .5), 0, w * .17, .75), (mix(col, (1, 1, .94), .5), w * .27, w * .2, .6)): f = o + t[i] * off; c.set_source_rgba(*k, al); c.set_line_width(lw); c.move_to(*(f - u * w * .43 - v * w * .34)); c.curve_to(*(f - u * w * .12 - v * w * .2), *(f + u * w * .12 + v * w * .2), *(f + u * w * .43 + v * w * .34)); c.stroke()
def bump(x, y, w, h, col, turns=1, tilt=0):
    """a knot: some wraps across the cord, fatter than it"""
    c.save(); c.translate(x, y); c.rotate(tilt + r.normal(0, .05))
    c.save(); c.translate(6, 8); c.scale(w * .62, h * .62); c.arc(0, 0, 1, 0, 7); c.restore(); c.set_source_rgba(.25, .15, .05, .2); c.fill()
    for k in range(turns):
        yy = (k - (turns - 1) / 2) * h / turns; hh = h / turns
        for lw, k2, al in ((hh * 1.18, mix(col, INK, .6), 1), (hh * .94, col, 1), (hh * .3, mix(col, (1, 1, .94), .45), .8)): c.set_source_rgba(*k2, al); c.set_line_width(lw); dy = -hh * .16 if al < 1 else 0; c.move_to(-w * .5, yy + hh * .16 + dy); c.curve_to(-w * .2, yy - hh * .1 + dy, w * .2, yy - hh * .1 + dy, w * .5, yy + hh * .16 + dy - .5); c.stroke()
    c.restore()
COLS = ['#a5342c', '#2f4a7a', '#c6892f', '#5f7a48', '#6e4a30', '#c97a6c', '#3a5f63', '#8a3f5c']; MAIN = rgb('#7b5a3a'); MY = 206; main = lambda x: MY + 26 * math.sin((x - 20) / 1040 * math.pi)
rope([(x, main(x)) for x in np.linspace(-20, 1100, 60)], 21, MAIN)
ROW = {4: 318, 3: 424, 2: 548, 1: 694, 0: 862}; keys = list(NUM); X0, X1 = 92, 742; TAGS = []
def tie(name, v, x, col, up=False):
    y0 = main(x); wob = r.uniform(0, 6.28); ln = 760 + r.uniform(-26, 40); f = lambda y: x + 7 * math.sin(y / 150 + wob) * min(1, abs(y - y0) / 200); pts = [(f(y), y) for y in np.linspace(y0, y0 + ln, 90)]; w = 10.5; rope(pts, w, col); bump(x, y0 - 2, 34, 30, col, 2); bump(x + 1, y0 + 24, 21, 15, col)
    for i, ch in enumerate(reversed(str(v))):
        n = int(ch); y = ROW[i]
        if i and n:
            for k in range(n): yy = y + (k - (n - 1) / 2) * 20; bump(f(yy), yy, 23, 17, col, 1, .18)
        elif i == 0 and n == 1: bump(f(y - 9), y - 9, 24, 17, col, 1, .5); bump(f(y + 9), y + 9, 24, 17, col, 1, -.5)      # a one on its own is a figure of eight, so nobody takes it for a ten
        elif i == 0 and n: bump(f(y), y, 24, n * 11.5 + 5, col, n)                          # and the ones are a long knot: count the turns
    ex, ey = pts[-1]; TAGS.append((name, ex, ey))
for k, (name, v) in enumerate(NUM.items()): tie(name, v, X0 + (X1 - X0) * k / (len(NUM) - 1), rgb(COLS[k % 8]))
gr = folk.grid([PART['bodies']['body-peachy-a'], PART['heads']['head-spaghetti'], PART['glasses']['glasses-square-black']]); z = 9; nx, ny = 778, 1236 - 32 * z; c.set_source_rgb(*rgb('#8d6a42')); c.rectangle(0, 1200, W, 150); c.fill(); c.set_source_rgb(*rgb('#7a5933')); c.rectangle(0, 1200, W, 7); c.fill()
c.save(); c.translate(nx + 16 * z, 1238); c.scale(104, 12); c.arc(0, 0, 1, 0, 7); c.restore(); c.set_source_rgba(.15, .08, .02, .32); c.fill(); c.set_antialias(cairo.ANTIALIAS_NONE)
for j in range(32):
    for i in range(32):
        if gr[j][i]: c.set_source_rgb(*rgb('#' + gr[j][i][:6])); c.rectangle(nx + i * z, ny + j * z, z, z); c.fill()
sf.write_to_png('/tmp/wk/knots/base.png')
F = '/tmp/wk/presents/public/lights/jost-latin-%d-normal.woff2'; o = [f'<image href="file:///tmp/wk/knots/base.png" width="{W}" height="{H}"/>', '<text x="56" y="104" font-size="66" font-weight="700" fill="#2b1c10" letter-spacing="-1.6">the spreadsheet, before.</text>']
for name, x, y in TAGS: w = 26 + len(name) * 13.6; o.append(f'<g transform="translate({x:.0f} {y:.0f}) rotate({r.uniform(-5, 5):.1f})"><g transform="rotate(90 0 16)"><path d="M16 0L30 -17H{30 + w}V17H30z" fill="#00000030" transform="translate(5 -6)"/><path d="M16 0L30 -17H{30 + w}V17H30z" fill="#fbf4e2"/><circle cx="29" cy="0" r="3.4" fill="#2b1c10"/><text x="{38 + w / 2 - 4}" y="8" font-size="24" font-weight="500" fill="#2b1c10" text-anchor="middle">{name}</text></g><path d="M0 -6Q1 22 16 45" stroke="#2b1c10" stroke-width="2.2" fill="none"/></g>')
o += ['<g font-size="25" font-weight="500" fill="#2b1c10">'] + [f'<text x="806" y="{y + 8}">{t}</text>' for y, t in ((ROW[4], 'ten thousands'), (ROW[3], 'thousands'), (ROW[2], 'hundreds'), (ROW[1], 'tens'), (ROW[0], 'ones'))] + ['</g>'] + [f'<path d="M776 {y}h18" stroke="#2b1c10" stroke-width="2.5"/>' for y in ROW.values()] + ['<text x="1032" y="1318" font-size="28" font-weight="700" fill="#fbf4e2" text-anchor="end">@officenoun</text>']
open('/tmp/wk/knots/p.html', 'w').write(f'<meta charset="utf-8"><style>@font-face{{font-family:J;src:url(file://{F % 700});font-weight:700}}@font-face{{font-family:J;src:url(file://{F % 500});font-weight:500}}body{{margin:0}}svg{{display:block;font-family:J}}</style><svg width="{W}" height="{H}" viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg">{"".join(o)}</svg>')
with sync_playwright() as p: b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files']); g = b.new_page(viewport={'width': W, 'height': H}, device_scale_factor=S); g.goto('file:///tmp/wk/knots/p.html'); g.evaluate('document.fonts.ready'); g.wait_for_timeout(200); g.screenshot(path=OUT); b.close()
