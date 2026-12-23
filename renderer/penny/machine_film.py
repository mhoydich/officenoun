"""put a thought in, a penny comes out.   python3 machine_film.py stills | film"""
import sys, os, json, subprocess, math, base64, numpy as np, cv2
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/penny']; os.chdir('/tmp/live/renderer')
from playwright.sync_api import sync_playwright
from badge import *
from coin import penny
from kit import im as nim, mint
W, H = 1080, 1350; E = json.load(open('/tmp/pf/ev.json')); TOTAL = E['total']; FONTS = '/tmp/fauc/public/lights/'
b64 = lambda p: base64.b64encode(open(p, 'rb').read()).decode()
CSS = ''.join(f"@font-face{{font-family:Jost;font-weight:{w};src:url(data:font/woff2;base64,{b64(FONTS + f'jost-latin-{w}-normal.woff2')})}}" for w in (700, 500))
def sprites(D):
    out = {}
    with sync_playwright() as p:
        br = p.chromium.launch(); pg = br.new_page(viewport={'width': 1100, 'height': 1400})
        for k, (w, h, body) in D.items():
            pg.set_content(f'<style>{CSS}html,body{{margin:0;background:transparent}}svg{{display:block}}</style><svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{body}</svg>'); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(120)
            out[k] = cv2.imdecode(np.frombuffer(pg.screenshot(omit_background=True, clip={'x': 0, 'y': 0, 'width': w, 'height': h}), np.uint8), cv2.IMREAD_UNCHANGED)
            if out[k].shape[2] == 3: out[k] = np.dstack([out[k], np.full(out[k].shape[:2], 255, np.uint8)])
        br.close()
    return out
FL = 1130; Z = 27; MX = 690; R1 = 96
def bubble(t1, t2): return f'<path d="M8 8H392V196H262L216 256L204 196H8Z" fill="#c98408" transform="translate(9 11)"/><path d="M8 8H392V196H262L216 256L204 196H8Z" fill="#fff"/>' + T(200, 88, t1, 62, 700, INK, 'middle', sp=-2.3) + T(200, 160, t2, 62, 700, INK, 'middle', sp=-2.3)
D = {
 'top': (1080, 230, T(34, 168, 'put a thought in.', 150, 700, INK, sp=-7)), 'top2': (1080, 230, T(34, 164, 'a penny comes out.', 123, 700, INK, sp=-5.8)), 'top3': (1080, 230, T(34, 168, 'well, two.', 176, 700, INK, sp=-8.2)),
 'mach': (32 * Z, 32 * Z, nim('vending-machine', 'red', 'black', 0, 0, Z)), 'brain': (384, 384, nim('brain', 'computerblue', 'black', 0, 0, 12)), 'bub': (420, 280, bubble('what if we', 'just napped')),
 'pen': (2 * R1 + 24, 2 * R1 + 30, penny(R1 + 6, R1 + 6, R1, 'brain', year='', shadow=False)), 'pen2': (2 * R1 + 24, 2 * R1 + 30, mint(R1 + 6, R1 + 6, R1, 0, False)),
 'card': (1080, 1350, R(0, 0, 1080, 1350, MINT) + T(34, 196, 'your thoughts.', 166, 700, INK, sp=-8.2) + penny(281, 560, 240, 'brain', 'ONE CENT FROM', 'OFFICE NOUN', turn=-7) + mint(799, 560, 240, 6) + T(281, 868, 'one from us', 52, 700, INK, 'middle', sp=-1.9) + T(799, 868, 'one from the mint', 52, 700, INK, 'middle', sp=-1.9) + T(34, 1066, 'our two cents.', 166, 700, INK, sp=-8.2)),
 'dots': (190, 130, ''.join(O(35 + i * 60, 60, 22, '#fff') for i in range(3))),
 'foot': (1080, 170, R(0, 0, 1080, 170, INK) + T(34, 78, 'say it. tag two people. add a wallet.', 61, 700, SUN, sp=-2.2) + T(36, 138, '@officenoun and @nounsmoneyxyz', 44, 500, CREAM, sp=-1.1))}
