"""genuary 4, 2027: pointillism. a sunday afternoon by the printer.   python3 dots.py out.mp4   or   python3 dots.py out.png T [T ...]"""
import sys, os, math, base64, subprocess
OUT = sys.argv[1]; AT = [float(a) for a in sys.argv[2:]]; sys.argv = ['x']
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/fifteen', '/tmp/live/renderer/receipts']
import numpy as np, cv2, soundfile as sf
from scipy.optimize import nnls
from show import PART, folk
from playwright.sync_api import sync_playwright
W, H, FPS, SR, TMP = 1080, 1350, 30, 48000, '/tmp/wk/dots'; r = np.random.default_rng(1884)
# ------------------------------------------------ the view, painted flat first. the dots come after
def noun(b, h, g, x, foot, z):
    gr = folk.grid([PART['bodies']['body-' + b], PART['heads']['head-' + h], PART['glasses']['glasses-' + g]]); im = np.zeros((32, 32, 4), np.uint8)
    for j in range(32):
        for i in range(32):
            if gr[j][i]: im[j, i] = [int(gr[j][i][k:k + 2], 16) for k in (4, 2, 0)] + [255]
    s = 32 * z; return f'<image href="data:image/png;base64,{base64.b64encode(cv2.imencode(".png", cv2.resize(im, (s, s), interpolation=cv2.INTER_NEAREST))[1]).decode()}" x="{x - s // 2}" y="{foot - s}" width="{s}" height="{s}" style="image-rendering:pixelated"/>'
def p(d, f, e=''): return f'<path d="{d}" fill="{f}" {e}/>'
def shade(x, foot, w, l=150): return p(f'M{x-w*.4} {foot-6}q{l*.6} -14 {l} -{l*.10+8}l10 14q-{l*.5} 20 -{l*.8} 22q-60 6 -{w*.6} -16z', '#5b8a44')
def sun(x, y, w, c1, c2, stick=0):
    """a parasol, up above whoever it's for"""
    n = 6; o = [f'<path d="M{x} {y-6}L{x+stick*.3} {y+w*1.05}" stroke="#5a3b52" stroke-width="{max(4, w*.05):.0f}"/>']
    for k in range(n): a0, a1 = math.pi * (1 + k / n), math.pi * (1 + (k + 1) / n); o.append(p(f'M{x} {y-w*.52}Q{x+w/2*1.0*math.cos(a0)*.78:.0f} {y-w*.40*abs(math.sin(a0)):.0f} {x+w/2*math.cos(a0):.0f} {y}L{x+w/2*math.cos(a1):.0f} {y}Q{x+w/2*math.cos(a1)*.78:.0f} {y-w*.40*abs(math.sin(a1)):.0f} {x} {y-w*.52}z', c1 if k % 2 else c2))
    return ''.join(o)
