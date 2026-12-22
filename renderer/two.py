"""tell two: one noun doubles thirty times.
ten rounds is 1,024 people, and a noun is 32 by 32 pixels, which is also 1,024, so ten rounds of people make one noun.
do that three times and it's 1,073,741,824.   python3 two.py check | python3 two.py"""
import math, os, random, subprocess, sys, wave
import cv2, numpy as np
from folk import grid, IMGS
from floors import T, svg, shoot, INK, CREAM, SUN, CORAL, MINT, BLUE, PINK
S, PANEL, FPS = 1024, 256, 30
bgr = lambda h: np.array([int(h[5:7], 16), int(h[3:5], 16), int(h[1:3], 16)], np.uint8)
PAL = [bgr(c) for c in (SUN, CORAL, MINT, PINK, CREAM, '#8fb4ff', '#c9a7ff')]
HEADS = [h for h in IMGS['heads'] if not h['filename'].endswith('void')]
def noun(j, _c={}):
    if j in _c: return _c[j]
    q = random.Random(9000 + j); p = [q.choice(IMGS['bodies']), q.choice(IMGS['accessories']), q.choice(HEADS), q.choice(IMGS['glasses'])]
    if j == 0: p = [next(x for x in IMGS[k] if x['filename'].endswith(w)) for k, w in (('bodies', 'computerblue'), ('accessories', 'tie-black-on-white'), ('heads', '-cloud'), ('glasses', 'square-red'))]
    g = grid(p); a = np.zeros((32, 32, 4), np.uint8)
    for y in range(32):
        for x in range(32):
            if g[y][x]: a[y, x] = [int(g[y][x][i:i + 2], 16) for i in (4, 2, 0)] + [255]
    _c[j] = a; return a

