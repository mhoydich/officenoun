"""christmas eve: your parcel's moving.   python3 film.py out.mp4      or   python3 film.py out.png T [T ...]"""
import sys, os, json, math, base64, subprocess
OUT = sys.argv[1]; AT = [float(a) for a in sys.argv[2:]]; sys.argv = ['x']
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/fifteen', '/tmp/live/renderer/receipts']
import numpy as np, cv2, soundfile as sf
from show import PART, folk
from playwright.sync_api import sync_playwright
W, H, FPS, SR, TMP = 1080, 1350, 30, 48000, '/tmp/wk/parcel'; G = json.load(open('/tmp/live/renderer/y27/grid.json'))
NAVY, RED, PAPER, KRAFT, KR2, TAPE, SKY, SUN, GREY = '#13204d', '#c92c12', '#fbf8f0', '#d9a76a', '#cf9a5b', '#ecc58f', '#4f6bb5', '#e39a00', '#c3c9d8'
# place, where, pacific time on the 24th, what the driver wrote
STOPS = [('kiritimati', (-157.4, 1.9), '2:00am', 'delivered. nobody saw it.'), ('sydney', (151.2, -33.9), '5:00am', 'left on the beach, as asked.'), ('tokyo', (139.7, 35.7), '7:00am', 'delivered. on time, to the second.'),
         ('shanghai', (121.5, 31.2), '8:00am', 'signed for by an apple.'), ('delhi', (77.2, 28.6), '10:30am', 'driver stopped for tea.'), ('istanbul', (29.0, 41.0), '1:00pm', 'signed for by a cat.'),
         ('london', (-.1, 51.5), '4:00pm', 'sorry we missed you. you were in.'), ('são paulo', (-46.6, -23.5), '7:00pm', 'heard music. went in.'), ('new york', (-74.0, 40.7), '9:00pm', 'out for delivery.'), ('us', (-118.4, 33.9), 'later', 'two stops away. pretending to be asleep.')]
POLE = ('the north pole', None, 'dec 26', 'label created. that took all year.')                 # on the list before anything moves
LX, LY, LW, LH = 56, 64, 968, 1222; MX, MY, MW = LX + 24, 336, LW - 48; U = MW / 240; MH = int(U * 89); EY, EH, EW = 742, 156, LW - 48; T0, GAP, HOP = 1.7, 1.95, .8; N = len(STOPS); DUR = T0 + GAP * (N - 1) + 4.0
def where(p): return MX + (p[0] + 180) / G['step'] * U, MY + (G['top'] - p[1]) / G['step'] * U
def t(x, y, s, size, f=NAVY, w=700, a='start', ls=None): return f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{w}" fill="{f}" text-anchor="{a}" letter-spacing="{-size * .028 if ls is None else ls:.1f}">{s}</text>'
def rect(x, y, w, h, f, r=0, e=''): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{f}" {e}/>'
def label():
    o = [rect(0, 0, W, H, KRAFT)] + [rect(0, y, W, 9, KR2, 0, 'opacity=".55"') for y in range(0, H, 27)] + [rect(420, 0, 240, H, TAPE, 0, 'opacity=".75"'), rect(LX + 8, LY + 12, LW, LH, '#8a5a2b', 16, 'opacity=".35"'), rect(LX, LY, LW, LH, PAPER, 14)]
    o += [t(LX + 34, LY + 116, "your parcel's", 104), t(LX + 34, LY + 214, 'moving.', 104, RED)]
    r = np.random.default_rng(1225); x = 704
    while x < 968: b = int(r.integers(1, 5)) * 3; o.append(rect(x, LY + 40, min(b, 968 - x), 112, NAVY)); x += b + int(r.integers(1, 4)) * 3
    o += [t(836, LY + 190, 'no. 1225', 34, NAVY, 700, 'middle', 1), rect(LX + 24, LY + 240, LW - 48, 4, NAVY)]
    o.append(f'<path fill="{GREY}" d="' + ''.join(f'M{MX + i * U:.2f} {MY + j * U:.2f}h{U * .8:.2f}v{U * .8:.2f}h-{U * .8:.2f}z' for j, row in enumerate(G['lines']) for i, z in enumerate(row) if z is not None) + '"/>')
    return ''.join(o) + rect(LX + 24, EY - 22, LW - 48, 4, NAVY) + rect(LX + 24, 1212, LW - 48, 4, NAVY) + t(LX + 34, 1262, 'christmas, 1 of. standard delivery.', 32, NAVY, 500, ls=0) + t(LX + LW - 34, 1262, '@officenoun', 32, NAVY, 700, 'end', 0)
def entry(k):
    n, _, tm, say = STOPS[k] if k < N else POLE; done = k < N - 2 or k == N; c = RED if done else SUN; mark = f'<circle cx="40" cy="62" r="30" fill="{c}"/>' + (f'<path d="M26 63l10 11 19-24" fill="none" stroke="{PAPER}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>' if done else f'<circle cx="28" cy="62" r="4.5" fill="{PAPER}"/><circle cx="40" cy="62" r="4.5" fill="{PAPER}"/><circle cx="52" cy="62" r="4.5" fill="{PAPER}"/>')
    return rect(0, 0, EW, EH, PAPER) + mark + t(92, 70, n + '.', 66) + t(EW - 10, 66, tm, 40, SKY, 700, 'end', 0) + t(94, 124, say, 41, NAVY, 500, ls=-.3)
