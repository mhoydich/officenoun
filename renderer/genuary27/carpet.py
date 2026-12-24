"""genuary 25, 2027: airport carpets. we're not going anywhere.   python3 carpet.py out.mp4   or   python3 carpet.py out.png T [T ...]"""
import sys, os, math, subprocess, html
OUT = sys.argv[1]; AT = [float(a) for a in sys.argv[2:]]; sys.argv = ['x']
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/fifteen', '/tmp/live/renderer/receipts']
import numpy as np, cv2, cairocffi as cairo, soundfile as sf
from show import PART, folk
from playwright.sync_api import sync_playwright
W, H, FPS, SR, TMP = 1080, 1350, 30, 48000, '/tmp/wk/carpet'; r = np.random.default_rng(25); f32 = np.float32; rgb = lambda c: tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)); f1 = lambda c: tuple(v / 255 for v in rgb(c))
# ---- the carpet: loud, on purpose, so nobody can tell what's been dropped on it
TS = 1200; sfc = cairo.ImageSurface(cairo.FORMAT_RGB24, TS, TS); c = cairo.Context(sfc); c.set_source_rgb(*f1('#12465c')); c.paint(); c.set_line_cap(1); c.set_line_join(1)
def wrap(x, y, f):
    for ox in (-TS, 0, TS):
        for oy in (-TS, 0, TS): c.save(); c.translate(x + ox, y + oy); f(); c.restore()
def ribbon(seed, col, w):
    q = np.random.default_rng(seed); a, b, ph = q.integers(1, 3), q.integers(2, 4), q.random(2) * 6.28
    def f():
        for k in range(241): t = k / 240 * TS; y = 90 * math.sin(2 * math.pi * a * t / TS + ph[0]) + 46 * math.sin(2 * math.pi * b * t / TS + ph[1]); (c.line_to if k else c.move_to)(t, y)
        c.set_source_rgb(*f1(col)); c.set_line_width(w); c.stroke()
    return f
for i, (y, col, w) in enumerate(((150, '#7a2f86', 92), (560, '#c2255c', 70), (930, '#1d7f83', 118))): s = 40 + i; wrap(0, y, ribbon(s, col, w)); wrap(0, y - w * .1, ribbon(s, '#f2a33a' if i == 1 else '#e05a8f' if i == 0 else '#58c0b0', 7))
pts = []
def spot(d):
    for _ in range(400):
        x, y = r.random(2) * TS
        if all(min(abs(x - a), TS - abs(x - a)) ** 2 + min(abs(y - b), TS - abs(y - b)) ** 2 > ((d + e) / 2) ** 2 for a, b, e in pts): pts.append((x, y, d)); return x, y
for kind, n, d in (('tri', 26, 112), ('sq', 24, 104), ('staple', 34, 74), ('ring', 18, 78), ('dot', 80, 34)):
    for _ in range(n):
        p = spot(d)
        if not p: continue
        a, col = r.random() * 6.28, ['#ffc93c', '#ff7a3d', '#f25f9c', '#7de0cf', '#b78bff', '#fff1cf'][r.integers(6)]
        def f(kind=kind, a=a, col=col):
            c.rotate(a); c.set_source_rgb(*f1(col))
            if kind == 'tri': c.move_to(-34, 26); c.line_to(36, 20); c.line_to(-4, -34); c.close_path(); c.fill()
            if kind == 'sq':
                for k in range(61): t = k / 60; (c.line_to if k else c.move_to)(-44 + 88 * t, 15 * math.sin(t * 15.7))
                c.set_line_width(9); c.stroke()
            if kind == 'staple': c.move_to(-24, 13); c.line_to(-24, -9); c.line_to(24, -9); c.line_to(24, 13); c.set_line_width(7); c.stroke()
            if kind == 'ring': c.arc(0, 0, 25, 0, 7); c.set_line_width(9); c.stroke()
            if kind == 'dot': c.arc(0, 0, 7.5, 0, 7); c.fill()
        wrap(*p, f)
