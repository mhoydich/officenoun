"""the office news: the timeline and the pictures.   python3 show.py time | still T [T ...] | sheet | chunk K [K ...]"""
import sys, os, math, json, subprocess, random, functools, re
sys.path.insert(0, '/tmp/wk/news'); from plates import *
import voices; from script import *; from PIL import Image, ImageDraw
D = '/tmp/wk/news/'; TOTAL, CH = 900, 60; NF = TOTAL * FPS; SLATE = 1.15; LEAD = 1.32; TESTLEN = 16.0; SPOT = lambda k: f'/tmp/spots/{k}/v.mp4'
q30 = lambda t: round(t * FPS) / FPS
@functools.lru_cache(None)
def dur(who, say): p = voices.P(who, say); return sf.info(p).duration if os.path.exists(p) else len(say) / 14.5 + .3
@functools.lru_cache(None)
def vdur(k): return float(subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=duration', '-of', 'csv=p=0', SPOT(k)]).decode().strip().strip(','))
def timeline(crawl=60.):
    """lines: [t0, t1, shot, who, words, segment]. takes: [t0, t1, shot, segment]. segs: [t0, t1, key, tag, chapter]"""
    L, K, G = [[4.35, 4.35 + dur('ANN', ANN_OPEN), 'open', 'ANN', ANN_OPEN, 'open']], [[0, OPEN, 'open', 'open']], [[0, OPEN, 'open', None, ('the office news', 'live, more or less')]]; t = OPEN
    for key, tag, chap, ls in S:
        s0 = t; K.append([t, t + SLATE, 'slate', key]) if tag else None; t += LEAD if tag else 0
        for shot, who, say, gap in [(l[0], l[1], l[2], l[3] if len(l) > 3 else 0) for l in ls]:
            if not who and isinstance(say, float): d = say
            elif shot.startswith('spot:'): d = vdur(shot[5:])
            elif shot == 'crawl': d = crawl
            elif shot == 'test': d = TESTLEN
            else: d = dur(who, say) + gap
            if shot in ('crawl', 'test'): a = t + (2.2 if shot == 'crawl' else 5.2); L.append([a, a + dur(who, say), shot, who, say, key])
            elif who: L.append([t, t + dur(who, say), shot, who, say, key])
            c = t - .16 if who and shot not in ('crawl', 'test') and K[-1][2] != 'slate' else t
            if K[-1][2] != shot or shot.startswith('spot'): K[-1][1] = q30(c) if K[-1][2] != 'slate' else K[-1][1]; K.append([q30(max(c, K[-1][1])), None, shot, key])
            t += d; K[-1][1] = t
        G.append([s0, t, key, tag, chap])
    return L, K, G, t
_, _, _, end = timeline(0.); CRAWL = TOTAL - end; LINES, TAKES, SEGS, END = timeline(CRAWL)
for a, b in zip(TAKES, TAKES[1:]): a[1] = b[0]
assert abs(END - TOTAL) < 1e-6
# ---- people
CHAR = {'A': ('bubble-speech', 'computerblue', 'tie-red', 'square-black'), 'B': ('lips', 'teal', 'tie-purple-on-white', 'square-yellow-saturated'), 'COW': ('cow', 'magenta', 'tie-red', 'square-yellow-orange-multi'), 'MOO': ('cow', 'magenta', None, 'square-yellow-orange-multi'), 'CALC': ('calculator', 'gold', 'tie-black-on-white', 'square-black'),
        'DOOR': ('mailbox', 'computerblue', 'tie-red', 'square-red'), 'TAP': ('firehydrant', 'gold', 'tie-black-on-white', 'square-black'), 'MOON': ('moon', 'purple', 'tie-red', 'square-black'), 'TAXI': ('taxi', 'computerblue', None, 'square-black'), 'FISH': ('goldfish', 'red', None, 'square-black'), 'OWL': ('owl', 'gold', None, 'square-black')}
TINT = {'A': '#33488f', 'B': '#ff7d97', 'COW': '#9f21a0', 'MOO': '#9f21a0', 'CALC': '#ffb81f', 'DOOR': '#c92c12', 'TAP': '#ff5f3f', 'MOON': '#8fb4ff', 'TAXI': '#ffb81f', 'FISH': '#79d3bd', 'OWL': '#ff9a3c', 'PEN': '#b8693a', 'ANN': '#13204d', 'LIFT': '#ffb81f'}
CUT = {'bubble-speech': 18, 'lips': 18, 'cow': 18, 'moon': 18, 'goldfish': 18}
@functools.lru_cache(None)
def face(who, z, mood):
    """a whole noun. mood: shut, open (the top of the head lifts one square) or blink"""
    head, body, acc, gl = CHAR[who]; g = cast(head, body, acc, gl, 1).raw.copy(); a = np.zeros((34, 32, 4), np.uint8); c = CUT.get(head, 18)
    if mood == 'blink':
        for x0 in (10, 17):
            f = g[11, x0 + 2].copy(); g[12:16, x0 + 1:x0 + 5] = f; g[14, x0 + 1:x0 + 5] = [170, 160, 150, 255] if f[:3].sum() < 90 else [40, 32, 19, 255]
    if mood == 'open':
        a[1:1 + c] = g[:c]; a[2 + c:34] = g[c:]; row = g[c]; on = [x for x in range(32) if g[c, x, 3] and g[c - 1, x, 3]]
        if on:
            for x in range(min(on), max(on) + 1): a[1 + c, x] = row[x] if x in (min(on), max(on)) else [32, 19, 58, 255]
    else: a[2:34] = g
    return Over(cv2.resize(a, (round(32 * z), round(34 * z)), interpolation=cv2.INTER_NEAREST if z == int(z) else cv2.INTER_AREA) if z == int(z) else cv2.resize(cv2.resize(a, (256, 272), interpolation=cv2.INTER_NEAREST), (round(32 * z), round(34 * z)), interpolation=cv2.INTER_AREA))
@functools.lru_cache(None)
def mouth(who, say):
    p = voices.P(who, say)
    if not os.path.exists(p): return np.array([(i // 4) % 2 for i in range(int(dur(who, say) * FPS))])
    x, sr = sf.read(p); n = sr // FPS; m = len(x) // n; r = np.sqrt((x[:m * n].reshape(m, n) ** 2).mean(1)); r /= np.percentile(r, 90) + 1e-9; r = np.repeat(np.pad(r, (0, -m % 3)).reshape(-1, 3).max(1), 3)[:m]; return (r > .42).astype(int)
def talk(who, now):
    for a, b, shot, w, say, k in reversed(LINES):
        if a <= now:
            if now < b and w == who: m = mouth(w, say); i = int((now - a) * FPS); return 'open' if i < len(m) and m[i] else 'shut'
            break
    ph = {'A': 0., 'B': 1.7, 'COW': .9, 'CALC': 2.6, 'DOOR': 1.2, 'TAP': 3.1, 'MOON': 2.2}.get(who, .5); return 'blink' if (now + ph) % 4.3 < .12 else 'shut'
def person(im, who, z, x, foot, now, dy=0): face(who, z, talk(who, now)).on(im, x, foot - 34 * z + dy)
# ---- pictures
@functools.lru_cache(None)
def solid(k): return cv2.imread(f'{PL}{k}.png')[:, :, :3]
@functools.lru_cache(None)
def over(k): a = cv2.imread(f'{PL}{k}.png', cv2.IMREAD_UNCHANGED); return Over(a if a.shape[2] == 4 else np.dstack([a, np.full(a.shape[:2], 255, np.uint8)]))
PIC = {'wire': '/tmp/wk/wire-newest.png', 'clock': '/tmp/wk/clock/site/public/clock/card.jpg', 'phantom': '/tmp/wk/phantom-art/out/phantom-1.png', 'fifteen': C + 'at-once.jpg'}
SCENE = {'door': ('door', 640, 0, 600, 510), 'trans': ('trans', 120, 100, 940, 390), 'podium': ('podium', 20, 90, 800, 420), 'notice': ('notice', 0, 0, 1280, 510), 'map': ('mapcard', 0, 0, 640, 440), 'sorry': ('sorry', 0, 0, 500, 440)}
@functools.lru_cache(None)
def pic(k):
    if k == 'corridor': a = solid('corridor').copy(); over('snail-big').on(a, 96, 218); return a[190:510, 20:620].copy()
    if k in SCENE:
        n, x, y, w, h = SCENE[k]; return solid(n)[y:y + h, x:x + w].copy()
    f = PIC.get(k) or next(C + k + e for e in ('.png', '.jpg') if os.path.exists(C + k + e)); a = cv2.imread(f)[:, :, :3]; return a[:1500] if k == 'wire' else a
@functools.lru_cache(None)
def framed(k):
    a = pic(k); s = min(540 / a.shape[1], 440 / a.shape[0]); a = cv2.resize(a, (round(a.shape[1] * s), round(a.shape[0] * s)), interpolation=cv2.INTER_AREA); h, w = a.shape[:2]
    o = np.zeros((h + 44, w + 44, 4), np.uint8); o[26:26 + h + 18, 26:26 + w + 18] = (77, 32, 19, 60); o[10:28 + h, 10:28 + w] = (240, 248, 251, 255); o[19:19 + h, 19:19 + w, :3] = a; M = cv2.getRotationMatrix2D((w / 2 + 22, h / 2 + 22), 1.6, 1); return Over(cv2.warpAffine(o, M, (w + 44, h + 44), flags=cv2.INTER_CUBIC))
WIDEPAN = {'receipts-wall': (270, 1090, 1), 'wire': (0, 900, 1), 'clock': (60, 162, 1), 'at-once': (0, 210, 1), 'phantom': (0, 716, .8), 'gallery-dali': (50, 770, .8), 'gallery-mondrian': (170, 610, .7), 'bubbles-2': (0, 690, .9), 'bubbles-3': (0, 535, .72), 'book-woozle': (30, 468, .66), 'fishbowl-23': (0, 560, .8), 'holiday-special-2': (0, 1090, 1), 'a-day-of-drips': (0, 1090, 1)}
@functools.lru_cache(None)
def across(k):
    a = pic(k); s = WIDEPAN[k][2]; w = round(W * s); a = cv2.resize(a, (w, round(a.shape[0] * w / a.shape[1])), interpolation=cv2.INTER_AREA if a.shape[1] > w else cv2.INTER_CUBIC); l = (W - w) // 2
    if s >= 1: return a
    if k == 'gallery-mondrian': o = np.zeros((a.shape[0], W, 3), np.uint8); o[:] = bgr('#e9e3d4'); o[:, l:l + w] = a; return o
    e = [np.median(a[:, :36], 1).astype(np.uint8), np.median(a[:, -36:], 1).astype(np.uint8)]
    if k[:7] in ('bubbles', 'fishbow'): f = (np.abs(e[0].astype(int) - e[1].astype(int)).max(1) > 8); e[0][f] = e[1][f] = np.median(np.vstack([e[0], e[1]]), 0).astype(np.uint8)
    return np.hstack([np.repeat(e[0][:, None], l, 1), a, np.repeat(e[1][:, None], W - w - l, 1)])
F = {w: (lambda w: functools.lru_cache(None)(lambda z: ImageFont.truetype(f'/home/claude/pc-two/public/printer/type/jost-{w}.ttf', z)))(w) for w in (500, 700)}
def words(s, z, c, w=700, tr=-.03):
    """a line of type as a picture"""
    q = 2; f = F[w](z * q); xs = []; x = 0.
    for wd in s.split(' '): xs += [x + f.getlength(wd[:i + 1]) - f.getlength(wd[i]) + tr * z * q * i for i in range(len(wd))] + [x + f.getlength(wd) + tr * z * q * len(wd)]; x = xs[-1] + .25 * z * q
    a = Image.new('RGBA', (int(xs[-1]) + 24, int(z * q * 1.5)), tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) + (0,)); d = ImageDraw.Draw(a)
    m = Image.new('L', a.size, 0); dm = ImageDraw.Draw(m); [dm.text((x + 8, z * q * .1), ch, font=f, fill=255) for ch, x in zip(s, xs)]; a.putalpha(m); a = a.resize((a.width // q, a.height // q), Image.LANCZOS); return Over(cv2.cvtColor(np.array(a), cv2.COLOR_RGBA2BGRA))
say = functools.lru_cache(None)(lambda s, z, c, w=700: words(s, z, c, w)); wid = lambda s, z, w=700: sum(F[w](z).getlength(x) - .03 * z * len(x) + .25 * z for x in s.split(' ')) - .25 * z
def mid(im, s, z, c, x, y, w=700): o = say(s, z, c, w); o.on(im, x - o.w / 2, y)
# ---- the words under the picture
NUM = [('nineteen minutes to twelve', '11:41'), ('eleven forty one', '11:41'), ('ninety-nine dollars', '$99'), ('four twenty nine', '4:29'), ('five twenty eight', '5:28'), ('twenty eighteen', '2018'), ('nineteen forty seven', '1947'), ('nineteen thirty one', '1931'), ('nineteen sixty', '1960'), ('four point seven cents', '4.7 cents'), ('two hundred and eighty-eight', '288'), ('thirteen dollars, and fifty-nine cents', '$13.59'),
       ('seven minutes past three', '3:07'), ('minus one point eight feet', 'minus 1.8 feet'), ('two hundred and fifty', '250'), ('two hundred and thirty-nine', '239'), ('thirty-five seconds', '35 seconds'), ("january the first", 'january 1'), ('the holiday special', 'the holiday special'), ('january, 2018', 'january 2018'), ('office noun dot x y z, slash special', 'officenoun.xyz/special')]
def pages(txt, z=43, m=1186):
    s = txt.lower()
    for a, b in NUM: s = s.replace(a, b)
    out, cur = [], []
    def wrap(ws):
        ls = ['']
        for w in ws:
            if wid((ls[-1] + ' ' + w).strip(), z) > m and ls[-1]: ls.append(w)
            else: ls[-1] = (ls[-1] + ' ' + w).strip()
        return ls
    def even(ws):
        ls = wrap(ws)
        if len(ls) != 2: return ls
        c = [(max(wid(' '.join(ws[:i]), z), wid(' '.join(ws[i:]), z)), i) for i in range(1, len(ws))]; c = [(q - (150 if ws[i - 1][-1] in '.?' else 60 if ws[i - 1][-1] in ',:' else 0) + (90 if "'" in ws[i - 1] or ws[i - 1] in ('a', 'the', 'an', 'in', 'of', 'to', 'at', 'on', 'and', 'is', 'you', 'every', 'for', 'or', 'as', 'very', 'our', 'your', 'some', 'bell', 'they', 'one', 'two', 'about', 'another', 'most') else 0), i) for q, i in c if q <= m]; i = min(c)[1]; return [' '.join(ws[:i]), ' '.join(ws[i:])]
    if len(wrap(s.split())) <= 2: return [even(s.split())]
    for part in re.findall(r'[^.?!,]+[.?!,]?\s*', s):
        if cur and len(wrap((' '.join(cur + [part.strip()])).split())) > 2: out.append(cur); cur = []
        cur.append(part.strip())
    return [even(' '.join(c).split()) for c in out + [cur]]
CAPS = []
for a, b, shot, who, txt, k in LINES:
    if shot in ('open', 'crawl', 'test'): continue
    ps = pages(txt); n = [sum(map(len, p)) + 6 for p in ps]; t = a - .1
    for i, p in enumerate(ps): e = t + (b - a + .1) * n[i] / sum(n); CAPS.append([t, e if i < len(ps) - 1 else b + 1.6, p, who]); t = e
    assert max(map(len, ps)) <= 2, ps
for a, b in zip(CAPS, CAPS[1:]): a[1] = min(a[1], b[0])
for a in CAPS: a[1] = min(a[1], next(g[1] for g in SEGS if g[0] <= a[0] + .2 < g[1]))
TICK = ["ninety-nine cows in the pasture, one over the moon", "the special's free, one each: officenoun.xyz/special", "the fax machine is 33 years older than the telephone", "people and bots punch in at the same clock: officenoun.xyz/clock", "cows are calmer when they're standing next to a friend", "the first webcam watched a coffee pot", "there are 288 five-minute stretches in a day, and a drip in every one",
        "the fishbowl's drawn at noon, every day until the 31st: officenoun.xyz/fishbowl", "an octopus has three hearts and still can't find its keys", "you can type \"typewriter\" on the top row of a typewriter", "everything we say, no account needed: officenoun.xyz/wire", "a cow has one stomach, with four rooms in it", "tonight at 5, everybody gets fifteen seconds: officenoun.xyz/live", "we made the coins, and we hold them. they promise nothing",
        "787 people guessed the weight of an ox. the middle guess was nine pounds out", "the door's still shut", "bubble wrap was meant to be wallpaper", "sharks are older than trees", "nobody's written to us on paper yet", "your first wallet, in five steps: officenoun.xyz/phantom", "there's a printer for business cards: officenoun.xyz/printer", "bring your pet to work: officenoun.xyz/pets", "the office has fourteen floors, and you can look round: officenoun.xyz/tour", "the transistor is 79 today", "that's the end of the ticker. it goes round again"]
SKY = ["low tide 3:07 pm, minus 1.8 feet", "moonrise 4:29 pm, out of the northeast", "full at 5:28 pm", "the moon's moving away, an inch and a half a year. it isn't personal", "a day on venus is longer than its year", "the ocean drops nine feet in los angeles today. it comes back", "if you're going down to the pools, wear shoes you don't like", "go outside after 5:28. we'll wait"]
def strip(items, width=None):
    z = 31; f = [say(s, z, CREAM, 500) for s in items]; gap = 74; w = sum(o.w + gap for o in f)
    if width: gap += (width - w) / len(f); w = width
    a = np.zeros((56, int(math.ceil(w)), 3), np.uint8); a[:] = bgr(DEEP); x = 0.
    for o in f:
        xi = int(x + gap / 2); r = a[4:4 + o.h, xi:xi + o.w]; al = o.a[:r.shape[0], :r.shape[1]]; r[:] = ((r * (255 - al) + o.c[:r.shape[0], :r.shape[1]] * al) // 255).astype(np.uint8); cv2.rectangle(a, (int(x), 24), (int(x) + 9, 33), bgr(CORAL), -1); x += o.w + gap
    return a
BAND = strip(TICK, 18000); SKYB = strip(SKY); BAND = np.hstack([BAND, BAND[:, :W]]); assert BAND.shape[1] - W == 18000, BAND.shape; SKYB = np.hstack([SKYB] * 3)
def under(im, now, key, tag):
    g = next(g for g in SEGS if g[2] == key); i = int(round(now * FPS))
    say(tag, 31, CREAM).on(im, 40, ST - 5); r = say({'sky': 'los angeles', 'day': 'murray hill, new jersey', 'floors': 'officenoun.xyz/tour'}.get(key, 'officenoun.xyz/live'), 27, '#ffd9c9', 500); r.on(im, 1240 - r.w, ST - 1)
    if key == 'sky': x = int(round((now - g[0]) * FPS)) * 3; im[664:720] = SKYB[:, x:x + W]
    else: x = i * 4 % 18000; im[664:720] = BAND[:, x:x + W]
    im[664:720, :132] = bgr(SUN); say('in brief', 30, INK).on(im, 14, 668)
    for a, b, p, who in CAPS:
        if a <= now < b:
            im[ST + 42:664, :16] = bgr(TINT[who]); y = ST + 42 + (112 - 50 * len(p)) / 2 - 6
            for j, l in enumerate(p): say(l, 43, INK).on(im, 40, y + j * 50)
            break
def live(im, s, x=36, y=26): o = say(s, 31, CREAM); cv2.rectangle(im, (x, y), (x + o.w + 52, y + 46), bgr(RED), -1); cv2.circle(im, (x + 24, y + 23), 8, bgr(CREAM), -1, cv2.LINE_AA); o.on(im, x + 40, y - 1)
@functools.lru_cache(None)
def spun(who, z, a): o = face(who, z, 'shut').raw; n = int(48 * z); c = np.zeros((n, n, 4), np.uint8); y, x = (n - o.shape[0]) // 2, (n - o.shape[1]) // 2; c[y:y + o.shape[0], x:x + o.shape[1]] = o; return Over(cv2.warpAffine(c, cv2.getRotationMatrix2D((n / 2, n / 2), a, 1), (n, n), flags=cv2.INTER_LINEAR))
def leap(im, z, p, x0, x1, y, h): x = x0 + (x1 - x0) * p; o = spun('MOO', z, int(round((22 - 44 * p) / 2) * 2)); o.on(im, x - o.w / 2, y - h * math.sin(math.pi * p) - o.h / 2)
PINS = [(520, 90), (760, 300), (430, 330), (870, 120), (620, 210), (900, 380), (330, 200), (700, 60), (560, 420), (800, 220), (460, 180)]
def picture(shot, now, take, key):
    t = now - take[0]; k, _, arg = shot.partition(':'); T_ = take[1] - take[0]
    if k == 'slate':
        im = solid('A').copy(); tag = next(g for g in SEGS if g[2] == key)[3]; im[:ST] = solid('t-sun')[90:90 + ST]; z = min(150, int(150 * 1120 / wid(tag, 150))); e = back(clip(t / .22)); mid(im, tag, z, CREAM, 640 - (1 - e) * 900, 250 - z * .72); return im
    if k == 'wide':
        im = solid('wide').copy(); o = over({'cow': 'w-cow', 'door': 'w-door', 'moon': 'w-moon', 'map': 'w-map'}.get(arg, 'w-city')); im[44:324, 420:860] = o.raw[:, :, :3]
        if arg == 'cow': leap(im, 2, (now % 4) / 4, 440, 840, 150, 66)
        person(im, 'A', 10, 46, 402, now); person(im, 'B', 10, 914, 402, now); return im
    if k in 'AB':
        im = solid(k).copy(); o = framed(arg); cx = 936 if k == 'A' else 344; e = back(clip(t / .3)) if t < .3 else 1; o.on(im, cx - o.w / 2 + (1 - e) * (700 if k == 'A' else -700), 256 - o.h / 2 + 5 * math.sin(now * 1.1)); person(im, k, 14, 92 if k == 'A' else 740, ST, now); return im
    if k == 'full':
        a = across(arg); y0, y1 = WIDEPAN[arg][:2]; y1 = min(y1, a.shape[0] - ST); p = ease(clip((t - .7) / max(1.2, T_ - 1.7))); y = int(y0 + (y1 - y0) * p); im = solid('A').copy(); im[:ST] = a[y:y + ST]; return im
    if k == 'cow':
        im = solid(f'cow{int(now * 1.6) % 3}').copy(); leap(im, 2.4, (now % 5) / 5, 890, 1240, 176, 128); person(im, 'COW', 13, 24, ST, now); over('mic').on(im, 428, 286); live(im, 'live, the pasture'); return im
    if k == 'cowmoon': im = solid('cowmoon').copy(); leap(im, 6, clip(t / (T_ + .3)), 190, 1090, 330, 168); return im
    if k == 'moo': im = solid('moo').copy(); person(im, 'MOO', 13, 300, ST, now); live(im, 'live, the pasture'); return im
    if k == 'chart':
        im = solid('chart').copy(); ls = [l for l in LINES if l[2] == 'chart']; tx = [(ls[0][0], 150), (ls[0][0] + 1.9, 230), (ls[1][0], 230), (ls[1][0] + .8, 520), (ls[2][0], 520), (ls[2][0] + 1.5, 935), (ls[2][0] + 2.0, 935), (ls[3][0], 935), (ls[3][0] + 1.6, 1210)]; x = np.interp(now, [a for a, _ in tx], [b for _, b in tx]); up = ease(clip((now - ls[2][0] - 1.5) / .4)); y = 410 - 280 * up
        cv2.line(im, (150, 410), (int(min(x, 935)), 410), bgr(RED), 11, cv2.LINE_AA)
        if up > 0: cv2.line(im, (935, 410), (935, int(y)), bgr(RED), 11, cv2.LINE_AA)
        if x > 935: cv2.line(im, (935, 130), (int(x), 130), bgr(RED), 11, cv2.LINE_AA)
        o = face('MOO', 3, 'shut'); o.on(im, x - 48, y - 102); return im
    if k == 'two':
        r, h = arg.split(':'); w = {'cow': 'COW', 'calc': 'CALC', 'door': 'DOOR', 'tap': 'TAP', 'moon': 'MOON'}[r]; im = solid('two').copy(); over('b-' + h).on(im, 34, 32); over('b-' + r).on(im, 658, 32); person(im, h, 12, 134, 478, now); person(im, w, 12, 668 if r in ('cow', 'door', 'tap') else 760, 478, now)
        if r == 'moon': pass
        live(im, {'cow': 'the pasture', 'calc': 'the money desk', 'door': 'the door', 'tap': 'the tap', 'moon': 'the sky'}[r], 676, 46); return im
    if k == 'calc':
        im = solid('calc').copy(); j = 13 * math.sin(now * 5.3); m_ = 11 * math.sin(now * 4.1 + 1); b = [over(n).sized(172, 172) for n in ('p0', 'p1', 'd0', 'd1')]; b[0].on(im, 668, 57 + j); b[1].on(im, 806, 57 + m_); b[2].on(im, 668, 283); b[3].on(im, 806, 283); person(im, 'CALC', 14, 66, ST, now); return im
    if k == 'board':
        im = solid('board').copy(); b = [over(n).sized(196, 196) for n in ('p0', 'p1', 'd0', 'd1')]; two = key == 'cents'; ts = [l[0] for l in LINES if l[2] == 'board' and l[5] == key]; a = now - ts[0]; b[0].on(im, 74, 128); b[1].on(im, 212, 128); mid(im, 'sol', 44, CREAM, 241, 356)
        if a > .55: mid(im, '+', 170, SUN, 478, 78)
        if a > .8: e = back(clip((a - .8) / .25)); b[2].on(im, 548, 128 - (1 - e) * 300); b[3].on(im, 686, 128 - (1 - e) * 300); mid(im, 'dollars', 44, CREAM, 715, 356)
        if a > 1.5: mid(im, '=', 140, SUN, 936, 98); mid(im, '4¢', 190, CREAM, 1112, 62)
        return im
    if k == 'seven': im = solid('board').copy(); mid(im, '7', 460, SUN, 640, -92); return im
    if k == 'corridor': im = solid('corridor').copy(); g = next(q for q in SEGS if q[2] == key); over('snail-big').on(im, 60 + (now - g[0]) * 9, 218 + .8 * math.sin(now * 5)); return im
    if k == 'floor':
        n = int(arg); p = max(0, n - 1) + (n - max(0, n - 1)) * ease(clip(t / .7)); im = solid('floors-bg').copy(); y = int(round((13 - p) * ST)); im[:ST, 578:] = rooms_()[y:y + ST]; an = math.pi - p / 13 * math.pi + .012 * math.sin(now * 7) * (1 - clip((t - .7) / .5))
        c = (289, 356); cv2.line(im, c, (int(c[0] + 158 * math.cos(an)), int(c[1] - 158 * math.sin(an))), bgr(RED), 10, cv2.LINE_AA); cv2.circle(im, c, 22, bgr(INK), -1, cv2.LINE_AA); mid(im, 'going up.', 62, CREAM, 289, 398); return im
    if k == 'pennies': im = solid('pennies').copy(); on = talk_pen(now); over('p0').on(im, 350, 188 - (26 if on and int(now * 6) % 2 else 0)); over('p1').on(im, 670, 188 - (26 if on and not int(now * 6) % 2 else 0)); return im
    if k in ('door', 'door2'):
        im = solid(k).copy(); g = next(g for g in SEGS if g[2] == key); over('snail').on(im, 1190 - (now - g[0]) * 13 if k == 'door' else 660 - ((now - g[0]) * 9) % 500, 448 if k == 'door' else 450)
        if k == 'door': person(im, 'DOOR', 13, 96, ST, now); over('mic').on(im, 524, 286); live(im, 'live, the door')
        else:
            person(im, 'DOOR', 13, 800, ST, now); live(im, 'live, the door', 36, 26) if False else None; c = (720, 120)
            for L_, th, w_ in ((38, now * 1.05, 6), (24, now * 1.05 / 12 + 1.2, 8)): cv2.line(im, c, (int(c[0] + L_ * math.sin(th)), int(c[1] - L_ * math.cos(th))), bgr(INK), w_, cv2.LINE_AA)
        return im
    if k == 'tap':
        im = solid('tap').copy(); p = (now % 2.6) / 2.6; o = over('drop')
        if p < .55: s = .25 + .75 * p / .55; q = o.sized(80 * s, 112 * s); q.on(im, 947 - q.w / 2, 204)
        elif p < .74: o.on(im, 907, 204 + (400 - 204) * ((p - .55) / .19) ** 2)
        elif p < .9: [cv2.circle(im, (int(947 + d * (p - .74) * 520), int(384 - 90 * math.sin((p - .74) / .16 * math.pi))), 7, bgr(BLUE), -1, cv2.LINE_AA) for d in (-1, -.4, .5, 1)]
        person(im, 'TAP', 13, 70, ST, now); over('mic').on(im, 498, 286); live(im, 'live, the tap'); return im
    if k == 'moon': im = solid('moon').copy(); person(im, 'MOON', 13, 110, 486, now, int(6 * math.sin(now * 1.3))); return im
    if k == 'tide':
        im = solid('tide').copy(); q = clip((t - .6) / 2.6); x = 215 + 470 * ease(q); y = 250 - 112 * math.cos((x - 215) / 470 * math.pi); cv2.circle(im, (int(x), int(y)), 19, bgr(RED), -1, cv2.LINE_AA); cv2.circle(im, (int(x), int(y)), 9, bgr(CREAM), -1, cv2.LINE_AA)
        if q >= 1: mid(im, '3:07 pm', 84, INK, 685, 150); mid(im, 'minus 1.8 feet', 42, INK, 685, 262, 500)
        person(im, 'MOON', 8, 996, ST, now); return im
    if k == 'pool':
        im = solid('pool').copy(); [cv2.ellipse(im, (int(700 + 250 * math.sin(i * 2.1 + now * .25)), 300 + i * 26), (58, 5), 0, 0, 360, bgr('#7cc7de'), -1, cv2.LINE_AA) for i in range(5)]; c = cast_crab(); c.on(im, 60 + 26 * math.sin(now * .9), 512 - c.h - 6 - (6 if int(now * 3) % 2 else 0)); person(im, 'MOON', 8, 1000, 330, now); return im
    if k == 'trans':
        im = solid('trans').copy(); s = 1 + .05 * clip(t / T_); a = cv2.resize(im[:ST], None, fx=s, fy=s, interpolation=cv2.INTER_LINEAR); y, x = (a.shape[0] - ST) // 2, (a.shape[1] - W) // 2; im[:ST] = a[y:y + ST, x:x + W]; return im
    if k == 'podium':
        im = solid('podium').copy(); ls = [l for l in LINES if l[2] == 'podium']; a = now - ls[-1][0]
        if a > -.1: x = 1300 - 420 * clip((a + .1) / 2.6); o = over('snail').sized(196, 104); o.on(im, x, 400); mid(im, '8 h 54 min', 58, CREAM, 1010, 300)
        return im
    if k == 'notice': return solid('notice').copy()
    if k == 'map':
        im = solid('map').copy(); o = over('pin')
        for i, (x, y) in enumerate(PINS):
            b = t - .35 - i * .42
            if b > 0: o.on(im, x - 44, y - 20 - (1 - back(clip(b / .25))) * 260)
        return im
    if k == 'vox': im = solid('v-' + arg).copy(); w = {'taxi': 'TAXI', 'goldfish': 'FISH', 'owl': 'OWL'}[arg]; person(im, w, 14, 110, ST, now); over('mic').on(im, 590, 286); mid(im, {'taxi': 'a taxi', 'goldfish': 'a goldfish', 'owl': 'an owl'}[arg], 110, CREAM if arg == 'owl' else INK, 940, 120); mid(im, {'taxi': 'on the clock', 'goldfish': 'reception', 'owl': 'nights'}[arg], 46, CREAM if arg == 'owl' else INK, 940, 262, 500); return im
    raise KeyError(shot)
@functools.lru_cache(None)
def rooms_(): a = cv2.imread(PL + 'floors.png')[:, :, :3]; return cv2.resize(a, (702, ST * 14), interpolation=cv2.INTER_AREA)
def talk_pen(now): return next((True for a, b, s, w, x, k in LINES if w == 'PEN' and a <= now < b), False)
@functools.lru_cache(None)
def cast_crab(): return Over(cast('crab', 'red', None, 'square-black', 1).raw).__class__(cv2.resize(cast('crab', 'red', None, 'square-black', 1).raw, (32 * 7, 32 * 7), interpolation=cv2.INTER_NEAREST))
CAP = {}
def spot(k, i):
    c = CAP.get(k)
    if c is None or c[1] != i: v = cv2.VideoCapture(SPOT(k)); v.set(cv2.CAP_PROP_POS_FRAMES, i); c = CAP[k] = [v, i]
    ok, f = c[0].read(); c[1] = i + 1
    if ok: c.append(f) if len(c) < 3 else c.__setitem__(2, f)
    return (f if ok else c[2]).copy()
def opening(now):
    if now < 4.1:
        im = solid('t-sky').copy(); s = 1 + .16 * ease(clip(now / 4.1)); a = cv2.resize(im, None, fx=s, fy=s, interpolation=cv2.INTER_LINEAR); x, y = (a.shape[1] - W) // 2, int((a.shape[0] - H) * .28); im = a[y:y + H, x:x + W].copy(); cy = int(90 * s - y)
        for j in range(3):
            p = (now * .7 + j / 3) % 1; m = im.copy(); cv2.circle(m, (640, cy), int(20 + 330 * p), bgr(SUN), 6, cv2.LINE_AA); im = cv2.addWeighted(im, p, m, 1 - p, 0)
        return im
    im = solid('t-sun').copy(); M = cv2.getRotationMatrix2D((640, 400), now * 5, 2.2); im = cv2.warpAffine(im, M, (W, H), borderMode=cv2.BORDER_REPLICATE)
    for i, (t0, y) in enumerate(((4.2, -48), (4.75, 163), (5.3, 346))):
        e = clip((now - t0) / .2)
        if e > 0: o = over(f't-{i}'); s = 1 + 1.1 * (1 - ease(e)); q = o if s < 1.01 else o.sized(o.w * s, o.h * s); q.on(im, 640 - q.w / 2, y + 160 - q.h / 2 - 20, int(256 * e))
    if now > 7.4: over('t-line').on(im, 40, 628, int(256 * clip((now - 7.4) / .3)))
    if now > OPEN - .3: im = cv2.addWeighted(im, clip((OPEN - now) / .3), solid('t-sun'), 1 - clip((OPEN - now) / .3), 0)
    return im
CRAWLIM = None
def frame(i):
    global CRAWLIM
    now = i / FPS; tk = next(k for k in reversed(TAKES) if k[0] <= now + 1e-6); shot, key = tk[2], tk[3]
    if shot == 'open': return opening(now)
    if shot == 'bumper': return solid('bumper').copy()
    if shot.startswith('spot:'): return spot(shot[5:], int(round((now - tk[0]) * FPS)))
    if shot == 'crawl':
        if CRAWLIM is None: a = cv2.imread(PL + 'crawl.png')[:, :, :3] if cv2.imread(PL + 'crawl.png', cv2.IMREAD_UNCHANGED).shape[2] == 3 else None; b = cv2.imread(PL + 'crawl.png', cv2.IMREAD_UNCHANGED); al = b[:, :, 3:].astype(np.uint16) if b.shape[2] == 4 else None; bg = np.zeros((b.shape[0] + 2 * H, W, 3), np.uint8); bg[:] = bgr(DEEP); r = bg[H:H + b.shape[0]]; r[:] = ((r * (255 - al) + b[:, :, :3].astype(np.uint16) * al) // 255).astype(np.uint8) if al is not None else b; CRAWLIM = bg
        y = (now - tk[0] + .0) / (tk[1] - tk[0]) * (CRAWLIM.shape[0] - H); yi = int(y); f = y - yi; a = CRAWLIM[yi:yi + H]; b = CRAWLIM[min(yi + 1, CRAWLIM.shape[0] - H):][:H]; return cv2.addWeighted(a, 1 - f, b, f, 0)
    if shot == 'test':
        im = solid('test').copy(); left = max(0, math.ceil(tk[1] - now)); mid(im, f'the news is back in {left}.' if left else 'here it is.', 50, CREAM, 640, 626); return im
    seg = next(g for g in SEGS if g[2] == key); im = picture(shot, now, tk, key); under(im, now, key, seg[3]); return im
ENC = lambda out: ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', '30', '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-profile:v', 'high', '-level', '4.0', '-preset', 'veryfast', '-crf', '23', '-maxrate', '4M', '-bufsize', '8M', '-bf', '0', '-g', '180', '-keyint_min', '180', '-sc_threshold', '0', '-threads', '2', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-video_track_timescale', '90000', out]
def chunk(k):
    o = f'{D}out/c{k:02d}'; p = subprocess.Popen(ENC(o + '.tmp.mp4'), stdin=subprocess.PIPE); [p.stdin.write(frame(i).tobytes()) for i in range(k * CH * FPS, (k + 1) * CH * FPS)]; p.stdin.close(); assert p.wait() == 0; os.rename(o + '.tmp.mp4', o + '.mp4'); print('chunk', k, os.path.getsize(o + '.mp4') // 1000, 'KB', flush=True)
if __name__ == '__main__':
    c = sys.argv[1]
    if c == 'time': print('crawl', round(CRAWL, 1)); [print(f'{int(g[0]) // 60}:{g[0] % 60:04.1f}', round(g[1] - g[0], 1), g[2], g[3]) for g in SEGS]
    if c == 'still': [cv2.imwrite(f'{D}st-{float(t):.1f}.png', frame(int(float(t) * FPS))) for t in sys.argv[2:]]
    if c == 'sheet':
        ts = []; seen = set()
        for a, b, s, k in TAKES:
            if s.startswith('spot') : continue
            q = (s, k) if s in ('slate',) else s
            if q in seen: continue
            seen.add(q); ts.append(a + min((b - a) * .7, 4.2) if s != 'slate' else a + .6)
        fs = [cv2.resize(frame(int(t * FPS)), (640, 360), interpolation=cv2.INTER_AREA) for t in ts]; print(len(fs))
        while len(fs) % 12: fs.append(np.zeros((360, 640, 3), np.uint8))
        for j in range(0, len(fs), 12): cv2.imwrite(f'{D}sheet{j // 12}.jpg', np.vstack([np.hstack(fs[j + r:j + r + 3]) for r in range(0, 12, 3)]), [cv2.IMWRITE_JPEG_QUALITY, 86])
    if c == 'chunk': [chunk(int(k)) for k in sys.argv[2:]]
