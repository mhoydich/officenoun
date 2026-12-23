"""the fire's on.
   python3 fire.py still SECONDS out.png --papers papers.json
   python3 fire.py reel K --papers papers.json          -> /tmp/fire/reel{K}/v.mp4 and sound.wav
   python3 fire.py clip out.mp4 --papers papers.json --n 2"""
import os, sys, math, time, ctypes, argparse, subprocess
HERE = os.path.dirname(os.path.abspath(__file__))
START = os.getcwd()                                     # fifteen/show.py changes directory when it's imported
sys.dont_write_bytecode = True
sys.path.insert(0, HERE)
import numpy as np, cv2, soundfile as sf
import words, room, hearth
from words import show
from room import W, H, OX, OY, GW, GH, CELL, OW, OH, STRIP, MANTEL, WIN, BULBS

FPS, DUR, SLOT, FIRSTAT, PER = 30, 360, 36.0, 10.0, 10
BUILD, BASE = '/tmp/fire/build', 52                     # BASE: the grid row the fire stands on
ease = lambda k: k * k * (3 - 2 * k)
clip01 = lambda v: max(0.0, min(1.0, v))
seg = lambda t, a, b: ease(clip01((t - a) / (b - a)))


# ------------------------------------------------------------------ who's on when
class Sheet:
    def __init__(s, paper, t0, voice, fast):
        s.p, s.t0 = paper, t0
        s.wi = 1.7 if fast else 2.8                                     # walking in
        s.v = voice                                                      # samples, or None for a still
        dur = len(voice) / 48000 if voice is not None else 3.6
        s.v0 = s.wi + (.05 if fast else .3)
        s.toss = min(17.0, max(s.v0 + dur + (.5 if fast else 1.0), 5.2 if fast else 9.4))
        s.land = s.toss + 1.25
        s.end = s.land + (4.6 if fast else 5.6)


def schedule(papers, k, voice):
    out = []
    for i, p in enumerate(papers[PER * k:PER * k + PER]):
        out.append(Sheet(p, FIRSTAT + SLOT * i, voice.say(p['name'], p['text']) if voice else None, False))
    return out


LOG_AT = 179.0                                          # somebody gets up with a log (a gap between two sheets)


# ------------------------------------------------------------------ the fire itself
class Fire:
    """period: frames after which all the noise repeats, so the state at 0 and at the end is one state"""
    def __init__(s, period, flare):
        so = f'{BUILD}/sim.so'
        if not os.path.exists(so) or os.path.getmtime(so) < os.path.getmtime(f'{HERE}/sim.c'):
            os.makedirs(BUILD, exist_ok=True)
            subprocess.run(['gcc', '-O3', '-ffast-math', '-shared', '-fPIC', '-o', so, f'{HERE}/sim.c', '-lm'], check=True)
        s.lib = ctypes.CDLL(so)
        fp = ctypes.POINTER(ctypes.c_float)
        s.lib.step.argtypes = [fp, fp, fp, fp, ctypes.c_int, ctypes.c_int, ctypes.c_float, ctypes.c_int]
        r = np.random.default_rng(2412)
        def noise(cells):
            a = r.random((cells, cells)).astype(np.float32)
            a = np.tile(a, (3, 3))
            a = cv2.resize(a, (768, 768), interpolation=cv2.INTER_CUBIC)[256:512, 256:512]
            return np.ascontiguousarray(np.clip((a - a.min()) / (a.max() - a.min()), 0, 1))
        s.n1, s.n2 = noise(32), noise(24)
        x = np.arange(GW, dtype=np.float32)
        env = sum(a * np.exp(-((x - c) / w) ** 2) for c, w, a in ((32, 8.5, 1.12), (52, 11.0, 1.35), (72, 9.0, 1.18)))
        s.env = np.ascontiguousarray(env * np.clip((x - 13) / 8, 0, 1) * np.clip((92 - x) / 8, 0, 1), np.float32)
        s.heat = np.zeros((GH, GW), np.float32)
        s.period, s.flare, s.f, s.m = period, flare, -600, None
        
        while s.f < 0: s.tick()

    def tick(s):
        fp = ctypes.POINTER(ctypes.c_float)
        fl = float(s.flare[s.f]) if 0 <= s.f < len(s.flare) else 0.0
        s.lib.step(*(a.ctypes.data_as(fp) for a in (s.heat, s.n1, s.n2, s.env)), s.f % s.period, s.period, fl, BASE)
        m = float(s.heat[14:BASE].mean())
        s.m = m if s.m is None else s.m + .22 * (m - s.m)
        s.f += 1

    def at(s, n):
        while s.f <= n: s.tick()
        fl = float(s.flare[n]) if n < len(s.flare) else 0.0
        ph = 2 * math.pi * n / s.period
        breathe = .025 * math.sin(ph * 57) + .018 * math.sin(ph * 131 + 2)
        flick = 1 + max(-.09, min(.09, (s.m / .15 - 1) * .35)) + breathe + .38 * fl
        return s.heat, flick