SP = sprites(D)
def put(im, s, x, y, a=1.):
    h, w = s.shape[:2]; x, y = int(round(x)), int(round(y)); x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + w), min(H, y + h)
    if x1 <= x0 or y1 <= y0: return
    q = s[y0 - y:y1 - y, x0 - x:x1 - x]; m = q[:, :, 3:].astype(np.float32) * (a / 255); r = im[y0:y1, x0:x1]; r[:] = (r * (1 - m) + q[:, :, :3] * m + .5).astype(np.uint8)
def warp(s, ang=0, sx=1., sy=1., c=None):
    h, w = s.shape[:2]; c = c or (w / 2, h / 2); a = math.radians(ang); M = np.array([[math.cos(a) * sx, math.sin(a) * sy, 0], [-math.sin(a) * sx, math.cos(a) * sy, 0]], np.float32); M[:, 2] = [c[0] - M[0, 0] * c[0] - M[0, 1] * c[1], c[1] - M[1, 0] * c[0] - M[1, 1] * c[1]]
    q = s.astype(np.float32); q[:, :, :3] *= q[:, :, 3:] / 255; q = cv2.warpAffine(q, M, (w, h), flags=cv2.INTER_LINEAR); al = np.maximum(q[:, :, 3:], 1); q[:, :, :3] = np.minimum(255, q[:, :, :3] * 255 / al); return q.astype(np.uint8)
hx = lambda s: (int(s[5:7], 16), int(s[3:5], 16), int(s[1:3], 16)); ease = lambda t: t * t * (3 - 2 * t); clip = lambda t: max(0., min(1., t))
BASE = np.zeros((H, W, 3), np.uint8); BASE[:] = hx(SUN); BASE[FL - 40:] = hx('#e09c12'); put(BASE, SP['foot'], 0, H - 170)
cv2.ellipse(BASE, (196, FL), (150, 14), 0, 0, 360, hx('#b97a06'), -1, cv2.LINE_AA); cv2.ellipse(BASE, (MX, FL), (330, 22), 0, 0, 360, hx('#b97a06'), -1, cv2.LINE_AA)
def coin(im, key, f, land, stop, xa, xb, roll):
    if f < land - 10: return
    x0 = MX - 130
    if f < land: t = (f - land + 10) / 10; put(im, SP[key], x0 - R1 - 6, FL - 2 * R1 - 6 - 120 * (1 - t * t)); return
    t = clip((f - land) / roll); u = 1 - (1 - t) ** 2; x = xa + (xb - xa) * u; ang = (xa - x) / R1 * 57.3
    if f - land < roll: s = warp(SP[key], ang); wob = 0
    else:
        g = f - land - roll; d = max(1, stop - land - roll); k = clip(g / d); wob = 15 * (1 - k) ** 1.4 * math.cos(g * (.55 + 1.9 * k)) if k < 1 else 0; turn = round(ang / 360) * 360; s = warp(SP[key], ang + (turn - ang) * ease(clip(g / 7)) + wob)
    cv2.ellipse(im, (int(x), FL), (R1 - 6, 9), 0, 0, 360, hx('#b97a06'), -1, cv2.LINE_AA); put(im, s, x - R1 - 6, FL - 2 * R1 - 6 - abs(wob) * .35)
