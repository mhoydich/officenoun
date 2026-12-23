"""a ho-down. the string lights come from a real factory, who followed us today.   python3 film.py stills | film"""
import sys, os, json, subprocess, math, numpy as np, cv2
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/band']; os.chdir('/tmp/live/renderer')
import folk
from PIL import Image, ImageDraw, ImageFont
W, H, FPS = 1080, 1350, 30; J7, J5 = '/home/claude/pc-two/public/printer/type/jost-700.ttf', '/home/claude/pc-two/public/printer/type/jost-500.ttf'
hx = lambda s: (int(s[5:7], 16), int(s[3:5], 16), int(s[1:3], 16)); INK, CREAM, SUN, CORAL, MINT, SKY, PINK, DEEP, BLUE, RED = map(hx, ('#13204d', '#ffeecb', '#ffb81f', '#ff5f3f', '#79d3bd', '#8fb4ff', '#ff9fb0', '#0b1533', '#33488f', '#c92c12'))
BARN, BARN2, FLOOR, FLOOR2 = map(hx, ('#8a2f1c', '#7a2716', '#d9940f', '#c98408'))
D = json.load(open('/tmp/hoe/ev.json')); TOTAL, END, INTRO, BAR, SF, BARS = (D[k] for k in ('total', 'end', 'intro', 'bar', 'step', 'bars'))
PART = {k: {p['filename']: p for p in folk.IMGS[k]} for k in ('bodies', 'accessories', 'heads', 'glasses')}
def sprite(head, body, gl, z, flip=False):
    g = folk.grid([PART['bodies']['body-' + body], PART['heads']['head-' + head], PART['glasses']['glasses-' + gl]]); a = np.zeros((32, 32, 4), np.uint8)
    for y in range(32):
        for x in range(32):
            if g[y][x]: a[y, x] = [int(g[y][x][i:i + 2], 16) for i in (4, 2, 0)] + [255]
    if flip: a = a[:, ::-1]
    return cv2.resize(a, (32 * z, 32 * z), interpolation=cv2.INTER_NEAREST)
def put(im, s, x, y):
    h, w = s.shape[:2]; y0, x0 = max(0, y), max(0, x); y1, x1 = min(im.shape[0], y + h), min(im.shape[1], x + w)
    if y1 <= y0 or x1 <= x0: return
    q = s[y0 - y:y1 - y, x0 - x:x1 - x]; r = im[y0:y1, x0:x1]; m = q[:, :, 3] > 0; r[m] = q[:, :, :3][m]
def text(im, s, x, y, size, col, font=J7, anchor='l', ls=-.045):
    f = ImageFont.truetype(font, size); pil = Image.fromarray(im); d = ImageDraw.Draw(pil); w = sum(f.getlength(c) + ls * size for c in s) - ls * size; px = x - w / 2 if anchor == 'm' else x - w if anchor == 'r' else x
    for i, c in enumerate(s): d.text((px, y), c, font=f, fill=col, anchor='ls'); px += (f.getlength(s[i:i + 2]) - f.getlength(s[i + 1]) if i + 1 < len(s) else 0) + ls * size
    im[:] = np.array(pil)
