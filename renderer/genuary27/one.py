"""genuary 10, 2027: single line. somebody finds the end of it.   python3 one.py out.mp4   or   python3 one.py out.png T [T ...]"""
import sys, os, math, ctypes, subprocess
OUT = sys.argv[1]; AT = [float(a) for a in sys.argv[2:]]; sys.argv = ['x']
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/fifteen', '/tmp/live/renderer/receipts']
import numpy as np, cv2, soundfile as sf
from show import PART, folk
from playwright.sync_api import sync_playwright
W, H, FPS, SR, TMP = 1080, 1350, 30, 48000, '/tmp/wk/one'; r = np.random.default_rng(10); f32 = np.float32; PAPER, INK, RED = '#f7f1e3', '#13204d', '#c92c12'
rgb = lambda c: [int(c[i:i + 2], 16) for i in (1, 3, 5)]
if not os.path.exists(TMP + '/one.so'): subprocess.run(['gcc', '-O3', '-march=native', '-ffast-math', '-shared', '-fPIC', '-o', TMP + '/one.so', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'one.c'), '-lm'], check=True)
C = ctypes.CDLL(TMP + '/one.so'); U8, FP = ctypes.POINTER(ctypes.c_uint8), ctypes.POINTER(ctypes.c_float)
def seg(m, p): p = np.ascontiguousarray(p, f32); C.seg(m.ctypes.data_as(U8), W, H, p.ctypes.data_as(FP), len(p)) if len(p) > 1 else None
def grid(b, h, g): return folk.grid([PART['bodies']['body-' + b], PART['heads']['head-' + h], PART['glasses']['glasses-' + g]])
def tone(gr): t = np.full((32, 32), -1., f32); [t.__setitem__((j, i), sum(int(gr[j][i][k:k + 2], 16) / 255 * q for k, q in ((0, .299), (2, .587), (4, .114)))) for j in range(32) for i in range(32) if gr[j][i]]; return t
def sprite(gr, z): im = np.zeros((32, 32, 4), np.uint8); [im.__setitem__((j, i), [int(gr[j][i][k:k + 2], 16) for k in (0, 2, 4)] + [255]) for j in range(32) for i in range(32) if gr[j][i]]; return cv2.resize(im, (32 * z, 32 * z), interpolation=cv2.INTER_NEAREST)
R, GAP, CX, CY, Z, STEP = 486, 9.0, 540, 570, 31, 2.0; N = int(math.pi * R * R / GAP / STEP); S_ = np.arange(N) * STEP                        # the whole line, from the middle out
rad = np.sqrt(np.maximum(.4, GAP * S_ / math.pi)); ang = 2 * np.pi * rad / GAP; ang -= ang[-1]                                                   # its loose end is always at three o'clock
T_ = cv2.resize(tone(grid('grayscale-8', 'panda', 'square-black')), None, fx=Z, fy=Z, interpolation=cv2.INTER_NEAREST); x, y = CX + rad * np.cos(ang), CY + rad * np.sin(ang)
u = np.round(x - CX + 16 * Z).astype(int); v = np.round(y - CY + 18.5 * Z).astype(int); ok = (u >= 0) & (v >= 0) & (u < 32 * Z) & (v < 32 * Z); t = np.full(N, -1., f32); t[ok] = T_[v[ok], u[ok]]
WID = np.convolve(np.where(t < 0, 1.15, 1.5 + (1 - t) ** 1.15 * (GAP - 1.5)), np.ones(3) / 3, 'same').astype(f32); DARK = np.clip((WID - 1.15) / (GAP - 1.15), 0, 1)
FULL = np.stack([x, y, WID], 1).astype(f32); LEN = N * STEP; HIM = sprite(grid('red', 'beanie', 'square-blue'), 7); FLOOR = 1262
D0, D1, MON, FRI, OFF, SAY, DUR = -2.8, 7.6, 8.9, 12.6, 16.2, 17.2, 20.8
F = '/tmp/wk/presents/public/lights/jost-latin-%d-normal.woff2'; CSS = f'<meta charset="utf-8"><style>@font-face{{font-family:J;src:url(file://{F % 700});font-weight:700}}body{{margin:0;background:transparent}}svg{{display:block;font-family:J;font-weight:700}}</style>'; L = {}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files']); g = b.new_page(viewport={'width': W, 'height': H})
    for k, body in dict(mon=f'<text x="64" y="112" font-size="56" fill="{RED}">monday</text>', fri=f'<text x="64" y="112" font-size="56" fill="{RED}">friday</text>', say=f'<text x="540" y="470" font-size="104" fill="{INK}" text-anchor="middle" letter-spacing="-3">it was only</text><text x="540" y="580" font-size="104" fill="{INK}" text-anchor="middle" letter-spacing="-3">the one line.</text>', sig=f'<text x="64" y="1306" font-size="28" fill="{INK}">@officenoun</text>').items():
        open(TMP + '/p.html', 'w').write(CSS + f'<svg width="{W}" height="{H}" viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg">{body}</svg>'); g.goto(f'file://{TMP}/p.html'); g.evaluate('document.fonts.ready'); g.wait_for_timeout(80); g.screenshot(path=TMP + '/l.png', omit_background=True); L[k] = cv2.cvtColor(cv2.imread(TMP + '/l.png', -1), cv2.COLOR_BGRA2RGBA)
    b.close()