STOPS = [(0.00, '#000000', 0), (.07, '#3d0b0b', 120), (.13, '#64100c', 215), (.20, '#8f1a0d', 255), (.29, '#bc2a10', 255), (.39, '#de4414', 255), (.50, '#f56218', 255),
         (.61, '#ff861c', 255), (.73, '#ffa822', 255), (.86, '#ffc83c', 255), (.99, '#ffe16c', 255), (1.13, '#fff1bd', 255)]
PALC = np.zeros((256, 3), np.float32); PALA = np.zeros(256, np.float32)
for i in range(256):
    h = i / 180
    for th, c, a in STOPS:
        if h >= th: PALC[i] = room.rgb(c)[::-1]; PALA[i] = a / 255


# ------------------------------------------------------------------ sprites
def noun(parts, z=5):
    """a whole noun as 32x32 cells: (bgr float, mask). z only says how big it will be drawn"""
    o = show.cast(*parts, z=1)
    a = o.a[:, :, 0]
    c = (o.c // np.maximum(o.a, 1)).astype(np.float32)
    return c, a > 127


class Lit:
    """a noun in the dark, and what the fire adds to it. side: which way the fire is, -1 left, 1 right"""
    def __init__(s, parts, side, level, z=5, amb=(.62, .50, .50)):
        c, m = noun(parts)
        s.z, s.m32 = z, m
        rim = m & ~np.roll(m, -side, 1)
        dark = c * np.array(amb, np.float32)
        add = c * np.array((.20, .36, .52), np.float32) * level
        add[rim] += np.array((20, 95, 190), np.float32) * level
        big = lambda a: np.repeat(np.repeat(a, z, 0), z, 1)
        s.dark = big(np.clip(dark, 0, 255).astype(np.uint8))
        s.add = big(np.clip(add, 0, 255).astype(np.uint8))
        s.mask = big(m.astype(np.uint8) * 255)
        s.first = int(np.argmax(m.any(1)))              # the top of its head, in cells

    def on(s, im, x, y, f):
        x, y = int(x), int(y)
        h, w = s.mask.shape
        x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + w), min(H, y + h)
        if x1 <= x0 or y1 <= y0: return
        a, b = slice(y0 - y, y1 - y), slice(x0 - x, x1 - x)
        col = cv2.addWeighted(s.dark[a, b], 1, s.add[a, b], f, 0)
        cv2.copyTo(col, s.mask[a, b], im[y0:y1, x0:x1])


