"""genuary 12, 2027: infinite scroll. somebody reads the terms.   python3 agree.py /path/to/officenoun/dist out.mp4   or   … out.jpg T [T ...]
drives the real page (officenoun.xyz/agree), one frame at a time."""
import sys, subprocess, http.server, threading, os, math, functools
DIST, OUT = sys.argv[1], sys.argv[2]; AT = [float(a) for a in sys.argv[3:]]
import numpy as np, cv2, soundfile as sf
from playwright.sync_api import sync_playwright
W, H, FPS, SR, TMP = 1080, 1350, 30, 48000, '/tmp/wk/agr'; os.makedirs(TMP, exist_ok=True); F = '/tmp/wk/presents/public/lights/jost-latin-%d-normal.woff2'
STOP = [(1, 3.3), (31, 2.9), (500, 2.5), (1000, 2.6), (2001, 3.1), (5417, 3.0)]; GO = [1.1, 1.3, 1.1, 1.3, 1.7]; KEY = []; t = 0.
for i, (n, hold) in enumerate(STOP):
    KEY.append((t, n)); t += hold; KEY.append((t, n)); t += GO[i] if i < len(GO) else 0
END = t; DUR = END + 3.6
def where(t):
    for (a, m), (b, n) in zip(KEY, KEY[1:]):
        if a <= t < b: u = (t - a) / (b - a); e = u * u * u * (u * (u * 6 - 15) + 10); return m + (n - m) * e
    return KEY[-1][1]
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *a, **k): super().__init__(*a, directory=DIST, **k)
    def log_message(s, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8933), Q); threading.Thread(target=srv.serve_forever, daemon=True).start()
T = AT or [n / FPS for n in range(int(round(DUR * FPS)))]; ff = None; got = []
if not AT:
    N = int(SR * DUR); y = np.zeros(N + SR * 4); r = np.random.default_rng(12); mid = lambda m: 440 * 2 ** ((m - 69) / 12)
    def add(at, x): i = int(at * SR); y[i:i + len(x)] += x
    def tick(at, g): e = np.arange(int(.03 * SR)) / SR; add(at, g * (np.sin(2 * np.pi * 1900 * e) * .5 + r.normal(0, 1, len(e)) * .5) * np.exp(-e * 260))
    def felt(at, m, g=.2, d=2.6): e = np.arange(int(d * SR)) / SR; f = mid(m); add(at, g * np.minimum(1, e / .006) * sum(np.sin(2 * np.pi * f * h * e) * np.exp(-e * (1.5 + h * 1.6)) / h ** 1.6 for h in range(1, 6)))
    q, last, lt = 0., where(0), -1
    while q < END:
        n = where(q)
        if abs(n - last) >= 1 and q - lt > .026: tick(q, .10 + .05 * r.random()); last, lt = n, q                          # the wheel
        q += .004
    for (at, _), ch in zip(KEY[::2], ((57, 64), (55, 62), (53, 60, 69), (52, 59, 67), (50, 57, 65, 69), (48, 55, 64, 67, 72))): [felt(at + .05 + i * .11, m, .17) for i, m in enumerate(ch)]
    [felt(END + .1 + i * .14, m, .15, 3.4) for i, m in enumerate((53, 60, 64, 69))]
    y = np.tanh(y[:N] * 2.2); y[-int(.7 * SR):] *= np.linspace(1, 0, int(.7 * SR)); y *= .7 / np.abs(y).max(); sf.write(TMP + '/a.wav', np.stack([y, np.roll(y, 14)], 1).astype(np.float32), SR, subtype='PCM_16')
    ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', TMP + '/a.wav', '-c:v', 'libx264', '-crf', '19', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-shortest', TMP + '/tmp.mp4'], stdin=subprocess.PIPE)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files']); g = b.new_page(viewport={'width': W, 'height': H})
    g.goto(f'file://{TMP}/none.html') if False else None
    open(TMP + '/end.html', 'w').write(f'<meta charset="utf-8"><style>@font-face{{font-family:J;src:url(file://{F % 700});font-weight:700}}@font-face{{font-family:J;src:url(file://{F % 500});font-weight:500}}body{{margin:0}}svg{{display:block;font-family:J}}</style><svg width="{W}" height="{H}" xmlns="http://www.w3.org/2000/svg"><rect width="{W}" height="{H}" fill="#33488f"/><g font-weight="700" font-size="112" fill="#fbf8f0" letter-spacing="-3"><text x="84" y="470">the agree</text><text x="84" y="586">button’s at</text><text x="84" y="702">the bottom.</text></g><text x="84" y="860" font-size="50" font-weight="500" fill="#ffcf5c">officenoun.xyz/agree</text><text x="84" y="1266" font-size="32" font-weight="700" fill="#fbf8f0">@officenoun</text></svg>')
    g.goto(f'file://{TMP}/end.html'); g.evaluate('document.fonts.ready'); g.wait_for_timeout(120); g.screenshot(path=TMP + '/end.png'); end = cv2.cvtColor(cv2.imread(TMP + '/end.png'), cv2.COLOR_BGR2RGB)
    g.goto('http://127.0.0.1:8933/agree/?film=1&early=1'); g.wait_for_timeout(700); g.add_style_tag(content='#reader{transform:translateX(-170px) scale(2.1);transform-origin:50% 60%}#copied{display:none}')
    for t in T:
        if t >= END: im = end
        else: g.evaluate('n => window.agree.at(n)', where(t)); im = cv2.cvtColor(cv2.imdecode(np.frombuffer(g.screenshot(type='jpeg', quality=93), np.uint8), 1), cv2.COLOR_BGR2RGB)
        if AT: got.append(cv2.resize(im, (W // 2, H // 2), interpolation=cv2.INTER_AREA))
        else: ff.stdin.write(im.tobytes())
    b.close()
if AT: cv2.imwrite(OUT, cv2.cvtColor(cv2.hconcat(got), cv2.COLOR_RGB2BGR)); print([round(k[0], 2) for k in KEY], round(DUR, 2))
else: ff.stdin.close(); assert ff.wait() == 0; os.replace(TMP + '/tmp.mp4', OUT); print(OUT, round(DUR, 2), 's')