LUT = [np.array([int(a + (b - a) * i / 255 + .5) for i in range(256)], np.uint8) for a, b in zip(rgb(PAPER), rgb(INK))]
def ink(m): return cv2.merge([cv2.LUT(m, q) for q in LUT])
def put(im, t, x=0, y=0, k=1.0):
    x, y = int(round(x)), int(round(y)); h, w = t.shape[:2]; y0, y1, x0, x1 = max(0, y), min(H, y + h), max(0, x), min(W, x + w)
    if y1 <= y0 or x1 <= x0: return
    t = t[y0 - y:y1 - y, x0 - x:x1 - x]; ys, xs = np.where(t[..., 3] > 0)
    if not len(ys): return
    a, b, c, d = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; m = (t[a:b, c:d, 3].astype(f32) * (k / 255))[..., None]; q = im[y0 + a:y0 + b, x0 + c:x0 + d]; q[:] = (q * (1 - m) + t[a:b, c:d, :3] * m + .5).astype(np.uint8)
def noise(n, step, seed): q = np.random.default_rng(seed); k = q.normal(0, 1, int(n / step) + 4); i = np.arange(n) / step; j = i.astype(int); f = i - j; f = f * f * (3 - 2 * f); return k[j] * (1 - f) + k[j + 1] * f
def heap(cx, w, h, n, seed):
    """the same line, on the floor"""
    a = np.cumsum(.030 + .028 * noise(n, 90, seed)); px = noise(n, 260, seed + 1) * .46 + .26 * np.cos(a) + .12 * noise(n, 60, seed + 2); px = np.tanh(px * .95); top = np.maximum(.05, (1 - np.abs(px) ** 2.2) ** .8 * (.93 + .07 * np.sin(px * 5 + seed))); up = .5 + .5 * np.tanh(noise(n, 230, seed + 3) * .9 + .75 * np.sin(a * .97)); x = cx + px * w / 2; y = FLOOR + 6 - up * top * h - np.abs(np.sin(a * 3)) * 2
    k = np.arange(n) * 7 % (N - 1); return np.stack([x, y, np.clip(WID[N - 1 - k] * .78, 1.5, 6.5)], 1).astype(f32)
HX = 906; HAND = (HX - 60, 1168)                                                       # where he stands, and what he's got hold of
PILE = {'mon': heap(560, 330, 74, 900, 3), 'fri': heap(420, 700, 500, 12000, 8)}; base = {}
def spool(m, s):
    """what's left on it, with the loose end coming off at three o'clock"""
    n = max(2, int(s / STEP)); a = ang[:n] - ang[n - 1]; seg(m, np.stack([CX + rad[:n] * np.cos(a), CY + rad[:n] * np.sin(a), WID[:n]], 1)); return CX + rad[n - 1], CY
