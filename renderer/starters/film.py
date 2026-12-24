"""please welcome our new starters. twelve works from 1931, on their first day.
   python3 film.py out.mp4            the film (40.5 s, with sound)
   python3 film.py out.png T [T ...]  stills, side by side"""
import sys, os, json, math, base64, subprocess
OUT = sys.argv[1]; AT = [float(a) for a in sys.argv[2:]]; sys.argv = ['x']
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/fifteen', '/tmp/live/renderer/receipts']
import numpy as np, cv2, soundfile as sf
from show import PART, folk
from playwright.sync_api import sync_playwright
W, H, FPS, SR, BAR = 1080, 1350, 30, 48000, 2.7; TMP = '/tmp/wk/starters'; os.makedirs(TMP, exist_ok=True)
CAST = json.load(open(HERE + '/cast.json'))['people']; NAVY, CREAM, PAPER, SUN, RED = '#13204d', '#ffeecb', '#fbf8f0', '#ffb81f', '#c92c12'; N = len(CAST); DUR = BAR * (N + 3)
SPLIT = {'the joy of cooking': ['the joy', 'of cooking'], 'the good earth': ['the good', 'earth'], 'as time goes by': ['as time', 'goes by'], 'up a lazy river': ['up a lazy', 'river'], 'dr. jekyll and mr. hyde': ['dr. jekyll', 'and mr. hyde'], 'minnie the moocher': ['minnie', 'the moocher'], 'the public enemy': ['the public', 'enemy']}
def grid(p):
    gr = folk.grid([PART['bodies']['body-' + p['body']], PART['heads']['head-' + p['head']], PART['glasses']['glasses-' + p['glasses']]]); im = np.zeros((32, 32, 4), np.uint8)
    for j in range(32):
        for i in range(32):
            if gr[j][i]: im[j, i] = [int(gr[j][i][k:k + 2], 16) for k in (4, 2, 0)] + [255]
    return im
def big(p, z): return cv2.resize(grid(p), (32 * z, 32 * z), interpolation=cv2.INTER_NEAREST)
def tag(p, x, y, z): s = 32 * z; return f'<image href="data:image/png;base64,{base64.b64encode(cv2.imencode(".png", big(p, z))[1]).decode()}" x="{x - s // 2}" y="{y - s}" width="{s}" height="{s}" style="image-rendering:pixelated"/>'
def t(x, y, s, size, f=NAVY, w=700, a='start', ls=None): return f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{w}" fill="{f}" text-anchor="{a}" letter-spacing="{-size * .028 if ls is None else ls:.1f}">{s}</text>'
def rect(x, y, w, h, f, r=0): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{f}"/>'
def ink(c): return CREAM if c in ('#33488f', '#c92c12') else NAVY
FLOOR, BAND = 1096, 230                                                    # where they stand; how tall the strip with the job is
def card(k):
    p = CAST[k]; c = ink(p['color']); ls = SPLIT.get(p['name'], [p['name']]); z = 152 if len(ls) == 1 else 122; y = 232 if len(ls) == 1 else 200
    o = [rect(0, 0, W, H, p['color']), rect(0, FLOOR, W, H - FLOOR, NAVY if c == NAVY else '#0b1533'), t(60, 84, 'new starter', 38, c, 700, ls=0), t(1020, 84, f'{k + 1} of {N}', 38, c, 500, 'end', 0)]
    for i, l in enumerate(ls): o.append(t(54, y + i * 124, l, z, c))
    return ''.join(o) + t(60, y + (len(ls) - 1) * 124 + 64, p['what'] + ', 1931', 38, c, 500, ls=0)
