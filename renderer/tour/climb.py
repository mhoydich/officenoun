"""office mountaineering, for somebody who climbs mountains.   python3 climb.py check | film  -> /tmp/climb/climb.mp4 (1080x1350)"""
import sys, os, json, math, subprocess
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/tour']; os.chdir('/tmp/live/renderer')
import numpy as np, cv2, soundfile as sf
A_ = sys.argv; sys.argv = ['x', 'none']
src = open('/tmp/live/renderer/tour/film.py').read(); G = {'__name__': 'kit'}; exec(compile(src[:src.index('# ---- when:')], 'kit', 'exec'), G); cast, on, bgr, ease, clip = (G[k] for k in ('cast', 'on', 'bgr', 'ease', 'clip')); moon_src = src[src.index('def moon('):src.index('def label(')]; from PIL import Image, ImageDraw, ImageFont
exec(moon_src, globals()); sys.argv = A_
W, H, FPS, SR, CAPH, FH = 1080, 1350, 30, 48000, 236, 560; VIEW = H - CAPH; R_ = json.load(open('/tmp/climb/rooms.json')); ROOF, ROOMS = R_['roof'], R_['rooms']; B = cv2.imread('/tmp/climb/building.png')[:, :, :3]
NB = '/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc'; J7 = G['J7']; INK, CREAM, SUN, CORAL, STEEL = map(bgr, ('#13204d', '#ffeecb', '#ffb81f', '#ff5f3f', '#aeb2c4')); BEAT = .6; BAR = 4 * BEAT
ME, MUG = cast('mountain-snowcap', 'green', 'black', 7), cast('mug', 'grayscale-7', 'black', 7); LATE = cast('snowman', 'purple', 'black', 5)
FOLK = {m['label']: [(cast(*w[:3], w[4]), w[3], w[5] if len(w) > 5 else 530) for w in m['who']] for m in ROOMS}; Y = {m['label']: m['y'] for m in ROOMS}; Y['roof'] = ROOF - 560; ORDER = [m['label'] for m in ROOMS] + ['roof']
SAY = {'g': '本日は、山が登る側です。', 'lift': '「お先に失礼します。」', '1': '登山届は、受付のホチキスへ。', '2': '名刺が、まだ乾いていません。', '3': '水場。ただし、コーヒーのみ。', '4': '太鼓を一回。以上です。', '5': '遭難多発地点。四人、まだ戻っていません。', '6': '池ではありません。抽選箱です。', '7': 'フクロウは夜勤です。起こさないでください。', '8': '高山植物です。採らないでください。',
       '9': 'やまびこ。苦情が、そのまま返ってきます。', '10': '十合目。ここが頂上のはずでした。', '11': 'カプセルホテルではありません。', '12': '月まで、あと少し。', '13': '十三合目は、地図にありません。', 'roof': '山頂。コーヒーが、先に着いていました。', 'end': 'ブラックです。'}
# ---- one floor to a bar: two beats of ladder, two beats of view. the tenth gets a second bar, because of the news
T0 = 1.5; LIFT = T0 + 2.6; GO = LIFT + 2.9; t = GO; ARR = {}
for f in ORDER[1:]: ARR[f] = t + 2 * BEAT; t += BAR * (2 if f == '10' else 1)
TOP = ARR['roof']; BLACK = TOP + 3.2; END = BLACK + 2.4; T = END + 4.2; N = int(T * FPS)
def climb(t):
    """how high his feet are, as the top of the floor he's level with, and whether he's between rungs"""
    y, busy = Y['g'], 0.
    for a, b in zip(ORDER, ORDER[1:]):
        t0 = ARR[b] - 2 * BEAT
        if t >= t0: k = clip((t - t0) / (2 * BEAT)); n = k * 8; r = min(8, math.floor(n) + ease(clip((n % 1) / .62))) if k < 1 else 8; y = Y[a] + (Y[b] - Y[a]) * r / 8; busy = math.sin(math.pi * clip((n % 1) / .62)) if k < 1 else 0
    return y, busy
def smooth(t):  # the camera doesn't hop
    y = Y['g']
    for a, b in zip(ORDER, ORDER[1:]):
        t0 = ARR[b] - 2 * BEAT
        if t >= t0 - .1: y = Y[a] + (Y[b] - Y[a]) * ease(clip((t - t0 + .1) / (2 * BEAT + .1)))
    return y
def panel(lines, bg='#ffeecb', bar=CORAL):
    im = Image.new('RGB', (W, CAPH), bg); d = ImageDraw.Draw(im); [d.text((x, y), s, font=ImageFont.truetype(f, z, index=0) if f == NB else ImageFont.truetype(f, z), fill=c, anchor=a) for x, y, s, f, z, c, a in lines]; a = np.array(im)[:, :, ::-1].copy()
    if bar is not None: a[:, :20] = bar
    return a
