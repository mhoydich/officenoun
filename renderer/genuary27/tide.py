"""genuary 6, 2027: let nature finish it. drawn on the beach at low tide.   python3 tide.py out.mp4   or   python3 tide.py out.png T [T ...]"""
import sys, os, math, subprocess
OUT = sys.argv[1]; AT = [float(a) for a in sys.argv[2:]]; sys.argv = ['x']
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/fifteen', '/tmp/live/renderer/receipts']
import numpy as np, cv2, soundfile as sf
from show import PART, folk
from playwright.sync_api import sync_playwright
W, H, FPS, SR, TMP = 1080, 1350, 30, 48000, '/tmp/wk/tide'; r = np.random.default_rng(6); WHO = ('red', 'crab', 'blue'); f32 = np.float32
def fbm(w, h, s, o=4, seed=0):
    q = np.random.default_rng(seed); a = np.zeros((h, w), f32); g = 1.
    for k in range(o): n = q.normal(0, 1, (max(2, int(h / s * 2 ** k) + 2), max(2, int(w / s * 2 ** k) + 2))).astype(f32); a += g * cv2.resize(n, (w, h), interpolation=cv2.INTER_CUBIC); g *= .5
    return a
def grid():
    gr = folk.grid([PART['bodies']['body-' + WHO[0]], PART['heads']['head-' + WHO[1]], PART['glasses']['glasses-square-' + WHO[2]]]); return [[(gr[j][i] or '')[:6].lower() for i in range(32)] for j in range(32)]
G = grid(); Z = 26; X0, Y0 = (W - 32 * Z) // 2 + 10, 372; yy, xx = np.mgrid[0:H, 0:W].astype(f32)
# ------------------------------------------------ the drawing: every colour's raked a different way, and the edges are dug with a stick
def groove():
    d = np.zeros((H, W), f32); cols = {}; idx = np.full((32, 32), -1)
    for j in range(32):
        for i in range(32):
            if G[j][i]: idx[j, i] = cols.setdefault(G[j][i], len(cols))
    hand = fbm(W, H, 240, 2, 3) * 5; full = np.full((H, W), -1, np.int32); full[Y0:Y0 + 32 * Z, X0:X0 + 32 * Z] = cv2.resize(idx.astype(np.int32).astype(f32), (32 * Z, 32 * Z), interpolation=cv2.INTER_NEAREST).astype(np.int32)
    for c, k in cols.items():
        m = full == k; lum = sum(int(c[a:a + 2], 16) * b for a, b in ((0, .3), (2, .59), (4, .11))) / 255
        if lum > .93: continue                                              # the whites of his eyes are left alone
        if lum < .07: d[m] -= 1.15; continue                                # and the black's dug right out
        a = math.radians((k * 47 + 18) % 180); per = 13 + 5 * lum; s = (xx * math.cos(a) + yy * math.sin(a) + hand) / per; v = np.abs((s % 1) - .5) * 2; d[m] += (v[m] - .5) * (.95 - .35 * lum)
    e = np.zeros((H, W), np.uint8)
    for j in range(33):
        for i in range(33):
            a = idx[j, i] if j < 32 and i < 32 else -1; up = idx[j - 1, i] if j and i < 32 else -1; lf = idx[j, i - 1] if i and j < 32 else -1; x, y = X0 + i * Z, Y0 + j * Z
            if i < 32 and a != up: cv2.line(e, (x, y), (x + Z, y), 255, 9 if -1 in (a, up) else 6)
            if j < 32 and a != lf: cv2.line(e, (x, y), (x, y + Z), 255, 9 if -1 in (a, lf) else 6)
    wob = lambda q: cv2.remap(q, xx + fbm(W, H, 60, 2, 8) * 1.5, yy + fbm(W, H, 60, 2, 9) * 1.5, cv2.INTER_LINEAR)
    e = cv2.GaussianBlur(wob(e).astype(f32) / 255, (0, 0), 2.2); d = d * (1 - np.minimum(1, e * 1.4)) - e * 1.5
    t = cv2.imread(TMP + '/words.png', 0).astype(f32) / 255; t = cv2.GaussianBlur(wob((t * 255).astype(np.uint8)).astype(f32) / 255, (0, 0), 2.4); lip = cv2.GaussianBlur(t, (0, 0), 7); d += -t * 1.55 + (lip - t).clip(0) * .8; rim = cv2.GaussianBlur(e, (0, 0), 6); return cv2.GaussianBlur(d, (0, 0), 1.3) + (rim - e).clip(0) * .8
