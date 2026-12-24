"""genuary 3, 2027: a new tool in the toolbox. we learned to knit, and there's one mistake in it.
   python3 knit.py out.mp4      or      python3 knit.py out.png T [T ...]"""
import sys, os, math, subprocess
OUT = sys.argv[1]; AT = [float(a) for a in sys.argv[2:]]; sys.argv = ['x']
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/fifteen', '/tmp/live/renderer/receipts']
import numpy as np, cv2, soundfile as sf
from show import PART, folk
from playwright.sync_api import sync_playwright
W, H, FPS, SR, TMP = 1080, 1350, 30, 48000, '/tmp/wk/knit'; CW, RH, COLS, X0, FOOT = 18, 17, 50, 58, 1306
Y = {'.': '#20305f', 'c': '#f6ead0', 'r': '#c8372c', 'm': '#e5a52c', 'g': '#2f8f70', 'p': '#f2a4ac', 'k': '#1b1a22', 'w': '#fffaf0'}; BG, NAVY, RED = '#d5e7dd', '#13204d', '#c92c12'
# ------------------------------------------------ the chart, bottom row first
MUG = ['..m...m....', '...m...m...', '.ccccccc...', '.cccccccccc', '.ccccccc..c', '.ccccccc..c', '.cccccccccc', '.ccccccc...', '..ccccc....']
STAPLE = ['............', '..rrrrrrrrr.', '.rrrrrrrrrrr', '.........rrr', 'rr.......rrr', 'cccccccccccc', '............']
def tile(m, gap, off=0):
    w = len(m[0]) + gap; return [''.join((m[j] + '.' * gap)[(i + off) % w] for i in range(COLS)) for j in range(len(m))]
def zig(a, b, n=4): return [''.join(a if (i + j) % n == 0 or (i - j) % n == 0 else b for i in range(COLS)) for j in range(3)]
def noun(b, h, g):
    gr = folk.grid([PART['bodies']['body-' + b], PART['heads']['head-' + h], PART['glasses']['glasses-square-' + g]]); return [[('#' + gr[j][i][:6]) if gr[j][i] else None for i in range(32)] for j in range(32)]
top = []                                                                  # top to bottom, then turned over
top += ['.' * COLS] + ['c' * COLS] + tile(STAPLE, 1, 7) + ['c' * COLS] + ['.' * COLS]
body = [['.'] * COLS for _ in range(35)]; N = noun('red', 'beanie', 'black')
for j in range(32):
    for i in range(32):
        if N[j][i]: body[j + 3][i + 9] = N[j][i]
FLAKE = ['..c..', 'c.c.c', '.ccc.', 'c.c.c', '..c..']
for fx, fy in ((2, 4), (2, 13), (2, 22), (43, 4), (43, 13), (43, 22)):
    for j in range(5):
        for i in range(5):
            if FLAKE[j][i] != '.': body[fy + j][fx + i] = 'c'
top += body + ['c' * COLS] + tile(MUG, 1, 11) + ['c' * COLS] + zig('r', '.') + ['.' * COLS]
CHART = [list(r) for r in top][::-1]; RIB = 5; CHART = [['r'] * COLS for _ in range(RIB)] + CHART; ROWS = len(CHART); CHARTS = []
for (rr, cc), wool in (((-14, 45), 'm'), ((-29, 6), 'p')):           # one mistake each time. never the same one
    q = [list(x) for x in CHART]; assert q[rr][cc] == '.', q[rr][cc]; q[rr][cc] = wool; CHARTS.append(q)