def words(s):
    f = lambda z: ImageFont.truetype(NB, z, index=0); parts = [p for p in s.replace('。', '。|').split('|') if p]; q = s
    if f(62).getlength(s) <= 990 and len(parts) < 3: return panel([(54, CAPH / 2, s, NB, 62, '#13204d', 'lm')])
    L = [parts[0], ''.join(parts[1:])] if len(parts) > 1 else [s[:len(s) // 2], s[len(s) // 2:]]; z = 62
    while max(f(z).getlength(x) for x in L) > 990: z -= 2
    return panel([(54, CAPH / 2 + (i - .5) * z * 1.32, x, NB, z, '#13204d', 'lm') for i, x in enumerate(L)])
CAP = {k: words(v) for k, v in SAY.items()}; FIRST = panel([(52, 100, 'オフィス登山', NB, 112, '#ffeecb', 'lm'), (56, 190, '登る人：山さん', NB, 42, '#ffb81f', 'lm')], '#13204d', None); LAST = panel([(50, 96, '一期一山', NB, 124, '#ffb81f', 'lm'), (56, 194, 'TOMOYAさんへ', NB, 44, '#ffeecb', 'lm'), (1036, 194, 'officenoun.xyz/tour', J7, 44, '#8fb4ff', 'rm')], '#13204d', None); MOON = moon(250)
AIR = [G['np'].array(0)]
def air():
    im = Image.new('RGBA', (250, 84), '#c92c12'); ImageDraw.Draw(im).text((125, 40), '生放送', font=ImageFont.truetype(NB, 54, index=0), fill='#ffeecb', anchor='mm'); return np.array(im)[:, :, [2, 1, 0, 3]]
AIR = air()
def frame(i):
    t = i / FPS; yc, busy = climb(t); cam = smooth(t); top = max(0, min(B.shape[0] - VIEW, cam - (VIEW - 530) / 2)); it = int(round(top)); im = np.empty((H, W, 3), np.uint8); im[:VIEW] = B[it:it + VIEW]; v = im[:VIEW]
    if t > TOP - 1.3:
        q = ease(clip((t - TOP + 1.) / 1.7)); on(v, MOON, 520, 1130 - 1090 * q + (ROOF - 560 - (VIEW - 530) / 2 - it)); y1 = ROOF - 480 - it; seg = B[max(0, it + max(0, y1)):it + VIEW, 350:]; p = v[max(0, y1):, 350:]; m = (np.abs(seg.astype(int) - np.array(SUN)).sum(2) < 60) | (np.abs(seg.astype(int) - np.array(STEEL)).sum(2) < 40) | (np.arange(seg.shape[0])[:, None] + max(0, y1) + it >= ROOF - 30); p[m] = seg[m]
    here = next((f for f in reversed(ORDER[1:]) if t >= ARR[f] - .05), 'g')
    for l, who in FOLK.items():
        ry = Y[l] - it
        if ry > VIEW or ry < -FH: continue
        k = t - ARR.get(l, T0)
        for n, (a, x, g) in enumerate(who): hop = 22 * abs(math.sin(k * 2 * math.pi / BEAT / 2)) * math.exp(-k * 1.4) if l == here and k > 0 else 0; on(v, a, 350 + x, ry + g - a.shape[0] - hop)
        if l == '5' and k > .5: on(v, LATE, 914, ry + 370 - 20 * abs(math.sin((k - .5) * 7)) * math.exp(-(k - .5) * 1.8))
        if l == '10' and int(t / BEAT) % 2 == 0: on(v, AIR, 350 + 440, ry + 120)
        if l == '4' and 0 < k < .8: cv2.ellipse(v, (809, ry + 294), (int(150 + 330 * k), int(38 + 90 * k)), 0, 0, 360, CREAM, max(2, int(14 * (1 - k / .8))), cv2.LINE_AA)
        if l == '9': 
            for q in range(3):
                e = k - .1 - q * .42
                if 0 < e < .7: cv2.ellipse(v, (928, ry + 366), (int(60 + 130 * e), int(40 + 90 * e)), 0, 200, 340, CREAM, max(2, 8 - 3 * q), cv2.LINE_AA)
    # the elevator, once: the mug's in it
    up = max(0, t - LIFT - .9); ly = Y['g'] - it - 2100 * up * up
    if ly > -560 and t < GO + 1:
        v0, v1 = int(ly) + 176, int(ly) + 530; cv2.line(v, (165, 0), (165, max(0, v0)), STEEL, 7); cv2.rectangle(v, (28, v0), (302, v1), INK, -1); cv2.rectangle(v, (40, v0 + 40), (290, v1 - 12), SUN, -1); cv2.rectangle(v, (40, v1 - 34), (290, v1 - 12), bgr('#96471f'), -1); b = 12 * abs(math.sin((t - LIFT) * 9)) if LIFT < t < LIFT + .7 else 0; on(v, MUG, 165 - 112, v1 - 34 - 224 - b)
    # him
    if t < GO: k = clip((t - (LIFT + 1.7)) / 1.1); x = 350 + 218 + (53 - 350 - 218) * k; b = 26 * abs(math.sin(math.pi * k * 5)) if 0 < k < 1 else 18 * abs(math.sin(math.pi * (t - T0) / BEAT)) if T0 < t < T0 + 2 * BEAT else 0; on(v, ME, x, Y['g'] - it + 530 - 224 - b)
    elif t < TOP: s = round((yc - Y['g']) / 70) % 2; on(v, ME, 53 + (9 if s else -9) * (1 if busy else 0), yc - it + 530 - 224 - 8 * busy)
    else:
        k = clip((t - TOP) / .9); x = 53 + 420 * k; b = 24 * abs(math.sin(math.pi * k * 4)) if k < 1 else 26 * abs(math.sin(math.pi * (t - BLACK) / BEAT)) if BLACK < t < BLACK + 4 * BEAT else 0; on(v, ME, x, ROOF - 30 - it - 224 - b); on(v, MUG, 800, ROOF - 30 - it - 224 - (26 * abs(math.sin(math.pi * (t - BLACK) / BEAT + .5)) if BLACK < t < BLACK + 4 * BEAT else 0))
    cap = FIRST if t < T0 else CAP['g'] if t < LIFT else CAP['lift'] if t < GO + .5 else CAP['end'] if t >= BLACK else CAP.get(next((f for f in reversed(ORDER[1:]) if t >= ARR[f] - .55), 'lift')); im[VIEW:] = cap
    if t > END: q = int(CAPH * ease(clip((t - END) / .35))); im[H - q:] = LAST[:q]
    return im
def sound():
    n = int((T + .1) * SR); M = np.zeros((n, 2)); rng = np.random.default_rng(5); hz = lambda m: 440 * 2 ** ((m - 69) / 12)
    def put(t, x, g=1., pan=0.): i = int(t * SR); x = x[:max(0, n - i)]; M[i:i + len(x), 0] += x * g * math.cos((pan + 1) * math.pi / 4); M[i:i + len(x), 1] += x * g * math.sin((pan + 1) * math.pi / 4)
    def tone(f, a, d, kind='sin', k=6.):
        q = np.arange(int(SR * (a + d))) / SR; w = np.sin(2 * np.pi * f * q); w = 2 / np.pi * np.arcsin(w) if kind == 'tri' else w; w = w * np.minimum(q / a, 1) * np.exp(-np.maximum(q - a, 0) / d * k); w[-200:] *= np.linspace(1, 0, 200); return w
    def noise(d, w): x = rng.uniform(-1, 1, int(SR * d)); return np.convolve(x, np.ones(w) / w, 'same') * math.sqrt(w)
    wood = lambda m: (lambda x, y: np.concatenate([x[:len(y)] + .4 * y, x[len(y):]]))(tone(hz(m), .002, .3, 'tri', 9), tone(hz(m) * 3.9, .001, .08, k=8)); ding = lambda t, m, g: (put(t, tone(hz(m), .002, 1.3, k=5), g), put(t, tone(hz(m) * 2.76, .002, .5), g * .25))
    S5 = (0, 2, 4, 7, 9)                                                                       # five notes to the octave, like a mountain song
    b0 = GO - 3 * BAR
    for j in range(int((T - b0) / BEAT)):                                                      # a walking band: bass, and a shaker
        t = b0 + j * BEAT
        if t < .2 or t > END + 2.6: continue
        bar = (j // 4) % 4; root = (48, 45, 41, 43)[bar]; put(t, tone(hz(root + (0, 7, 12, 7)[j % 4]), .008, .5, 'tri', 5), .24)
        for q in (0, .5): x = noise(.05, 2); put(t + q * BEAT, x * np.exp(-np.arange(len(x)) / SR / .014), .03 if q else .018, .4)
        if j % 2: [put(t, tone(hz(m), .004, .3, 'tri', 5), .04, -.3) for m in {48: (64, 67, 72), 45: (64, 69, 72), 41: (65, 69, 72), 43: (62, 67, 71)}[root]]
    for i, (a, b) in enumerate(zip(ORDER, ORDER[1:])):                                          # every rung's a note, and every floor starts one higher
        t0 = ARR[b] - 2 * BEAT; s = (i * 2) % 10
        for q in range(8): d = s // 5 * 5 + s % 5 + q; put(t0 + q * BEAT / 4, wood(60 + 12 * (d // 5) + S5[d % 5]), .15, -.35 + q * .05)
        d = s + 8; put(ARR[b], wood(60 + 12 * (d // 5) + S5[d % 5]), .2); put(ARR[b], tone(hz(60 + 12 * (d // 5) + S5[d % 5]), .003, .9, k=5), .06)
    for q in range(4): put(T0 + q * BEAT / 2, wood((67, 69, 72, 76)[q]), .15)
    ding(LIFT + .75, 88, .12); x = noise(1.6, 30); put(LIFT + .95, x * np.linspace(0, 1, len(x)) ** 1.5 * np.linspace(1, .0, len(x)) ** .6, .12, -.4)
    for q in range(5): put(LIFT + 1.7 + q * .22, noise(.05, 12) * np.linspace(1, 0, int(SR * .05)) ** 2, .2)
    q = np.arange(int(SR * .9)) / SR; put(ARR['4'], np.sin(2 * np.pi * np.cumsum(58 + 90 * np.exp(-q / .04)) / SR) * np.exp(-q / .22), .8)
    for q in range(3): ding(ARR['9'] + .1 + q * .42, 93, .13 * .5 ** q)
    for j, m in enumerate((72, 76, 79, 84)): put(ARR['10'], tone(hz(m), .01, .8, k=4), .06, (-.4, 0, .4, 0)[j])
    for j, (d, m) in enumerate(((1.5, 67), (1.95, 66), (2.4, 65), (2.85, 64))): L_ = .4 if j < 3 else 1.; q = np.arange(int(SR * L_)) / SR; put(ARR['10'] + d, 2 / np.pi * np.arcsin(np.sin(2 * np.pi * np.cumsum(hz(m - 12) * (1 + .012 * np.sin(2 * np.pi * 6 * q))) / SR)) * np.minimum(q / .03, 1) * np.linspace(1, 0, len(q)) ** .5, .2, .2)
    a, b = int((ARR['13'] - .3) * SR), int((ARR['13'] + 1.1) * SR); M[a:b] *= .35; put(ARR['13'], tone(55, .2, 1.2, k=2.5), .3)
    for j, m in enumerate((60, 64, 67, 72, 76, 79)): x = np.sin(2 * np.pi * hz(m) * np.arange(int(SR * 5)) / SR) * np.sin(np.linspace(0, np.pi, int(SR * 5))) ** .7; put(TOP, x, .035, (-.5, .5, -.2, .2, 0, 0)[j])
    ding(TOP, 84, .1); ding(TOP + .3, 88, .08); ding(TOP + .6, 91, .08)
    for j, m in enumerate((79, 76, 74, 72)): put(BLACK + j * BEAT / 2, wood(m), .18)
    y = M; y[-int(1.4 * SR):] *= np.linspace(1, 0, int(1.4 * SR))[:, None]; y = np.tanh(y * 1.5) / 1.5; y = y / np.abs(y).max() * .86; sf.write('/tmp/climb/s.wav', y, SR); print('level', round(float(np.sqrt((y ** 2).mean())), 3))
if __name__ == '__main__':
    print('seconds', round(T, 1), {k: round(v, 1) for k, v in ARR.items()}, 'lift', LIFT, 'go', GO)
    if A_[1] == 'check':
        ts = [.6, 2.4, LIFT + .5, LIFT + 1.5, GO - .5, ARR['1'] + .6, ARR['5'] + .9, ARR['7'] - .5, ARR['8'] + .5, ARR['10'] + 1.6, ARR['11'] + .6, ARR['13'] + .5, TOP + 1.8, BLACK + .3, T - .3]; fr = [cv2.resize(frame(int(t * FPS)), (360, 450), interpolation=cv2.INTER_AREA) for t in ts]; cv2.imwrite('/tmp/climb/check.jpg', np.vstack([np.hstack(fr[i:i + 5]) for i in range(0, 15, 5)]), [1, 88])
    else:
        sound(); p = subprocess.Popen(f'ffmpeg -y -loglevel error -f rawvideo -pix_fmt bgr24 -s {W}x{H} -r {FPS} -i - -i /tmp/climb/s.wav -c:v libx264 -preset veryfast -crf 21 -pix_fmt yuv420p -movflags +faststart -c:a aac -b:a 160k -t {T:.3f} /tmp/climb/climb.tmp.mp4', shell=True, stdin=subprocess.PIPE)
        for i in range(N): p.stdin.write(frame(i).tobytes())
        p.stdin.close(); assert p.wait() == 0; os.rename('/tmp/climb/climb.tmp.mp4', '/tmp/climb/climb.mp4'); print('done', os.path.getsize('/tmp/climb/climb.mp4'))
