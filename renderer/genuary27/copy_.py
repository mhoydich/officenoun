"""genuary 30, 2027: a copy of a copy of a copy. there's a notice about it.   python3 copy_.py out.mp4   or   python3 copy_.py out.png T [T ...]"""
import sys, os, math, subprocess
OUT = sys.argv[1]; AT = [float(a) for a in sys.argv[2:]]; sys.argv = ['x']
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/fifteen', '/tmp/live/renderer/receipts']
import numpy as np, cv2, soundfile as sf
from show import PART, folk
from playwright.sync_api import sync_playwright
W, H, FPS, SR, TMP = 1080, 1350, 30, 48000, '/tmp/wk/copy'; r = np.random.default_rng(30); f32 = np.float32; NAVY, RED = '#13204d', '#c92c12'; rgb = lambda c: tuple(int(c[i:i + 2], 16) for i in (1, 3, 5))
F = '/tmp/wk/presents/public/lights/jost-latin-%d-normal.woff2'; CSS = f'<meta charset="utf-8"><style>@font-face{{font-family:J;src:url(file://{F % 700});font-weight:700}}@font-face{{font-family:J;src:url(file://{F % 500});font-weight:500}}body{{margin:0;background:transparent}}svg{{display:block;font-family:J}}</style>'
SW, SH, SX, SY = 800, 1010, 140, 64; GEN = 46
gr = folk.grid([PART['bodies']['body-grayscale-9'], PART['heads']['head-raven'], PART['glasses']['glasses-square-black']]); him = ''.join(f'<rect x="{262 + i * 8.6:.1f}" y="{556 + j * 8.6:.1f}" width="8.9" height="8.9" fill="#{gr[j][i][:6]}"/>' for j in range(32) for i in range(32) if gr[j][i])
NOTE = f'<rect width="{SW}" height="{SH}" fill="#fdfdfb"/><rect x="34" y="34" width="{SW - 68}" height="{SH - 68}" fill="none" stroke="#101010" stroke-width="9"/><text x="400" y="176" font-size="86" font-weight="700" text-anchor="middle" fill="#101010" letter-spacing="-1">PLEASE DO NOT</text><text x="400" y="312" font-size="128" font-weight="700" text-anchor="middle" fill="#101010" letter-spacing="-3">photocopy</text><text x="400" y="412" font-size="86" font-weight="700" text-anchor="middle" fill="#101010" letter-spacing="-1">THIS NOTICE</text><path d="M110 470H690" stroke="#101010" stroke-width="5"/><text x="400" y="518" font-size="31" font-weight="500" text-anchor="middle" fill="#101010">there is only meant to be one of it.</text><g shape-rendering="crispEdges">{him}</g><text x="400" y="894" font-size="27" font-weight="500" text-anchor="middle" fill="#101010">if you’ve got as far as reading the small print,</text><text x="400" y="930" font-size="27" font-weight="500" text-anchor="middle" fill="#101010">you’re standing at the copier. step away.</text>'
L = {}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files']); g = b.new_page(viewport={'width': W, 'height': H})
    def shot(k, body, w=W, h=H): open(TMP + '/p.html', 'w').write(CSS + f'<svg width="{w}" height="{h}" xmlns="http://www.w3.org/2000/svg">{body}</svg>'); g.set_viewport_size({'width': w, 'height': h}); g.goto(f'file://{TMP}/p.html'); g.evaluate('document.fonts.ready'); g.wait_for_timeout(50); g.screenshot(path=TMP + '/l.png', omit_background=True); L[k] = cv2.cvtColor(cv2.imread(TMP + '/l.png', -1), cv2.COLOR_BGRA2RGBA)
    shot('note', NOTE, SW, SH)
    for k in range(GEN + 1): shot(('n', k), f'<text x="{SX}" y="118" font-size="76" font-weight="700" fill="{NAVY}" letter-spacing="-2">{"the notice" if k == 0 else "copy " + str(k)}</text>', W, 170)
    shot('end', f'<text x="{SX}" y="118" font-size="76" font-weight="700" fill="{RED}" letter-spacing="-2">the rule still applies.</text>', W, 170); shot('sig', f'<text x="{SX + SW}" y="1320" font-size="28" font-weight="700" fill="{NAVY}" text-anchor="end">@officenoun</text>')
    b.close()