WHICH = [0]
hexc = lambda c: Y.get(c, c); bgr = lambda c: np.array([int(hexc(c)[i:i + 2], 16) for i in (5, 3, 1)], np.float32)
# ------------------------------------------------ one stitch: two strands of wool leaning on each other
S = 6; SW, SH = CW + 4, int(RH * 1.75)
def lobe(sg):
    h, w = SH * S, SW * S; yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); cx, cy = w / 2 + sg * CW * S * .245, h * .46; a = math.radians(sg * 21); u = (xx - cx) * math.cos(a) - (yy - cy) * math.sin(a); v = (xx - cx) * math.sin(a) + (yy - cy) * math.cos(a)
    rx, ry = CW * S * .265, SH * S * .47; q = (np.abs(u / rx)) ** 2.2 + (np.abs(v / ry)) ** 2.6; m = np.clip((1 - q) * 9, 0, 1); lit = .62 + .46 * np.sqrt(np.clip(1 - np.minimum(1, q), 0, 1)) - .10 * (u / rx) + .055 * np.sin((v * 1.0 + u * 1.4) / S * 1.9); return m, lit
(ml, ll), (mr, lr) = lobe(-1), lobe(1); small = lambda a: cv2.resize(a, (SW, SH), interpolation=cv2.INTER_AREA)
MASK = small(np.maximum(ml, mr)); LIT = small(np.where(mr > ml, lr, ll)); SHAD = cv2.GaussianBlur(np.pad(MASK, 3), (0, 0), 1.6)
def purl():
    h, w = SH * S, SW * S; yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); q = ((xx - w / 2) / (CW * S * .5)) ** 4 + ((yy - h * .46) / (RH * S * .40)) ** 2; m = np.clip((1 - q) * 8, 0, 1); return small(m), small(.50 + .34 * np.sqrt(np.clip(1 - np.minimum(1, q), 0, 1)))
PM, PL = purl(); R = np.random.default_rng(3); JIT = R.normal(0, 1, (ROWS, COLS, 3))
def stitch(im, r, c):
    col = CHARTS[WHICH[0]][r][c]; rib = r < RIB and c % 4 in (2, 3); m, l = (PM, PL) if rib else (MASK, LIT); jx, jy, jl = JIT[r, c]; x = int(round(X0 + c * CW - 2 + jx * .45)); y = int(round(FOOT - (r + 1) * RH - SH * .22 + jy * .5)); a = im[y:y + SH, x:x + SW]
    if a.shape[:2] != (SH, SW): return
    under = im[FOOT - (r + 1) * RH:FOOT - r * RH + 2, X0 + c * CW:X0 + (c + 1) * CW]; under[:] = np.clip(bgr(col) * .55, 0, 255)
    k = np.clip(bgr(col) * (l * (1 + .035 * jl))[..., None], 0, 255); a[:] = (a * (1 - m[..., None]) + k * m[..., None]).astype(np.uint8)
order = [(r, c if r % 2 else COLS - 1 - c) for r in range(ROWS) for c in range(COLS)]; TOTAL = len(order)
# ------------------------------------------------ time. it starts finished, and somebody's seen the mistake
U0, U1, T0, T1, DUR = 1.8, 4.0, 4.35, 15.6, 19.4
def done(t):
    if t < U0: return TOTAL
    if t < U1: u = (t - U0) / (U1 - U0); return int(TOTAL * (1 - u ** 1.7))
    u = min(1, max(0, (t - T0) / (T1 - T0))); return int(TOTAL * (.05 * u + .95 * u ** 2.3)) if u < 1 else TOTAL
F = '/tmp/wk/presents/public/lights/jost-latin-%d-normal.woff2'; CSS = f'<meta charset="utf-8"><style>@font-face{{font-family:J;src:url(file://{F % 700});font-weight:700}}@font-face{{font-family:J;src:url(file://{F % 500});font-weight:500}}body{{margin:0;background:transparent}}svg{{display:block;font-family:J}}</style>'
def text(name, body, w, h):
    open(TMP + '/p.html', 'w').write(CSS + f'<svg width="{w}" height="{h}" viewBox="0 0 {w} {h}" xmlns="http://www.w3.org/2000/svg">{body}</svg>')
    with sync_playwright() as p: b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files']); g = b.new_page(viewport={'width': w, 'height': h}); g.goto(f'file://{TMP}/p.html'); g.evaluate('document.fonts.ready'); g.wait_for_timeout(150); g.screenshot(path=f'{TMP}/{name}.png', omit_background=True); b.close()
    return cv2.imread(f'{TMP}/{name}.png', -1)
