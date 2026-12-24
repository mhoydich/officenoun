"""the last train home.   python3 train.py CITY out.mp4   or   python3 train.py CITY out.png T [T ...]"""
import sys, os, math, subprocess, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from art import *; import cities
K = sys.argv[1]; OUT = sys.argv[2]; AT = [float(a) for a in sys.argv[3:]]; C = cities.CITY[K]; W, H, FPS, T = 1280, 720, 30, 360; S = 8; FOOT = 620; f32 = np.float32
rgb = lambda c: tuple(int(c[i:i + 2], 16) for i in (5, 3, 1))
from clock import Clock, ease
Q = Clock(K); STOP, GO, SET, ADON, MAPON, P, speed, pos = Q.STOP, Q.GO, Q.SET, Q.AD, Q.MAP, Q.P, Q.speed, Q.pos; PSTOP = pos(STOP) if STOP else -99.; PALL = pos(T)
NW = 4800; FW = int(WW + PALL * 7 + 60); MW = 5200
def layers():
    f = f'{TMP}/{K}.npz'; stamp = max(os.path.getmtime(p) for p in (cities.__file__, sys.modules['art'].__file__, os.path.abspath(__file__), *glob.glob(os.path.dirname(os.path.abspath(__file__)) + '/west.py')))
    if os.path.exists(f) and os.path.getmtime(f) > stamp: return dict(np.load(f))
    L = {}; fnt = C['font']
    with Shot() as s:
        for i, p in enumerate(C['sky']): L[f'sky{i}'] = s.svg(WW, WH, sky(p, 5), f'{K}sky', False)
        L['far'] = s.svg(FW, WH, C['far'](FW, WH), f'{K}far'); L['mid'] = s.svg(MW, WH, C['mid'](MW, WH), f'{K}mid'); L['near'] = s.svg(NW, WH, C['near'](NW, WH), f'{K}near')
        g = C.get('sign', ('', '', '')); ge = C.get('signen', ('', '', '')); big = g[1]; z = 74 if len(big) < 5 else 56; X = 1010                     # the platform, with its name on it
        o = f'<rect y="300" width="2700" height="88" fill="#8d8a98"/><rect y="300" width="2700" height="8" fill="#d6d3de"/><rect y="352" width="2700" height="20" fill="#f2b61f"/>' + ''.join(f'<circle cx="{i * 13 + 6}" cy="362" r="3.4" fill="#c98f0c"/>' for i in range(208)) + '<path d="M0 0H2700V26L2640 40H60L0 26Z" fill="#2b2f4d"/><rect y="26" x="60" width="2580" height="4" fill="#f7e3b0"/>' + ''.join(f'<rect x="{x}" y="30" width="15" height="274" fill="#3a3f63"/><path d="M{x + 7} 74L{x - 52} 34M{x + 8} 74L{x + 67} 34" stroke="#3a3f63" stroke-width="7"/>' for x in range(180, 2700, 470))
        o += ''.join(f'<rect x="{x}" y="34" width="86" height="7" rx="3" fill="#fff3cf"/>' for x in range(300, 2600, 235))
        o += f'<rect x="{X + 40}" y="224" width="9" height="80" fill="#454a6b"/><rect x="{X + 372}" y="224" width="9" height="80" fill="#454a6b"/><rect x="{X}" y="74" width="422" height="170" rx="6" fill="#fbfaf4"/><rect x="{X}" y="178" width="422" height="20" fill="{C["band"]}"/><rect x="{X + 194}" y="178" width="34" height="20" fill="#ffc21f"/><text x="{X + 211}" y="{140 if len(big) < 5 else 134}" font-size="{z}" font-weight="900" fill="#191b26" text-anchor="middle" font-family="{fnt}">{big}</text><text x="{X + 211}" y="168" font-size="19" font-weight="500" fill="#191b26" text-anchor="middle">{ge[1]}</text><text x="{X + 14}" y="222" font-size="18" font-weight="700" fill="#191b26" font-family="{fnt}">{g[0]}</text><text x="{X + 408}" y="222" font-size="18" font-weight="700" fill="#191b26" text-anchor="end" font-family="{fnt}">{g[2]}</text><text x="{X + 14}" y="238" font-size="12.5" font-weight="500" fill="#191b26">{ge[0]}</text><text x="{X + 408}" y="238" font-size="12.5" font-weight="500" fill="#191b26" text-anchor="end">{ge[2]}</text>'
        o += '<g transform="translate(1600 136)"><rect width="96" height="168" rx="5" fill="#c92c12"/><rect x="8" y="10" width="80" height="92" fill="#fff6df"/>' + ''.join(f'<rect x="{14 + (i % 5) * 15}" y="{18 + i // 5 * 28}" width="10" height="20" rx="3" fill="{["#33488f", "#2f8f5b", "#ffb81f", "#13204d", "#ff5f3f"][(i * 7) % 5]}"/>' for i in range(15)) + '<rect x="14" y="116" width="68" height="16" fill="#8f1a08"/></g><g fill="#5a4636"><rect x="1790" y="262" width="230" height="10"/><rect x="1790" y="238" width="230" height="8"/><rect x="1810" y="272" width="8" height="32"/><rect x="1992" y="272" width="8" height="32"/></g>'
        L['plat'] = s.svg(2700, WH, o + C.get('plat', ''), f'{K}plat')
        if C.get('bridge'): L['br'] = s.svg(2400, WH, truss(-200, 7, 348, 400, 330, '#1d2650'), f'{K}br')
        # the carriage. the hole is the window
        q = f'<defs><mask id="m"><rect width="1280" height="720" fill="#fff"/><rect x="{WX}" y="{WY}" width="{WW}" height="{WH}" rx="26" fill="#000"/></mask><linearGradient id="fl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a3b40"/><stop offset="1" stop-color="#1d1722"/></linearGradient><pattern id="mq" width="26" height="26" patternUnits="userSpaceOnUse"><rect width="26" height="26" fill="#9c2f2a"/><circle cx="6" cy="6" r="2.6" fill="#c4574a"/><circle cx="19" cy="19" r="2.6" fill="#7c211f"/></pattern></defs><g mask="url(#m)"><rect width="1280" height="720" fill="#e9dcbf"/><rect width="1280" height="74" fill="#d9c9a4"/><rect y="70" width="1280" height="5" fill="#b9a57a"/><rect x="{WX - 12}" y="{WY - 12}" width="{WW + 24}" height="{WH + 24}" rx="36" fill="#7a5a3a"/><rect x="{WX - 5}" y="{WY - 5}" width="{WW + 10}" height="{WH + 10}" rx="30" fill="#4d3724"/><rect y="494" width="1280" height="30" fill="#8a6a45"/><rect y="494" width="1280" height="5" fill="#a98558"/><rect y="516" width="1280" height="84" fill="url(#mq)"/><rect y="516" width="1280" height="7" fill="#b9463c"/><rect y="584" width="1280" height="20" fill="#5d1b1a"/><rect y="604" width="1280" height="116" fill="url(#fl)"/></g><rect x="{WX}" y="{WY}" width="{WW}" height="{WH}" rx="26" fill="none" stroke="#2c1f15" stroke-width="5"/><rect x="846" y="{WY - 4}" width="13" height="{WH + 8}" fill="#5e442c"/><rect x="848" y="{WY - 4}" width="4" height="{WH + 8}" fill="#8a6a45"/>'
        q += '<rect x="196" y="12" width="888" height="50" rx="7" fill="#17120f"/><rect x="196" y="12" width="888" height="50" rx="7" fill="none" stroke="#5e4b30" stroke-width="3"/>'
        for x, bg, fg, a1, a2 in ((24, '#13204d', '#ffc21f', 'a ticket', 'home'), (1108, '#ff5f3f', '#fff6df', 'frog', 'yoga')): q += f'<g><path d="M{x + 74} 0V8" stroke="#6b5836" stroke-width="3"/><rect x="{x}" y="6" width="148" height="62" rx="2" fill="{bg}"/><text x="{x + 74}" y="33" font-size="24" font-weight="700" fill="{fg}" text-anchor="middle">{a1}</text><text x="{x + 74}" y="57" font-size="24" font-weight="700" fill="{fg}" text-anchor="middle">{a2}</text></g>'
        q += '<rect y="76" width="1280" height="6" fill="#c9c4b8"/><text x="1262" y="712" font-size="17" font-weight="700" fill="#fff1d6" text-anchor="end" opacity=".75">@officenoun</text>'; L['in'] = s.svg(W, H, q, f'{K}in')
        for i, (at, who, a1, a2) in enumerate(C['lines']): L[f'l{i}'] = s.svg(W, 92, f'<text x="640" y="44" font-size="32" font-weight="700" fill="#fff6df" text-anchor="middle" font-family="{fnt}">{a1}</text><text x="640" y="80" font-size="25" font-weight="500" fill="#ffd07a" text-anchor="middle">{a2}</text>', f'{K}l')
        if C.get('poem'):
            p = C['poem']; n = len(p['cols']); z = p['size']
            for i, c in enumerate(p['cols']): L[f'p{i}'] = s.svg(z * 1.5, 330, f'<text x="{z * .75}" y="6" font-size="{z}" fill="#fffaf0" stroke="#1c1430" stroke-width="7" stroke-linejoin="round" font-family="{p["font"]}" style="writing-mode:vertical-rl;paint-order:stroke;letter-spacing:{z * .06}px">{c}</text>' if p.get('vert', 1) else f'<text/>', f'{K}p') if p.get('vert', 1) else s.svg(760, z * 1.7, f'<text x="380" y="{z * 1.15}" font-size="{z}" fill="#fffaf0" stroke="#1c1430" stroke-width="7" stroke-linejoin="round" text-anchor="middle" font-weight="700" font-family="{p["font"]}" style="paint-order:stroke;font-style:{p.get("style", "normal")}">{c}</text>', f'{K}p')
            L['seal'] = s.svg(84, 84, f'<rect x="4" y="4" width="76" height="76" rx="9" fill="#c92c12"/><rect x="9" y="9" width="66" height="66" rx="6" fill="none" stroke="#fff1e0" stroke-width="2.5"/><text x="42" y="{53 if len(p["who"]) > 1 else 58}" font-size="{30 if len(p["who"]) <= 2 else 19}" fill="#fff1e0" text-anchor="middle" font-family="{p["font"]}">{p["who"]}</text>', f'{K}seal')
            for i, c in enumerate(p['en']): L[f'e{i}'] = s.svg(W, 92, f'<text x="640" y="54" font-size="34" font-weight="500" fill="#fff6df" text-anchor="middle">{c}</text>' + (f'<text x="640" y="82" font-size="19" font-weight="500" fill="#ffd07a" text-anchor="middle">{p["by"]}</text>' if i == len(p['en']) - 1 else ''), f'{K}e')
        txt = '      ·      '.join(C['led']); m = s.b.new_page(viewport={'width': 9000, 'height': 16}); open(f'{TMP}/_led.html', 'w').write(f'<meta charset="utf-8"><style>body{{margin:0;background:#000;color:#fff;font:700 13.5px/16px {fnt};white-space:pre}}</style><span id="t">{txt}</span>'); m.goto(f'file://{TMP}/_led.html'); wd = int(m.evaluate('document.getElementById("t").getBoundingClientRect().width')) + 10; m.screenshot(path=f'{TMP}/_led.png', clip=dict(x=0, y=0, width=min(9000, wd), height=16)); m.close()
        d = cv2.imread(f'{TMP}/_led.png', 0); on = (d > 104); d3 = np.zeros((48, d.shape[1] * 3, 3), np.uint8); d3[:] = (12, 17, 22)
        for y in range(16):
            for x in np.nonzero(on[y])[0]: d3[y * 3:y * 3 + 2, x * 3:x * 3 + 2] = (46, 168, 255)
        L['led'] = d3
        Y = C['yoga']                                                                                             # the advertisement over the door
        L['ad'] = s.svg(W, H, f'<rect width="1280" height="720" fill="#ffe9c4"/><circle cx="820" cy="372" r="262" fill="#ff8a5c"/><circle cx="820" cy="372" r="262" fill="none" stroke="#ffb48c" stroke-width="22"/><rect y="612" width="1280" height="108" fill="#79d3bd"/><rect y="612" width="1280" height="8" fill="#5bb8a2"/><rect width="1280" height="26" fill="#17120f"/><rect y="694" width="1280" height="26" fill="#17120f"/><rect width="22" height="720" fill="#17120f"/><rect x="1258" width="22" height="720" fill="#17120f"/><text x="1236" y="60" font-size="18" font-weight="700" fill="#13204d" text-anchor="end">frog yoga, a page on pointcast</text>', f'{K}ad', False)
        ADS = [(Y[0], 'eighty-four poses. one frog.'), (Y[1], "he'll show you how he gets there."), (Y[2], 'free. you can start sitting down.'), ('pointcast.xyz/pray/eighty-four', 'drawn by an AI. not medical advice.')]
        for i, (a1, a2) in enumerate(ADS): L[f'a{i}'] = s.svg(560, 260, f'<foreignObject x="0" y="0" width="560" height="260"><div xmlns="http://www.w3.org/1999/xhtml" style="font:700 {27 if "/" in a1 else 34}px/1.28 J,{fnt};color:#13204d;letter-spacing:-.3px">{a1}</div><div xmlns="http://www.w3.org/1999/xhtml" style="font:500 27px/1.3 J;color:#c92c12;margin-top:12px">{a2}</div></foreignObject>', f'{K}a')
    np.savez(f, **L); return L
