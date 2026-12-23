"""puts the show together, in either language: who's talking, what's behind them, and the words.   SHOW=zh python3 show.py check | film"""
import os, sys, math, json, subprocess, time
import numpy as np, cv2, soundfile as sf
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(os.path.dirname(HERE)); sys.path[:0] = [os.path.dirname(HERE), HERE]
import folk
from voice import path, SHOW, W_
LINES, CAST, TICKER, BARS, MK = W_.LINES, W_.CAST, W_.TICKER, W_.BARS, W_.MK; OUT = f'/tmp/early/{SHOW}'; ZH = SHOW == 'zh'
W, H, SH, FPS, T = 1280, 720, 556, 30, 360
J7, J5 = '/home/claude/pc-two/public/printer/type/jost-700.ttf', '/home/claude/pc-two/public/printer/type/jost-500.ttf'
N7, N5 = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', '/usr/share/fonts/opentype/noto/NotoSansCJK-Medium.ttc'
F7 = lambda z: ImageFont.truetype(N7, z, index=2) if ZH else ImageFont.truetype(J7, z)
F5 = lambda z: ImageFont.truetype(N5, z, index=2) if ZH else ImageFont.truetype(J5, z)
bgr = lambda h: (int(h[5:7], 16), int(h[3:5], 16), int(h[1:3], 16)); INK, CREAM, SUN, CORAL, PINK, SKY = map(bgr, ('#13204d', '#ffeecb', '#ffb81f', '#ff5f3f', '#ff9fb0', '#8fb4ff')); DEEP = bgr('#0b1533')
ease = lambda k: k * k * (3 - 2 * k); clip = lambda v: max(0., min(1., v))
def png(k): a = cv2.imread(f'{OUT}/pl/{k}.png', cv2.IMREAD_UNCHANGED); return a if a.shape[2] == 4 else np.dstack([a, np.full(a.shape[:2], 255, np.uint8)])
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
        s = l[3] or (l[2] if ZH else l[2].lower())
        for z in ((44, 41, 38, 35) if ZH else (43, 40, 37, 34)):
            ft = f.setdefault(z, F7(z)); fits = lambda t: ft.getlength(t) <= 1186
            if fits(s): L = [s]; break
            cuts = [i for i in range(1, len(s)) if s[i - 1] in '，。、：？ ' ] if ZH else [i for i in range(1, len(s)) if s[i - 1] == ' ']
            two = [(s[:i].rstrip(), s[i:].lstrip()) for i in cuts]; two = [q for q in two if fits(q[0]) and fits(q[1])]
            if two: L = list(min(two, key=lambda q: max(ft.getlength(q[0]), ft.getlength(q[1])))); break
        else: raise SystemExit('too wide: ' + s)
        im = Image.new('RGB', (W, 112), '#ffeecb'); d = ImageDraw.Draw(im); h = z * (1.2 if ZH else 1.08); y0 = 56 - h * (len(L) - 1) / 2
        for k, t in enumerate(L): d.text((50, y0 + k * h), t, font=ft, fill='#13204d', anchor='lm')
        a = np.array(im)[:, :, ::-1].copy(); a[:, :18] = bgr(BARS.get(l[1], '#ff5f3f')); out.append(a)
    return out
def crawl():
    ft = F5(28 if ZH else 30); parts = []; x = 0
    for t in TICKER: parts.append((x, t)); x += int(ft.getlength(t)) + 92
    im = Image.new('RGB', (x, 52), '#0b1533'); d = ImageDraw.Draw(im)
    for px, t in parts: d.ellipse((px + 30, 20, px + 42, 32), fill='#ffb81f'); d.text((px + 62, 26), t, font=ft, fill='#ffeecb', anchor='lm')
    a = np.array(im)[:, :, ::-1].copy(); return np.concatenate([a, a[:, :W]], 1), x