T_A = text('a', f'<text x="56" y="98" font-size="92" font-weight="700" fill="{NAVY}" letter-spacing="-3">we learned to knit.</text><text x="1026" y="1338" font-size="26" font-weight="700" text-anchor="end" fill="{NAVY}">@officenoun</text>', W, H)
T_B = text('b', f'<text x="56" y="152" font-size="42" font-weight="500" fill="{RED}">there’s one mistake in it.</text>', W, H); T_C = text('c', f'<text x="56" y="152" font-size="42" font-weight="500" fill="{RED}">so we started again.</text>', W, H)
def over(im, t, k=1.0):
    a = t[..., 3]; ys, xs = np.where(a > 0); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; m = (a[y0:y1, x0:x1].astype(np.float32) / 255 * k)[..., None]; q = im[y0:y1, x0:x1]; q[:] = (q * (1 - m) + t[y0:y1, x0:x1, :3] * m).astype(np.uint8)
def rod(im, p, q, w, c):
    """a needle: round, wooden, lit from above"""
    p, q = np.array(p, float), np.array(q, float); d = (q - p) / np.linalg.norm(q - p); n = np.array([-d[1], d[0]]); n = n if n[1] < 0 else -n; f = lambda v: tuple(int(round(z * 16)) for z in v); b = bgr(c)
    cv2.line(im, f(p - n * 3 + [0, 5]), f(q - n * 3 + [0, 5]), tuple((bgr(BG) * .82).tolist()), w, cv2.LINE_AA, 4)
    for k, s in ((1.0, .72), (.74, .95), (.34, 1.14)): cv2.line(im, f(p + n * w * (1 - k) * .28), f(q + n * w * (1 - k) * .28), tuple(np.clip(b * s, 0, 255).tolist()), max(1, int(w * k)), cv2.LINE_AA, 4)
