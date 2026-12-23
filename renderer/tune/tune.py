"""the tune-up, in forty seconds. seven notes that start as two and end as one, then all seven, then the one nobody's playing.
pictures and the idea are from pointcast.xyz/pray/tune-up.   python3 tune.py still | film"""
import sys, math, subprocess, os, time, wave
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
D = '/tmp/tune/'; W, H, FPS, SR = 1080, 1350, 30, 48000
FL = [('root', (1, .16, .14), 4.4, 'there. that’s one note.'), ('sacral', (1, .40, .12), -3.6, 'yes.'), ('navel', (.34, .58, 1), 5.0, 'hear that?'), ('heart', (1, .22, .36), -4.2, 'there it goes.'), ('throat', (.66, .36, .95), 3.5, 'that’s it.'), ('brow', (.86, .92, 1), -4.8, 'nearly home.'), ('crown', (1, .90, .66), 4.1, 'all seven.')]
FIRST, EACH, LAST = 6.2, 4.3, 9.6; ST = [0] + [FIRST + EACH * i for i in range(6)]; EN = ST[1:] + [FIRST + EACH * 6]; FIN = EN[-1]; DUR = FIN + LAST; K = .036
ss = lambda a, b, x: (lambda q: q * q * (3 - 2 * q))(min(1., max(0., (x - a) / (b - a)))); mix = lambda a, b, t: a + (b - a) * t
def gap(i, t):
    """how far apart the two voices are, in hertz"""
    u = t - ST[i]; a, b = (2.5, 4.7) if i == 0 else (.45, 3.0); return FL[i][2] * (1 - ss(a, b, u))
LOCK = [s + (4.7 if i == 0 else 3.0) for i, s in enumerate(ST)]
PH = {}
def phase(i):
    if i not in PH: n = int((DUR - ST[i]) * 240); g = np.array([gap(i, ST[i] + k / 240) for k in range(n)]); PH[i] = np.concatenate([[0], np.cumsum(g) * 2 * math.pi / 240])
    return PH[i]
def beat(i, t): p = phase(i); q = p[min(len(p) - 1, max(0, int((t - ST[i]) * 240)))]; return math.sqrt(1 + .86 ** 2 + 2 * .86 * math.cos(q)) / 1.86
# ---- sound
def sound(path):
    n = int(DUR * SR); T = np.arange(n) / SR; dry = np.zeros((2, n)); OT = (1, .44, .24, .135, .075, .045)
    def env(pts): return np.interp(T, [p[0] for p in pts], [p[1] for p in pts])
    for i, (nm, _, off, _) in enumerate(FL):
        f = (i + 2) * 55; s = ST[i]; u = T - s; a, b = (2.5, 4.7) if i == 0 else (.45, 3.0); q = np.clip((u - a) / (b - a), 0, 1); g = off * (1 - q * q * (3 - 2 * q)); ph = 2 * np.pi * f * np.maximum(u, 0); ph2 = ph + 2 * np.pi * np.cumsum(np.where(u > 0, g, 0)) / SR
        e = env([(0, 1 if s == 0 else 0), (max(0, s - .01), 1 if s == 0 else 0), (s + .5, 1), (EN[i] - .3, 1), (EN[i] + 1.6, .34), (FIN, .34), (FIN + 1.6, .80), (DUR - 2.0, .74), (DUR, 0)]) * np.clip(u / .12, 0, 1); lift = (1.25, 1.1, 1, .95, .85, .72, .62)[i]
        for k, amp in enumerate(OT):
            h = k + 1
            if f * h > 5200: break
            dry[0] += e * lift * amp * (np.sin(ph * h) + .72 * .86 * np.sin(ph2 * h)) * .1; dry[1] += e * lift * amp * (.72 * np.sin(ph * h) + .86 * np.sin(ph2 * h)) * .1
        t0 = LOCK[i]; v = np.maximum(T - t0, 0)  # a small bell when they agree
        for m, amp, d in ((1, 1, 2.6), (2, .42, 1.8), (2.76, .26, 1.0), (4.07, .13, .6)): b_ = np.where(T >= t0, np.minimum(v / .006, 1) * np.exp(-v / d), 0) * np.sin(2 * np.pi * f * 2 * m * v) * amp * .11; dry[0] += b_ * .8; dry[1] += b_
    for i in range(7):  # and once more, one after the other, when they're all up
        t0 = FIN + .15 + i * .16; v = np.maximum(T - t0, 0); b_ = np.where(T >= t0, np.minimum(v / .006, 1) * np.exp(-v / 1.8), 0) * np.sin(2 * np.pi * (i + 2) * 110 * v) * .07; dry[i % 2] += b_; dry[1 - i % 2] += b_ * .5
    from scipy.signal import fftconvolve, butter, sosfilt
    rng = np.random.default_rng(2); m = int(SR * 3.6); e = np.exp(-np.arange(m) / m * 5.4) * np.minimum(1, np.arange(m) / 1300); wet = []
    for c in range(2): r = rng.uniform(-1, 1, m); r = sosfilt(butter(1, 2600, 'lp', fs=SR, output='sos'), r) * e; r /= np.sqrt((r ** 2).sum()); wet.append(fftconvolve(dry[c], r)[:n])
    y = dry + np.array(wet) * .42; y = sosfilt(butter(2, 82, 'hp', fs=SR, output='sos'), y); y = np.tanh(y * 1.25); y = y / np.abs(y).max() * .86; y[:, -int(.4 * SR):] *= np.linspace(1, 0, int(.4 * SR)); y[:, :960] *= np.linspace(0, 1, 960)
    w = wave.open(path, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y.T * 32767).astype('<i2').tobytes()); w.close(); print('sound', round(DUR, 2), 's', [round(20 * math.log10(np.sqrt((y[0, int(a * SR):int((a + 2) * SR)] ** 2).mean()) + 1e-9), 1) for a in np.arange(0, DUR - 2, 5)])
