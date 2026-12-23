"""a little winter holiday for christina. 24 seconds that go round.
   python3 cabin.py still SECONDS out.png      python3 cabin.py render      -> /tmp/cabin/"""
import os, sys, math, ctypes, subprocess, time
sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__)); START = os.getcwd()
sys.path[:0] = [HERE, '/tmp/live/renderer/fire']
import numpy as np, cv2, soundfile as sf
import hearth, room as fireroom, draw
from words import show
from draw import W, H, OP, MANTEL, WIN, J7, C
from PIL import Image, ImageDraw, ImageFont

FPS, SECS = 30, 24
N = FPS * SECS
OUT, WORK = '/tmp/cabin', '/tmp/cabin/work'
CELL, GW, GH, BASE, C0, C1 = 5, 105, 60, 52, 12, 93
TAU = math.tau
wave = lambda t, times, ph=0.0: math.sin(TAU * times * t / SECS + ph)      # whole turns in 24 s, so it goes round


# ------------------------------------------------------------------ the fire
def fire_frames():
    """sim.c's noise is paced for a long reel, so it runs at that pace and the last two seconds of a longer
    stretch are faded into the first two: frame 720 runs on into frame 0"""
    os.makedirs(WORK, exist_ok=True)
    so = f'{WORK}/sim.so'
    subprocess.run(['gcc', '-O3', '-ffast-math', '-shared', '-fPIC', '-o', so, '/tmp/live/renderer/fire/sim.c', '-lm'], check=True)
    lib = ctypes.CDLL(so)
    fp = ctypes.POINTER(ctypes.c_float)
    lib.step.argtypes = [fp, fp, fp, fp, ctypes.c_int, ctypes.c_int, ctypes.c_float, ctypes.c_int]
    r = np.random.default_rng(2412)
    def noise(cells):
        a = np.tile(r.random((cells, cells)).astype(np.float32), (3, 3))
        a = cv2.resize(a, (768, 768), interpolation=cv2.INTER_CUBIC)[256:512, 256:512]
        return np.ascontiguousarray(np.clip((a - a.min()) / (a.max() - a.min()), 0, 1))
    n1, n2 = noise(32), noise(24)
    x = np.arange(GW, dtype=np.float32)
    env = sum(a * np.exp(-((x - c) / w) ** 2) for c, w, a in ((34, 8.5, 1.2), (52, 11.0, 1.45), (70, 9.0, 1.25)))
    env = np.ascontiguousarray(env * np.clip((x - 15) / 8, 0, 1) * np.clip((90 - x) / 8, 0, 1), np.float32)
    heat = np.zeros((GH, GW), np.float32)
    X = 60
    got = []
    for f in range(-600, N + X):
        lib.step(*(a.ctypes.data_as(fp) for a in (heat, n1, n2, env)), (f + 700) % 10800, 10800, 0.0, BASE)
        if f >= 0: got.append(heat.copy())
    out = got[:N]
    for i in range(X):
        k = (i + .5) / X; k = k * k * (3 - 2 * k)
        a, b = got[N + i], got[i]
        m = np.maximum(a, b)
        out[i] = a * (1 - k) + b * k + (m - (a + b) / 2) * .5 * math.sin(math.pi * k)     # so the middle of the fade isn't a weak fire
    lv = np.array([h[14:BASE].mean() for h in out])
    lv = np.real(np.fft.ifft(np.fft.fft(lv) * np.fft.fft(np.exp(-np.minimum(np.arange(N), N - np.arange(N)) ** 2 / 50) / np.exp(-np.minimum(np.arange(N), N - np.arange(N)) ** 2 / 50).sum())))
    flick = [1 + max(-.07, min(.07, (v / lv.mean() - 1) * .28)) + .014 * wave(i / FPS, 9) + .01 * wave(i / FPS, 23, 2) for i, v in enumerate(lv)]
    return out, flick


STOPS = [(0.00, '#000000', 0), (.07, '#3d0b0b', 120), (.13, '#64100c', 215), (.20, '#8f1a0d', 255), (.29, '#bc2a10', 255), (.39, '#de4414', 255), (.50, '#f56218', 255),
         (.61, '#ff861c', 255), (.73, '#ffa822', 255), (.86, '#ffc83c', 255), (.99, '#ffe16c', 255), (1.13, '#fff1bd', 255)]
PALC = np.zeros((256, 3), np.float32); PALA = np.zeros(256, np.float32)
for i in range(256):
    for th, c, a in STOPS:
        if i / 180 >= th: PALC[i] = C(c); PALA[i] = a / 255


