"""silent, moving: the bell gets all the way home and then it comes down off its toes.
python3 silent_film.py stills T,T,… | film OUT.mp4"""
import sys, math, os, subprocess, wave
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/penny']
import silent as s
from silent import *
D = '/tmp/wk/silent/'; W, H, FPS, K = 1080, 1350, 30, .45
HOME = (1424, 2486); WAY3 = s.WAY + [(1262, 2150), (1330, 2236), (1384, 2352), HOME]
ST = s.steps(WAY3); PATH = s.spline(WAY3)
FULL = [i for i, a in enumerate(ST) if not a[4]]; NF = len(FULL); N = len(ST)
near = lambda x, y: min(range(NF, N), key=lambda i: math.hypot(ST[i][0] - x, ST[i][1] - y))
GOOSE, LAST = near(1900, 990), near(1262, 2150)
# when each foot goes down
T0 = 1.0; t = T0; when = []
for i in range(N):
    when.append(t)
    if i < NF - 1: t += .36
    elif i == NF - 1: t += 1.55                                          # crick
    elif i == GOOSE: t += 1.75                                           # one of them's awake
    elif i >= LAST: t += .27
    else: t += .1 if i > NF + 6 else .16
ARR = when[-1] + .5; DING = ARR + 1.35; LIGHTS = DING + .62; DUR = LIGHTS + 5.2
ORDER = [4, 0, 6, 2, 8, 3, 5, 1, 7]; TOWN = [(1010, 650, .50), (1150, 640, .62), (1310, 652, .55), (1470, 640, .7), (1640, 650, .56), (1800, 642, .66), (1960, 654, .54), (2110, 646, .72), (2240, 656, .58)]
LIT = [LIGHTS + .1 + .15 * k + .012 * k * k for k in range(9)]
def plates():
    todo = [(dict(prints=0, bell=False, crack=False), 'a'), (dict(bell=False, way=WAY3), 'b'), (dict(bell=False, way=WAY3, up=True), 'c')]
    s.shoot([(s.art(**k), W3, H3, f'{D}p_{n}.png') for k, n in todo]); out = [cv2.resize(cv2.imread(f'{D}p_{n}.png'), (W, H), interpolation=cv2.INTER_AREA) for _, n in todo]
    # the pencil's second thoughts
    J = f'<text x="{X0+6}" y="2828" font-family="Yesteryear" font-size="82" fill="#5a5a66">silent, nearly</text>'; s.shoot([(svg(R(0, 0, W3, H3, PAP3) + J, W3, H3), W3, H3, D + 'p_j.png')]); return out + [cv2.resize(cv2.imread(D + 'p_j.png'), (W, H), interpolation=cv2.INTER_AREA)]
