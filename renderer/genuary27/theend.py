"""genuary 31, 2027: end of the world. it's five o'clock.   python3 theend.py out.mp4   or   python3 theend.py out.png T [T ...]"""
import sys, os, math, subprocess
OUT = sys.argv[1]; AT = [float(a) for a in sys.argv[2:]]; sys.argv = ['x']
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/fifteen', '/tmp/live/renderer/receipts']
import numpy as np, cv2, cairocffi as cairo, soundfile as sf
from show import PART, folk
from playwright.sync_api import sync_playwright
W, H, FPS, SR, TMP = 1080, 1350, 30, 48000, '/tmp/wk/theend'; r = np.random.default_rng(31); f32 = np.float32; rgb = lambda c: tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)); f1 = lambda c: tuple(v / 255 for v in rgb(c)); mix = lambda a, b, k: tuple(x + (y - x) * k for x, y in zip(a, b))
WX, WY, WW, WH = 80, 246, 920, 620; FL = 1206; FIVE, SIGN, DARK, NEAR, LOOK, BACK, SAY, DUR = 6.0, 10.0, 11.5, 14.0, 15.9, 16.1, 18.9, 23.0
ease = lambda u: (lambda q: q * q * (3 - 2 * q))(max(0., min(1., u)))
def noun(b, h, g):
    gr = folk.grid([PART['bodies']['body-' + b], PART['heads']['head-' + h], PART['glasses']['glasses-' + g]]); im = np.zeros((32, 32, 4), np.uint8)
    for j in range(32):
        for i in range(32):
            if gr[j][i]: im[j, i] = [int(gr[j][i][k:k + 2], 16) for k in (0, 2, 4)] + [255]
    return cv2.resize(im, (288, 288), interpolation=cv2.INTER_NEAREST)
CREW = [(noun('computerblue', 'cone', 'square-black'), 834, 6.5), (noun('gold', 'owl', 'square-red'), 540, 7.3), (noun('red', 'mug', 'square-black'), 246, 0)]      # and the last one out does the lights
F = '/tmp/wk/presents/public/lights/jost-latin-%d-normal.woff2'; L = {}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files']); g = b.new_page(viewport={'width': W, 'height': H})
    T = lambda y, z, c, t, w=700: f'<text x="540" y="{y}" font-size="{z}" font-weight="{w}" fill="{c}" text-anchor="middle" letter-spacing="{-z * .026:.1f}">{t}</text>'
    for k, body in dict(sign=f'<g transform="translate(540 430)"><path d="M-120 -62L0 -118L120 -62" stroke="#3a2a18" stroke-width="5" fill="none"/><circle cy="-120" r="8" fill="#c92c12"/><rect x="-178" y="-62" width="356" height="196" rx="14" fill="#0b1533" opacity=".25" transform="translate(8 10)"/><rect x="-178" y="-62" width="356" height="196" rx="14" fill="#fbf8f0"/><rect x="-166" y="-50" width="332" height="172" rx="9" fill="none" stroke="#c92c12" stroke-width="5"/><text y="42" font-size="86" font-weight="700" fill="#c92c12" text-anchor="middle" letter-spacing="-2">closed</text><text y="94" font-size="38" font-weight="500" fill="#13204d" text-anchor="middle">try monday</text></g>', say=T(1006, 92, '#ffeecb', 'the end of the world') + T(1106, 92, '#ffeecb', 'came by at 5:01.'), sig=f'<text x="1032" y="1318" font-size="28" font-weight="700" fill="#ffeecb" text-anchor="end">@officenoun</text>').items():
        open(TMP + '/p.html', 'w').write(f'<meta charset="utf-8"><style>@font-face{{font-family:J;src:url(file://{F % 700});font-weight:700}}@font-face{{font-family:J;src:url(file://{F % 500});font-weight:500}}body{{margin:0;background:transparent}}svg{{display:block;font-family:J}}</style><svg width="{W}" height="{H}" xmlns="http://www.w3.org/2000/svg">{body}</svg>'); g.goto(f'file://{TMP}/p.html'); g.evaluate('document.fonts.ready'); g.wait_for_timeout(80); g.screenshot(path=TMP + '/l.png', omit_background=True); L[k] = cv2.cvtColor(cv2.imread(TMP + '/l.png', -1), cv2.COLOR_BGRA2RGBA)
    b.close()
def put(im, t, x=0, y=0, k=1.0):
    x, y = int(round(x)), int(round(y)); h, w = t.shape[:2]; y0, y1, x0, x1 = max(0, y), min(H, y + h), max(0, x), min(W, x + w)
    if y1 <= y0 or x1 <= x0: return
    t = t[y0 - y:y1 - y, x0 - x:x1 - x]; ys, xs = np.where(t[..., 3] > 0)
    if not len(ys): return
    a, b_, c_, d = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; m = (t[a:b_, c_:d, 3].astype(f32) * (k / 255))[..., None]; q = im[y0 + a:y0 + b_, x0 + c_:x0 + d]; q[:] = (q * (1 - m) + t[a:b_, c_:d, :3] * m + .5).astype(np.uint8)
