"""puts the news together: who's talking, what's behind them, and the words.   python3 show.py check | film"""
import os, sys, math, json, subprocess, time
import numpy as np, cv2, soundfile as sf
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(os.path.dirname(HERE)); sys.path[:0] = [os.path.dirname(HERE), HERE]
import folk
from script import LINES, CAST, TICKER, BARS, MK
from voice import path
W, H, SH, FPS, T = 1280, 720, 556, 30, 360
J7, J5 = '/home/claude/pc-two/public/printer/type/jost-700.ttf', '/home/claude/pc-two/public/printer/type/jost-500.ttf'
bgr = lambda h: (int(h[5:7], 16), int(h[3:5], 16), int(h[1:3], 16)); INK, CREAM, SUN, CORAL, PINK, SKY = map(bgr, ('#13204d', '#ffeecb', '#ffb81f', '#ff5f3f', '#ff9fb0', '#8fb4ff')); DEEP = bgr('#0b1533')
ease = lambda k: k * k * (3 - 2 * k); clip = lambda v: max(0., min(1., v))
def png(k): a = cv2.imread(f'/tmp/news/pl/{k}.png', cv2.IMREAD_UNCHANGED); return a if a.shape[2] == 4 else np.dstack([a, np.full(a.shape[:2], 255, np.uint8)])
class Over:
    def __init__(s, a):
        a = png(a) if isinstance(a, str) else a; s.h, s.w = a.shape[:2]; s.a = a[:, :, 3:].astype(np.uint16); s.c = a[:, :, :3].astype(np.uint16); s.solid = bool((a[:, :, 3] == 255).all())
    def on(s, im, x, y, k=256):
        x, y = int(x), int(y); x0, y0, x1, y1 = max(0, x), max(0, y), min(im.shape[1], x + s.w), min(im.shape[0], y + s.h)
        if x1 <= x0 or y1 <= y0 or k <= 0: return
        c = s.c[y0 - y:y1 - y, x0 - x:x1 - x]
        if s.solid and k >= 256: im[y0:y1, x0:x1] = c.astype(np.uint8); return
        a = s.a[y0 - y:y1 - y, x0 - x:x1 - x]; a = a if k >= 256 else (a * int(k)) >> 8; r = im[y0:y1, x0:x1]; r[:] = ((r * (255 - a) + c * a + 127) // 255).astype(np.uint8)
PART = {k: {p['filename']: p for p in folk.IMGS[k]} for k in ('bodies', 'accessories', 'heads', 'glasses')}
def cast(head, body, acc, gl, z):
    ps = [PART['bodies']['body-' + body], PART['heads']['head-' + head], PART['glasses']['glasses-' + gl]]
    if acc: ps.insert(1, PART['accessories']['accessory-' + acc])
    g = folk.grid(ps); a = np.zeros((32, 32, 4), np.uint8)
    for y in range(32):
        for x in range(32):
            if g[y][x]: a[y, x] = [int(g[y][x][i:i + 2], 16) for i in (4, 2, 0)] + [255]
    return Over(cv2.resize(a, (32 * z, 32 * z), interpolation=cv2.INTER_NEAREST))
# ---- when everything happens
def timeline(open_=8.0, close=14.0):
    dur = []
    for _, who, say, *_ in LINES: i = sf.info(path(who, say)); dur.append(i.frames / i.samplerate)
    gap = [l[4] for l in LINES]; cut = [.55 if i and LINES[i][0].split(':')[0] != LINES[i - 1][0].split(':')[0] else .18 if i and LINES[i][0] != LINES[i - 1][0] else 0 for i in range(len(LINES))]
    hold = sum(-g for g in gap if g < 0); room = T - open_ - close - sum(dur) - sum(cut) - hold; free = sum(g for g in gap if g > 0); k = min(2.0, room / free); assert k > .45, ('too long by', -room + .45 * free); t, out = open_, []
    for i, l in enumerate(LINES): t += cut[i]; out.append((t, t + dur[i])); t += dur[i] + (gap[i] * k if gap[i] > 0 else -gap[i])
    return out, t, k
SPAN, DONE, STRETCH = timeline()
SEGS = []  # (start, end, scene, first line, last line)
for i, l in enumerate(LINES):
    b = l[0].split(':')[0]
    if SEGS and SEGS[-1][2] == b: SEGS[-1][4] = i
    else: SEGS.append([SPAN[i][0] - .42, 0, b, i, i])
for a, b in zip(SEGS, SEGS[1:]): a[1] = b[0]
SEGS[0][0] = 8.0; SEGS[-1][1] = DONE
# ---- who's loud: a noun hops one pixel when it talks
def loud():
    e = np.zeros(T * FPS)
    for (a, b), l in zip(SPAN, LINES):
        x, sr = sf.read(path(l[1], l[2])); n = sr // FPS; m = len(x) // n; r = np.sqrt((x[:m * n].reshape(m, n) ** 2).mean(1)); r /= np.percentile(r, 92) + 1e-9; i = int(round(a * FPS)); e[i:i + m] = np.maximum(e[i:i + m], r[:len(e) - i])
    q = np.repeat(e[:len(e) // 3 * 3].reshape(-1, 3).max(1), 3); return (q > .52).astype(int)
# ---- the words along the bottom
def words():
    out = []; f = {}
    for l in LINES:
        s = (l[3] or l[2]).lower() if not l[3] else l[3]
        for z in (43, 40, 37, 34):
            ft = f.setdefault(z, ImageFont.truetype(J7, z)); L = ['']
            for w in s.split(): t = (L[-1] + ' ' + w).strip(); L[-1:] = [t] if ft.getlength(t) <= 1186 else [L[-1], w]
            if len(L) <= 2: break
        if len(L) == 2:  # even the two lines out
            ws = s.split(); L = min((((' '.join(ws[:i]), ' '.join(ws[i:]))) for i in range(1, len(ws))), key=lambda p: max(ft.getlength(p[0]), ft.getlength(p[1])))
        im = Image.new('RGB', (W, 112), '#ffeecb'); d = ImageDraw.Draw(im); h = z * 1.08; y0 = 56 - h * (len(L) - 1) / 2
        for k, t in enumerate(L): d.text((50, y0 + k * h), t, font=ft, fill='#13204d', anchor='lm')
        a = np.array(im)[:, :, ::-1].copy(); a[:, :18] = bgr(BARS.get(l[1], '#ff5f3f')); out.append(a)
    return out
def crawl():
    ft = ImageFont.truetype(J5, 30); parts = []; x = 0
    for t in TICKER: parts.append((x, t)); x += int(ft.getlength(t)) + 92
    im = Image.new('RGB', (x, 52), '#0b1533'); d = ImageDraw.Draw(im)
    for px, t in parts: d.ellipse((px + 30, 20, px + 42, 32), fill='#ffb81f'); d.text((px + 62, 26), t, font=ft, fill='#ffeecb', anchor='lm')
    a = np.array(im)[:, :, ::-1].copy(); return np.concatenate([a, a[:, :W]], 1), x
def fb(k):
    a = cv2.imread(f'/tmp/news/frogs/{k}.png', -1); ys, xs = np.where(a[:, :, 3] > 8); a = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; z = 262 / a.shape[0]; return cv2.resize(a, (round(a.shape[1] * z), 262), interpolation=cv2.INTER_AREA)
# ---- fafolab's band, on a stage this shape. 'from the top' is the count-in, then the last four bars
CLIP = 13.2
def band():
    import importlib.util; sp = importlib.util.spec_from_file_location('bandfilm', '/tmp/live/renderer/band/film.py'); B = importlib.util.module_from_spec(sp); sp.loader.exec_module(B); os.chdir(os.path.dirname(HERE))
    st = np.zeros((SH, W, 3), np.uint8); st[:] = bgr('#79d3bd'); cv2.ellipse(st, (W // 2, 330), (700, 330), 0, 180, 360, bgr('#97e0ce'), -1, cv2.LINE_AA); st[330:348] = SUN; st[348:470] = bgr('#33488f'); st[470:] = INK
    XS = (150, 420, 690, 960); GX, CW = 60, 73; big_ = ImageFont.truetype(J7, 52)
    def go(t, hop, arg, at, ln):
        im = st.copy(); f = int(round((at - .2 - BLEAD) * 30)); f = f if f < 64 else f + 128; f = max(0, min(B.TOTAL - 1, f)); step = ((f - 64) % 64) // 4 if 64 <= f < B.END else -1; bar = (f - 64) // 64
        for r, (k, name, spx, c, word) in enumerate(B.WHO):
            h = B.last(k, f) if f >= 64 else None; d = f - h[0] if h and h[0] >= (192 if f >= 192 else 0) else 99; hp = 22 if d < 3 else 8 if d < 4 else 0; y = 330 - 256 - hp; Over(spx).on(im, XS[r], y)
            if d < 7: Z_ = Image.fromarray(im); ImageDraw.Draw(Z_).text((XS[r] + 128, 330 - 262 - d * 2), word, font=big_, fill=INK, anchor='ms'); im = np.array(Z_)
            for s_ in range(16):
                on = 0 <= bar < 6 and any(q[1] == s_ and q[2] == bar for q in B.HITS[k]); x = GX + s_ * CW; cv2.rectangle(im, (x, 478 + r * 19), (x + CW - 7, 478 + r * 19 + 13), (CREAM if s_ == step else c) if on else bgr('#22356f'), -1)
        d = f % 16; ly = 470 - 256 - ((14 if d < 3 else 5 if d < 4 else 0) if f < B.END else 0); Over(B.LEAD[:470 - ly]).on(im, 556, ly); up = d < 5 and f < B.END; cv2.line(im, (556 + 196, ly + 190), (556 + 288, ly + (96 if up else 172)), CREAM, 7, cv2.LINE_AA)
        return im
    return go
BAND = next((i for i, l in enumerate(LINES) if l[0] == 'band'), 0); BLEAD = SPAN[BAND][1] - SPAN[BAND][0] + .12
# ---- the sets
def sets():
    S = {}; f = lambda *a: cast(*a, 9); solid = lambda k: png(k)[:, :, :3].copy()
    anchor = f('crt-bsod', 'red', 'tie-black-on-white', 'square-black'); lips = f('lips', 'teal', 'none', 'square-black'); surf = f('wave', 'orange', 'sunset', 'square-blue'); cloud = f('cloud', 'bluegrey', 'tie-red', 'square-black'); moon = f('moon', 'purple', 'none', 'square-yellow-saturated'); bars = f('chart-bars', 'computerblue', 'tie-black-on-white', 'square-red'); robot = f('robot', 'gold', 'tie-black-on-white', 'square-black'); fir = f('fir', 'red', 'none', 'square-yellow-saturated')
    gavel = cast('gavel', 'grayscale-7', 'bling-gold-ingot', 'square-black', 7); pizza = cast('pizza', 'red', 'tie-red', 'square-green-blue-multi', 7); mail = cast('mailbox', 'gold', 'tie-red', 'square-black', 11)
    P = {}
    def panel(k):
        if k not in P: a = png('p_' + k)[:, :, :3]; q = np.zeros((a.shape[0] + 32, a.shape[1] + 32, 4), np.uint8); q[14:, 14:] = (*DEEP, 110); q[:-12, :-12] = (*CREAM, 255); q[10:10 + a.shape[0], 10:10 + a.shape[1], :3] = a; q[10:10 + a.shape[0], 10:10 + a.shape[1], 3] = 255; P[k] = Over(q)
        return P[k]
    desk = solid('desk'); NEXT = {'8': 'next0', '12': 'next1', '311': 'next2', '528': 'next3'}
    def d(t, hop, arg, at, ln):
        im = desk.copy(); anchor.on(im, 156, 152 - 9 * hop); k = NEXT.get(arg, arg); slide = 0 if arg in ('12', '311', '528') else ease(clip(1 - at / .4)); panel(k).on(im, 600 + 720 * slide, 36); return im
    S['desk'] = S['mail'] = S['next'] = d
    court = solid('court'); never, warm, home = Over('b_never'), Over('b_warm'), Over('b_home')
    def c(t, hop, arg, at, ln):
        im = court.copy(); lips.on(im, 100, 182 - 9 * hop); gavel.on(im, 566, 170 + (0 if int(t * .7) % 5 else -7)); pizza.on(im, 928, 134 - (7 if arg.startswith('pizza') and at < .5 and int(at * 12) % 2 == 0 else 0))
        if arg == 'pizza': (never if at < C1 else warm).on(im, 456 if at < C1 else 520, 6)
        if arg == 'pizza2': home.on(im, 500, 6)
        return im
    i = [k for k, l in enumerate(LINES) if l[0] == 'court:pizza']; C1 = SPAN[i[1]][0] - SPAN[i[0]][0] if len(i) > 1 else 99; S['court'] = c
    beach = solid('beach'); sand = Over('sand'); FACT = {k: Over('f_' + k) for k in ('feet', 'water', 'tide', 'rip', '53')}; X = np.arange(-8, W + 9, 8)
    def b(t, hop, arg, at, ln):
        im = beach.copy()
        for y, a, k, sp, wv, th in ((344, 3, bgr('#5b7fd8'), 14, 190, 3), (372, 5, SKY, -20, 230, 4), (404, 7, CREAM, 26, 280, 6), (440, 9, (255, 255, 255), -34, 330, 9)):
            yy = y + a * np.sin((X + sp * t * 2.2) / wv * 2 * np.pi) + 5 * math.sin(t * .9 + y); cv2.polylines(im, [np.stack([X, yy], 1).round().astype(np.int32)], False, k, th, cv2.LINE_AA)
        if int(t * 1.1) % 2 == 0:
            for q in range(3): cv2.circle(im, (1044 + q * 62, 52 + q * 10), 6, CORAL, -1, cv2.LINE_AA)
        sand.on(im, 0, 0); surf.on(im, 74, 204 - 9 * hop)
        if arg in FACT: FACT[arg].on(im, 470 + 800 * ease(clip(1 - at / .35)), 40)
        return im
    S['beach'] = b; OUTW = {k: solid(v) for k, v in (('out', 'win_a'), ('birds', 'win_b')) if os.path.exists(f'/tmp/news/pl/{v}.png')}; win = solid('window'); frame = Over('frame'); hat = png('hat')
    def w(t, hop, arg, at, ln):
        if arg in OUTW: im = OUTW[arg].copy(); cloud.on(im, 86, 182 - 9 * hop); return im
        im = win.copy()
        for q in range(9):
            x = (q * 137 + t * 620 * (1 + q % 3 * .3)) % 1100 + 380; y = 80 + (q * 83) % 270; cv2.line(im, (int(x), y), (int(x) - 90, y + 6), bgr('#4a62b3'), 3, cv2.LINE_AA)
        if arg == 'hat':
            p = at / 2.5; x = 380 + (1 - p) * 980; y = 120 + 70 * math.sin(p * 7) + 60 * p; m = cv2.getRotationMatrix2D((100, 48), 26 * math.sin(p * 9), 1); m[0, 2] += 30; m[1, 2] += 60; r = cv2.warpAffine(hat, m, (260, 216), flags=cv2.INTER_LINEAR); Over(r).on(im, x - 130, y - 60)
            im[:, :440] = win[:, :440]; im[:, 1240:] = win[:, 1240:]
        frame.on(im, 0, 0); im[454:] = win[454:]; cloud.on(im, 86, 182 - 9 * hop)
        if arg == '': FACT['53'].on(im, 560, 214 + 500 * ease(clip(1 - at / .4)))
        return im
    S['window'] = w; sky = solid('sky'); MT = [Over(f'm{k}') for k in range(4)]
    def m(t, hop, arg, at, ln):
        im = sky.copy(); moon.on(im, 120, 140 + 12 * math.sin(t * 1.3) - 9 * hop); q = min(3, ln); MT[q].on(im, 900 - 236, 292 - 130 + 16, 256 * clip((at - q_at[q]) / .25)); return im
    q0 = [k for k, l in enumerate(LINES) if l[0] == 'moon']; q_at = [SPAN[k][0] - SPAN[q0[0]][0] for k in q0]; S['moon'] = m
    market = solid('market'); mk, scale, own, claim = Over('mk'), Over('scale'), Over('own'), Over('claim')
    def n(t, hop, arg, at, ln):
        im = market.copy(); bars.on(im, 70, 182 - 9 * hop)
        if arg == '':
            k = ease(clip((at - 2.6) / 1.4)); h0 = round(330 * MK['a'][2] / MK['b'][2]); h1 = round(h0 + (330 - h0) * k); cv2.rectangle(im, (470, 452 - h0), (640, 452), bgr('#33488f'), -1); cv2.rectangle(im, (700, 452 - h1), (870, 452), CORAL, -1)
            for x, s1, s2 in ((555, MK['a'][0], MK['a'][1]), (785, MK['b'][0], MK['b'][1])): LAB[s1].on(im, x - LAB[s1].w // 2, 392); LAB[s2].on(im, x - LAB[s2].w // 2, 420)
            mk41.on(im, 900, 60, 256 * clip((at - 3.6) / .4))
        elif arg in LBL: LBL[arg].on(im, 440, 54 + 520 * ease(clip(1 - at / .4)))
        elif arg == 'goal': scale.on(im, 420, 44)
        else: (claim if arg == 'claim' else own).on(im, 440, 70 + 520 * ease(clip(1 - at / .4)))
        return im
    LAB = {}; LBL = {k: Over(k) for k in ('lab1', 'lab2', 'lab3') if os.path.exists(f'/tmp/news/pl/{k}.png')}
    for s in MK['a'][:2] + MK['b'][:2]: ft = ImageFont.truetype(J7, 25); q = Image.new('RGBA', (int(ft.getlength(s)) + 6, 34)); ImageDraw.Draw(q).text((3, 17), s, font=ft, fill='#ffeecb', anchor='lm'); LAB[s] = Over(np.array(q)[:, :, [2, 1, 0, 3]])
    ft = ImageFont.truetype(J7, 98); q = Image.new('RGBA', (360, 150)); ImageDraw.Draw(q).text((4, 80), MK['pct'], font=ft, fill='#ffb81f', anchor='lm'); mk41 = Over(np.array(q)[:, :, [2, 1, 0, 3]]); S['market'] = n
    wait = solid('wait'); sign = Over('sign'); SIT = [Over(cv2.resize(fb(k), None, fx=z, fy=z, interpolation=cv2.INTER_AREA)) for k, z in ((1684, 1), (222, 1), (2222, 1))]
    def wt(t, hop, arg, at, ln):
        im = wait.copy()
        for f_, x, tall, h in ((SIT[0], 70, 0, 0), (SIT[1], 570, 1, hop), (SIT[2], 1070, 0, 0)): f_.on(im, x, 384 - f_.h - 9 * h)
        if arg == 'saved':
            for x in (342, 842): sign.on(im, x, 250 - 30 * (1 - ease(clip(at / .25))), 256 * clip(at / .2))
        return im
    S['wait'] = wt; S['band'] = band()
    lab = solid('lab'); late = png('late')
    def r(t, hop, arg, at, ln):
        im = lab.copy(); robot.on(im, 90, 182 - 9 * hop)
        if arg == 'order' and at > 1.5: k = clip((at - 1.5) / .14); z = 1 + 1.1 * (1 - k); a = cv2.resize(late, None, fx=z, fy=z); Over(a).on(im, 1010 - a.shape[1] / 2, 372 - a.shape[0] / 2 + (4 if .14 < at - 1.5 < .24 else 0), 256 * k)
        return im
    S['lab'] = r; pond = solid('pond'); FR = [Over(cv2.resize(cv2.imread(f'/tmp/news/frogs/{k}.png', -1), (z, z), interpolation=cv2.INTER_AREA)) for k, z in ((222, 250), (1684, 250), (2222, 250), (1710, 330))]
    def g(t, hop, arg, at, ln):
        im = pond.copy()
        for q in range(7): x = (q * 211 + 40 * math.sin(t * .5 + q)) % 1200; y = 330 + (q * 67) % 170; cv2.line(im, (int(x), y), (int(x) + 70, y), bgr('#3a9a82'), 3, cv2.LINE_AA)
        for k, (f_, x, y) in enumerate(((FR[0], 380, 162), (FR[1], 640, 190), (FR[2], 930, 150))): f_.on(im, x, y + (-6 if (int(t * 1.3) + k * 2) % 7 == 0 else 0))
        FR[3].on(im, 40, 156 - 8 * hop); return im
    S['pond'] = g; room = solid('room'); D = json.load(open('/tmp/treefilm/pts.json')); cx, top, th = 920, 66, 384; tw = th * .42
    for y0, y1, a, q in reversed(D['tiers']):
        for k, s in ((bgr('#1c7a68'), -1), (bgr('#155f55'), 1)): cv2.fillPoly(room, [np.round(np.array([(cx, top + y0 * th), (cx + s * a * tw, top + y0 * th), (cx + s * q * tw, top + y1 * th), (cx, top + y1 * th)]) * 16).astype(np.int32)], k, cv2.LINE_AA, 4)
    for x, ww, hh, k in ((-74, 26, 17, CORAL), (-46, 15, 22, SKY), (-29, 18, 11, SUN), (12, 20, 20, PINK), (35, 27, 13, CREAM), (64, 14, 18, bgr('#79d3bd'))): u = tw * .01; cv2.rectangle(room, (round(cx + x * u), round(470 - hh * u)), (round(cx + (x + ww) * u), 469), k, -1)
    pts = sorted(((cx + x * tw, top + y * th, [SUN, PINK, CORAL][k]) for x, y, k in D['p']), key=lambda p: -p[1]); st = [(cx + math.cos(i * math.pi / 8 - math.pi / 2) * q, top - 12 + math.sin(i * math.pi / 8 - math.pi / 2) * q) for i in range(16) for q in [44 * (.2 if i % 2 else .55 if i % 4 else 1)]]; state = {'n': 0, 'im': room.copy()}
    num = ImageFont.truetype(J7, 120)
    def e(t, hop, arg, at, ln):
        n_ = round(len(pts) * clip((t - .5) / 6.5))
        if n_ < state['n']: state.update(n=0, im=room.copy())
        for x, y, k in pts[state['n']:n_]: cv2.circle(state['im'], (round(x * 16), round(y * 16)), 38, k, -1, cv2.LINE_AA, 4)
        state['n'] = n_; im = state['im'].copy()
        for i, (x, y, k) in enumerate(pts[:n_]):
            if (i * 2654435761 >> 7) % 11 == int(t * 2.6) % 11: cv2.circle(im, (round(x * 16), round(y * 16)), 40, (226, 246, 255), -1, cv2.LINE_AA, 4)
        cv2.fillPoly(im, [np.round(np.array(st) * 16).astype(np.int32)], CREAM, cv2.LINE_AA, 4); fir.on(im, 90, 182 - 9 * hop); q = Image.fromarray(im[40:190, 400:760]); ImageDraw.Draw(q).text((8, 70), f'{n_:,}', font=num, fill=CREAM, anchor='lm'); im[40:190, 400:760] = np.array(q); return im
    S['tree'] = e; return S, mail
def main(mode):
    S, mail = sets(); hop = loud(); cap = words(); strip, SL = crawl(); title, end = (png(k)[:, :, :3] for k in ('title', 'end')); dark = np.zeros_like(title); dark[:] = INK; first = {}
    for i, l in enumerate(LINES): first.setdefault((l[0], sum(1 for k in range(1, i + 1) if LINES[k][0] != LINES[k - 1][0])), i)
    run = [0]; 
    for k in range(1, len(LINES)): run.append(run[-1] + (LINES[k][0] != LINES[k - 1][0]))
    begin = {}; [begin.setdefault(r, SPAN[i][0]) for i, r in enumerate(run)]
    def frame(i):
        t = i / FPS
        if t < 8:
            k = ease(clip((t - .5) / .7)); im = dark.copy(); x = int(W * k); im[:, :x] = title[:, :x]
            if t < 2.6: im[380:] = np.where(np.arange(W)[None, :, None] < W * ease(clip((t - 2.0) / .5)), title[380:], dark[380:])
        elif t >= DONE:
            k = ease(clip((t - DONE) / .5)); im = end.copy(); mail.on(im, 890, 720 - 352 - (11 if int((t - DONE) * 2) % 4 == 0 else 0))
            if t > T - .5: im = cv2.addWeighted(im, 1 - ease((t - T + .5) * 2), dark, ease((t - T + .5) * 2), 0)
        else:
            sg = next(s for s in SEGS if s[0] <= t < s[1]) if t >= SEGS[0][0] else SEGS[0]; ln = max([k for k in range(sg[3], sg[4] + 1) if SPAN[k][0] - .2 <= t] or [sg[3]]); arg = (LINES[ln][0].split(':') + [''])[1]; im = np.empty((H, W, 3), np.uint8)
            im[:SH] = S[sg[2]](t - sg[0], int(hop[i]), arg, max(0, t - begin[run[ln]] + .2), ln - sg[3]); im[SH:668] = cap[ln]; o = int((t - 8) * 118) % SL; im[668:] = strip[:, o:o + W]
            k = (t - sg[0]) / .24  # the cut: a cream bar goes across
            if k < 1 and prev[0] is not None and sg is not SEGS[0]: x = int(W * ease(k)); im[:SH, x:] = prev[0][:SH, x:]; cv2.rectangle(im, (x - 14, 0), (x + 14, SH - 1), CREAM, -1)
            elif k >= 1: prev[0] = im
        return im
    prev = [None]
    if mode == 'check':
        want = [90] + [int((SPAN[k][0] + min(2.6, (SPAN[k][1] - SPAN[k][0]) * .85)) * FPS) for k in range(len(LINES))] + [int((SPAN[BAND][0] + q) * FPS) for q in (2.2, 4.2, 6.4, 9.1, 13.2)] + [int((DONE + 3) * FPS)]; out = []
        for i in want: prev[0] = None; out.append(cv2.resize(frame(min(i, T * FPS - 1)), (320, 180), interpolation=cv2.INTER_AREA))
        while len(out) % 8: out.append(np.zeros((180, 320, 3), np.uint8))
        cv2.imwrite('/tmp/news/check.png', np.vstack([np.hstack(out[i:i + 8]) for i in range(0, len(out), 8)])); print('done at', round(DONE, 1), 'pauses x', round(STRETCH, 2), 'segs', len(SEGS)); return
    a = time.time(); p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', '30', '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-profile:v', 'high', '-level', '4.0', '-preset', 'veryfast', '-crf', '20', '-maxrate', '4M', '-bufsize', '8M', '-bf', '0', '-g', '90', '-keyint_min', '90', '-sc_threshold', '0', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '/tmp/news/v.tmp.mp4'], stdin=subprocess.PIPE)
    for i in range(T * FPS): p.stdin.write(frame(i).tobytes())
    p.stdin.close(); assert p.wait() == 0; os.rename('/tmp/news/v.tmp.mp4', '/tmp/news/v.mp4'); print(T * FPS, 'frames', round(time.time() - a, 1), 's', round(os.path.getsize('/tmp/news/v.mp4') / 1e6, 1), 'MB')
if __name__ == '__main__': main(sys.argv[1])