def view():
    o = [p('M0 0H1080V1350H0z', '#f6e6b4'), p('M0 0H1080V260Q700 330 0 290z', '#cfe4ef'), p('M0 330Q200 292 420 318T1080 300V460H0z', '#9dbf6c'), p('M0 372Q160 340 330 368T760 350V470H0z', '#7fa85c')]
    o += [p('M0 410L720 392Q700 470 600 560Q420 700 0 800z', '#86b3dc'), p('M0 470Q300 440 640 430L610 470Q300 490 0 530z', '#a9cbe8'), p('M0 620Q240 600 480 540L440 590Q220 660 0 690z', '#b9d6ec')]
    for x, y, s in ((150, 520, 1.5), (318, 474, 1.05), (470, 448, .75)): o += [p(f'M{x} {y}v{-118*s:.0f}q{52*s:.0f} {60*s:.0f} {60*s:.0f} {112*s:.0f}z', '#fffdf4'), p(f'M{x-8*s:.0f} {y-6*s:.0f}v{-96*s:.0f}l{-40*s:.0f} {94*s:.0f}z', '#ffe0a8'), p(f'M{x-50*s:.0f} {y}h{120*s:.0f}l{-16*s:.0f} {16*s:.0f}h{-88*s:.0f}z', '#7a3b4e')]
    o += [p('M0 790Q420 690 600 556Q700 470 720 392L1080 380V1350H0z', '#c8d25e'), p('M120 830Q440 700 640 560L700 500Q660 700 1080 640V760Q700 800 420 830T0 880V850z', '#d8dc72')]
    o += [p('M0 912Q260 880 520 900T1080 852V906Q800 960 520 950T0 968z', '#7ba552'), p('M0 1130Q180 1078 380 1108T760 1096T1080 1070V1350H0z', '#4c7a3f'), p('M0 1212Q300 1178 620 1206T1080 1186V1350H0z', '#3c6636')]
    o += [p('M838 250Q850 560 822 800H900Q884 560 902 250z', '#6b4a62'), p('M838 250Q850 560 822 800H850Q862 560 860 250z', '#8d6474'), p('M996 220Q1010 640 970 980H1080V220z', '#5d4058'), p('M996 220Q1010 640 970 980H1006Q1030 640 1024 220z', '#83596c'), p('M640 280Q646 420 636 540H664Q660 420 664 280z', '#7a566a')]
    o += [p('M520 0Q500 150 610 200Q620 300 720 268Q780 350 880 292Q960 350 1080 290V0z', '#4f8046'), p('M600 0Q600 110 690 138Q720 220 800 190Q880 250 960 190Q1020 220 1080 190V0z', '#6b9c4e'), p('M0 0V170Q90 200 150 120Q260 130 260 0z', '#4f8046'), p('M0 0V104Q70 110 104 58Q170 60 176 0z', '#6b9c4e'), p('M560 236Q600 330 700 320Q740 290 730 260L600 200z', '#578949')]
    far = [('teal', 'cherry', 'square-black', 640, 660, 2), ('red', 'duck', 'square-blue', 470, 762, 3), ('gold', 'mushroom', 'square-red', 606, 752, 3), ('purple', 'cloud', 'square-teal', 752, 716, 3), ('orange', 'banana', 'square-black', 300, 846, 3)]
    mid = [('green', 'whale', 'square-red', 140, 1030, 6), ('red', 'cake', 'square-blue', 372, 1058, 6), ('computerblue', 'snowman', 'square-red', 520, 884, 4), ('gold', 'bonsai', 'square-black', 944, 900, 4)]
    for q in far: o += [shade(q[3], q[4], q[5] * 14, q[5] * 22), noun(*q)]
    for q in mid: o.append(shade(q[3], q[4], q[5] * 14, q[5] * 22))
    o += [sun(372, 872, 168, '#e2543a', '#ffd9a0', 0), noun(*mid[0]), noun(*mid[1]), noun(*mid[2]), noun(*mid[3])]
    # the couple, and the printer, on its lead
    o += [sun(652, 900, 286, '#2f4fa8', '#e98b3c', 0)]
    o += [noun('purple', 'flower', 'square-red', 652, 1290, 12), noun('gold', 'moose', 'square-yellow-saturated', 912, 1298, 11)]
    o += ['<path d="M596 1206Q500 1150 442 1222" fill="none" stroke="#c23a2a" stroke-width="9"/>', p('M268 1196h170q14 0 14 14v62h-198v-62q0 -14 14 -14z', '#efe9dc'), p('M254 1240h198v34h-198z', '#b9b2c4'), p('M296 1196v-78h112v78z', '#ffffff'), p('M306 1132h72v8h-72zM306 1152h92v8h-92zM306 1172h54v8h-54z', '#7c86b0'), p('M286 1274v26h20v-26zM400 1274v26h20v-26z', '#5a5468'), p('M412 1214h22v12h-22z', '#4fb06a'), p('M284 1246h136v10h-136z', '#54506a')]
    o += [noun('peachy-B', 'frog', 'square-black', 118, 1300, 9)]
    return ''.join(o)
open(TMP + '/p.html', 'w').write(f'<meta charset="utf-8"><style>body{{margin:0}}svg{{display:block}}</style><svg width="{W}" height="{H}" viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg"><g transform="translate(0 -146)">{view()}</g></svg>')
F = '/tmp/wk/presents/public/lights/jost-latin-%d-normal.woff2'
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files']); g = b.new_page(viewport={'width': W, 'height': H}); g.goto(f'file://{TMP}/p.html'); g.wait_for_timeout(250); g.screenshot(path=TMP + '/view.png')
    open(TMP + '/q.html', 'w').write(f'<meta charset="utf-8"><style>@font-face{{font-family:J;src:url(file://{F % 700});font-weight:700}}@font-face{{font-family:J;src:url(file://{F % 500});font-weight:500}}body{{margin:0;background:transparent}}svg{{display:block;font-family:J}}</style><svg width="{W}" height="150" viewBox="0 0 {W} 150" xmlns="http://www.w3.org/2000/svg"><rect width="{W}" height="150" fill="#13204d"/><text x="48" y="66" font-size="45" font-weight="700" fill="#ffeecb" letter-spacing="-1">a sunday afternoon by the printer.</text><text x="48" y="116" font-size="33" font-weight="500" fill="#8fb4ff">COUNT dots. we didn’t lift the pen, we lifted it COUNT times.</text><text x="1032" y="66" font-size="28" font-weight="700" text-anchor="end" fill="#ffeecb">@officenoun</text></svg>'); b.close()