L = layers()
import ctypes; LIB = ctypes.CDLL('/tmp/wk/train/over.so'); PT = ctypes.POINTER(ctypes.c_uint8)
def over(im, t, x, y, k=1.):
    x, y = int(round(x)), int(round(y)); h, w = t.shape[:2]; y0, y1, x0, x1 = max(0, y), min(im.shape[0], y + h), max(0, x), min(im.shape[1], x + w)
    if y1 <= y0 or x1 <= x0 or k <= 0: return
    t = t[y0 - y:y1 - y, x0 - x:x1 - x]; q = im[y0:y1, x0:x1]; LIB.over(q.ctypes.data_as(PT), q.strides[0], t.ctypes.data_as(PT), t.strides[0], x1 - x0, y1 - y0, int(min(1, k) * 256))
def strip(im, t, x):
    w = t.shape[1] - x; over(im, t[:, x:x + WW], 0, 0); w < WW and over(im, t[:, :WW - w], w, 0)
wrap = lambda t, x, w: np.concatenate([t[:, x:], t[:, :x + w - t.shape[1]]], 1) if x + w > t.shape[1] else t[:, x:x + w]
MAN = [noun(p, S) for p in C['crew']]; SM = [noun(p, 5) for p in C['crew'][2:]]; HOME = [150, 420, 690, 960]
IN = L['in']; HOLE = np.zeros((H, W), bool); INA = IN[..., 3]; cap = {}
wood = np.random.default_rng(4).normal(0, 1, (WH, 5)); wood = cv2.GaussianBlur(np.random.default_rng(4).normal(0, 1, (WH, WW)).astype(f32), (0, 0), 40, sigmaY=.7); GR = np.clip(247 + wood / wood.std() * 5, 0, 255).astype(np.uint8); GR = cv2.merge([GR] * 3)
RS = 46; TT = SET if SET is not None else 180.
def land(sx):                                                                       # how low the sun has to be before nothing of it shows, whatever it is going behind
    p = pos(TT); lo = 0.
    for d in range(-RS + 1, RS, 3):
        a = L['far'][:, int(p * 7 + sx) + d, 3]; b = L['mid'][:, (int(p * 42 + sx) + d) % MW, 3]; top = min([int(np.argmax(q > 128)) for q in (a, b) if (q > 128).any()] + [HZ + 30]); lo = max(lo, top + math.sqrt(RS * RS - d * d))
    return lo - RS
