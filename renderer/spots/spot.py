"""thirty seconds, free, for somebody who's made something.   python3 spot.py awlwlko en|fr check|film"""
import os, sys, math, hashlib, subprocess, importlib, time, wave
import numpy as np, cv2, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); UP = os.path.dirname(HERE); os.chdir(UP); sys.path[:0] = [UP, HERE]
from badge import *
from PIL import ImageFont
NAME, L, MODE = sys.argv[1], sys.argv[2], sys.argv[3]; A = importlib.import_module(NAME); X, SAY, CAST = A.X[L], A.SAY[L], A.CAST[L]; OUT = f'/tmp/spots/{NAME}-{L}'; os.makedirs(OUT + '/pl', exist_ok=True)
LET = T; W, H, FPS, LEN, SR = 1280, 720, 30, 30, 48000; SKY, MINT, GREEN, RED, PAPER, DEEP = '#8fb4ff', '#79d3bd', '#0f3d2e', '#c92c12', '#fbf8f0', '#0b1533'
ease = lambda k: k * k * (3 - 2 * k); clip = lambda v: max(0., min(1., v)); back = lambda k: 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2
bgr = lambda h: (int(h[5:7], 16), int(h[3:5], 16), int(h[1:3], 16))
FT = {w: ImageFont.truetype(f'/home/claude/pc-two/public/printer/type/jost-{w}.ttf', 200) for w in (500, 700)}
wide = lambda s, z, w=700: FT[w].getlength(s) * z / 200 - .045 * z * max(0, len(s) - 1); fit = lambda s, z, m, w=700: min(z, z * m / wide(s, z, w))
Z = lambda x, y, s, z, c=INK, a='start', w=700: LET(x, y, s, z, w, c, a, sp=-z * .045)

P = lambda d, f, more='': f'<path d="{d}" fill="{f}" {more}/>'
rays = lambda cx, cy, r, n, f: ''.join(P(f'M{cx} {cy}L{cx+r*math.cos(a):.0f} {cy+r*math.sin(a):.0f}L{cx+r*math.cos(a+math.pi/n):.0f} {cy+r*math.sin(a+math.pi/n):.0f}Z', f) for a in [2 * math.pi * k / n for k in range(n)])
arcs = lambda cx, cy, r, step, cs: ''.join(O(cx, cy, r - i * step, c) for i, c in enumerate(cs))
# ---- when everything's said
path = lambda who, say: '/tmp/tts/lines/' + hashlib.sha1(f'{CAST[who][0]}|{CAST[who][1]}|{CAST[who][2]}|{say}'.encode()).hexdigest()[:16] + '.wav'
SPAN = []; t = .55
for shot, who, say, gap in SAY: d = sf.info(path(who, say)).duration; SPAN.append((t, t + d)); t += d + gap
SHOTS = []
for i, l in enumerate(SAY):
    if SHOTS and SHOTS[-1][0] == l[0]: SHOTS[-1][3] = i
    else: SHOTS.append([l[0], SPAN[i][0] - .32, 0, i])
