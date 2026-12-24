"""a thousand coins start work at nine. one building, one light each.   python3 film.py frames 0 5 9 ... | python3 film.py render out.mp4"""
import sys, os, json, math, subprocess
os.environ.setdefault('SHOTDIR', '/tmp/wk/thousand/shot'); os.makedirs(os.environ['SHOTDIR'], exist_ok=True)
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/train']
import numpy as np, cv2
from punch import FACE, Shot, CA
D = '/tmp/wk/thousand/'; W, H, FPS = 1080, 1350, 30; COLS, ROWS, PW, PH = 30, 34, 34, 33; X0, Y0 = 30, 200; GAP = (12, 9, 5, 4)   # the clock's hole: col, row, wide, tall
C = json.load(open(D + 'crowd.json')); AT = cv2.imread(D + 'atlas.png', -1); rng = np.random.default_rng(9)
cells = [(c, r) for r in range(ROWS) for c in range(COLS) if not (GAP[0] <= c < GAP[0] + GAP[2] and GAP[1] <= r < GAP[1] + GAP[3])]; assert len(cells) == 1000
bgr = lambda h: np.array([int(h[i:i + 2], 16) for i in (5, 3, 1)], np.float32)
WARM = [bgr(x) for x in ('#ffd873', '#ffcb57', '#ffe39a', '#ffbf45', '#ffdc83', '#ffd06a')]; COOL = [bgr('#a9d3ff'), bgr('#bfe6dc')]
# ---- the times. seconds of film
T = dict(title=4.2, minute=8.4, three=11.6, day=16.8, weeks=22.0, five=26.0, two=31.0, end=36.0); DUR = T['end']
off = np.zeros(1000, np.float32)
A = {'minute': (T['title'], T['minute'] - .5), 'three': (T['minute'], T['three'] - .4), 'day': (T['three'], T['day'] - .4), 'weeks': (T['day'], T['weeks'] - .3), 'five': (T['weeks'] + 1.7, T['five'] - .5)}
for i, (k, u) in enumerate(C['out']): off[i] = 1e9 if k == 'on' else A[k][0] + (A[k][1] - A[k][0]) * u
TWO = [cells.index((22, 21)), cells.index((7, 27))]; assert all(C['out'][i][0] == 'on' for i in TWO)
def panes(lit, night):
    im = np.zeros((ROWS * PH, COLS * PW, 3), np.float32); wall = bgr('#23264a') if night else bgr('#c46a4c'); im[:] = wall
    g = np.random.default_rng(3).normal(0, 3 if night else 5, (ROWS * PH, COLS * PW, 1)).astype(np.float32); im += g
    r2 = np.random.default_rng(4)
    for i, (c, r) in enumerate(cells):
        x, y = c * PW + 1, r * PH; col = COOL[r2.integers(2)] if r2.random() < .06 else WARM[r2.integers(6)]; dark = bgr('#0d1230') if night else bgr('#56423f')
        if lit:
            p = np.empty((32, 32, 3), np.float32); p[:] = col; p *= np.linspace(1.04, .9, 32)[:, None, None]
            sy, sx = divmod(i, 40); s = AT[sy * 32:sy * 32 + 32, sx * 32:sx * 32 + 32].astype(np.float32); m = s[..., 3:] / 255; p = p * (1 - m) + s[..., :3] * m
        else:
            p = np.empty((32, 32, 3), np.float32); p[:] = dark; k = r2.integers(4, 14); 
            for q in range(32): a = max(0, min(32, k + 14 - q)); p[q, a:min(32, a + 5)] += 7 if night else 16
        im[y:y + 32, x:x + 32] = p; im[y + 32, x:x + 32] = (wall * 1.35) if night else (wall * 1.18)
    c, r, w, h = GAP; im[r * PH:(r + h) * PH, c * PW:(c + w) * PW] = bgr('#2b2f58') if night else bgr('#d98563')
    return np.clip(im, 0, 255).astype(np.uint8)
