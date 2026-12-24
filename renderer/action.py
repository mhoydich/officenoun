"""lights. camera. action.   python3 action.py frames T… | render OUT.mp4 | sound OUT.wav        1080x1350, 30 fps, 17 s"""
import os, sys, subprocess, math
os.environ.setdefault('SHOTDIR', '/tmp/wk/action/shot'); os.makedirs(os.environ['SHOTDIR'], exist_ok=True); sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/train']
import cv2, numpy as np
from punch import FACE, b64, noun, Shot, CA
W, H, FPS, DUR = 1080, 1350, 30, 17.0; NAVY, DEEP, CREAM, SUN, CORAL, MINT, RED = '#13204d', '#0b1533', '#ffeecb', '#ffb81f', '#ff5f3f', '#79d3bd', '#c92c12'
T0 = dict(l1=.7, l2=1.0, cam=1.9, clap=3.3, gone=3.75, blink=5.3, mic=5.9, cut=8.0, tally=9.7, card=11.2)
T = lambda x, y, z, t, fill=NAVY, w=700, an='start', fam='J', ex='': f'<text x="{x}" y="{y}" font-size="{z}" font-weight="{w}" fill="{fill}" text-anchor="{an}" font-family="{fam}" {ex}>{t}</text>'
R = lambda x, y, w, h, c, r=0, ex='': f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{c}" {ex}/>'
him = lambda x, y, s, k: f'<ellipse cx="{x + 17 * s}" cy="{y + 32 * s}" rx="{12 * s}" ry="{1.5 * s}" fill="#0b1533" opacity=".32"/><image x="{x}" y="{y}" width="{32 * s}" height="{32 * s}" href="{b64(noun(k, s))}" style="image-rendering:pixelated"/>'
FLOOR = 1130
def room():
    o = R(0, 0, W, H, SUN) + R(0, 0, W, 336, DEEP) + R(0, FLOOR, W, H - FLOOR, '#d98500') + R(0, FLOOR - 10, W, 10, '#b86e00')
    o += R(470, 470, 560, 330, '#8a5a34', 6) + R(484, 484, 532, 302, '#fbf8f0', 3) + T(750, 596, 66, 'build to', NAVY, 700, 'middle', ex='letter-spacing="-2"') + T(750, 668, 66, 'one billion.', NAVY, 700, 'middle', ex='letter-spacing="-2"') + R(484, 786, 532, 14, '#6d4426', 3) + R(520, 780, 46, 9, RED, 4) + R(580, 780, 46, 9, '#33488f', 4)
    o += R(500, 960, 470, 24, '#8a5a34', 4) + R(520, 984, 22, FLOOR - 984 + 26, '#6d4426') + R(928, 984, 22, FLOOR - 984 + 26, '#6d4426') + R(690, 984, 240, 80, '#7a5030', 3) + R(790, 1016, 40, 9, '#c98d1c', 4)
    o += R(720, 868, 150, 92, NAVY, 8) + R(730, 878, 130, 68, '#8fb4ff', 3) + R(770, 956, 50, 6, DEEP) + R(560, 912, 52, 48, CORAL, 6) + '<path d="M612 922h14q12 0 12 14t-12 14h-14" fill="none" stroke="#ff5f3f" stroke-width="8"/>' + R(886, 936, 58, 24, '#fbf8f0', 2) + R(890, 930, 58, 8, '#e1d7d5', 2)
    return o