for a, b in zip(SHOTS, SHOTS[1:]): a[2] = b[1]
SHOTS[0][1] = 0.; SHOTS[-1][2] = LEN; AT = {s[0]: s[1] for s in SHOTS}; first = lambda k: next(i for i, l in enumerate(SAY) if l[0] == k); assert SPAN[-1][1] < LEN - 1.2, SPAN[-1]
# ---- the pictures
jobs = []; plate = lambda n, b, w=W, h=H: jobs.append((svg(''.join(b), w, h), w, h, f'{OUT}/pl/{n}.png'))
def pair(x, y, ls, z, m, cs, lh=1.02): z = min(fit(l, z, m) for l in ls); return [Z(x, y + i * z * lh, l, z, cs[i % len(cs)]) for i, l in enumerate(ls)]
plate('neighbor', [R(0, 0, W, H, MINT), rays(280, 560, 1600, 18, '#8cdcc8')])
plate('neighbor_t', pair(20, 170, X['neighbor'], 170, 690, (INK, RED)) + [f'<rect x="24" y="{260+110}" width="{wide(X["tag"],50)+64:.0f}" height="78" rx="39" fill="{INK}"/>', Z(56, 422, X['tag'], 50, SUN)], 720, 470)
plate('little', [R(0, 0, W, H, SKY), O(1280, 0, 128, SUN), R(0, 620, W, 100, CREAM), R(0, 608, W, 14, '#dd8a50')] + pair(56, 168, X['little'], 168, 760, (INK, RED)))
plate('pot', [P('M10 34h200l-26 150H36z', '#bd6431'), R(0, 8, 220, 34, '#96471f'), LET(110, 130, 'tez', 62, 700, CREAM, 'middle', sp=-2)], 220, 190)
leaf = lambda x, y, s, f: P(f'M{x} {y}C{x+s*60} {y-4} {x+s*98} {y-40} {x+s*100} {y-92}C{x+s*40} {y-90} {x+s*4} {y-54} {x} {y}Z', f)
plate('sprout', [R(143, 90, 14, 260, '#2f8f5b'), leaf(150, 268, -1, '#3fa86d'), leaf(150, 214, 1, '#57bd82'), leaf(150, 128, -1, '#57bd82'), leaf(150, 104, 1, '#3fa86d')], 300, 350)
plate('name', [R(0, 0, W, H, GREEN), arcs(640, 330, 620, 86, ('#124a38', '#165642', '#1a624c', '#1f6f56'))])
nz = fit('AwlwlKO', 420, 1130); nx = 640 - wide('AwlwlKO', nz) / 2
plate('name_t', [Z(nx, 330, 'Awlwl', nz, CREAM), Z(nx + wide('AwlwlKO', nz) - wide('KO', nz), 330, 'KO', nz, '#ff8a2b')], 1280, 440)
plate('name_w', [Z(640, 80, X['wrong'], fit(X['wrong'], 74, 960), SUN, 'middle')], 1280, 120)
plate('flaps', [R(0, 0, W, H, INK), Z(60, 116, X['flapt'], fit(X['flapt'], 84, 1160), CREAM)] + [f'<rect x="60" y="{168+i*172}" width="780" height="150" rx="14" fill="#070d22"/>' for i in range(3)])
for i, s in enumerate(X['flaps']): plate(f'flap{i}', [f'<rect x="0" y="0" width="780" height="150" rx="14" fill="{(SUN, MINT, CORAL)[i]}"/>', Z(36, 106, s, min(fit(q, 100, 700) for q in X['flaps']), INK), R(0, 73, 780, 4, '#13204d', 'opacity=".22"')], 780, 150)
plate('free', [R(0, 0, W, H, SUN), rays(1060, 640, 1500, 20, '#ffc64c')])
fz = [fit(X['free'][0], 250, 640), fit(X['free'][1], 132, 760), fit(X['free'][2], 132, 790)]; fy = [226, 400, 556]
for i, s in enumerate(X['free']): plate(f'free{i}', [Z(10, 240, s, fz[i], (RED, INK, INK)[i])], 860, 320)
plate('stay', [P('M14 14H346V150H250L214 196L206 150H14Z', '#fff', f'stroke="{INK}" stroke-width="10" stroke-linejoin="round"')] + [Z(180, 74 + i * 52, l, min(fit(q, 54, 300) for q in X['stay']), INK, 'middle') for i, l in enumerate(X['stay'])], 360, 206)
plate('zabo', [R(0, 0, 427, H, '#f77f00'), R(427, 0, 426, H, '#ffffff'), R(853, 0, 427, H, '#009e60'), R(110, 96, 1060, 528, CREAM)])
plate('zabo_t', [Z(530, 178 + i * 168, l, min(fit(q, 190, 960) for q in X['zabo']), INK, 'middle') for i, l in enumerate(X['zabo'])], 1060, 400)
plate('zabo_a', [Z(530, 66, X['ask'], 82, RED, 'middle')], 1060, 100)
plate('fine', [R(0, 0, W, H, PAPER), R(0, 0, W, 452, RED), rays(640, 520, 1500, 24, '#d8432a').replace('/>', ' clip-path="url(#k)"/>'), '<defs><clipPath id="k"><rect width="1280" height="452"/></clipPath></defs>', Z(60, 226, A.LINK, fit(A.LINK, 190, 1160), CREAM), Z(64, 342, X['by'], 76, SUN), Z(64 + wide(X['by'], 76) + 30, 342, A.BY, 60, CREAM, 'start', 500), R(0, 452, W, 12, SUN)])
f = X['fine']; f = (f[0], f[1] + ' ' + f[2], f[3] + ' ' + f[4]); plate('fine_a', [Z(60, 62 + i * 58, s, min(fit(q, 47, 880, 500) for q in f), INK, 'start', 500) for i, s in enumerate(f)], 1000, 240)
plate('fine_b', [Z(60, 92, X['end'], fit(X['end'], 66, 860), INK), Z(60, 172, 'officenoun.xyz/commercials', 58, RED), ], 1000, 240)
if MODE != 'sound': shoot(jobs)
def png(k): a = cv2.imread(f'{OUT}/pl/{k}.png', cv2.IMREAD_UNCHANGED); return a if a.shape[2] == 4 else np.dstack([a, np.full(a.shape[:2], 255, np.uint8)])
class Over:
    def __init__(s, a): a = png(a) if isinstance(a, str) else a; s.h, s.w = a.shape[:2]; s.raw = a; s.a = a[:, :, 3:].astype(np.uint16); s.c = a[:, :, :3].astype(np.uint16)
    def on(s, im, x, y, k=256):
        x, y = int(round(x)), int(round(y)); x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + s.w), min(H, y + s.h)
        if x1 <= x0 or y1 <= y0 or k <= 0: return
        c = s.c[y0 - y:y1 - y, x0 - x:x1 - x]; a = s.a[y0 - y:y1 - y, x0 - x:x1 - x]; a = a if k >= 256 else (a * int(k)) >> 8; r = im[y0:y1, x0:x1]; r[:] = ((r * (255 - a) + c * a + 127) // 255).astype(np.uint8)
    def sized(s, w, h): return Over(cv2.resize(s.raw, (max(1, int(round(w))), max(1, int(round(h)))), interpolation=cv2.INTER_AREA))
PART = {k: {p['filename']: p for p in folk.IMGS[k]} for k in ('bodies', 'accessories', 'heads', 'glasses')}
def cast(head, body, acc, gl, z):
    ps = [PART['bodies']['body-' + body], PART['heads']['head-' + head], PART['glasses']['glasses-' + gl]]
    if acc: ps.insert(1, PART['accessories']['accessory-' + acc])
    g = folk.grid(ps); a = np.zeros((32, 32, 4), np.uint8)
    for y in range(32):
        for x in range(32):
            if g[y][x]: a[y, x] = [int(g[y][x][i:i + 2], 16) for i in (4, 2, 0)] + [255]
    return Over(cv2.resize(a, (32 * z, 32 * z), interpolation=cv2.INTER_NEAREST))
def loud():
    e = np.zeros(LEN * FPS)
    for (a, b), l in zip(SPAN, SAY): x, sr = sf.read(path(l[1], l[2])); n = sr // FPS; m = len(x) // n; r = np.sqrt((x[:m * n].reshape(m, n) ** 2).mean(1)); r /= np.percentile(r, 92) + 1e-9; i = int(a * FPS); e[i:i + m] = np.maximum(e[i:i + m], r[:len(e) - i])
    return (np.repeat(e.reshape(-1, 3).max(1), 3) > .52).astype(int)
def pictures():
    bg = {k: png(k)[:, :, :3].copy() for k in ('neighbor', 'little', 'name', 'flaps', 'free', 'zabo', 'fine')}; o = {k: Over(k) for k in ('neighbor_t', 'pot', 'sprout', 'name_t', 'name_w', 'flap0', 'flap1', 'flap2', 'free0', 'free1', 'free2', 'stay', 'zabo_t', 'zabo_a', 'fine_a', 'fine_b')}
    host = cast('crt-bsod', 'red', 'tie-black-on-white', 'square-black', 14); rule = cast('ruler-triangular', 'purple', 'none', 'square-red', 8); bell = cast('bell', 'orange', 'none', 'square-black', 6); calc = cast('calculator', 'gold', 'tie-red', 'square-black', 12); purse = cast('wallet', 'teal', 'none', 'square-red', 13); law = cast('gavel', 'purple', 'tie-black-on-white', 'square-black', 8)
    def dim(im, y0, y1, x, k):
        if k <= 0: return
        c = bgr(INK); ym = y1 - (y1 - y0) * k; cv2.line(im, (x, int(y1)), (x, int(ym)), c, 7, cv2.LINE_AA)
        for y in (y1, ym): cv2.line(im, (x - 20, int(y)), (x + 20, int(y)), c, 7, cv2.LINE_AA)
    def draw(k, t, hop, now):
        im = bg[k].copy(); i0 = first(k); said = [SPAN[i][0] - AT[k] for i in range(i0, len(SAY)) if SAY[i][0] == k]
        if k == 'neighbor': host.on(im, 56, 720 - 448 - 14 * hop); o['neighbor_t'].on(im, 530 + 760 * (1 - back(clip((t - .15) / .5))), 130)
        if k == 'little':
            g = .34 + .66 * ease(clip((t - .5) / 3.2)); sp = o['sprout'].sized(290 * (.55 + .45 * g), 306 * g); x = 1010; sway = 4 * math.sin(t * 2.2); sp.on(im, x - sp.w / 2 + sway, 438 - sp.h); o['pot'].on(im, x - 110, 424); q = clip((t - said[-1] + .1) / .4) if len(said) > 1 else 0; dim(im, 438 - sp.h, 430, x + 196, ease(q)); rule.on(im, 96, 610 - 256 - 8 * hop)
        if k == 'name': z = back(clip(t / .32)); n = o['name_t']; (n if z > .995 and z < 1.005 else n.sized(1280 * max(.05, z), 440 * max(.05, z))).on(im, 640 - 640 * max(.05, z), 110 + 220 * (1 - max(.05, z))); o['name_w'].on(im, 0, 540, 256 * clip((t - said[-1] + .1) / .25))
        if k == 'flaps':
            d0 = said[0]; dur = SPAN[i0][1] - SPAN[i0][0]
            for q in range(3):
                a = t - d0 - dur * A.FLIP[L][q]
                if a > 0: s = ease(clip(a / .16)); f_ = o[f'flap{q}']; (f_ if s >= 1 else f_.sized(780, 150 * max(.04, s))).on(im, 60, 168 + q * 172 + 75 * (1 - max(.04, s)))
            calc.on(im, 868, 720 - 384 - 12 * hop)
        if k == 'free':
            d0 = said[0]; dur = SPAN[i0][1] - SPAN[i0][0]; asleep = t > d0 + dur * A.POP[L][2]
            for q in range(3): a = clip((t - d0 - dur * A.POP[L][q]) / .28); o[f'free{q}'].on(im, 50 - 900 * (1 - back(a)) if a > 0 else -2000, fy[q] - 240)
            purse.on(im, 850, 720 - 416 + 3 * math.sin(t * 2)); o['stay'].on(im, 866, 84, 256 * clip((t - d0 - dur * A.POP[L][2] - .25) / .2))
        if k == 'zabo': o['zabo_t'].on(im, 110, 110 + 30 * (1 - ease(clip(t / .35)))); o['zabo_a'].on(im, 110, 506, 256 * clip((t - said[0] - (SPAN[i0][1] - SPAN[i0][0]) * A.ASK[L]) / .2))
        if k == 'fine': done = now > SPAN[-1][1] + .12; o['fine_b' if done else 'fine_a'].on(im, 0, 478); law.on(im, 996, 720 - 256 - 8 * hop)
        return im
    return draw
def film(mode):
    draw = pictures(); hop = loud(); prev = [None]; CREAMB = bgr(CREAM)
    def frame(i):
        now = i / FPS; s = next(q for q in reversed(SHOTS) if q[1] <= now); t = now - s[1]; im = draw(s[0], t, int(hop[i]), now)
        if s is not SHOTS[0] and t < .22 and prev[0] is not None: x = int(W * ease(t / .22)); im[:, x:] = prev[0][:, x:]; cv2.rectangle(im, (x - 16, 0), (x + 16, H), CREAMB, -1)
        else: prev[0] = im
        if now > LEN - .35: im = cv2.addWeighted(im, 1 - (now - LEN + .35) / .35, np.zeros_like(im), 0, 0)
        return im
    if mode == 'check':
        out = []
        for s in SHOTS:
            for f_ in (.35, .92): prev[0] = None; out.append(cv2.resize(frame(min(LEN * FPS - 14, int((s[1] + (s[2] - s[1]) * f_) * FPS))), (640, 360), interpolation=cv2.INTER_AREA))
        while len(out) % 4: out.append(np.zeros((360, 640, 3), np.uint8))
        cv2.imwrite(f'/tmp/spots/{L}.jpg', np.vstack([np.hstack(out[i:i + 4]) for i in range(0, len(out), 4)])); print([(s[0], round(s[1], 2), round(s[2], 2)) for s in SHOTS]); return
    a = time.time(); p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', '30', '-i', '-', '-i', f'{OUT}/s.wav', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', f'{OUT}/v.tmp.mp4'], stdin=subprocess.PIPE)
    for i in range(LEN * FPS): p.stdin.write(frame(i).tobytes())
    p.stdin.close(); assert p.wait() == 0; os.rename(f'{OUT}/v.tmp.mp4', f'{OUT}/v.mp4'); print('filmed', round(time.time() - a, 1), 's', os.path.getsize(f'{OUT}/v.mp4'))

