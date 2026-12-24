"""thank-you notes: the same candle, six ways, landing on a pile.   python3 film.py DIST out.mp4"""
import sys, os, subprocess, time, base64, math
import numpy as np, cv2, soundfile as sf
from scipy.signal import butter, lfilter
from playwright.sync_api import sync_playwright
DIST, OUT = sys.argv[1:3]; TMP = '/tmp/wk/tfilm'; FPS = 30; W, H = 1080, 1350; SR = 48000
NOTES = [('plain', "it's a good one."), ('honest', "i don't know what it does yet"), ('honest', "we've given it a name"), ('honest', 'nobody saw it coming'), ('warm', "i'll think of you every time it falls over"), ('warm', 'you thought about me in a shop')]
AT = [0, 1.7, 3.6, 5.2, 6.8, 8.8]; DUR = 13.6
if not os.path.exists(f'{TMP}/n5.png') or '--fresh' in sys.argv:
    srv = subprocess.Popen(['python3', '-m', 'http.server', '8812', '--bind', '127.0.0.1', '--directory', DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
    try:
        with sync_playwright() as p:
            b = p.chromium.launch(executable_path='/usr/bin/google-chrome'); g = b.new_page(viewport={'width': 600, 'height': 800}); g.goto('http://127.0.0.1:8812/thanks/'); g.wait_for_timeout(1200)
            for k, (mood, want) in enumerate(NOTES):
                u = g.evaluate('''async ([mood, want]) => { const w = await import('/thanks/words.js'), c = await import('/thanks/card.js'), cv = document.createElement('canvas'); let n; for (let t = 0; t < 12; t++) { n = w.note({ to: 'aunt jo', gift: 'a candle', from: 'june', mood, turn: t }); if (n.text.includes(want)) break; } if (!n.text.includes(want)) throw new Error('no ' + want); await c.ready(n); c.draw(cv, n, window.OfficeStaffData); return cv.toDataURL('image/png'); }''', [mood, want])
                open(f'{TMP}/n{k}.png', 'wb').write(base64.b64decode(u.split(',')[1]))
            b.close()
    finally: srv.terminate()
cards = [cv2.imread(f'{TMP}/n{k}.png') for k in range(6)]; assert all(c.shape == (H, W, 3) for c in cards)
S = .80; ANG = [-2.6, 2.2, -1.2, 3.0, -2.0, 0.0]; OFF = [(-16, 10), (20, -12), (-10, 16), (14, 8), (-18, -8), (0, -26)]
table = np.zeros((H, W, 3), np.uint8); table[:] = (0x4d, 0x20, 0x13)
def put(base, card, cx, cy, ang, s, shade=.34):
    """one card, turned, with its shadow, onto the pile"""
    M = cv2.getRotationMatrix2D((W / 2, H / 2), ang, s); M[0, 2] += cx - W / 2; M[1, 2] += cy - H / 2
    m = cv2.warpAffine(np.full((H, W), 255, np.uint8), M, (W, H), flags=cv2.INTER_LINEAR); lift = (s / S - 1) * 160 + 10
    Ms = M.copy(); Ms[1, 2] += lift; Ms[0, 2] += lift * .4; sh = cv2.resize(cv2.warpAffine(np.full((H, W), 255, np.uint8), Ms, (W, H)), (W // 4, H // 4)); sh = cv2.resize(cv2.GaussianBlur(sh, (0, 0), 3 + lift / 12), (W, H))
    base = (base.astype(np.uint16) * (255 - (sh * shade).astype(np.uint16))[..., None] // 255).astype(np.uint8)
    c = cv2.warpAffine(card, M, (W, H), flags=cv2.INTER_AREA if s < 1 else cv2.INTER_LINEAR); a = m[..., None].astype(np.uint16); return ((c.astype(np.uint16) * a + base.astype(np.uint16) * (255 - a)) // 255).astype(np.uint8)
ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-crf', '17', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', f'{TMP}/v.part.mp4'], stdin=subprocess.PIPE)
pile = put(table, cards[0], W / 2 + OFF[0][0], H / 2 + OFF[0][1], ANG[0], S); FLY = .34; done = 0; last = None
for n in range(int(DUR * FPS)):
    t = n / FPS; k = max(i for i in range(6) if t >= AT[i]); fr = None
    if k and t < AT[k] + FLY:
        while done < k - 1: done += 1
        u = (t - AT[k]) / FLY; e = 1 - (1 - u) ** 3; x = W / 2 + OFF[k][0] + (1 - e) * (980 if k % 2 else -980); y = H / 2 + OFF[k][1] + (1 - e) * 240; fr = put(pile, cards[k], x, y, ANG[k] + (1 - e) * (24 if k % 2 else -24), (S if k < 5 else .9) * (1 + .22 * (1 - e)))
    elif k > done:
        done = k; pile = put(pile, cards[k], W / 2 + OFF[k][0], H / 2 + OFF[k][1], ANG[k], S if k < 5 else .9); fr = pile
    else: fr = pile
    ff.stdin.write(fr.tobytes())
ff.stdin.close(); assert ff.wait() == 0
y = np.zeros(int(SR * (DUR + 1))); r = np.random.default_rng(27)
def add(at, x): i = int(at * SR); y[i:i + len(x)] += x
def noise(n, lo, hi, g, shape): m = int(n * SR); b, a = butter(2, [lo / (SR / 2), hi / (SR / 2)], 'band'); return lfilter(b, a, r.normal(0, 1, m)) * shape(np.linspace(0, 1, m)) * g
for k, t in enumerate(AT):
    if k: add(t, noise(FLY, 900, 5200, .16, lambda u: np.sin(np.pi * u) ** 2)); add(t + FLY - .02, noise(.09, 180, 2400, .5, lambda u: np.exp(-u * 9))); tt = np.arange(int(.2 * SR)) / SR; add(t + FLY - .015, .34 * np.sin(2 * np.pi * (120 - 20 * k / 5) * tt) * np.exp(-tt * 30))
def pluck(at, f, g): tt = np.arange(int(1.6 * SR)) / SR; add(at, g * np.minimum(1, tt / .004) * (np.sin(2 * np.pi * f * tt) * np.exp(-tt * 4.5) + .3 * np.sin(2 * np.pi * f * 3.93 * tt) * np.exp(-tt * 18)))
for k, f in enumerate((392, 440, 493.9, 523.3, 587.3)): pluck(AT[k] + (FLY if k else .3), f, .12)
for d, f in ((0, 523.3), (.14, 659.3), (.28, 784), (.9, 1046.5)): pluck(AT[5] + FLY + .35 + d, f, .15)
b, a = butter(1, 300 / (SR / 2)); y += lfilter(b, a, np.random.default_rng(1).normal(0, 1, len(y))) * .004; y = y[:int(DUR * SR)]; y[-int(.4 * SR):] *= np.linspace(1, 0, int(.4 * SR)); y *= .7 / np.abs(y).max(); sf.write(f'{TMP}/s.wav', np.stack([y, np.roll(y, 13)], 1).astype(np.float32), SR, subtype='PCM_16')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{TMP}/v.part.mp4', '-i', f'{TMP}/s.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', OUT], check=True); print(OUT, os.path.getsize(OUT))
