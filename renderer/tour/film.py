"""the office tour, by elevator.   python3 film.py check | film   -> /tmp/tour/tour.mp4 (1080x1350, 30 a second)"""
import sys, os, json, math, hashlib, subprocess, wave
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/tour']; os.chdir('/tmp/live/renderer')
import numpy as np, cv2, soundfile as sf, folk
from PIL import Image, ImageDraw, ImageFont
from scipy.signal import resample_poly, butter, sosfilt
from lines import LINES, W as WHO
W, H, FPS, SR = 1080, 1350, 30, 48000; CAPH = 214; VIEW = H - CAPH; R_ = json.load(open('/tmp/tour/rooms.json')); ROOF, ROOMS = R_['roof'], R_['rooms']; FH = 560
B = cv2.imread('/tmp/tour/building.png')[:, :, :3]; J7, J5 = '/home/claude/pc-two/public/printer/type/jost-700.ttf', '/home/claude/pc-two/public/printer/type/jost-500.ttf'
bgr = lambda h: (int(h[5:7], 16), int(h[3:5], 16), int(h[1:3], 16)); INK, CREAM, SUN, CORAL, RED = map(bgr, ('#13204d', '#ffeecb', '#ffb81f', '#ff5f3f', '#c92c12'))
ease = lambda k: k * k * (3 - 2 * k); clip = lambda v, a=0., b=1.: max(a, min(b, v))
PART = {k: {p['filename']: p for p in folk.IMGS[k]} for k in ('bodies', 'heads', 'glasses')}
def cast(h, b, g, z):
    gr = folk.grid([PART['bodies']['body-' + b], PART['heads']['head-' + h], PART['glasses']['glasses-' + (g if g.startswith('square') else 'square-' + g)]]); a = np.zeros((32, 32, 4), np.uint8)
    for y in range(32):
        for x in range(32):
            if gr[y][x]: a[y, x] = [int(gr[y][x][i:i + 2], 16) for i in (4, 2, 0)] + [255]
    q = int(round(32 * z)); return cv2.resize(a, (q, q), interpolation=cv2.INTER_NEAREST)
