"""genuary 8, 2027: sol lewitt would NEVER. a quiet wall drawing goes to marketing.   python3 never.py out.mp4   or   python3 never.py out.png T [T ...]"""
import sys, os, math, base64, subprocess
OUT = sys.argv[1]; AT = [float(a) for a in sys.argv[2:]]; sys.argv = ['x']
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/fifteen', '/tmp/live/renderer/receipts']
import numpy as np, cv2, soundfile as sf
from show import PART, folk
from playwright.sync_api import sync_playwright
W, H, FPS, SR, TMP = 1080, 1350, 30, 48000, '/tmp/wk/never'; r = np.random.default_rng(8); WALL = '#f4f2ec'; INK = '#2d2f38'; NAVY, RED = '#13204d', '#c92c12'
bgr = lambda c: tuple(int(c[i:i + 2], 16) for i in (5, 3, 1))
F = '/tmp/wk/presents/public/lights/jost-latin-%d-normal.woff2'; CSS = f'<meta charset="utf-8"><style>@font-face{{font-family:J;src:url(file://{F % 700});font-weight:700}}@font-face{{font-family:J;src:url(file://{F % 500});font-weight:500}}body{{margin:0;background:transparent}}svg{{display:block;font-family:J}}</style>'
def noun(b, h, g, z):
    gr = folk.grid([PART['bodies']['body-' + b], PART['heads']['head-' + h], PART['glasses']['glasses-square-' + g]]); im = np.zeros((32, 32, 4), np.uint8)
    for j in range(32):
        for i in range(32):
            if gr[j][i]: im[j, i] = [int(gr[j][i][k:k + 2], 16) for k in (4, 2, 0)] + [255]
    return cv2.resize(im, (32 * z, 32 * z), interpolation=cv2.INTER_NEAREST)
def arch(s, cx, cy, R, size, spread, fill, stroke, sw, dy=0):
    n = len(s); return ''.join(f'<text x="{cx}" y="{cy - R}" transform="rotate({(k - (n - 1) / 2) * spread:.2f} {cx} {cy}) translate(0 {dy})" font-size="{size}" font-family="Ultra" text-anchor="middle" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round" style="paint-order:stroke">{c}</text>' for k, c in enumerate(s))