F = '/tmp/wk/presents/public/lights/jost-latin-%d-normal.woff2'; CSS = f'<style>@font-face{{font-family:J;src:url(file://{F % 700});font-weight:700}}@font-face{{font-family:J;src:url(file://{F % 500});font-weight:500}}body{{margin:0}}svg{{display:block;font-family:J}}</style>'
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files']); g = b.new_page(viewport={'width': W, 'height': H})
    for name, body, w, h in [('label', label(), W, H)] + [(f'e{k}', entry(k), EW, EH) for k in range(N + 1)]:
        open(TMP + '/p.html', 'w').write(CSS + f'<svg width="{w}" height="{h}" viewBox="0 0 {w} {h}" xmlns="http://www.w3.org/2000/svg">{body}</svg>'); g.goto(f'file://{TMP}/p.html'); g.evaluate('document.fonts.ready'); g.wait_for_timeout(120); g.screenshot(path=f'{TMP}/{name}.png', clip={'x': 0, 'y': 0, 'width': w, 'height': h})
    b.close()
BASE = cv2.imread(TMP + '/label.png'); ENT = [cv2.imread(f'{TMP}/e{k}.png') for k in range(N + 1)]; ENT = [ENT[N]] + ENT[:N]
def sprite(b, h, gl, z):
    gr = folk.grid([PART['bodies']['body-' + b], PART['heads']['head-' + h], PART['glasses']['glasses-square-' + gl]]); im = np.zeros((32, 32, 4), np.uint8)
    for j in range(32):
        for i in range(32):
            if gr[j][i]: im[j, i] = [int(gr[j][i][k:k + 2], 16) for k in (4, 2, 0)] + [255]
    return cv2.resize(im, (32 * z, 32 * z), interpolation=cv2.INTER_NEAREST)
BOX = sprite('red', 'box', 'black', 4)
def paste(fr, im, cx, foot):
    h, w = im.shape[:2]; x, y = int(round(cx - w / 2)), int(round(foot - h)); x0, x1 = max(LX, x), min(LX + LW, x + w); y0 = max(0, y)
    if x1 <= x0: return
    a = im[y0 - y:, x0 - x:x1 - x]; m = a[..., 3] > 0; fr[y0:y0 + a.shape[0], x0:x1][m] = a[..., :3][m]
bgr = lambda c: tuple(int(c[i:i + 2], 16) for i in (5, 3, 1)); P = [where(s[1]) for s in STOPS]; ease = lambda u: 1 - (1 - min(1, max(0, u))) ** 3; io = lambda u: (lambda v: v * v * (3 - 2 * v))(min(1, max(0, u)))
def leg(k, u):
    """from stop k-1 to stop k. the first one goes off the left of the map and comes back on the right"""
    (ax, ay), (bx, by) = P[k - 1], P[k]
    if k == 1:
        A, B = ax - LX + 70, LX + LW + 70 - bx; q = u * (A + B)
        return (ax - q, ay + (by - ay) * u * .5) if q < A else (LX + LW + 70 - (q - A), ay + (by - ay) * (.5 + .5 * (q - A) / B))
    lift = min(90, math.hypot(bx - ax, by - ay) * .35); return ax + (bx - ax) * u, ay + (by - ay) * u - lift * 4 * u * (1 - u)