SX = C.get('sun', 470); HY = land(SX) if SET is not None else C.get('sunline', HZ - 26)
def outside(t):
    p = pos(t)
    if SET is None: ph = 1.0 + .28 * math.sin(t / 360 * 6.2832 - 1)
    else: ph = 0.55 * ease((t - SET + 260) / 200) + .75 * ease((t - SET + 90) / 150) + 1.0 * ease((t - SET - 20) / 130) + .7 * ease((t - SET - 130) / 120)
    i = min(2, int(ph)); im = cv2.addWeighted(L[f'sky{i}'], 1 - (ph - i), L[f'sky{i + 1}'], ph - i, 0) if ph - i > .002 else L[f'sky{i}'].copy()
    sy = HY + RS - (SET - t) * .53 if SET is not None else HY + RS - 60 + 2 * math.sin(t / 7); sx = SX - (p - pos(TT)) * .8 if SET is not None else SX
    if sy < WH and (SET is None or t < SET + 5): cv2.circle(im, (int(sx * 16), int(sy * 16)), RS * 16, rgb('#f2482f'), -1, cv2.LINE_AA, 4); cv2.circle(im, (int(sx * 16), int(sy * 16)), (RS - 7) * 16, rgb('#f8603f'), -1, cv2.LINE_AA, 4)
    dk = max(0., min(1., (ph - 1.1) / 1.9)); x = p * 7; xi = int(x); M = np.float32([[1, 0, -(x - xi)], [0, 1, 0]]); over(im, L['far'][:, xi:xi + WW], 0, 0)
    x = int(p * 42) % MW; strip(im, L['mid'], x)
    if dk > 0: im = cv2.addWeighted(im, 1 - .34 * dk, np.full_like(im, 0) + np.array([64, 30, 18], np.uint8), .34 * dk, 0)
    if C.get('bridge') and t < C['bridge'][1] + 3:
        p0, p1 = pos(C['bridge'][0]), pos(C['bridge'][1]); a0, a1 = int(max(0, WW + (p0 - p) * 330)), int(min(WW, WW + (p1 - p) * 330)); x = int(p * 330) % 2000
        if a1 > a0: over(im, L['br'][:, x % 400 + a0:x % 400 + a1], a0, 0)
        if a1 < WW: x = int(p * 250) % NW; q = np.concatenate([L['near'][:, x:], L['near'][:, :max(0, x + WW - NW)]], 1)[:, :WW]; over(im, q[:, a1:], a1, 0)
    else: x = int(p * 250) % NW; strip(im, L['near'], x)
    X = 930 - 1221 + (PSTOP - p) * 330                                                                        # the platform comes in with the sign in the middle of the big pane
    if STOP and -2700 < X < WW:
        over(im, L['plat'], X, 0)
        for j, (sp, x0) in enumerate(zip(SM, (850, 985))):
            b = Q.BOARD[j] - 8; w_ = t - b; xx = x0 + max(0, w_) * 170; xx - 80 + X < WW and over(im, sp, X + xx - 80, 372 - 160 - abs(math.sin(w_ * 8)) * 7 * (w_ > 0))
    if speed(t) > .02:                                                                                         # wires and poles
        v = speed(t); q = p * 1050; per = 940; off = q % per
        for n in range(-1, 3):
            xx = n * per - off
            for h0, sag in ((26, 40), (44, 34)): pts = np.array([[xx + per * i / 16, h0 + sag * 4 * (i / 16) * (1 - i / 16)] for i in range(17)]); cv2.polylines(im, [np.int32(pts * 8)], False, (40, 24, 20), 2, cv2.LINE_AA, 3)
            wd = int(10 + 46 * v); x0 = int(xx - wd / 2)
            if x0 < WW and x0 + wd > 0: a0, a1 = max(0, x0), min(WW, x0 + wd); im[:, a0:a1] = cv2.addWeighted(im[:, a0:a1], 1 - min(.9, 9 / wd + .25), np.full_like(im[:, a0:a1], 0) + np.array([44, 26, 22], np.uint8), min(.9, 9 / wd + .25), 0)
    im = cv2.multiply(im, GR, scale=1 / 250)
    tn = max(0, min(1, (4.2 - t) / .5)) if t < 10 else max(0, min(1, (t - 353.5) / .5))                         # every reel starts and ends in a tunnel, so they join up
    if tn > 0:
        k = int(WW * (1 - tn)) if t > 10 else int(WW * (1 - tn)); dark = np.full_like(im, 0) + np.array([20, 13, 12], np.uint8)
        for n in range(-1, 4): xx = int(n * 420 - (t * 1050) % 420); a0, a1 = max(0, xx), min(WW, xx + 90); a1 > a0 and dark.__setitem__((slice(110, 124), slice(a0, a1)), (120, 190, 235))
        im = dark if tn >= 1 else np.concatenate([im[:, :k], dark[:, k:]], 1) if t < 10 else np.concatenate([im[:, :k], dark[:, k:]], 1)
    return im