def noise(k, s): return cv2.resize(r.normal(0, 1, (max(2, SH // k), max(2, SW // k))).astype(f32), (SW, SH), interpolation=cv2.INTER_CUBIC) * s
G = [cv2.cvtColor(L['note'][..., :3], cv2.COLOR_RGB2GRAY).astype(f32)]; yy, xx = np.mgrid[0:SH, 0:SW].astype(f32); edge = np.minimum(np.minimum(xx, SW - xx), np.minimum(yy, SH - yy))
for k in range(GEN):                                                                   # what a tired copier does, once per copy, to whatever it's given
    a = G[-1]; th = r.normal(.09, .22); z = 1.0035 + r.normal(0, .0015); M = cv2.getRotationMatrix2D((SW / 2, SH / 2), th, z); M[:, 2] += r.normal(0, .9, 2) + (.45, .7); a = cv2.warpAffine(a, M, (SW, SH), flags=cv2.INTER_CUBIC, borderValue=float(70))
    a = cv2.GaussianBlur(a, (0, 0), 1.05 + .012 * k); a = a + noise(90, 5.5) + noise(3, 3.2) + 1.8 * (k % 9 == 4) * np.sin(xx / 7)
    u = np.clip(a / 255, 0, 1); u = 1 / (1 + np.exp(-(u - .505) * 10.5)); lo, hi = 1 / (1 + math.exp(.505 * 10.5)), 1 / (1 + math.exp(-.495 * 10.5)); a = np.clip((u - lo) / (hi - lo), 0, 1) * 246 + 7   # everything goes a bit more black, or a bit more white
    a -= np.exp(-edge / (3 + k * .22)) * (16 + k * 1.6)                                  # and the edges creep in
    for _ in range(r.integers(1, 5)): cv2.circle(a, (int(r.integers(10, SW - 10)), int(r.integers(10, SH - 10))), int(r.choice((1, 1, 2, 2, 3))), float(r.choice((20, 20, 240))), -1, cv2.LINE_AA)
    if k in (11, 23): x = int(r.integers(120, SW - 120)); cv2.line(a, (x, 0), (x + int(r.integers(-3, 4)), SH), 60., 1, cv2.LINE_AA)
    if k == 17: cv2.ellipse(a, (610, 250), (62, 60), 0, 20, 330, 120., 4, cv2.LINE_AA)   # somebody put a mug down
    G.append(np.clip(a, 0, 255))
TONE = [cv2.merge([cv2.LUT(q.astype(np.uint8), np.array([int(lo_ + (hi_ - lo_) * i / 255) for i in range(256)], np.uint8)) for lo_, hi_ in ((26, 252), (26, 251), (32, 246))]) for q in G]
gap = [1.9] + [max(.115, 1.15 * .885 ** k) for k in range(GEN)]; T = np.cumsum([0] + gap[:GEN]); LAST = T[-1]; SAY = LAST + 1.5; DUR = SAY + 3.6
base = np.empty((H, W, 3), np.uint8); base[:] = rgb('#cfdcd6')
for y in range(0, H, 90): cv2.line(base, (0, y), (W, y), rgb('#c2d1ca'), 2)
def put(im, t, x=0, y=0, k=1.0):
    ys, xs = np.where(t[..., 3] > 0); a, b, c, d = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; m = (t[a:b, c:d, 3].astype(f32) * (k / 255))[..., None]; q = im[y + a:y + b, x + c:x + d]; q[:] = (q * (1 - m) + t[a:b, c:d, :3] * m + .5).astype(np.uint8)
def frame(t):
    im = base.copy(); k = int(np.searchsorted(T, t + 1e-6) - 1); u = t - T[k]; slide = min(1, u / .12) if gap[min(k, GEN - 1)] > .3 and k else 1; under = TONE[max(0, k - 1)]; sh = im[SY + 12:SY + 12 + SH, SX + 10:SX + 10 + SW]; sh[:] = (sh * .8).astype(np.uint8)
    im[SY:SY + SH, SX:SX + SW] = under if slide < 1 else TONE[k]
    if slide < 1: w = int(SW * (1 - (1 - slide) ** 2)); im[SY:SY + SH, SX:SX + w] = TONE[k][:, SW - w:]
    g = gap[k] if k < GEN else 9
    if g > .42 and k < GEN and u > g - .42:                                             # the light goes over it
        q = (u - g + .42) / .42; x = int(SX - 60 + (SW + 120) * q); a, b = max(SX, x - 46), min(SX + SW, x + 46)
        if b > a: z = im[SY:SY + SH, a:b].astype(f32); w = np.exp(-((np.arange(a, b) - x) / 20.) ** 2)[None, :, None]; im[SY:SY + SH, a:b] = np.clip(z + w * np.array([110, 215, 150], f32) * .8, 0, 255).astype(np.uint8)
    put(im, L['end'] if t > SAY else L[('n', k)], 0, SY + SH + 26); put(im, L['sig']); return im
if AT: cv2.imwrite(OUT, cv2.cvtColor(cv2.hconcat([cv2.resize(frame(a), (W // 2, H // 2), interpolation=cv2.INTER_AREA) for a in AT]), cv2.COLOR_RGB2BGR)); print([round(float(x), 2) for x in (LAST, SAY, DUR)]); sys.exit()
from scipy.signal import butter, lfilter
N = int(SR * DUR); y = np.zeros(N + SR * 2); mid = lambda m: 440 * 2 ** ((m - 69) / 12)
def add(at, x): i = int(at * SR); y[i:i + len(x)] += x
def thunk(at, g): e = np.arange(int(.14 * SR)) / SR; b, a = butter(2, [500 / (SR / 2), 3600 / (SR / 2)], 'band'); add(at, g * (np.sin(2 * np.pi * (105 * e + 3 * (1 - np.exp(-e * 40)))) * np.exp(-e * 30) + lfilter(b, a, r.normal(0, 1, len(e))) * np.exp(-e * 55) * .8))
def whirr(at, d, g): e = np.arange(int(d * SR)) / SR; q = e / d; f = 170 + 130 * np.sin(np.pi * q); ph = 2 * np.pi * np.cumsum(f) / SR; b, a = butter(2, [900 / (SR / 2), 5200 / (SR / 2)], 'band'); add(at, g * np.sin(np.pi * q) ** .7 * (.55 * np.sign(np.sin(ph)) * .4 + .3 * np.sin(ph * 2.01) + .35 * lfilter(b, a, r.normal(0, 1, len(e)))))
for k in range(1, GEN + 1): thunk(T[k], .5 if gap[min(k, GEN - 1)] > .2 else .3); (whirr(T[k] - min(.46, gap[k - 1] * .8), min(.46, gap[k - 1] * .8), .16))
SCALE = [0, 3, 5, 7, 10]
for k in range(1, GEN + 1):                                                            # the same little tune, a bit more worn every time
    m = 57 + SCALE[k % 5] + 12 * (k % 10 > 4); e = np.arange(int(.22 * SR)) / SR; w = k / GEN; x = np.sin(2 * np.pi * mid(m) * e * (1 + .004 * w * np.sin(e * 40))); x = (1 - w) * x + w * np.sign(x) * .6; add(T[k] + .01, .16 * x * np.exp(-e * 16) * np.minimum(1, e / .002))
e = np.arange(int(1.6 * SR)) / SR; add(SAY, .16 * sum(np.sin(2 * np.pi * mid(m) * e) for m in (45, 52, 57)) * np.exp(-e * 2.6) * np.minimum(1, e / .004))
y = np.tanh(y[:N] * 1.8); y[-int(.5 * SR):] *= np.linspace(1, 0, int(.5 * SR)); y *= .72 / np.abs(y).max(); sf.write(TMP + '/a.wav', np.stack([y, np.roll(y, 11)], 1).astype(np.float32), SR, subtype='PCM_16')
ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', TMP + '/a.wav', '-c:v', 'libx264', '-crf', '20', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-shortest', TMP + '/tmp.mp4'], stdin=subprocess.PIPE)
for n in range(int(round(DUR * FPS))): ff.stdin.write(frame(n / FPS).tobytes())
ff.stdin.close(); assert ff.wait() == 0; os.replace(TMP + '/tmp.mp4', OUT); print(OUT, round(float(DUR), 2), 's')