RB = '<linearGradient id="rb" x1="0" x2="1"><stop offset="0" stop-color="#ff2a6d"/><stop offset=".25" stop-color="#ff9a1a"/><stop offset=".5" stop-color="#ffe21a"/><stop offset=".75" stop-color="#1ec95a"/><stop offset="1" stop-color="#1a7bff"/></linearGradient><linearGradient id="ch" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff7b0"/><stop offset=".48" stop-color="#ffc01a"/><stop offset=".52" stop-color="#e27a00"/><stop offset="1" stop-color="#ffe36a"/></linearGradient><linearGradient id="pk" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ff7ad1"/><stop offset="1" stop-color="#d4148c"/></linearGradient><radialGradient id="sh"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#fff6c0"/><stop offset="1" stop-color="#ffd21f"/></radialGradient>'
def burst(cx, cy, R, q, n, f, e=''): return f'<path d="M' + 'L'.join(f'{cx + (R if i % 2 == 0 else q) * math.sin(i * math.pi / n):.1f} {cy - (R if i % 2 == 0 else q) * math.cos(i * math.pi / n):.1f}' for i in range(2 * n)) + f'z" fill="{f}" {e}/>'
def layers():
    """everything marketing had to add, each on its own sheet, with where it is and how it arrives"""
    L = {}
    L['label'] = f'<rect x="54" y="1172" width="560" height="128" fill="#ffffff" stroke="#dcd8cc" stroke-width="2"/><text x="78" y="1214" font-size="29" font-weight="700" fill="{INK}">wall drawing</text><text x="78" y="1248" font-size="25" font-weight="500" fill="{INK}">from every corner, sixty straight lines.</text><text x="78" y="1280" font-size="25" font-weight="500" fill="{INK}">pencil. by whoever’s free.</text>'
    L['note'] = f'<g transform="rotate(4 850 1190)"><rect x="690" y="1070" width="320" height="230" fill="#00000022" transform="translate(7 9)"/><rect x="690" y="1070" width="320" height="230" fill="#ffe25a"/><text x="850" y="1128" font-size="42" font-weight="700" fill="{NAVY}" text-anchor="middle">love it!!</text><text x="850" y="1180" font-size="33" font-weight="500" fill="{NAVY}" text-anchor="middle">just a couple of</text><text x="850" y="1220" font-size="33" font-weight="500" fill="{NAVY}" text-anchor="middle">tiny tweaks</text><text x="850" y="1272" font-size="28" font-weight="700" fill="{RED}" text-anchor="middle">marketing</text></g>'
    L['lines!'] = arch('LINES!', 546, 1330, 960, 204, 9.5, '#7a0f5c', '#7a0f5c', 26, 20) + arch('LINES!', 546, 1330, 960, 204, 9.5, 'url(#rb)', '#ffffff', 20) + arch('LINES!', 546, 1330, 960, 204, 9.5, 'url(#rb)', '#5a1270', 5)
    L['new'] = '<g transform="rotate(-14 214 640)">' + burst(222, 650, 186, 140, 16, '#8a0f0f55') + burst(214, 640, 186, 140, 16, '#ff2a1a') + burst(214, 640, 164, 126, 16, '#ffdf1a') + '<text x="214" y="634" font-size="88" font-family="Ultra" text-anchor="middle" fill="#e01010">NEW</text><text x="214" y="690" font-size="42" font-weight="700" text-anchor="middle" fill="#e01010">&amp; straight</text></g>'
    RIB = 'M392 922H1062L1026 984L1062 1046H392L428 984z'
    L['more'] = f'<g transform="rotate(-5 727 984)"><path d="{RIB}" fill="#00000033" transform="translate(8 12)"/><path d="{RIB}" fill="url(#pk)" stroke="#ffffff" stroke-width="8"/><text x="727" y="1002" font-size="52" font-family="Ultra" text-anchor="middle" fill="#ffffff" stroke="#8a0f5c" stroke-width="8" style="paint-order:stroke">50% more corners</text></g>'
    L['badge'] = '<g transform="rotate(10 880 700)"><circle cx="888" cy="710" r="128" fill="#00000033"/><circle cx="880" cy="700" r="128" fill="url(#ch)" stroke="#b05a00" stroke-width="6"/><circle cx="880" cy="700" r="104" fill="none" stroke="#b05a00" stroke-width="4" stroke-dasharray="3 9" stroke-linecap="round"/><text x="880" y="676" font-size="40" font-weight="700" text-anchor="middle" fill="#7a3a00">as seen</text><text x="880" y="724" font-size="40" font-weight="700" text-anchor="middle" fill="#7a3a00">on a</text><text x="880" y="774" font-size="50" font-weight="700" text-anchor="middle" fill="#7a3a00">WALL</text></g>'
    L['end'] = f'<rect x="0" y="1184" width="1080" height="166" fill="{NAVY}"/><text x="540" y="1279" font-size="92" font-weight="700" fill="#ffeecb" text-anchor="middle" letter-spacing="-2.5">sol lewitt would never.</text><text x="540" y="1333" font-size="26" font-weight="500" fill="#8fb4ff" text-anchor="middle">@officenoun</text>'
    L['sig'] = f'<text x="1032" y="1290" font-size="30" font-weight="700" fill="{INK}" text-anchor="end">@officenoun</text>'
    L['shine'] = ''.join(f'<g transform="translate({x} {y}) scale({s})"><path d="M0 -60Q5 -5 60 0Q5 5 0 60Q-5 5 -60 0Q-5 -5 0 -60z" fill="#ffffff" stroke="#ffd21f" stroke-width="3"/></g>' for x, y, s in ((120, 300, 1.0), (964, 250, 1.3), (560, 560, .8), (330, 850, .9), (760, 880, 1.1), (1000, 480, .7), (90, 900, .7)))
    L['tm'] = '<text x="1026" y="300" font-size="46" font-weight="700" fill="#5a1270" text-anchor="middle">™</text>'
    return L
IMG = {}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files']); g = b.new_page(viewport={'width': W, 'height': H})
    for k, body in layers().items(): open(TMP + '/p.html', 'w').write(CSS + f'<svg width="{W}" height="{H}" viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg"><defs>{RB}</defs>{body}</svg>'); g.goto(f'file://{TMP}/p.html'); g.evaluate('document.fonts.ready'); g.wait_for_timeout(120); g.screenshot(path=f'{TMP}/l.png', omit_background=True); IMG[k] = cv2.imread(f'{TMP}/l.png', -1)
    b.close()
