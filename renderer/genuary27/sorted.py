"""genuary 15, 2027: pixel sorting. he was told to get himself sorted.   python3 sorted.py out.mp4   or   python3 sorted.py out.png T [T ...]"""
import sys, os, math, subprocess
OUT = sys.argv[1]; AT = [float(a) for a in sys.argv[2:]]; sys.argv = ['x']
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/fifteen', '/tmp/live/renderer/receipts']
import numpy as np, cv2, soundfile as sf
from show import PART, folk
from playwright.sync_api import sync_playwright
W, H, FPS, SR, TMP = 1080, 1350, 30, 48000, '/tmp/wk/sorted'; r = np.random.default_rng(15); f32 = np.float32; WALL, SKIRT, CARPET, NAVY, RED = '#f6d9a8', '#e8c187', '#33488f', '#13204d', '#c92c12'
rgb = lambda c: tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)); os.makedirs(TMP, exist_ok=True)
gb, gh, gg = (folk.grid([PART[k][n]]) for k, n in (('bodies', 'body-teal'), ('heads', 'head-cat'), ('glasses', 'glasses-square-red')))
P = []                                                                                # every pixel he's got: where it is, what colour, and what it's part of
for j in range(32):
    for i in range(32):
        q, part = (gg[j][i], 'g') if gg[j][i] else (gh[j][i], 'h') if gh[j][i] else (gb[j][i], 'b') if gb[j][i] else (None, None)
        if q: P.append(dict(i=i, j=j, c=tuple(int(q[k:k + 2], 16) for k in (0, 2, 4)), k=(part, q[:6])))
N_ = {}
for p in P: N_[p['k']] = N_.get(p['k'], 0) + 1
ORD = sorted(N_, key=lambda k: -N_[k])
if '--list' in OUT: print([(k, N_[k]) for k in ORD]); sys.exit()
NAME = {('b', None): 'jumper'}; Z, X0, FL, BZ = 23, (W - 32 * 23) // 2, 1062, 20; WIDE = lambda n: max(1, round(math.sqrt(n * .52))) if n > 3 else 1
def label(k):
    part, c = k; q = [int(c[i:i + 2], 16) for i in (0, 2, 4)]; m = sum(q)
    if part == 'b': return 'jumper'
    if part == 'g': return 'eyes' if m > 700 else 'the middles' if m < 60 else 'glasses'
    return None
