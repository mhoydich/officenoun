"""genuary 7, 2027: dialogue. design and accounting are both in the file.   python3 talk.py out.mp4   or   python3 talk.py out.png T [T ...]"""
import sys, os, math, subprocess
OUT = sys.argv[1]; AT = [float(a) for a in sys.argv[2:]]; sys.argv = ['x']
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/fifteen', '/tmp/live/renderer/receipts']
import numpy as np, cv2, soundfile as sf
from show import PART, folk
from playwright.sync_api import sync_playwright
W, H, FPS, SR, TMP = 1080, 1350, 30, 48000, '/tmp/wk/talk'; r = np.random.default_rng(7); f32 = np.float32
PAPER, DOT, NAVY, RED, PINK, BLUE = '#fbf8f0', '#e0d9c8', '#13204d', '#c92c12', '#e8458b', '#2f6bff'
bgr = lambda c: tuple(int(c[i:i + 2], 16) for i in (5, 3, 1)); D, A = 0, 1
def noun(b, h, g):
    gr = folk.grid([PART['bodies']['body-' + b], PART['heads']['head-' + h], PART['glasses']['glasses-' + g]]); im = np.zeros((32, 32, 4), np.uint8)
    for j in range(32):
        for i in range(32):
            if gr[j][i]: im[j, i] = [int(gr[j][i][k:k + 2], 16) for k in (4, 2, 0)] + [255]
    return im
START = dict(body='cold', head='mug', glasses='square-red')
SAID = [(D, 'head', 'rainbow', 'noun final'), (A, 'head', 'calculator', 'noun final 2'), (D, 'glasses', 'square-magenta', 'noun final final'), (A, 'glasses', 'square-black', 'noun final approved'), (D, 'body', 'magenta', 'noun approved final'), (A, 'body', 'grayscale-7', 'noun use this one'), (D, 'head', 'flamingo', 'noun no use this one'), (A, 'head', 'cash-register', 'noun per my last noun'), (D, 'glasses', 'hip-rose', 'noun final final final'), (A, 'glasses', 'square-grey-light', 'noun please'), (D, 'head', 'cotton-candy', 'noun please please'), (A, 'head', 'wallsafe', 'noun old new'), (D, 'body', 'orange-yellow', 'noun new new'), (A, 'body', 'foggrey', 'noun!'), (D, 'head', 'unicorn', 'noun?'), (A, 'head', 'calculator', 'noun')]
GAP = [1.4, 1.3, 1.2, 1.08, .96, .86, .78, .70, .62, .56, .5, .46, .43, .42, .42]; T = [1.9]
for g in GAP: T.append(T[-1] + g)
V = [dict(START)]
for who, part, val, _ in SAID: V.append({**V[-1], part: val})
IM = [noun(v['body'], v['head'], v['glasses']) for v in V]; HIS, HERS = noun('grayscale-7', 'calculator', 'square-black'), noun('magenta', 'unicorn', 'hip-rose')[:, ::-1]
TUG, SPLIT, SAY1, SAY2, DUR = T[-1] + .35, T[-1] + 1.35, T[-1] + 3.1, T[-1] + 4.7, T[-1] + 8.9
F = '/tmp/wk/presents/public/lights/jost-latin-%d-normal.woff2'; CSS = f'<meta charset="utf-8"><style>@font-face{{font-family:J;src:url(file://{F % 700});font-weight:700}}@font-face{{font-family:J;src:url(file://{F % 500});font-weight:500}}body{{margin:0;background:transparent}}svg{{display:block;font-family:J}}</style>'
def cursor(name, c, w): return f'<g><path d="M6 4L6 44L16.5 34.5L24 51L32.5 47L25 31L39 30z" fill="{c}" stroke="#ffffff" stroke-width="4" stroke-linejoin="round"/><rect x="30" y="50" width="{w}" height="50" rx="10" fill="{c}"/><text x="{30 + w / 2}" y="84" font-size="30" font-weight="700" fill="#ffffff" text-anchor="middle">{name}</text></g>'
S = {}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files']); g = b.new_page(viewport={'width': W, 'height': 200})
    def shot(k, body, h=200): open(TMP + '/p.html', 'w').write(CSS + f'<svg width="{W}" height="{h}" viewBox="0 0 {W} {h}" xmlns="http://www.w3.org/2000/svg">{body}</svg>'); g.set_viewport_size({'width': W, 'height': h}); g.goto(f'file://{TMP}/p.html'); g.evaluate('document.fonts.ready'); g.wait_for_timeout(60); g.screenshot(path=TMP + '/l.png', omit_background=True); S[k] = cv2.imread(TMP + '/l.png', -1)
    shot('cd', cursor('design', PINK, 126)); shot('ca', cursor('accounting', BLUE, 178))
    for i, n in enumerate(['noun'] + [s[3] for s in SAID]): w = 74 + len(n + '.png') * 17.5; shot(('n', i), f'<rect x="{540 - w / 2}" y="60" width="{w}" height="72" rx="36" fill="#ffffff" stroke="#d8d0bd" stroke-width="2"/><text x="540" y="109" font-size="36" font-weight="500" fill="{NAVY}" text-anchor="middle">{n}<tspan fill="#a39c8a">.png</tspan></text>')
    shot('w1', f'<text x="540" y="104" font-size="70" font-weight="700" fill="{NAVY}" text-anchor="middle" letter-spacing="-1.8">neither of them would budge.</text>'); shot('w2', f'<text x="540" y="104" font-size="70" font-weight="700" fill="{RED}" text-anchor="middle" letter-spacing="-1.8">so now there’s two.</text>'); shot('sig', f'<text x="1034" y="170" font-size="28" font-weight="700" fill="{NAVY}" text-anchor="end">@officenoun</text>')
    b.close()
