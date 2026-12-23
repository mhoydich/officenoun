"""the art hour: one artist, full screen, six minutes.
   python3 film.py check show.json [out]   one contact sheet, out/check.png
   python3 film.py film  show.json [out]   the reel, out/v.mp4
   python3 film.py make  show.json [out]   reel, music (out/loop.aac) and the 60 pieces (out/seg)
out is /tmp/arthour unless you say. file names in the json are relative to the json."""
import os, sys, io, json, math, time, html, base64, shutil, subprocess
import numpy as np, cv2
from PIL import Image, ImageCms, ImageOps
W, H, FPS, T = 1280, 720, 30, 360
N, OPEN, CLOSE, HALF = T * FPS, 8 * FPS, 12 * FPS, 7          # HALF: half a crossfade, in frames
BOX_W, BOX_H, CY, ART = 1184, 572, 316, 620                   # the piece lives in rows 30..602; words start at 620
ZOOM, DARK = .945, (20, 14, 12)                               # the whole piece drifts from ZOOM to 1
J = {w: f'/home/claude/pc-two/public/printer/type/jost-{w}.ttf' for w in (500, 700)}
ease = lambda k: k * k * (3 - 2 * k); clamp = lambda v: max(0., min(1., v))

# ---- pictures in
def srgb(im):
    icc = im.info.get('icc_profile')
    im = ImageOps.exif_transpose(im)
    if icc and im.mode in ('RGB', 'RGBA', 'CMYK'):
        try: return ImageCms.profileToProfile(im, ImageCms.ImageCmsProfile(io.BytesIO(icc)), ImageCms.createProfile('sRGB'), outputMode='RGBA' if im.mode == 'RGBA' else 'RGB').convert('RGBA')
        except Exception as e: print('colour profile ignored:', e)
    return im.convert('RGBA')
def load(path):
    """[bgra frames], [seconds each]"""
    im = Image.open(path); n = getattr(im, 'n_frames', 1); frames, dur = [], []
    for i in range(n):
        im.seek(i); d = (im.info.get('duration') or 100) / 1000
        frames.append(cv2.cvtColor(np.array(srgb(im.copy() if n > 1 else im)), cv2.COLOR_RGBA2BGRA)); dur.append(d if d >= .02 else .1)
    return frames, dur

# ---- the ground: the piece's own colour, turned right down
def ground_colour(a):
    s = cv2.resize(a, (64, 64), interpolation=cv2.INTER_AREA); px = s[s[:, :, 3] > 127][:, :3]
    if not len(px): return np.array(DARK, np.uint8)
    lab = cv2.cvtColor(px[None].astype(np.float32) / 255, cv2.COLOR_BGR2LAB)[0]
    cv2.setRNGSeed(1); _, idx, cen = cv2.kmeans(lab, min(4, len(lab)), None, (3, 20, .5), 3, cv2.KMEANS_PP_CENTERS)
    n = np.bincount(idx.ravel(), minlength=len(cen)); L, A, B = cen[np.argmax(n * (8 + np.hypot(cen[:, 1], cen[:, 2])))]
    c = math.hypot(A, B); k = min(.55, 22 / (c + 1e-6))
    edge = np.concatenate([s[0], s[-1], s[:, 0], s[:, -1]])[None, :, :3].astype(np.float32) / 255
    el = float(np.median(cv2.cvtColor(edge, cv2.COLOR_BGR2LAB)[0, :, 0])); gl = 13 if abs(el - 13) > 7 else 7
    out = cv2.cvtColor(np.float32([[[gl, A * k, B * k]]]), cv2.COLOR_LAB2BGR)[0, 0]
    return (out * 255).clip(0, 255).round().astype(np.uint8)
