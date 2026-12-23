"""films somebody else's page for the channel, one turn of the handle at a time.   python3 film_page.py page.html out.mp4 [seconds] [check]
the page says FRAMES and frame(n). we draw every picture ourselves, so it can take as long as it likes and never drops one."""
import sys, os, subprocess, base64, time, pathlib
from playwright.sync_api import sync_playwright
src, out = pathlib.Path(sys.argv[1]).resolve(), sys.argv[2]; check = 'check' in sys.argv; secs = next((float(a) for a in sys.argv[3:] if a.replace('.', '').isdigit()), None)
SET = ['-vf', 'scale=1280:720:out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-profile:v', 'high', '-level', '4.0', '-preset', 'veryfast', '-crf', '20', '-maxrate', '4M', '-bufsize', '8M', '-bf', '0', '-g', '90', '-keyint_min', '90', '-sc_threshold', '0', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709']
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars']); c = b.new_context(viewport={'width': 1280, 'height': 720}, device_scale_factor=1, offline=True); g = c.new_page(); er = []
    g.on('pageerror', lambda e: er.append(str(e))); g.on('request', lambda r: er.append('asked the network for ' + r.url[:90]) if r.url.startswith('http') else None)
    g.goto(src.as_uri() + '#film'); g.evaluate('Promise.all([document.fonts.ready, window.ready])'); n = int(secs * 30) if secs else g.evaluate('window.FRAMES'); one = g.evaluate("document.querySelectorAll('canvas').length === 1 && document.querySelector('canvas').width === 1280 && document.body.children.length <= 2")
    def shot(i):
        g.evaluate('n => window.frame(n)', i % g_frames)
        return base64.b64decode(g.evaluate("document.querySelector('canvas').toDataURL('image/jpeg', .94)").split(',')[1]) if one else g.screenshot(type='jpeg', quality=94)
    g_frames = g.evaluate('window.FRAMES'); t = time.time()
    if check:
        for k in range(12): open(f'{out}.{k:02d}.jpg', 'wb').write(shot(k * g_frames // 12))
        a, z = shot(0), shot(0); print('frames', g_frames, 'same twice', a == z, 'seconds a frame', round((time.time() - t) / 14, 3), 'errors', er[:5], 'cues', g.evaluate('window.CUES || []'))
    else:
        f = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', '30', '-i', '-', *SET, out], stdin=subprocess.PIPE)
        for i in range(n): f.stdin.write(shot(i))
        f.stdin.close(); assert f.wait() == 0; print('filmed', n, 'frames in', round(time.time() - t, 1), 's', os.path.getsize(out), 'errors', er[:5])
    b.close()
