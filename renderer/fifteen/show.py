"""everybody gets fifteen seconds.   python3 show.py check 3 57 104 | reel 0 | one 58"""
import os, sys, json, math, re, subprocess
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir('/tmp/live/renderer'); sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/receipts', HERE]
import numpy as np, cv2, soundfile as sf, folk
from PIL import Image, ImageDraw, ImageFont
import sound as A
from plan import slots, O, P, line, PER, FIRST
src = open('/tmp/live/renderer/receipts/receipts.py').read(); HEAD = eval(re.search(r'^HEAD = (\{.*?\})', src, re.M).group(1)); BODY = ('red', 'computerblue', 'green', 'gold', 'teal', 'purple'); SPEC = ('black', 'red', 'black', 'red', 'blue', 'black')
W, H, FPS, F = 1280, 720, 30, 450; J7, J5 = ('/home/claude/pc-two/public/printer/type/jost-%d.ttf' % k for k in (700, 500)); N7 = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'; MO = '/usr/share/fonts/truetype/liberation/LiberationMono-Bold.ttf'
bgr = lambda h: (int(h[5:7], 16), int(h[3:5], 16), int(h[1:3], 16)); INK, CREAM, SUN, CORAL, RED, PAPER, DEEP = map(bgr, ('#13204d', '#ffeecb', '#ffb81f', '#ff5f3f', '#c92c12', '#fffdf6', '#0b1533'))
WALL = ('#ffb81f', '#79d3bd', '#ff9fb0', '#8fb4ff', '#ff5f3f', '#b79bff'); WALL2 = ('#f0a300', '#5fbfa7', '#f58498', '#7199f0', '#ea4a2b', '#9f80ef'); DRAPE = ('#c92c12', '#1c5f8a', '#a8234a', '#33488f', '#8a1c10', '#56389c')
ease = lambda k: k * k * (3 - 2 * k); clip = lambda v, a=0., b=1.: max(a, min(b, v)); BT = A.BT; HAS = set(__import__('fontTools.ttLib', fromlist=['TTFont']).TTFont(J7).getBestCmap()); wide = lambda s: any(ord(c) > 0x2e80 or ord(c) not in HAS for c in s)
def font(z, s='', w=7): return ImageFont.truetype(N7, int(z * .94), index=2) if any(ord(c) > 0x2e80 for c in s) else ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', int(z * .86)) if wide(s) else ImageFont.truetype(J7 if w == 7 else J5, int(z))
class Over:
    def __init__(s, a): s.h, s.w = a.shape[:2]; s.a = a[:, :, 3:].astype(np.uint16); s.c = a[:, :, :3].astype(np.uint16) * s.a; s.i = 255 - s.a
    def on(s, im, x, y):
        x, y = int(x), int(y); x0, y0, x1, y1 = max(0, x), max(0, y), min(im.shape[1], x + s.w), min(im.shape[0], y + s.h)
        if x1 <= x0 or y1 <= y0: return
        a, b = slice(y0 - y, y1 - y), slice(x0 - x, x1 - x); r = im[y0:y1, x0:x1]; r[:] = ((r * s.i[a, b] + s.c[a, b] + 127) // 255).astype(np.uint8)
def fit(s, z, room, w=7, low=20):
    while z > low and font(z, s, w).getlength(s) > room: z -= 2
    return z
def text(s, z, c, w=7, sp=-.03, shadow=None):
    f = font(z, s, w); sp = 0 if wide(s) else sp * z; wd = int(sum(f.getlength(ch) for ch in s) + sp * len(s)) + 24 if sp else int(f.getlength(s)) + 24; im = Image.new('RGBA', (max(4, wd + 10), int(z * 1.5) + 10)); d = ImageDraw.Draw(im); up = int(z * 1.12)
    for dx, col in (((7, shadow),) if shadow else ()) + ((0, c),):
        if sp:
            x = 8.
            for i, ch in enumerate(s): d.text((x + dx, up + dx), ch, font=f, fill=col, anchor='ls'); x += f.getlength(s[i:i + 2]) - f.getlength(s[i + 1:i + 2]) + sp if i + 1 < len(s) else 0
        else: d.text((8 + dx, up + dx), s, font=f, fill=col, anchor='ls')
    a = np.array(im)[:, :, [2, 1, 0, 3]]; o = Over(a); o.up = up; o.wd = wd - 16; return o
PART = {k: {p['filename']: p for p in folk.IMGS[k]} for k in ('bodies', 'heads', 'glasses')}
def cast(h, b, g, z=11):
    gr = folk.grid([PART['bodies']['body-' + b], PART['heads']['head-' + h], PART['glasses']['glasses-square-' + g]]); a = np.zeros((32, 32, 4), np.uint8)
    for y in range(32):
        for x in range(32):
            if gr[y][x]: a[y, x] = [int(gr[y][x][i:i + 2], 16) for i in (4, 2, 0)] + [255]
    return Over(cv2.resize(a, (32 * z, 32 * z), interpolation=cv2.INTER_NEAREST))
FLOOR, BAND, TICK = 560, 560, 660          # where the stage ends, where the words start, where the ticker starts
SIGN = (34, 26, 1212, 150)                 # the name in lights: x, y, w, h
def drapes(k):
    c = np.array(bgr(DRAPE[k]), float); x = np.arange(640); f = .78 + .22 * np.cos(x / 640 * 2 * np.pi * 9.5) + .05 * np.cos(x / 23); a = np.clip(c[None, None] * f[None, :, None], 0, 255).astype(np.uint8); a = np.repeat(a, FLOOR, 0); a[-26:] = (a[-26:] * .72).astype(np.uint8); a[-20:-14] = SUN; return a, a[:, ::-1].copy()
DR = [drapes(k) for k in range(6)]
def stage(k, big):
    """the wall with somebody's number painted on it, twice: before the light comes on, and after"""
    im = np.zeros((H, W, 3), np.uint8); im[:FLOOR] = bgr(WALL[k]); n = text(big, fit(big, 470, 700), WALL2[k], sp=-.05); n.on(im, 640 - n.wd // 2 - 8, 520 - n.up); im[FLOOR - 58:FLOOR] = bgr('#96471f'); im[FLOOR - 58:FLOOR - 50] = bgr('#b9743a')
    for x in range(-200, W + 200, 116): cv2.line(im, (640 + int((x - 640) * .92), FLOOR - 50), (x, FLOOR), bgr('#7a3718'), 3, cv2.LINE_AA)
    im[BAND:TICK] = INK; im[TICK:] = CREAM; im[TICK:TICK + 6] = CORAL; lit = im.copy(); m = np.zeros((FLOOR, W), np.uint8); cv2.fillPoly(m, [np.array([[250, 0], [330, 0], [520, FLOOR - 24], [60, FLOOR - 24]], np.int32)], 255, cv2.LINE_AA); cv2.ellipse(m, (290, FLOOR - 25), (230, 22), 0, 0, 360, 255, -1, cv2.LINE_AA); m = (m.astype(np.uint16) * 70 // 255)[:, :, None]
    lit[:FLOOR] = ((lit[:FLOOR] * (255 - m) + np.array(CREAM, np.uint16) * m) // 255).astype(np.uint8); dark = im.copy(); dark[:FLOOR] = (dark[:FLOOR] * .8).astype(np.uint8); return dark, lit
def sign(name, k):
    """off, and three ways round for the bulbs"""
    x, y, w, h = SIGN; out = []; z = fit(name, 128, w - 130); t = text(name, z, '#ffeecb', sp=-.035); dim = text(name, z, '#33488f', sp=-.035); path = [(x + 22 + i * (w - 44) / 40, y + 17) for i in range(41)] + [(x + w - 19, y + 17 + i * (h - 34) / 4) for i in range(1, 4)] + [(x + w - 22 - i * (w - 44) / 40, y + h - 17) for i in range(41)] + [(x + 19, y + h - 17 - i * (h - 34) / 4) for i in range(1, 4)]
    for ph in range(4):
        im = np.zeros((h + 12, w + 12, 4), np.uint8); cv2.rectangle(im, (10, 10), (w + 10, h + 10), (*bgr(DRAPE[k]), 255), -1); cv2.rectangle(im, (0, 0), (w, h), (*INK, 255), -1)
        for i, (px, py) in enumerate(path): c = bgr('#33488f') if not ph else SUN if (i + ph) % 3 else PAPER; cv2.circle(im, (int((px - x) * 16), int((py - y) * 16)), (11 if ph and (i + ph) % 3 == 0 else 8) * 16, (*c, 255), -1, cv2.LINE_AA, 4)
        o = im.copy(); q = dim if not ph else t; s = Image.fromarray(o[:, :, [2, 1, 0, 3]]); b = np.dstack([(q.c // np.maximum(q.a, 1)).astype(np.uint8), q.a.astype(np.uint8)]); yy = int(h / 2 + z * (.33 if not wide(name) else .36) - q.up); b = b[max(0, -yy):][:h - 8]; s.alpha_composite(Image.fromarray(b[:, :, [2, 1, 0, 3]]), (int(w / 2 - q.wd / 2 - 8), max(0, yy))); out.append(Over(np.array(s)[:, :, [2, 1, 0, 3]]))
    return out
def clock(s): h, m = s // 3600, s % 3600 // 60; return f'{h} h {m} min' if h else f'{m} min {s % 60} s' if m else f'{s} seconds'
def slip(n):
    """the till receipt, small enough to read on a telephone"""
    cows = n >= 240; w, rows = 392, [(f'order {n}', None), ('1 office noun', '$0.00'), ('1 team moon', '$0.00')] + [('100 team moo', '$0.00')] * cows + [('2 cents, twice' if n >= 248 else '2 cents', '$0.00'), ('total', '$0.00')]; last = len(rows) - 2; wt = O[n].get('wait'); im = Image.new('RGBA', (w, 350)); d = ImageDraw.Draw(im); d.polygon([(0, 0), (w, 0), (w, 336)] + [(w - (i + .5) * w / 14, 349) if j else (w - i * w / 14, 336) for i in range(14) for j in (0, 1)] + [(0, 336)], fill='#fffdf6'); y = 62 if cows else 66; cuts = []
    for i, (a, b) in enumerate(rows):
        z = 58 if i == 0 else 40 if a == 'total' else 30 if cows else 32; f = ImageFont.truetype(J7, z); d.text((24, y), a, font=f, fill='#c92c12' if i == 0 else '#13204d', anchor='ls')
        if b: d.text((w - 24, y), b, font=ImageFont.truetype(MO, 38 if a == 'total' else 30), fill='#13204d', anchor='rs')
        cuts.append(y + (10 if cows else 14)); y += (46 if cows else 54) if i == 0 else (55 if cows else 60) if i == last else 35 if cows and i < last else 44
        if i in (0, last): yy = y - ((31 if cows else 36) if i == 0 else 40 if cows else 42); [d.line((x, yy, x + 9, yy), fill='#13204d', width=3) for x in range(24, w - 24, 17)]
    d.text((24, y - 4), f'waited {clock(int(wt))}' if wt else 'on the house', font=ImageFont.truetype(J5, 27), fill='#6b7280', anchor='ls'); r = np.random.default_rng(n * 7 + 1); x = 24
    while x < w - 30: b = int(r.integers(2, 7)); d.rectangle((x, y + 12, min(w - 25, x + b - 1), y + 34), fill='#13204d'); x += b + int(r.integers(2, 6))
    cuts += [y + 6, 350]; return Over(np.array(im)[:, :, [2, 1, 0, 3]]), cuts
def words(s, room=1010):
    """one line or two, as big as they'll go"""
    for z in (52, 48, 44, 41, 38, 35, 32, 30, 28):
        f = font(z, s); L, cur = [], ''
        for w in s.split(' '):
            q = (cur + ' ' + w).strip()
            if f.getlength(q) <= room or not cur: cur = q
            else: L.append(cur); cur = w
        L.append(cur)
        if len(L) == 1 or (len(L) == 2 and z <= 41): break
    if len(L) == 2:  # even them up
        ws = s.split(' '); L = min(([' '.join(ws[:i]), ' '.join(ws[i:])] for i in range(1, len(ws))), key=lambda p: max(f.getlength(q) for q in p))
    im = np.zeros((TICK - BAND, W, 3), np.uint8); im[:] = INK; p = Image.fromarray(im[:, :, ::-1]); d = ImageDraw.Draw(p); step = z * 1.1
    for i, l in enumerate(L): d.text((40, 51 + (i - (len(L) - 1) / 2) * step), l, font=f, fill='#ffeecb', anchor='lm')
    return np.array(p)[:, :, ::-1].copy()
S = slots(); NAME = lambda q: O[q]['name'] if isinstance(q, int) else HOUSE[q][1] if q in ('piano', 'snack', 'coats', 'timer', 'under', 'rowf', 'light', 'nap', 'thanks', 'car', 'fir', 'owl', 'front', 'h6', 'h8', 'tour') else dict(you='you', moon='the moon', open='everybody', call='everybody, again').get(q, 'the house')
HOUSE = {  # big word on the curtain, name in lights, who's on, what's written
 'open': ('15', 'everybody gets fifteen seconds.', [('stapler', 'red', 'black'), ('mug', 'grayscale-7', 'black'), ('crown', 'teal', 'black')], "tonight, everybody gets fifteen seconds. we've counted. it's enough."),
 'h0': ('shh', 'a moment, please', [('stapler', 'red', 'black')], "that's the stapler. it cries at these."), 'h1': ('look', 'please check under your seats', [('index-card', 'gold', 'black')], "it's just the floor. but it's good that you looked."),
 'h2': ('joan', 'a word about the curtain', [('wave', 'red', 'black')], "it's one person. it's the same person every time. she's called joan, and she's a curtain."), 'h3': ('half', "we're about half way", [('mug', 'grayscale-7', 'black')], "if you'd like to stand up, now would be good. the mug's going to."),
 'moon': ('5:28', 'the moon', [], "full at 5:28, on december 23. it gets fifteen seconds, like everybody else."), 'h5': ('hush', 'a word from the judges', [('gavel', 'purple', 'black'), ('gavel', 'gold', 'black'), ('gavel', 'teal', 'black')], "there aren't any judges. everybody got the part."),
 'you': ('you', 'you', [], "this one's empty. it's for whoever comes next."), 'tide': ('9 ft', 'the tides', [('wave', 'computerblue', 'black')], "the ocean drops nine feet in los angeles today. it isn't broken. it comes back."), 'bowl': ('noon', 'the fishbowl', [('goldfish', 'orange', 'black')], "there's a drawing every day at noon. the winner gets a drawing."),
 'tour': ('up', 'the office tour', [('mug', 'grayscale-7', 'black')], "there's an elevator now, and it talks. it won't stop at 13. we've asked."),
 'h6': ('mine?', 'lost and found', [('sandwich', 'gold', 'black')], "somebody left a sandwich in row four. it's doing well. it's been offered a job."),
 'piano': ('plink', 'the piano', [('piano', 'grayscale-7', 'black')], "it plays itself. it's always been very modest about that."), 'snack': ('b4', 'the snacks', [('vending-machine', 'red', 'black')], "b4 is stuck. it's been stuck since november. we've named it."), 'coats': ('brr', 'the cloakroom', [('snowman', 'red', 'black')], "one of these coats is a snowman. he's been very good about it."),
 'timer': (':14', 'the timekeeper', [('watch', 'teal', 'black')], "it's fifteen seconds each. this one only got fourteen. nobody's told it."), 'under': ('just in case', 'the understudies', [('ducky', 'red', 'black'), ('ducky', 'computerblue', 'black'), ('ducky', 'green', 'black')], "they know everybody's part. nobody's been ill. they brought soup anyway."), 'rowf': ('f', 'row f', [('couch', 'purple', 'black')], "you've been lovely. row g knows what it did."),
 'light': ('ding', 'lighting, by the toaster', [('toaster', 'gold', 'black')], "that's why it's warm in here. you're nearly done."), 'nap': ('zzz', "somebody's asleep in row two", [('pillow', 'computerblue', 'black')], "we'll do the rest of this quietly. no we won't."), 'thanks': ('ta', 'the stairs', [('thumbsup', 'green', 'black')], "we'd like to thank the stairs. nobody ever does."),
 'front': ('hello', 'the front row', [('pickle', 'green', 'black'), ('chart-bars', 'red', 'black'), ('heart', 'teal', 'black'), ('laptop', 'purple', 'black')], "peas, stan, val and coded were here this morning. we saved their seats."),
 'car': ('beep', 'the director', [('car', 'red', 'black')], "the director's watching from the car. the director is the car."), 'fir': ('dec', 'the tree', [('fir', 'red', 'black')], "it came in for one night in december. it's got a locker now."), 'owl': ('who?', 'the critic', [('owl', 'purple', 'black')], "there's one in tonight. it's an owl. it said, who? we said, everybody."),
 'h7': ('oom', 'the band', [('tuba', 'gold', 'black'), ('cassettetape', 'red', 'black')], "there are two of them. one's a tape."), 'h8': ('exit', 'the exits', [('cone', 'orange', 'black')], "they're where you came in. nobody's used them yet."),
 'call': ('again', 'everybody', [], "everybody back on, please. all of you. mind the tuba.")}
SAY = '/tmp/fifteen/say'; DIAL = (1210, 646)
class Slot:
    def __init__(s, i):
        q = S[i]; s.i, s.q = i, q; ppl = isinstance(q, int); s.k = (q if ppl else i) % 6; key = str(q)
        if ppl: big, name, who, wr = str(q), NAME(q), [(HEAD[q], BODY[(q // 6 + q) % 6], SPEC[(q // 6 + q) % 6])], line(q).replace('zh:', '').replace('fr:', ''); a, b, c = (f'{SAY}/{q}-{x}.wav' for x in 'abc')
        else: big, name, who, wr = HOUSE[q]; a, b, c = f'{SAY}/{q}-a.wav', None, f'{SAY}/{q}-b.wav'
        D = lambda p: sf.info(p).duration; ta = .32; e = ta + D(a)
        if ppl: tb = max(A.OPEN + .42, e + .12); tc = tb + D(b) + .34
        else: tb, tc = max(A.OPEN + .3, ta + .4), max(e + .4, A.OPEN + 1.3)
        room = 13.55 - D(c); tc = min(tc, max(tc - .3, room)); s.tb, s.tc, s.end = tb, tc, tc + D(c); s.parts = [(ta, a)] + ([(tb, b)] if b else []) + [(tc, c)]; assert s.end < 14.5, (q, round(s.end, 2))
        s.dark, s.lit = stage(s.k, big); s.sign = sign(name, s.k); s.who = [cast(*w) for w in who]; s.words = words(wr); s.bigt = text(big, fit(big, 460 if big[0].isdigit() else 370, 1040), '#ffeecb', sp=-.05, shadow='#13204d'); s.small = text('order' if ppl else dict(open='everybody gets', moon='tonight', you='and').get(q, 'the house'), 74, '#ffb81f')
        s.slip, s.cuts = slip(q) if ppl else (None, []); s.pt = [max(tb + .5, 3.4) + j * BT for j in range(len(s.cuts))]; s.steps = [A.OPEN + .25 + j * BT / 2 * 1.0 for j in range(9)] if s.who else []; s.walk = (A.OPEN + .15, A.OPEN + .25 + 8 * BT / 2)
        t = Image.fromarray(s.lit[TICK:, :, ::-1]); d = ImageDraw.Draw(t); tag = f'order {q}' if ppl else 'the office channel'; f = ImageFont.truetype(J7, 32); w = f.getlength(tag); d.rectangle((0, 6, 40 + w + 24, 60), fill='#13204d'); d.text((40, 32), tag, font=f, fill='#ffb81f', anchor='lm')
        nx = [NAME(x) for j_, x in enumerate(S[i + 1:i + 6]) if x != 'open' and not (x == 'call' and S[i + j_] == 'call')]; x = 40 + w + 48; d.text((x, 32), 'next:', font=f, fill='#c92c12', anchor='lm'); x += f.getlength('next:') + 12
        for j, m in enumerate(nx or ["that's everybody."]):
            m2 = m; g = font(32, m2)
            if x + g.getlength(m2) + 24 > 1110: break
            if j: d.text((x - 19, 32), ',', font=f, fill='#13204d', anchor='lm')
            d.text((x, 32), m2, font=g, fill='#13204d', anchor='lm'); x += g.getlength(m2) + 20
        tk = np.array(t)[:, :, ::-1]; s.dark[TICK:] = tk; s.lit[TICK:] = tk; s.rng = np.random.default_rng(i + 5); s.conf = [(s.rng.integers(60, 1220), s.rng.uniform(-420, -10), s.rng.uniform(170, 330), s.rng.integers(9, 18), bgr(('#ff5f3f', '#ffeecb', '#13204d', '#79d3bd', '#b79bff', '#ffb81f')[j % 6]), s.rng.uniform(0, 6)) for j in range(46)]; s.moon = None
        if q == 'moon':
            m = Image.new('RGBA', (1000, 1000)); d = ImageDraw.Draw(m); d.ellipse((0, 0, 999, 999), fill='#fff1cf'); [d.ellipse((500 + a * 500 - r * 500, 500 + b * 500 - r * 500, 500 + a * 500 + r * 500, 500 + b * 500 + r * 500), fill='#f3dca6') for a, b, r in ((-.35, -.3, .2), (.25, -.45, .13), (.35, .1, .24), (-.2, .35, .17), (-.55, .1, .1), (.05, .02, .08), (.1, .62, .12))]; s.moon = Over(np.array(m.resize((330, 330), Image.LANCZOS))[:, :, [2, 1, 0, 3]]); night = s.dark.copy(); night[:FLOOR - 58] = DEEP; r = s.rng
            for _ in range(70): cv2.circle(night, (int(r.integers(20, 1260)), int(r.integers(190, FLOOR - 70))), int(r.integers(1, 3)), CREAM, -1, cv2.LINE_AA)
            s.lit = night; s.dark = night.copy()
        s.lv = None; s.memo = {}
    def audio(s): y, s.lv = A.score(s.i, s.parts, s.steps, s.pt[:len(s.cuts)], claps=s.q not in ('h0', 'moon')); return y
    def back(s, lit, said, ph, v, up):
        """everything that's only different now and then, kept so it's drawn once"""
        key = (lit, said, ph, v, up)
        if key in s.memo: return s.memo[key]
        im = (s.lit if lit else s.dark).copy()
        if said: im[BAND:TICK] = s.words
        if up:
            s.sign[ph].on(im, SIGN[0], SIGN[1])
            if v > 0:
                SL, x0, y0 = s.slip, 846, 196; y1 = min(FLOOR - 58, y0 + v + 8); im[y0 + 8:y1, x0 + SL.w:x0 + SL.w + 8] = (im[y0 + 8:y1, x0 + SL.w:x0 + SL.w + 8] * .72).astype(np.uint8); r = im[y0:y0 + v, x0:x0 + SL.w]; r[:] = ((r * SL.i[:v] + SL.c[:v] + 127) // 255).astype(np.uint8)
            if s.slip: cv2.rectangle(im, (826, 180), (1258, 202), DEEP, -1)
        if len(s.memo) > 12: s.memo.pop(next(iter(s.memo)))
        s.memo[key] = im; return im
    def frame(s, n):
        t = n / FPS; op = clip((t - A.OPEN) / .5); sh = clip((t - A.SHUT) / .4); c = ease(op) * (1 - ease(sh)); lit = t > s.walk[0] + .3
        on = c > 0 and t >= s.tb; ph = 0 if not on else (2 if t - s.tb < .07 else 0) if t - s.tb < .14 else 1 + int(t / BT) % 3; v = 0
        if s.slip and c > 0:
            k = next((j for j in range(len(s.pt) - 1, -1, -1) if t >= s.pt[j]), -1)
            if k >= 0: v0 = s.cuts[k - 1] if k else 0; v = int(v0 + (s.cuts[k] - v0) * clip((t - s.pt[k]) / .16))
        im = s.back(lit, t >= s.tc - .12, ph, v, c > 0).copy()
        if c > 0:
            if s.moon is not None: m = ease(clip((t - A.OPEN - .2) / 5.5)); sub = im[:FLOOR - 58]; s.moon.on(sub, 475, 520 - 330 * m); s.sign[ph].on(im, SIGN[0], SIGN[1])
            cheer = t - s.end - .1; m = len(s.who)
            for j, a in enumerate(s.who):
                k = clip((t - s.walk[0] - j * .12) / (s.walk[1] - s.walk[0])); home = 290 - 176 if m == 1 else 640 - 176 + (j - (m - 1) / 2) * (372 if m < 4 else 286); x = -360 + (home + 360) * k; bob = 0
                if 0 < k < 1: bob = 24 * abs(math.sin(math.pi * (t - s.walk[0]) / (BT / 2)))
                elif 0 < cheer < 1.7: bob = 40 * abs(math.sin(math.pi * cheer / .43 + j)) * (1 - cheer / 2.2)
                elif cheer >= 1.7 and t < A.SHUT + .4: g = min(1, (cheer - 1.7) / .8); x += 58 * g * math.sin(2 * math.pi * (cheer - 1.7) / (4 * BT) + (0 if m == 1 else j)); bob = 22 * g * abs(math.sin(math.pi * t / BT))
                elif k >= 1 and t < A.SHUT: bob = 7 * (int(t / BT) % 2)
                a.on(im, x, FLOOR - 22 - 352 - bob)
            if cheer > 0 and s.q not in ('h0',):
                for x, y, v, z, col, ph_ in s.conf:
                    yy = y + v * cheer * 1.25; h2 = int(z * (.35 + .65 * abs(math.sin(cheer * 5 + ph_)))); xx = int(x + 14 * math.sin(cheer * 3 + ph_))
                    if 0 < yy < FLOOR - 26: cv2.rectangle(im, (xx, int(yy)), (xx + z, int(yy) + h2), col, -1)
        L, R_ = DR[s.k]; w = int(round(640 - 604 * c)); im[:FLOOR, :w] = L[:, 640 - w:]; im[:FLOOR, W - w:] = R_[:, :w]
        if c == 0 and t < A.OPEN + .1:
            k = clip(t / .14); z = 1 + .22 * (1 - ease(k)); j = 6 * math.sin(t * 60) * math.exp(-t * 9); b = s.bigt
            if k > 0: b.on(im, 640 - b.wd / 2 - 8 + j, 452 - b.up + (1 - ease(k)) * -140); s.small.on(im, 640 - s.small.wd / 2 - 8, 90 - s.small.up)
        x, y = DIAL; left = 15 - t; cv2.circle(im, (x, y), 63, CREAM, -1, cv2.LINE_AA); cv2.circle(im, (x, y), 57, INK, -1, cv2.LINE_AA); cv2.ellipse(im, (x, y), (47, 47), -90, 0, 360 * left / 15, SUN if left > 3 else CORAL, 9, cv2.LINE_AA); d = NUM[max(0, min(15, math.ceil(left)))]; d.on(im, x - d.wd / 2 - 8, y + 16 - d.up); return im
CAPS = ["everybody back on, please. all of you. mind the tuba.", "if you see yourself, wave.", "if you don't, wave anyway. it's good for the shoulders.", "no running. you know who you are.", "that's half. the stage is fine. we asked it.", "somebody's crying. it's the stapler again.", "you've all been very good. we don't say that to everybody. we did this time.", "nearly there. the mug's on its third cup.", "and that's everybody. thank you. it was a pleasure having you."]
TALK = {0: [(.32, 'call-a'), (3.0, 'call-b')], 1: [(.9, 'call-f')], 4: [(.9, 'call-c')], 7: [(.9, 'call-g')], 8: [(8.2, 'call-d'), (10.2, 'call-e')]}
C0 = S.index('call'); CN = S.count('call'); ALL = sorted(P); Z = 9; GAP = 268; T0 = A.OPEN + 3.0; T1 = 15 * CN - 2.2; DT = (T1 - T0) / (len(ALL) - 1); V_ = GAP / DT; WALKERS = {}; SIGNS = {}
def walker(n):
    if n not in WALKERS:
        c = cast(HEAD[n], BODY[(n // 6 + n) % 6], SPEC[(n // 6 + n) % 6], Z); nm = O[n]['name']; z = fit(nm, 27, 232, low=15); t = text(nm, z, '#13204d', sp=-.02); w = max(96, t.wd + 26); card = Image.new('RGBA', (w + 8, 44)); d = ImageDraw.Draw(card); d.rounded_rectangle((4, 4, w + 3, 40), 7, fill='#ffeecb'); lab = Image.fromarray(np.dstack([(t.c // np.maximum(t.a, 1)).astype(np.uint8)[:, :, ::-1], t.a.astype(np.uint8)])); card.alpha_composite(lab, (max(0, int(4 + w / 2 - t.wd / 2 - 8)), max(0, int(31 - t.up + (z < 22) * -2)))); WALKERS[n] = (c, Over(np.array(card)[:, :, [2, 1, 0, 3]]))
        for old in [m for m in WALKERS if m < n - 14]: WALKERS.pop(old)
    return WALKERS[n]
class Call(Slot):
    """the end: everybody comes back on and walks across, and their name goes up as they pass the middle"""
    def __init__(s, i):
        s.i, s.q, s.j = i, 'call', i - C0; s.k = i % 6; j = s.j; s.off = 15 * j; big = 'again'; s.dark, s.lit = stage(s.k, 'all'); s.words = words(CAPS[j % len(CAPS)] if CN == len(CAPS) else CAPS[min(j, len(CAPS) - 1)]); s.parts = [(t, f'{SAY}/{k}.wav') for t, k in TALK.get(j, [])]; s.bigt = text('again', fit('again', 370, 1040), '#ffeecb', sp=-.05, shadow='#13204d'); s.small = text('everybody,', 74, '#ffb81f')
        t = Image.fromarray(s.lit[TICK:, :, ::-1]); d = ImageDraw.Draw(t); f = ImageFont.truetype(J7, 32); w = f.getlength('one more time'); d.rectangle((0, 6, 40 + w + 24, 60), fill='#13204d'); d.text((40, 32), 'one more time', font=f, fill='#ffb81f', anchor='lm'); d.text((40 + w + 48, 32), "find yours:", font=f, fill='#c92c12', anchor='lm'); d.text((40 + w + 48 + f.getlength('find yours:') + 12, 32), 'officenoun.xyz/receipts', font=f, fill='#13204d', anchor='lm'); tk = np.array(t)[:, :, ::-1]; s.dark[TICK:] = tk; s.lit[TICK:] = tk
        s.bed = {}
    def audio(s):
        steps = [b * BT for b in range(3 if s.j == 0 else 0, 32) if not (s.j == CN - 1 and b * BT > 13.6)]; y, s.lv = A.score(s.i, s.parts or [], steps, (), claps=False) if s.parts else quiet(s.i, steps); r = np.random.default_rng(s.i); a = int((A.OPEN if s.j == 0 else 0) * A.SR); talk = np.interp(np.arange(A.N), np.arange(len(s.lv)) * 1600, s.lv); duck = 1 - .6 * np.clip(talk / .06, 0, 1)
        while a < A.N - 4000: c = A.CLAP[int(r.integers(4))][:A.N - a]; y[a:a + len(c)] += c * (.13 if s.j < CN - 1 else .13 + .16 * a / A.N) * duck[a:a + len(c), None]; a += int(1.05 * A.SR)
        return y / max(1, np.abs(y).max() / .93)
    def frame(s, n):
        t = n / FPS; g = s.off + t; op = clip((t - A.OPEN) / .5) if s.j == 0 else 1.; sh = clip((t - A.SHUT) / .4) if s.j == CN - 1 else 0.; c = ease(op) * (1 - ease(sh)); lit = g > A.OPEN + .5; key = lit
        if key not in s.bed: im = (s.lit if lit else s.dark).copy(); im[BAND:TICK] = s.words; s.bed[key] = im
        im = s.bed[key].copy(); mid = (g - T0) / DT
        if c > 0:
            who = int(round(clip(mid, 0, len(ALL) - 1))); m = ALL[who]; on = -.5 <= mid <= len(ALL) - .5
            if m not in SIGNS: SIGNS[m] = sign(O[m]['name'], s.k); [SIGNS.pop(o) for o in list(SIGNS)[:-3]]
            SIGNS[m][1 + int(t / BT) % 3 if on else 0].on(im, SIGN[0], SIGN[1])
            for a in range(max(0, int(mid - 4)), min(len(ALL), int(mid + 4) + 1)):
                x = 640 + (mid - a) * GAP
                if not -160 < x < W + 160: continue
                N_, card = walker(ALL[a]); step = abs(math.sin(math.pi * (g / BT + a * .5))); hop = 30 * max(0, 1 - abs(mid - a) * 2.4) * abs(math.sin(math.pi * clip((mid - a + .42) / .84))); y = FLOOR - 22 - 32 * Z - 9 * step - hop; N_.on(im, x - 16 * Z, y); card.on(im, x - card.w / 2, y - 26)
        L, R_ = DR[s.k]; w = int(round(640 - 604 * c)); im[:FLOOR, :w] = L[:, 640 - w:]; im[:FLOOR, W - w:] = R_[:, :w]
        if c == 0 and s.j == 0 and t < A.OPEN + .1:
            k = clip(t / .14); jg = 6 * math.sin(t * 60) * math.exp(-t * 9); b = s.bigt
            if k > 0: b.on(im, 640 - b.wd / 2 - 8 + jg, 452 - b.up + (1 - ease(k)) * -140); s.small.on(im, 640 - s.small.wd / 2 - 8, 90 - s.small.up)
        x, y = DIAL; done = int(clip(math.floor(mid + .5) + 1, 0, len(ALL))); cv2.circle(im, (x, y), 63, CREAM, -1, cv2.LINE_AA); cv2.circle(im, (x, y), 57, INK, -1, cv2.LINE_AA); cv2.ellipse(im, (x, y), (47, 47), -90, 0, 360 * done / len(ALL), SUN, 9, cv2.LINE_AA); d = COUNT(done); d.on(im, x - d.wd / 2 - 8, y + (15 if done < 100 else 13) - d.up); return im
def quiet(i, steps):
    y, lv = A.score(i, [], steps, (), claps=False); return y, lv
import functools
@functools.lru_cache(maxsize=8)
def COUNT(n): return text(str(n), 48 if n < 100 else 39, '#ffeecb', sp=-.04)
make = lambda i: Call(i) if S[i] == 'call' else Slot(i)
NUM = [text(str(i), 48, '#ffeecb', sp=-.04) for i in range(16)]
CH = ['-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-profile:v', 'high', '-level', '4.0', '-preset', 'veryfast', '-crf', '25', '-maxrate', '4M', '-bufsize', '8M', '-bf', '0', '-g', '450', '-sc_threshold', '0', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709']   # the channel's own settings, so a change of reel is seamless
def encode(ids, out, slot=None):
    """the picture and the sound, separately, and a copy of the sound for each person"""
    slot = slot or make; L_ = 15 * len(ids); keys = ','.join(str(t) for t in sorted(set(range(0, L_, 6)) | set(range(0, L_, 15)))); os.makedirs(out, exist_ok=True); ys = []
    p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', *CH, '-force_key_frames', keys, f'{out}/v.tmp.mp4'], stdin=subprocess.PIPE)
    for k, i in enumerate(ids):
        s = slot(i); y = s.audio(); ys.append(y); sf.write(f'{out}/{k:02d}.wav', y, A.SR)
        for n in range(F): p.stdin.write(s.frame(n).tobytes())
        print(k, s.q, flush=True)
    p.stdin.close(); assert p.wait() == 0; os.rename(f'{out}/v.tmp.mp4', f'{out}/v.mp4'); sf.write(f'{out}/sound.wav', np.concatenate(ys), A.SR)
if __name__ == '__main__':
    if sys.argv[1] == 'check':
        fr = []
        for a in sys.argv[2:]:
            q = int(a) if a.isdigit() else a
            if a[:4] == 'call':
                j = int(a[4:] or 0); s = Call(C0 + j); fr += [cv2.resize(s.frame(int(t * FPS)), (640, 360), interpolation=cv2.INTER_AREA) for t in (.5, 3.6, 8.4, 13.2)]; continue
            s = Slot(S.index(q)); print(q, NAME(q), 'talks', round(s.tb, 2), round(s.tc, 2), round(s.end, 2)); fr += [cv2.resize(s.frame(int(t * FPS)), (640, 360), interpolation=cv2.INTER_AREA) for t in (.5, 2.4, 6.4, min(s.end + .7, 13.9))]
        cv2.imwrite('/tmp/fifteen/check.jpg', np.vstack([np.hstack(fr[i:i + 4]) for i in range(0, len(fr), 4)]), [1, 86])
    elif sys.argv[1] == 'one': q = sys.argv[2]; q = int(q) if q.isdigit() else q; o = f'/tmp/fifteen/one-{q}'; encode([S.index(q)], o); subprocess.run(f'ffmpeg -y -loglevel error -i {o}/v.mp4 -i {o}/sound.wav -c:v copy -c:a aac -b:a 128k -movflags +faststart {o}.mp4', shell=True, check=True)
    elif sys.argv[1] == 'reel': [encode(list(range(int(r) * PER, int(r) * PER + PER)), f'/tmp/fifteen/reel{r}') for r in sys.argv[2:]]