V = cv2.imread(TMP + '/view.png'); IM = cv2.GaussianBlur(V, (0, 0), 1.0)
# ------------------------------------------------ dots of twelve colours straight from the tube. your eye does the mixing
TUBE = [(c, np.array([int(c[i:i + 2], 16) for i in (5, 3, 1)], np.float32)) for c in ('#fffaf0', '#ffd21f', '#ff9a1a', '#ef4a23', '#d81e5b', '#8d3fa8', '#3344b8', '#1f86d6', '#5cc3e8', '#1e9e5a', '#8fcb3a', '#1b1840', '#5a2b33', '#f7a8b8')]; LIN = lambda c: (c / 255.) ** 2.2
A = np.stack([LIN(c) for _, c in TUBE], 1); A = np.vstack([A, np.ones(A.shape[1]) * .55]); GROUND = np.array([200, 226, 240], np.float32); cache = {}
def mix(t):
    k = tuple((t // 6).astype(int))
    if k not in cache:
        w, _ = nnls(A, np.append(LIN(np.clip(t * 1.06 - 8, 0, 255)), .55)); w = w + 1e-6; near = np.array([np.linalg.norm(c - t) for _, c in TUBE]); w = w * np.exp(-near / 260); cache[k] = w / w.sum()
    return cache[k]
G = 6.3; pts = []
for j in range(int(H / (G * .87)) + 2):
    for i in range(int(W / G) + 2): pts.append(((i + .5 * (j % 2)) * G + r.normal(0, G * .19), j * G * .87 + r.normal(0, G * .19)))
pts = np.array([q for q in pts if -4 < q[0] < W + 4 and -4 < q[1] < H - 150 + 6], np.float32); n = len(pts); px = IM[np.clip(pts[:, 1].astype(int), 0, H - 1), np.clip(pts[:, 0].astype(int), 0, W - 1)].astype(np.float32)
# a border of dots, darker and the opposite colour, the way he did it
edge = (pts[:, 0] < 26) | (pts[:, 0] > W - 26) | (pts[:, 1] < 26); px[edge] = np.clip(np.array([150, 80, 60], np.float32) + (128 - px[edge]) * .55, 0, 255)
u = ((np.arange(n) * .61803398875) + r.random(n) * .12) % 1; col = np.zeros((n, 3), np.float32); which = np.zeros(n, int)
for k in range(n): c = np.cumsum(mix(px[k])); which[k] = min(len(TUBE) - 1, int(np.searchsorted(c, u[k]))); col[k] = TUBE[which[k]][1] * (1 + r.normal(0, .02))
rad = (G * .56) * (1 + r.normal(0, .10, n)); el = r.random(n) * 180; order = r.permutation(n); COUNT = n
for f in ('q',): s = open(TMP + '/q.html').read().replace('COUNT', f'{COUNT:,}').replace('we didn’t lift the pen, we lifted it', 'he took two years over his. we lifted the pen').replace(f'{COUNT:,} dots. he took two years over his. we lifted the pen {COUNT:,} times.', f'{COUNT:,} dots. the calculator counted them twice.'); open(TMP + '/q.html', 'w').write(s)
with sync_playwright() as pw: b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files']); g = b.new_page(viewport={'width': W, 'height': 150}); g.goto(f'file://{TMP}/q.html'); g.evaluate('document.fonts.ready'); g.wait_for_timeout(200); g.screenshot(path=TMP + '/cap.png'); b.close()
CAP = cv2.imread(TMP + '/cap.png')
# ------------------------------------------------ close up first. then back, and back, until somebody recognises somebody
T_IN, T_OUT, DUR = 1.0, 9.6, 14.0; CX, CY, Z0 = 640, 978, 24.0
def cam(t): q = min(1, max(0, (t - T_IN) / (T_OUT - T_IN))); q = q * q * (3 - 2 * q); z = Z0 ** (1 - q); k = (z - 1) / (Z0 - 1); return z, W / 2 + (CX - W / 2) * k, H / 2 + (CY - H / 2) * k
tooth = cv2.resize(np.random.default_rng(4).normal(0, 1, (H // 2, W // 2)).astype(np.float32), (W, H))
def frame(t):
    z, cx, cy = cam(t); im = np.empty((H, W, 3), np.uint8); im[:] = GROUND; im = np.clip(im + tooth[..., None] * 1.6, 0, 255).astype(np.uint8); X = (pts[:, 0] - cx) * z + W / 2; Y = (pts[:, 1] - cy) * z + H / 2; R = rad * z; see = order[(X[order] > -R[order] - 2) & (X[order] < W + R[order] + 2) & (Y[order] > -R[order] - 2) & (Y[order] < H + R[order] + 2)]
    for k in see:
        c = col[k]; q = (int(X[k] * 16), int(Y[k] * 16)); a, b_ = int(R[k] * 16), int(R[k] * 16 * .86)
        if z > 3: cv2.ellipse(im, (q[0], q[1]), (a, b_), el[k], 0, 360, tuple((c * .90).tolist()), -1, cv2.LINE_AA, 4); cv2.ellipse(im, (q[0] - int(R[k] * 1.6), q[1] - int(R[k] * 1.6)), (int(a * .84), int(b_ * .84)), el[k], 0, 360, tuple(np.clip(c * 1.03 + 3, 0, 255).tolist()), -1, cv2.LINE_AA, 4)
        else: cv2.ellipse(im, q, (a, b_), el[k], 0, 360, tuple(c.tolist()), -1, cv2.LINE_AA, 4)
    u_ = min(1, max(0, (t - T_OUT + 1.0) / .6)); y0 = H - int(150 * (1 - (1 - u_) ** 3))
    if y0 < H: im[y0:] = CAP[:H - y0]
    return im
if AT: cv2.imwrite(OUT, cv2.hconcat([cv2.resize(frame(a), (W * 2 // 3, H * 2 // 3), interpolation=cv2.INTER_AREA) for a in AT])); print(COUNT, 'dots', len(cache), 'mixes'); sys.exit()
y = np.zeros(int(SR * (DUR + 2))); q3 = np.random.default_rng(5)
def add(at, x): i = int(at * SR); y[i:i + len(x)] += x
def dot(at, m, g, d=.5): f = 440 * 2 ** ((m - 69) / 12); q = np.arange(int(d * SR)) / SR; add(at, g * np.minimum(1, q / .003) * np.sin(2 * np.pi * f * q) * np.exp(-q * 9 / d * .5) + g * .25 * np.sin(2 * np.pi * f * 2.76 * q) * np.exp(-q * 30))
SCALE = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86, 88, 91]; t = .1
while t < T_OUT + .6:       # one dot at a time, then too many to count, then it's a chord
    z, _, _ = cam(t); many = 1 - math.log(z) / math.log(Z0); dot(t, SCALE[int(q3.integers(0, 6 + int(8 * many)))] + (0 if q3.random() < .7 else 12), .11 * (1 - .62 * many), .55); t += .42 * (1 - many) ** 1.6 + .017
for m, d in ((48, 0), (60, .05), (64, .1), (67, .15), (72, .2), (76, .25), (79, .3)): dot(T_OUT + .7 + d, m, .12, 2.6)
y = y[:int(SR * DUR)]; y[-int(1.0 * SR):] *= np.linspace(1, 0, int(1.0 * SR)); y = np.tanh(y * 1.6) * .6; y *= .66 / np.abs(y).max(); sf.write(TMP + '/a.wav', np.stack([y, np.roll(y, 13)], 1).astype(np.float32), SR, subtype='PCM_16')
ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', TMP + '/a.wav', '-c:v', 'libx264', '-crf', '19', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-shortest', TMP + '/tmp.mp4'], stdin=subprocess.PIPE); hold = None
for n_ in range(int(round(DUR * FPS))):
    t = n_ / FPS
    if t > T_OUT + .1 and hold is not None: im = hold
    else:
        im = frame(t)
        if t > T_OUT: hold = im
    ff.stdin.write(cv2.cvtColor(im, cv2.COLOR_BGR2RGB).tobytes())
ff.stdin.close(); assert ff.wait() == 0; os.replace(TMP + '/tmp.mp4', OUT); print(OUT, DUR, 's', COUNT, 'dots')
