"""the special's page, filmed: paste, cook, ding.   python3 spfilm.py en|zh out.mp4"""
import sys, subprocess, json
from playwright.sync_api import sync_playwright
L, out = sys.argv[1], sys.argv[2]; W, H = 1280, 896; FPS = 30
AD = 'YourAddressGoesHere' + 'x' * 24
tl = []                                                                # (seconds of film, what)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--force-color-profile=srgb'])
    g = b.new_page(viewport={'width': W, 'height': H}, timezone_id='America/Los_Angeles')
    now = ((2135650866619433329 >> 22) + 1288834974657)
    g.clock.install(time=now / 1000)
    real = json.load(open('/tmp/office_sigs.json'))['result']            # the office's own deliveries, off the chain
    def ans(r):
        if 'localhost' in r.request.url: return r.continue_()
        mine = '4MwBgQYUL6sc1ke9' in (r.request.post_data or '')
        r.fulfill(status=200, content_type='application/json', headers={'access-control-allow-origin': '*'}, body=json.dumps({'jsonrpc': '2.0', 'id': 1, 'result': real if mine else [], 'messages': []}))
    g.route('**/*', ans)
    g.goto(f'http://localhost:8790/special/?lang={L}'); g.clock.run_for(600); g.evaluate('document.fonts.ready'); g.wait_for_timeout(500)
    ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', str(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-crf', '20', '-preset', 'medium', '-pix_fmt', 'yuv420p', '/tmp/spv.mp4'], stdin=subprocess.PIPE)
    g.evaluate("""() => { window.AN = new WeakMap(); window.STEP = T => { for (const a of document.getAnimations()) { if (!AN.has(a)) AN.set(a, T); a.pause(); a.currentTime = T - AN.get(a); } } }""")
    N = int(12.6 * FPS); vt = 0; cook = int(3.0 * FPS); done = int(8.6 * FPS); elapsed = 0
    for f in range(N):
        t = f / FPS
        if f == int(1.1 * FPS): g.evaluate(f"() => {{ const i = document.getElementById('a'); i.focus(); i.value = '{AD}'; i.dispatchEvent(new Event('input')) }}")
        if f == int(2.5 * FPS): g.evaluate("() => { const e = document.getElementById('go'); e.style.transform = 'translateY(3px)'; e.style.background = '#ffd584' }")
        if f == int(2.75 * FPS): g.evaluate("() => { const e = document.getElementById('go'); e.style.transform = ''; e.style.background = '' }")
        if f == cook: g.evaluate(f"() => {{ who = '{AD}'; start() }}")
        if f == done: g.evaluate("() => { sig = '66RVF2Dhtbk3GVfJR4y6CzevDcHPVhyr3hzh1oVXpKmvNZ7PzbAwKzeYiRUdUPP95Mb3Q8JVZU89T1eijkFU2GMH'; at = Math.floor(now()/1e3); show() }")
        if cook <= f < done:                                                # one real second, then faster and faster, down to 1:12 (how long david's took)
            u = (f - cook) / (done - cook); want = 1000 * (u * 5.6 if u < .18 else 1.0 + (228 - 1.0) * ((u - .18) / .82) ** 1.6); d = max(1, int(want - elapsed)); elapsed += d
            g.evaluate(f"() => {{ window.SHIFT = (window.SHIFT||0) + {max(0, d - 33)} }}"); g.clock.run_for(33)
        else: g.clock.run_for(33)
        g.evaluate('() => { show() }'); g.evaluate(f'() => STEP({t * 1000:.1f})')
        ff.stdin.write(g.screenshot(type='jpeg', quality=92))
    ff.stdin.close(); ff.wait(); b.close()
# the sound: two beeps, a hum, a ding
import numpy as np, wave
SR = 48000; n = int(12.6 * SR); a = np.zeros(n); tt = np.arange(n) / SR
def tone(f, t0, d, v, sq=False):
    i = int(t0 * SR); k = np.arange(int(d * SR)) / SR; w = np.sin(2 * np.pi * f * k); w = np.sign(w) * .6 if sq else w; e = np.minimum(k / .004, 1) * np.exp(-k * (6.9 / d)); m = min(len(k), n - i); a[i:i + m] += (w * e * v)[:m]
for q in (0, .13): tone(1046, 3.0 + q, .12, .16, True)
hum = (np.sin(2 * np.pi * 60 * tt) * .5 + np.sin(2 * np.pi * 120 * tt) * .35 + np.sin(2 * np.pi * 180 * tt) * .12) * .11; rs = np.random.RandomState(3).randn(n); rs = np.convolve(rs, np.ones(40) / 40, 'same') * .05
env = np.clip((tt - 3.25) / .25, 0, 1) * np.clip((8.6 - tt) / .06, 0, 1); a += (hum + rs) * env
for f, v in ((2093, .30), (4186, .11), (5274, .06)): tone(f, 8.6, 1.9, v)
for f, v in ((2093, .24), (4186, .09)): tone(f, 9.05, 2.3, v)
a = np.clip(a, -1, 1); w = wave.open('/tmp/spa.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((a * 32000).astype('<i2').tobytes()); w.close()
subprocess.check_call(['ffmpeg', '-y', '-loglevel', 'error', '-i', '/tmp/spv.mp4', '-i', '/tmp/spa.wav', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k', '-shortest', '-movflags', '+faststart', out])