def on(im, a, x, y):
    x, y = int(x), int(y); h, w = a.shape[:2]; x0, y0, x1, y1 = max(0, x), max(0, y), min(im.shape[1], x + w), min(im.shape[0], y + h)
    if x1 <= x0 or y1 <= y0: return
    s = a[y0 - y:y1 - y, x0 - x:x1 - x]; r = im[y0:y1, x0:x1]; k = s[:, :, 3:].astype(np.uint16); r[:] = ((r * (255 - k) + s[:, :, :3].astype(np.uint16) * k + 127) // 255).astype(np.uint8)
FOLK = {m['label']: [(cast(*w[:3], w[4]), w[3], w[5] if len(w) > 5 else 530) for w in m['who']] for m in ROOMS}; ME = cast(WHO['head'], WHO['body'], WHO['glasses'], 8); LATE = cast('snowman', 'purple', 'black', 5)
Y = {m['label']: m['y'] for m in ROOMS}; ORDER = [m['label'] for m in ROOMS] + ['roof']; Y['roof'] = ROOF - 560
# ---- when: the elevator starts moving a little before it starts talking
say = lambda s: '/tmp/tour/say/' + hashlib.sha1(s.encode()).hexdigest()[:14] + '.wav'
RIDE, t, STOP, TALK = .72, 1.5, [], []
for i, (f, s, c) in enumerate(LINES):
    d = sf.info(say(s)).duration
    if not STOP or STOP[-1][0] != f:
        if STOP: STOP[-1][2] = t; t += RIDE * (.55 if f == '13' else .62)
        STOP.append([f, t, 0])
    TALK.append((t, t + d, c, f)); t += d + (.12 if f == '13' else .34 if i + 1 < len(LINES) and LINES[i + 1][0] == f else .26)
STOP[-1][2] = t; END = t; T = math.ceil((END + 3.6) * FPS) / FPS; N = int(round(T * FPS))
def where(t):
    """how far up the car is, in building pixels: the top of the room it's level with"""
    a = Y['g']
    for i, (f, t0, _) in enumerate(STOP):
        if i and t >= t0 - RIDE * .62: k = ease(clip((t - (t0 - RIDE * .62)) / RIDE)); a = Y[STOP[i - 1][0]] + (Y[f] - Y[STOP[i - 1][0]]) * k
    return a
def at(t):
    for f, a, b in reversed(STOP):
        if t >= a - .05: return f, t - a
    return 'g', 0
# ---- the words
def caption(s, big=False):
    im = Image.new('RGB', (W, CAPH), '#ffeecb'); d = ImageDraw.Draw(im)
    for z in (60, 56, 52, 48, 44):
        ft = ImageFont.truetype(J7, z); ws = s.split(); L = []; cur = ''
        for w in ws:
            q = (cur + ' ' + w).strip()
            if ft.getlength(q) <= 980: cur = q
            else: L.append(cur); cur = w
        L.append(cur)
        if len(L) * z * 1.1 <= CAPH - 34: break
    y = CAPH / 2 - (len(L) - 1) * z * 1.1 / 2
    for k, l in enumerate(L): d.text((52, y + k * z * 1.1), l, font=ft, fill='#13204d', anchor='lm')
    a = np.array(im)[:, :, ::-1].copy(); a[:, :20] = CORAL; return a
CAPS = [caption(c) for *_, c, _ in TALK]; EMPTY = np.full((CAPH, W, 3), CREAM, np.uint8); EMPTY[:, :20] = CORAL
def endcard():
    im = Image.new('RGB', (W, CAPH), '#13204d'); d = ImageDraw.Draw(im); d.text((52, 84), 'officenoun.xyz/tour', font=ImageFont.truetype(J7, 92), fill='#ffb81f', anchor='lm'); d.text((54, 164), 'walk around. mind floor thirteen.', font=ImageFont.truetype(J5, 42), fill='#ffeecb', anchor='lm'); d.text((1034, 166), '@officenoun', font=ImageFont.truetype(J7, 36), fill='#8fb4ff', anchor='rm'); return np.array(im)[:, :, ::-1].copy()
LAST = endcard()
def opening():
    im = Image.new('RGB', (W, CAPH), '#13204d'); d = ImageDraw.Draw(im); d.text((50, 82), 'the office tour.', font=ImageFont.truetype(J7, 106), fill='#ffeecb', anchor='lm'); d.text((54, 166), f"riding today: {WHO['name']}", font=ImageFont.truetype(J5, 44), fill='#ffb81f', anchor='lm'); return np.array(im)[:, :, ::-1].copy()
FIRST = opening()
def moon(r=250):
    s = 2; q = Image.new('RGBA', (2 * r * s, 2 * r * s)); d = ImageDraw.Draw(q); d.ellipse((0, 0, 2 * r * s - 1, 2 * r * s - 1), fill='#fff1cf')
    for x, y, k in ((-.35, -.3, .2), (.25, -.45, .13), (.35, .1, .24), (-.2, .35, .17), (-.55, .1, .1), (.05, .02, .08), (.1, .62, .12)): d.ellipse(((r + x * r - k * r) * s, (r + y * r - k * r) * s, (r + x * r + k * r) * s, (r + y * r + k * r) * s), fill='#f3dca6')
    return np.array(q.resize((2 * r, 2 * r), Image.LANCZOS))[:, :, [2, 1, 0, 3]]
MOON = moon()
def label(s, z, c, bg=None, pad=16):
    ft = ImageFont.truetype(J7, z); w = int(ft.getlength(s)); q = Image.new('RGBA', (w + 2 * pad, int(z * 1.25)), bg or (0, 0, 0, 0)); ImageDraw.Draw(q).text((pad, q.height / 2), s, font=ft, fill=c, anchor='lm'); return np.array(q)[:, :, [2, 1, 0, 3]]
NUM = {f: label('roof' if f == 'roof' else f, 54, '#ffb81f') for f in ORDER}; AIR = [label('on air', 58, '#ffeecb', c, 22) for c in ('#c92c12', '#6b1a10')]; MIN = [label('minute 9', 0 + 40, '#ffb81f')]
LV = np.zeros(N + 2)
for (a, b, c, f), (_, s, _) in zip(TALK, LINES):
    x, sr = sf.read(say(s)); n = sr // FPS; m = len(x) // n; r = np.sqrt((x[:m * n].reshape(m, n) ** 2).mean(1)); i = int(a * FPS); LV[i:i + m] = np.maximum(LV[i:i + m], (r / (np.percentile(r, 92) + 1e-9))[:len(LV) - i])
def frame(i):
    t = i / FPS; y = where(t); f, k = at(t); top = y - (VIEW - 530) / 2; top = max(0, min(B.shape[0] - VIEW, top)); it = int(round(top)); im = np.empty((H, W, 3), np.uint8); im[:VIEW] = B[it:it + VIEW]
    v = im[:VIEW]
    if t > STOP[-1][1] - 1.2: q = ease(clip((t - STOP[-1][1] + .9) / 1.6)); on(v, MOON, 520, 1130 - 1010 * q + (ROOF - 560 - (VIEW - 530) / 2 - it)); 
    if t > STOP[-1][1] - 1.2:  # the sign stands in front of the moon
        y1 = ROOF - 330 - it; seg = B[max(0, it + max(0, y1)):it + VIEW, 350:]; p = v[max(0, y1):, 350:]; m = (np.abs(seg.astype(int) - np.array(SUN)).sum(2) < 60) | (np.abs(seg.astype(int) - np.array(bgr('#aeb2c4'))).sum(2) < 40) | (np.arange(seg.shape[0])[:, None] + max(0, y1) + it >= ROOF - 30); p[m] = seg[m]
    for l, who in FOLK.items():
        ry = Y[l] - it
        if ry > VIEW or ry < -FH: continue
        act = l == f
        for n, (a, x, g) in enumerate(who):
            hop = 0
            if act and l == '7': hop = 26 * max(0, math.sin((k * 5 - n * 1.05))) if k * 5 - n * 1.05 < math.pi and k * 5 > n * 1.05 else 0
            elif act: hop = 20 * abs(math.sin(k * 7)) * math.exp(-k * 1.6)
            on(v, a, 350 + x, ry + g - a.shape[0] - hop)
        if l == '5' and act and k > 1.5: on(v, LATE, 914, ry + 530 - 160 - 22 * abs(math.sin((k - 1.5) * 7)) * math.exp(-(k - 1.5) * 1.8))
        if l == '10': on(v, AIR[0 if not act or int(t * 2.4) % 2 == 0 else 1], 350 + 440, ry + 128)
        if l == '3' and act:
            for q in range(3): pts = np.array([[350 + 306 + q * 18 + 7 * math.sin(k * 4 + j * .6 + q), ry + 366 - j * 9] for j in range(8)], np.int32); cv2.polylines(v, [pts], False, CREAM, 5, cv2.LINE_AA)
        if l == '4' and act:
            q = k - 2.5
            if 0 < q < .7: cv2.ellipse(v, (350 + 459, ry + 294), (int(150 + 330 * q), int(38 + 90 * q)), 0, 0, 360, CREAM, max(2, int(14 * (1 - q / .7))), cv2.LINE_AA)
        if l == 'g' and act and (2.9 < k % 9 < 3.05 or 3.2 < k % 9 < 3.35): cv2.circle(v, (350 + 180, ry + 420), 26, SUN, -1, cv2.LINE_AA); cv2.circle(v, (350 + 478, ry + 420), 26, SUN, -1, cv2.LINE_AA)
        if l == '9' and act and .1 < k < .9: q = k - .1; cv2.ellipse(v, (350 + 578, ry + 366), (int(60 + 120 * q), int(40 + 80 * q)), 0, 200, 340, CREAM, 7, cv2.LINE_AA)
    # the car
    cy = int(round(y - it)); x0, x1 = 24, 326; v0, v1 = cy + 150, cy + 530; dark = f == '13' and k < 1.5
    cv2.line(v, (175, 0), (175, max(0, v0)), bgr('#aeb2c4'), 7); cv2.rectangle(v, (x0, v0), (x1, v1), INK, -1); cv2.rectangle(v, (x0 + 12, v0 + 78), (x1 - 12, v1 - 12), bgr('#5d3a12') if dark else SUN, -1); cv2.rectangle(v, (x0 + 12, v1 - 34), (x1 - 12, v1 - 12), bgr('#96471f'), -1)
    n = NUM[f]; on(v, n, 175 - n.shape[1] // 2, v0 + 6); lv = LV[min(i, N)]; hop = 6 if (t < STOP[0][1] + .3 and int(t * 6) % 2) else 0; me = ME if not dark else np.dstack([(ME[:, :, :3] * .45).astype(np.uint8), ME[:, :, 3]]); on(v, me, 175 - 128, v1 - 34 - 256 - hop)
    for q in range(5): h = int(4 + 20 * min(1.2, lv) * (.5 + .5 * abs(math.sin(t * 13 + q * 1.9)))); cv2.rectangle(v, (x1 - 74 + q * 11, v0 + 42 - h // 2), (x1 - 68 + q * 11, v0 + 42 + h // 2), CORAL, -1)
    cap = FIRST
    for j, (a, b, *_ ) in enumerate(TALK):
        if t >= a - .08: cap = CAPS[j]
    if t > END + .25: q = ease(clip((t - END - .25) / .35)); s = int(CAPH * q); im[VIEW:] = cap; im[H - s:] = LAST[:s]
    else: im[VIEW:] = cap
    return im
def sound():
    n = int((T + .1) * SR); M = np.zeros((n, 2)); V = np.zeros(n); rng = np.random.default_rng(4); hz = lambda m: 440 * 2 ** ((m - 69) / 12)
    def put(t, x, g=1., pan=0.): i = int(t * SR); x = x[:max(0, n - i)]; M[i:i + len(x), 0] += x * g * math.cos((pan + 1) * math.pi / 4); M[i:i + len(x), 1] += x * g * math.sin((pan + 1) * math.pi / 4)
    def tone(f, a, d, kind='sin', k=6.):
        q = np.arange(int(SR * (a + d))) / SR; w = np.sin(2 * np.pi * f * q)
        if kind == 'tri': w = 2 / np.pi * np.arcsin(w)
        w = w * np.minimum(q / a, 1) * np.exp(-np.maximum(q - a, 0) / d * k); w[-200:] *= np.linspace(1, 0, 200); return w
    def noise(d, w): x = rng.uniform(-1, 1, int(SR * d)); return np.convolve(x, np.ones(w) / w, 'same') * math.sqrt(w)
    bt = 60 / 112; bar = 4 * bt; CH = [(48, (64, 67, 71, 74)), (45, (64, 67, 72, 76)), (50, (65, 69, 72, 76)), (43, (65, 69, 71, 77))]; TUNE = [(0, 79), (1.5, 76), (2, 74), (3.5, 71), (4, 72), (5.5, 76), (7, 81), (8, 79), (9.5, 77), (10, 76), (11.5, 74), (12, 71), (13.5, 74), (14.5, 77), (15, 79)]
    b = 0
    while b * bar < T - 1.2:
        root, ch = CH[b % 4]; t0 = .15 + b * bar
        for q, m in ((0, root), (1.5, root + 7), (2, root + 7), (3.5, root)): put(t0 + q * bt, tone(hz(m), .008, .42, 'tri', 5), .2)
        for q in (0, 1, 2.5, 3.5) if b % 2 == 0 else (.5, 1.5, 2, 3): [put(t0 + q * bt + j * .008, tone(hz(m), .004, .26, 'tri', 5), .05, -.35 + j * .1) for j, m in enumerate(ch)]
        for q in range(8): x = noise(.05, 2); put(t0 + q * bt / 2, x * np.exp(-np.arange(len(x)) / SR / .014), .022 if q % 2 == 0 else .035, .4)
        if b % 4 == 0:
            for q, m in TUNE: put(t0 + q * bt, tone(hz(m), .003, .95, k=4), .05, .22); put(t0 + q * bt, tone(hz(m) * 4, .002, .3), .01, .22)
        b += 1
    ding = lambda t, m=88, g=.12: (put(t, tone(hz(m), .002, 1.3, k=5), g), put(t, tone(hz(m) * 2.76, .002, .5), g * .25))
    for i, (f, a, b_) in enumerate(STOP):
        if i: d = RIDE; x = noise(d, 40) * np.sin(np.linspace(0, np.pi, int(SR * d))) ** 2; put(a - RIDE * .62, x, .1)
        if f != '13': ding(a - .04, 88 if i % 2 else 85, .1)
    S = {f: a for f, a, _ in STOP}
    for q in (2.92, 3.22): put(S['g'] + q, tone(1650, .002, .09, k=3), .09, .4)
    for q in (0, .22): ding(S['1'] + .5 + q, 95, .05)
    for q in range(9): x = noise(.05, 3); put(S['2'] + .2 + q * .075, x, .05 * (q % 3 > 0), .3)
    x = noise(1.4, 3); put(S['3'] + .3, x * np.linspace(1, 0, len(x)) ** 2, .035, .3)
    q = np.arange(int(SR * .9)) / SR; put(S['4'] + 2.5, np.sin(2 * np.pi * np.cumsum(58 + 90 * np.exp(-q / .04)) / SR) * np.exp(-q / .22), .75); put(S['4'] + 2.5, noise(.12, 3) * np.linspace(1, 0, int(SR * .12)) ** 2, .2)
    ding(S['5'] + 1.55, 76, .06)
    for q in (.4, .62, .95): put(S['6'] + q, tone(300 + 260 * q, .004, .12, k=4), .09, .4)
    for q in range(3): put(S['7'] + .12 + q * .21, tone(hz(72 + q * 4), .004, .16, 'tri', 4), .1, -.4 + q * .4)
    for q in range(5): put(S['8'] + .3 + q * .13, tone(hz(72 + (0, 4, 7, 11, 14)[q]), .003, .5, k=4), .05, .1 * q)
    put(S['9'] + .1, tone(hz(93), .002, 1.1, k=5), .11, .3); put(S['10'] + .1, noise(.05, 2) * np.linspace(1, 0, int(SR * .05)), .3)
    put(S['11'] + .2, tone(95, .002, .35), .4); put(S['11'] + .2, tone(410, .001, .2), .08)
    for q in range(8): put(S['12'] + .2 + q * .1, tone(hz(84 + (0, 7, 4, 11, 9, 14, 12, 16)[q]), .003, .5, k=4), .028, (-1) ** q * .5)
    a = int((S['13'] - .35) * SR); b_ = int((S['13'] + 1.45) * SR); M[a:b_] *= .22; put(S['13'] - .1, tone(55, .2, 1.4, k=2.5), .3)
    pad = lambda t, ms, d, g: [put(t, np.sin(2 * np.pi * hz(m) * np.arange(int(SR * d)) / SR + j) * np.sin(np.linspace(0, np.pi, int(SR * d))) ** .8, g, (-.5, .5, -.2, .2)[j % 4]) for j, m in enumerate(ms)]
    pad(S['roof'] - .3, (60, 67, 71, 76), T - S['roof'], .022)
    hp = butter(2, 90, 'hp', fs=SR, output='sos')
    for (a, b_, c, f), (_, s, _) in zip(TALK, LINES):
        x, sr = sf.read(say(s)); x = resample_poly(x, 2, 1); x = sosfilt(hp, x); act = x[np.abs(x) > .02]; x = np.tanh(x / (np.sqrt((act ** 2).mean()) + 1e-9) * .14 * 1.4) / 1.4; i = int(a * SR); V[i:i + len(x)] += x[:n - i]
    e = np.convolve(np.abs(V), np.ones(4800) / 4800, 'same'); duck = 1 - .5 * np.clip(e / .05, 0, 1); duck = np.convolve(duck, np.ones(7200) / 7200, 'same'); y = M * duck[:, None] * .8 + V[:, None]; y[-int(1.2 * SR):] *= np.linspace(1, 0, int(1.2 * SR))[:, None]; y = np.tanh(y * 1.2) / 1.2; y = y / np.abs(y).max() * .89; sf.write('/tmp/tour/s.wav', y, SR)
if __name__ == '__main__':
    print('seconds', round(T, 2), 'frames', N, [(f, round(a, 1)) for f, a, _ in STOP])
    if sys.argv[1] == 'check':
        ts = [.5, 4.2, 8.5, STOP[2][1] + 1, STOP[3][1] + 2, STOP[4][1] + 2.7, STOP[5][1] + 2.2, STOP[6][1] + 1, STOP[7][1] + .35, STOP[9][1] + .4, STOP[13][1] + .3, STOP[14][1] + 2.4, T - .4]; fr = [cv2.resize(frame(int(t * FPS)), (360, 450), interpolation=cv2.INTER_AREA) for t in ts]; fr += [np.zeros_like(fr[0])] * (-len(fr) % 5); cv2.imwrite('/tmp/tour/check.jpg', np.vstack([np.hstack(fr[i:i + 5]) for i in range(0, len(fr), 5)]), [1, 88])
    else:
        sound(); p = subprocess.Popen(f'ffmpeg -y -loglevel error -f rawvideo -pix_fmt bgr24 -s {W}x{H} -r {FPS} -i - -i /tmp/tour/s.wav -c:v libx264 -preset veryfast -crf 20 -pix_fmt yuv420p -movflags +faststart -c:a aac -b:a 160k -t {T} /tmp/tour/tour.tmp.mp4', shell=True, stdin=subprocess.PIPE)
        for i in range(N): p.stdin.write(frame(i).tobytes())
        p.stdin.close(); assert p.wait() == 0; os.rename('/tmp/tour/tour.tmp.mp4', '/tmp/tour/tour.mp4'); print('done', os.path.getsize('/tmp/tour/tour.mp4'))