def press():
    """the paper: the same tooth and salt as the print, held still while everything on it moves"""
    h, w = H3, W3; q = np.random.default_rng(11); f = lambda a, k: cv2.GaussianBlur(cv2.resize(q.normal(0, 1, (h // a, w // a)).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC), (0, 0), k)
    n = f(1, .8) + f(5, 3) * 1.6; m = np.clip((n - 1.15) * 170, 0, 150).astype(np.uint8); t8 = np.clip(128 + n * 6 + f(70, 35) * 14, 0, 255).astype(np.uint8)
    m, t8 = (cv2.resize(a, (W, H), interpolation=cv2.INTER_AREA) for a in (m, t8)); m3 = cv2.merge([m] * 3); pap = np.full((H, W, 3), (196, 230, 243), np.uint8)
    return 255 - m3, cv2.multiply(pap, m3, scale=1 / 255), cv2.merge([t8] * 3)
def pressed(a, Z):
    b, g, r = cv2.split(a); mv = lambda c, x, y: cv2.warpAffine(c, np.float32([[1, 0, x], [0, 1, y]]), (W, H), borderMode=cv2.BORDER_REPLICATE)
    return cv2.addWeighted(cv2.add(cv2.multiply(cv2.merge([mv(b, .54, .36), g, mv(r, -.45, -.32)]), Z[0], scale=1 / 255), Z[1]), 1, Z[2], .32, -.32 * 128)
M = 24                                                                   # the bell, drawn big once and made smaller
def master():
    a = cv2.imdecode(np.frombuffer(base64.b64decode(re_(im(*BELL, 0, 0, 1))), np.uint8), cv2.IMREAD_UNCHANGED); out = []
    for f in (a, a[:, ::-1]):
        big = cv2.resize(f, None, fx=M, fy=M, interpolation=cv2.INTER_NEAREST); al = big[..., 3]; L = 32 * M
        sh = cv2.warpAffine(al, np.float32([[1, .92, 0], [0, -.52, .52 * L]]), (int(L * 1.92), int(L * .52)), flags=cv2.INTER_LINEAR); big = big.copy(); big[al == 0] = 0; out.append((big, sh))
    return out
INK = [round(v * K) for v in (X0, Y0, X1, Y1)]
def over(im_, rgb, al, x, y, ink=False):
    h, w = al.shape; c = INK if ink else (0, 0, W, H); x0, y0 = max(c[0], x), max(c[1], y); x1, y1 = min(c[2], x + w), min(c[3], y + h)
    if x1 <= x0 or y1 <= y0: return
    a = al[y0 - y:y1 - y, x0 - x:x1 - x]; a3 = cv2.merge([a] * 3); roi = im_[y0:y1, x0:x1]; src = np.full_like(roi, rgb) if isinstance(rgb, tuple) else rgb[y0 - y:y1 - y, x0 - x:x1 - x]
    im_[y0:y1, x0:x1] = cv2.add(cv2.multiply(roi, 255 - a3, scale=1 / 255), cv2.multiply(src, a3, scale=1 / 255))
def bell(im_, x, y, z, lift, flip, MA, sq=1.0, dx=0):
    big, sh = MA[1 if flip else 0]; n = max(8, round(32 * z * K)); k = n / (32 * M); X, Y = x * K, y * K; up = lift * z * K
    e = np.zeros((int(n * .16) + 2, int(n * .72) + 2), np.uint8); cv2.ellipse(e, (e.shape[1] // 2, e.shape[0] // 2), (int(n * (.32 - .05 * min(1, lift))), max(1, int(n * .045))), 0, 0, 360, 255, -1, cv2.LINE_AA); over(im_, (0xd2, 0x88, 0x73), e, int(X - e.shape[1] / 2), int(Y - e.shape[0] / 2 + 1), True)
    q = cv2.resize(sh, None, fx=k, fy=k, interpolation=cv2.INTER_AREA); over(im_, (0xd2, 0x88, 0x73), q, int(X - n / 2 - .92 * n - .3 * up), int(Y + .2 * up), True)
    f = cv2.resize(big, (n, max(4, int(n * sq))), interpolation=cv2.INTER_AREA); over(im_, f[..., :3], f[..., 3], int(round(X - n / 2 + dx)), int(round(Y - f.shape[0] - up)))
def where(t):
    """the bell: where its feet are, how high it's standing, which way it's looking"""
    if t < T0: return (*PATH[0], 0, False, 1.)
    i = max(j for j in range(N) if when[j] <= t); a = ST[i]; mid = lambda k: ((ST[k][0] + ST[k - 1][0]) / 2, (ST[k][1] + ST[k - 1][1]) / 2) if k > 0 else ST[0][:2]
    x1, y1 = mid(i); x0, y0 = mid(i - 1) if i > 0 else PATH[0]; gap = min(.3, (when[i] - when[i - 1]) if i else .3); u = min(1, (t - when[i]) / (gap * .8)); e = u * u * (3 - 2 * u); x, y = x0 + (x1 - x0) * e, y0 + (y1 - y0) * e
    tip = a[4]; hop = math.sin(math.pi * u) * (.9 if tip else 1.3); lift = hop + (1.25 if tip else 0); fl = math.cos(a[2]) < -.12
    if i == NF - 1 and t > when[i] + .45: k = t - when[i]; fl = .45 < k < .9; lift = 1.25 * min(1, max(0, (k - 1.2) / .18))      # both ways. then up on its toes
    if i == GOOSE and t > when[i] + .3: lift, fl = 1.6, True                                                                       # don't move
    sq = 1.
    if t > when[-1] + .3:
        x, y = HOME[0] - 10, HOME[1]; fl = False; d = t - DING; lift = 1.25 if d < -.12 else 1.25 * max(0, -d / .12)
        if 0 <= d < .22: sq = 1 - .055 * math.sin(math.pi * d / .22)
    return x, y, lift, fl, sq
def boxes():
    o = {'cat': (1086, 1200, 1210, 1292), 'dog': (1790, 2380, 2150, 2580)}
    for k, (x, y, z) in enumerate(TOWN): o[k] = (x - 60 * z, y - 84 * z, x + 64 * z, y + 2)
    return o
GEESE = [(1560, 1090), (1760, 1072), (1676, 1150), (1500, 1186), (1834, 1168)]
def frame(t, P, Z, MA, ST_=dict(n=-1, im=None)):
    A, B, C, J = P
    n = sum(1 for w in when if w + .05 <= t)
    if ST_['im'] is None or n < ST_['n']: ST_.update(n=0, im=A.copy())
    for i in range(ST_['n'], n):                                          # a print where it's just been
        x, y = ST[i][0] * K, ST[i][1] * K; r = int(34 * s_(ST[i][1]) * K) + 2; a = (slice(max(0, int(y) - r), int(y) + r), slice(max(0, int(x) - r), int(x) + r)); ST_['im'][a] = B[a]
        if i == NF - 1: bx = [int(v * K) for v in (ICE[0] - 100, ICE[1] - 44, ICE[0] + 110, ICE[1] + 46)]; ST_['im'][bx[1]:bx[3], bx[0]:bx[2]] = B[bx[1]:bx[3], bx[0]:bx[2]]
    ST_['n'] = n; im_ = ST_['im'].copy(); BO = boxes()
    def wake(b): b = [int(round(v * K)) for v in b]; im_[b[1]:b[3], b[0]:b[2]] = C[b[1]:b[3], b[0]:b[2]]
    if when[GOOSE] + .3 < t < when[GOOSE] + 1.45: wake((1700, 880, 1902, 1100)) if False else wake((1760, 900, 1910, 1066))
    for k, tk in zip(ORDER, LIT):
        if t >= tk: wake(BO[k])
    if t >= LIGHTS: wake((1360, 930, 1960, 1240))
    if t >= LIGHTS + .22: wake(BO['cat'])
    x, y, lift, fl, sq = where(t); z = BZ * s_(y) / s_(BY); d = t - DING; dx = 5.5 * math.exp(-d * 4.2) * math.sin(d * 74) if d >= 0 else 0
    if t >= LIGHTS + .4: wake(BO['dog'])
    bell(im_, x, y, z, lift, fl, MA, sq, dx)
    if 0 <= d < .95:                                                      # ding
        for k in range(3):
            u = d * 1.35 - k * .16
            if 0 < u < .8: rr = (150 + 230 * u) * K * 1.5; w = max(1, int(7 * (1 - u / .8))); [cv2.ellipse(im_, (int(x * K), int((y - 20 * z) * K)), (int(rr), int(rr)), 0, a0, a0 + 34, (0x1f, 0xb8, 0xff), w, cv2.LINE_AA) for a0 in (163, -17)]
    if t > LIGHTS + 2.5: xw = int(min(1, (t - LIGHTS - 2.5) / .9) * 150 + 62 + .45 * 86); y0 = int(2740 * K); im_[y0:int(2870 * K), int(X0 * K):xw + 0] = J[y0:int(2870 * K), int(X0 * K):xw + 0]
    return pressed(im_, Z)
def sound(path):
    sr = 48000; n = int(DUR * sr); a = np.zeros((n, 2), np.float32); q = np.random.default_rng(5); T = lambda d: np.arange(int(d * sr)) / sr
    def put(t, x, g, pan=0.): i = int(t * sr); x = x[:max(0, n - i)]; a[i:i + len(x), 0] += x * g * math.cos((pan + 1) * math.pi / 4); a[i:i + len(x), 1] += x * g * math.sin((pan + 1) * math.pi / 4)
    def band(x, lo, hi): F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / sr); F[(f < lo) | (f > hi)] *= .02; return np.fft.irfft(F, len(x))
    wind = band(q.normal(0, 1, n), 90, 420); wind *= .5 + .5 * np.sin(np.arange(n) / sr * 2 * math.pi / 9 - 1); a += np.stack([wind, np.roll(wind, 900)], 1) * .0045
    def crunch(d, lo, hi):
        t = T(d); x = band(q.normal(0, 1, len(t)), lo, hi) * np.exp(-t / d * 5); x *= (.4 + .6 * (np.interp(t, np.arange(0, d + .004, .004), q.random(int(d / .004) + 2)[:len(np.arange(0, d + .004, .004))]) > .45)); return x / (np.abs(x).max() + 1e-6)
    for i, w in enumerate(when):
        pan = (ST[i][0] - 1200) / 1100 * .7
        if not ST[i][4]: put(w + .1, crunch(.17, 500, 5200), .17, pan)
        else: put(w + .06, crunch(.05, 1800, 7000), .021 + .012 * (i >= LAST), pan)
    t = T(.35); put(when[NF - 1] + .12, (np.sign(np.sin(2 * math.pi * 2100 * t)) * np.exp(-t * 95) + band(q.normal(0, 1, len(t)), 2500, 9000) * np.exp(-t * 40) * .5), .2, -.4)
    t = T(4.2); e = np.minimum(1, t / .003); x = sum(g * np.sin(2 * math.pi * f * t) * np.exp(-t * k) for f, g, k in ((1318.5, .6, 1.5), (2637, .34, 2.3), (3955, .16, 3.8), (3540, .10, 4.4), (5274, .06, 6.), (659.3, .16, 1.2))) * e; put(DING, x, .34)
    for i, w in enumerate(LIT): t = T(.03); put(w, band(q.normal(0, 1, len(t)), 900, 5200) * np.exp(-t * 260), .12, (TOWN[ORDER[i]][0] - 1200) / 1100 * .7)
    r = np.zeros_like(a)                                                  # a little of the valley
    for d, g in ((.031, .20), (.047, .16), (.083, .13), (.127, .10), (.211, .07), (.33, .045)): k = int(d * sr); r[k:] += a[:-k, ::-1] * g
    a += r; a[-int(.5 * sr):] *= np.linspace(1, 0, int(.5 * sr))[:, None]; w = wave.open(path, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(a, -1, 1) * 32767).astype('<i2').tobytes()); w.close(); print('peak', float(np.abs(a).max()))
if __name__ == '__main__':
    P, Z, MA = plates(), press(), master(); print(f'{N} steps, goose {when[GOOSE]:.1f}, still {when[LAST]:.1f}, home {ARR:.1f}, ding {DING:.1f}, lights {LIGHTS:.1f}, over {DUR:.1f}')
    if sys.argv[1] == 'stills':
        for i, t in enumerate(sys.argv[2].split(',')): cv2.imwrite(f'{D}t{i}.jpg', frame(float(t), P, Z, MA))
    else:
        out = sys.argv[2]; sound(D + 's.wav'); pr = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', D + 's.wav', '-c:v', 'libx264', '-crf', '19', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], stdin=subprocess.PIPE)
        for f in range(int(DUR * FPS)): pr.stdin.write(cv2.cvtColor(frame(f / FPS, P, Z, MA), cv2.COLOR_BGR2RGB).tobytes())
        pr.stdin.close(); pr.wait(); print(out, os.path.getsize(out))
