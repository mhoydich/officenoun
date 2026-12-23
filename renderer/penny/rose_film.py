"""fifty wallets, one at a time, and every line they make.   python3 rose_film.py stills | film"""
import sys, os, math, subprocess, wave, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
W, H, FPS = 1080, 1350, 30; J7, PX = '/home/claude/pc-two/public/printer/type/jost-700.ttf', '/home/claude/pc-two/public/printer/type/plex-mono-600.ttf'
hx = lambda s: (int(s[5:7], 16), int(s[3:5], 16), int(s[1:3], 16)); NIGHT, PALE, FINE, C3, C4 = map(hx, ('#0b1533', '#f7f3e8', '#cfc7b2', '#dd8a50', '#f3b483'))
N = 50; CX, CY, R = 540, 700, 432; S = 2
def when():
    f, out = 24, []
    for i in range(N): out.append(int(round(f))); f += max(2.6, 22 * .86 ** i)
    return out
AT = when(); DONE = AT[-1] + 14; TOTAL = DONE + 112
P = [(CX + R * math.sin(2 * math.pi * i / N), CY - R * math.cos(2 * math.pi * i / N)) for i in range(N)]
# the order they come in: always as far as possible from everybody already there
def order():
    o = [0]
    while len(o) < N: o.append(max((i for i in range(N) if i not in o), key=lambda i: (min(min((i - j) % N, (j - i) % N) for j in o), -i)))
    return o
O = order(); F = {}
def font(p, z): return F.setdefault((p, z), ImageFont.truetype(p, z))
def text(im, s, x, y, z, c, p=J7, a='l', ls=-.045):
    f = font(p, z); pil = Image.fromarray(im); d = ImageDraw.Draw(pil); w = sum(f.getlength(k) + ls * z for k in s) - ls * z; px = x - w if a == 'r' else x - w / 2 if a == 'm' else x
    for i, k in enumerate(s): d.text((px, y), k, font=f, fill=c, anchor='ls'); px += (f.getlength(s[i:i + 2]) - f.getlength(s[i + 1]) if i + 1 < len(s) else 0) + ls * z
    im[:] = np.array(pil)
ink = np.zeros((H * S, W * S), np.float32); drawn = 0; big = lambda p: (int(p[0] * S * 16), int(p[1] * S * 16))
def frame(f):
    global drawn
    im = np.empty((H, W, 3), np.uint8); im[:] = NIGHT; n = sum(1 for a in AT if a <= f)
    while drawn < n - 1 and AT[drawn + 1] + 9 <= f or (drawn < n and drawn == 0): 
        lay = np.zeros((H * S, W * S), np.uint8)
        for j in range(drawn): lay[:] = 0; cv2.line(lay, big(P[O[drawn]]), big(P[O[j]]), 255, 2, cv2.LINE_AA, 4); np.maximum(ink, 0, out=ink); ink[:] = ink + lay.astype(np.float32) * .0021 * (1 - np.minimum(1, ink) * .55)
        drawn += 1
    a = cv2.resize(ink, (W, H), interpolation=cv2.INTER_AREA)[..., None]; a = np.clip(a * (1.9 - 1.18 * min(1, max(0, n - 8) / 42)), 0, .9); im = (im * (1 - a) + np.array(C3, np.float32) * a).astype(np.uint8)
    for k in range(drawn, n):                                                          # the newest one's lines, still being drawn
        t = min(1., (f - AT[k] + 1) / 9); t = t * t * (3 - 2 * t); p = P[O[k]]
        for j in range(k): q = P[O[j]]; cv2.line(im, (int(p[0] * 16), int(p[1] * 16)), (int((p[0] + (q[0] - p[0]) * t) * 16), int((p[1] + (q[1] - p[1]) * t) * 16)), C4, 2 if n < 14 else 1, cv2.LINE_AA, 4)
    for i in range(N):
        if i < n: d = f - AT[i]; r = 10 + (9 * math.exp(-d / 3)); cv2.circle(im, (int(P[O[i]][0] * 16), int(P[O[i]][1] * 16)), int(r * 16), PALE, -1, cv2.LINE_AA, 4)
        else: cv2.circle(im, (int(P[O[i]][0] * 16), int(P[O[i]][1] * 16)), 3 * 16, (92, 62, 48), -1, cv2.LINE_AA, 4)
    w = ('one wallet.' if n == 1 else f'{n} wallets.') if n else 'nobody yet.'; l = n * (n - 1) // 2
    text(im, w, 52, 158, 124, PALE); text(im, 'no lines yet.' if l < 1 else 'one line.' if l == 1 else f'{l:,} lines.', 52, 1296, 124, C4)
    if f > DONE + 24: text(im, "that's page one.", 1032, 1292, 34, FINE, PX, 'r', -.02)
    return im
