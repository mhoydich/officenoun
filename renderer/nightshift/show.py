"""the night shift: six minutes along the row of desks that have somebody. the real page, with its clock held.
python3 show.py stills 1,12,40   |   python3 show.py film [OUT.mp4]        the music is sound.py, air.py puts it on the channel"""
import asyncio, sys, math, subprocess, json, urllib.request, os
from playwright.async_api import async_playwright
CLOCK = '''(()=>{let T=0,q=[],id=0;performance.now=()=>T;window.requestAnimationFrame=f=>(q.push(f),++id);window.cancelAnimationFrame=()=>{};window.__step=ms=>{T+=ms;const r=q;q=[];r.forEach(f=>f(T))}})()'''
W, H, FPS, END = 1280, 720, 30, 360; CW, CH = 300, 210; D = '/tmp/wk/nightshift/'; Z, ROWY, START = 1.16, 332, 14.0
SITE = os.environ.get('DESKS', 'http://localhost:8793/desks/'); LAST = max(map(int, json.load(open('/tmp/fauc/public/desks/kept.json'))['kept'])); STOP = START + LAST
at = lambda n: START + n   # when desk n is in the middle of the picture
CAPS = [(.35, 6.9, 'the night shift.', 'everybody who has a desk so far.', 1), (8.2, 10.4, 'a million desks on this floor.', '', 0), (12.0, 17.5, 'the front desk.', '', 0)] + [(at(n) - .5, at(n) - .5 + d, s, '', 0) for n, d, s in (
    (6, 7, 'they all got here this week.'), (20, 7, 'everybody brought something.'), (34, 6, 'desk 35 is fine.'), (49, 6, 'fifty. hello, fifty.'), (64, 8, 'each one has their own lamp. we’ve seen the bill.'), (82, 7, 'it’s quiet. that’s the best part of nights.'), (99, 7, 'a hundred. somebody should get a cake.'), (113, 7, 'and somebody’s just sat down in the row behind.'), (130, 8, 'you don’t have to do anything at your desk. nobody does.'), (149, 7, 'spelled the way they spell it.'), (166, 8, 'if you had a holiday special, you’re on this row.'), (183, 7, 'the lamp stays on after you go.'), (199, 7, 'two hundred. we’ll need another microwave.'), (216, 7, 'nobody’s in charge of the plants.'), (233, 7, 'this is the whole meeting. you’re doing great.'), (251, 7, 'somebody’s left the radio on.'), (268, 7, 'wave when you see yourself.'), (284, 7, 'nearly at the end of the row.'), (299, 7, 'three hundred.'), (314, 7, 'and after this one it’s dark.'))] + [
    (STOP + 4.6, STOP + 8.2, 'the rest are free.', '', 0), (STOP + 10.6, END - .6, 'find yours.', 'officenoun.xyz/desks', 1)]