# where everybody stands after k rounds: x, y, w, h, who, colour
def rounds():
    L = [[(0, 0, S, S, 0, 0)]]
    for k in range(10):
        a = L[-1]; b = []; n = len(a)
        for i, (x, y, w, h, who, c) in enumerate(a):
            nc = (c + 1 + (k * 2) % 5 + (1 if k > 5 else 0)) % 7; nc = nc if nc != c else (nc + 1) % 7
            b += [(x, y, w // 2, h, who, c), (x + w // 2, y, w // 2, h, who + n, nc)] if k % 2 == 0 else [(x, y, w, h // 2, who, c), (x, y + h // 2, w, h // 2, who + n, nc)]
        L.append(b)
    return L
LAY = rounds()

def stamp(im, spr, x, y, s):
    s = int(round(s)); x = int(round(x)); y = int(round(y))
    if s < 1: return
    q = cv2.resize(spr, (s, s), interpolation=cv2.INTER_NEAREST); x0, y0, x1, y1 = max(0, x), max(0, y), min(S, x + s), min(S, y + s)
    if x1 <= x0 or y1 <= y0: return
    q = q[y0 - y:y1 - y, x0 - x:x1 - x]; m = q[:, :, 3] > 0; im[y0:y1, x0:x1][m] = q[:, :, :3][m]

def crowd(act):
    """1,024 people standing in for the pixels of the very first noun"""
    im = np.zeros((S, S, 3), np.uint8); big = noun(0); base = PAL[0]
    for x, y, w, h, who, c in LAY[10]:
        i, j = x // 32, y // 32; col = big[j, i, :3] if big[j, i, 3] else base; cell = np.empty((32, 32, 3), np.uint8); cell[:] = col; q = noun(who + 1024 * act if who else 0); m = q[:, :, 3] > 0
        cell[m] = (q[:, :, :3][m].astype(np.uint16) * 82 + col.astype(np.uint16) * 174 >> 8).astype(np.uint8); im[y:y + 32, x:x + 32] = cell
    return im
def plain():
    im = np.zeros((S, S, 3), np.uint8); im[:] = PAL[0]; stamp(im, noun(0), 0, 0, S); return im

def still(act, k, tex=None):
    im = np.zeros((S, S, 3), np.uint8)
    for x, y, w, h, who, c in LAY[k]:
        im[y:y + h, x:x + w] = PAL[c]; s = min(w, h)
        stamp(im, noun(who + 1024 * act if who else 0), x + (w - s) / 2, y + h - s, s)
        if who == 0 and tex is not None and s >= 128:
            q = cv2.resize(tex, (s, s), interpolation=cv2.INTER_AREA); im[y + h - s:y + h, x + (w - s) // 2:x + (w - s) // 2 + s] = q
    return im
ease = lambda p: 1 - (1 - p) ** 3
def split(act, k, p, tex=None):
    """from k rounds to k+1: everybody steps aside and somebody new steps out from behind them"""
    p = ease(p); im = np.zeros((S, S, 3), np.uint8); a, b = LAY[k], LAY[k + 1]; late = []
    for i, (x, y, w, h, who, c) in enumerate(a):
        o, n = b[2 * i], b[2 * i + 1]; im[y:y + h, x:x + w] = PAL[c]
        if k % 2 == 0: e = int(round(w / 2 * p)); im[y:y + h, x + w - e:x + w] = PAL[n[5]]
        else: e = int(round(h / 2 * p)); im[y + h - e:y + h, x:x + w] = PAL[n[5]]
        s0, s1 = min(w, h), min(o[2], o[3]); s = s0 + (s1 - s0) * p; ax, ay = x + w / 2, y + h; bx, by = o[0] + o[2] / 2, o[1] + o[3]; nx, ny = n[0] + n[2] / 2, n[1] + n[3]
        stamp(im, noun(n[4] + 1024 * act), ax + (nx - ax) * p - s / 2, ay + (ny - ay) * p - s, s); X, Y = ax + (bx - ax) * p - s / 2, ay + (by - ay) * p - s
        if who == 0 and tex is not None and s >= 128:
            q = cv2.resize(tex, (int(s), int(s)), interpolation=cv2.INTER_AREA); X, Y = int(max(0, X)), int(max(0, Y)); q = q[:S - Y, :S - X]; sp = cv2.resize(noun(0)[:, :, 3], (int(s), int(s)), interpolation=cv2.INTER_NEAREST)[:S - Y, :S - X] > 0; im[Y:Y + q.shape[0], X:X + q.shape[1]][sp] = q[sp]
        else: stamp(im, noun(who + 1024 * act if who else 0), X, Y, s)
    return im

# the score: round -> the frame it lands on, at 120 beats a minute (15 frames a beat)
BEAT = 15; bar = 4 * BEAT
AT = {0: 0, 1: bar, 2: bar + 2 * BEAT, 3: 2 * bar, 4: 2 * bar + BEAT, 5: 2 * bar + 2 * BEAT, 6: 2 * bar + 3 * BEAT, 7: 3 * bar, 8: 3 * bar + BEAT, 9: 3 * bar + 2 * BEAT, 10: 3 * bar + 3 * BEAT}
b6 = 5 * bar
for j in range(8): AT[11 + j] = b6 + int(j * 7.5)
AT[19] = b6 + bar; AT[20] = b6 + bar + 8; b8 = b6 + 2 * bar
for j in range(8): AT[21 + j] = b8 + int(j * 3.75)
AT[29] = b8 + 2 * BEAT; AT[30] = b8 + 3 * BEAT; END = b8 + 3 * bar + 0; LEN = END + 2 * bar
SAY = {0: 'tell two people.', 1: 'who tell two people.', 10: "that's one noun, made of people.", 11: 'who tell two people.', 20: "that's a city.", 21: 'who tell two people.', 30: "that's a billion. it took thirty rounds."}
def words(k): return SAY[max(q for q in SAY if q <= k)]
def plates():
    j = []
    for k in range(31): j.append((svg(f'<rect width="{S}" height="{PANEL}" fill="{INK}"/>' + T(44, 142, f'{2 ** k:,}', 138, 700, SUN, sp=-5) + T(50, 212, words(k), 52, 500, CREAM, sp=-.8), S, PANEL), S, PANEL, f'two/p{k}.png'))
    j.append((svg(f'<rect width="{S}" height="{S + PANEL}" fill="{SUN}"/>' + T(56, 236, 'tell two.', 236, 700, INK, sp=-12) + T(60, 1130, 'officenoun.xyz/two', 92, 700, INK, sp=-3) + T(64, 1204, 'you get a noun. they each get a noun. they tell two.', 40, 500, INK), S, S + PANEL), S, S + PANEL, 'two/end.png'))
    shoot(j)

def film():
    foot = [cv2.imread(f'two/p{k}.png')[:, :, :3] for k in range(31)]; C = [crowd(0), crowd(1), crowd(2)]; flat = plain(); end = cv2.imread('two/end.png')[:, :, :3].copy()
    for x, y, z, j in ((322, 292, 380, 0), (120, 690, 320, 1), (584, 690, 320, 2)): stamp(end[:S], noun(j), x, y, z)
    end[1010:1022, 60:964] = bgr(INK)
    ks = sorted(AT); cache = {}
    def base(act, k):
        tex = None if act == 0 else C[act - 1]
        key = (act, k)
        if key not in cache: cache[key] = (still(act, k, tex) if k else (flat if act == 0 else C[act - 1]))
        return cache[key]
    def art(i):
        r = max(q for q in ks if AT[q] <= i); d = i - AT[r]; act, k = (0, r) if r <= 10 else (1, r - 10) if r <= 20 else (2, r - 20)
        if k == 0: return base(act, 0)
        gap = (min([AT[q] for q in ks if q > r] + [10 ** 9]) - AT[r]); n = min(9, max(2, int(gap * .7))) if k < 10 else 6; tex = None if act == 0 else C[act - 1]
        if d < n: return split(act, k - 1, (d + 1) / (n + 1), tex)
        if k < 10: return base(act, k)
        p = min(1, max(0, (d - n - 5) / 16)); a = base(act, 10); return a if p <= 0 else C[act] if p >= 1 else cv2.addWeighted(a, 1 - p, C[act], p, 0)
    def f(i):
        if i >= END:
            p = min(1, (i - END + 1) / 9); p = ease(p); im = np.vstack([art(END - 1), foot[30]])
            if p >= 1: return end
            y = int((1 - p) * (S + PANEL)); im[y:] = end[:S + PANEL - y]; return im
        r = max(q for q in ks if AT[q] <= i); return np.vstack([art(i), foot[r]])
    return f

def sound():
    src = open('audio.py').read().split('\nSEC')[0]; g = {}; code = open('audio.py').read(); code = code[:code.index('# 1. the long nap')].replace('n=T*SR', f'n={LEN * 48000 // 30}'); exec(code, g)
    put, bell, mallet, bass, hat, kick, pad, ding = (g[k] for k in 'put bell mallet bass hat kick pad ding'.split()); t = lambda fr: fr / 30; up = [65, 67, 69, 72, 74, 77, 79, 81, 84, 86, 89]
    for r, fr in AT.items():
        act = 0 if r <= 10 else 1 if r <= 20 else 2; k = r - 10 * act; m = up[k] + 2 * act
        mallet(t(fr), m, .24, (-.3, .3)[k % 2], .9); bell(t(fr) + .02, m + 12, .06, (.3, -.3)[k % 2])
        if k in (1, 2, 3, 4): [mallet(t(fr) + .06 * (q + 1), m + (7, 12, 16)[q % 3], .1, .5 - q * .4, .5) for q in range(min(3, k))]
        if k == 10: [bell(t(fr) + .05 * q, x + 2 * act, .085, -.6 + q * .24, 2.6) for q, x in enumerate((65, 69, 72, 77, 81, 84))]; bass(t(fr), 41 + 2 * act, .5, 1.4); kick(t(fr), .5); pad(t(fr), [53 + 2 * act, 57 + 2 * act, 60 + 2 * act, 65 + 2 * act], 3.2, .03)
    for b in range(0, END, BEAT):
        a = 0 if b < b6 else 2 if b < b8 else 4
        if b >= 2 * bar and not AT[10] < b < b6: bass(t(b), (41, 48, 45, 50)[(b // BEAT) % 4] + a, .3, .3)
        if b >= 2 * bar: kick(t(b), .3)
        if b >= 3 * bar: hat(t(b) + .25, .1)
        if b >= b6: hat(t(b) + .125, .05); hat(t(b) + .375, .05)
    ding(t(END) + .1); [bell(t(END) + .5 + .18 * q, m, .09, -.3 + .2 * q, 2.4) for q, m in enumerate((69, 72, 77, 81))]; bass(t(END) + .5, 41, .4, 1.6); pad(t(END) + .2, [53, 57, 60, 65], 3.6, .03)
    y = np.stack([g['L'], g['R']], 1)
    for D, q in ((.031, .16), (.047, .13), (.073, .1)): z = int(D * 48000); y[z:] += y[:-z, ::-1] * q
    f = int(.5 * 48000); y[-f:] *= np.linspace(1, 0, f)[:, None]; y = np.tanh(y * 1.3); y = y / np.abs(y).max() * .85
    w = wave.open('two/two.wav', 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(48000); w.writeframes((y * 32767).astype('<i2').tobytes()); w.close()

if __name__ == '__main__':
    plates(); f = film(); print('rounds land at', {r: round(v / 30, 2) for r, v in AT.items()}, 'length', LEN / 30)
    if len(sys.argv) > 1:
        want = [10, AT[1] + 3, AT[1] + 30, AT[2] + 20, AT[4] + 12, AT[7] + 12, AT[10] + 8, AT[10] + 60, AT[11] + 3, AT[12] + 6, AT[20] + 50, AT[30] + 60, END + 4, LEN - 5]
        im = [cv2.resize(f(i), (410, 512), interpolation=cv2.INTER_AREA) for i in want]; cv2.imwrite('two/chk.jpg', np.vstack([np.hstack(im[:7]), np.hstack(im[7:14])]), [1, 85]); sys.exit()
    sound()
    p = subprocess.Popen(f'ffmpeg -y -loglevel error -f rawvideo -pix_fmt bgr24 -s {S}x{S + PANEL} -r 30 -i - -i two/two.wav -vf scale=out_color_matrix=bt709:out_range=tv -c:v libx264 -crf 19 -preset veryfast -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 160k -shortest -movflags +faststart two/tell-two.tmp.mp4'.split(), stdin=subprocess.PIPE)
    for i in range(LEN): p.stdin.write(f(i).tobytes())
    p.stdin.close(); assert p.wait() == 0; os.rename('two/tell-two.tmp.mp4', 'two/tell-two.mp4'); print(LEN / 30, 's', os.path.getsize('two/tell-two.mp4'))