F = '/tmp/wk/presents/public/lights/jost-latin-%d-normal.woff2'
def shot(name, body, bg):
    open(TMP + '/p.html', 'w').write(f'<meta charset="utf-8"><style>@font-face{{font-family:J;src:url(file://{F % 700});font-weight:700}}@font-face{{font-family:J;src:url(file://{F % 500});font-weight:500}}body{{margin:0;background:{bg}}}svg{{display:block;font-family:J}}</style><svg width="{W}" height="{H}" viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg">{body}</svg>')
    with sync_playwright() as p: b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files']); g = b.new_page(viewport={'width': W, 'height': H}); g.goto(f'file://{TMP}/p.html'); g.evaluate('document.fonts.ready'); g.wait_for_timeout(150); g.screenshot(path=f'{TMP}/{name}.png', omit_background=True); b.close()
shot('words', '<text x="546" y="196" font-size="136" font-weight="700" fill="white" text-anchor="middle" letter-spacing="1" transform="rotate(-2 546 196)">back in ten</text><text x="552" y="312" font-size="96" font-weight="700" fill="white" text-anchor="middle" letter-spacing="1" transform="rotate(-2 552 312)">minutes</text>', 'black')
shot('end', '<text x="540" y="196" font-size="96" font-weight="700" fill="#13204d" text-anchor="middle" letter-spacing="-2">he was only gone</text><text x="540" y="298" font-size="96" font-weight="700" fill="#c92c12" text-anchor="middle" letter-spacing="-2">ten minutes.</text>', 'transparent'); END = cv2.imread(TMP + '/end.png', -1)
shot('sig', '<text x="1036" y="1312" font-size="30" font-weight="700" fill="#13204d" text-anchor="end">@officenoun</text>', 'transparent'); SIG = cv2.imread(TMP + '/sig.png', -1)
D0 = groove(); GRAIN = r.normal(0, 1, (H, W)).astype(f32); GRAIN = GRAIN * .55 + cv2.GaussianBlur(GRAIN, (0, 0), 1.1) * 1.5; DUNE = fbm(W, H, 420, 3, 5) * .9 + fbm(W, H, 70, 2, 6) * .16; DUNE_X = cv2.Sobel(DUNE, cv2.CV_32F, 1, 0, ksize=3); DUNE_Y = cv2.Sobel(DUNE, cv2.CV_32F, 0, 1, ksize=3)
DRY, WET, DEEP, SHAL, FOAM = (np.array(c[::-1], f32) for c in ((233, 206, 156), (178, 143, 98), (38, 132, 150), (122, 200, 196), (252, 253, 250)))
# foam: the thin walls between bubbles
def lace(seed, s, w=W + 240, h=H + 240):
    q = np.random.default_rng(seed); p = (q.random((int(w * h / s / s), 2)) * [w, h]).astype(int); a = np.full((h, w), 255, np.uint8); a[p[:, 1].clip(0, h - 1), p[:, 0].clip(0, w - 1)] = 0; d1, lab = cv2.distanceTransformWithLabels(a, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); e = (cv2.morphologyEx(lab.astype(f32), cv2.MORPH_GRADIENT, np.ones((3, 3), np.uint8)) > 0).astype(np.uint8) * 255; e = cv2.GaussianBlur(cv2.dilate(e, np.ones((3, 3), np.uint8)), (0, 0), 1.2).astype(f32) / 255; Y_, X_ = np.mgrid[0:h, 0:w].astype(f32); return cv2.remap(e, X_ + fbm(w, h, s * 1.1, 3, seed + 20) * s * .16, Y_ + fbm(w, h, s * 1.1, 3, seed + 30) * s * .16, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
L1, L2 = lace(1, 46), lace(2, 22); PATCH = cv2.resize(fbm((W + 240) // 4, (H + 240) // 4, 60, 3, 12), (W + 240, H + 240))
# ------------------------------------------------ the sea. eight waves, each a bit further up than the last, and then it's had enough
WAVES = [(1.6, 1120, 2.3), (3.7, 930, 2.4), (5.9, 800, 2.4), (8.0, 560, 2.6), (10.3, 330, 2.8), (12.8, -90, 3.4), (15.8, 700, 2.8)]; DUR = 22.5
NX = [fbm(W, 4, 300, 3, 40 + k)[0] for k in range(len(WAVES))]; NF = [fbm(W, 4, 46, 3, 60 + k)[0] for k in range(len(WAVES))]
def front(t):
    """where the water's edge is, for every x. big number: off the bottom"""
    y = np.full(W, 1500., f32); up = 0
    for k, (t0, top, n) in enumerate(WAVES):
        u = (t - t0) / n
        if 0 < u < 1: s = math.sin(math.pi * min(1, u / .84)) ** .8 if u < .42 else (1 - ((u - .42) / .58) ** 1.7); y = np.minimum(y, 1470 - (1470 - top) * s + NX[k] * 46 * (.4 + s) + NF[k] * 7); up = max(up, s if u < .42 else 0)
    return y, up
bgr = lambda im, t, k=1.0: None
def over(im, t, k):
    a = t[..., 3]; ys, xs = np.where(a > 0); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; m = (a[y0:y1, x0:x1].astype(f32) / 255 * k)[..., None]; q = im[y0:y1, x0:x1]; q[:] = (q * (1 - m) + t[y0:y1, x0:x1, :3] * m).astype(np.uint8)
SPR = np.zeros((32, 32, 4), np.uint8)
for j in range(32):
    for i in range(32):
        if G[j][i]: SPR[j, i] = [int(G[j][i][k:k + 2], 16) for k in (4, 2, 0)] + [255]
SPR = cv2.resize(SPR, (384, 384), interpolation=cv2.INTER_NEAREST)
class Beach:
    def __init__(s): s.d, s.wet, s.foam, s.t, s.steps = D0.copy(), np.zeros((H, W), f32), np.zeros((H, W), f32), 0., []
    def go(s, t):
        dt = 1 / FPS
        while s.t < t - 1e-6:
            s.t += dt; y, up = front(s.t); s.y, s.up = y, up; cov = yy > y[None, :]
            if y.min() < H:
                depth = np.clip((yy - y[None, :]) / 240, 0, 1); k = np.where(cov, np.exp(-dt * (.55 + 3.0 * depth)), 1).astype(f32); s.d *= k; b = cv2.GaussianBlur(s.d, (0, 0), 2.2); s.d = np.where(cov, s.d * .90 + b * .10, s.d); s.wet = np.where(cov, 1, s.wet); edge = np.clip(1 - np.abs(yy - y[None, :] - 9) / 17, 0, 1); s.foam = np.maximum(s.foam * (1 - dt * 1.05), edge * .95 * (L2[60:60 + H, 60:60 + W] * .55 + .45) * (.65 + .35 * np.sin(xx * .021 + s.t))).astype(f32)
            else: s.foam *= (1 - dt * 1.05)
            s.wet = np.maximum(0, s.wet - dt * .030)
    def draw(s):
        t = s.t; dx, dy = cv2.Sobel(s.d, cv2.CV_32F, 1, 0, ksize=3), cv2.Sobel(s.d, cv2.CV_32F, 0, 1, ksize=3); sh = 1 + np.clip(-(dx * .62 + dy * .62) * .135, -.42, .30) - (DUNE_X + DUNE_Y) * .42 + np.clip(s.d, -1.6, 0) * .20
        w = cv2.GaussianBlur(s.wet, (0, 0), 5)[..., None] if s.wet.max() > 0 else 0; c = (DRY * (1 - w) + WET * w) * sh[..., None] + (GRAIN * (5.2))[..., None] * (1 - .45 * w)
        y = s.y if hasattr(s, 'y') else front(t)[0]; dist = yy - y[None, :]
        if y.min() < H:
            ox, oy = int(60 + 40 * math.sin(t * .5)), int(60 + 46 * math.sin(t * .8 + 1)); depth = np.clip(dist / 520, 0, 1); a = np.clip(dist / 14, 0, 1) * (.40 + .50 * depth ** .7); cut = lambda q, i=0: q[oy + i:oy + i + H, ox + i:ox + i + W]
            net = cut(L1) * np.clip(1.15 + cut(PATCH) * .75 - depth * 1.5, 0, 1) * .85 + cut(L2, 20) * np.clip(.75 + cut(PATCH, 30) * .9 - depth * 3.2, 0, 1) * .75; col = SHAL * (1 - depth[..., None]) + DEEP * depth[..., None] + (np.sin(dist * .017 - t * 1.7 + PATCH[60:60 + H, 60:60 + W] * 1.2) * 4)[..., None]
            c = c * (1 - a[..., None]) + col * a[..., None]; n = np.clip(net * np.clip(dist / 10, 0, 1), 0, 1)[..., None]; c = c * (1 - n) + FOAM * n; sx = np.clip(1 - np.abs(dist + 5) / 9, 0, 1)[..., None] * .22; c = c * (1 - sx)
        fo = np.clip(s.foam * 1.15, 0, 1)[..., None]; c = c * (1 - fo) + FOAM * fo; return np.clip(c, 0, 255).astype(np.uint8)
def person(im, t):
    """back from wherever he'd been"""
    T = 18.0
    if t < T: return
    u = min(1, (t - T) / 1.5); x = 1080 + 230 - (1310 - 548) * (1 - (1 - u) ** 2.2); hop = abs(math.sin(u * math.pi * 5)) * 16 if u < 1 else 0; foot = 1010; look = 0
    cv2.ellipse(im, (int(x), foot - 2), (96, 15), 0, 0, 360, (92, 128, 160), -1, cv2.LINE_AA); a = SPR; X, Y = int(x - 192), int(foot - 384 - hop); x0, x1 = max(0, X), min(W, X + 384)
    if x1 > x0: q = a[:, x0 - X:x1 - X]; m = q[..., 3] > 0; im[Y:Y + 384, x0:x1][m] = q[..., :3][m]
def frame(b, t):
    b.go(t); im = b.draw(); person(im, t); over(im, SIG, .9)
    if t > 19.8: over(im, END, min(1, (t - 19.8) / .3))
    return im
if AT:
    b = Beach(); o = []
    for a in sorted(AT): o.append(cv2.resize(frame(b, a), (W // 2, H // 2), interpolation=cv2.INTER_AREA))
    cv2.imwrite(OUT, cv2.hconcat(o)); sys.exit()
from scipy.signal import butter, lfilter
N = int(SR * DUR); n = np.arange(N) / SR; y = np.zeros(N); q = np.random.default_rng(9); w1 = q.normal(0, 1, N); bf = lambda lo, hi, o=2: butter(o, [lo / (SR / 2), hi / (SR / 2)], 'band'); low = lfilter(*bf(60, 420), w1); mid = lfilter(*bf(400, 2600), q.normal(0, 1, N)); hi = lfilter(*bf(2600, 9000), q.normal(0, 1, N))
y += low * .10 + mid * .022
for t0, top, L in WAVES:
    k = (1470 - top) / 1400; u = np.clip((n - t0 + .25) / (L + .9), 0, 1); e = np.where(u < .3, np.sin(u / .3 * math.pi / 2) ** 2, np.exp(-(u - .3) * 4.2)) * (u > 0) * (u < 1); y += (low * .55 * e + mid * .34 * e ** 1.3 + hi * .20 * np.roll(e, int(.22 * SR)) ** 1.1) * (.45 + .75 * k)
def pluck(at, m, g):
    f = 440 * 2 ** ((m - 69) / 12); q_ = np.arange(int(1.8 * SR)) / SR; i = int(at * SR); x = g * np.minimum(1, q_ / .004) * (np.sin(2 * np.pi * f * q_) * np.exp(-q_ * 3.6) + .28 * np.sin(4 * np.pi * f * q_) * np.exp(-q_ * 7)); e = min(N, i + len(x)); y[i:e] += x[:e - i]
for k in range(6): q_ = np.arange(int(.07 * SR)) / SR; i = int((18.05 + k * .25) * SR); y[i:i + len(q_)] += .22 * np.sin(2 * np.pi * (130 * q_ + 3 * (1 - np.exp(-q_ * 60)))) * np.exp(-q_ * 60)
pluck(19.85, 67, .20); pluck(20.15, 63, .20); pluck(20.45, 60, .22)
y[-int(1.2 * SR):] *= np.linspace(1, 0, int(1.2 * SR)); y[:int(.4 * SR)] *= np.linspace(0, 1, int(.4 * SR)); y = np.tanh(y * 1.5); y *= .6 / np.abs(y).max(); sf.write(TMP + '/a.wav', np.stack([y, np.roll(y, 400) * .9 + y * .1], 1).astype(np.float32), SR, subtype='PCM_16')
ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', TMP + '/a.wav', '-c:v', 'libx264', '-crf', '21', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-shortest', TMP + '/tmp.mp4'], stdin=subprocess.PIPE); b = Beach()
for k in range(int(round(DUR * FPS))): ff.stdin.write(cv2.cvtColor(frame(b, k / FPS), cv2.COLOR_BGR2RGB).tobytes())
ff.stdin.close(); assert ff.wait() == 0; os.replace(TMP + '/tmp.mp4', OUT); print(OUT, DUR, 's')
