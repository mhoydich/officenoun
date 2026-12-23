"""from the top.   python3 film.py stills | film"""
import sys, os, json, subprocess, numpy as np, cv2
sys.path[:0] = ['/tmp/live/renderer']; os.chdir('/tmp/live/renderer')
import folk
from PIL import Image, ImageDraw, ImageFont
from badge import noun, shoot
W, H, FPS = 1080, 1350, 30; J7, J5 = '/home/claude/pc-two/public/printer/type/jost-700.ttf', '/home/claude/pc-two/public/printer/type/jost-500.ttf'
hx = lambda s: (int(s[5:7], 16), int(s[3:5], 16), int(s[1:3], 16)); INK, CREAM, SUN, CORAL, MINT, SKY, PINK, DEEP, BLUE = map(hx, ('#13204d', '#ffeecb', '#ffb81f', '#ff5f3f', '#79d3bd', '#8fb4ff', '#ff9fb0', '#0b1533', '#33488f'))
D = json.load(open('/tmp/band/ev.json')); TOTAL, END = D['total'], D['end']
PART = {k: {p['filename']: p for p in folk.IMGS[k]} for k in ('bodies', 'accessories', 'heads', 'glasses')}
def sprite(head, body, acc, gl, z):
    ps = [PART['bodies']['body-' + body], PART['heads']['head-' + head], PART['glasses']['glasses-' + gl]]
    if acc: ps.insert(1, PART['accessories']['accessory-' + acc])
    g = folk.grid(ps); a = np.zeros((32, 32, 4), np.uint8)
    for y in range(32):
        for x in range(32):
            if g[y][x]: a[y, x] = [int(g[y][x][i:i + 2], 16) for i in (4, 2, 0)] + [255]
    return cv2.resize(a, (32 * z, 32 * z), interpolation=cv2.INTER_NEAREST)
def person(h, z):
    shoot([(f'<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" viewBox="0 0 32 32" shape-rendering="crispEdges"><rect width="32" height="32" fill="#00ff00"/>{noun(h)}</svg>', 640, 640, f'/tmp/band/{h}.png')])
    a = np.array(Image.open(f'/tmp/band/{h}.png').convert('RGB').resize((32, 32), Image.NEAREST))[:, :, ::-1]; al = np.where((a == (0, 255, 0)).all(2), 0, 255).astype(np.uint8); return cv2.resize(np.dstack([a, al]), (32 * z, 32 * z), interpolation=cv2.INTER_NEAREST)
def put(im, s, x, y):
    h, w = s.shape[:2]; y0 = max(0, y); r = im[y0:y + h, x:x + w]; m = s[y0 - y:, :, 3] > 0; r[m[:r.shape[0]]] = s[y0 - y:, :, :3][:r.shape[0]][m[:r.shape[0]]]
def text(im, s, x, y, size, col, font=J7, anchor='l', ls=-.045):
    f = ImageFont.truetype(font, size); pil = Image.fromarray(im); d = ImageDraw.Draw(pil); w = sum(f.getlength(c) + ls * size for c in s) - ls * size; px = x - w / 2 if anchor == 'm' else x - w if anchor == 'r' else x
    for i, c in enumerate(s): d.text((px, y), c, font=f, fill=col, anchor='ls'); px += (f.getlength(s[i:i + 2]) - f.getlength(s[i + 1]) if i + 1 < len(s) else 0) + ls * size
    im[:] = np.array(pil)