arrive = lambda k: T0 + GAP * k
def frame(tm):
    fr = BASE.copy(); last = max([k for k in range(N) if tm >= arrive(k)], default=-1)
    # the way it's come, in red dashes
    for k in range(1, N - 1):
        t0 = arrive(k) - HOP; stop = .5 if k == N - 2 else 1.0                     # new york's still on its way
        if tm <= t0: break
        u1 = min(stop, stop * io((tm - t0) / HOP)); pts = [leg(k, i / 60) for i in range(int(60 * u1) + 1)]
        for i in range(0, len(pts) - 1, 3):
            a, c = pts[i], pts[min(i + 1, len(pts) - 1)]
            if abs(a[0] - c[0]) < 200 and LX + 14 < a[0] < LX + LW - 14: cv2.line(fr, tuple(int(v * 16) for v in a), tuple(int(v * 16) for v in c), bgr(RED), 5, cv2.LINE_AA, 4)
    for k in range(min(last, N - 3) + 1): cv2.circle(fr, tuple(int(v * 16) for v in P[k]), 9 * 16, bgr(RED), -1, cv2.LINE_AA, 4)
    if tm > .8: x, y = int(P[N - 1][0]), int(P[N - 1][1]); cv2.rectangle(fr, (x - 9, y - 9), (x + 9, y + 9), bgr(NAVY), 4, cv2.LINE_AA)      # us
    # who's carrying it. it's in the box, and it's also the box
    k = next((k for k in range(1, N - 1) if tm < arrive(k)), N - 1); sway = 0
    if tm < arrive(0): x, y = P[0]; y -= 260 * (1 - ease((tm - .5) / 1.1)) if tm > .5 else 2000
    elif k == N - 1: x, y = leg(N - 2, .5); sway = 8 * math.sin(tm * 2.2)
    else:
        t0 = arrive(k) - HOP; stop = .5 if k == N - 2 else 1.0; x, y = leg(k, stop * io((tm - t0) / HOP)) if tm > t0 else P[k - 1]
        d = tm - arrive(k - 1); y -= abs(math.sin(d * 13)) * 12 * math.exp(-d * 5) if d > 0 else 0
    if y < H: paste(fr, BOX, x, y + 4 + sway)
    # the list: newest on top, the others move down
    if True:
        last += 1; s = ease((tm - arrive(last - 1)) / .35) if last else 1.0; reg = np.empty((EH * 3 - 6, EW, 3), np.uint8); reg[:] = bgr(PAPER)
        for j in range(4):
            if last - j < 0: break
            y = int(round((j - (1 - s)) * EH)); im = ENT[last - j]; a, c = max(0, y), min(reg.shape[0], y + EH)
            if c > a:
                im = im[a - y:c - y]; q = 1 - .30 * min(2, max(0, j - (1 - s)))
                reg[a:c] = im if q >= 1 else cv2.addWeighted(im, q, np.full_like(im, bgr(PAPER)), 1 - q, 0)
        fr[EY:EY + reg.shape[0], LX + 24:LX + 24 + EW] = reg
    return fr
if AT: cv2.imwrite(OUT, cv2.hconcat([cv2.resize(frame(a), (W // 2, H // 2), interpolation=cv2.INTER_AREA) for a in AT])); sys.exit()
from scipy.signal import butter, lfilter
y = np.zeros(int(SR * (DUR + 3))); r = np.random.default_rng(24); mid = lambda n: 440 * 2 ** ((n - 69) / 12)
def add(at, x): i = int(at * SR); y[i:i + len(x)] += x
def env(n, a=.003): q = np.arange(int(n * SR)) / SR; return q, np.minimum(1, q / a)
def wood(at, n, g=.3): f = mid(n); q, e = env(1.1); add(at, g * e * (np.sin(2 * np.pi * f * q) * np.exp(-q * 6) + .3 * np.sin(2 * np.pi * f * 3.98 * q) * np.exp(-q * 26)))
def jingle(at, g=.05):
    for i in range(3):
        for f in (5210., 6120., 7040.): q, e = env(.22, .001); add(at + i * .13 + r.random() * .012, g * (.7 + .3 * r.random()) * e * np.sin(2 * np.pi * f * (1 + .004 * r.random()) * q) * np.exp(-q * 26))
def thud(at, g=.35): q, e = env(.2, .001); add(at, g * e * np.sin(2 * np.pi * (80 * q + 2 * (1 - np.exp(-q * 40)))) * np.exp(-q * 22))
def whoosh(at, n=.7, g=.05): m = int(n * SR); b, a = butter(2, [500 / (SR / 2), 2200 / (SR / 2)], 'band'); add(at, lfilter(b, a, r.normal(0, 1, m)) * np.sin(np.linspace(0, np.pi, m)) ** 2 * g)
TUNE = [(67, 72), (69, 74), (72, 76), (74, 79), (72, 77), (76, 81), (74, 79), (77, 84), (76, 79), (72, 67)]
for k in range(N):
    a = arrive(k); wood(a + .02, TUNE[k][0]); wood(a + .16, TUNE[k][1], .26 if k < N - 1 else .16)
    if k < N - 2: thud(a)
    if 1 <= k < N - 1: whoosh(a - HOP); jingle(a - HOP + .05); jingle(a - HOP + .45, .04)
for i in range(3): jingle(arrive(N - 1) + .9 + i * .95, .02 - .005 * i)
q = np.arange(len(y)) / SR; b, a = butter(1, 420 / (SR / 2)); y += lfilter(b, a, np.random.default_rng(3).normal(0, 1, len(y))) * .012 * (1 + .5 * np.sin(2 * np.pi * q / 7.5))
y = y[:int(SR * DUR)]; y[-int(.8 * SR):] *= np.linspace(1, 0, int(.8 * SR)); y = np.tanh(y * 1.4) / 1.4; y *= .7 / np.abs(y).max(); sf.write(TMP + '/a.wav', np.stack([y, np.roll(y, 14)], 1).astype(np.float32), SR, subtype='PCM_16')
ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', TMP + '/a.wav', '-c:v', 'libx264', '-crf', '18', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-shortest', TMP + '/tmp.mp4'], stdin=subprocess.PIPE)
for n in range(int(round(DUR * FPS))): ff.stdin.write(cv2.cvtColor(frame(n / FPS), cv2.COLOR_BGR2RGB).tobytes())
ff.stdin.close(); assert ff.wait() == 0; os.replace(TMP + '/tmp.mp4', OUT); print(OUT, round(DUR, 2), 's')