base = np.empty((H, W, 3), np.uint8); base[:] = bgr(BG); q_ = np.random.default_rng(1).normal(0, 1, (H // 4, W // 4)).astype(np.float32); base = np.clip(base + cv2.resize(q_, (W, H))[..., None] * 1.2, 0, 255).astype(np.uint8)
sh = np.zeros((H, W), np.float32); FAB = base.copy(); upto = [0, 0]
def ball(im, spin, r):
    """the wool that's left"""
    cx, cy = 1012, 1296 - r; cv2.circle(im, (cx + 4, cy + 7), r, tuple((bgr(BG) * .82).tolist()), -1, cv2.LINE_AA); b = bgr('.'); cv2.circle(im, (cx, cy), r, tuple((b * .8).tolist()), -1, cv2.LINE_AA)
    for k in range(5):
        a = spin + k * 36
        for j in range(-3, 4): cv2.ellipse(im, (cx, cy), (r - 2, max(2, int(abs(r * .30 * j)))), a, 0 if j > 0 else 180, 180 if j > 0 else 360, tuple(np.clip(b * (1.0 + .16 * ((j + k) % 3)), 0, 255).tolist()), 2, cv2.LINE_AA)
SNAP = [[], []]
for w in (0, 1):                                                          # the whole thing, twice, remembered row by row
    WHICH[0] = w; im_ = base.copy(); SNAP[w].append(im_.copy())
    for r_ in range(ROWS):
        for c_ in range(COLS): stitch(im_, r_, c_)
        SNAP[w].append(im_.copy())
def state(t):
    n = done(t); WHICH[0] = 0 if t < U1 + .1 else 1; r, k = divmod(n, COLS)
    if WHICH[0] == 1 and FAB is not None and upto[0] <= n and upto[1] == 1:
        for i in range(upto[0], n): stitch(FAB, *order[i])
    else:
        FAB[:] = SNAP[WHICH[0]][r]
        for i in range(r * COLS, n): stitch(FAB, *order[i])
    upto[0], upto[1] = n, WHICH[0]; return n
def frame(t):
    n = state(t); im = FAB.copy(); CHART = CHARTS[WHICH[0]]; full = n >= TOTAL; back = U0 <= t < T0; r, c = order[min(n, TOTAL - 1)]; left = 1 - n / TOTAL
    out = (max(0, (t - T1 - .25) / .7) if t > T1 else 9) if full else 0; e = out * out * 1300
    if back and n > 0:                                                    # pulling it out: the wool comes away with the bends still in it
        x, y0 = X0 + (c + .5) * CW, FOOT - (r + 1) * RH; P = []
        for s_ in np.linspace(0, 1, 170): px = (1 - s_) ** 2 * x + 2 * (1 - s_) * s_ * (x + 330) + s_ * s_ * 1012; py = (1 - s_) ** 2 * y0 + 2 * (1 - s_) * s_ * (y0 - 150) + s_ * s_ * 1236; k_ = 9 * (1 - s_ * .6); P.append((px + k_ * math.cos(s_ * 150 + t * 40), py + k_ * math.sin(s_ * 150 + t * 40)))
        P = np.round(np.array(P) * 16).astype(np.int32); col = CHART[r][c]; cv2.polylines(im, [P], False, tuple((bgr(col) * .75).tolist()), 6, cv2.LINE_AA, 4); cv2.polylines(im, [P - 14], False, tuple(np.clip(bgr(col) * 1.1, 0, 255).tolist()), 2, cv2.LINE_AA, 4)
    if (not full and not back) or (full and out < 1.2):
        ny = FOOT - (r + 1) * RH - 5 - (RH if full else 0) * 0; go = 1 if r % 2 else -1; x = X0 + (c + .5) * CW
        rod(im, (-60 - e, ny), (X0 + COLS * CW + 74 - e, ny), 15, '#d6a868'); cv2.circle(im, (int(X0 + COLS * CW + 78 - e), int(ny)), 14, tuple(bgr('r').tolist()), -1, cv2.LINE_AA) if e < 1 else None
        if not full or out <= 0:                                       # the row that's on the needle
            for k in range(COLS):
                on = (k <= c if go > 0 else k >= c) if not full else True; col = CHART[r][k] if on else CHART[max(0, r - 1)][k]; xx = X0 + (k + .5) * CW
                cv2.ellipse(im, (int(xx), int(ny + 3)), (6, 12), 0, 180, 360, tuple(np.clip(bgr(col) * .78, 0, 255).tolist()), 5, cv2.LINE_AA); cv2.ellipse(im, (int(xx - 1), int(ny + 2)), (6, 12), 0, 190, 330, tuple(np.clip(bgr(col) * 1.06, 0, 255).tolist()), 2, cv2.LINE_AA)
        if not full:
            slow = t < T0 + 3.4; ph = (n % 1) if False else (t * (2.4 if slow else 9)) % 1; dip = 10 * math.sin(ph * math.pi); tip = (x + go * 4, ny - 4 - dip * .5); tail = (x - go * 330, ny - 210 - dip); rod(im, tail, tip, 13, '#e0b67a')
            if x + 0 < 1010:                                           # the strand, to the ball
                P = np.array([(1 - s) ** 3 * np.array([x, ny]) + 3 * (1 - s) ** 2 * s * np.array([x + 60, ny - 90]) + 3 * (1 - s) * s * s * np.array([1070, ny - 60 + 200]) + s ** 3 * np.array([1012 + 40, 1240]) for s in np.linspace(0, 1, 40)]); cv2.polylines(im, [np.round(P * 16).astype(np.int32)], False, tuple((bgr(CHART[r][c]) * .8).tolist()), 5, cv2.LINE_AA, 4); cv2.polylines(im, [np.round((P + [-1, -1]) * 16).astype(np.int32)], False, tuple(np.clip(bgr(CHART[r][c]) * 1.08, 0, 255).tolist()), 2, cv2.LINE_AA, 4)
    if left > .03: ball(im, n * (1.7 if not back else -.9), int(20 + 42 * math.sqrt(left)))
    over(im, T_A); 
    if t < U0 + .25 or t > T1 + .9: over(im, T_B)
    elif U0 + .7 < t < T1 - 1: over(im, T_C)
    return im
if AT: cv2.imwrite(OUT, cv2.hconcat([cv2.resize(frame(a), (W * 2 // 3, H * 2 // 3), interpolation=cv2.INTER_AREA) for a in AT])); sys.exit()
from scipy.signal import butter, lfilter
y = np.zeros(int(SR * (DUR + 2))); q3 = np.random.default_rng(7)
def add(at, x): i = int(at * SR); y[i:i + len(x)] += x
def click(at, f, g): n = np.arange(int(.05 * SR)) / SR; add(at, g * np.sin(2 * np.pi * f * n) * np.exp(-n * 130) + g * .5 * np.sin(2 * np.pi * f * 2.72 * n) * np.exp(-n * 190))
def pluck(at, m, g): f = 440 * 2 ** ((m - 69) / 12); n = np.arange(int(1.6 * SR)) / SR; add(at, g * np.minimum(1, n / .004) * (np.sin(2 * np.pi * f * n) * np.exp(-n * 4) + .3 * np.sin(4 * np.pi * f * n) * np.exp(-n * 8)))
m_ = int((U1 - U0) * SR); q4 = np.arange(m_) / SR; rate = 26 + 70 * (q4 / (U1 - U0)) ** 1.4; ph_ = np.cumsum(rate) / SR; add(U0, (np.exp(-((ph_ % 1) * 9)) * np.sin(2 * np.pi * np.cumsum(620 - 330 * q4 / (U1 - U0)) / SR)) * .16 * np.minimum(1, q4 / .05) * np.minimum(1, (U1 - U0 - q4) / .08))
for m, d in ((76, .0), (72, .13), (67, .26)): pluck(U0 - .55 + d, m + 5, .06)
last = -1; tl = -1
for i in range(int((T1 - T0) * 400)):
    t = T0 + i / 400; n = done(t)
    if n != last and t - tl > .052: click(t, 1500 + 500 * q3.random() + (380 if (n % 2) else 0), .10 + .05 * q3.random()); tl = t
    last = n
PAT = [60, 64, 67, 72, 67, 64, 57, 60, 64, 69, 64, 60, 53, 57, 60, 65, 60, 57, 55, 59, 62, 67, 62, 59]; t = T0
k = 0
while t < T1 - .1: pluck(t, PAT[k % 24] + 12, .085); k += 1; t += .30
for m, d in ((60, 0), (64, .09), (67, .18), (72, .27), (76, .4)): pluck(T1 + .1 + d, m + 12, .13)
pluck(T1 + 1.0, 71 + 12, .12); pluck(T1 + 1.32, 72 + 12, .12)
y = y[:int(SR * DUR)]; y[-int(.8 * SR):] *= np.linspace(1, 0, int(.8 * SR)); y = np.tanh(y * 2.6) * .55; y *= .7 / np.abs(y).max(); sf.write(TMP + '/a.wav', np.stack([y, np.roll(y, 12)], 1).astype(np.float32), SR, subtype='PCM_16')
ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', TMP + '/a.wav', '-c:v', 'libx264', '-crf', '18', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-shortest', TMP + '/tmp.mp4'], stdin=subprocess.PIPE)
for n in range(int(round(DUR * FPS))): ff.stdin.write(cv2.cvtColor(frame(n / FPS), cv2.COLOR_BGR2RGB).tobytes())
ff.stdin.close(); assert ff.wait() == 0; os.replace(TMP + '/tmp.mp4', OUT); print(OUT, DUR, 's', ROWS, 'rows', TOTAL, 'stitches')