def sound():
    SR = 48000; o = np.zeros((int((TOTAL / FPS + .5) * SR), 2)); sc = [0, 2, 4, 7, 9]; hz = lambda k: 440 * 2 ** ((k - 69) / 12)
    def tone(k, d, v): t = np.arange(int(d * SR)) / SR; f = hz(k); return v * (np.sin(2 * np.pi * f * t) * np.exp(-t * 3.4) + .32 * np.sin(2 * np.pi * f * 2 * t) * np.exp(-t * 6) + .10 * np.sin(2 * np.pi * f * 4.01 * t) * np.exp(-t * 13)) * np.minimum(1, t * 260)
    for i, f in enumerate(AT): k = 48 + sc[(i * 2) % 5] + 12 * min(3, (i * 2) // 5 % 4); x = tone(k, 1.9, .34 if i < 10 else .20); s = int(f / FPS * SR); pn = math.sin(2 * math.pi * O[i] / N) * .6; o[s:s + len(x), 0] += x * (1 - max(0, pn)); o[s:s + len(x), 1] += x * (1 + min(0, pn))
    s = int(DONE / FPS * SR)
    for k, v in ((36, .5), (48, .36), (55, .30), (60, .26), (64, .24), (67, .2), (74, .15)): t = np.arange(int(3.8 * SR)) / SR; x = v * (np.sin(2 * np.pi * hz(k) * t) + .3 * np.sin(4 * np.pi * hz(k) * t + .3)) * np.exp(-t * .85) * np.minimum(1, t * 26); e = min(len(x), len(o) - s); o[s:s + e] += x[:e, None]
    o = o[:int(TOTAL / FPS * SR)]; d = int(.23 * SR); r = np.zeros_like(o); r[d:] += .22 * o[:-d, ::-1]; r[2 * d:] += .10 * o[:-2 * d]; o = np.tanh((o + r) * .9); o[-int(.7 * SR):] *= np.linspace(1, 0, int(.7 * SR))[:, None]; o *= .85 / np.abs(o).max()
    w = wave.open('/tmp/ser/rose.wav', 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((o * 32767).astype('<i2').tobytes()); w.close()
if __name__ == '__main__':
    print('frames', TOTAL, 'last in', AT[-1], TOTAL / FPS)
    if sys.argv[1] == 'stills':
        fs = [10, AT[1] + 12, AT[4] + 12, AT[11] + 12, AT[24] + 12, TOTAL - 5]; t = np.zeros((600 * 2, 480 * 3, 3), np.uint8); q = {}
        for f in range(TOTAL):
            if f in fs or f == max(fs): q[f] = frame(f)
            elif any(a + 9 == f for a in AT): frame(f)
        for i, f in enumerate(fs): t[(i // 3) * 600:(i // 3) * 600 + 600, (i % 3) * 480:(i % 3) * 480 + 480] = cv2.resize(q[f], (480, 600), interpolation=cv2.INTER_AREA)
        cv2.imwrite('/tmp/ser/rose_st.png', t)
    else:
        sound(); p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', '30', '-i', '-', '-i', '/tmp/ser/rose.wav', '-c:v', 'libx264', '-preset', 'medium', '-crf', '22', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-shortest', '/tmp/ser/r.tmp.mp4'], stdin=subprocess.PIPE)
        for f in range(TOTAL): p.stdin.write(frame(f).tobytes())
        p.stdin.close(); p.wait() == 0 and os.replace('/tmp/ser/r.tmp.mp4', '/tmp/ser/fifty-wallets.mp4'); print(os.path.getsize('/tmp/ser/fifty-wallets.mp4') / 1e6)