def thread(m, a, b, s, sag=0): n = 240; q = np.linspace(0, 1, n); d = math.hypot(b[0] - a[0], b[1] - a[1]); i = np.clip(((s + q * d) / STEP).astype(int), 0, N - 1); seg(m, np.stack([a[0] + (b[0] - a[0]) * q + sag * np.sin(np.pi * q), a[1] + (b[1] - a[1]) * q, np.maximum(1.5, WID[i])], 1))
ease = lambda q: (lambda k: k * k * (3 - 2 * k))(max(0., min(1., q))); PEN = np.zeros((H, W), np.uint8); at_ = [N]
def drawn(t): return int(N * (1 - max(0, min(1, (t - D0) / (D1 - D0))) ** 1.08))      # from the outside in
LEFT_M = LEN - 2600; S0 = GAP and (math.pi * 84 ** 2 / GAP)
def left(t): return LEN - 760 * max(0, t - MON - .9) ** 1.5 if t < FRI else max(0, S0 * (1 - ((t - FRI) / (OFF - FRI)) ** 1.0))
def him(im, t, x=HX):
    tug = 0 if t < MON + .9 or t > OFF else 5 * math.sin((t - MON) * 9) + 5; put(im, HIM, x - 112, FLOOR - 224 + tug * .6)
def frame(t):
    if t < MON:
        k = drawn(t)
        if k > at_[0]: PEN[:] = 0; at_[0] = N
        seg(PEN, FULL[max(0, k):at_[0] + 1]); at_[0] = k; im = ink(PEN)
        if t > D1 + .35: put(im, HIM, HX - 112 + 320 * (1 - ease((t - D1 - .35) / .8)), FLOOR - 224 - abs(math.sin(t * 13)) * 12 * (t < D1 + 1.15))      # somebody comes in
    elif t < FRI:
        m = np.zeros((H, W), np.uint8); s = left(t); e = spool(m, s); q = ease((t - MON) / .8); go = LEN - s; tail = (e[0] + (HAND[0] - e[0]) * q, e[1] + (HAND[1] - e[1]) * q); thread(m, e, tail, s, 14 * (1 - min(1, go / 200)))
        if go > 260: n = int(min(900, (go - 260) * .75)); seg(m, PILE['mon'][:n]); thread(m, HAND, tuple(PILE['mon'][n - 1][:2]), s)
        im = ink(m); him(im, t); put(im, L['mon'], 0, 0, min(1, (t - MON) / .2))
    else:
        if 'fri' not in base: base['fri'] = np.zeros((H, W), np.uint8); seg(base['fri'], PILE['fri'])
        m = base['fri'].copy(); s = left(t)
        if s > 60: e = spool(m, s); thread(m, e, HAND, s); thread(m, HAND, tuple(PILE['fri'][-1][:2]), s)
        else:                                                                          # and that's the end of it
            u = t - OFF; w = max(0, 1 - u / .5); n = 200; q = np.linspace(0, 1, n); ex, ey = CX + (HAND[0] - CX) * (1 - w), CY + (HAND[1] - CY) * min(1, (1 - w) ** 2 * 1.02); seg(m, np.stack([ex + (HAND[0] - ex) * q + 46 * w * np.sin(q * 9 + u * 20) * np.sin(np.pi * q), ey + (HAND[1] - ey) * q, np.full(n, 2.2)], 1)) if w > .02 else None
            a = HAND; b = (HAND[0] - 26, FLOOR + 2); k = min(1, max(0, u - .4) / .3); thread(m, (a[0], a[1] + (b[1] - a[1]) * k), tuple(PILE['fri'][-1][:2]), 500)
        im = ink(m); him(im, t); put(im, L['fri'], 0, 0, 1 if t < SAY else max(0, 1 - (t - SAY) / .2))
        if t > SAY: put(im, L['say'], 0, 14 * (1 - min(1, (t - SAY) / .25)) ** 2, min(1, (t - SAY) / .25))
    put(im, L['sig']) if t < MON or t < FRI else put(im, L['sig'], 0, 26)
    return im