def level():
    """how loud it is, from 0 to 1, once a frame"""
    e = np.zeros(T * FPS)
    for (a, b), l in zip(SPAN, LINES):
        x, sr = sf.read(path(l[1], l[2])); n = sr // FPS; m = len(x) // n; r = np.sqrt((x[:m * n].reshape(m, n) ** 2).mean(1)); r /= np.percentile(r, 95) + 1e-9; i = int(round(a * FPS)); e[i:i + m] = np.maximum(e[i:i + m], np.minimum(1, r[:len(e) - i]))
    return e
# ---- the sets
def sets(LV):
    S = {}; f = lambda *a: cast(*a, 11); solid = lambda k: png(k)[:, :, :3].copy(); FL = 452; mail = f('mailbox', 'gold', 'tie-red', 'square-black')
    host = f(*W_.HOST); mouse = f('mouse', 'computerblue', 'tie-red', 'square-black'); bars = f('chart-bars', 'computerblue', 'tie-black-on-white', 'square-red'); cloud = f('cloud', 'bluegrey', 'tie-red', 'square-black'); surf = f('wave', 'orange', 'sunset', 'square-blue'); moon = f('moon', 'purple', 'none', 'square-yellow-saturated')
    P = {}; pat = np.random.default_rng(4).uniform(.35, 1, 26)
    def meter(im, t, c, x0=880, y1=542):
        """a row of bars that listens to whoever's talking"""
        v = LV[min(len(LV) - 1, max(0, int(NOW[0] * FPS)))]
        for q in range(26): h = int(5 + 56 * v * pat[q] * (.6 + .4 * math.sin(NOW[0] * 11 + q * 1.7))); im[y1 - h:y1, x0 + q * 14:x0 + q * 14 + 9] = c
    def panel(k):
        if k not in P: a = png('p_' + k)[:, :, :3]; q = np.zeros((a.shape[0] + 32, a.shape[1] + 32, 4), np.uint8); q[14:, 14:] = (*DEEP, 110); q[:-12, :-12] = (*CREAM, 255); q[10:10 + a.shape[0], 10:10 + a.shape[1], :3] = a; q[10:10 + a.shape[0], 10:10 + a.shape[1], 3] = 255; P[k] = Over(q)
        return P[k]
    stand = lambda im, who, hop, x=110: who.on(im, x, FL - 352 - 11 * hop)
    desk = solid('desk')
    def d(t, hop, arg, at, ln):
        im = desk.copy(); stand(im, host, hop); panel(arg).on(im, 594 + (0 if arg[:5] == 'names' and arg != 'names0' else 720 * ease(clip(1 - at / .4))), 32); meter(im, t, SUN); return im
    S['desk'] = d
    market = solid('market'); LBL = {k: Over(k) for k in ('lab1', 'lab2', 'lab3', 'own')}; scale = Over('scale'); LAB = {}
    for s in MK['a'][:2] + MK['b'][:2] + (MK['pct'],): ft = F7(66 if s == MK['pct'] else 26); q = Image.new('RGBA', (int(ft.getlength(s)) + 6, 100 if s == MK['pct'] else 38)); ImageDraw.Draw(q).text((3, q.height // 2), s, font=ft, fill='#ffb81f' if s == MK['pct'] else '#ffeecb', anchor='lm'); LAB[s] = Over(np.array(q)[:, :, [2, 1, 0, 3]])
    def n(t, hop, arg, at, ln):
        im = market.copy(); stand(im, bars, hop, 80)
        if arg == '':
            k = ease(clip((at - 3.6) / 1.2)); h0 = round(330 * MK['a'][2] / MK['b'][2]); h1 = round(h0 + (330 - h0) * k); cv2.rectangle(im, (500, 440 - h0), (670, 440), bgr('#33488f'), -1); cv2.rectangle(im, (720, 440 - h1), (890, 440), CORAL, -1)
            for x, s1, s2 in ((585, MK['a'][0], MK['a'][1]), (805, MK['b'][0], MK['b'][1])): LAB[s1].on(im, x - LAB[s1].w // 2, 372 if h0 > 70 or x > 700 else 440 - h0 - 76); LAB[s2].on(im, x - LAB[s2].w // 2, 402 if h0 > 70 or x > 700 else 440 - h0 - 42)
            LAB[MK['pct']].on(im, 930, 60, 256 * clip((at - 6.6) / .4))
        elif arg == 'goal': scale.on(im, 420, 42)
        else: LBL[arg].on(im, 440, 44 + 520 * ease(clip(1 - at / .4)))
        return im
    S['market'] = n; sky = solid('sky'); MT = [Over(f'm{k}') for k in range(4)]; q0 = [k for k, l in enumerate(LINES) if l[0] == 'moon']; q_at = [SPAN[k][0] - SPAN[q0[0]][0] for k in q0]
    def m(t, hop, arg, at, ln):
        im = sky.copy(); moon.on(im, 110, 96 + 12 * math.sin(t * 1.3) - 11 * hop); q = min(3, ln); MT[q].on(im, 880 - 236, 278 - 130 + 10, 256 * clip((at - q_at[q]) / .25)); return im
    S['moon'] = m
    ART = {k: cv2.imread(f'{OUT}/pl/y_{k}.jpg') for k in ('YC01', 'YC02', 'YC03', 'YC04', 'YC06', 'YC07', 'YC08', 'YC09')}; WORD = {k: solid('yt_' + k) for k in ART}; club, fine = solid('yclub'), solid('yfine')
    def y(t, hop, arg, at, ln):
        if arg == 'club': return club.copy()
        if arg == 'fine': return fine.copy()
        k = ease(clip(at / .3)); im = np.empty((SH, W, 3), np.uint8); im[:] = WORD[arg][SH - 4, 4]; a = int(SH * (1 - k)); im[:, :SH - a] = ART[arg][:, a:]; o = int((W - SH) * (1 - k)); im[:, SH + o:] = WORD[arg][:, :W - SH - o]; im[:, SH - 3:SH + 3] = CREAM; return im
    S['yoga'] = y; tez = solid('tez'); CARD = {k: Over('t_' + k) for k in ('objkt', 'top', 'knock', 'aka', 'cats')}; CZ = 5; fineb, gir = Over('b_fine'), Over('giraffe')
    CATS = [cast(h_, b_, 'none', g_, CZ) for h_, b_, g_ in (('cat', 'red', 'square-black'), ('cat', 'teal', 'square-red'), ('cat', 'gold', 'square-blue'), ('tiger', 'computerblue', 'square-black'), ('cat', 'purple', 'square-yellow-saturated'), ('cat', 'green', 'square-watermelon'), ('cat', 'magenta', 'square-black'))]
    tag = {}
    for k in ('saber', 'giraffe'): s = TEXT[k]; ft = F7(30); q = Image.new('RGBA', (int(ft.getlength(s)) + 28, 46), '#c92c12'); ImageDraw.Draw(q).text((14, 23), s, font=ft, fill='#ffeecb', anchor='lm'); tag[k] = Over(np.array(q)[:, :, [2, 1, 0, 3]])
    c0 = [k for k, l in enumerate(LINES) if l[0] == 'tezos:cats']; c_at = [SPAN[k][0] - SPAN[c0[0]][0] for k in c0]
    def z(t, hop, arg, at, ln):
        im = tez.copy(); sh = 0
        if arg == 'cats':
            CARD['cats'].on(im, 516, 34); k = sum(at - .2 >= q - .05 for q in c_at) - 1
            for i in range(min(7, int(at / .16))): x = 522 + (i % 4) * 148; yy = 34 + (190 if i < 4 else 383) - 32 * CZ; CATS[i].on(im, x, yy - (5 if int(t * 2 + i) % 5 == 0 else 0))
            if k == 1: fineb.on(im, 292, 4); sh = round(3 * math.sin(t * 60))
            if k == 2: tag['saber'].on(im, 522 + 3 * 148 + 80 - tag['saber'].w // 2, 34 + 196)
            if k >= 3: gir.on(im, 1120, 34 + 383 - 368); tag['giraffe'].on(im, 1108 - tag['giraffe'].w, 34 + 326)
        else: CARD[arg].on(im, 516 + 780 * ease(clip(1 - at / .4)), 34)
        stand(im, mouse, hop, 110 + sh); return im
    S['tezos'] = z; OUTW = {k: solid(v) for k, v in (('out', 'win_a'), ('birds', 'win_b'), ('seeds', 'win_seeds'), ('note', 'win_note')) if os.path.exists(f'{OUT}/pl/{v}.png')}
    def w(t, hop, arg, at, ln): im = OUTW[arg].copy(); stand(im, cloud, hop, 60); return im
    S['window'] = w; beach = solid('beach'); sand = Over('sand'); FACT = {'tide': Over('f_tide')}; X = np.arange(-8, W + 9, 8)
    def b(t, hop, arg, at, ln):
        im = beach.copy()
        for yy_, a, k, sp, wv, th in ((344, 3, bgr('#5b7fd8'), 14, 190, 3), (372, 5, SKY, -20, 230, 4), (404, 7, CREAM, 26, 280, 6), (440, 9, (255, 255, 255), -34, 330, 9)):
            yy = yy_ + a * np.sin((X + sp * t * 2.2) / wv * 2 * np.pi) + 5 * math.sin(t * .9 + yy_); cv2.polylines(im, [np.stack([X, yy], 1).round().astype(np.int32)], False, k, th, cv2.LINE_AA)
        if int(t * 1.1) % 2 == 0:
            for q in range(3): cv2.circle(im, (1044 + q * 62, 52 + q * 10), 6, CORAL, -1, cv2.LINE_AA)
        sand.on(im, 0, 0); surf.on(im, 74, 140 - 11 * hop)
        if arg in FACT: FACT[arg].on(im, 500 + 800 * ease(clip(1 - at / .35)), 60)
        return im
    S['beach'] = b; ask = solid('ask'); who = cast(*W_.RIDDLE, 13); QW = {k: Over('q_' + k) for k in ('q', 'hint', 'win')}
    def qz(t, hop, arg, at, ln):
        im = ask.copy(); who.on(im, 100, 458 - 416 - (6 if int(t * 1.6) % 4 == 0 else 0)); QW[arg].on(im, 610 + 700 * ease(clip(1 - at / .3)), 30); return im
    S['quiz'] = qz; return S, mail
def bug():
    """the channel's mark, top right, on everything"""
    s = TEXT['chan']; ft = F7(24); w = int(ft.getlength(s)) + 58; q = Image.new('RGBA', (w * 2, 88)); d = ImageDraw.Draw(q); d.rounded_rectangle((0, 0, w * 2 - 1, 87), 44, fill=(11, 21, 51, 205)); d.ellipse((26, 32, 50, 56), fill='#ff5f3f'); q = q.resize((w, 44), Image.LANCZOS); ImageDraw.Draw(q).text((36, 22), s, font=ft, fill='#ffeecb', anchor='lm'); return Over(np.array(q)[:, :, [2, 1, 0, 3]])
NOW = [0.]; TEXT = __import__('text_' + SHOW).X
class Clip:
    """a finished commercial, one frame at a time. it gets the whole screen, like on television"""
    def __init__(s, k): s.v = cv2.VideoCapture(f'/tmp/spots/{k}/v.mp4'); s.n = int(s.v.get(cv2.CAP_PROP_FRAME_COUNT)); s.i = -1; s.im = None; assert s.n == 900, (k, s.n)
    def at(s, i):
        i = max(0, min(s.n - 1, i))
        if i == s.i: return s.im.copy()
        if i != s.i + 1: s.v.set(cv2.CAP_PROP_POS_FRAMES, i)
        ok, im = s.v.read(); assert ok, i; s.i, s.im = i, im; return im.copy()
CLIPS = {}
def main(mode):
    LV = level(); S, mail = sets(LV); mark = bug(); hop = loud(); cap = words(); strip, SL = crawl(); title, end = (png(k)[:, :, :3] for k in ('title', 'end')); dark = np.zeros_like(title); dark[:] = INK; first = {}
    for i, l in enumerate(LINES): first.setdefault((l[0], sum(1 for k in range(1, i + 1) if LINES[k][0] != LINES[k - 1][0])), i)
    run = [0]; 
    for k in range(1, len(LINES)): run.append(run[-1] + (LINES[k][0] != LINES[k - 1][0]))
    begin = {}; [begin.setdefault(r, SPAN[i][0]) for i, r in enumerate(run)]
    def frame(i):
        t = i / FPS; NOW[0] = t
        if t < 8:
            k = ease(clip((t - .5) / .7)); im = dark.copy(); x = int(W * k); im[:, :x] = title[:, :x]
            if t < 2.6: im[380:] = np.where(np.arange(W)[None, :, None] < W * ease(clip((t - 2.0) / .5)), title[380:], dark[380:])
        elif t >= DONE:
            k = ease(clip((t - DONE) / .5)); im = end.copy(); mail.on(im, 900, 720 - 352 - (11 if int((t - DONE) * 2) % 4 == 0 else 0))
            if t > T - .5: im = cv2.addWeighted(im, 1 - ease((t - T + .5) * 2), dark, ease((t - T + .5) * 2), 0)
        else:
            sg = next(s for s in SEGS if s[0] <= t < s[1]) if t >= SEGS[0][0] else SEGS[0]; ln = max([k for k in range(sg[3], sg[4] + 1) if SPAN[k][0] - .2 <= t] or [sg[3]]); arg = (LINES[ln][0].split(':') + [''])[1]
            if sg[2] == 'spot':
                if arg not in CLIPS: CLIPS[arg] = Clip(arg)
                im = CLIPS[arg].at(int(round((t - SPAN[ln][0]) * FPS))); prev[0] = im; return im
            im = np.empty((H, W, 3), np.uint8)
            im[:SH] = S[sg[2]](t - sg[0], int(hop[i]), arg, max(0, t - begin[run[ln]] + .2), ln - sg[3]); im[SH:668] = cap[ln]; o = int((t - 8) * 118) % SL; im[668:] = strip[:, o:o + W]
            if sg[2] != 'yoga': mark.on(im, 18, 14)
            k = (t - sg[0]) / .24  # the cut: a cream bar goes across
            if k < 1 and prev[0] is not None and sg is not SEGS[0]: x = int(W * ease(k)); im[:SH, x:] = prev[0][:SH, x:]; cv2.rectangle(im, (x - 14, 0), (x + 14, SH - 1), CREAM, -1)
            elif k >= 1: prev[0] = im
        return im
    prev = [None]
    if mode == 'check':
        want = [90] + [int((SPAN[k][0] + min(2.6, (SPAN[k][1] - SPAN[k][0]) * .85)) * FPS) for k in range(len(LINES))] + [int((DONE + 3) * FPS)]; out = []
        for i in want: prev[0] = None; out.append(cv2.resize(frame(min(i, T * FPS - 1)), (320, 180), interpolation=cv2.INTER_AREA))
        while len(out) % 8: out.append(np.zeros((180, 320, 3), np.uint8))
        cv2.imwrite('/tmp/early/check.png', np.vstack([np.hstack(out[i:i + 8]) for i in range(0, len(out), 8)])); print('done at', round(DONE, 1), 'pauses x', round(STRETCH, 2), 'segs', len(SEGS)); return
    a = time.time(); p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', '30', '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-profile:v', 'high', '-level', '4.0', '-preset', 'veryfast', '-crf', '20', '-maxrate', '4M', '-bufsize', '8M', '-bf', '0', '-g', '90', '-keyint_min', '90', '-sc_threshold', '0', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', f'{OUT}/v.tmp.mp4'], stdin=subprocess.PIPE)
    for i in range(T * FPS): p.stdin.write(frame(i).tobytes())
    p.stdin.close(); assert p.wait() == 0; os.rename(f'{OUT}/v.tmp.mp4', f'{OUT}/v.mp4'); print(T * FPS, 'frames', round(time.time() - a, 1), 's', round(os.path.getsize(f'{OUT}/v.mp4') / 1e6, 1), 'MB')
if __name__ == '__main__': main(sys.argv[1])