LIT = [panes(True, n) for n in (0, 1)]; DARK = [panes(False, n) for n in (0, 1)]
def scene(night):
    """sky, roof, street: drawn once by day and once by night"""
    sky = ('#0a1030', '#1c2352') if night else ('#8fd0ee', '#ffe3bd'); wall = '#23264a' if night else '#c46a4c'; trim = '#343868' if night else '#e39a78'; o = []; a = o.append
    a(f'<defs>{FACE}<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{sky[0]}"/><stop offset=".32" stop-color="{sky[1]}"/></linearGradient></defs><rect width="{W}" height="{H}" fill="url(#s)"/>')
    if night:
        q = np.random.default_rng(8)
        for _ in range(60): a(f'<circle cx="{q.uniform(0, W):.0f}" cy="{q.uniform(4, 190):.0f}" r="{q.uniform(.8, 2.1):.1f}" fill="#ffeecb" opacity="{q.uniform(.3, .9):.2f}"/>')
    a(f'<rect x="{X0 - 14}" y="{Y0 - 14}" width="{COLS * PW + 28}" height="{ROWS * PH + 40}" fill="{wall}"/><rect x="{X0 - 22}" y="{Y0 - 22}" width="{COLS * PW + 44}" height="12" fill="{trim}"/>')
    a(f'<rect x="0" y="{Y0 + ROWS * PH + 1}" width="{W}" height="60" fill="{"#11142e" if night else "#7b6a62"}"/><rect x="0" y="{Y0 + ROWS * PH + 1}" width="{W}" height="4" fill="{trim}"/>')
    return ''.join(o)
TX = lambda x, y, z, t, fill, w=700, an='start', fam='J', ex='': f'<text x="{x}" y="{y}" font-size="{z}" font-weight="{w}" fill="{fill}" text-anchor="{an}" font-family="{fam}" {ex}>{t}</text>'
def words(big, line, day, small=''):
    ink, soft = ('#13204d', '#13204d') if day else ('#ffeecb', '#ffeecb')
    if small: return f'<defs>{FACE}</defs>' + TX(28, 72, 67, big, ink, 700, ex='letter-spacing="-2"') + TX(30, 124, 35, line, soft, 500) + TX(30, 167, 35, small, soft, 500)
    return f'<defs>{FACE}</defs>' + TX(28, 100, 92, big, ink, 700, ex='letter-spacing="-2.5"') + TX(30, 158, 43, line, ink, 700)
CAP = [  # from, to, big, line, small, by day
 (0, T['title'], 'a thousand coins start at nine.', 'it’s every coin made on pump.fun, shrunk to a thousand.', 'when one stops trading, its light goes out.', 1),
 (T['title'], T['minute'], '9:01', 'a third have made their last trade.', '', 1), (T['minute'], T['three'], '9:03', 'half.', '', 1),
 (T['three'], T['day'], 'by midnight', '79 in 100 won’t trade again.', '', 0), (T['day'], T['weeks'], 'four weeks', 'and it’s gone quiet.', '', 0),
 (T['weeks'], T['five'], 'week five', '15 have traded at all. two, ten times.', '', 0), (T['five'], T['two'], 'hello, you two.', 'there’s coffee.', '', 0)]
def end():
    o = [f'<defs>{FACE}</defs><rect width="{W}" height="{H}" fill="#0b1533"/>']; a = o.append
    a(TX(80, 330, 92, 'the whole count,', '#ffeecb', ex='letter-spacing="-3"') + TX(80, 430, 92, 'with sources:', '#ffeecb', ex='letter-spacing="-3"') + TX(80, 560, 70, 'officenoun.xyz/thousand', '#ffb81f', ex='letter-spacing="-1"'))
    for k, t in enumerate(('counted by bitquery: 8.98 million pump.fun coins,', 'november 2025 to october 2026.', '', 'we made a coin there too. we hold some of it.', 'it promises nothing, and this isn’t advice.')): a(TX(80, 700 + k * 48, 35, t, '#b9c3f0', 500))
    a(TX(80, 1278, 25, 'serial no. ' + CA, '#8fa3ff', 500, fam="'IBM Plex Mono'") + TX(1000, 1204, 40, '@officenoun', '#ffeecb', 700, 'end')); return ''.join(o)