def frame(f):
    if f >= E['end']:                                                                       # both our pennies, one from each desk
        im = np.zeros((H, W, 3), np.uint8); c = SP['card']; k = f - E['end']; d = int(round(30 * math.exp(-k / 2.2) * math.cos(k * .9))); im[:] = c[:, :, :3]; im = np.roll(im, d, 0) if d else im; put(im, SP['foot'], 0, H - 170); return im
    im = BASE.copy(); key = 'top' if f < E['land'] else 'top2' if f < E['land2'] else 'top3'; t0 = {'top': 0, 'top2': E['land'], 'top3': E['land2']}[key]; put(im, SP[key], 0, -26 * max(0, 1 - (f - t0) / 4) if t0 else 0)
    # the machine: squashes when it swallows, trembles while it thinks, jumps when it pays
    g = f - E['gulp']; sy = 1 - .075 * math.exp(-g / 4) * math.cos(g * 1.0) if g >= 0 else 1; dx = (3 if f % 4 < 2 else -3) if E['think'][0] <= f < E['ding'] else 0; j = max(0, 1 - abs(f - E['clunk'] - 3) / 4) * 16 + max(0, 1 - abs(f - E['clunk2'] - 3) / 4) * 12
    s = SP['mach']; h = int(round(s.shape[0] * sy)); s = cv2.resize(s, (int(round(s.shape[1] * (2 - sy))), h), interpolation=cv2.INTER_NEAREST) if abs(sy - 1) > .003 else s; mx, my = MX - s.shape[1] / 2 + dx, FL - h - j; put(im, s, mx, my)
    if E['think'][0] <= f < E['ding']:                                                     # the shelf goes round
        k = sum(1 for q in E['think'] if q <= f) - 1
        for i, (gx, gy, gw, gh, c) in enumerate(((10, 3, 3, 3, '#ffb81f'), (14, 3, 2, 3, '#ff5f3f'), (17, 3, 3, 3, '#8fb4ff'))):
            if k % 3 != i: x, y = int(mx + gx * Z), int(my + gy * Z)
        n = 1 + k % 3; q = SP['dots'].copy(); q[:, 5 + n * 60:, 3] = 0; put(im, q, MX - 95, max(236, my + 3 * Z - 150))
    if 0 <= f - E['ding'] < 16: 
        for i in range(9): a = math.pi * (1.06 + i * .11); r0, r1 = 60 + (f - E['ding']) * 5, 96 + (f - E['ding']) * 7; cx, cy = MX, my + 5 * Z; cv2.line(im, (int(cx + r0 * 2.2 * math.cos(a)), int(cy + r0 * 1.4 * math.sin(a))), (int(cx + r1 * 2.2 * math.cos(a)), int(cy + r1 * 1.4 * math.sin(a))), hx(INK), 9, cv2.LINE_AA)
    hop = max(0, 1 - abs(f - E['stop'] - 3) / 4) * 18 + max(0, 1 - abs(f - E['land2'] - 8) / 5) * 26 + (max(0, 1 - abs(f - E['pop']) / 3) * 10); put(im, SP['brain'], 4, FL - 384 - hop)
    if f >= E['pop']:                                                                       # the thought
        a = clip((f - E['pop']) / 7); z = (1.12 - .12 * ease(clip((a - .6) / .4))) * ease(clip(a / .6)) if a < 1 else 1.; bx, by = 16, 442
        if f >= E['drop']:
            t = clip((f - E['drop']) / (E['gulp'] - E['drop'])); u = ease(t); bx += (MX + 10 - 210 - 16) * u; by += (FL - 32 * Z + 17.6 * Z - 140 - 442) * u - 230 * math.sin(math.pi * u); z = 1 - .93 * u ** 1.6
        if f < E['gulp']: s = SP['bub']; w, h = max(2, int(420 * z)), max(2, int(280 * z)); put(im, cv2.resize(s, (w, h), interpolation=cv2.INTER_AREA), bx + (420 - w) / 2, by + (280 - h) / 2 + (0 if f >= E['drop'] else (280 - h) / 2))
    coin(im, 'pen', f, E['land'], E['stop'], MX - 130, 452, 44); coin(im, 'pen2', f, E['land2'], E['stop2'], MX - 130, 654, 12)
    return im
if __name__ == '__main__':
    if sys.argv[1] == 'stills':
        fs = [4, 24, 52, 66, 96, 128, 142, 164, 205, 260, 298, 340]; t = np.zeros((450 * 3, 360 * 4, 3), np.uint8)
        for i, f in enumerate(fs): t[(i // 4) * 450:(i // 4) * 450 + 450, (i % 4) * 360:(i % 4) * 360 + 360] = cv2.resize(frame(f), (360, 450), interpolation=cv2.INTER_AREA)
        cv2.imwrite('/tmp/pf/st.png', t)
    else:
        p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', '30', '-i', '-', '-i', '/tmp/pf/snd.wav', '-c:v', 'libx264', '-preset', 'medium', '-crf', '21', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-shortest', '/tmp/pf/m.tmp.mp4'], stdin=subprocess.PIPE)
        for f in range(TOTAL): p.stdin.write(frame(f).tobytes())
        p.stdin.close(); p.wait() == 0 and os.replace('/tmp/pf/m.tmp.mp4', '/tmp/pf/the-thought-machine.mp4'); print(os.path.getsize('/tmp/pf/the-thought-machine.mp4') / 1e6)
