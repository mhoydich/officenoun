"""the holiday window, one six-minute reel at a time.   python3 win.py NAME [--still t,t,t] [--from a --to b]
what's on is in shows.py. this is the machinery: the light, the sea, the walking, the couch and the words."""
import ctypes, math, os, random, subprocess, sys
from props import *
cv2.setNumThreads(1); OUT = '/tmp/wk/win'; FPS, DUR = 30, 360; so = f'{OUT}/blit.so'
if not os.path.exists(so) or os.path.getmtime(so) < os.path.getmtime(f'{HERE}/blit.c'): subprocess.run(['gcc', '-O3', '-march=native', '-ffast-math', '-shared', '-fPIC', '-o', so, f'{HERE}/blit.c', '-lm'], check=True)
C = ctypes.CDLL(so); VIEW, ALL = (VX, VY, VX + VW, VY + VH), (0, 0, W, H); ptr = lambda a: a.ctypes.data_as(ctypes.c_void_p)
smooth = lambda x: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, x)))
class Sprite:
    """a premultiplied picture, plus the same one a quarter, a half and three quarters of a pixel along, so slow things don't tick"""
    def __init__(s, a): s.a = np.ascontiguousarray(a); s.h, s.w = a.shape[:2]; s.k = {}
    def at(s, q):
        if q not in s.k: s.k[q] = np.ascontiguousarray(cv2.warpAffine(cv2.copyMakeBorder(s.a, 0, 0, 0, 1, cv2.BORDER_CONSTANT, value=(0, 0, 0, 0)), np.float32([[1, 0, q / 4], [0, 1, 0]]), (s.w + 1, s.h))) if q else s.a
        return s.k[q]
    def flip(s): return Sprite(s.a[:, ::-1].copy())
    def size(s, z): return Sprite(cv2.resize(s.a, None, fx=z, fy=z, interpolation=cv2.INTER_AREA if z < 1 else cv2.INTER_LINEAR))
    def turn(s, a):
        d = int(math.hypot(s.w, s.h)) + 2; M = cv2.getRotationMatrix2D((s.w / 2, s.h / 2), a, 1); M[0, 2] += (d - s.w) / 2; M[1, 2] += (d - s.h) / 2; return Sprite(cv2.warpAffine(s.a, M, (d, d), flags=cv2.INTER_LINEAR))
def halo(r, c, p=2.2):
    y, x = np.mgrid[-r:r, -r:r] + .5; g = np.clip(1 - np.hypot(x, y) / r, 0, 1) ** p; return np.ascontiguousarray((g[..., None] * np.array(hexa(c))).astype(np.uint8))
def box(body, x0, y0, x1, y1): return ST.shoot(body, x1 - x0, y1 - y0, x0, y0)
class Prop:
    """a drawn thing with its own 0,0"""
    def __init__(s, body, x0, y0, x1, y1): s.s = Sprite(box(body, x0, y0, x1, y1)); s.x, s.y = x0, y0; s.f = None
    def flip(s): o = Prop.__new__(Prop); o.s = s.s.flip(); o.x = -s.x - s.s.w; o.y = s.y; return o