ease = lambda k: (lambda k: k * k * k * (k * (k * 6 - 15) + 10))(max(0, min(1, k))); lerp = lambda a, b, k: a + (b - a) * k; spot = lambda n: ((n % 1000 + .5) * CW, (n // 1000 % 1000 + .5) * CH)
def real(q):
    try: return json.load(urllib.request.urlopen(urllib.request.Request('https://pointcast.xyz/api/desks' + q, headers={'User-Agent': 'nightshift'}), timeout=30))
    except Exception: return json.load(open(D + ('floor0.json' if q else 'all.json')))
async def main():
    ALL, F0 = real(''), real('?floor=0'); json.dump(ALL, open(D + 'all.json', 'w')); json.dump(F0, open(D + 'floor0.json', 'w'))
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome'); c = await b.new_context(viewport={'width': W, 'height': H}); g = await c.new_page(); await c.add_init_script(CLOCK)
        js = open('/tmp/fauc/public/desks/desks.js').read(); a = 'line: t("had", n), thing: 10'; assert js.count(a) == 1; js = js.replace(a, 'line: "", thing: (n * 7 + (n >> 3)) % 24, in: 1')   # up close they'd all have the same lunch
        async def code(r): await r.fulfill(body=js, content_type='application/javascript')
        async def api(r): u = r.request.url; await r.fulfill(json=F0 if 'floor=0' in u else {'ok': True, 'desks': [], 'desk': None} if '?' in u else ALL)
        await g.route('**/desks/desks.js', code); await g.route('https://pointcast.xyz/api/desks**', api); await g.goto(SITE); await g.wait_for_timeout(900)
        await g.add_style_tag(content='''header,nav,#hello,#panel,#toast{visibility:hidden!important}#cap{position:fixed;left:52px;right:52px;color:#ffeecb;font:700 62px/.98 Jost;letter-spacing:-.035em;pointer-events:none;text-wrap:balance}#cap.huge{font-size:104px;line-height:.92;right:640px}#cap small{display:block;font-size:34px;line-height:1.18;letter-spacing:-.01em;color:#ffb81f;margin-top:22px}#shade{position:fixed;inset:0 0 auto 0;height:300px;background:linear-gradient(rgba(11,21,51,.95),rgba(11,21,51,.85) 50%,rgba(11,21,51,0));pointer-events:none;opacity:0}#at,#no{position:fixed;bottom:30px;font:700 27px/1 Jost;letter-spacing:-.01em;pointer-events:none;color:#ffeecb}#at{right:52px}#no{left:52px}''')
        await g.evaluate('''()=>{for(const id of ['shade','cap','at','no']){const d=document.createElement('div');d.id=id;document.body.append(d)}document.getElementById('at').textContent='@officenoun';window.__cap=(h,s,big,o,dy,sh,no)=>{const c=document.getElementById('cap'),k=h+'|'+s;if(c.dataset.k!==k){c.textContent=h;if(s){const e=document.createElement('small');e.textContent=s;c.append(e)}c.className=big?'huge':'';c.dataset.k=k}c.style.top=(big?150:44)+'px';c.style.opacity=o;c.style.transform='translateY('+dy+'px)';document.getElementById('shade').style.opacity=sh;document.getElementById('no').textContent=no;desks.draw();__step(1000/30)}}''')
        await g.evaluate('document.fonts.load("700 40px Jost")'); film = sys.argv[1] == 'film'; out = (sys.argv[2:] or [D + 'v.mp4'])[0]; want = [] if film else [round(float(x) * FPS) for x in sys.argv[2].split(',')]; ff = None
        if film: ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', str(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22', '-maxrate', '2600k', '-bufsize', '5200k', '-g', '180', '-keyint_min', '180', '-sc_threshold', '0', '-bf', '2', '-pix_fmt', 'yuv420p', out + '.tmp.mp4'], stdin=subprocess.PIPE)
        whole = min(W * .9 / (1000 * CW), (H - 190) / (1000 * CH)) * .82; mid = (500 * CW, 500 * CH - 62 / whole, whole); done = set()
        async def once(k, js, wait=80):
            if k not in done: done.add(k); await g.evaluate(js); await g.wait_for_timeout(wait)
        look = lambda n: ((n + .5) * CW, .5 * CH - (ROWY - H / 2) / Z, Z)
        def go(c0, c1, k):   # from one view to another along a calm line, by the point that ends up in the middle
            e = ease(k); z = math.exp(lerp(math.log(c0[2]), math.log(c1[2]), e)); P = c1 if c1[2] > c0[2] else c0; s0 = [(P[i] - c0[i]) * c0[2] for i in (0, 1)]; s1 = [(P[i] - c1[i]) * c1[2] for i in (0, 1)]; return (P[0] - lerp(s0[0], s1[0], e) / z, P[1] - lerp(s0[1], s1[1], e) / z, z)
        for f in range(END * FPS):
            t = f / FPS; cam = None; no = ''
            if not film and f > max(want): break
            if t >= 7.0: await once('in', 'desks.inside(0)')
            if t >= STOP + 8.6: await once('out', 'desks.outside()')
            if 7.0 <= t < STOP + 8.6:
                if t < 9.0: cam = mid
                elif t < 13.0: cam = go(mid, look(0), (t - 9.0) / 3.4)
                elif t < STOP + 4.0: u = max(0, t - START); q = STOP + 1.6 - START; n = u if u < 1e9 else 0; n = min(u, LAST) if u <= LAST else LAST + 1.4 * ease((u - LAST) / 2.6); n = n if u > .8 else .5 * u * u / .8 * 1.0 if u < .8 else n; cam = look(n); no = f'desk {int(n + .5):,} of 1,000,000,000' if n + .5 >= 1 else ''
                else: cam = go(look(LAST + 1.4), mid, (t - STOP - 4.0) / 3.2)
            if cam: await g.evaluate(f'desks.cam.x={cam[0]};desks.cam.y={cam[1]};desks.cam.z={cam[2]}')
            o = dy = big = 0; h = s = ''
            for a_, z_, h_, s_, b_ in CAPS:
                if a_ <= t < z_: h, s, big = h_, s_, b_; o = min(ease((t - a_) / .4), ease((z_ - t) / .35)); dy = 14 * (1 - ease((t - a_) / .45))
            await g.evaluate('(a)=>__cap(...a)', [h, s, big, o, dy, 0, no])
            if film:
                ff.stdin.write(await g.screenshot(type='jpeg', quality=92))
                if f % 1800 == 0: print(f'{t:.0f}s', flush=True)
            elif f in want: await g.screenshot(path=f'/tmp/wk/shots/ns-{want.index(f)}.jpg', type='jpeg', quality=84)
        if ff: ff.stdin.close(); assert ff.wait() == 0; os.replace(out + '.tmp.mp4', out); print('done', out)
        await b.close()
if __name__ == '__main__': asyncio.run(main())