def stage(ground, w, h, framed=True):
    """ground with a soft shadow where a w x h picture will sit. a picture with see-through parts gets no box round it"""
    im = np.empty((H, W, 3), np.uint8); im[:] = ground; x, y = (W - w) // 2, CY - h // 2
    if not framed: return im, x, y
    m = np.zeros((H // 4, W // 4), np.uint8); cv2.rectangle(m, ((x - 4) // 4, (y + 6) // 4), ((x + w + 4) // 4, (y + h + 14) // 4), 110, -1)
    m = cv2.resize(cv2.GaussianBlur(m, (0, 0), 5), (W, H), interpolation=cv2.INTER_LINEAR)
    im = cv2.multiply(im, cv2.merge([255 - m] * 3), scale=1 / 255)
    cv2.rectangle(im, (x - 1, y - 1), (x + w, y + h), tuple(int(v) for v in cv2.addWeighted(ground.reshape(1, 1, 3), .86, np.full((1, 1, 3), 255, np.uint8), .14, 0)[0, 0]), 1)
    return im, x, y
def paste(im, a, x, y):
    r = im[y:y + a.shape[0], x:x + a.shape[1]]
    if a[:, :, 3].min() == 255: r[:] = a[:, :, :3]; return
    k = a[:, :, 3:].astype(np.uint16); r[:] = ((r * (255 - k) + a[:, :, :3] * k + 127) // 255).astype(np.uint8)

# ---- words, drawn once, by headless chrome in Jost (noto cjk when Jost hasn't got the letter)
class Words:
    def __init__(s):
        from playwright.sync_api import sync_playwright
        s.p = sync_playwright().start(); s.b = s.p.chromium.launch(); s.g = s.b.new_page(viewport={'width': W, 'height': H})
        s.css = ''.join(f"@font-face{{font-family:AH;font-weight:{w};src:url(data:font/ttf;base64,{base64.b64encode(open(f, 'rb').read()).decode()})}}" for w, f in J.items())
    def shot(s, body, everything):
        lang = 'ja' if any('\u3040' <= c <= '\u30ff' for c in everything) else 'ko' if any('\uac00' <= c <= '\ud7a3' for c in everything) else 'zh-CN'
        s.g.set_content(f"""<html lang="{lang}"><style>{s.css}
html,body{{margin:0;width:{W}px;height:{H}px;overflow:hidden;background:transparent;font-family:AH,'Noto Sans CJK {dict(ja='JP', ko='KR').get(lang, 'SC')}','Noto Sans CJK SC',sans-serif;font-weight:500;color:#f6efe2}}
div{{position:absolute;left:48px;width:{W - 96}px;text-align:center;white-space:nowrap;line-height:1.35}} b{{font-weight:700}} .q{{color:#c9c2b6}}</style><body>{body}</body></html>""")
        s.g.evaluate("""async()=>{await document.fonts.load('700 40px AH');await document.fonts.load('500 40px AH');await document.fonts.ready;
for(const d of document.querySelectorAll('div')){let k=1;const r=document.createRange();r.selectNodeContents(d);
while(r.getBoundingClientRect().width>d.clientWidth&&k>.3){k-=.04;d.style.zoom=1;for(const e of [d,...d.querySelectorAll('*')]){if(!e.dataset.z)e.dataset.z=parseFloat(getComputedStyle(e).fontSize);}
for(const e of [d,...d.querySelectorAll('*')])e.style.fontSize=(e.dataset.z*k)+'px';}}}""")
        return cv2.imdecode(np.frombuffer(s.g.screenshot(omit_background=True), np.uint8), cv2.IMREAD_UNCHANGED)
    def close(s): s.b.close(); s.p.stop()
q = lambda s: html.escape(str(s or ''))
def line(y, size, inner, extra=''): return f'<div style="top:{y}px;font-size:{size}px;{extra}">{inner}</div>'

# ---- one piece
class Piece:
    def __init__(s, spec, base):
        s.spec = spec; frames, s.dur = load(os.path.join(base, spec['file'])); a = frames[0]; h, w = a.shape[:2]
        s.anim = len(frames) > 1; s.pixel = bool(spec.get('pixel', max(w, h) <= 360)); s.ground = ground_colour(a)
        z = min(BOX_W / w, BOX_H / h)
        if s.pixel and z >= 1: z = math.floor(z)
        s.w, s.h = max(1, round(w * z)), max(1, round(h * z)); how = cv2.INTER_NEAREST if s.pixel and z >= 1 else cv2.INTER_AREA if z < 1 else cv2.INTER_CUBIC
        framed = a[:, :, 3].min() == 255; base_, x, y = stage(s.ground, s.w, s.h, framed); s.scenes = []
        for f in frames if s.anim else [a]:
            im = base_.copy(); paste(im, cv2.resize(f, (s.w, s.h), interpolation=how), x, y); s.scenes.append(im)
        s.ends = np.cumsum(s.dur); s.still = s.pixel or s.anim
        s.closes = not (s.still or spec.get('close') is False); s.src = a if s.closes else None; s.looks = {}
    def scene(s, t): return s.scenes[int(np.searchsorted(s.ends, t % s.ends[-1], 'right')) % len(s.scenes)] if s.anim else s.scenes[0]
    def whole(s, u, t):
        im = s.scene(t)
        if s.still: return im.copy()
        z = ZOOM * (1 / ZOOM) ** u; M = np.float32([[z, 0, W / 2 * (1 - z)], [0, z, CY * (1 - z)]])
        out = im.copy(); out[:ART] = cv2.warpAffine(im, M, (W, ART), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); return out
    def spots(s):
        """places worth a slow look: the json's own, or the busiest corners of the picture"""
        if 'look' in s.spec: l = s.spec['look']; return l if isinstance(l[0], list) else [l]
        g = cv2.resize(cv2.cvtColor(s.src, cv2.COLOR_BGRA2GRAY), (160, 160), interpolation=cv2.INTER_AREA)
        e = cv2.integral(np.abs(cv2.Laplacian(g, cv2.CV_32F))); k = 96; found = []
        cand = sorted(((e[y + k, x + k] - e[y, x + k] - e[y + k, x] + e[y, x]) * (1 - .25 * math.hypot(x - 32, y - 32) / 45), x, y) for x in range(0, 65, 8) for y in range(0, 65, 8))[::-1]
        for _, x, y in cand:
            if all(abs(x - a) + abs(y - b) >= 40 for a, b in found): found.append((x, y))
            if len(found) == 4: break
        return [[x / 160, y / 160, k / 160, k / 160] for x, y in found]
    def close(s, which, u):
        which %= len(s.spots())
        if which not in s.looks:
            H_, W_ = s.src.shape[:2]; fx, fy, fw, fh = s.spots()[which]; rw, rh = fw * W_, fh * H_
            z = min(BOX_W / rw, BOX_H / rh, 2.0); vw, vh = round(rw * z), round(rh * z)
            out = min(1.06, W_ / rw, H_ / rh); lo, hi = (1.0, out) if out >= 1.03 else (1 / 1.04, 1.0)   # tight end, loose end
            k = min(1., z / lo * 1.02); src = cv2.resize(s.src, None, fx=k, fy=k, interpolation=cv2.INTER_AREA) if k < 1 else s.src
            bg, x, y = stage(s.ground, vw, vh, src[:, :, 3].min() == 255); flat = src[:, :, :3]
            if src[:, :, 3].min() < 255: a = src[:, :, 3:].astype(np.uint16); flat = ((s.ground.astype(np.uint16) * (255 - a) + src[:, :, :3] * a + 127) // 255).astype(np.uint8)
            s.looks[which] = (bg, x, y, vw, vh, flat, k, (fx + fw / 2) * W_, (fy + fh / 2) * H_, rw, rh, lo, hi)
        bg, x, y, vw, vh, src, k, cx, cy, rw, rh, lo, hi = s.looks[which]; H_, W_ = s.src.shape[:2]
        m = hi * (lo / hi) ** u; cw, ch = rw * m, rh * m                        # slowly closer
        x0 = min(max(cx - cw / 2, 0), max(0, W_ - cw)); y0 = min(max(cy - ch / 2, 0), max(0, H_ - ch))
        a = vw / (cw * k); b = vh / (ch * k); M = np.float32([[a, 0, -x0 * k * a], [0, b, -y0 * k * b]])
        im = bg.copy(); im[y:y + vh, x:x + vw] = cv2.warpAffine(src, M, (vw, vh), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); return im

# ---- the whole reel
class Show:
    def __init__(s, path):
        d = json.load(open(path, encoding='utf-8')); base = os.path.dirname(os.path.abspath(path))
        for k in ('artist', 'link', 'pieces'): assert d.get(k), f'the json needs "{k}"'
        s.d = d; s.pieces = [Piece(p, base) for p in d['pieces']]; n = len(s.pieces)
        per = (N - OPEN - CLOSE) / FPS / n; rounds = 1 if per <= 30 else max(2, round(per / 24))
        cuts = [OPEN + round(i * (N - OPEN - CLOSE) / (n * rounds)) for i in range(n * rounds + 1)]
        s.shots = [(0, OPEN, 'open', 0, 0)]
        for r in range(rounds):
            for i, p in enumerate(s.pieces):
                k = r * n + i; s.shots.append((cuts[k], cuts[k + 1], 'close' if r % 2 and p.closes else 'whole', i, r // 2))
        s.shots.append((N - CLOSE, N, 'end', 0, 0)); s.rounds = rounds
        w = Words(); a = d['artist']; all_ = json.dumps(d, ensure_ascii=False)
        s.words = []
        for p in d['pieces']:
            two = bool(p.get('note'))
            body = line(626 if two else 645, 30, f'<b>{q(p.get("title"))}</b>' + ('<span class="q"> &nbsp;·&nbsp; </span>' if p.get('title') else '') + f'<span style="font-size:.87em">{q(a)}</span>')
            if two: body += line(673, 21, f'<span class="q">{q(p["note"])}</span>')
            o = w.shot(body, all_); rows = o[ART:]; s.words.append((rows[:, :, :3].astype(np.uint16), rows[:, :, 3:].astype(np.uint16)))
        first = s.pieces[0].ground
        opening = line(212, 30, '<span class="q">the art hour</span>') + line(262, 92, f'<b>{q(a)}</b>') + (line(400, 36, q(d.get('handle'))) if d.get('handle') else '') + line(590, 24, '<span class="q">one artist at a time.</span>')
        ending = line(150, 30, '<span class="q">you were looking at</span>') + line(202, 84, f'<b>{q(a)}</b>') + (line(326, 34, q(d.get('handle'))) if d.get('handle') else '') + line(398, 48, f'<b style="color:#ffcf66">{q(d["link"])}</b>') + line(540, 28, f'<span class="q">{q(d.get("thanks"))}</span>')
        s.cards = {}
        for k, body in (('open', opening), ('end', ending)):
            o = w.shot(body, all_); im = np.empty((H, W, 3), np.uint8); im[:] = first; paste(im, o, 0, 0); s.cards[k] = im
        w.close(); s.dark = np.empty((H, W, 3), np.uint8); s.dark[:] = DARK
    def shot(s, k, i):
        a, b, kind, p, turn = s.shots[k]
        if kind in s.cards: return s.cards[kind]
        u = clamp((i - a + HALF) / (b - a + 2 * HALF)); piece = s.pieces[p]; first = next(x[0] for x in s.shots[1:] if x[3] == p)
        im = piece.whole(u, max(0, i - first) / FPS) if kind == 'whole' else piece.close(turn, u)
        c, al = s.words[p]; r = im[ART:]; r[:] = ((r * (255 - al) + c * al + 127) // 255).astype(np.uint8)
        return im
    def frame(s, i):
        k = next(k for k, x in enumerate(s.shots) if x[0] <= i < x[1]); a, b = s.shots[k][:2]; im = s.shot(k, i)
        if k and i < a + HALF: f = ease((i - a + HALF + .5) / (2 * HALF + 1)); im = cv2.addWeighted(s.shot(k - 1, i), 1 - f, im, f, 0)
        elif k < len(s.shots) - 1 and i >= b - HALF: f = ease((i - b + HALF + .5) / (2 * HALF + 1)); im = cv2.addWeighted(im, 1 - f, s.shot(k + 1, i), f, 0)
        edge = min(i, N - 1 - i)                                  # in and out of the dark, like the other reels
        if edge < 15: f = ease(edge / 15); im = cv2.addWeighted(im, f, s.dark, 1 - f, 0)
        return im

def check(show, out):
    want = [90, OPEN - 1]
    body = show.shots[1:-1]; take = min(20, 2 * len(body))
    for j in range(take):
        a, b = body[j * len(body) // take][:2]; late = take > len(body) and (j * len(body) % take) >= take / 2
        want.append(int(a + (b - a) * (.9 if late else .12)))
    want += [N - CLOSE + 4 * FPS, N - 30]
    want = sorted(set(want))[:24]; cells = []
    for i in want:
        im = cv2.resize(show.frame(i), (427, 240), interpolation=cv2.INTER_AREA); cv2.putText(im, f'{i // FPS // 60}:{i // FPS % 60:02d}', (6, 14), 0, .4, (190, 190, 190), 1, cv2.LINE_AA); cells.append(im)
    while len(cells) % 4: cells.append(np.zeros((240, 427, 3), np.uint8))
    rows = [cv2.copyMakeBorder(np.hstack([cv2.copyMakeBorder(c, 0, 0, 0, 3, 0, value=(255, 255, 255)) for c in cells[i:i + 4]]), 0, 3, 0, 0, 0, value=(255, 255, 255)) for i in range(0, len(cells), 4)]
    cv2.imwrite(f'{out}/check.png', np.vstack(rows)); print(f'{out}/check.png', len(want), 'moments;', len(show.pieces), 'pieces,', show.rounds, 'times round')

def film(show, out):
    a = time.time()
    # the encoder settings are the news show's (news/show.py), so the reels splice
    p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', '30', '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-profile:v', 'high', '-level', '4.0', '-preset', 'veryfast', '-crf', '20', '-maxrate', '4M', '-bufsize', '8M', '-bf', '0', '-g', '90', '-keyint_min', '90', '-sc_threshold', '0', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', f'{out}/v.tmp.mp4'], stdin=subprocess.PIPE)
    for i in range(N): p.stdin.write(show.frame(i).tobytes())
    p.stdin.close(); assert p.wait() == 0; os.rename(f'{out}/v.tmp.mp4', f'{out}/v.mp4'); print(N, 'frames', round(time.time() - a, 1), 's', round(os.path.getsize(f'{out}/v.mp4') / 1e6, 1), 'MB')

def cut(out):
    shutil.rmtree(f'{out}/seg', ignore_errors=True); os.makedirs(f'{out}/seg')
    subprocess.run('ffmpeg -y -loglevel error -i v.mp4 -i loop.aac -map 0:v -map 1:a -c copy -bsf:v h264_mp4toannexb -f hls -hls_time 6 -hls_list_size 0 -hls_flags independent_segments -hls_segment_filename seg/%03d.ts seg/all.m3u8', shell=True, check=True, cwd=out)
    n = len([f for f in os.listdir(f'{out}/seg') if f.endswith('.ts')]); assert n == 60, f'{n} pieces, not 60'; print(n, 'pieces in', f'{out}/seg')

if __name__ == '__main__':
    mode, path = sys.argv[1], sys.argv[2]; out = os.path.abspath(sys.argv[3] if len(sys.argv) > 3 else '/tmp/arthour'); os.makedirs(out, exist_ok=True)
    assert mode in ('check', 'film', 'make'), __doc__
    show = Show(path)
    if mode == 'check': check(show, out)
    else:
        film(show, out)
        if mode == 'make':
            import music; music.main(f'{out}/loop.aac'); cut(out)