def themap(t):
    import linemap
    if 'map' not in cap: cap['map'] = linemap.card(Shot)
    u = t - MAPON[0]; return linemap.at(cap['map'], u, 36.)
def advert(t):
    u = t - ADON[0]; im = L['ad'].copy(); br = math.sin(u * 2 * math.pi / 8); cv2.circle(im, (820, 372), int(276 + 12 * br), rgb('#ffb48c'), 10, cv2.LINE_AA)
    if 'v' not in cap: cap['v'] = cv2.VideoCapture('/tmp/wk/yoga/morning.mp4'); cap['n'] = -1
    n = min(715, int(u * 24 * .72))
    if n < cap['n'] or n > cap['n'] + 40: cap['v'].set(cv2.CAP_PROP_POS_FRAMES, n); cap['n'] = n - 1
    while cap['n'] < n: ok, fr = cap['v'].read(); cap['n'] += 1; cap['f'] = fr if ok else cap['f']
    fr = cap['f']; c = cv2.resize(fr[:450], (1040, 585), interpolation=cv2.INTER_LINEAR); m = cv2.resize(fr[458:908], (1040, 585), interpolation=cv2.INTER_LINEAR); y0 = 634 - int(585 * .93); r = im[y0:y0 + 585, 820 - 520:820 - 520 + 940]; c, m = c[:r.shape[0], :r.shape[1]], m[:r.shape[0], :r.shape[1]]; r[:] = cv2.add(cv2.multiply(c, m, scale=1 / 255), cv2.multiply(r, cv2.bitwise_not(m), scale=1 / 255))
    j = min(3, int(u / 9)); k = min(1, (u - j * 9) / .4); over(im, L[f'a{j}'], 62, 96 + 14 * (1 - k) ** 2, k)
    if u < .35: im = cv2.convertScaleAbs(im, alpha=u / .35)
    if u > 35.6: im = cv2.convertScaleAbs(im, alpha=max(0, (36 - u) / .4))
    return im