# ---- picture. everything's float, 0 to 255, blue green red
def grab(name): a = cv2.imread(D + name + '.webp', cv2.IMREAD_UNCHANGED); return a if a.ndim == 3 and a.shape[2] == 4 else np.dstack([a, np.full(a.shape[:2], 255, np.uint8)])
S = 940
def flower(name, s):
    a = grab(name); p, l = a[:, :1024], a[:, 1024:]; p = cv2.resize(p, (s, s), interpolation=cv2.INTER_AREA); l = cv2.resize(l, (s, s), interpolation=cv2.INTER_AREA); al = p[:, :, 3:].astype(np.float32) / 255; q = np.dstack([p[:, :, :3] * al, al * 255]).astype(np.uint8); return q, l[:, :, :3]
def lay(im, fl, cx, cy, ang, light, gold, op, zoom=1.):
    """two of the same flower, turned apart by ang"""
    q, l = fl; s = q.shape[0]; box = int(s * max(1, zoom)) + 8; x0, y0 = int(cx - box / 2), int(cy - box / 2); C = np.zeros((box, box, 3), np.float32); A = np.zeros((box, box), np.float32)
    for sg in (.5, -.5):
        M = cv2.getRotationMatrix2D((s / 2, s / 2), math.degrees(ang * sg), zoom); M[:, 2] += box / 2 - s / 2; w = cv2.warpAffine(q, M, (box, box), flags=cv2.INTER_LINEAR); k = cv2.warpAffine(l, M, (box, box), flags=cv2.INTER_LINEAR); C += w[:, :, :3].astype(np.float32) * (.5 * light) + k.astype(np.float32) * (.5 * gold); A += w[:, :, 3].astype(np.float32) * (.5 / 255)
    X0, Y0, X1, Y1 = max(0, x0), max(0, y0), min(W, x0 + box), min(H, y0 + box); r = im[Y0:Y1, X0:X1]; c = C[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0]; a = A[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0, None]; r *= 1 - .95 * a * op; r += c * op
HZ = 1128
def ground():
    y = np.linspace(0, 1, H)[:, None]; top, mid, low = (np.array(c, np.float32) for c in ((34, 20, 12), (70, 48, 36), (112, 96, 104))); g = np.where(y < .55, top + (mid - top) * (y / .55), mid + (low - mid) * np.clip((y - .55) / .29, 0, 1)); im = np.repeat(g[:, None, :], W, 1).astype(np.float32); r = np.random.default_rng(5)
    for _ in range(120): x, yy, z = r.integers(8, W - 8), r.integers(8, 760), r.choice([1, 1, 2]); cv2.circle(im, (int(x), int(yy)), int(z), [float(v) for v in np.array((235, 238, 245)) * r.uniform(.35, .95)], -1, cv2.LINE_AA)
    return im