def assets():
    f = D + 'assets.npz'
    if os.path.exists(f) and '--fresh' not in sys.argv: z = np.load(f); return z['day'], z['night'], z['caps'], z['end']
    with Shot() as h:
        day = h.svg(W, H, scene(0), 'day', False)[..., :3]; night = h.svg(W, H, scene(1), 'night', False)[..., :3]; caps = np.stack([h.svg(W, 190, words(b, l, d, s), f'c{i}', True) for i, (_, _, b, l, s, d) in enumerate(CAP)]); e = h.svg(W, H, end(), 'end', False)[..., :3]
    np.savez(f, day=day, night=night, caps=caps, end=e); return day, night, caps, e
DAY, NIGHT, CAPS, END = assets()
ease = lambda u: (lambda v: v * v * (3 - 2 * v))(min(1, max(0, u)))
def dark(t):                                                                           # how much night there is
    if t < T['three']: return 0.
    if t < T['day']: return ease((t - T['three']) / (T['day'] - T['three'] - 1.2))
    if t < T['weeks']: u = (t - T['day']) / (T['weeks'] - T['day']); return 1 - .55 * math.sin(math.pi * 4 * u) ** 2 * (1 if u < 1 else 0)
    return 1.
def clock_at(t):                                                                       # minutes after midnight on the dial
    if t < T['title']: return 540
    if t < T['minute']: return 540 + ease((t - T['title']) / (T['minute'] - T['title'] - .6))
    if t < T['three']: return 541 + 2 * ease((t - T['minute']) / (T['three'] - T['minute'] - .5))
    if t < T['day']: return 543 + 897 * ease((t - T['three']) / (T['day'] - T['three'] - .7))
    if t < T['weeks']: return 1440 + 4 * 1440 * (t - T['day']) / (T['weeks'] - T['day'])
    return 1440 * 5 + 540 + (t - T['weeks']) * 1.5
def dial(f, t, n):
    c, r, w, h = GAP; cx, cy = X0 + (c + w / 2) * PW, Y0 + (r + h / 2) * PH; S = 16; p = lambda a, l: (int((cx + math.sin(a) * l) * S), int((cy - math.cos(a) * l) * S)); K = lambda h_: tuple(int(v) for v in bgr(h_))
    cv2.circle(f, p(0, 0), 60 * S, K('#ffb81f'), -1, cv2.LINE_AA, 4); cv2.circle(f, p(0, 0), 54 * S, K('#fbf8f0'), -1, cv2.LINE_AA, 4)
    for i in range(12): a = i * math.pi / 6; cv2.line(f, p(a, 44 if i % 3 else 40), p(a, 50), K('#13204d'), 3 if i % 3 else 5, cv2.LINE_AA, 4)
    m = clock_at(t); a, b = m / 60 % 12 * math.pi / 6, m % 60 * math.pi / 30; cv2.line(f, p(a, -6), p(a, 28), K('#13204d'), 8, cv2.LINE_AA, 4); cv2.line(f, p(b, -8), p(b, 43), K('#13204d'), 5, cv2.LINE_AA, 4)
    if t < T['minute']: s = (t if t < T['title'] else 60 * ease((t - T['title']) / (T['minute'] - T['title'] - .6))) * math.pi / 30; cv2.line(f, p(s, -12), p(s, 46), K('#c92c12'), 2, cv2.LINE_AA, 4)
    cv2.circle(f, p(0, 0), 5 * S, K('#c92c12'), -1, cv2.LINE_AA, 4)
cx_ = np.array([c for c, r in cells]); cy_ = np.array([r for c, r in cells])
def lights(t):
    a = np.clip((off - t) * 7, 0, 1); late = (off < 1e8) & (off > A['five'][0] - .01)
    if t > A['five'][0]: a = np.where(late, a * .75, a)
    return a.astype(np.float32)