CRAT = [(-.42, -.30, .24), (.30, -.44, .17), (.44, .16, .26), (-.12, .40, .20), (-.62, .24, .12), (.04, -.04, .13), (.66, -.22, .10)]; LUMP = r.normal(0, .035, 26)
def rock(t):
    """where the end of the world has got to: x, y, size, and how hot it is"""
    if t < NEAR: u = max(0, t) / NEAR; q = u ** 2.6; return 250 + 290 * u ** 1.4, 330 + 236 * u ** 1.6 + 5 * math.sin(t * 9) * u, 17 + 268 * q, 1
    if t < BACK: return 540 + 3 * math.sin(t * 5), 566 + 5 * math.sin(t * 2.4), 285 + 4 * math.sin(t * 3), max(.18, 1 - (t - NEAR) * 1.6)
    u = min(1, (t - BACK) / 3.3); q = 1 - (1 - u) ** 2.2; return 540 - 250 * q, 566 - 268 * q, 285 - 262 * q, .12
def frame(t):
    s = cairo.ImageSurface(cairo.FORMAT_RGB24, W, H); c = cairo.Context(s); x, y, R, hot = rock(t); near = min(1, R / 285); c.set_source_rgb(*f1('#f3dcb4')); c.paint()
    c.save(); c.rectangle(WX, WY, WW, WH); c.clip()                                    # outside
    g = cairo.LinearGradient(0, WY, 0, WY + WH); a, b_ = mix(f1('#5b8fc9'), f1('#7a1f2e'), near * .85), mix(f1('#ffd9a0'), f1('#ff8a3c'), near * .8); g.add_color_stop_rgb(0, *a); g.add_color_stop_rgb(.78, *b_); g.add_color_stop_rgb(1, *b_); c.set_source(g); c.paint()
    c.set_source_rgb(*mix(f1('#2f6f86'), f1('#5a2340'), near * .8)); c.rectangle(WX, WY + WH - 128, WW, 130); c.fill()
    for i in range(16): c.set_source_rgba(1, .86, .6, .20 + .16 * math.sin(i * 2.1 + t * 1.7)); w = 50 + 60 * abs(math.sin(i * 3.3)); c.rectangle(x - w / 2 + 70 * math.sin(i * 1.9), WY + WH - 122 + i * 7.6, w * (1 + near), 3); c.fill()
    c.set_source_rgb(*mix(f1('#24435c'), f1('#2c1630'), near * .8)); h_ = [0, 26, 26, 54, 54, 20, 20, 74, 74, 34, 34, 34, 60, 60, 18, 18, 44, 44, 0]; c.move_to(WX, WY + WH - 126)
    for i, q in enumerate(h_): c.line_to(WX + 30 + (i // 2 + i % 2) * 42, WY + WH - 126 - q)
    c.line_to(WX + 460, WY + WH - 126); c.close_path(); c.fill()
    if hot > .2:                                                                       # it came in hot
        for k, (col, l, wd) in enumerate((('#ff5a1f', 3.2, 1.0), ('#ffa62b', 2.5, .74), ('#ffe27a', 1.8, .46))):
            an = math.atan2(-236, -290); pts = 14; c.move_to(x + R * wd * math.cos(an + 1.57), y + R * wd * math.sin(an + 1.57))
            for j in range(1, pts + 1): u = j / pts; w = R * wd * (1 - u) ** .8 * (1 + .16 * math.sin(j * 2.3 + t * 21 + k)); c.line_to(x + R * l * hot * u * math.cos(an) + w * math.cos(an + 1.57), y + R * l * hot * u * math.sin(an) + w * math.sin(an + 1.57))
            for j in range(pts, -1, -1): u = j / pts; w = -R * wd * (1 - u) ** .8 * (1 + .16 * math.sin(j * 2.9 - t * 19 + k)); c.line_to(x + R * l * hot * u * math.cos(an) + w * math.cos(an + 1.57), y + R * l * hot * u * math.sin(an) + w * math.sin(an + 1.57))
            c.close_path(); c.set_source_rgba(*f1(col), .9 * min(1, hot * 1.4)); c.fill()
    def body(dx, dy, k): [(c.line_to if i else c.move_to)(x + dx + R * k * (1 + LUMP[i]) * math.cos(i / 26 * 6.2832), y + dy + R * k * (1 + LUMP[i]) * math.sin(i / 26 * 6.2832)) for i in range(26)]; c.close_path()
    c.set_line_join(1); body(0, 0, 1.0); c.set_source_rgb(*mix(f1('#6b5a6e'), f1('#8a4a3a'), hot * .6)); c.fill_preserve(); c.save(); c.clip(); c.arc(x - R * .32, y - R * .34, R * 1.02, 0, 7); c.set_source_rgb(*mix(f1('#8b788d'), f1('#b8674a'), hot * .6)); c.fill()
    for a, b2, q in CRAT: c.arc(x + a * R, y + b2 * R, q * R, 0, 7); c.set_source_rgb(*mix(f1('#56465a'), f1('#7a3a2c'), hot * .6)); c.fill(); c.arc(x + a * R + q * R * .16, y + b2 * R + q * R * .18, q * R * .82, 0, 7); c.set_source_rgb(*mix(f1('#6f5d73'), f1('#9a5340'), hot * .6)); c.fill()
    c.restore(); c.restore()
    c.set_source_rgb(*f1('#fbf8f0')); c.set_line_width(26); c.rectangle(WX - 10, WY - 10, WW + 20, WH + 20); c.stroke(); c.rectangle(WX - 40, WY + WH + 20, WW + 80, 30); c.fill(); c.set_source_rgb(*f1('#d9cfb8')); c.rectangle(WX - 40, WY + WH + 46, WW + 80, 8); c.fill()
    lit = near * hot; g = cairo.LinearGradient(0, FL - 200, 0, H); c.set_source_rgb(*mix(f1('#8a5f3a'), f1('#a5502c'), lit * .5)); c.rectangle(0, 1130, W, H - 1130); c.fill(); c.set_source_rgb(*f1('#6f4a2b')); c.rectangle(0, 1130, W, 8); c.fill()
    m = 57 + min(3.0, max(0, t) / 2.0) if t < FIVE else 60 + min(1, max(0, t - FIVE - 4) / 4); tick = math.floor(m) + ease((m % 1 - .88) / .12); tick = m if t >= FIVE else tick; cx, cy, cr = 540, 122, 92      # the clock
    c.arc(cx + 5, cy + 8, cr + 8, 0, 7); c.set_source_rgba(.04, .08, .2, .2); c.fill(); c.arc(cx, cy, cr + 8, 0, 7); c.set_source_rgb(*f1('#13204d')); c.fill(); c.arc(cx, cy, cr - 4, 0, 7); c.set_source_rgb(*f1('#fbf8f0')); c.fill()
    for i in range(12): a = i * math.pi / 6; q = .80 if i % 3 else .70; c.move_to(cx + (cr - 4) * q * math.sin(a), cy - (cr - 4) * q * math.cos(a)); c.line_to(cx + (cr - 4) * .9 * math.sin(a), cy - (cr - 4) * .9 * math.cos(a)); c.set_source_rgb(*f1('#13204d')); c.set_line_width(7 if i % 3 == 0 else 4); c.stroke()
    ha = (4 + tick / 60) * math.pi / 6; ma = tick * math.pi / 30; c.set_line_cap(1); [(c.move_to(cx, cy), c.line_to(cx + l * math.sin(a), cy - l * math.cos(a)), c.set_source_rgb(*f1(q)), c.set_line_width(w), c.stroke()) for a, l, w, q in ((ha, 44, 11, '#13204d'), (ma, 66, 7, '#13204d'))]; c.arc(cx, cy, 8, 0, 7); c.set_source_rgb(*f1('#c92c12')); c.fill()
    im = np.frombuffer(s.get_data(), np.uint8).reshape(H, W, 4)[..., 2::-1].copy()
    if t > SIGN: u = min(1, (t - SIGN) / .25); L_ = L['sign']; sw = 7 * math.exp(-(t - SIGN) * 2.6) * math.sin((t - SIGN) * 9); M = cv2.getRotationMatrix2D((540, 312), sw, 1); put(im, cv2.warpAffine(L_, M, (W, H), flags=cv2.INTER_LINEAR), 0, 90, u)
    for i, (n, x0, go) in enumerate(CREW):
        if i < 2: u = max(0, t - go); xx, hop = x0 + 520 * u, abs(math.sin(u * 9)) * 26 * (u > 0)
        else:                                                                          # him: a look at the clock, a walk to the window, the lights, and home
            a, b_ = ease((t - 8.6) / 1.1), max(0, t - DARK - .35); xx = x0 + 294 * a + 560 * b_; mv = 0 < a < 1 or b_ > 0; hop = abs(math.sin(t * 9)) * 24 * mv
        if t < FIVE: hop = 9 * max(0, math.sin(t * 2.1 + i * 2)) ** 8
        if xx > W + 200: continue
        o = im[FL - 12:FL + 14]; q = o.copy(); cv2.ellipse(q, (int(xx), 14), (92, 11), 0, 0, 360, rgb('#4a2f1a'), -1, cv2.LINE_AA); cv2.addWeighted(q, .5, o, .5, 0, o); put(im, n, xx - 144, FL - 288 - hop)
    if t > DARK:                                                                       # click
        k = min(1, (t - DARK) / .06); d = cv2.addWeighted(im, 1 - .80 * k, np.full_like(im, 0) + np.array([14, 18, 46], np.uint8), .80 * k, 0); d[WY:WY + WH, WX:WX + WW] = im[WY:WY + WH, WX:WX + WW]; im = d
    if t > SAY: u = min(1, (t - SAY) / .3); put(im, L['say'], 0, 14 * (1 - u) ** 2, u)
    put(im, L['sig']); return im
if AT: cv2.imwrite(OUT, cv2.cvtColor(cv2.hconcat([cv2.resize(frame(a), (W // 2, H // 2), interpolation=cv2.INTER_AREA) for a in AT]), cv2.COLOR_RGB2BGR)); sys.exit()
from scipy.signal import butter, lfilter
N = int(SR * DUR); y = np.zeros(N + SR * 4); mid = lambda m: 440 * 2 ** ((m - 69) / 12)
def add(at, x): i = int(at * SR); y[i:i + len(x)] += x
e = np.arange(int((NEAR + .15) * SR)) / SR; q = (e / NEAR) ** 2.2; b, a = butter(2, [38 / (SR / 2), 300 / (SR / 2)], 'band'); rum = lfilter(b, a, r.normal(0, 1, len(e))); add(0, rum * (.03 + .75 * q) * np.minimum(1, (NEAR + .15 - e) / .12) + .16 * q * np.sin(2 * np.pi * np.cumsum(46 + 30 * q) / SR) * np.minimum(1, (NEAR + .15 - e) / .12))      # it gets louder
for i in range(24): t = i * .5; (t < DARK) and add(t, (lambda e: .16 * np.sin(2 * np.pi * (2100 if i % 2 else 1700) * e) * np.exp(-e * 190))(np.arange(int(.05 * SR)) / SR))
def bell(at, m, g=.2, d=1.8): e = np.arange(int(d * SR)) / SR; f = mid(m); add(at, g * np.minimum(1, e / .002) * (np.sin(2 * np.pi * f * e) * np.exp(-e * 3.2) + .4 * np.sin(2 * np.pi * f * 2.76 * e) * np.exp(-e * 6) + .2 * np.sin(2 * np.pi * f * 5.4 * e) * np.exp(-e * 11)))
[bell(FIVE + i * .42, 81, .30) for i in range(3)]
def step(at, m, g=.14): e = np.arange(int(.09 * SR)) / SR; add(at, g * np.sin(2 * np.pi * mid(m) * e) * np.exp(-e * 45))
for go, m in ((6.5, 62), (7.3, 57)): [step(go + (i + .5) * .349, m + (i % 2) * 5) for i in range(5)]
[step(8.6 + i * .349, 65) for i in range(4)]; [step(DARK + .5 + i * .349, 65) for i in range(3)]; step(SIGN + .05, 76, .3); e = np.arange(int(.04 * SR)) / SR; add(DARK, .5 * r.normal(0, 1, len(e)) * np.exp(-e * 230))
bell(LOOK - .9, 52, .10); e = np.arange(int(2.6 * SR)) / SR; f = np.interp(e, [0, .25, 2.6], [mid(64), mid(65), mid(50)]); add(BACK + .1, .10 * np.sin(2 * np.pi * np.cumsum(f) / SR + .35 * np.sin(2 * np.pi * 5.5 * e)) * np.minimum(1, e / .05) * np.minimum(1, (2.6 - e) / .5))      # oh
for i, m in enumerate((53, 57, 60, 64)): bell(SAY + i * .13, m + 12, .11, 3)
y = np.tanh(y[:N] * 1.6); y[-int(.7 * SR):] *= np.linspace(1, 0, int(.7 * SR)); y *= .74 / np.abs(y).max(); sf.write(TMP + '/a.wav', np.stack([y, np.roll(y, 13)], 1).astype(np.float32), SR, subtype='PCM_16')
ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', TMP + '/a.wav', '-c:v', 'libx264', '-crf', '19', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-shortest', TMP + '/tmp.mp4'], stdin=subprocess.PIPE)
for n in range(int(round(DUR * FPS))): ff.stdin.write(frame(n / FPS).tobytes())
ff.stdin.close(); assert ff.wait() == 0; os.replace(TMP + '/tmp.mp4', OUT); print(OUT, DUR, 's')