def layers(h):
    d = '<defs>' + FACE + '</defs>'; L = {}
    L['set'] = h.svg(W, H, d + room(), 'set', False)
    L['who'] = h.svg(W, H, d + him(70, 726, 13, ('red', 'calculator', 'square-black')), 'who')
    L['tally'] = h.svg(W, H, d + '<path d="M664 706L658 760" stroke="#c92c12" stroke-width="11" stroke-linecap="round"/>', 't1')
    L['tally2'] = h.svg(W, H, d + '<path d="M696 704L692 762" stroke="#c92c12" stroke-width="11" stroke-linecap="round"/>', 't2')
    L['lamps'] = h.svg(W, H, d + ''.join(f'<g transform="translate({x} 392) rotate({a})">' + R(-8, -60, 16, 60, '#33408f') + '<path d="M-44 0H44L58 66H-58Z" fill="#1c2560"/>' + R(-58, 62, 116, 12, '#33408f', 4) + '</g>' for x, a in ((210, -10), (870, 12))) + R(0, 330, W, 12, '#33408f'), 'lamps')
    L['cam'] = h.svg(420, 520, d + '<path d="M196 250L120 512M196 250L200 512M196 250L286 512" stroke="#0b1533" stroke-width="15" stroke-linecap="round"/>' + R(104, 150, 200, 122, DEEP, 12) + R(66, 178, 46, 66, '#1c2560', 5) + R(38, 166, 32, 90, DEEP, 5) + '<circle cx="152" cy="108" r="50" fill="#1c2560"/><circle cx="152" cy="108" r="14" fill="#33408f"/><circle cx="252" cy="96" r="58" fill="#1c2560"/><circle cx="252" cy="96" r="16" fill="#33408f"/><circle cx="286" cy="172" r="8" fill="#ff5f3f"/>', 'cam')
    L['op'] = h.svg(420, 420, d + him(40, 30, 11, ('teal', 'camcorder', 'square-red')), 'op')
    L['mic'] = h.svg(900, 200, d + '<path d="M890 60L170 128" stroke="#0b1533" stroke-width="12" stroke-linecap="round"/>' + '<rect x="40" y="104" width="150" height="56" rx="28" fill="#4a5170"/>' + ''.join(f'<path d="M{52 + i * 11} {100 + (i * 7) % 5}v{64 - (i * 5) % 7}" stroke="#6a7296" stroke-width="4" stroke-linecap="round"/>' for i in range(12)), 'mic')
    st = lambda y: ''.join(f'<path d="M{x} {y}h56l-34 62h-56Z" fill="#fbf8f0"/>' for x in range(60, 700, 112))
    L['clapb'] = h.svg(720, 560, d + R(20, 110, 680, 430, DEEP, 12) + f'<clipPath id="c1"><rect x="20" y="110" width="680" height="62"/></clipPath><g clip-path="url(#c1)">' + st(110) + '</g>' + T(56, 262, 50, 'scene', '#8fb4ff', 500) + T(664, 262, 58, 'desk', CREAM, 700, 'end') + R(56, 286, 608, 4, '#33408f') + T(56, 366, 50, 'take', '#8fb4ff', 500) + T(664, 366, 58, '1', CREAM, 700, 'end') + R(56, 390, 608, 4, '#33408f') + T(56, 470, 50, 'director', '#8fb4ff', 500) + T(664, 470, 58, 'out sick', CREAM, 700, 'end') + T(56, 516, 24, '@officenoun', '#8fb4ff', 700), 'cb')
    L['clapt'] = h.svg(720, 72, d + '<clipPath id="c2"><rect x="20" y="4" width="680" height="62" rx="6"/></clipPath>' + R(20, 4, 680, 62, DEEP, 6) + '<g clip-path="url(#c2)">' + ''.join(f'<path d="M{x} 4h56l34 62h-56Z" fill="#fbf8f0"/>' for x in range(28, 700, 112)) + '</g><circle cx="46" cy="36" r="9" fill="#c98d1c"/>', 'ct')
    for k, y, t in (('w1', 104, 'lights.'), ('w2', 200, 'camera.'), ('w3', 296, 'action.')): L[k] = h.svg(W, H, d + T(52, y, 112, t, CREAM, 700, ex='letter-spacing="-4"'), k)
    L['cut'] = h.svg(W, H, d + T(52, 176, 176, 'cut.', CREAM, 700, ex='letter-spacing="-6"') + T(58, 272, 66, 'perfect. nobody move.', SUN, 700, ex='letter-spacing="-1"'), 'cut')
    heads = [('gold', 'bear', 'square-black'), ('computerblue', 'cash-register', 'square-red'), ('purple', 'goat', 'square-blue'), ('teal', 'wallet', 'square-magenta'), ('darkbrown', 'crystalball', 'square-orange')]
    chair = lambda x, y: f'<path d="M{x} {y}v-96M{x} {y - 48}h64v48" stroke="#8a5a34" stroke-width="13" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
    c = R(0, 0, W, H, NAVY) + T(52, 178, 126, 'calling all', CREAM, 700, ex='letter-spacing="-5"') + T(52, 300, 126, 'top traders.', SUN, 700, ex='letter-spacing="-5"') + T(58, 386, 58, 'bring a chair.', CREAM, 700) + R(0, 880, W, 470, CORAL)
    c += ''.join(him(2 + i * 212, 660 + (i % 2) * 36, 7, k) + chair(168 + i * 212, 884 + (i % 2) * 36) for i, k in enumerate(heads)) + T(52, 1090, 84, 'officenoun.xyz/discord', CREAM, 700, ex='letter-spacing="-3"') + T(54, 1156, 33, 'a memecoin. we made it, we hold some,', NAVY, 700) + T(54, 1296, 27, 'serial no. ' + CA, CREAM, 500, fam="'IBM Plex Mono'") + T(54, 1200, 33, 'and some of the trades are ours. it promises nothing.', NAVY, 700) + T(1028, 1156, 38, '@officenoun', NAVY, 700, 'end')
    L['card'] = h.svg(W, H, d + c, 'card', False); return L