def frame(t):
    n = dark(t); f = cv2.addWeighted(DAY, 1 - n, NIGHT, n, 0) if 0 < n < 1 else (NIGHT if n >= 1 else DAY).copy(); g = np.zeros((ROWS, COLS), np.float32); al = lights(t); g[cy_, cx_] = al
    lit = cv2.addWeighted(LIT[0], 1 - n, LIT[1], n, 0) if 0 < n < 1 else LIT[int(n >= 1)]; dk = cv2.addWeighted(DARK[0], 1 - n, DARK[1], n, 0) if 0 < n < 1 else DARK[int(n >= 1)]
    m = cv2.resize(g, (COLS * PW, ROWS * PH), interpolation=cv2.INTER_NEAREST); b = cv2.blendLinear(lit, dk, m, 1 - m)
    f[Y0:Y0 + ROWS * PH, X0:X0 + COLS * PW] = b
    if n > .02:                                                                        # a bit of glow on the wall, at night
        q = cv2.resize(cv2.blendLinear(lit, np.zeros_like(lit), m, 1 - m), None, fx=.125, fy=.125, interpolation=cv2.INTER_AREA); q = cv2.copyMakeBorder(q, 6, 6, 4, 4, cv2.BORDER_CONSTANT); q = cv2.GaussianBlur(q, (0, 0), 3.2)
        q = cv2.resize(q, None, fx=8, fy=8, interpolation=cv2.INTER_LINEAR); y, x = Y0 - 48, X0 - 32; ys, xs = max(0, -y), max(0, -x); r = f[max(0, y):y + q.shape[0], max(0, x):x + q.shape[1]]; q = q[ys:ys + r.shape[0], xs:xs + r.shape[1]]; cv2.addWeighted(r, 1, q, .5 * n, 0, r)
    dial(f, t, n)
    for i, (a, b, *_r) in enumerate(CAP):
        if a - .01 <= t < b + .25:
            v = min(ease((t - a) / .3) if a else 1, 1 - ease((t - b + .05) / .3)); 
            if v > 0: c = CAPS[i]; al_ = c[..., 3:].astype(np.float32) / 255 * v; f[:190] = (f[:190] * (1 - al_) + c[..., :3] * al_).astype(np.uint8)
    if T['five'] + .9 < t < T['two'] + .4:                                             # walk up to one of the two
        u = ease((t - T['five'] - .9) / 3.0); z = math.exp(u * math.log(7.2)); c, r = cells[TWO[0]]; tx, ty = X0 + c * PW + 17, Y0 + r * PH + 17; px, py = W / 2 + (tx - W / 2) * (z * (1 - 1 / z) / (z - 1) if z > 1.001 else 1), 0
        k = 0 if z < 1.001 else (z - 1) / (7.2 - 1); cx, cy = tx * 1. , ty * 1.; ox, oy = tx + (W / 2 - tx) * k, ty + (H * .56 - ty) * k; M = np.float32([[z, 0, ox - cx * z], [0, z, oy - cy * z]]); w = cv2.warpAffine(f, M, (W, H), flags=cv2.INTER_NEAREST if z > 2 else cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        c = CAPS[-1]; v = 1 - ease((t - T['two'] + .05) / .3); shade = (np.clip((275 - np.arange(275)) / 85, 0, 1) * ease(k * 14))[:, None, None]; w[:275] = (w[:275] * (1 - shade) + bgr('#0b1130') * shade).astype(np.uint8); al_ = c[..., 3:].astype(np.float32) / 255 * v; w[:190] = (w[:190] * (1 - al_) + c[..., :3] * al_).astype(np.uint8); f = w
    if t > T['two']: u = ease((t - T['two']) / .7); f = cv2.addWeighted(f, 1 - u, END, u, 0)
    return f
if __name__ == '__main__':
    if sys.argv[1] == 'frames':
        for x in sys.argv[2:]:
            if x[0] != '-': cv2.imwrite(D + f'f{x}.png', frame(float(x)))
    else:
        out = sys.argv[2]; p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-crf', '19', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], stdin=subprocess.PIPE)
        for i in range(int(DUR * FPS)): p.stdin.write(frame(i / FPS).tobytes())
        p.stdin.close(); print(p.wait(), out)