def over(im, bgra, x, y, alpha=1.0, gain=None):
    x, y = int(x), int(y)
    h, w = bgra.shape[:2]
    x0, y0, x1, y1 = max(0, x), max(0, y), min(im.shape[1], x + w), min(im.shape[0], y + h)
    if x1 <= x0 or y1 <= y0 or alpha <= 0: return
    p = bgra[y0 - y:y1 - y, x0 - x:x1 - x]
    a = p[:, :, 3:].astype(np.uint16)
    if alpha < 1: a = a * int(alpha * 256) >> 8
    c = p[:, :, :3]
    if gain is not None: c = cv2.multiply(c, gain + (0,))
    r = im[y0:y1, x0:x1]
    r[:] = ((r * (255 - a) + c * a + 127) // 255).astype(np.uint8)


class Burning:
    """a sheet on the fire: it curls, browns from the edges and goes. p runs from 0 to 1"""
    def __init__(s, paper):
        s.a = cv2.resize(paper, (216, 149), interpolation=cv2.INTER_AREA)
        h, w = s.a.shape[:2]
        r = np.random.default_rng(int(paper[::7, ::7].sum()) % (2 ** 31))
        y, x = np.mgrid[0:h, 0:w].astype(np.float32)
        edge = np.minimum(np.minimum(x, w - 1 - x), np.minimum(y * 1.2, (h - 1 - y) * .7)) / 62
        n = cv2.resize(r.random((9, 13)).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC)
        n2 = cv2.resize(r.random((30, 43)).astype(np.float32), (w, h), interpolation=cv2.INTER_LINEAR)
        s.t = np.clip(edge, 0, 1) * .66 + n * .26 + n2 * .14
        s.x, s.y = x, y

    def at(s, p):
        h, w = s.t.shape
        th = p * 1.12 - .08
        im = s.a.astype(np.float32)
        brown = np.clip(1 - (s.t - th) / .30, 0, 1) * clip01(p * 5)
        im[:, :, :3] += (np.array((30, 62, 112), np.float32) - im[:, :, :3]) * np.clip(brown * 1.25, 0, 1)[:, :, None]
        char = np.clip(1 - (s.t - th) / .11, 0, 1) * clip01(p * 5)
        im[:, :, :3] += (np.array((10, 14, 30), np.float32) - im[:, :, :3]) * char[:, :, None]
        ember = (s.t > th) & (s.t < th + .040) & (p > .06)
        im[ember] = (40, 150, 255, 255)
        im[(s.t > th) & (s.t < th + .016) & (p > .06)] = (130, 230, 255, 255)
        im[s.t <= th] = 0
        out = np.clip(im, 0, 255).astype(np.uint8)
        curl = ease(clip01(p * 1.5))
        u = (s.x - w / 2) / (w / 2); v = s.y / h
        mx = w / 2 + (s.x - w / 2) * (1 + .34 * curl * (1 - v) ** 1.5 + .12 * curl * v ** 2)
        my = s.y - curl * (30 * np.abs(u) ** 2.4 * (1 - v) - 16 * (1 - u * u) * (1 - v)) - curl * 14 * np.abs(u) ** 3 * v + curl * 5 * np.sin(u * 5.5) * (1 - v)
        return cv2.remap(out, mx.astype(np.float32), my.astype(np.float32), cv2.INTER_LINEAR, borderValue=0)


# ------------------------------------------------------------------ the whole picture
class Show:
    def __init__(s, sheets, seconds, log_at=None):
        s.sheets, s.seconds, s.log_at = sheets, seconds, log_at
        s.N = int(round(seconds * FPS))
        flare = np.zeros(s.N, np.float32)
        def bump(at, size, tau, length):
            for n in range(int(at * FPS), min(s.N, int((at + length) * FPS))):
                u = n / FPS - at
                flare[n] = max(flare[n], size * min(1, u / .28) * math.exp(-max(0, u - .28) / tau) * clip01((length - u) / 1.0))
        for q in sheets: bump(q.t0 + q.land + .9, .9, 1.1, 4.0)
        if log_at is not None: bump(log_at + .9, .42, 1.6, 5.0)
        s.fire = Fire(s.N, flare)
        base = room.build()
        L = room.light()[:, :, None]
        s.dark = np.clip(base * np.array((.40, .30, .28), np.float32), 0, 255).astype(np.uint8)
        s.add = np.clip(base * np.array((.22, .44, .70), np.float32) * L, 0, 255).astype(np.uint8)
        x0, y0, x1, y1 = WIN
        v = room.view()
        s.dark[y0:y1, x0:x1] = v; s.add[y0:y1, x0:x1] = 0
        s.strip = room.strip()
        s.tray = room.tray()
        # the firebox, in the fire's own squares
        yy, xx = np.mgrid[0:GH, 0:GW].astype(np.float32)
        near = np.exp(-(((xx - 52) / 40) ** 2 + ((yy - 50) / 34) ** 2))
        bk = np.zeros((GH, GW), np.float32) + 1
        for row in range(0, GH, 6):
            bk[row] = .55
            for x in range((row // 6 % 2) * 6, GW, 12): bk[row:row + 6, x] = .55
        s.box_dark = np.clip(np.array((10, 9, 16), np.float32) * bk[:, :, None], 0, 255)
        s.box_add = np.array((10, 24, 66), np.float32) * (bk * near)[:, :, None]
        s.box_dark[:, :5] *= .6; s.box_dark[:, -5:] *= .6; s.box_add[:, :5] *= .45; s.box_add[:, -5:] *= .45
        # the logs that are always there
        s.logc = np.zeros((GH, GW, 3), np.float32); s.logm = np.zeros((GH, GW), bool); s.logg = np.zeros((GH, GW), np.float32); s.logp = np.zeros((GH, GW), np.float32)
        r = np.random.default_rng(5)
        for x, y, w, h, seed in ((20, 49, 40, 8, 1), (47, 51, 39, 8, 2), (31, 43, 40, 7, 3)):
            c, m, g = room.log_cells(w, h, seed)
            s.logc[y:y + h, x:x + w][m] = c[m]; s.logm[y:y + h, x:x + w] |= m; s.logg[y:y + h, x:x + w][m] = g[m]
            s.logp[y:y + h, x:x + w][m] = r.random() * 6.3 + (np.nonzero(m)[1] * .4)
        c, m, g = room.log_cells(34, 6, 9)
        col = c.astype(np.float32); col += (np.array((30, 120, 250), np.float32) - col) * np.clip(g * .8, 0, 1)[:, :, None]
        a = np.dstack([col.astype(np.uint8), m.astype(np.uint8) * 255])
        s.logimg = np.repeat(np.repeat(a, CELL, 0), CELL, 1)
        # people
        s.sill = Lit(('fir', 'teal', 'black'), -1 if False else 1, .35, amb=(.74, .62, .60))
        s.back = [Lit(('cat', 'gold', 'red'), -1, .50), Lit(('duck', 'purple', 'blue'), -1, .36)]
        s.front = [Lit(('frog', 'red', 'black'), -1, .66), Lit(('bonsai', 'computerblue', 'red'), -1, .46)]
        s.who = {}
        # the sparks, the same every time round
        n = int(seconds * 3.2)
        r = np.random.default_rng(77)
        s.sp = dict(t0=r.random(n) * seconds, x=np.clip(640 + r.normal(0, 70, n), 484, 796), y=520 - r.random(n) * 70, life=1.1 + r.random(n) ** 2 * 3.2,
                    vy=40 + r.random(n) * 85, vx=r.normal(0, 11, n), ph=r.random(n) * 6.3, amp=4 + r.random(n) * 15, big=r.random(n) < .22)
        s.glow = {}
        g = np.zeros((28, 28), np.float32)
        yy, xx = np.mgrid[0:28, 0:28]
        g = np.exp(-((xx - 13.5) ** 2 + (yy - 13.5) ** 2) / 46)
        for hexc in set(b[2] for b in BULBS):
            c = np.array(room.rgb(hexc)[::-1], np.float32)
            s.glow[hexc] = (g[:, :, None] * c * .55).astype(np.uint8)
        f = show.text("that's gone.", 34, '#ffeecb', w=5, sp=0, shadow='#2a1010')
        s.gone = np.dstack([(f.c // np.maximum(f.a, 1)).astype(np.uint8), f.a.astype(np.uint8)]); s.gone_at = (640 - f.wd // 2 - 8, 148 - f.up)
        z = show.text('z', 26, '#ffeecb', w=7, sp=0)
        s.zed = np.dstack([(z.c // np.maximum(z.a, 1)).astype(np.uint8), z.a.astype(np.uint8)])

    # ---- pieces
    def paper(s, q):
        if not hasattr(q, 'img'):
            q.img = words.sheet(q.p['name'], q.p['text'])
            q.burn = Burning(q.img)
            q.lit = Lit(q.p['noun'], 1, .72)
        return q.img

    def firebox(s, im, heat, f, t):
        """the fire, the logs in it, scaled up by whole squares. returns the flames that lick over the front"""
        idx = np.clip(heat * 180, 0, 255).astype(np.uint8)
        a = PALA[idx][:, :, None]; c = PALC[idx]
        box = s.box_dark + s.box_add * f
        box += (c - box) * a
        ph = 2 * math.pi * t / s.seconds
        glow = np.clip(s.logg * (.78 + .26 * np.sin(ph * 80 + s.logp * .3) + .08 * np.sin(ph * 217 + s.logp * 3)) * min(1.25, f), 0, 1)[:, :, None]
        log = s.logc * (.8 + .5 * f)
        log += (np.array((24, 108, 252), np.float32) - log) * glow
        hot = np.clip((glow - .7) * 2.5, 0, 1)
        log += (np.array((90, 215, 255), np.float32) - log) * hot
        box[s.logm] = log[s.logm]
        front = a * (np.clip((heat - .30) * 2.2, 0, 1) * np.clip((np.arange(GH)[:, None] - 30) / 10, 0, 1) * np.clip((48 - np.arange(GH)[:, None]) / 7, 0, 1) * .5)[:, :, None]
        box += (c - box) * front
        big = np.repeat(np.repeat(np.clip(box, 0, 255).astype(np.uint8), CELL, 0), CELL, 1)
        im[OY:OY + OH, OX:OX + OW] = big
        return c, a

    def licks(s, im, c, a, heat):
        """front flames again, over whatever's burning"""
        al = a[:, :, 0] * np.clip((heat - .34) * 1.8, 0, 1) * np.clip((np.arange(GH)[:, None] - 34) / 12, 0, 1) * .55
        al = np.repeat(np.repeat((al * 255).astype(np.uint16), CELL, 0), CELL, 1)[:, :, None]
        col = np.repeat(np.repeat(c.astype(np.uint16), CELL, 0), CELL, 1)
        r = im[OY:OY + OH, OX:OX + OW]
        r[:] = ((r * (255 - al) + col * al + 127) // 255).astype(np.uint8)

    def sparks(s, im, t):
        p = s.sp
        age = (t - p['t0']) % s.seconds
        on = np.nonzero(age < p['life'])[0]
        for i in on:
            a = age[i]; u = a / p['life'][i]
            x = p['x'][i] + p['vx'][i] * a + p['amp'][i] * u * math.sin(p['ph'][i] + a * 2.3)
            y = p['y'][i] - p['vy'][i] * a * (1 - .2 * u)
            if y < MANTEL + 24 or not 436 < x < 842: continue
            if math.sin(a * 17 + p['ph'][i]) < -.8: continue
            c = (150, 236, 255) if u < .25 else (50, 180, 255) if u < .55 else (20, 108, 240) if u < .8 else (16, 50, 170)
            z = 8 if p['big'][i] and u < .5 else 4
            x, y = int(x) // 4 * 4, int(y) // 4 * 4
            im[y:y + z, x:x + 4] = c

    def burst(s, im, q, u):
        """the last bits, going up the chimney"""
        r = np.random.default_rng(int(q.t0 * 10) + 1)
        n = 90
        d = r.random(n) ** 1.5 * 2.4; x0 = 640 + r.normal(0, 42, n); vy = 55 + r.random(n) * 150; vx = r.normal(0, 26, n); ph = r.random(n) * 6.3; kind = r.random(n)
        for i in range(n):
            a = u - d[i]
            if a <= 0: continue
            x = x0[i] + vx[i] * a * .6 + 14 * math.sin(ph[i] + a * 3.1) * min(1, a)
            x = x + (640 - x) * min(.6, a * .25)
            y = 548 - vy[i] * a - 24 * a * a
            if y < OY + 2 or a > 2.6 or not OX + 6 < x < OX + OW - 10: continue
            x, y = int(x) // 4 * 4, int(y) // 4 * 4
            if kind[i] < .2:                              # a flake of ash, still glowing on one edge
                im[y:y + 8, x:x + 8] = (24, 32, 52); im[y + 4:y + 8, x:x + 4] = (30, 130, 255)
            else:
                z = 8 if kind[i] > .85 else 4
                im[y:y + z, x:x + 4] = (170, 240, 255) if a < .5 else (50, 185, 255) if a < 1.3 else (20, 96, 230)

    def window(s, im, t):
        x0, y0, x1, y1 = WIN
        for k, (at, way, hy) in enumerate(((31, 1, 22), (148, -1, 40), (262, 1, 30), (322, -1, 16))):
            u = (t - at) / 17.0
            if not 0 <= u <= 1 or at >= s.seconds: continue
            x = x0 - 24 + (x1 - x0 + 48) * (u if way > 0 else 1 - u)
            y = y0 + hy - 12 * u
            for dx, dy, c, z in ((0, 0, (225, 230, 235), 4), (-9 * way, 2, (70, 80, 240), 3), (7 * way, 0, (90, 230, 160), 2), (-17 * way, 4, (110, 80, 70), 2), (-26 * way, 6, (90, 62, 52), 2)):
                px, py = int(x + dx), int(y + dy)
                if x0 <= px < x1 - z: im[py:py + z, px:px + z] = c
        room.mullions(im)
        room.sill(im)

    def lights(s, im, t):
        ph = 2 * math.pi * t / s.seconds
        for i, (x, y, hexc) in enumerate(BULBS):
            lv = .62 + .38 * math.sin(ph * (36, 30, 40, 45, 32)[i % 5] + i * 2.1)
            g = s.glow[hexc]
            x0, y0 = x - 14, y - 10
            ax0, ay0, ax1, ay1 = max(0, x0), max(0, y0), min(W, x0 + 28), min(H, y0 + 28)
            r = im[ay0:ay1, ax0:ax1]
            r[:] = cv2.addWeighted(r, 1, g[ay0 - y0:ay1 - y0, ax0 - x0:ax1 - x0], lv, 0)
            c = np.array(room.rgb(hexc)[::-1], np.float32)
            core = tuple(int(v) for v in np.clip(c * (.55 + .5 * lv), 0, 255))
            cv2.rectangle(im, (x - 2, y - 5), (x + 2, y - 2), (50, 40, 36), -1)
            cv2.ellipse(im, (x, y + 4), (5, 7), 0, 0, 360, core, -1, cv2.LINE_AA)

    def steam(s, im, t):
        for i in range(7):
            u = ((t / 4.5) + i / 7) % 1
            x = 469 + 7 * math.sin(u * 5 + i * 2) * u
            y = MANTEL - 46 - u * 62
            a = .34 * math.sin(math.pi * u)
            x, y = int(x) // 4 * 4, int(y) // 4 * 4
            z = 8 if u > .45 else 4
            r = im[y:y + z, x:x + z]
            r[:] = (r * (1 - a) + 235 * a).astype(np.uint8)

    def people(s, im, t, f):
        bob = lambda period, phase: 3 if math.sin(2 * math.pi * t / period + phase) > .45 else 0
        T = s.seconds
        s.sill.on(im, 182, WIN[3] - 160 + bob(T / 78, 1.0), f)
        s.back[0].on(im, 956, 340 + bob(T / 90, 0), f)
        nod, asleep = 0, False                                            # the duck drops off, and wakes with a start
        for a, b in ((52, 128), (236, 318)):
            if a - 6 <= t < b and b < T:
                nod = 5 if t >= a else (5 if int((t - a + 6) * 1.1) % 2 else 0)
                asleep = t >= a
                if not asleep and (t - a + 6) < 1.5: nod = 0
                start = a
            if b <= t < b + .5 and b < T: nod = -8
        s.back[1].on(im, 1112, 340 + (nod if asleep or nod else bob(T / 66, 2.5)), f)
        if asleep:
            for i in range(3):
                u = ((t - start) / 4.2 + i / 3) % 1
                if (t - start) < i * 1.4: continue
                over(im, s.zed, 1208 + u * 30 + 4 * math.sin(u * 7), 352 - u * 70, alpha=math.sin(math.pi * u) * .85)
        s.front[1].on(im, 1112, 508 + bob(T / 72, 4.0), f)
        # the one who sees to the fire
        x, y, held = 952, 508 + bob(T / 84, 5.5), False
        if s.log_at is not None:
            u = t - s.log_at
            if -3.2 <= u < 5.4:
                go = seg(u, -2.6, -.2) - seg(u, 2.4, 4.8)
                x = 952 - 96 * go
                walking = -2.6 < u < -.2 or 2.4 < u < 4.8
                y = 508 - (6 if walking and int(u * 5) % 2 else 0)
                held = -3.2 <= u < 0
        s.front[0].on(im, x, y, f)
        if held:
            u = t - s.log_at
            over(im, s.logimg, x - 82, 608 - 10 * seg(u, -.7, 0), alpha=seg(u, -3.2, -2.6), gain=(.8, .85, .95))

    def newlog(s, im, t):
        """in the air, then on the pile, then burnt away well before the reel is over"""
        if s.log_at is None: return
        u = t - s.log_at
        h, w = s.logimg.shape[:2]
        if 0 <= u < .9:
            k = u / .9
            x = 774 + (572 - 774) * k; y = 598 + (532 - 598) * k - 90 * 4 * k * (1 - k)
            over(im, s.logimg, x, y)
        elif .9 <= u < 75:
            over(im, s.logimg, 572, 532 + min(14, (u - .9) * .3), alpha=1 - seg(u, 40, 75))

    def frame(s, n):
        t = n / FPS
        heat, f = s.fire.at(n)
        im = cv2.addWeighted(s.dark, 1, s.add, f, 0)
        s.window(im, t)
        s.lights(im, t)
        s.steam(im, t)
        c, a = s.firebox(im, heat, f, t)
        s.newlog(im, t)
        flying, gone, burning = None, 0.0, None
        for q in s.sheets:
            u = t - q.t0
            if not 0 <= u < q.end: continue
            s.paper(q)
            cur = q
            if q.land <= u < q.land + 3.0:
                p = seg(u, q.land + .15, q.land + 2.9)
                p = clip01((u - q.land - .25) / 2.6) ** 1.15
                sheet = q.burn.at(p)
                over(im, sheet, 640 - 108, 446 + 26 * p, gain=(.90, .96, 1.0))
                s.licks(im, c, a, heat)
            if u >= q.land + .6: s.burst(im, q, u - q.land - .6)
            gone = max(gone, min(seg(u, q.land + 3.1, q.land + 3.8), 1 - seg(u, q.end - .8, q.end)))
        over(im, s.tray, 640 - 172, 540, gain=tuple(min(1.1, k * f) for k in (.78, .84, .92)))
        s.sparks(im, t)
        s.people(im, t, f)
        for q in s.sheets:                                                # whoever is carrying, and what
            u = t - q.t0
            if not 0 <= u < q.end: continue
            img = s.paper(q)
            back = q.toss + 1.7
            if u < back + 2.6:
                x = -190 + 330 * (ease(clip01(u / q.wi)) * .6 + clip01(u / q.wi) * .4) if u < back else 140 - 330 * seg(u, back, back + 2.6)
                walking = u < q.wi or u > back
                hop = 6 if walking and int(u * 5.5) % 2 else 0
                y = 508 - hop
                q.lit.on(im, x, y, f)
                hx, hy = x + 80 - 210, y + q.lit.first * 5 - 290 - 4
            if u < q.toss:
                over(im, img, hx, hy, gain=(min(1.0, .93 + .06 * f),) + (min(1.0, .95 + .05 * f),) * 2)
            elif u < q.land:
                k = (u - q.toss) / (q.land - q.toss)
                sx, sy = 10 + 210, 508 + q.lit.first * 5 - 294 + 145            # where its middle was
                e = k * k * (1.6 - .6 * k)
                cx = sx + (640 - sx) * e
                cy = sy + (520 - sy) * e - 120 * math.sin(math.pi * k) * (1 - .3 * k)
                sc = 1 + (216 / 420 - 1) * ease(k)
                M = cv2.getRotationMatrix2D((210, 145), -7 * math.sin(math.pi * k), sc)
                M[:, 2] += (-210 + 240, -145 + 190)
                fly = cv2.warpAffine(img, M, (480, 380), flags=cv2.INTER_LINEAR)
                over(im, fly, cx - 240, cy - 190, gain=(1 - .1 * k, 1 - .04 * k, 1.0))
        if gone > 0: over(im, s.gone, *s.gone_at, alpha=gone)
        im[STRIP:] = s.strip
        return im


# ------------------------------------------------------------------ writing it down
def encode(S, out, sound, keys_to):
    """frames straight into ffmpeg, with the channel's own settings (show.CH)"""
    keys = ','.join(str(t) for t in sorted(set(range(0, keys_to, 6)) | set(range(0, keys_to, 15))))
    tmp = out + '.tmp.mp4'
    p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', *show.CH, '-force_key_frames', keys, tmp], stdin=subprocess.PIPE)
    t0 = time.time()
    try:
        for n in range(S.N):
            p.stdin.write(S.frame(n).data)
            for q in S.sheets:                                            # put finished sheets away
                if n == int((q.t0 + q.end) * FPS) + 1: q.__dict__.pop('burn', None)
            if n % 1800 == 0: print(f'frame {n} of {S.N}  {time.time() - t0:.0f}s', flush=True)
        p.stdin.close()
        assert p.wait() == 0, 'ffmpeg failed'
    finally:
        if p.poll() is None: p.kill(); p.wait()
    os.rename(tmp, out)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('what', choices=('still', 'reel', 'clip'))
    ap.add_argument('args', nargs='*')
    ap.add_argument('--papers')
    ap.add_argument('--n', type=int, default=2)
    a = ap.parse_args()
    here = lambda p: os.path.join(START, p)
    papers = words.load(here(a.papers) if a.papers else None)
    cv2.setNumThreads(1)
    if a.what == 'still':
        t, out = float(a.args[0]) % DUR, here(a.args[1])
        S = Show(schedule(papers, 0, None), DUR, LOG_AT)
        # the voice decides when a sheet is thrown, so a still asks it too
        for i, q in enumerate(S.sheets):
            if 0 <= t - q.t0 < SLOT:
                S.sheets[i] = Sheet(q.p, q.t0, words.Voice().say(q.p['name'], q.p['text']), False)
                S = Show(S.sheets, DUR, LOG_AT)
                break
        cv2.imwrite(out, S.frame(int(round(t * FPS))))
    elif a.what == 'reel':
        k = int(a.args[0])
        assert k >= 0
        t0 = time.time()
        d = f'/tmp/fire/reel{k}'
        os.makedirs(d, exist_ok=True)
        sheets = schedule(papers, k, words.Voice())
        y = hearth.mix(DUR, sheets, LOG_AT, hearth.programme(k))
        sf.write(f'{d}/sound.wav', y, 48000, subtype='PCM_16')
        print(f'sound done {time.time() - t0:.0f}s, {len(sheets)} sheets', flush=True)
        del y
        encode(Show(sheets, DUR, LOG_AT), f'{d}/v.mp4', None, DUR)
        print(f'reel {k}: {time.time() - t0:.0f}s')
    else:
        out = here(a.args[0])
        voice = words.Voice()
        sheets, t = [], 2.2
        for p in papers[:max(0, a.n)]:
            q = Sheet(p, t, voice.say(p['name'], p['text']), True)
            sheets.append(q)
            t += q.land + 3.4                                             # the next one walks in as this one finishes
        secs = max(28.0, min(32.0, sheets[-1].t0 + sheets[-1].end + .8)) if sheets else 30.0
        if a.n > 2 and sheets: secs = sheets[-1].t0 + sheets[-1].end + 1.5
        secs = math.ceil(secs)
        y = hearth.mix(secs, sheets, None, hearth.CLIP)
        os.makedirs(BUILD, exist_ok=True)
        sf.write(f'{BUILD}/clip.wav', y, 48000, subtype='PCM_16')
        S = Show(sheets, secs, None)
        encode(S, f'{BUILD}/clip-v.mp4', None, secs)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{BUILD}/clip-v.mp4', '-i', f'{BUILD}/clip.wav', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', out], check=True)
        print(out, secs, 'seconds', [(round(q.t0, 1), round(q.t0 + q.end, 1)) for q in sheets])


if __name__ == '__main__': main()