TILE = np.frombuffer(sfc.get_data(), np.uint8).reshape(TS, sfc.get_stride() // 4, 4)[:, :TS, 2::-1].copy(); TILE = np.clip(TILE.astype(f32) + r.normal(0, 7, TILE.shape[:2])[..., None], 0, 255).astype(np.uint8); cv2.imwrite(TMP + '/tile.png', cv2.cvtColor(TILE, cv2.COLOR_RGB2BGR))
# ---- the floor, going away from us
HOR, FLT = 640, H - 640; yy, xx = np.mgrid[0:FLT, 0:W].astype(f32); dep = 300. / (yy + 74); MU = (xx - W / 2) * dep * 1.55 + 200; MV = 1500 * dep; PYR = [TILE]
for _ in range(3): PYR.append(cv2.GaussianBlur(PYR[-1], (0, 0), 1.6))
FAR = np.clip(dep * 1.55 - .9, 0, 2.99)
def floor(s):
    u, v = MU % TS, (MV - 0 + s) % TS; a = [cv2.remap(p, u, v, cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP) for p in PYR[::1]]; o = a[0].astype(f32)
    for k in (1, 2, 3): m = np.clip(FAR - (k - 1), 0, 1)[..., None]; o = o * (1 - m) + a[k].astype(f32) * m
    return np.clip(o * (.62 + .38 * np.clip(yy / 420, 0, 1))[..., None], 0, 255).astype(np.uint8)
F = '/tmp/wk/presents/public/lights/jost-latin-%d-normal.woff2'; OSW = os.path.expanduser('~/.fonts/Oswald.ttf'); L = {}
STATUS = [('5:05', 'THE CAR PARK', 'BOARDING', '#7de0a0'), ('5:10', 'HOME', 'DELAYED', '#ff8a5c'), ('5:15', 'FRIDAY', 'ON TIME', '#7de0a0'), ('5:20', 'THE BEACH', 'CANCELLED', '#ff8a5c')]
wall = f'<rect width="{W}" height="{HOR}" fill="#e9e2d2"/><rect y="{HOR - 30}" width="{W}" height="30" fill="#c9bfa8"/><rect x="70" y="70" width="940" height="430" rx="14" fill="#0b1533" opacity=".2" transform="translate(9 12)"/><rect x="70" y="70" width="940" height="430" rx="14" fill="#14161d"/><g fill="#ffc93c" font-family="Osw" font-size="38" font-weight="600" letter-spacing="1.4"><text x="112" y="134">DEPARTURES</text><text x="968" y="134" text-anchor="end">GATE 2 (KITCHEN)</text></g><rect x="104" y="156" width="872" height="3" fill="#3a3d49"/>' + ''.join(f'<g transform="translate(0 {172 + i * 78})"><rect x="104" width="110" height="64" fill="#22252f"/><rect x="224" width="470" height="64" fill="#22252f"/><rect x="704" width="272" height="64" fill="#22252f"/><g font-family="Osw" font-size="42" font-weight="500" letter-spacing="1.6" fill="#f6efdf"><text x="120" y="47">{a}</text><text x="242" y="47">{html.escape(b)}</text><text x="722" y="47" fill="{q}">{s}</text></g><path d="M104 32H976" stroke="#14161d" stroke-width="2.4"/></g>' for i, (a, b, s, q) in enumerate(STATUS))
CASE = '<g><rect x="58" y="6" width="50" height="96" rx="9" fill="none" stroke="#2b2f3c" stroke-width="9"/><rect x="14" y="92" width="140" height="190" rx="18" fill="#c92c12"/><rect x="14" y="92" width="140" height="190" rx="18" fill="none" stroke="#8f1a08" stroke-width="6"/>' + ''.join(f'<rect x="{x}" y="108" width="9" height="158" rx="4" fill="#a8210b"/>' for x in (44, 80, 116)) + '<g transform="rotate(-9 104 150)"><rect x="70" y="128" width="78" height="42" fill="#fbf8f0"/><text x="109" y="158" font-size="25" font-weight="700" fill="#13204d" text-anchor="middle">lunch</text></g><circle cx="40" cy="292" r="13" fill="#14161d"/><circle cx="128" cy="292" r="13" fill="#14161d"/></g>'
gr = folk.grid([PART['bodies']['body-blue-sky'], PART['heads']['head-plane'], PART['glasses']['glasses-square-black']]); HIM = np.zeros((32, 32, 4), np.uint8)
for j in range(32):
    for i in range(32):
        if gr[j][i]: HIM[j, i] = [int(gr[j][i][k:k + 2], 16) for k in (0, 2, 4)] + [255]
HIM = cv2.resize(HIM, (448, 448), interpolation=cv2.INTER_NEAREST)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files']); g = b.new_page(viewport={'width': W, 'height': H})
    for k, body in dict(wall=wall, case=CASE, a=f'<rect x="0" y="0" width="{W}" height="{H}" fill="none"/><text x="64" y="1190" font-size="84" font-weight="700" fill="#fff1cf" stroke="#12263a" stroke-width="22" stroke-linejoin="round" style="paint-order:stroke" letter-spacing="-2.4">we’re not going anywhere.</text>', b=f'<text x="64" y="1286" font-size="84" font-weight="700" fill="#ffc93c" stroke="#12263a" stroke-width="22" stroke-linejoin="round" style="paint-order:stroke" letter-spacing="-2.4">nice carpet, though.</text>', sig=f'<text x="1030" y="604" font-size="28" font-weight="700" fill="#13204d" text-anchor="end">@officenoun</text>').items():
        open(TMP + '/p.html', 'w').write(f'<meta charset="utf-8"><style>@font-face{{font-family:J;src:url(file://{F % 700});font-weight:700}}@font-face{{font-family:J;src:url(file://{F % 500});font-weight:500}}@font-face{{font-family:Osw;src:url(file://{OSW});font-weight:200 700}}body{{margin:0;background:transparent}}svg{{display:block;font-family:J}}</style><svg width="{W}" height="{H}" xmlns="http://www.w3.org/2000/svg">{body}</svg>'); g.goto(f'file://{TMP}/p.html'); g.evaluate('document.fonts.ready'); g.wait_for_timeout(90); g.screenshot(path=TMP + '/l.png', omit_background=True); L[k] = cv2.cvtColor(cv2.imread(TMP + '/l.png', -1), cv2.COLOR_BGRA2RGBA)
    b.close()
def put(im, t, x=0, y=0, k=1.0):
    x, y = int(round(x)), int(round(y)); h, w = t.shape[:2]; y0, y1, x0, x1 = max(0, y), min(H, y + h), max(0, x), min(W, x + w)
    if y1 <= y0 or x1 <= x0: return
    t = t[y0 - y:y1 - y, x0 - x:x1 - x]; ys, xs = np.where(t[..., 3] > 0)
    if not len(ys): return
    a, b, c_, d = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; m = (t[a:b, c_:d, 3].astype(f32) * (k / 255))[..., None]; q = im[y0 + a:y0 + b, x0 + c_:x0 + d]; q[:] = (q * (1 - m) + t[a:b, c_:d, :3] * m + .5).astype(np.uint8)
STOPT, SAY1, SAY2, DUR = 7.0, 8.4, 9.9, 14.2
def gone(t): v = 330.; return v * t if t < STOPT else v * STOPT + v * .55 * (1 - math.exp(-(t - STOPT) / .55))
def frame(t):
    s = gone(t); im = np.empty((H, W, 3), np.uint8); im[:HOR] = 0; im[HOR:] = floor(-s); put(im, L['wall']); walk = min(1, max(0, (STOPT + .5 - t) / .5)); ph = s / 330 * 2 * math.pi * 1.15; bob = abs(math.sin(ph)) * 15 * walk; foot = 1062; o = im.copy(); cv2.ellipse(o, (560, foot + 2), (150, 17), 0, 0, 360, rgb('#071c26'), -1, cv2.LINE_AA); cv2.ellipse(o, (320, foot + 6), (86, 12), 0, 0, 360, rgb('#071c26'), -1, cv2.LINE_AA); cv2.addWeighted(o, .5, im, .5, 0, im)
    put(im, L['case'][:320, :200], 236, foot - 300 + (2 * math.sin(s * .25) * walk)); put(im, HIM, 560 - 224, foot - 448 - bob); put(im, L['sig'])
    for k, at in (('a', SAY1), ('b', SAY2)):
        if t > at: u = min(1, (t - at) / .22); put(im, L[k], 0, 16 * (1 - u) ** 2, u)
    return im
if AT: cv2.imwrite(OUT, cv2.cvtColor(cv2.hconcat([cv2.resize(frame(a), (W // 2, H // 2), interpolation=cv2.INTER_AREA) for a in AT]), cv2.COLOR_RGB2BGR)); sys.exit()
from scipy.signal import butter, lfilter
N = int(SR * DUR); y = np.zeros((N + SR * 3, 2)); mid = lambda m: 440 * 2 ** ((m - 69) / 12)
def add(at, x, pan=0): i = int(at * SR); y[i:i + len(x), 0] += x * (1 - max(0, pan)); y[i:i + len(x), 1] += x * (1 + min(0, pan))
e = np.arange(int((STOPT + 1) * SR)) / SR; v = np.minimum(1, np.maximum(0, (STOPT + .5 - e) / .5)); b, a = butter(2, [140 / (SR / 2), 900 / (SR / 2)], 'band'); rum = lfilter(b, a, r.normal(0, 1, len(e))) * (1 + .5 * np.sin(2 * np.pi * 9 * e)); add(0, rum * v * .16, -.2)                                      # the little wheels
def vib(at, m, d, g=.1, pan=0): e = np.arange(int(d * 1.6 * SR)) / SR; f = mid(m); add(at, g * np.minimum(1, e / .004) * (np.sin(2 * np.pi * f * e) + .28 * np.sin(2 * np.pi * f * 4 * e) * np.exp(-e * 7)) * np.exp(-e * 2.1 / d) * (1 + .28 * np.sin(2 * np.pi * 5.2 * e)), pan)
CH = [(53, 57, 60, 64), (52, 55, 59, 62), (50, 53, 57, 60), (48, 52, 55, 59)]; TUNE = [72, 76, 79, 77, 76, 72, 74, 71, 69, 72, 77, 76, 74, 72, 71, 67]                                                              # music for waiting to
q = .875
for i in range(16):
    t = i * q / 2
    if t > STOPT + .2: break
    vib(t, TUNE[i], .8, .10, .25)
    if i % 2 == 0: [vib(t + k * .02, m, 1.3, .045, -.3) for k, m in enumerate(CH[(i // 4) % 4])]
for i, m in enumerate((72, 67, 64, 60)): vib(STOPT + .55 + i * .16, m, 1.6, .12)                                      # bing, bong
for at, ms in ((SAY1, (57, 60, 64)), (SAY2, (53, 57, 60, 64, 69))): [vib(at + i * .06, m, 2.4, .08, (i - 2) * .2) for i, m in enumerate(ms)]
z = np.tanh(y[:N] * 2.1); z[-int(.7 * SR):] *= np.linspace(1, 0, int(.7 * SR))[:, None]; z *= .7 / np.abs(z).max(); sf.write(TMP + '/a.wav', z.astype(np.float32), SR, subtype='PCM_16')
ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', TMP + '/a.wav', '-c:v', 'libx264', '-crf', '20', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-shortest', TMP + '/tmp.mp4'], stdin=subprocess.PIPE)
for n in range(int(round(DUR * FPS))): ff.stdin.write(frame(n / FPS).tobytes())
ff.stdin.close(); assert ff.wait() == 0; os.replace(TMP + '/tmp.mp4', OUT); print(OUT, DUR, 's')