def band(k):
    j = CAST[k]['job']; ls = ["it's the doctor's name.", "he'll tell you."] if len(j) > 30 else [j]; z = 62 if len(ls) > 1 else 88
    return rect(0, 0, W, BAND, PAPER) + ''.join(t(54, (BAND // 2 + z * .33 if len(ls) == 1 else 96 + i * 74), l, z, RED if i == len(ls) - 1 else NAVY) for i, l in enumerate(ls)) + t(1026, BAND - 34, '@officenoun', 30, NAVY, 700, 'end', 0)
ALL = [q for p in CAST for q in ([p, p['second']] if 'second' in p else [p])]
def title():
    o = [rect(0, 0, W, H, SUN), rect(0, 1150, W, 200, NAVY), t(54, 206, 'please', 166), t(54, 366, 'welcome our', 166), t(54, 526, 'new starters.', 166, RED), t(60, 626, 'twelve of them. all from 1931.', 50, NAVY, 500, ls=0)]
    return ''.join(o)
def last():
    o = [rect(0, 0, W, H, SUN), rect(0, 1150, W, 200, NAVY), t(54, 190, 'they belong to', 124), t(54, 310, 'everybody now.', 124, RED), t(58, 400, 'in the us, from january 1, 2027.', 44, NAVY, 500, ls=0), t(60, 1284, 'officenoun.xyz/new-starters', 50, CREAM, 700, ls=0), t(1026, 1284, '@officenoun', 34, CREAM, 500, 'end', 0)]
    for i, p in enumerate(ALL): r = 0 if i < 6 else 1; n = 6 if r == 0 else 7; o.append(tag(p, 540 + (i - (0 if r == 0 else 6) - (n - 1) / 2) * 148, 830 if r == 0 else 1150, 5) if r else tag(p, 540 + (i - 2.5) * 148, 830, 5))
    return ''.join(o[:2]) + rect(60, 830, 960, 16, '#d99a10', 8) + ''.join(o[2:])
FONT = '/tmp/wk/presents/public/lights/jost-latin-%d-normal.woff2'; CSS = f'<style>@font-face{{font-family:J;src:url(file://{FONT % 700});font-weight:700}}@font-face{{font-family:J;src:url(file://{FONT % 500});font-weight:500}}body{{margin:0}}svg{{display:block;font-family:J}}</style>'
def draw(jobs):
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files']); g = b.new_page(viewport={'width': W, 'height': H})
        for name, body, h in jobs:
            open(TMP + '/p.html', 'w').write(CSS + f'<svg width="{W}" height="{h}" viewBox="0 0 {W} {h}" xmlns="http://www.w3.org/2000/svg">{body}</svg>'); g.goto(f'file://{TMP}/p.html'); g.evaluate('document.fonts.ready'); g.wait_for_timeout(120)
            g.screenshot(path=f'{TMP}/{name}.png', clip={'x': 0, 'y': 0, 'width': W, 'height': h})
        b.close()
draw([('title', title(), H), ('last', last(), H)] + [(f'c{k}', card(k), H) for k in range(N)] + [(f'b{k}', band(k), BAND) for k in range(N)])
rd = lambda n: cv2.imread(f'{TMP}/{n}.png'); TITLE, LAST, CARD, STRIP = rd('title'), rd('last'), [rd(f'c{k}') for k in range(N)], [rd(f'b{k}') for k in range(N)]
def eyes(p, z):   # just the lenses, for when the lights are off
    gr = folk.grid([PART['glasses']['glasses-' + p['glasses']]]); im = np.zeros((32, 32, 4), np.uint8)
    for j in range(32):
        for i in range(32):
            if gr[j][i] and gr[j][i].lower().lstrip('#')[:6] in ('ffffff', '000000'): im[j, i] = [int(gr[j][i][k:k + 2], 16) for k in (4, 2, 0)] + [255]
    return cv2.resize(im, (32 * z, 32 * z), interpolation=cv2.INTER_NEAREST)
Z = 20; EYES = {k: eyes(p, Z) for k, p in enumerate(CAST) if p['name'] == 'city lights'}; SPR = [big(p, Z) for p in CAST]; SEC = {k: big(p['second'], Z) for k, p in enumerate(CAST) if 'second' in p}; QUEUE = [big(p, 7) for p in ALL]; FAX = big(dict(body='grayscale-8', head='fax-machine', glasses='square-black'), Z)
def paste(fr, im, cx, foot, ang=0.0, sq=1.0):
    """a whole person, feet at foot. a small lean or squash is allowed, a crop isn't"""
    h, w = im.shape[:2]
    if ang or sq != 1.0:
        M = cv2.getRotationMatrix2D((w / 2, h), ang, 1.0); M[1] *= 1; S = np.array([[1 / math.sqrt(sq), 0, w / 2 * (1 - 1 / math.sqrt(sq))], [0, sq, h * (1 - sq)], [0, 0, 1]]); M = (np.vstack([M, [0, 0, 1]]) @ S)[:2]; im = cv2.warpAffine(im, M, (w, h), flags=cv2.INTER_NEAREST)
    x, y = int(round(cx - w / 2)), int(round(foot - h)); x0, x1 = max(0, x), min(W, x + w); y0 = max(0, y)
    if x1 <= x0: return
    a = im[y0 - y:, x0 - x:x1 - x]; m = a[..., 3] > 0; fr[y0:y0 + a.shape[0], x0:x1][m] = a[..., :3][m]
ease = lambda u: 1 - (1 - min(1, max(0, u))) ** 3
def walk(t0, n=.42, frm=-360, to=540):
    """in from the left with a bounce in the step. returns x and how far off the floor"""
    u = min(1, max(0, t0 / n)); return frm + (to - frm) * ease(u), (abs(math.sin(u * math.pi * 3)) * 26 if u < 1 else 0)
FLASH, STAMP = .62, 1.02                                                    # the photo, and then the job
def scene(k, s):
    name = CAST[k]['name']; fr = CARD[k].copy(); im = SPR[k]; x, up = walk(s); ang = 0; sq = 1 - .05 * max(0, math.sin((s - .42) * 16)) * math.exp(-(s - .42) * 7) if s > .42 else 1.0; dim = 1.0
    if name == 'up a lazy river': x, up = -360 + 1800 * s / BAR, abs(math.sin(s * 5.2)) * 14; sq = 1.0               # part time: never stops walking
    if name == 'the waves' and s > STAMP: ang = 5 * math.sin((s - STAMP) * 9) * min(1, (s - STAMP) * 3)
    if name == 'as time goes by' and s > .45: ang = 3.2 * (1 if int(s / .675 * 2) % 2 else -1)
    if name == 'dr. jekyll and mr. hyde' and (FLASH <= s < 1.55 or s >= 2.1): im = SEC[k]
    if name == 'minnie the moocher' and s > 1.65: u = (s - 1.65) / .8; x = 540 + 1100 * u * u; up = abs(math.sin(u * 22)) * 14
    if name == 'the public enemy': x += 7 * math.sin(s * 91); up += 5 * abs(math.sin(s * 67))
    if name == 'city lights' and s > 1.75: dim = .16
    if name == 'the public enemy' and s > 1.55: x -= 238 * ease((s - 1.55) / .4); paste(fr, FAX, 1440 - 612 * ease((s - 1.55) / .5), FLOOR)
    if name == 'all of me' and s > 1.6: sq = 1 + .03 * math.sin((s - 1.6) * 5)
    paste(fr, im, x, FLOOR - up, ang, sq)
    if FLASH <= s < FLASH + .2: a = [1, .8, .5, .3, .16, .06][min(5, int((s - FLASH) * FPS))]; fr = cv2.addWeighted(fr, 1 - a, np.full_like(fr, 255), a, 0)
    if dim < 1: fr = cv2.convertScaleAbs(fr, alpha=dim); (2.25 < s < 2.36) or paste(fr, EYES[k], x, FLOOR - up)      # one blink
    if s >= STAMP:
        u = min(1, (s - STAMP) / .12); y = H - BAND + int(60 * (1 - u) ** 2) - (6 if .12 <= s - STAMP < .17 else 0); st = np.vstack([STRIP[k], STRIP[k][-8:]])[:H - y]; fr[y:H] = st if dim == 1 else cv2.convertScaleAbs(st, alpha=.45)
    return fr
def frame(tm):
    b = int(tm // BAR); s = tm - b * BAR
    if b == 0:                                                              # the queue at the door shuffles up
        fr = TITLE.copy()
        for i, im in enumerate(QUEUE): x = 1010 - i * 178 + 300 * ease(tm / 2.2) - 300 + (40 if tm > 1.9 else 0) * ease((tm - 1.9) / .4); paste(fr, im, x, 1150 - abs(math.sin(tm * 6 + i * 1.3)) * 10 * (1 - ease((tm - .2) / 2)))
        return fr
    if b <= N: return scene(b - 1, s)
    s = tm - (N + 1) * BAR; fr = LAST
    if s < .2: a = [1, .8, .5, .3, .16, .06][min(5, int(s * FPS))]; fr = cv2.addWeighted(fr, 1 - a, np.full_like(fr, 255), a, 0)
    return fr
if AT: cv2.imwrite(OUT, cv2.hconcat([cv2.resize(frame(a), (W // 2, H // 2), interpolation=cv2.INTER_AREA) for a in AT])); sys.exit()
# ---- the tune: one chord a person, a walking bass, a shutter and a stamp
from scipy.signal import butter, lfilter
y = np.zeros(int(SR * (DUR + 3))); r = np.random.default_rng(31); mid = lambda n: 440 * 2 ** ((n - 69) / 12)
def add(at, x): i = int(at * SR); y[i:i + len(x)] += x
def env(n, a=.004): q = np.arange(int(n * SR)) / SR; return q, np.minimum(1, q / a)
def pluck(at, n, g=.2, d=.8): f = mid(n); q, e = env(d); add(at, g * e * (np.sin(2 * np.pi * f * q) * np.exp(-q * 7) + .4 * np.sin(2 * np.pi * f * 3.93 * q) * np.exp(-q * 24)))
def bass(at, n, g=.32): f = mid(n); q, e = env(.5, .006); add(at, g * e * (np.sin(2 * np.pi * f * q) + .35 * np.sin(4 * np.pi * f * q) + .12 * np.sin(6 * np.pi * f * q)) * np.exp(-q * 6))
def step(at, g=.13): q, e = env(.09, .001); add(at, g * e * np.sin(2 * np.pi * (150 * q + 3 * (1 - np.exp(-q * 60)))) * np.exp(-q * 55))
def noise(at, n, lo, hi, g): m = int(n * SR); b, a = butter(2, [lo / (SR / 2), hi / (SR / 2)], 'band'); add(at, lfilter(b, a, r.normal(0, 1, m)) * np.exp(-np.arange(m) / SR * (5 / n)) * g)
def shutter(at): noise(at, .05, 1800, 9000, .5); noise(at + .07, .05, 1200, 7000, .35); q, e = env(.5, .02); add(at + .02, .035 * e * np.sin(2 * np.pi * (5200 * q + 900 * q * q)) * np.exp(-q * 5))
def stamp(at): q, e = env(.22, .001); add(at, .6 * e * np.sin(2 * np.pi * (72 * q + 2.2 * (1 - np.exp(-q * 45)))) * np.exp(-q * 20)); noise(at, .06, 300, 2400, .35)
def bell(at, f=1568., g=.2):
    q, e = env(2.4, .001); add(at, g * e * sum(a * np.sin(2 * np.pi * f * m * q) * np.exp(-q * d) for m, a, d in ((1, 1, 2.1), (2.76, .5, 4.2), (5.4, .24, 8))))
CH = [(48, (64, 67, 72)), (48, (64, 67, 72)), (45, (64, 69, 72)), (50, (65, 69, 74)), (43, (65, 71, 74)), (48, (64, 67, 72)), (41, (65, 69, 72)), (48, (64, 67, 72)), (43, (62, 67, 71)), (45, (64, 69, 72)), (52, (64, 68, 71)), (45, (64, 69, 72)), (43, (65, 71, 74)), (48, (64, 67, 72)), (48, (64, 67, 72))]
TUNE = [(79, 76, 72), (79, 81, 79), (76, 81, 76), (77, 81, 77), (79, 83, 79), (84, 79, 76), (81, 77, 72), (76, 79, 76), (74, 71, 74), (72, 76, 81), (80, 76, 71), (72, 69, 76), (74, 77, 79), (84, 88, 84), (84, 79, 72)]
beat = BAR / 4
for b, ((lo, ch), tu) in enumerate(zip(CH, TUNE)):
    o = b * BAR; bass(o, lo); bass(o + 2 * beat, lo + 7 if lo < 50 else lo - 5, .24)
    if b < N + 2:
        for q in (1, 3): [pluck(o + q * beat, n, .085, .35) for n in ch]
    for q, n in zip((.0, 1.5, 2.5), tu): pluck(o + q * beat, n, .2 if b <= N else .15)
    if 1 <= b <= N:
        nm = CAST[b - 1]['name']; shutter(o + FLASH); stamp(o + STAMP)
        if nm == 'up a lazy river': [step(o + i * .6, .1) for i in range(5)]
        else: [step(o + i * .14) for i in range(3)]
        if nm == 'as time goes by': [noise(o + .45 + i * .3375, .02, 2500, 8000, .22) for i in range(7)]
        if nm == 'city lights': noise(o + 1.75, .03, 900, 5000, .7)
        if nm == 'the joy of cooking': bell(o + 1.5, 2093, .12)
        if nm == 'minnie the moocher': [step(o + 1.65 + i * .115, .1) for i in range(7)]
        if nm == 'the public enemy': q = np.arange(int(2.5 * SR)) / SR; add(o + .1, .02 * np.sign(np.sin(2 * np.pi * (410 * q + 5 * np.sin(2 * np.pi * 5.5 * q)))) * np.sin(np.pi * q / 2.5)); noise(o + 1.6, .5, 400, 1800, .12)
        if nm == 'dr. jekyll and mr. hyde': [pluck(o + a, n, .16, .3) for a, n in ((FLASH, 52), (1.55, 79), (2.1, 51))]
shutter((N + 1) * BAR); bell((N + 1) * BAR + .1, 1046.5, .16); bell((N + 2) * BAR, 784., .12)
y = y[:int(SR * DUR)]; y[-int(.7 * SR):] *= np.linspace(1, 0, int(.7 * SR)); y = np.tanh(y * 1.5) / 1.5; y *= .72 / np.abs(y).max(); sf.write(TMP + '/a.wav', np.stack([y, np.roll(y, 13)], 1).astype(np.float32), SR, subtype='PCM_16')
ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', TMP + '/a.wav', '-c:v', 'libx264', '-crf', '18', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-shortest', TMP + '/tmp.mp4'], stdin=subprocess.PIPE)
for n in range(int(round(DUR * FPS))): ff.stdin.write(cv2.cvtColor(frame(n / FPS), cv2.COLOR_BGR2RGB).tobytes())
ff.stdin.close(); assert ff.wait() == 0; os.replace(TMP + '/tmp.mp4', OUT); print(OUT, DUR, 's')