def over(dst, src, x=0, y=0, a=1.0):
    h, w = src.shape[:2]; X0, Y0, X1, Y1 = max(0, x), max(0, y), min(W, x + w), min(H, y + h)
    if X1 <= X0 or Y1 <= Y0 or a <= 0: return
    s = src[Y0 - y:Y1 - y, X0 - x:X1 - x]; al = s[..., 3:].astype(np.uint16) * int(a * 256) >> 8; d = dst[Y0:Y1, X0:X1]
    d[:] = ((d.astype(np.uint16) * (255 - al) + s[..., :3].astype(np.uint16) * al + 127) // 255).astype(np.uint8)
ease = lambda u: 0 if u <= 0 else 1 if u >= 1 else 1 - (1 - u) ** 3
back = lambda u: 0 if u <= 0 else 1 if u >= 1 else 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2
def lightmap():
    y, x = np.mgrid[0:H // 4, 0:W // 4].astype(np.float32) * 4; o = []
    for cx, lean in ((210, .16), (870, -.2)):
        mid = cx + (y - 460) * lean; half = 60 + (y - 460) * .52; e = np.clip((half - np.abs(x - mid)) / 60, 0, 1) * (y > 455); o.append(cv2.resize(cv2.GaussianBlur(e, (0, 0), 5), (W, H)))
    return o
class Film:
    def __enter__(s): s.h = Shot().__enter__(); s.L = layers(s.h); s.lm = lightmap(); s.set = s.L['set'][..., :3].copy(); s.dark = (s.set * .13 + np.array([42, 20, 8]) * .8).clip(0, 255).astype(np.uint8); return s
    def __exit__(s, *a): s.h.__exit__()
    def frame(s, t):
        L = s.L; N = lambda k: T0[k]; on1, on2 = ease((t - N('l1')) / .09), ease((t - N('l2')) / .09); full = ease((t - N('clap')) / .5)
        if t >= N('card'):
            u = ease((t - N('card')) / .35); im = L['card'][..., :3].copy()
            if u < 1: prev = s.frame(N('card') - .001); k = int(H * (1 - u)); im = np.vstack([prev[H - k:], im[:H - k]]) if k else im; return im[:H]
            return im
        stage = s.set.copy(); over(stage, L['tally']); 
        if t >= N('tally'): over(stage, L['tally2'], 0, 0, min(1, (t - N('tally')) / .12))
        look = L['who']; over(stage, look, 0, 0)
        dk = (stage.astype(np.float32) * .13 + np.array([42, 20, 8], np.float32) * .8)
        fl = lambda t0, t: 1 if t > t0 + .32 else (0.25 if (int((t - t0) * 30) % 4) in (1, 2) else 1) if t >= t0 else 0
        m = np.maximum(s.lm[0] * fl(N('l1'), t), s.lm[1] * fl(N('l2'), t)); m = np.maximum(m * .9, full)[..., None]; im = np.clip(dk * (1 - m) + stage * m, 0, 255).astype(np.uint8)
        im[:330] = (51, 21, 11); over(im, L['lamps'], 0, 0, .35 + .65 * max(on1, full))
        c = ease((t - N('cam')) / .55); over(im, L['op'], int(1120 - c * 330), 800); over(im, L['cam'], int(1120 - c * 520), 800)
        if N('mic') < t < N('cut') + .6: u = ease((t - N('mic')) / .7) * (1 - ease((t - N('cut')) / .4)); bob = int(5 * math.sin(t * 2.1)); over(im, L['mic'], 210, int(-220 + u * 640) + bob)
        if t > N('clap') - .75 and t < N('gone') + .3:
            u = back((t - N('clap') + .75) / .35); g = ease((t - N('gone')) / .3); y = int(1400 - u * 760 + g * 800); over(im, L['clapb'], 180, y); a = 24 * (1 - ease((t - N('clap') + .09) / .09)) if t < N('clap') + .02 else 0
            M = cv2.getRotationMatrix2D((46, 236), a, 1); pad = np.zeros((300, 800, 4), np.uint8); pad[200:272, 0:720] = L['clapt']; q = cv2.warpAffine(pad, M, (800, 300), flags=cv2.INTER_LINEAR); over(im, q, 180, y + 38 - 200)
        if t < N('cut'):
            top = np.linspace(.0, 0, 1)
            for k, at in (('w1', N('l1')), ('w2', N('cam')), ('w3', N('clap'))):
                if t >= at:
                    over(im, L[k], 0, int(18 * (1 - ease((t - at) / .16))), ease((t - at) / .1))
        else: over(im, L['cut'], 0, int(18 * (1 - ease((t - N('cut')) / .16))), ease((t - N('cut')) / .1))
        return im
def sound(out):
    import soundfile as sf, scipy.signal as sg
    SR = 48000; n = int(DUR * SR); y = np.zeros(n, np.float32); q = np.random.default_rng(4); bp = lambda x, a, b: sg.lfilter(*sg.butter(2, [a, b], 'band', fs=SR), x)
    def put(t, x, g=1.): k = int(t * SR); m = min(len(x), n - k); y[k:k + m] += x[:m] * g
    ts = lambda d: np.arange(int(d * SR)) / SR
    clunk = lambda: (lambda t: np.sin(6.2832 * 92 * t) * np.exp(-t / .07) + bp(q.normal(0, 1, len(t)), 500, 3000) * np.exp(-t / .012) * 2.2)(ts(.4))
    for k in ('l1', 'l2'): put(T0[k], clunk(), .55); t = ts(DUR - T0[k]); put(T0[k], (np.sin(6.2832 * 120 * t) + .5 * np.sin(6.2832 * 240.7 * t) + .25 * np.sin(6.2832 * 360 * t)) * np.minimum(1, t / .3) * np.where(t > T0['cut'] - T0[k] + 3.2, np.exp(-(t - (T0['cut'] - T0[k] + 3.2)) / .05), 1), .012)
    t = ts(.6); put(T0['cam'] - .02, bp(q.normal(0, 1, len(t)), 180, 900) * np.sin(np.pi * t / .6) ** 2, .28); put(T0['cam'] + .5, clunk(), .22)
    t = ts(T0['cut'] - T0['cam'] - .6); put(T0['cam'] + .6, bp(q.normal(0, 1, len(t)), 1500, 4200) * (.35 + .65 * (np.sin(6.2832 * 23.97 * t) > .75)), .035)       # the camera running
    t = ts(.5); put(T0['clap'], bp(q.normal(0, 1, len(t)), 900, 7000) * np.exp(-t / .011) * 3 + np.sin(6.2832 * 210 * t) * np.exp(-t / .02), .5); put(T0['clap'] + .012, bp(q.normal(0, 1, len(t)), 700, 5000) * np.exp(-t / .05), .12)
    for i in range(5): t = ts(.05); put(4.2 + i * .8, bp(q.normal(0, 1, len(t)), 2200, 5200) * np.exp(-t / .004), .16 if i % 2 else .22)                             # a clock, and nothing else
    t = ts(.45); put(T0['mic'] + .1, np.sin(6.2832 * np.cumsum(620 + 240 * np.sin(6.2832 * 3 * t)) / SR) * np.sin(np.pi * t / .45) ** 2, .035)                      # a squeak
    b = lambda f, d: (lambda t: np.sin(6.2832 * f * t) * np.exp(-t / d) + .4 * np.sin(6.2832 * f * 2.76 * t) * np.exp(-t / (d * .4)))(ts(1.6)); put(T0['cut'], b(1318, .5), .2)
    t = ts(.22); put(T0['tally'], bp(q.normal(0, 1, len(t)), 1800, 6500) * np.sin(np.pi * t / .22) ** .6, .22)                                                      # the marker
    for i in range(5): put(T0['card'] + .22 + i * .19, clunk(), .3 - .02 * i)                                                                                         # five chairs
    for i, (f, at) in enumerate(((523.25, 1.35), (659.25, 1.5), (783.99, 1.65), (1046.5, 1.95))): put(T0['card'] + at, b(f, .7), .13)
    y = np.tanh(y * 1.25) * .9; y *= np.minimum(1, (DUR - np.arange(n) / SR) / .5); sf.write(out, np.stack([y, y], 1), SR); print(out, float(np.abs(y).max()))
if __name__ == '__main__':
    if sys.argv[1] == 'sound': sound(sys.argv[2])
    else:
        with Film() as f:
            if sys.argv[1] == 'frames':
                for t in sys.argv[2:]: cv2.imwrite(f'/tmp/wk/action/f{t}.png', f.frame(float(t)))
            else:
                p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-crf', '19', '-preset', 'fast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', sys.argv[2]], stdin=subprocess.PIPE)
                for i in range(int(DUR * FPS)): p.stdin.write(cv2.cvtColor(f.frame(i / FPS), cv2.COLOR_BGR2RGB).tobytes())
                p.stdin.close(); print(p.wait(), sys.argv[2])