def frame(t):
    if ADON[0] <= t < ADON[1]: return advert(t)
    if MAPON[0] <= t < MAPON[1]: return themap(t)
    im = np.zeros((H, W, 3), np.uint8); v = speed(t); jy = int(round(1.3 * math.sin(t * 9.1) * v * (1 if math.sin(t * 2.7) > .2 else .3))); o = outside(t); im[WY:WY + WH, WX:WX + WW] = o
    if jy: im[WY:WY + WH, WX:WX + WW] = np.roll(o, jy, 0)
    P_ = C.get('poem') or dict(at=1e9, cols=[], en=[]); n = len(P_['cols']); u = t - P_['at']; PX = P_.get('x', 262)
    if 0 < u < 52:
        z = P_['size']
        for i in range(n):
            k = ease((u - i * 5.5) / 1.6) * ease((52 - u) / 1.5)
            over(im, L[f'p{i}'], (WX + PX - i * z * 1.42) if P_.get('vert', 1) else WX + P_.get('x', -24), (WY + 44 + 10 * (1 - ease((u - i * 5.5) / 1.6))) if P_.get('vert', 1) else WY + P_.get('y', 64) + i * z * P_.get('lead', 1.36), k)
        k = u - n * 5.5 - .6
        if k > 0: s_ = 1 + .5 * max(0, 1 - k / .16); sl = L['seal'] if s_ == 1 else cv2.resize(L['seal'], None, fx=s_, fy=s_); over(im, sl, (WX + PX - (n - 1) * z * 1.42 - 78 if P_.get('vert', 1) else WX + 600) + 42 - 42 * s_, (WY + 218 if P_.get('vert', 1) else WY + P_.get('y', 64) + 20 + n * z * P_.get('lead', 1.36)) + 42 - 42 * s_, min(1, k / .1) * ease((52 - u) / 1.5))
    over(im, IN, 0, 0)
    x = int(t * FPS) * 3 - 860; led = L['led']; a = np.zeros((48, 870, 3), np.uint8) + np.array([12, 17, 22], np.uint8); w = led.shape[1]; x %= (w + 870)
    s0 = x - 870 if x > w else x; src = np.concatenate([a, led, a], 1)[:, x:x + 870] if 'src' not in cap else None
    if 'src' not in cap: cap['src'] = np.concatenate([a, led, a], 1); src = cap['src'][:, x:x + 870]
    else: src = cap['src'][:, x:x + 870]
    im[13:61, 205:205 + src.shape[1]] = src
    sw = math.sin(t * 1.7) * 7 * v + math.sin(t * 2.9) * 3 * v + (6 * math.sin((t - STOP + 1) * 4) * math.exp(-max(0, t - STOP + 1) * 1.1) if STOP and STOP - 1 < t < STOP + 5 else 0)
    for x in range(96, 1240, 156): bx = x + sw * .9; cv2.line(im, (x, 80), (int(bx), 128), (150, 190, 214), 7, cv2.LINE_AA); cv2.ellipse(im, (int(bx + sw * .3), 146), (19, 19), 0, 0, 360, (235, 240, 246), 6, cv2.LINE_AA)
    who = None; ln = None
    for i, (at, w_, a1, a2) in enumerate(C['lines']):
        nxt = C['lines'][i + 1][0] if i + 1 < len(C['lines']) else 1e9; d = min(nxt - at - .1, max(5.2, 2.2 + .09 * len(a2) + .05 * len(a1)))
        if at <= t < at + d: who, ln = w_, (i, t - at, at + d - t)
    inout = ADON[1] < t < ADON[1] + 18
    for i, m in enumerate(MAN):
        if i < C.get('aboard', 2): x, y = HOME[i], 0
        else:
            a0 = Q.BOARD[i - 2]
            if t < a0: continue
            q = ease((t - a0) / 2.6); x = 1400 + (HOME[i] - 1400) * q; y = -abs(math.sin((t - a0) * 9)) * 16 * (q < 1)
        y += 1.6 * math.sin(t * 9.1 + i * 1.3) * v
        if who == i and ln[1] < .5: y -= 14 * math.sin(ln[1] / .5 * math.pi)
        sp = m; lift = 0
        if inout: b = .5 - .5 * math.cos((t - ADON[1]) * 2 * math.pi / 6); h_ = int(round(32 * S * (1 + .07 * b))); sp = cv2.resize(m, (32 * S, h_), interpolation=cv2.INTER_NEAREST); lift = h_ - 32 * S
        r = im[FOOT - 8:FOOT + 10, max(0, int(x) - 86):min(W, int(x) + 86)]
        if r.size: r[:] = cv2.convertScaleAbs(r, alpha=.72)
        over(im, sp, x - 16 * S, FOOT - 32 * S + y - lift)
    if ln: i, a0, z0 = ln; over(im, L[f'l{i}'], 0, 624, min(1, a0 / .25, z0 / .25)); x = HOME[who]; k = min(1, a0 / .25, z0 / .25); k > .5 and cv2.fillPoly(im, [np.array([[x - 10, 634], [x + 10, 634], [x, 624]], np.int32)], rgb('#ffd07a'), cv2.LINE_AA)
    if 0 < u < 52:
        ne = len(P_['en']); j = min(ne - 1, int(u / 5.5)); k = min(1, (u - j * 5.5) / .4, (52 - u) / .5); over(im, L[f'e{j}'], 0, 622, k)
    return im
if __name__ == '__main__':
    if AT: t0 = time.time(); cv2.imwrite(OUT, cv2.vconcat([cv2.hconcat([frame(a) for a in AT[i:i + 2]]) for i in range(0, len(AT) - len(AT) % 2, 2)]) if len(AT) > 1 else frame(AT[0])); print('sunset in the reel at', SET, 's, behind', HY, ';', round((time.time() - t0) / len(AT) * 1000), 'ms a frame'); sys.exit()
    ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '24', '-maxrate', '2600k', '-bufsize', '5200k', '-g', '180', '-keyint_min', '180', '-sc_threshold', '0', '-bf', '2', '-pix_fmt', 'yuv420p', OUT + '.tmp.mp4'], stdin=subprocess.PIPE)
    t0 = time.time()
    for n in range(T * FPS):
        ff.stdin.write(frame(n / FPS).tobytes())
        if n % 1800 == 0: print(n, round(n / max(.01, time.time() - t0)), 'fps', flush=True)
    ff.stdin.close(); assert ff.wait() == 0; os.replace(OUT + '.tmp.mp4', OUT); print(OUT, os.path.getsize(OUT) // 1000000, 'MB', round(time.time() - t0), 's')