# ------------------------------------------------------------------ friends
class Friend:
    """a whole noun at a whole scale, lit from where the fire is"""
    def __init__(s, head, body, glasses, z, side, warm, amb=(.74, .64, .62)):
        o = show.cast(head, body, glasses, z=1)
        s.m = o.a[:, :, 0] > 127
        c = (o.c // np.maximum(o.a, 1)).astype(np.float32)[:, :, ::-1]
        rim = s.m & ~np.roll(s.m, -side, 1)
        s.dark = np.clip(c * np.array(amb), 0, 255).astype(np.uint8)
        add = c * np.array((.46, .30, .17)) * warm
        add[rim] += np.array((150, 80, 20)) * warm
        s.add = np.clip(add, 0, 255).astype(np.uint8)
        s.z = z
        s.big = lambda a: np.repeat(np.repeat(a, z, 0), z, 1)

    def on(s, im, x, y, f, change=None):
        col = cv2.addWeighted(s.dark, 1, s.add, f, 0)
        if change: change(col)
        col, m = s.big(col), s.big(s.m)
        h, w = m.shape
        assert x >= 0 and y >= 0 and x + w <= W and y + h <= H
        im[y:y + h, x:x + w][m] = col[m]


def blob(im, cx, cy, rx, ry, colour, a, add=False):
    """a soft round light or shade"""
    x0, y0, x1, y1 = max(0, int(cx - rx)), max(0, int(cy - ry)), min(W, int(cx + rx) + 1), min(H, int(cy + ry) + 1)
    yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
    k = (np.clip(1 - np.sqrt(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2), 0, 1) ** 2 * a)[:, :, None]
    r = im[y0:y1, x0:x1]
    if add: r[:] = np.clip(r + k * np.array(colour, np.float32), 0, 255).astype(np.uint8)
    else: r[:] = (r * (1 - k) + k * np.array(colour, np.float32)).astype(np.uint8)


class Cabin:
    def __init__(s):
        s.heat, s.flick = fire_frames()
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
        d = ((xx - 660) / 560) ** 2 + ((yy - 960) / np.where(yy < 960, 640, 330)) ** 2
        L = np.minimum(1.25 / (1 + 1.5 * d ** 1.2), 1.0)[:, :, None]
        def lit(a, amb, warm, light):
            a = a.astype(np.float32)
            return (np.clip(a * np.array(amb), 0, 255).astype(np.uint8), np.clip(a * np.array(warm) * light, 0, 255).astype(np.uint8))
        s.bd, s.ba = lit(draw.room(), (.50, .43, .42), (.66, .45, .25), L)
        fr = draw.front()
        L2 = L * (1 - .25 * np.exp(-(((xx - 180) / 230) ** 2 + ((yy - 1150) / 190) ** 2))[:, :, None] * 0)
        s.fd, s.fa = lit(fr[:, :, :3], (.70, .61, .60), (.46, .32, .19), L2)
        al = fr[:, :, 3]
        ys, xs = np.nonzero(al)
        s.box = (slice(ys.min(), ys.max() + 1), slice(xs.min(), xs.max() + 1))
        s.al = al[s.box][:, :, None].astype(np.uint16)
        s.view = draw.view()
        ov = draw.frame_over()
        ys, xs = np.nonzero(ov[:, :, 3])
        s.obox = (slice(ys.min(), ys.max() + 1), slice(xs.min(), xs.max() + 1))
        o = ov[s.obox]
        s.oa = o[:, :, 3:].astype(np.uint16)
        s.oc = np.clip(o[:, :, :3].astype(np.float32) * (np.array((.66, .56, .55)) + np.array((.36, .25, .14)) * L[s.obox]), 0, 255).astype(np.uint16)
        # the fire's opening, rounded, and the logs in it
        ox0, oy0, ox1, oy1 = OP
        m = Image.new('L', ((ox1 - ox0) * 3, (oy1 - oy0) * 3), 0)
        w, h = m.size
        md = ImageDraw.Draw(m)
        md.ellipse((0, 0, w, (965 - oy0) * 6), fill=255); md.rectangle((0, (965 - oy0) * 3, w, h), fill=255)
        s.mask = np.array(m.resize((ox1 - ox0, oy1 - oy0), Image.LANCZOS))[:, :, None].astype(np.uint16)
        gy, gx = np.mgrid[0:GH, 0:GW].astype(np.float32)
        near = np.exp(-(((gx - 52) / 34) ** 2 + ((gy - 50) / 32) ** 2))
        bk = np.ones((GH, GW), np.float32)
        for row in range(0, GH, 6):
            bk[row] = .6
            for x in range((row // 6 % 2) * 6, GW, 12): bk[row:row + 6, x] = .6
        s.box_dark = np.array((20, 11, 11), np.float32) * bk[:, :, None]
        s.box_add = np.array((76, 28, 10), np.float32) * (bk * near)[:, :, None]
        s.logc = np.zeros((GH, GW, 3), np.float32); s.logm = np.zeros((GH, GW), bool); s.logg = np.zeros((GH, GW), np.float32)
        for x, y, w_, h_, seed in ((23, 49, 38, 7, 1), (48, 51, 36, 7, 2), (33, 44, 38, 6, 3)):
            c, mm, g = fireroom.log_cells(w_, h_, seed)
            s.logc[y:y + h_, x:x + w_][mm] = c[mm][:, ::-1]; s.logm[y:y + h_, x:x + w_] |= mm; s.logg[y:y + h_, x:x + w_][mm] = g[mm]
        # friends
        s.cake = Friend('cake', 'gold', 'red', 5, -1, .85)
        s.cat = Friend('cat', 'teal', 'black', 5, 1, .6, amb=(.84, .74, .72))
        s.owl = Friend('owl', 'purple', 'blue', 4, -1, .55, amb=(.80, .72, .72))
        cake = show.cast('cake', 'gold', 'red', z=1)
        col = (cake.c // np.maximum(cake.a, 1))[:, :, ::-1]
        opaque = cake.a[:, :, 0] > 127
        rows = np.nonzero(opaque.any(1))[0]
        top = rows.min()
        s.flames = [(y, x) for y in range(top, top + 4) for x in range(32)
                    if opaque[y, x] and col[y, x, 0] > 180 and col[y, x, 1] > 90 and col[y, x, 2] < 130]
        s.cake_top = top
        # snow, three depths
        r = np.random.default_rng(24)
        ww, wh = WIN[2] - WIN[0], WIN[3] - WIN[1]
        s.flakes = []
        for n, rad, turns, a, sway in ((150, .9, 1, .55, 3), (70, 1.7, 2, .78, 6), (26, 3.0, 3, .9, 10)):
            s.flakes.append((r.random(n) * ww, r.random(n) * (wh + 12), turns, rad, a, sway, r.random(n) * TAU, r.integers(2, 5, n)))
        # words
        t = Image.new('RGBA', (W, 300), (0, 0, 0, 0))
        d = ImageDraw.Draw(t)
        f = ImageFont.truetype(J7, 112)
        while f.getlength('happy birthday,') > 830: f = ImageFont.truetype(J7, f.size - 2)
        for i, line in enumerate(('happy birthday,', 'christina.')):
            d.text((540 + 3, 112 + i * 116 + 4), line, font=f, fill=(24, 10, 4, 190), anchor='ms')
            d.text((540, 112 + i * 116), line, font=f, fill=(255, 238, 203, 255), anchor='ms')
        g = ImageFont.truetype(J7, 24)
        a = np.array(t)
        s.title = (a[:, :, :3].astype(np.uint16), a[:, :, 3:].astype(np.uint16))
        t = Image.new('RGBA', (190, 40), (0, 0, 0, 0))
        ImageDraw.Draw(t).text((186, 28), '@officenoun', font=g, fill=(255, 238, 203, 225), anchor='rs')
        a = np.array(t)
        s.tag = (a[:, :, :3].astype(np.uint16), a[:, :, 3:].astype(np.uint16))

    def window(s, im, t):
        x0, y0, x1, y1 = WIN
        v = s.view.copy()
        h = y1 - y0
        for x, y, turns, rad, a, sway, ph, times in s.flakes:
            lay = v.copy()
            yy = (y + t / SECS * turns * (h + 12)) % (h + 12) - 6
            xx = x + sway * np.sin(TAU * times * t / SECS + ph)
            for px, py in zip(xx, yy):
                cv2.circle(lay, (int(px * 16), int(py * 16)), int(rad * 16), (240, 246, 255), -1, cv2.LINE_AA, 4)
            v = cv2.addWeighted(lay, a, v, 1 - a, 0)
        im[y0:y1, x0:x1] = v
        r = im[s.obox]
        r[:] = ((r * (255 - s.oa) + s.oc * s.oa + 127) // 255).astype(np.uint8)

    def fire(s, im, n, f):
        heat = s.heat[n]
        t = n / FPS
        a = PALA[np.clip(heat * 180, 0, 255).astype(np.uint8)][:, :, None]; c = PALC[np.clip(heat * 180, 0, 255).astype(np.uint8)]
        box = s.box_dark + s.box_add * f
        box += (c - box) * a
        glow = np.clip(s.logg * (.8 + .14 * wave(t, 5) + .06 * wave(t, 13, 1)) * f, 0, 1)[:, :, None]
        log = s.logc * (.85 + .5 * f)
        log += (np.array((252, 108, 24), np.float32) - log) * glow
        log += (np.array((255, 215, 90), np.float32) - log) * np.clip((glow - .7) * 2.5, 0, 1)
        box[s.logm] = log[s.logm]
        rows = np.arange(GH)[:, None]
        front = a * (np.clip((heat - .30) * 2.2, 0, 1) * np.clip((rows - 30) / 10, 0, 1) * np.clip((48 - rows) / 7, 0, 1) * .5)[:, :, None]
        box += (c - box) * front
        box = np.clip(box[:, C0:C1], 0, 255).astype(np.uint8)
        big = np.repeat(np.repeat(box, CELL, 0), CELL, 1)
        ox0, oy0, ox1, oy1 = OP
        big = big[:oy1 - oy0, :ox1 - ox0]
        r = im[oy0:oy1, ox0:ox1]
        r[:] = ((r * (255 - s.mask) + big * s.mask + 127) // 255).astype(np.uint8)

    def candles(s, im, t):
        for i, (x, h) in enumerate(((410, 62), (436, 88), (463, 48))):
            y = MANTEL - h - 8
            lean = 1.6 * wave(t, 17 + i * 4, i * 2) + .9 * wave(t, 41 + i, i)
            tall = 1 + .09 * wave(t, 29 + i * 3, i * 1.7)
            blob(im, x, y - 8, 56, 60, (255, 170, 70), .30 * tall, add=True)
            for w_, ht, col in ((8, 26, (255, 150, 40)), (5, 18, (255, 214, 100)), (2.6, 9, (255, 248, 215))):
                pts = [(x + lean, y - ht * tall), (x + w_ * .8 + lean * .4, y - ht * .42), (x + w_ * .7, y - 1), (x, y + 2), (x - w_ * .7, y - 1), (x - w_ * .8 + lean * .4, y - ht * .42)]
                cv2.fillConvexPoly(im, np.int32([(px * 16, py * 16) for px, py in pts]), col, cv2.LINE_AA, 4)

    def steam(s, im, x, y, t, rise, seed):
        for i in range(6):
            u = (t / 4.0 + i / 6 + seed) % 1
            for j in range(3):
                v = u + j * .025
                if v > 1: continue
                blob(im, x + 9 * math.sin(v * 6.5 + i * 2.1) * v, y - v * rise, 7 + 9 * v, 9 + 9 * v, (250, 238, 222), .30 * math.sin(math.pi * v))

    def frame(s, n):
        t = n / FPS
        f = s.flick[n]
        im = cv2.addWeighted(s.bd, 1, s.ba, f, 0)
        s.window(im, t)
        s.fire(im, n, f)
        blob(im, 660, 1066, 330, 46, (255, 140, 40), .20 * f, add=True)
        front = cv2.addWeighted(s.fd[s.box], 1, s.fa[s.box], f, 0)
        r = im[s.box]
        r[:] = ((r * (255 - s.al) + front * s.al + 127) // 255).astype(np.uint8)
        s.candles(im, t)
        s.steam(im, 766, MANTEL - 62, t, 92, 0)
        s.steam(im, 28, 964, t, 64, .4)
        # up on the beam
        bob = lambda times, ph, z: z if wave(t, times, ph) > .6 else 0
        s.owl.on(im, 912, 298 - 128 + bob(5, .5, 2), f)
        # by the fire, with its candles
        def flicker(col):
            for k, (y, x) in enumerate(s.flames):
                v = 1 + .16 * wave(t, 31 + (x % 5) * 6, x * 1.3) + .06 * wave(t, 67, x)
                col[y, x] = np.clip(np.array((255, 196, 70)) * v + (0, 10, 0), 0, 255)
        cy = 1190 - 160 + bob(8, 2.0, 3)
        blob(im, 984, 1192, 76, 13, (30, 14, 8), .6)
        blob(im, 984, cy + s.cake_top * 5 + 8, 66, 54, (255, 180, 80), .17 * (1 + .1 * wave(t, 37)), add=True)
        s.cake.on(im, 904, cy, f, flicker)
        # asleep on the rug
        blob(im, 740, 1296, 80, 14, (40, 18, 10), .55)
        s.cat.on(im, 660, 1140 + bob(6, 4.0, 2), f)
        for start in (4.0, 15.0):
            for i in range(3):
                u = (t - start - i * .7) / 3.0
                if 0 < u < 1:
                    x, y, sz = 800 + 26 * u + 4 * math.sin(u * 7), 1168 - 62 * u, 6 + 5 * u
                    lay = im.copy()
                    pts = np.int32([(x - sz, y - sz), (x + sz, y - sz), (x - sz, y + sz), (x + sz, y + sz)])
                    cv2.polylines(lay, [pts], False, (255, 238, 203), 3, cv2.LINE_AA)
                    k = math.sin(math.pi * u) * .9
                    cv2.addWeighted(lay, k, im, 1 - k, 0, dst=im)
        for (col, a), x, y in ((s.title, 0, 24), (s.tag, W - 212, H - 50)):
            h, w = a.shape[:2]
            r = im[y:y + h, x:x + w]
            r[:] = ((r * (255 - a) + col * a + 127) // 255).astype(np.uint8)
        return im


# ------------------------------------------------------------------ the sound
TUNE = [(74, .75), (74, .25), (76, 1), (74, 1), (79, 1), (78, 2), (74, .75), (74, .25), (76, 1), (74, 1), (81, 1), (79, 2), (74, .75), (74, .25),
        (86, 1), (83, 1), (79, 1), (78, 1), (76, 1), (84, .75), (84, .25), (83, 1), (79, 1), (81, 1), (79, 3)]
CHORDS = [(1, (55, 59, 62)), (4, (50, 57, 66)), (7, (50, 57, 60)), (10, (55, 59, 62)), (13, (55, 62, 71)), (16, (48, 55, 64)), (19, (55, 59, 62)), (21, (50, 57, 66)), (22, (43, 55, 59, 62))]


def sound():
    sr = hearth.SR
    n = SECS * sr
    bed = hearth.fire_bed(SECS)
    rng = np.random.default_rng(12)
    wind = hearth.Bus(n)
    for ch in (0, 1):
        gust = hearth.slow(n, rng, 6, .25, 1.0)
        wind.a[:, ch] += hearth.shaped(n, rng, 180, 520, tilt=.4) * gust * .0042 + hearth.shaped(n, rng, 500, 1100) * gust ** 3 * .0014
    mus = hearth.Bus(n)
    beat, at = .60, 0.0
    start = 2.0
    for i, (m, d) in enumerate(TUNE):
        t = start + at * beat + (0 if i < 20 else (i - 19) * .10)             # slowing at the end
        mus.put(t + rng.normal(0, .006), hearth.box(m, .92 if d < 1 else 1.0), .052, .08)
        at += d
    for b, notes in CHORDS:
        t = start + b * beat + (.45 if b >= 21 else 0)
        for k, m in enumerate(notes): mus.put(t + k * .028, hearth.felt(m, .8), .020, -.2 + .12 * k)
    y = bed * 1.05 + wind.a + hearth.reverb(mus.a, .38)
    g = 2.3
    for _ in range(3):
        z = y * g
        hard = np.abs(z) > .55
        z[hard] = np.sign(z[hard]) * (.55 + .27 * np.tanh((np.abs(z[hard]) - .55) / .27))
        sf.write(f'{WORK}/sound.wav', z, sr, subtype='PCM_16')
        e = subprocess.run(['ffmpeg', '-hide_banner', '-i', f'{WORK}/sound.wav', '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
        lufs = float(e.rsplit('Integrated loudness:', 1)[1].split('I:')[1].split('LUFS')[0])
        if abs(lufs + 20) < .3: break
        g *= 10 ** ((-20 - lufs) / 20)
    return lufs


def main():
    os.makedirs(WORK, exist_ok=True)
    cv2.setNumThreads(1)
    c = Cabin()
    if sys.argv[1] == 'still':
        t, out = float(sys.argv[2]), os.path.join(START, sys.argv[3])
        Image.fromarray(c.frame(int(t * FPS) % N)).save(out)
        return
    t0 = time.time()
    print('loudness', sound())
    tmp = f'{OUT}/christina.tmp.mp4'
    p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', f'{WORK}/sound.wav',
                          '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'medium', '-crf', '21', '-maxrate', '3600k', '-bufsize', '7M',
                          '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '160k', '-t', str(SECS), '-movflags', '+faststart', tmp], stdin=subprocess.PIPE)
    try:
        for n in range(N): p.stdin.write(c.frame(n).data)
        p.stdin.close()
        assert p.wait() == 0
    finally:
        if p.poll() is None: p.kill(); p.wait()
    os.rename(tmp, f'{OUT}/christina.mp4')
    Image.fromarray(c.frame(int(1.0 * FPS))).save(f'{OUT}/cover.png')
    print(f'done in {time.time() - t0:.0f}s', os.path.getsize(f'{OUT}/christina.mp4') / 1e6, 'MB')


if __name__ == '__main__': main()