def sound():
    """a round bass, a woodblock, something like a vibraphone, and a bell when the name's on"""
    src = open(f'{UP}/early/sound.py').read(); a, b = src.index('def put('), src.index('# the theme'); n = LEN * SR; g = dict(np=np, math=math, SR=SR, n=n, rng=np.random.default_rng(3), M=[np.zeros(n), np.zeros(n)], hz=lambda m: 440 * 2 ** ((m - 69) / 12)); exec(src[a:b], g); put, tone, tick, bass, brass, bell, hiss, kick, hz, M = (g[k] for k in 'put tone tick bass brass bell hiss kick hz M'.split())
    bt = 60 / 116; CH = ((41, 57, 60, 64), (38, 57, 60, 65), (43, 58, 62, 65), (36, 58, 60, 64)); end = LEN - 1.7
    for i in range(int(end / bt)):
        q, c = .1 + i * bt, CH[i // 4 % 4]; bass(q, c[0] + (7 if i % 4 == 2 else 0), .2 if i % 2 == 0 else .1, .34); i % 2 and (tick(q, .11, 1150, .35), hiss(q, .05, 2, .05, .3)); i % 2 == 0 and kick(q, .15)
        for v, h in enumerate(c[1:]): put(q + bt * (.5 if i % 2 else .66), tone(hz(h + 12), .004, .5, 'sin', 5), .034, (-.45, 0, .45)[v]); put(q + bt * (.5 if i % 2 else .66), tone(hz(h + 24), .002, .16, 'sin', 6), .008, (-.45, 0, .45)[v])
        tick(q + bt * .66, .03, 3200, -.4)
    for k, s in enumerate(SHOTS):
        if k and s[0] != 'fine': hiss(s[1], .26, 5, .05); brass(s[1] + .1, (65, 69, 72), .24, .03)
    for m, d in ((84, 0), (88, .0), (91, .0)): bell(AT['name'] + .12 + d, m, .1, 2.2, .1)
    i0 = first('flaps'); d = SPAN[i0][1] - SPAN[i0][0]
    for q in A.FLIP[L]: [tick(SPAN[i0][0] + d * q + j * .028, .12, 1700 + 200 * j) for j in range(5)]
    i0 = first('free'); d = SPAN[i0][1] - SPAN[i0][0]
    for j, q in enumerate(A.POP[L]): put(SPAN[i0][0] + d * q, tone(hz((72, 76, 79)[j]), .003, .3, 'tri', 5), .1)
    brass(end + .02, (65, 69, 72, 77), 1.5, .07); bass(end + .02, 41, .3, 1.2); [bell(end + .1 + j * .12, m, .05, 1.4, (-.4, .4)[j % 2]) for j, m in enumerate((77, 81, 84, 89))]
    V = np.zeros(n)
    for (a, b), l in zip(SPAN, SAY): x, sr = sf.read(path(l[1], l[2])); from_ = __import__('scipy.signal', fromlist=['x']).resample_poly(x, SR, sr); from_ = from_ / (np.abs(from_).max() + 1e-9) * .8; i = int(a * SR); V[i:i + len(from_)] += from_[:n - i]
    e = np.convolve(np.abs(V), np.ones(4800) / 4800, 'same'); duck = np.convolve(1 - .52 * np.clip(e / .05, 0, 1), np.ones(7200) / 7200, 'same'); y = np.stack(M, 1) * duck[:, None] * 1.75 + V[:, None]; y = np.tanh(y * 1.1) / 1.1; y = y / np.abs(y).max() * .88; y[-int(.3 * SR):] *= np.linspace(1, 0, int(.3 * SR))[:, None]
    w = wave.open(f'{OUT}/s.wav', 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y * 32767).astype('<i2').tobytes()); w.close(); r = lambda q: round(20 * math.log10(np.sqrt((q ** 2).mean()) + 1e-9), 1); print('music', r(np.stack(M, 1) * duck[:, None]), 'voice', r(V))
if MODE == 'film': sound()
film(MODE)