if AT: cv2.imwrite(OUT, cv2.cvtColor(cv2.hconcat([cv2.resize(frame(a), (W // 2, H // 2), interpolation=cv2.INTER_AREA) for a in AT]), cv2.COLOR_RGB2BGR)); sys.exit()
from scipy.signal import butter, lfilter
M = int(SR * DUR); y = np.zeros(M + SR * 4); mid = lambda m: 440 * 2 ** ((m - 69) / 12)                     # one line, so one voice
def add(at, x): i = int(at * SR); y[i:i + len(x)] += x
SC = [0, 2, 4, 7, 9]; note = lambda k: 45 + 12 * (k // 5) + SC[k % 5]
tt = np.arange(0, D1, 1 / 24); pos = np.array([drawn(q) for q in tt]); ph = 0.; out = []; prev = 0
for i, q in enumerate(tt):                                                             # it reads the picture as it goes round: dark is loud, and further in is higher
    n = SR // 24; k = max(0, pos[i]); d = float(DARK[max(0, k - 700):k + 1].mean()) if k > 0 else 0; f = mid(note(int((1 - rad[min(N - 1, k)] / R) * 17 + d * 5))); g = .035 + d * .34; e = np.arange(n) / SR; amp = np.linspace(prev, g, n); p = ph + 2 * np.pi * f * e; ph = (p[-1] + 2 * np.pi * f / SR) % (2 * np.pi); out.append(amp * (np.sin(p) + .42 * np.sin(2 * p) + .2 * np.sin(3 * p) + .08 * np.sin(5 * p))); prev = g
x = np.concatenate(out); b, a = butter(2, 2600 / (SR / 2)); x = lfilter(b, a, x); x[-3000:] *= np.linspace(1, 0, 3000); add(0, x)
def pluck(at, m, g=.2, d=1.2, bend=0): e = np.arange(int(d * SR)) / SR; f = mid(m); w = 2 * np.pi * f * (e + bend * (1 - np.exp(-e * 7)) / 7); add(at, g * np.minimum(1, e / .002) * sum(np.sin(w * h) * np.exp(-e * (3 + h * 2.2)) / h for h in range(1, 7)))
pluck(D1 + .05, 69, .22, 1.6); [pluck(D1 + .42 + i * .235, 40, .07, .12) for i in range(3)]
last = -1; q = MON + .9
while q < OFF:                                                                         # every time something thick goes through his hands
    s = left(q); i = int(s / STEP); dk = DARK[min(N - 1, max(0, i))] > .4
    if q < FRI and dk and last != 1: pluck(q, note(3 + int(6 * (1 - rad[min(N - 1, i)] / R))) + 12, .12, .5)
    last = 1 if dk else 0; q += 1 / 60
for i in range(16): q = i / 15; pluck(MON + .9 + (FRI - MON - .95) * q ** .72, note(4 + i // 3), .07 + .05 * (i % 4 == 0), .5)
n = 34; [pluck(FRI + (OFF - FRI) * (1 - (1 - i / n) ** 1.7), note(6 + int(i * .42)), .10 + .05 * (i % 4 == 0), .3) for i in range(n)]
pluck(OFF, 57, .42, 1.6, -.5); [pluck(SAY + .1 + i * .16, m, .15, 2.4) for i, m in enumerate((57, 64, 69))]
y = np.tanh(y[:M] * 1.9); y[-int(.6 * SR):] *= np.linspace(1, 0, int(.6 * SR)); y *= .72 / np.abs(y).max(); sf.write(TMP + '/a.wav', np.stack([y, np.roll(y, 9)], 1).astype(np.float32), SR, subtype='PCM_16')
ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', TMP + '/a.wav', '-c:v', 'libx264', '-crf', '20', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-shortest', TMP + '/tmp.mp4'], stdin=subprocess.PIPE)
for n in range(int(round(DUR * FPS))): ff.stdin.write(frame(n / FPS).tobytes())
ff.stdin.close(); assert ff.wait() == 0; os.replace(TMP + '/tmp.mp4', OUT); print(OUT, DUR, 's', f'{LEN:.0f} px of line')