def noise(): r = np.random.default_rng(9); n = np.zeros((H // 4, W // 2), np.float32); [cv2.add(n, cv2.resize(r.random((max(2, H // (4 * k)), max(2, W // (2 * k) // 2))).astype(np.float32), (W // 2, H // 4), interpolation=cv2.INTER_CUBIC) * a, n) for k, a in ((48, .5), (20, .3), (9, .2))]; n = np.hstack([n, n[:, ::-1]]); return cv2.GaussianBlur(np.clip((n - .38) / .42, 0, 1), (0, 0), 3)
def glow(rgb, cx, cy, r): yy, xx = np.mgrid[0:H // 6, 0:W // 6].astype(np.float32) * 6; d = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2) / r; g = np.exp(-d ** 2 * 1.15) * 120 + np.exp(-d * 1.7) * 46; return cv2.resize(g[:, :, None] * np.array(rgb[::-1], np.float32), (W, H), interpolation=cv2.INTER_LINEAR)
def words(s, z, col='#f3ead2'):
    f = ImageFont.truetype(D + 'reenie.ttf', z); w = int(f.getlength(s)) + 40; i = Image.new('RGBA', (w, int(z * 1.4)), (0, 0, 0, 0)); ImageDraw.Draw(i).text((20, z * .1), s, font=f, fill=col); a = np.array(i); return a[:, :, [2, 1, 0]].astype(np.float32), a[:, :, 3:].astype(np.float32) / 255
def put(im, wd, cx, y, k):
    c, a = wd; h, w = a.shape[:2]; x = int(cx - w / 2); y = int(y); h = min(h, H - y); x0, x1 = max(0, x), min(W, x + w); r = im[y:y + h, x0:x1]; aa = a[:h, x0 - x:x1 - x] * k; r *= 1 - aa; r += c[:h, x0 - x:x1 - x] * aa
class Set:
    def __init__(s):
        s.bg, s.n = ground(), noise(); s.fl = [flower(f[0], S) for f in FL]; s.sm = [flower(f[0], 236) for f in FL]; s.gl = [glow(f[1], 540, 560, 520) for f in FL]; s.all = glow((1, .72, .52), 540, 640, 620)
        fr = grab('frog'); fr = [fr[:, :560], fr[:, 560:]]; s.fr = [cv2.resize(x, (500, int(417 * 500 / 560)), interpolation=cv2.INTER_AREA).astype(np.float32) for x in fr]; p = grab('pad'); s.pad = cv2.resize(p, (820, int(188 * 820 / 900)), interpolation=cv2.INTER_AREA).astype(np.float32)
        s.nm = [words(f[0], 118) for f in FL]; s.ys = [words(f[3], 84) for f in FL]; s.t1, s.t2 = words('seven notes.', 150), words('none of them agree yet.', 104); s.f = [words(a, z) for a, z in (('now listen low.', 128), ('nobody’s playing that one.', 104), ('the tune-up', 168), ('four minutes, by ear', 92), ('pointcast.xyz/pray/tune-up', 84), ('old art, a little physics and slow breathing. not medicine.', 50), ('drawn with ai and code', 50))]
    def over(s, im, sp, x, y, k=1.):
        h, w = sp.shape[:2]; a = sp[:, :, 3:] / 255; r = im[int(y):int(y) + h, int(x):int(x) + w]; r *= 1 - a; r += sp[:, :, :3] * a * k
    def frame(s, t):
        im = s.bg.copy(); i = max(j for j in range(7) if ST[j] <= t + 1e-6); fin = t >= FIN; lum = 0.
        if not fin:
            for j in (i - 1, i):  # the last one's still leaving
                if j < 0: continue
                op = (ss(0, .5, t - ST[j]) if j else 1.) if j == i else 1 - ss(0, .45, t - ST[i])
                if op <= .01: continue
                g = gap(j, t); b = beat(j, t); lock = ss(LOCK[j] - .25, LOCK[j] + .25, t) * (1 - .45 * ss(LOCK[j] + .3, LOCK[j] + 1.4, t)); u = t - ST[j]; im += s.gl[j] * (op * (.34 + .42 * b + .55 * lock)); lay(im, s.fl[j], 540, 560, K * g * 3.1, (.66 + .30 * b + .16 * lock), .50 + .6 * lock, op, (.80 if j == 6 else 1) * (.92 + .05 * ss(0, 4, u) + .012 * lock)); lum = max(lum, op * (.5 + .5 * b))
        else:
            u = t - FIN; op = 1 - ss(0, .5, u)
            if op > .01: im += s.gl[6] * op * .8; lay(im, s.fl[6], 540, 560, 0, 1., .6, op, .78)
            br = .5 + .5 * math.sin(u * 1.5 - 1.2); im += s.all * (ss(.1, 1.6, u) * (.50 + .16 * br)); lum = 1.
            for j in range(7): a = math.radians(170 - j * 26.7); q = ss(0, .55, u - .15 - j * .16); q > .01 and lay(im, s.sm[j], 540 + 415 * math.cos(a), 830 - 400 * math.sin(a), 0, .95 + .08 * br, .55 + .25 * br, q, (.72 + .28 * q) * (1 + .02 * math.sin(u * 1.5 + j)) * .98)
        m = np.roll(s.n, int(t * 9) % W, 1); m = cv2.resize(m, (W, H), interpolation=cv2.INTER_LINEAR); y = np.arange(H, dtype=np.float32); band = (np.exp(-((y - 1040) / 170) ** 2) * .50)[:, None] * m; im *= 1 - band[:, :, None] * .72; im += band[:, :, None] * np.array((128, 112, 122), np.float32) * .62
        s.over(im, s.pad, 540 - 410, HZ - 62, .60 + .18 * lum); bz = int(3 * math.sin(t * 1.35)); s.over(im, s.fr[1 if fin and t > FIN + 3.1 and not 5.0 < (t - FIN) < 5.13 else 0], 540 - 250, HZ - 372 + 26 - bz, .66 + .30 * lum)
        k = H - HZ - 60; src = im[HZ + 60 - k:HZ + 60][::-1]; sh = (6 * np.sin(np.arange(k) * .16 + t * 2.0) + 3 * np.sin(np.arange(k) * .37 - t * 1.4)); mx = (np.arange(W, dtype=np.float32)[None, :] + sh[:, None].astype(np.float32)); my = np.repeat(np.arange(k, dtype=np.float32)[:, None], W, 1); w = cv2.remap(cv2.GaussianBlur(src, (0, 0), 2.2), mx.astype(np.float32), my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT); im[HZ + 60:] = w * np.linspace(.62, .34, k, dtype=np.float32)[:, None, None]
        if not fin:
            if i == 0: q = 1 - ss(2.3, 2.9, t); put(im, s.t1, 540, 26, q); put(im, s.t2, 540, 166, q)
            put(im, s.nm[i], 540, 34, ss(2.9, 3.4, t) if i == 0 else ss(.1, .5, t - ST[i])) if t < EN[i] - .01 else None
            put(im, s.ys[i], 540, H - 128, ss(0, .25, t - LOCK[i] - .05) * (1 - ss(EN[i] - .25, EN[i], t)))
        else:
            u = t - FIN; put(im, s.f[0], 540, 60, ss(.9, 1.4, u) * (1 - ss(4.3, 4.7, u))); put(im, s.f[1], 540, 200, ss(2.4, 2.9, u) * (1 - ss(4.3, 4.7, u))); q = ss(4.7, 5.2, u); put(im, s.f[2], 540, 20, q); put(im, s.f[3], 540, 190, q); put(im, s.f[4], 540, H - 216, ss(5.0, 5.5, u)); put(im, s.f[5], 540, H - 112, ss(5.3, 5.8, u) * .9); put(im, s.f[6], 540, H - 66, ss(5.3, 5.8, u) * .9)
        f = 1 - ss(DUR - .5, DUR, t); return np.clip(im * f, 0, 255).astype(np.uint8)
def part(a, b, out):
    s = Set(); p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', '30', '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'veryfast', '-crf', '19', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-threads', '1', out], stdin=subprocess.PIPE)
    for i in range(a, b): p.stdin.write(s.frame(i / FPS).tobytes())
    p.stdin.close(); assert p.wait() == 0
if __name__ == '__main__':
    os.makedirs('/tmp/tune/out', exist_ok=True); N = int(DUR * FPS)
    if sys.argv[1] == 'still':
        a = time.time(); s = Set(); b = time.time(); g = [s.frame(x) for x in (.3, 3.6, 5.2, ST[2] + 1.0, ST[3] + 3.5, ST[5] + 3.4, FIN + 3.4, FIN + 7)]; print('set', round(b - a, 1), 'frame', round((time.time() - b) / 8, 3), 'len', DUR); g = [cv2.resize(x, (540, 675), interpolation=cv2.INTER_AREA) for x in g]; cv2.imwrite('/tmp/tune/still.jpg', np.vstack([np.hstack(g[:4]), np.hstack(g[4:])]))
    elif sys.argv[1] == 'part': part(int(sys.argv[2]), int(sys.argv[3]), sys.argv[4])
    else:
        a = time.time(); sound('/tmp/tune/out/s.wav'); m = N // 2; ps = [subprocess.Popen([sys.executable, __file__, 'part', str(x), str(y), f'/tmp/tune/out/{k}.mp4']) for k, (x, y) in enumerate(((0, m), (m, N)))]; assert all(p.wait() == 0 for p in ps); open('/tmp/tune/out/l.txt', 'w').write("file '0.mp4'\nfile '1.mp4'\n"); subprocess.run('cd /tmp/tune/out && ffmpeg -y -loglevel error -f concat -i l.txt -i s.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart v.tmp.mp4 && mv v.tmp.mp4 v.mp4', shell=True, check=True); print('done', round(time.time() - a, 1), 's', os.path.getsize('/tmp/tune/out/v.mp4'))