class Win:
    def __init__(w, show):
        w.show = show; w.t = 0.; L = show['light']; keys = L if isinstance(L, list) else [(0, L)]
        lights = [(t, between(*l) if isinstance(l, tuple) else LIGHT[l]) for t, l in keys]; w.keys = [t for t, _ in lights]; w.lights = [l for _, l in lights]; w.bgs, w.fronts = [], None
        tw = Sprite(box(tower(), -70, -138, 80, 6)); w.tower = tw
        w.palms = Sprite(ST.shoot(palm(180, 320, 262, -24) + palm(110, 320, 196, 18), 264, 324))
        for l in w.lights:
            v, r = ST.shoot(view(l), VW, VH), ST.shoot(room(l)); n = w.night(l); f = np.zeros((H, W, 3), np.uint8); f[VY:VY + VH, VX:VX + VW] = v[..., :3]; dim = np.array((1 - .2 * n, 1 - .2 * n, 1 - .08 * n), np.float32)
            r = np.clip(r * np.append(dim, 1), 0, 255).astype(np.uint8) if n else r; w.f = f; w.put(Sprite(r), 0, 0, clip=ALL)
            if n: w.shine(LAMPLIGHT, 104 + 26 - 300, 462 - 300, .62 * n, ALL); w.shine(LAMPLIGHT, 1128 - 300, 480 - 300, .3 * n, ALL)
            w.bgs.append(w.f.copy()); w.fronts = w.fronts or []; w.fronts.append([Sprite(r[VY:VY + 34, VX:VX + VW].copy()), Sprite(r[VY + VH - 96:VY + VH, VX:VX + VW].copy())])
        w.f = np.zeros((H, W, 3), np.uint8); q = random.Random(show['name']); w.q = q
        w.glints = [(q.uniform(0, VW), SEA + 6 + 74 * q.random() ** 1.5, q.uniform(14, 46), q.randint(9, 26), q.random(), q.uniform(.25, .8)) for _ in range(90)]
        w.clouds = [(CLOUD[k % 3], q.uniform(0, 1), q.uniform(16, 96), 1 if k % 2 else 1, .5) for k in range(show.get('clouds', 4))]
        w.stars = [(q.uniform(4, VW - 4), q.uniform(16, 150), q.choice((1.6, 2, 2.6, 3.2)), q.randint(20, 60), q.random()) for _ in range(70)]
        w.waves = []
        for l in w.lights:
            edge = lambda k: 'M-20 0' + ''.join(f'q{26+k*4} {(-7, 6)[i % 2]} {52+k*8} 0' for i in range(18)); w.waves.append([Sprite(ST.shoot(P(edge(k) + 'V-26H-20Z', l['sea'][2]) + S(edge(k), l['foam'], (5, 3.6, 2.6)[k]), VW + 60, 44, -10, -28)) for k in range(3)])
        w.seats = [(big(noun(*s[:3]), 5), big(noun(*s[:3]), 5), x) if s else None for s, x in zip(show['couch'], (216, 382, 548))]; w.seats = [s and (Sprite(s[0]), s[2]) for s in w.seats]
        w.words = [(t, Sprite(ST.shoot(T(0, 34, 31, s.replace("'", '’'), CREAM, ls=-.4), 960, 48)) if s else None) for t, s in show['words']] + [(DUR, None)]
        w.foot = Sprite(ST.shoot(T(0, 16, 17.500, 'the holiday window. recorded, and drawn with code. times are el segundo’s.', SKY, 500) + T(1160, 16, 14.500, '8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu', '#7f93cf', 500, 'end'), 1164, 24)); w.at_ = Sprite(ST.shoot(T(200, 26, 27, '@officenoun', SUN, a='end'), 204, 40))
        w.acts = [a(w) for a in show['acts']]
    @staticmethod
    def night(l): return max(0, min(1, (190 - l['tint'][0]) / 100))
    # drawing
    def put(w, s, x, y, op=1., tint=None, clip=VIEW):
        if op <= .004: return
        fx = math.floor(x * 4 + .5); a = s.at(fx % 4); r, g, b = tint or (256, 256, 256); C.blit(ptr(w.f), W, ptr(a), a.shape[1], s.h, fx // 4, int(round(y)), int(op * 256), int(r), int(g), int(b), *clip)
    def prop(w, p, x, y, op=1., tint=None, clip=VIEW): w.put(p.s, x + p.x, y + p.y, op, tint, clip)
    def shine(w, g, x, y, op=1., clip=VIEW):
        if op > .004: C.glow(ptr(w.f), W, ptr(g), g.shape[1], g.shape[0], int(round(x)), int(round(y)), int(op * 256), *clip)
    def bars(w, b, c, clip=VIEW):
        if b: a = np.array(b, np.float32); C.bars(ptr(w.f), W, ptr(a), len(a), *hexa(c), *clip)
    # one frame
    def draw(w, t):
        w.t = t; i = max(k for k, a in enumerate(w.keys) if a <= t or not k); j = min(i + 1, len(w.keys) - 1); u = 0 if i == j else min(1, (t - w.keys[i]) / (w.keys[j] - w.keys[i]))
        if u < .002: w.f[:] = w.bgs[i]
        else: cv2.addWeighted(w.bgs[i], 1 - u, w.bgs[j], u, 0, w.f)
        w.light = l = w.lights[i] if u < .002 else between(w.lights[i], w.lights[j], u); w.tint = l['tint']; n = w.n = w.night(l)
        if n > .3: w.bars([(VX + x - z / 2, VY + y - z / 2, z, z, max(0, (n - .3) / .7) * (.35 + .65 * (.5 + .5 * math.sin(6.2832 * (t * k / DUR + p)))) * (1 - y / 230)) for x, y, z, k, p in w.stars], CREAM)
        for a in w.acts: a('sky', t)
        for s, p, y, k, op in w.clouds: w.put(s, VX - s.w + (p + k * t / DUR) % 1 * (VW + s.w), VY + y, op * (1 - .72 * n), w.tint)
        for a in w.acts: a('air', t)
        w.bars([(VX + x - ww / 2 * g, VY + y, ww * g, 1.6 + (y - SEA) / 34, o * g * .8) for x, y, ww, k, p, o in w.glints for g in (max(0, math.sin(6.2832 * (t * k / DUR + p))),)], l['glint'])
        for a in w.acts: a('sea', t)
        for k, (per, amp, y) in enumerate(((9, 7, 2), (12, 5, -9), (15, 4, -18))):
            d = amp * math.sin(6.2832 * t / per + k * 2); x = VX - 30 + 14 * math.sin(6.2832 * t / (per * 4) + k); w.put(w.waves[i][k], x, VY + BEACH + y + d - 28 + 2, 1 if u < .5 else 1, None) if u < .002 else (w.put(w.waves[i][k], x, VY + BEACH + y + d - 26, 1), w.put(w.waves[j][k], x, VY + BEACH + y + d - 26, u))
        w.put(w.tower, VX + 150 - 70, VY + BEACH + 26 - 138, 1, w.tint)
        for a in w.acts: a('sand', t)
        far = w.tint; w.tint = tuple(min(256, c + 92 * n) for c in far)
        for a in w.acts: a('path', t)
        w.tint = far
        w.put(w.palms, VX + VW - 262, VY + VH - 324, 1, w.tint); fr = w.fronts[i]; w.put(fr[0], VX, VY); w.put(fr[1], VX, VY + VH - 96)
        # indoors
        dim = tuple(256 * (1 - .14 * n) for _ in range(3))
        for k, s in enumerate(w.seats):
            if s: w.put(s[0], s[1], FL - 160 - 6 + (1 if math.sin(6.2832 * t / (4 + k * .5)) > .2 else 0) + w.show.get('hop', {}).get(k, lambda t: 0)(t), 1, dim, ALL)
        on = w.show.get('bulbs', lambda t: 1)(t); base = .30 + .70 * n
        for k in range(14):
            x, y = drop(k); c = k % 5; b = on * (.55 + .45 * math.sin(6.2832 * (t / 7.5 + (k % 3) / 3))); w.put(DROP[c], x - 8, y - 5, 1, tuple(256 * (.5 + .5 * b) for _ in range(3)), ALL); w.shine(HALO[c], x - 44, y - 38, b * base * .55, ALL)
        for k, (x, y, c) in enumerate(BULBS):
            b = on * (.55 + .45 * math.sin(6.2832 * (t / 7.5 + (k % 3) / 3 + .4))); X, Y = PLANT[0] + x * PLANT[2], PLANT[1] + y * PLANT[2]; w.put(DOT[c], X - 7, Y - 7, 1, tuple(256 * (.5 + .5 * b) for _ in range(3)), ALL); w.shine(HALO[c], X - 44, Y - 44, b * base * .5, ALL)
        for a in w.acts: a('in', t)
        for (a, s), (b, _) in zip(w.words, w.words[1:]):
            if s and a <= t < b: w.put(s, 60, 650, min(1, (t - a) / .5, (b - t) / .5), None, ALL)
        w.put(w.at_, 1220 - 200, 654, 1, None, ALL); w.put(w.foot, 60, 688, 1, None, ALL); return w.f
def studio():
    """draw the bits every show uses"""
    global ST, LAMPLIGHT, HALO, DOT, DROP, CLOUD, KIT
    ST = Studio().__enter__(); LAMPLIGHT = halo(300, '#6b4a1c', 1.7); C5 = (SUN, CORAL, MINT, PINK, SKY); HALO = [halo(44, c) for c in C5]
    DOT = [Sprite(ST.shoot(O(7, 7, 5.6, c) + O(5.4, 5.2, 1.7, '#ffffff', 'opacity=".75"'), 14, 14)) for c in C5]; DROP = [Sprite(ST.shoot(R(5, 0, 6, 6, '#0b1533', 1) + P('M8 4Q15 10 13.500 15.500Q12 20 8 20Q4 20 2.500 15.500Q1 10 8 4Z', c) + O(6, 12, 1.6, '#ffffff', 'opacity=".75"'), 16, 22)) for c in C5]
    CLOUD = [Sprite(ST.shoot(cloudy(a), a + 20, 48, -(a + 20) / 2, -26)) for a in (150, 210, 116)]
    b = lambda k, body, *q: Prop(body, *q); KIT = dict(board=b(0, board, -24, -156, 24, 6), hot=b(0, hotdog + dogleash, -60, -56, 100, 4), parcel=b(0, parcel, -24, -38, 24, 3), skate=b(0, skate, -56, -22, 56, 4), scarf=b(0, scarf, -24, -42, 30, 2), kite=b(0, kite, -34, -44, 34, 134), plane=b(0, plane, -66, -36, 68, 40), whale=b(0, whale, -80, -48, 72, 2), tail=b(0, tail, -40, -62, 40, 2), spout=b(0, spout, -26, -48, 26, 3), sheet=b(0, sheet, -18, -48, 18, -16), lantern=b(0, lantern, -8, -134, 44, 4), sleigh=b(0, sleigh, -140, -90, 224, 60), can=b(0, can, -52, -56, 64, 4), battery=b(0, battery, -18, -32, 18, 3), flake=b(0, flake(), -26, -26, 26, 26))
    for k in range(3): KIT[f'gull{k}'] = b(0, gull(k), -20, -16, 20, 12); KIT[f'pel{k}'] = b(0, pelican(k), -40, -32, 40, 20)
    for k in range(4): KIT[f'cow{k}'] = b(0, cow(k), -90, -98, 72, 3)
    for k in range(2): KIT[f'note{k}'] = b(0, note(k), -8, -26, 24, 10)
    KIT['sign'] = b(0, sign('cows home', '5:12'), -58, -176, 58, 4); return KIT
def main():
    import shows
    name = sys.argv[1]; studio(); shows.setup(sys.modules[__name__]); show = shows.SHOWS[name](); show['name'] = name; w = Win(show)
    if '--still' in sys.argv:
        ts = [float(x) for x in sys.argv[sys.argv.index('--still') + 1].split(',')]; fs = [cv2.resize(w.draw(t), (640, 360), interpolation=cv2.INTER_AREA) for t in ts]; n = 2 if len(fs) > 1 else 1; fs += [np.zeros_like(fs[0])] * (-len(fs) % n)
        cv2.imwrite(f'{OUT}/s_{name}.png', np.vstack([np.hstack(fs[i:i + n]) for i in range(0, len(fs), n)])[..., ::-1]); ST.__exit__(); return
    a, b = [float(sys.argv[sys.argv.index(k) + 1]) if k in sys.argv else d for k, d in (('--from', 0), ('--to', DUR))]; tmp, out = f'{OUT}/tmp_{name}.mp4', f'{OUT}/v_{name}.mp4'; ST.__exit__()
    p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-maxrate', '1300k', '-bufsize', '2600k', '-threads', '1', '-g', '60', '-keyint_min', '60', '-sc_threshold', '0', '-bf', '0', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-vf', 'scale=out_color_matrix=bt709', tmp], stdin=subprocess.PIPE)
    for i in range(round(a * FPS), round(b * FPS)): p.stdin.write(w.draw(i / FPS).tobytes())
    p.stdin.close(); assert p.wait() == 0; os.rename(tmp, out); print(name, os.path.getsize(out) // 1000, 'KB')
def bench(name='dayA', n=300):
    import shows, time
    studio(); shows.setup(sys.modules[__name__]); show = shows.SHOWS[name](); show['name'] = name; w = Win(show); ST.__exit__(); t0 = time.time()
    for i in range(n): w.draw(40 + i / FPS)
    print('draw', round((time.time() - t0) / n * 1000, 2), 'ms'); import cProfile, pstats; p = cProfile.Profile(); p.enable()
    for i in range(n): w.draw(40 + i / FPS)
    p.disable(); pstats.Stats(p).sort_stats('tottime').print_stats(8)
if __name__ == '__main__': sys.modules['win'] = sys.modules['__main__']; bench(*sys.argv[2:3]) if sys.argv[1] == 'bench' else main()