base = np.empty((H, W, 3), np.uint8); base[:] = bgr(PAPER)
for y in range(30, H, 44):
    for x in range(34, W, 44): cv2.circle(base, (x, y), 2, bgr(DOT), -1, cv2.LINE_AA)
TH, TX, TY = 112, 62, 1086                                                             # where every version ends up
for k in range(16): x, y = TX + (k % 8) * 121, TY + (k // 8) * 120; cv2.rectangle(base, (x - 3, y - 3), (x + TH + 2, y + TH + 2), bgr('#f1ecdf'), -1)
def put(im, t, x, y, k=1.0):
    x, y = int(round(x)), int(round(y)); h, w = t.shape[:2]; y0, y1, x0, x1 = max(0, y), min(H, y + h), max(0, x), min(W, x + w)
    if y1 <= y0 or x1 <= x0: return
    t = t[y0 - y:y1 - y, x0 - x:x1 - x]; ys, xs = np.where(t[..., 3] > 0)
    if not len(ys): return
    a, b, c, d = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; m = (t[a:b, c:d, 3].astype(f32) * (k / 255))[..., None]; q = im[y0 + a:y0 + b, x0 + c:x0 + d]; q[:] = (q * (1 - m) + t[a:b, c:d, :3] * m + .5).astype(np.uint8)
def stand(im, g, cx, foot, z, sy=1.0, k=1.0):
    n = int(round(32 * z)); h = max(4, int(round(n * sy))); t = cv2.resize(g, (n, h), interpolation=cv2.INTER_NEAREST); sh = np.zeros_like(im[:44, :n]); w = int(n * .27); o = im[int(foot) - 18:int(foot) + 18, max(0, int(cx) - w - 6):int(cx) + w + 6]; q = o.copy(); cv2.ellipse(q, (q.shape[1] // 2, 18), (w, 11), 0, 0, 360, bgr('#d3cab4'), -1, cv2.LINE_AA); o[:] = q; put(im, t, cx - n / 2, foot - h, k)
ORD = np.stack([r.permutation(1024).reshape(32, 32) / 1024 for _ in range(17)]); Z, FOOT, TOP = 24, 1028, 1028 - 768
smooth = lambda u: (lambda q: q * q * (3 - 2 * q))(max(0., min(1., u)))
SPOT = {'head': (540, TOP + 210), 'glasses': (580, TOP + 330), 'body': (540, TOP + 600)}; HOME = [(842, 560), (74, 700)]; KEY = [[(-1, 1180, 260), (.5, 1180, 260)], [(-1, -300, 820), (1.6, -300, 820)]]
for i, (who, part, _, _) in enumerate(SAID):
    x, y = SPOT[part]; j = r.normal(0, 26, 2); x += (92 if who == D else -96) + j[0]; y += j[1]; prev = T[i - 1] if i else .4; nxt = T[i + 1] if i + 1 < len(T) else TUG; g = nxt - T[i]; KEY[who] += [(T[i] - min(.62, (T[i] - prev) * .8), None, None), (T[i] - .05, x, y), (T[i] + min(.16, g * .4), x, y)]
    if g > .45: h = HOME[who]; KEY[who].append((T[i] + min(.75, g * .95), h[0] + r.normal(0, 26), h[1] + r.normal(0, 34)))
KEY[D] += [(TUG, 700, 470), (SPLIT, 716, 462), (SPLIT + .8, 912, 560), (DUR + 1, 930, 548)]; KEY[A] += [(TUG, 330, 500), (SPLIT, 316, 508), (SPLIT + .8, 34, 868), (DUR + 1, 40, 858)]
for k in KEY:                                                                          # "from wherever you are"
    for n in range(len(k)):
        if k[n][1] is None: k[n] = (k[n][0], k[n - 1][1], k[n - 1][2])
    k.sort()
def where(who, t):
    k = KEY[who]; n = max(i for i in range(len(k)) if k[i][0] <= t); a = k[n]; b = k[min(n + 1, len(k) - 1)]; u = smooth((t - a[0]) / max(1e-3, b[0] - a[0])); ph = who * 2.1; return a[1] + (b[1] - a[1]) * u + 3 * math.sin(t * 2.3 + ph) + (5 * math.sin(t * 41) if TUG < t < SPLIT else 0), a[2] + (b[2] - a[2]) * u + 3 * math.cos(t * 1.9 + ph)
def frame(t):
    im = base.copy(); i = sum(t >= q for q in T)
    for k in range(i):                                                                 # everything that has been said so far
        u = t - T[k]; s = min(1, u / .16); x, y = TX + (k % 8) * 121, TY + (k // 8) * 120; cv2.rectangle(im, (x - 3, y - 3), (x + TH + 2, y + TH + 2), (255, 255, 255), -1); put(im, cv2.resize(IM[k + 1], (96, 96), interpolation=cv2.INTER_NEAREST), x + 8, y + 10 + (1 - s) * 30, s); cv2.rectangle(im, (x - 3, y + TH - 5), (x + TH + 2, y + TH + 2), bgr(PINK if SAID[k][0] == D else BLUE), -1)
    if t < SPLIT:
        g = IM[i]
        if i: u = t - T[i - 1]; g = np.where((ORD[i] < u / .13)[..., None], IM[i], IM[i - 1]); sy = 1 + .045 * math.exp(-u * 9) * math.sin(u * 34)
        else: sy = 1
        dx = 9 * math.sin(t * 38) * (t - TUG) / (SPLIT - TUG) if t > TUG else 0; stand(im, g, 540 + dx, FOOT, Z, sy)
        put(im, S[('n', i)], 0, 0)
    else:
        u = smooth((t - SPLIT) / .5); z = 24 - 9 * u; foot = FOOT - 24 * u; q = t - SPLIT; hop = lambda at: -26 * abs(math.sin((t - at) * 9.5)) * math.exp(-(t - at) * 3.2) if t > at else 0
        stand(im, HIS, 540 - 246 * u, foot + hop(SAY2 + .5), z, 1 + .05 * math.exp(-q * 6) * math.sin(q * 26)); stand(im, HERS, 540 + 246 * u, foot + hop(SAY2 + .78), z, 1 + .05 * math.exp(-q * 6) * math.sin(q * 26))
        for k, at, y in (('w1', SAY1, 190), ('w2', SAY2, 284)):
            if t > at: e = min(1, (t - at) / .25); put(im, S[k], 0, y + 16 * (1 - e) ** 2, e)
    put(im, S['sig'], 0, 1070 - 170)
    for who, k in ((A, 'ca'), (D, 'cd')):
        x, y = where(who, t)
        for j, q in enumerate(T):
            if SAID[j][0] == who and 0 <= t - q < .3: u = (t - q) / .3; o = im.copy(); cv2.circle(o, (int(x), int(y)), int(10 + 44 * u), bgr(PINK if who == D else BLUE), 5, cv2.LINE_AA); cv2.addWeighted(o, 1 - u, im, u, 0, im)
        put(im, S[k], x - 6, y - 4)
    return im
if AT: cv2.imwrite(OUT, cv2.hconcat([cv2.resize(frame(a), (W // 2, H // 2), interpolation=cv2.INTER_AREA) for a in AT])); print([round(x, 2) for x in (TUG, SPLIT, SAY1, SAY2, DUR)]); sys.exit()
from scipy.signal import butter, lfilter
N = int(SR * DUR); L = np.zeros(N + SR * 4); R = np.zeros(N + SR * 4); mid = lambda m: 440 * 2 ** ((m - 69) / 12)
def add(at, x, pan=0): i = int(at * SR); L[i:i + len(x)] += x * (1 - max(0, pan)); R[i:i + len(x)] += x * (1 + min(0, pan))
def bell(at, m, g=.2, pan=.45): e = np.arange(int(1.1 * SR)) / SR; f = mid(m); add(at, g * np.minimum(1, e / .002) * (np.sin(2 * np.pi * f * e + 1.6 * np.exp(-e * 14) * np.sin(2 * np.pi * f * 4 * e)) * np.exp(-e * 5.5) + .3 * np.sin(2 * np.pi * f * 2 * e) * np.exp(-e * 9)), pan)
def key(at, m, g=.2, pan=-.45): e = np.arange(int(.5 * SR)) / SR; f = mid(m); sq = sum(np.sin(2 * np.pi * f * k * e) / k for k in (1, 3, 5, 7)); b, a = butter(2, [1500 / (SR / 2), 5200 / (SR / 2)], 'band'); add(at, g * (np.minimum(1, e / .002) * sq * np.exp(-e * 13) * .8 + lfilter(b, a, r.normal(0, 1, len(e))) * np.exp(-e * 110) * 1.3), pan)
ASK = [(0, 4, 7), (0, 4, 9), (2, 5, 9), (0, 7, 12), (4, 7, 11), (2, 9, 14), (7, 12), (9, 14)]                                                                                                # she asks, going up. he answers, coming down
for i, t in enumerate(T):
    m = ASK[i // 2]; g = GAP[i] if i < len(GAP) else .4; st = min(.13, g / (len(m) + .6)); n = m if g > .6 else m[:2] if g > .44 else m[-1:]
    if SAID[i][0] == D: [bell(t + q * st, 72 + x, .17) for q, x in enumerate(n)]
    else: [key(t + q * st, 60 + x, .15) for q, x in enumerate(n[::-1])]
    if i > 5: e = np.arange(int(.25 * SR)) / SR; add(t, .20 * np.sin(2 * np.pi * (62 * e + 2.4 * (1 - np.exp(-e * 45)))) * np.exp(-e * 15))
t = TUG; k = 0
while t < SPLIT - .02: bell(t, 84 + k % 2, .10); key(t + .05, 71 + k % 2, .10); t += .1; k += 1
e = np.arange(int(.5 * SR)) / SR; add(SPLIT, .5 * np.sin(2 * np.pi * (190 * e + 5 * (1 - np.exp(-e * 24)))) * np.exp(-e * 18))
for q, m in enumerate((72, 76, 79)): bell(SAY1 + q * .12, m, .10)
for q, m in enumerate((67, 64, 60)): key(SAY1 + .5 + q * .12, m, .10)
for q in range(4):                                                                                                                                                                            # and then, more or less, together
    for w, (x, y) in enumerate(((72, 52), (76, 55), (79, 60), (84, 64))): bell(SAY2 + q * .84 + w * .21, x + (5 if q == 1 else 7 if q == 2 else 0), .12 * (1 - .12 * q)); key(SAY2 + q * .84 + w * .21, y + (5 if q == 1 else 7 if q == 2 else 0), .11 * (1 - .12 * q))
y = np.stack([L[:N], R[:N]], 1); d = int(.19 * SR); y[d:] += .16 * y[:-d, ::-1]; y = np.tanh(y * 1.7); y[-int(.7 * SR):] *= np.linspace(1, 0, int(.7 * SR))[:, None]; y *= .72 / np.abs(y).max(); sf.write(TMP + '/a.wav', y.astype(np.float32), SR, subtype='PCM_16')
ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', TMP + '/a.wav', '-c:v', 'libx264', '-crf', '18', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-shortest', TMP + '/tmp.mp4'], stdin=subprocess.PIPE)
for n in range(int(round(DUR * FPS))): ff.stdin.write(cv2.cvtColor(frame(n / FPS), cv2.COLOR_BGR2RGB).tobytes())
ff.stdin.close(); assert ff.wait() == 0; os.replace(TMP + '/tmp.mp4', OUT); print(OUT, round(DUR, 2), 's')