HANDS = ['cat', 'cheeks', 'whiskers', 'mouth', 'nose', 'misc.', 'misc. 2', 'misc. 3']
h = [k for k in ORD if k[0] == 'h']; LAB = {k: label(k) or HANDS[min(h.index(k), len(HANDS) - 1)] for k in ORD}
wid = [WIDE(N_[k]) for k in ORD]; GAP_ = 30; tot = sum(wid) * BZ + GAP_ * (len(ORD) - 1); x = (W - tot) // 2; PX = {}
for k, w in zip(ORD, wid): PX[k] = (x, w); x += w * BZ + GAP_
cnt = {k: 0 for k in ORD}; T0, T1, FLY = 1.7, 7.6, .72
seq = sorted(range(len(P)), key=lambda q: ({'b': 0, 'g': 1, 'h': 2}[P[q]['k'][0]] * 1100 + (P[q]['j'] if P[q]['k'][0] != 'b' else 31 - P[q]['j']) * 32 + r.random() * 40))
for n, q in enumerate(seq):
    p = P[q]; k = p['k']; c = cnt[k]; cnt[k] += 1; x0, w = PX[k]; p['at'] = T0 + (T1 - T0) * (n / len(seq)) ** .8; p['to'] = (x0 + (c % w) * BZ, FL - (c // w + 1) * BZ); p['fr'] = (X0 + p['i'] * Z, FL - (32 - p['j']) * Z); p['up'] = 110 + r.random() * 170; p['row'] = c // w
SAY, DUR = T1 + FLY + 1.0, T1 + FLY + 7.2; BLINK = (T1 + FLY + .5, SAY + 1.7, SAY + 1.95, SAY + 4.4)
F = '/tmp/wk/presents/public/lights/jost-latin-%d-normal.woff2'; L = {}
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files']); g = b.new_page(viewport={'width': W, 'height': H})
    big = lambda a, c, z=86: ''.join(f'<text x="64" y="{164 + i * z * 1.04:.0f}" font-size="{z}" font-weight="700" fill="{c}" letter-spacing="{-z * .028:.1f}">{t}</text>' for i, t in enumerate(a))
    tags = ''.join(f'<text transform="translate({PX[k][0] + PX[k][1] * BZ / 2 + 9:.0f} {FL + 40}) rotate(-42)" font-size="30" font-weight="500" fill="#ffeecb" text-anchor="end">{LAB[k]}</text>' for k in ORD)
    for k, body in dict(a=big(['he was told to get', 'himself sorted.'], NAVY), b=big(['he’s much easier to', 'find things in now.'], RED), tags=tags, sig=f'<text x="1026" y="1314" font-size="28" font-weight="700" fill="#ffeecb" text-anchor="end">@officenoun</text>').items():
        open(TMP + '/p.html', 'w').write(f'<meta charset="utf-8"><style>@font-face{{font-family:J;src:url(file://{F % 700});font-weight:700}}@font-face{{font-family:J;src:url(file://{F % 500});font-weight:500}}body{{margin:0;background:transparent}}svg{{display:block;font-family:J}}</style><svg width="{W}" height="{H}" xmlns="http://www.w3.org/2000/svg">{body}</svg>'); g.goto(f'file://{TMP}/p.html'); g.evaluate('document.fonts.ready'); g.wait_for_timeout(70); g.screenshot(path=TMP + '/l.png', omit_background=True); L[k] = cv2.cvtColor(cv2.imread(TMP + '/l.png', -1), cv2.COLOR_BGRA2RGBA)
    b.close()
base = np.empty((H, W, 3), np.uint8); base[:] = rgb(WALL); base[FL - 46:FL] = rgb(SKIRT); base[FL - 46:FL - 40] = rgb('#d5a866'); base[FL:] = rgb(CARPET)
for y in range(FL + 14, H, 22):
    for x in range((y // 22 % 2) * 11, W, 22): cv2.circle(base, (x, y), 2, rgb('#2b3d7c'), -1, cv2.LINE_AA)
def put(im, t, y=0, k=1.0):
    ys, xs = np.where(t[..., 3] > 0); a, b, c, d = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; m = (t[a:b, c:d, 3].astype(f32) * (k / 255))[..., None]; q = im[a + y:b + y, c:d]; q[:] = (q * (1 - m) + t[a:b, c:d, :3] * m + .5).astype(np.uint8)
ease = lambda u: u * u * (3 - 2 * u); CAT = next(k for k in ORD if k[0] == 'h'); CATC = tuple(int(CAT[1][k:k + 2], 16) for k in (0, 2, 4))
def frame(t):
    im = base.copy(); o = im[FL:FL + 26]; left = sum(t < p['at'] for p in P) / len(P); cv2.ellipse(im, (W // 2, FL + 3), (int(230 * max(.0, left)) + 1, 13), 0, 0, 360, rgb('#22336b'), -1, cv2.LINE_AA) if left > .02 else None
    for k in ORD:
        n = sum(1 for p in P if p['k'] == k and t > p['at'] + FLY)
        if n: x0, w = PX[k]; cv2.rectangle(im, (x0 - 4, FL), (x0 + w * BZ + 3, FL + 7), rgb('#22336b'), -1)
    shut = any(a <= t < a + .13 for a in BLINK); air = []; bob = 3 * math.sin(t * 2.6) if t < T0 else 0; wob = lambda p: 0 if t < T1 + FLY else 0
    for p in P:
        u = (t - p['at']) / FLY; c = p['c']
        if shut and p['k'][0] == 'g' and LAB[p['k']] in ('eyes', 'the middles'): c = (201, 44, 18) if u < 0 else None
        if u <= 0: x, y, z = *p['fr'], Z; y += bob * (1 - p['j'] / 31) if False else 0
        elif u >= 1:
            x, y, z = *p['to'], BZ; d = t - p['at'] - FLY; y -= 5 * math.exp(-d * 14) * abs(math.sin(d * 30)) * 0
        else: air.append((p, u, c)); continue
        if c is not None: cv2.rectangle(im, (int(x), int(y)), (int(x) + z - 1, int(y) + z - 1), c, -1)
    if t > T0:                                                                         # a hair of daylight between them once they've been put away
        for p in P:
            if t > p['at'] + FLY and not (shut and LAB[p['k']] in ('eyes', 'the middles')): x, y = p['to']; c = tuple(int(q * .86) for q in p['c']); cv2.rectangle(im, (x, y), (x + BZ - 1, y + BZ - 1), c, 1)
    for p, u, c in air:
        e = ease(u); x = p['fr'][0] + (p['to'][0] - p['fr'][0]) * e; y = p['fr'][1] + (p['to'][1] - p['fr'][1]) * e - p['up'] * 4 * u * (1 - u); z = Z + (BZ - Z) * u; q = cv2.boxPoints(((x + z / 2, y + z / 2), (z, z), u * 180 if p['i'] % 2 else -u * 180)); cv2.fillConvexPoly(im, np.round(q * 16).astype(np.int32), p['c'], cv2.LINE_AA, 4)
    if t < SAY: put(im, L['a'], 0, min(1, max(0, (SAY - .25 - t) / .25)))
    else: u = min(1, (t - SAY) / .22); put(im, L['b'], int(16 * (1 - u) ** 2), u)
    if t > T1 + FLY * .6: put(im, L['tags'], 0, min(1, (t - T1 - FLY * .6) / .4))
    put(im, L['sig']); return im
if AT: cv2.imwrite(OUT, cv2.cvtColor(cv2.hconcat([cv2.resize(frame(a), (W // 2, H // 2), interpolation=cv2.INTER_AREA) for a in AT]), cv2.COLOR_RGB2BGR)); print([(LAB[k], N_[k]) for k in ORD], round(DUR, 2)); sys.exit()
N = int(SR * DUR); y = np.zeros((N + SR * 2, 2)); mid = lambda m: 440 * 2 ** ((m - 69) / 12)
def add(at, x, pan): i = int(at * SR); y[i:i + len(x), 0] += x * (1 - max(0, pan)); y[i:i + len(x), 1] += x * (1 + min(0, pan))
def tick(at, m, g, pan): e = np.arange(int(.16 * SR)) / SR; f = mid(m); add(at, g * np.minimum(1, e / .001) * (np.sin(2 * np.pi * f * e) * np.exp(-e * 42) + .5 * np.sin(2 * np.pi * f * 2.76 * e) * np.exp(-e * 90)), pan)
SC = [0, 2, 4, 7, 9]
for p in P: k = ORD.index(p['k']); tick(p['at'] + FLY, 57 + 12 * (k // 5) + SC[k % 5] + (12 if p['row'] % 4 == 3 else 0), .13 + .05 * r.random(), (p['to'][0] / W * 2 - 1) * .7)
last = max(p['at'] for p in P) + FLY; [tick(last + .02 + i * .07, m, .5, 0) for i, m in enumerate((69, 73, 76, 81))]
e = np.arange(int(2.2 * SR)) / SR; [add(SAY + i * .09, .13 * np.minimum(1, e / .004) * (np.sin(2 * np.pi * mid(m) * e) + .3 * np.sin(2 * np.pi * mid(m) * 3 * e) * np.exp(-e * 6)) * np.exp(-e * 2.4), (i - 1) * .4) for i, m in enumerate((64, 69, 73))]
for a in BLINK: tick(a, 88, .22, .2); tick(a + .13, 86, .18, .2)
z = np.tanh(y[:N] * 1.9); z[-int(.5 * SR):] *= np.linspace(1, 0, int(.5 * SR))[:, None]; z *= .72 / np.abs(z).max(); sf.write(TMP + '/a.wav', z.astype(np.float32), SR, subtype='PCM_16')
ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', TMP + '/a.wav', '-c:v', 'libx264', '-crf', '18', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-shortest', TMP + '/tmp.mp4'], stdin=subprocess.PIPE)
for n in range(int(round(DUR * FPS))): ff.stdin.write(frame(n / FPS).tobytes())
ff.stdin.close(); assert ff.wait() == 0; os.replace(TMP + '/tmp.mp4', OUT); print(OUT, round(DUR, 2), 's')