Z = 8; S = 32 * Z; BASE = 640; X = [20, 280, 540, 800]
WHO = [('can', 'trash can', sprite('trashcan', 'body-red'[5:], None, 'square-yellow-saturated', Z), CORAL, 'BONG'), ('stapler', 'stapler', sprite('stapler', 'teal', None, 'square-black', Z), SUN, 'ka-chunk'), ('clip', 'paper clip', sprite('paperclip', 'computerblue', None, 'square-red', Z), SKY, 'tik'), ('mug', 'mugs', sprite('mug', 'green', None, 'square-black', Z), PINK, 'tink')]
LEAD = person('fafo_lab', Z)
GX, GY, CW, RH = 262, 934, 49, 88
def base(entered, bar):
    im = np.zeros((H, W, 3), np.uint8); im[:] = MINT; im[:208] = INK; text(im, 'from the top.', 40, 156, 160, CREAM)
    cv2.ellipse(im, (W // 2, BASE + 40), (620, 400), 0, 180, 360, hx('#97e0ce'), -1, cv2.LINE_AA); im[:208] = INK; text(im, 'from the top.', 40, 156, 160, CREAM)
    im[BASE:BASE + 26] = SUN; im[BASE + 26:BASE + 200] = BLUE; im[BASE + 200:] = INK
    for r, (k, name, _, c, _) in enumerate(WHO):
        y = GY + r * RH; on = k in entered; text(im, name, 40, y + 45, 47, CREAM if on else hx('#4a61ad'), ls=-.03)
        for s in range(16): x = GX + s * CW; cv2.rectangle(im, (x, y), (x + CW - 8, y + 58), hx('#22356f') if s % 4 else hx('#2b4183'), -1)
    text(im, 'trash can and stapler by @fafo_lab', 40, 1322, 38, SUN, J5, ls=-.01); return im
HITS = {}
for f, k, s, b in D['ev']: HITS.setdefault(k, []).append((f, s, b))
def last(k, f): h = [q for q in HITS.get(k, []) if q[0] <= f]; return h[-1] if h else None
CACHE = {}
def frame(f):
    f0 = 64; bar = (f - f0) // 64 if f >= f0 else -1; entered = tuple(k for k, *_ in WHO if any(q[0] <= f for q in HITS[k])); key = entered
    if key not in CACHE: CACHE[key] = base(entered, bar)
    im = CACHE[key].copy(); step = ((f - f0) % 64) // 4 if f0 <= f < END else -1
    for r, (k, name, sp, c, word) in enumerate(WHO):
        h = last(k, f); d = f - h[0] if h else 99; hop = 24 if d < 3 else 8 if d < 4 else 0; here = bool(h) or k in ('can', 'stapler') or f >= f0 + 128 + (r - 2) * 128 - 20
        y = BASE - S - hop
        if not h: late = f0 + 128 + (r - 2) * 128; y = BASE - S + max(0, int((late - f) * 14)) if r > 1 else BASE - S
        if y < BASE:
            sub = sp[:max(0, BASE - y)]; put(im, sub, X[r], y)
        if d < 7 and f < TOTAL: text(im, word, X[r] + S // 2 + (6 if r % 2 else -6), BASE - S - 14 - d * 3, 58 if k == 'can' else 46 if k == 'stapler' else 40, INK, anchor='m', ls=-.03)
        if 0 <= bar < 6:
            gy = GY + r * RH
            for s in D['pat'][k][str(bar % 2)]:
                if any(q[1] == s and q[2] == bar for q in HITS[k]): x = GX + s * CW; cv2.rectangle(im, (x, gy), (x + CW - 8, gy + 58), c if s != step else CREAM, -1)
            if k == 'mug' and bar == 3:
                for s in (12, 14): x = GX + s * CW; cv2.rectangle(im, (x, gy), (x + CW - 8, gy + 58), c if s != step else CREAM, -1)
    if step >= 0: x = GX + step * CW; cv2.rectangle(im, (x, GY - 20), (x + CW - 8, GY - 10), CREAM, -1)
    beat = f // 16; d = f % 16; lx, ly = 56, BASE + 200 - S
    if f < END + 4: ly -= 16 if d < 3 else 5 if d < 4 else 0
    put(im, LEAD[:BASE + 200 - ly], lx, ly); up = d < 5 and f < END + 4; a, b = (lx + 196, ly + 196), (lx + 292, ly + (96 if up else 176)); cv2.line(im, a, b, INK, 11, cv2.LINE_AA); cv2.line(im, a, b, CREAM, 6, cv2.LINE_AA)
    im[BASE + 200:BASE + 204] = DEEP
    if f < f0: n = beat + 1; text(im, str(n), 540, BASE + 168, 150, CREAM, anchor='m')
    if f >= END + 24: text(im, "that's a take.", 1040, BASE + 146, 74, CREAM, anchor='r')
    return im
if __name__ == '__main__':
    if sys.argv[1] == 'stills':
        fs = [0, 18, 66, 82, 210, 340, 400, END + 1, END + 40]; t = np.zeros((450 * 3, 360 * 3, 3), np.uint8)
        for i, f in enumerate(fs): t[(i // 3) * 450:(i // 3) * 450 + 450, (i % 3) * 360:(i % 3) * 360 + 360] = cv2.resize(frame(f), (360, 450), interpolation=cv2.INTER_AREA)
        cv2.imwrite('/tmp/band/st.png', t)
    else:
        p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', '30', '-i', '-', '-i', '/tmp/band/snd.wav', '-c:v', 'libx264', '-preset', 'slow', '-crf', '21', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-shortest', '/tmp/band/band.tmp.mp4'], stdin=subprocess.PIPE)
        for f in range(TOTAL): p.stdin.write(frame(f).tobytes())
        p.stdin.close(); p.wait() == 0 and os.replace('/tmp/band/band.tmp.mp4', '/tmp/band/band.mp4'); print(os.path.getsize('/tmp/band/band.mp4') / 1e6)
