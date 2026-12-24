"""genuary 11, 2027: a pattern with a secret. look past it.   python3 magic.py out.png [check.png]"""
import sys, os, math
OUT = sys.argv[1]; CHECK = sys.argv[2] if len(sys.argv) > 2 else None; sys.argv = ['x']
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/fifteen', '/tmp/live/renderer/receipts']
import numpy as np, cv2, cairocffi as cairo
from show import PART, folk
S = 2; W, H = 1080 * S, 1350 * S; r = np.random.default_rng(11); PER = 135 * S                # eight repeats across
rgb = lambda c: tuple(int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)); PAPER, NAVY, DEEP = '#f3dfb0', '#13204d', '#0b1533'; COL = ['#c92c12', '#13204d', '#ff5f3f', '#33488f', '#2e8b74', '#ffb81f', '#ffffff', '#d9577a', '#7a4a21']
# ---- the wallpaper: one strip, as wide as a repeat, full of small office things, wrapping round at its own edges
def strip():
    sf = cairo.ImageSurface(cairo.FORMAT_RGB24, PER, H); c = cairo.Context(sf); c.set_source_rgb(*rgb(PAPER)); c.paint(); c.set_line_cap(1); c.set_line_join(1); U = S
    def clip(c): c.move_to(-7, 5); c.line_to(-7, -5); c.arc(-3.5, -5, 3.5, math.pi, 0); c.line_to(0, 6); c.arc_negative(-2.2, 6, 2.2, 0, math.pi); c.line_to(-4.4, -3); c.stroke()
    def pencil(c, k): c.rectangle(-10, -2, 15, 4); c.fill(); c.move_to(5, -2); c.line_to(10, 0); c.line_to(5, 2); c.close_path(); c.set_source_rgb(*rgb('#7a4a21')); c.fill()
    def mug(c, k): c.rectangle(-5, -5, 9, 10); c.fill(); c.arc(4.5, 0, 3, -1.4, 1.4); c.set_line_width(1.6); c.stroke()
    def pin(c, k): c.arc(0, -3, 3.6, 0, 7); c.fill(); c.move_to(0, 0); c.line_to(0, 7); c.set_line_width(1.2); c.stroke()
    def staple(c, k): c.move_to(-6, 3); c.line_to(-6, -2); c.line_to(6, -2); c.line_to(6, 3); c.set_line_width(1.7); c.stroke()
    def sheet(c, k): c.rectangle(-4.5, -6, 9, 12); c.fill(); c.set_source_rgb(*rgb(NAVY if k != 1 else '#ffffff')); c.set_line_width(.9); [(c.move_to(-3, y), c.line_to(3 - (y > 2) * 2.5, y), c.stroke()) for y in (-3.5, -1, 1.5, 4)]
    def dot(c, k): c.arc(0, 0, 1.7, 0, 7); c.fill()
    def star(c, k): c.set_line_width(1.5); [(c.move_to(-4 * math.cos(a), -4 * math.sin(a)), c.line_to(4 * math.cos(a), 4 * math.sin(a)), c.stroke()) for a in (0, 1.047, 2.094)]
    def band(c, k): c.scale(1, .7); c.arc(0, 0, 5, 0, 7); c.set_line_width(1.5); c.stroke()
    big, small = [clip, pencil, mug, pin, sheet, staple, band], [dot, star]; pts = []; w, h = PER / U, H / U
    def free(x, y, d): return all(min(abs(x - a), w - abs(x - a)) ** 2 + (y - b) ** 2 > ((d + e) / 2) ** 2 for a, b, e in pts if abs(y - b) < 26)
    for kind, d, tries in ((big, 17.5, 26000), (small, 7.6, 20000)):
        for _ in range(tries):
            x, y = r.random() * w, r.random() * (h + 20) - 10
            if not free(x, y, d): continue
            pts.append((x, y, d)); f = kind[r.integers(len(kind))]; k = int(r.integers(len(COL))); a = r.random() * 6.283
            for ox in (-w, 0, w): c.save(); c.scale(U, U); c.translate(x + ox, y); c.rotate(a); c.set_source_rgb(*rgb(COL[k])); c.set_line_width(1.6); f(c, k) if f is not clip else clip(c); c.restore()
    b = np.frombuffer(sf.get_data(), np.uint8).reshape(H, sf.get_stride() // 4, 4)[:, :PER, :3].copy(); return b
# ---- who's in it: how near each point is, 0 is the wall
def near():
    g = folk.grid([PART['bodies']['body-red'], PART['heads']['head-moose'], PART['glasses']['glasses-square-black']]); gl = folk.grid([None, None, PART['glasses']['glasses-square-black']]) if False else None
    b = folk.grid([PART['bodies']['body-red'], PART['heads']['head-moose']]) if True else None; Z = 30 * S; d = np.zeros((H, W), np.float32); x0, y0 = (W - 32 * Z) // 2, H - 32 * Z - 118 * S
    for j in range(32):
        for i in range(32):
            if not g[j][i]: continue
            v = 1.0 if g[j][i] == b[j][i] else 1.7                                        # the glasses stand out a bit further
            d[y0 + j * Z:y0 + (j + 1) * Z, x0 + i * Z:x0 + (i + 1) * Z] = v
    return d
D = near(); STEP = 9 * S                                                                    # how far a step nearer moves the pattern
T = strip(); shift = np.round(D * STEP).astype(np.int32); im = np.zeros((H, W, 3), np.uint8); src = np.zeros((H, W), np.int32)
# left to right: every point repeats what was one (shortened) repeat to its left, so the two eyes meet nearer than the wall
idx = np.tile(np.arange(W), (H, 1))
for x in range(W):
    p = PER - shift[:, x]; q = x - p; row = np.arange(H); inside = q >= 0; src[:, x] = np.where(inside, src[row, np.maximum(q, 0)], (x % PER))
im = T[np.arange(H)[:, None], src % PER]
# ---- the label at the top, with the two dots that help
from playwright.sync_api import sync_playwright
F = '/tmp/wk/presents/public/lights/jost-latin-%d-normal.woff2'; CSS = f'<meta charset="utf-8"><style>@font-face{{font-family:J;src:url(file://{F % 700});font-weight:700}}@font-face{{font-family:J;src:url(file://{F % 500});font-weight:500}}body{{margin:0}}svg{{display:block;font-family:J}}</style>'
def strip_(name, body, h):
    open('/tmp/wk/magic/p.html', 'w').write(CSS + f'<svg width="1080" height="{h}" viewBox="0 0 1080 {h}" xmlns="http://www.w3.org/2000/svg"><rect width="1080" height="{h}" fill="#fbf8f0"/>{body}</svg>')
    with sync_playwright() as p: b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files']); g = b.new_page(viewport={'width': 1080, 'height': h}, device_scale_factor=S); g.goto('file:///tmp/wk/magic/p.html'); g.evaluate('document.fonts.ready'); g.wait_for_timeout(100); g.screenshot(path=f'/tmp/wk/magic/{name}.png'); b.close()
    return cv2.imread(f'/tmp/wk/magic/{name}.png')
PERU = PER / S; LAB = 128
top = strip_('top', f'<circle cx="{540 - PERU / 2}" cy="38" r="9" fill="{NAVY}"/><circle cx="{540 + PERU / 2}" cy="38" r="9" fill="{NAVY}"/><text x="540" y="100" font-size="32" font-weight="500" fill="{NAVY}" text-anchor="middle">look past the dots until there are three. then wait.</text><text x="1052" y="47" font-size="25" font-weight="700" fill="{NAVY}" text-anchor="end">@officenoun</text>', LAB)
out = im.copy(); out[:LAB * S] = top; cv2.imwrite(OUT, out, [1, 91])
# ---- and for the evening, who it was
lit = cv2.GaussianBlur(D, (0, 0), 1.2 * S); wall = cv2.addWeighted(im, .34, np.full_like(im, 0) + np.array([77, 32, 19], np.uint8), .66, 0); m = (D > 0).astype(np.float32); m = cv2.GaussianBlur(m, (0, 0), .8 * S)[..., None]; sh = cv2.GaussianBlur(np.roll((D > 0).astype(np.float32), (16 * S, 12 * S), (0, 1)), (0, 0), 9 * S)[..., None] * .55
g2 = folk.grid([PART['bodies']['body-red'], PART['heads']['head-moose'], PART['glasses']['glasses-square-black']]); col = im.copy(); Z = 30 * S; x0, y0 = (W - 32 * Z) // 2, H - 32 * Z - 118 * S
who = (wall * (1 - sh) * (1 - m) + col * m).astype(np.uint8); gl = cv2.GaussianBlur((D > 1.2).astype(np.float32), (0, 0), .8 * S)[..., None]; gs = cv2.GaussianBlur(np.roll((D > 1.2).astype(np.float32), (8 * S, 6 * S), (0, 1)), (0, 0), 5 * S)[..., None] * .5 * (1 - gl) * m; who = (who * (1 - gs)).astype(np.uint8)
for j in range(32):
    for i in range(32):
        q = g2[j][i]
        if q and D[y0 + j * Z + 5, x0 + i * Z + 5] > 1.2: c = np.array([int(q[k:k + 2], 16) for k in (4, 2, 0)], np.float32); t = who[y0 + j * Z:y0 + (j + 1) * Z, x0 + i * Z:x0 + (i + 1) * Z]; t[:] = (t * .16 + c * .84).astype(np.uint8)
end = strip_('end', f'<text x="540" y="86" font-size="52" font-weight="700" fill="{NAVY}" text-anchor="middle" letter-spacing="-1">it was him the whole time.</text><text x="1052" y="100" font-size="25" font-weight="700" fill="{NAVY}" text-anchor="end">@officenoun</text>', LAB); who[:LAB * S] = end; cv2.imwrite(OUT.rsplit('.', 1)[0] + '-who.jpg', who, [1, 91])
if CHECK:                                                                                   # find him again, the way two eyes would
    g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.float32); g = cv2.resize(g, (W // 2, H // 2), interpolation=cv2.INTER_AREA); best = np.full(g.shape, 1e9, np.float32); arg = np.zeros(g.shape, np.float32); P, st = PER // 2, STEP / 2
    for s in range(-2, int(2 * st) + 3): e = np.abs(g[:, P - s:] - g[:, :g.shape[1] - P + s]); e = cv2.blur(e, (15, 15)); f = np.full(g.shape, 1e9, np.float32); f[:, P - s:] = e; m = f < best; best[m] = f[m]; arg[m] = s
    cv2.imwrite(CHECK, np.clip(arg / (2 * st) * 255, 0, 255).astype(np.uint8))
print(OUT, im.shape)