rect = lambda im, x, y, w, h, c: cv2.rectangle(im, (int(x), int(y)), (int(x + w) - 1, int(y + h) - 1), c, -1)
def poly(im, pts, c): cv2.fillPoly(im, [np.array(pts, np.int32)], c, cv2.LINE_AA)
line = lambda im, a, b, c, t: cv2.line(im, tuple(map(int, a)), tuple(map(int, b)), c, t, cv2.LINE_AA)
disc = lambda im, x, y, r, c: cv2.circle(im, (int(x), int(y)), int(r), c, -1, cv2.LINE_AA)
Z = 8; S = 32 * Z; STAGE = 842; X = [10, 266, 524, 784]
WHO = ['jug', 'spoons', 'board', 'banjo']
SP = dict(jug=sprite('pufferfish', 'computerblue', 'square-black', Z), spoons=sprite('noodles', 'green', 'square-red', Z), board=sprite('laptop', 'red', 'square-black', Z), banjo=sprite('chicken', 'teal', 'square-black', Z))
DANCE = [sprite(h, b, g, 5, f) for h, b, g, f in (('cow', 'red', 'square-black', 0), ('mug', 'gold', 'square-blue', 1), ('stapler', 'teal', 'square-black', 0), ('fax-machine', 'purple', 'square-red', 1), ('capybara', 'green', 'square-black', 0), ('horse-deepfried', 'computerblue', 'square-red', 1))]
HITS = {}
for f, k, s, b in D['ev']: HITS.setdefault(k, []).append(f)
since = lambda k, f: min([f - q for q in HITS.get(k, []) if q <= f] or [999])
first = {k: min(HITS[k]) for k in WHO}; PCS = {'jug': 43, 'banjo': 60}
BULBS = [SUN, CORAL, MINT, SKY, PINK]
def base():
    im = np.zeros((H, W, 3), np.uint8); im[:] = INK; 
    for i in range(0, W, 90): rect(im, i, 236, 90, STAGE - 236, BARN if (i // 90) % 2 else BARN2)                        # the barn, which is the lunch room
    rect(im, 0, STAGE, W, 60, FLOOR); rect(im, 0, STAGE, W, 12, SUN); rect(im, 0, STAGE + 60, W, H - STAGE - 60, INK)
    rect(im, 392, 318, 296, 142, DEEP); rect(im, 404, 330, 272, 118, hx('#22356f')); disc(im, 612, 384, 34, CREAM); rect(im, 534, 330, 12, 118, DEEP)      # a window, the moon's nearly full
    rect(im, 0, STAGE - 206, W, 206, BLUE); rect(im, 0, STAGE - 206, W, 14, SKY)                                            # the desks, pushed together, for dancing on
    for i in range(0, W, 180): rect(im, i + 14, STAGE - 176, 152, 78, hx('#2b4183')); rect(im, i + 14, STAGE - 86, 152, 78, hx('#2b4183')); rect(im, i + 66, STAGE - 146, 48, 10, SKY); rect(im, i + 66, STAGE - 56, 48, 10, SKY)
    return im
BASE = base()
def lights(im, beat, f):
    n = 15; pts = [(i * W / (n - 1), 262 + 46 * math.sin(math.pi * ((i * 4 / (n - 1)) % 1))) for i in range(n)]; xs = np.linspace(0, W, 120); ys = [262 + 46 * math.sin(math.pi * ((x * 4 / W) % 1)) for x in xs]
    for a, b in zip(range(119), range(1, 120)): line(im, (xs[a], ys[a]), (xs[b], ys[b]), DEEP, 5)
    for i, (x, y) in enumerate(pts):
        on = (i + beat) % 2 == 0; c = BULBS[i % 5]; q = c if on else tuple(int(v * .45 + INK[j] * .55) for j, v in enumerate(c))
        if on: ov = im[max(0, int(y) - 24):int(y) + 70, max(0, int(x) - 46):int(x) + 46]; g = np.zeros_like(ov); cv2.circle(g, (min(46, int(x)), 46), 42, c, -1, cv2.LINE_AA); ov[:] = cv2.addWeighted(ov, 1, g, .22, 0)
        rect(im, x - 6, y - 2, 12, 12, DEEP); cv2.ellipse(im, (int(x), int(y) + 24), (13, 18), 0, 0, 360, q, -1, cv2.LINE_AA)
def tool(im, k, x, y, d):
    """what each one's holding. x and y are the noun's top left; d is frames since the last note"""
    cx = x + S // 2
    if k == 'jug':                                                                       # five gallons, off the cooler
        a = 5 if d < 5 else 0; bx, by = x + 128 + a, y + 150; rect(im, bx + 34, by - 30, 40, 40, hx('#bfd6ff')); rect(im, bx + 28, by - 38, 52, 14, BLUE); poly(im, [(bx + 34, by + 8), (bx + 74, by + 8), (bx + 112, by + 36), (bx - 4, by + 36)], hx('#a9c7ff')); rect(im, bx - 4, by + 36, 116, 96, hx('#8fb4ff')); rect(im, bx - 4, by + 62, 116, 8, hx('#6f97ea')); rect(im, bx - 4, by + 94, 116, 8, hx('#6f97ea')); rect(im, bx + 12, by + 40, 10, 88, hx('#d5e3ff'))
    if k == 'spoons':
        gap = 4 if d < 4 else 24; bx, by = x + 150, y + 206
        for s in (-1, 1): ty = by + s * gap / 2; line(im, (bx, by + s * 5), (bx + 74, ty + s * 5), hx('#aab6d6'), 11); cv2.ellipse(im, (int(bx + 92), int(ty + s * 7)), (27, 15), s * 4, 0, 360, hx('#d9e1f2'), -1, cv2.LINE_AA); cv2.ellipse(im, (int(bx + 94), int(ty + s * 7)), (17, 8), s * 4, 0, 360, hx('#aab6d6'), -1, cv2.LINE_AA)
    if k == 'board':                                                                     # there wasn't a washboard
        bx, by = x + 66, y + 160; rect(im, bx - 6, by - 6, 132, 92, DEEP); rect(im, bx, by, 120, 80, CREAM)
        for r in range(4):
            for c in range(6): rect(im, bx + 6 + c * 18.6, by + 7 + r * 18, 14, 12, INK if (r + c) % 5 else CORAL)
        hy = by + 6 + (54 * min(1, d / 4) if d < 5 else 54 - 54 * min(1, (d - 4) / 4)); rect(im, bx + 74, hy, 42, 20, SUN); rect(im, bx + 74, hy + 14, 42, 6, hx('#d9940f'))
    if k == 'banjo':                                                                     # a paper plate, a ruler, four rubber bands
        bx, by = x + 104, y + 214; a = math.radians(-24); u = (math.cos(a), math.sin(a)); v = (-u[1], u[0]); L = 172; P = lambda s, t: (bx + u[0] * s + v[0] * t, by + u[1] * s + v[1] * t)
        poly(im, [P(20, -13), P(L, -13), P(L, 13), P(20, 13)], SUN)
        for i in range(9): line(im, P(66 + i * 12, -13), P(66 + i * 12, -3 if i % 2 else 2), INK, 3)
        disc(im, bx, by, 54, hx('#d8d0bd')); disc(im, bx, by, 49, (240, 248, 251)); disc(im, bx, by, 33, hx('#ece6d6')); vib = (2.2 if f_glob % 2 else -2.2) if d < 5 else 0
        for i, t in enumerate((-9, -3, 3, 9)): m = P(50, t + vib); line(im, P(-40, t), m, (CORAL, BLUE, RED, INK)[i], 3); line(im, m, P(L - 6, t * .8), (CORAL, BLUE, RED, INK)[i], 3)
        h = -16 if d < 3 else 10; q = P(-14, h); rect(im, q[0] - 13, q[1] - 11, 26, 22, hx('#49a89b'))
CAP = [('jug', 'jug:', 'the water cooler'), ('spoons', 'spoons:', 'the break room'), ('board', 'washboard:', 'a keyboard'), ('banjo', 'banjo:', 'a paper plate, a ruler, four rubber bands')]
f_glob = 0
def frame(f):
    global f_glob; f_glob = f; im = BASE.copy(); beat = f // 16; d = f % 16; play = f < END + 18; going = INTRO <= f < END
    if f >= INTRO + 4 * BAR - 8:                                                         # the floor fills up at bar five: partners, round and back
        t = f - (INTRO + 4 * BAR - 8); g = min(f, END + 16) - (INTRO + 4 * BAR)
        for i, s in enumerate(DANCE):                                                    # round your partner: they swap places in half a bar, and wait half a bar
            pair, side = i // 2, i % 2; cx = (178, 520, 868)[pair]; n, r = divmod(max(0, g), 32); u = min(1, r / 14); u = u * u * (3 - 2 * u); k = 1 - 2 * ((n % 2) + (u if n % 2 == 0 else -u)); off = 84 * k * (1 if side else -1); hop = 13 if (f + pair * 5) % 16 < 5 and play else 0; up = max(0, 1 - t / 12) * 240
            put(im[:STAGE - 206], s, int(cx + off - 80), int(STAGE - 206 - 160 - hop + up))
    lights(im, beat, f)
    rect(im, 0, 0, W, 236, INK); text(im, 'the ho-down.', 34, 170, 184, CREAM)
    for i, k in enumerate(WHO):
        q = since(k, f); hop = (14 if q < 3 else 5 if q < 5 else 0) if q < 99 else 0; tap = 6 if (f % 16) < 4 and play and f >= first[k] else 0; t0 = first[k] if k != 'banjo' else 0; y = STAGE - S - (hop if k in ('board', 'spoons') else tap)
        if f < t0: y += max(0, int((t0 - 4 - f) * 26)) if f > t0 - 24 else 9999
        if y < STAGE:
            lay = im[:STAGE]; sub = SP[k][:max(0, STAGE - y)]; put(im, sub, X[i], y)
            if y + S <= STAGE + 1: tool(im, k, X[i], y, q)
    rect(im, 0, STAGE, W, 60, FLOOR); rect(im, 0, STAGE, W, 12, SUN)
    for i in range(0, W, 180): rect(im, i + 88, STAGE + 12, 4, 48, FLOOR2)
    y = STAGE + 124
    for k, a, b in CAP:
        on = f >= first[k] or (k == 'banjo' and f >= INTRO); 
        if on: q = since(k, f); text(im, a, 36, y, 57, SUN if q > 2 or not play else CREAM, ls=-.036); wa = ImageFont.truetype(J7, 57).getlength(a) - .036 * 57 * len(a); text(im, b, 36 + wa + 16, y, 57 if len(b) < 24 else 45, CREAM, ls=-.036)
        y += 77
    text(im, 'asked for by @fafo_lab', 36, 1322, 40, hx('#8fb4ff'), J5, ls=-.015); text(im, 'office noun', 1046, 1322, 40, hx('#8fb4ff'), J5, 'r', ls=-.015)
    if f < INTRO: text(im, str(f // 8 + 1), 540, 640, 250, CREAM, anchor='m')
    return im
if __name__ == '__main__':
    if sys.argv[1] == 'stills':
        fs = [10, 40, INTRO + BAR + 6, INTRO + 2 * BAR + 11, INTRO + 3 * BAR + 10, INTRO + 5 * BAR + 3, INTRO + 7 * BAR + 19, END - 6, END + 40]; t = np.zeros((600 * 3, 480 * 3, 3), np.uint8)
        for i, f in enumerate(fs): t[(i // 3) * 600:(i // 3) * 600 + 600, (i % 3) * 480:(i % 3) * 480 + 480] = cv2.resize(frame(f), (480, 600), interpolation=cv2.INTER_AREA)
        cv2.imwrite('/tmp/hoe/st.png', t)
    else:
        p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', '30', '-i', '-', '-i', '/tmp/hoe/snd.wav', '-c:v', 'libx264', '-preset', 'medium', '-crf', '23', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-shortest', '/tmp/hoe/h.tmp.mp4'], stdin=subprocess.PIPE)
        for f in range(TOTAL): p.stdin.write(frame(f).tobytes())
        p.stdin.close(); p.wait() == 0 and os.replace('/tmp/hoe/h.tmp.mp4', '/tmp/hoe/hoedown.mp4'); print(os.path.getsize('/tmp/hoe/hoedown.mp4') / 1e6)