THUMB = noun('gold', 'thumbsup', 'red', 11)
# ------------------------------------------------ the drawing itself, and it's a good one
SQ = (96, 96, 984, 1100); C = [(SQ[0], SQ[1]), (SQ[2], SQ[1]), (SQ[2], SQ[3]), (SQ[0], SQ[3])]; SEG = []
for k, (cx, cy) in enumerate(C):
    far = [C[(k + 1) % 4], C[(k + 2) % 4], C[(k + 3) % 4]]
    for i in range(60):
        u = (i + .5) / 60 * 2; a, b_ = (far[0], far[1]) if u < 1 else (far[1], far[2]); f = u if u < 1 else u - 1; SEG.append(((cx, cy), (a[0] + (b_[0] - a[0]) * f, a[1] + (b_[1] - a[1]) * f)))
ORDER = [k * 60 + (i if k % 2 == 0 else 59 - i) for i in range(60) for k in range(4)]; T0, T1 = -1.1, 6.4
wall = np.empty((H, W, 3), np.uint8); wall[:] = bgr(WALL); wall = np.clip(wall + cv2.GaussianBlur(r.normal(0, 1, (H, W)).astype(np.float32), (0, 0), .8)[..., None] * 1.6 + cv2.resize(r.normal(0, 1, (9, 7)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC)[..., None] * 1.5, 0, 255).astype(np.uint8); PEN = wall.copy(); drawn = [0]
def pencil(im, a, b, f=1.0): q = (a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f); s = lambda v: tuple(int(round(z * 16)) for z in v); o = im.copy() if False else im; cv2.line(o, s(a), s(q), (104, 98, 92), 1, cv2.LINE_AA, 4)
def quiet(t):
    n = max(0, min(1, (t - T0) / (T1 - T0))) * len(ORDER); k = int(n)
    if k < drawn[0]: PEN[:] = wall; drawn[0] = 0
    for i in range(drawn[0], k): pencil(PEN, *SEG[ORDER[i]])
    drawn[0] = k; im = PEN.copy()
    if k < len(ORDER): pencil(im, *SEG[ORDER[k]], n - k)
    return im
hue = np.zeros((H, W, 3), np.uint8); yy, xx = np.mgrid[0:H, 0:W]; hue[..., 0] = ((xx * .11 + yy * .05) % 180).astype(np.uint8); hue[..., 1] = 210; hue[..., 2] = 255; HUE = cv2.cvtColor(hue, cv2.COLOR_HSV2BGR)
def over(im, t, k=1.0, s=1.0, dx=0, dy=0, ang=0):
    if s != 1 or dx or dy or ang:
        ys, xs = np.where(t[..., 3] > 0); c = (float(xs.min() + xs.max()) / 2, float(ys.min() + ys.max()) / 2); M = cv2.getRotationMatrix2D(c, ang, s); M[0, 2] += dx; M[1, 2] += dy; t = cv2.warpAffine(t, M, (W, H), flags=cv2.INTER_LINEAR)
    a = t[..., 3]; ys, xs = np.where(a > 0)
    if not len(ys): return
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; m = (a[y0:y1, x0:x1].astype(np.float32) / 255 * k)[..., None]; q = im[y0:y1, x0:x1]; q[:] = (q * (1 - m) + t[y0:y1, x0:x1, :3] * m).astype(np.uint8)
def pop(u, over_=1.18): return 0 if u <= 0 else over_ * math.sin(min(1, u / .13) * math.pi / 2) if u < .13 else 1 + (over_ - 1) * math.exp(-(u - .13) * 16) * math.cos((u - .13) * 26)
NOTE, HUEAT, WORD, NEWAT, MORE, BADGE, THUMBAT, CONF, ENDAT, DUR = 7.6, 9.4, 10.0, 10.9, 11.7, 12.4, 13.0, 13.7, 15.3, 18.6
CR = np.random.default_rng(88); CONFETTI = [(CR.random() * W, -60 - CR.random() * 700, 240 + CR.random() * 300, CR.random() * 6.28, CR.integers(0, 6), 10 + CR.random() * 14) for _ in range(150)]; CC = [bgr(c) for c in ('#ff2a6d', '#ff9a1a', '#ffe21a', '#1ec95a', '#1a7bff', '#b04aff')]
def frame(t):
    im = quiet(t); over(im, IMG['label'], min(1, max(0, (t - T1 + .2) / .5)))
    if t < NOTE + .1: over(im, IMG['sig'])
    if t > HUEAT:                                                       # first they'd like some colour
        k = min(1, (t - HUEAT) / .35); m = np.clip((np.abs(im.astype(np.int16) - wall).sum(2) - 14) / 150, 0, 1).astype(np.float32); m[1165:] = 0; m = cv2.dilate(m, np.ones((3, 3))) * k; tint = cv2.addWeighted(wall, .55, HUE, .45, 0); g = (np.clip((yy - 90) / 90, 0, 1) * np.clip((1110 - yy) / 20, 0, 1) * k * .55).astype(np.float32)[..., None]; body = im.copy(); body = (body * (1 - g) + cv2.addWeighted(body, .35, tint, .65, 0) * g).astype(np.uint8); im = (body * (1 - m[..., None]) + (HUE * .92) * m[..., None]).astype(np.uint8)
    if t > NOTE and t < ENDAT + .4: u = t - NOTE; over(im, IMG['note'], 1, 1, 0, int(330 * (1 - min(1, u / .22)) ** 2), -6 * math.exp(-u * 5) * math.sin(u * 18))
    wig = lambda a, f: a * math.sin(t * f)
    for key, at, ang in (('lines!', WORD, wig(1.0, 5)), ('new', NEWAT, wig(5, 7)), ('more', MORE, wig(.7, 6)), ('badge', BADGE, wig(6, 5.4))):
        u = t - at
        if u > 0: s = pop(u) * (1 + (.018 * math.sin(t * 9) if u > .5 else 0)); over(im, IMG[key], 1, max(.02, s), 0, 0, ang)
    if t > WORD + .5: over(im, IMG['tm'], 1)
    if t > THUMBAT:
        u = t - THUMBAT; y = 1176 - int(abs(math.sin(u * 5.2)) * 26) + int(380 * (1 - min(1, u / .22)) ** 2); X = 44; q = THUMB; Y = y - 352; m = q[..., 3] > 0; y1 = min(H, Y + 352); sub = im[Y:y1, X:X + 352]; m = m[:y1 - Y]; sub[m] = q[:y1 - Y][..., :3][m]
    if t > CONF:
        u = t - CONF
        for x, y, v, ph, c, s in CONFETTI:
            Y = y + v * u * 1.5 + 200 * u; X = x + 34 * math.sin(ph + u * 4)
            if -20 < Y < H + 20: a = ph + u * 6; dx, dy = s * math.cos(a), s * math.sin(a) * abs(math.cos(u * 5 + ph)); w_ = s * .34; cv2.fillConvexPoly(im, np.array([(X - dx, Y - dy), (X + dy * .6 + w_, Y - w_), (X + dx, Y + dy), (X - dy * .6 - w_, Y + w_)], np.int32), CC[c], cv2.LINE_AA)
        over(im, IMG['shine'], .55 + .45 * math.sin(t * 11), 1)
    if t > ENDAT: u = t - ENDAT; over(im, IMG['end'], 1, 1, 0, int(170 * (1 - min(1, u / .18)) ** 2))
    return im
if AT: cv2.imwrite(OUT, cv2.hconcat([cv2.resize(frame(a), (W // 2, H // 2), interpolation=cv2.INTER_AREA) for a in AT])); sys.exit()
from scipy.signal import butter, lfilter
N = int(SR * DUR); y = np.zeros(N + SR * 3); q = np.random.default_rng(3); mid = lambda m: 440 * 2 ** ((m - 69) / 12)
def add(at, x): i = int(at * SR); y[i:i + len(x)] += x
def env(n, a=.004): e = np.arange(int(n * SR)) / SR; return e, np.minimum(1, e / a)
b, a = butter(2, [2400 / (SR / 2), 7200 / (SR / 2)], 'band'); n_ = int(T1 * SR); s = lfilter(b, a, q.normal(0, 1, n_)); tt = np.arange(n_) / SR; per = (T1 - T0) / len(ORDER) * 4; add(0, s * .055 * np.abs(np.sin(np.pi * tt / per)) ** .6)      # a pencil, going about its work
b, a = butter(1, 200 / (SR / 2)); add(0, lfilter(b, a, q.normal(0, 1, int(NOTE * SR))) * .014)                                                                                                                                   # and a big quiet room
def pop_(at, m, g=.4): e, v = env(.16, .001); f = mid(m); add(at, g * v * np.sin(2 * np.pi * (f * e + f * .5 * e * e * 9)) * np.exp(-e * 26))
def brass(at, ms, d, g=.10):
    for m in ms: e, v = env(d, .02); f = mid(m); x = sum(np.sin(2 * np.pi * f * k * e + .3 * math.sin(k)) / k * (1 if k < 7 else .4) for k in range(1, 11)); add(at, g * v * x * np.minimum(1, (d - e) / .06) * (1 + .02 * np.sin(2 * np.pi * 5.5 * e)))
def cym(at, g=.18, d=1.1): e, v = env(d, .001); b, a = butter(2, 5200 / (SR / 2), 'high'); add(at, lfilter(b, a, q.normal(0, 1, len(e))) * np.exp(-e * 4.2) * g)
def slide(at, m0, m1, d, g=.12): e, v = env(d, .01); f = np.linspace(mid(m0), mid(m1), len(e)); add(at, g * v * np.sin(2 * np.pi * np.cumsum(f) / SR + .5 * np.sin(2 * np.pi * 6 * e)) * np.minimum(1, (d - e) / .03))
def beat(at, k):
    e, v = env(.2, .001)
    if k: add(at, .34 * v * np.sin(2 * np.pi * (58 * e + 3 * (1 - np.exp(-e * 40)))) * np.exp(-e * 16))
    else: add(at, q.normal(0, 1, len(e)) * .10 * np.exp(-e * 40))
b, a = butter(2, [700 / (SR / 2), 3000 / (SR / 2)], 'band'); e, v = env(.25); add(NOTE, lfilter(b, a, q.normal(0, 1, len(e))) * .3 * np.exp(-e * 18)); pop_(NOTE + .22, 72, .2)
slide(HUEAT, 60, 84, .5); t = WORD; k = 0
while t < ENDAT - .05: beat(t, k % 2 == 0); beat(t + .15, 0) if k % 4 == 3 else None; t += .30; k += 1
BR = [(60, 64, 67), (60, 64, 67), (65, 69, 72), (65, 69, 72), (67, 71, 74), (67, 71, 74), (60, 64, 67), (67, 71, 77)]; t = WORD; k = 0
while t < ENDAT - .1: brass(t, BR[k % 8], .22, .035); brass(t + .45, BR[k % 8], .12, .030); t += .60; k += 1
for at, m in ((WORD, 76), (NEWAT, 79), (MORE, 81), (BADGE, 84), (THUMBAT, 72), (CONF, 88)): pop_(at, m); cym(at, .10, .7)
slide(NEWAT - .18, 67, 91, .18); slide(THUMBAT - .2, 48, 72, .2)
for i in range(12): pop_(CONF + i * .11, 84 + (i * 5) % 14, .10)
cut = int(ENDAT * SR); y[cut:cut + 200] *= np.linspace(1, 0, 200); y[cut + 200:cut + int(.5 * SR)] = 0                                                                                                    # the music stops dead
for m, d in ((55, 0), (54, .0), (43, .02)): e, v = env(2.4, .01); add(ENDAT + .55 + d, .10 * v * np.sin(2 * np.pi * mid(m) * e) * np.exp(-e * 1.6))
y = np.tanh(y[:N] * 2.5); y[-int(.6 * SR):] *= np.linspace(1, 0, int(.6 * SR)); y *= .7 / np.abs(y).max(); sf.write(TMP + '/a.wav', np.stack([y, np.roll(y, 12)], 1).astype(np.float32), SR, subtype='PCM_16')
ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', TMP + '/a.wav', '-c:v', 'libx264', '-crf', '19', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-shortest', TMP + '/tmp.mp4'], stdin=subprocess.PIPE)
for n in range(int(round(DUR * FPS))): ff.stdin.write(cv2.cvtColor(frame(n / FPS), cv2.COLOR_BGR2RGB).tobytes())
ff.stdin.close(); assert ff.wait() == 0; os.replace(TMP + '/tmp.mp4', OUT); print(OUT, DUR, 's')
