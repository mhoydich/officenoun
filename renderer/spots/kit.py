"""what every thirty-second commercial needs: the voices, the timing, the noun cutter, the camera and the mix.
a spot is a module with CAST, SAY, plates(k), pictures(k) and music(k).   python3 kit.py beanie check|film"""
import os, sys, math, hashlib, subprocess, importlib, time, wave, warnings
import numpy as np, cv2, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); UP = os.path.dirname(HERE); os.chdir(UP); sys.path[:0] = [UP, HERE]
from badge import *
from PIL import ImageFont
LET = T; W, H, FPS, LEN, SR = 1280, 720, 30, 30, 48000; SKY, MINT, GREEN, RED, PAPER, DEEP = '#8fb4ff', '#79d3bd', '#0f3d2e', '#c92c12', '#fbf8f0', '#0b1533'
ease = lambda k: k * k * (3 - 2 * k); clip = lambda v: max(0., min(1., v)); back = lambda k: 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2
bgr = lambda h: (int(h[5:7], 16), int(h[3:5], 16), int(h[1:3], 16)); hz = lambda m: 440 * 2 ** ((m - 69) / 12)
FT = {w: ImageFont.truetype(f'/home/claude/pc-two/public/printer/type/jost-{w}.ttf', 200) for w in (500, 700)}
wide = lambda s, z, w=700: FT[w].getlength(s) * z / 200 - .045 * z * max(0, len(s) - 1); fit = lambda s, z, m, w=700: min(z, z * m / wide(s, z, w))
Z = lambda x, y, s, z, c=INK, a='start', w=700: LET(x, y, s, z, w, c, a, sp=-z * .045); P = lambda d, f, more='': f'<path d="{d}" fill="{f}" {more}/>'
rays = lambda cx, cy, r, n, f: ''.join(P(f'M{cx} {cy}L{cx+r*math.cos(a):.0f} {cy+r*math.sin(a):.0f}L{cx+r*math.cos(a+math.pi/n):.0f} {cy+r*math.sin(a+math.pi/n):.0f}Z', f) for a in [2 * math.pi * k / n for k in range(n)])
arcs = lambda cx, cy, r, step, cs: ''.join(O(cx, cy, r - i * step, c) for i, c in enumerate(cs))
PART = {k: {p['filename']: p for p in folk.IMGS[k]} for k in ('bodies', 'accessories', 'heads', 'glasses')}
class Over:
    def __init__(s, a): s.h, s.w = a.shape[:2]; s.raw = a; s.a = a[:, :, 3:].astype(np.uint16); s.c = a[:, :, :3].astype(np.uint16)
    def on(s, im, x, y, k=256):
        x, y = int(round(x)), int(round(y)); x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + s.w), min(H, y + s.h)
        if x1 <= x0 or y1 <= y0 or k <= 0: return
        c = s.c[y0 - y:y1 - y, x0 - x:x1 - x]; a = s.a[y0 - y:y1 - y, x0 - x:x1 - x]; a = a if k >= 256 else (a * int(k)) >> 8; r = im[y0:y1, x0:x1]; r[:] = ((r * (255 - a) + c * a + 127) // 255).astype(np.uint8)
    def sized(s, w, h): return Over(cv2.resize(s.raw, (max(1, int(round(w))), max(1, int(round(h)))), interpolation=cv2.INTER_AREA))
def cast(head, body, acc, gl, z):
    ps = [PART['bodies']['body-' + body], PART['heads']['head-' + head], PART['glasses']['glasses-' + gl]]
    if acc: ps.insert(1, PART['accessories']['accessory-' + acc])
    g = folk.grid(ps); a = np.zeros((32, 32, 4), np.uint8)
    for y in range(32):
        for x in range(32):
            if g[y][x]: a[y, x] = [int(g[y][x][i:i + 2], 16) for i in (4, 2, 0)] + [255]
    return Over(cv2.resize(a, (32 * z, 32 * z), interpolation=cv2.INTER_NEAREST))
class Spot:
    def __init__(s, name):
        s.name, s.m = name, importlib.import_module(name); globals()['LEN'] = getattr(s.m, 'LENGTH', 30); s.out = f'/tmp/spots/{name}'; os.makedirs(s.out + '/pl', exist_ok=True); s.jobs = []; s.record()
        t = s.m.LEAD; s.span = []
        for shot, who, say, gap in s.m.SAY: d = sf.info(s.path(who, say)).duration; s.span.append((t, t + d)); t += d + gap
        s.shots = []
        for i, l in enumerate(s.m.SAY):
            if s.shots and s.shots[-1][0] == l[0]: s.shots[-1][3] = i
            else: s.shots.append([l[0], s.span[i][0] - s.m.EARLY.get(l[0], .32), LEN, i])
        for a, b in zip(s.shots, s.shots[1:]): a[2] = b[1]
        s.shots[0][1] = 0.; s.at = {q[0]: q[1] for q in s.shots}; s.end = s.span[-1][1]; assert s.end < LEN - 1.2, s.end
    def path(s, who, say): v, sp, lang = s.m.CAST[who][:3]; return '/tmp/tts/lines/' + hashlib.sha1(f'{v}|{sp}|{lang}|{say}'.encode()).hexdigest()[:16] + '.wav'
    def record(s):
        todo = [(w, t) for _, w, t, _ in s.m.SAY if not os.path.exists(s.path(w, t))]
        if not todo: return
        warnings.filterwarnings('ignore'); from kokoro_onnx import Kokoro; k = Kokoro('/tmp/tts/kokoro-v1.0.onnx', '/tmp/tts/voices-v1.0.bin')
        for w, t in todo: v, sp, lang = s.m.CAST[w][:3]; ph = t.startswith('/'); a, sr = k.create(t.strip('/'), voice=v, speed=sp, lang=lang, is_phonemes=ph); sf.write(s.path(w, t), a, sr)
    said = lambda s, shot: [s.span[i] for i, l in enumerate(s.m.SAY) if l[0] == shot]
    def plate(s, n, b, w=W, h=H): s.jobs.append((svg(''.join(b), w, h), w, h, f'{s.out}/pl/{n}.png'))
    def png(s, k): a = cv2.imread(f'{s.out}/pl/{k}.png', cv2.IMREAD_UNCHANGED); return a if a.shape[2] == 4 else np.dstack([a, np.full(a.shape[:2], 255, np.uint8)])
    over = lambda s, k: Over(s.png(k)); solid = lambda s, k: s.png(k)[:, :, :3].copy()
    def loud(s):
        e = np.zeros(LEN * FPS)
        for (a, b), l in zip(s.span, s.m.SAY): x, sr = sf.read(s.path(l[1], l[2])); n = sr // FPS; m = len(x) // n; r = np.sqrt((x[:m * n].reshape(m, n) ** 2).mean(1)); r /= np.percentile(r, 92) + 1e-9; i = int(a * FPS); e[i:i + m] = np.maximum(e[i:i + m], r[:len(e) - i])
        return (np.repeat(e.reshape(-1, 3).max(1), 3) > .52).astype(int)
    def film(s, mode):
        s.m.plates(s); shoot(s.jobs); draw = s.m.pictures(s); hop = s.loud(); prev = [None]; bar = bgr(CREAM)
        def frame(i):
            now = i / FPS; q = next(q for q in reversed(s.shots) if q[1] <= now); t = now - q[1]; im = draw(q[0], t, int(hop[i]), now)
            if q is not s.shots[0] and t < .22 and prev[0] is not None and q[0] not in getattr(s.m, 'NOCUT', ()): x = int(W * ease(t / .22)); im[:, x:] = prev[0][:, x:]; cv2.rectangle(im, (x - 16, 0), (x + 16, H), bar, -1)
            else: prev[0] = im
            if now > LEN - .35: im = cv2.addWeighted(im, 1 - (now - LEN + .35) / .35, np.zeros_like(im), 0, 0)
            return im
        print([(q[0], round(q[1], 2)) for q in s.shots], 'talking ends', round(s.end, 2))
        if mode == 'check':
            out = []
            for q in s.shots:
                for f_ in (.3, .9): prev[0] = None; out.append(cv2.resize(frame(min(LEN * FPS - 14, int((q[1] + (q[2] - q[1]) * f_) * FPS))), (640, 360), interpolation=cv2.INTER_AREA))
            while len(out) % 4: out.append(np.zeros((360, 640, 3), np.uint8))
            cv2.imwrite(f'/tmp/spots/{s.name}.jpg', np.vstack([np.hstack(out[i:i + 4]) for i in range(0, len(out), 4)])); return
        s.mix(); a = time.time(); p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', '30', '-i', '-', '-i', f'{s.out}/s.wav', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', f'{s.out}/v.tmp.mp4'], stdin=subprocess.PIPE)
        for i in range(LEN * FPS): p.stdin.write(frame(i).tobytes())
        p.stdin.close(); assert p.wait() == 0; os.rename(f'{s.out}/v.tmp.mp4', f'{s.out}/v.mp4'); print('filmed', round(time.time() - a, 1), 's', os.path.getsize(f'{s.out}/v.mp4'))
    def mix(s):
        src = open(f'{UP}/early/sound.py').read(); a, b = src.index('def put('), src.index('# the theme'); n = LEN * SR; g = dict(np=np, math=math, SR=SR, n=n, rng=np.random.default_rng(3), M=[np.zeros(n), np.zeros(n)], hz=hz); exec(src[a:b], g); s.m.music(s, type('G', (), g)); M = g['M']; V = np.zeros(n); from scipy.signal import resample_poly
        for (a, b), l in zip(s.span, s.m.SAY): x, sr = sf.read(s.path(l[1], l[2])); x = resample_poly(x, SR, sr); x = x / (np.abs(x).max() + 1e-9) * (s.m.CAST[l[1]][3] if len(s.m.CAST[l[1]]) > 3 else .8); i = int(a * SR); V[i:i + len(x)] += x[:n - i]
        e = np.convolve(np.abs(V), np.ones(4800) / 4800, 'same'); duck = np.convolve(1 - s.m.DUCK * np.clip(e / .05, 0, 1), np.ones(7200) / 7200, 'same'); y = np.stack(M, 1) * duck[:, None] * s.m.LOUD + V[:, None]; y = np.tanh(y * 1.1) / 1.1; y = y / np.abs(y).max() * .88; y[-int(.3 * SR):] *= np.linspace(1, 0, int(.3 * SR))[:, None]
        w = wave.open(f'{s.out}/s.wav', 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y * 32767).astype('<i2').tobytes()); w.close(); r = lambda q: round(20 * math.log10(np.sqrt((q ** 2).mean()) + 1e-9), 1); print('music', r(np.stack(M, 1) * duck[:, None] * s.m.LOUD), 'voice', r(V))
if __name__ == '__main__': Spot(sys.argv[1]).film(sys.argv[2])
