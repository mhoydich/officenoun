"""genuary 2, 2027: y2k. the bug gets here twenty-seven years late, on foot, pulling 1900 behind it.
   python3 y2k.py out.mp4      or      python3 y2k.py out.png T [T ...]"""
import sys, os, math, subprocess
OUT = sys.argv[1]; AT = [float(a) for a in sys.argv[2:]]; sys.argv = ['x']
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/fifteen', '/tmp/live/renderer/receipts']
import numpy as np, cv2, soundfile as sf
from show import PART, folk
from playwright.sync_api import sync_playwright
W, H, FPS, SR, TMP = 1080, 1350, 30, 48000, '/tmp/wk/y2k'; NAVY, DEEP, CREAM, SUN, CORAL, MINT, PINK, RED, PAPER, SKY, BLUE = '#13204d', '#0b1533', '#ffeecb', '#ffb81f', '#ff5f3f', '#79d3bd', '#ff9fb0', '#c92c12', '#fbf8f0', '#8fb4ff', '#33488f'
OLD, INK = '#efe3c6', '#2a1d14'; STRIP = 1262; FLOOR = 1150
# ------------------------------------------------ a shape is drawn three ways for 1900: how dark, which way the lines run, and its outline
class Pen:
    def __init__(s, mode): s.m = mode; s.o = []                       # 'now', 'tone', 'way', 'line'
    def d(s, path, color, tone=.3, way=1, w=4, e=''):
        """color for 2027; tone (0 white, 1 black), way (0 flat, 1 leaning, 2 upright, 3 leaning back) and outline for 1900"""
        if s.m == 'now': f, k = color, ''
        elif s.m == 'tone': v = int(255 * (1 - tone)); f, k = f'rgb({v},{v},{v})', ''
        elif s.m == 'way': f, k = f'rgb({way * 80},{way * 80},{way * 80})', ''
        else: f, k = 'white', f'stroke="black" stroke-width="{w}" stroke-linejoin="round"' if w else ''
        s.o.append(f'<path d="{path}" fill="{f}" {k} {e}/>')
    def r(s, x, y, w, h, color, tone=.3, way=1, lw=4, rx=0, e=''):
        p = f'M{x+rx} {y}h{w-2*rx}a{rx} {rx} 0 0 1 {rx} {rx}v{h-2*rx}a{rx} {rx} 0 0 1 {-rx} {rx}h{-(w-2*rx)}a{rx} {rx} 0 0 1 {-rx} {-rx}v{-(h-2*rx)}a{rx} {rx} 0 0 1 {rx} {-rx}z' if rx else f'M{x} {y}h{w}v{h}h{-w}z'; s.d(p, color, tone, way, lw, e)
    def c(s, x, y, r, color, tone=.3, way=1, lw=4, ry=None): ry = ry or r; s.d(f'M{x-r} {y}a{r} {ry} 0 1 0 {2*r} 0a{r} {ry} 0 1 0 {-2*r} 0z', color, tone, way, lw)
    def ln(s, path, color, w=6, tone=.9):                             # a stroke that's a thing: a wire, a hand of a clock
        k = color if s.m == 'now' else 'black' if s.m == 'line' else f'rgb({int(255*(1-tone))},)' ; k = k if s.m in ('now', 'line') else ('white' if s.m == 'tone' else None)
        if k: s.o.append(f'<path d="{path}" fill="none" stroke="{k}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>')
    def t(s, x, y, text, size, color, a='start', fam='J', w=700, sp=None, e=''):
        if s.m in ('tone', 'way'): return
        s.o.append(f'<text x="{x}" y="{y}" font-family="{fam}" font-size="{size}" font-weight="{w}" fill="{color if s.m == "now" else "black"}" text-anchor="{a}" letter-spacing="{-size * .028 if sp is None else sp:.2f}" {e}>{text}</text>')
    def noun(s, b, h, g, cx, foot, z):
        gr = folk.grid([PART['bodies']['body-' + b], PART['heads']['head-' + h], PART['glasses']['glasses-square-' + g]]); x0, y0 = cx - 16 * z, foot - 32 * z; px = [[(gr[j][i] or '')[:6].lower() for i in range(32)] for j in range(32)]
        lum = lambda c: (.299 * int(c[:2], 16) + .587 * int(c[2:4], 16) + .114 * int(c[4:], 16)) / 255
        for j in range(32):
            i = 0
            while i < 32:
                if not px[j][i]: i += 1; continue
                k = i
                while k < 32 and px[j][k] == px[j][i]: k += 1
                c = px[j][i]; v = lum(c); v = 1 if v > .94 else .10 + .80 * v; g8 = int(255 * v); f = {'now': '#' + c, 'tone': f'rgb({g8},{g8},{g8})', 'way': 'rgb(80,80,80)', 'line': 'white'}[s.m]
                s.o.append(f'<rect x="{x0 + i*z}" y="{y0 + j*z}" width="{(k-i)*z}" height="{z}" fill="{f}" shape-rendering="crispEdges"/>'); i = k
        if s.m == 'line':
            at = lambda j, i: px[j][i] if 0 <= j < 32 and 0 <= i < 32 else ''; q = []
            for j in range(33):
                for i in range(33):
                    if at(j, i) != at(j - 1, i): q.append(f'M{x0+i*z} {y0+j*z}h{z}')
                    if at(j, i) != at(j, i - 1): q.append(f'M{x0+i*z} {y0+j*z}v{z}')
            s.o.append(f'<path d="{"".join(q)}" stroke="black" stroke-width="2.6" fill="none" stroke-linecap="square"/>')
def room(p, old):
    """the same room twice. everything's in the same place, and two things don't change at all"""
    p.r(0, 0, W, FLOOR, '#ffd9a0', .085, 0, 0); p.r(0, FLOOR, W, STRIP - FLOOR, '#c98a4b', .42, 0, 4); p.r(0, FLOOR - 22, W, 22, '#f0b979', .30, 0, 3)
    for x in (150, 395, 640, 885): p.ln(f'M{x} {FLOOR+4}L{x + (x-540)*.12} {STRIP}', '#a86f34', 4)
    # the title, set in whatever they had
    if old: p.t(54, 146, 'the y2k bug', 122, INK, fam='Ultra', w=400, sp=-3); p.t(54, 266, 'got here today.', 107, INK, fam='Ultra', w=400, sp=-3)
    else: p.t(52, 142, 'the y2k bug', 124, NAVY); p.t(52, 268, 'got here today.', 124, RED)
    # the window
    x, y, w, h = 78, 330, 250, 300; p.r(x - 18, y - 18, w + 36, h + 36, PAPER, .06, 2, 5); p.r(x, y, w, h, '#8fd0f2', .20, 0, 4); p.r(x, y + 212, w, 88, '#3f8fc4', .48, 0, 3)
    if old:   # a balloon
        bx, by = x + 172, y + 82; p.d(f'M{bx-46} {by}a46 48 0 0 1 92 0c0 30 -30 44 -34 62h-24c-4 -18 -34 -32 -34 -62z', '#fff', .10, 1, 4)
        for k in (-20, 20): p.d(f'M{bx+k-9} {by-44+abs(k)*.2}q{-k*.1-6} 50 {-k*.3+4} 104h10q{k*.2+4} -52 0 -104z', '#fff', .62, 2, 2)
        p.r(bx - 11, by + 74, 22, 17, '#fff', .7, 0, 3); p.ln(f'M{bx-10} {by+62}L{bx-9} {by+74}M{bx+10} {by+62}L{bx+9} {by+74}', INK, 2)
    else:     # a plane, going somewhere
        p.d(f'M{x+20} {y+92}L{x+128} {y+76}L{x+128} {y+82}z', '#ffffff', .1, 1, 0); p.d(f'M{x+126} {y+70}l62 -10q18 -1 20 6q-1 8 -16 10l-22 4l-24 30l-13 2l11 -29l-22 3l-8 9l-9 1l5 -14z', '#ffffff', .1, 1, 3)
    p.d(f'M{x+58} {y+300}q14 -110 2 -178l14 -2q14 80 6 180z', '#6b4a2f', .75, 2, 3)
    for a in (-160, -128, -92, -50, -16, 14, 196):
        L = 66; tx, ty = x + 67, y + 122; ex, ey = tx + L * math.cos(math.radians(a)), ty + L * math.sin(math.radians(a)) + 26; mx, my = tx + L * .55 * math.cos(math.radians(a)), ty + L * .62 * math.sin(math.radians(a)) - 14
        p.d(f'M{tx} {ty}Q{mx:.0f} {my:.0f} {ex:.0f} {ey:.0f}Q{mx+3:.0f} {my+17:.0f} {tx} {ty+7}z', '#1f7a5c', .7, 3, 2)
    p.r(x + w / 2 - 5, y, 10, h, PAPER, .06, 2, 3); p.r(x, y + h / 2 - 5, w, 10, PAPER, .06, 0, 3); p.r(x - 34, y + h + 16, w + 68, 20, PAPER, .12, 0, 4)
    # the note. it says the same thing in both
    p.r(404, 372, 214, 128, '#ffe27a', .03, 0, 4, 0, 'transform="rotate(-3 511 436)"'); p.t(511, 430, 'meeting,', 46, NAVY, 'middle', 'Oswald' if old else 'J', 600 if old else 700, .5 if old else None, 'transform="rotate(-3 511 436)"'); p.t(511, 480, '3:00.', 46, NAVY, 'middle', 'Oswald' if old else 'J', 600 if old else 700, .5 if old else None, 'transform="rotate(-3 511 436)"')
    # the calendar
    x, y = 684, 350; p.r(x, y, 164, 176, PAPER, .02, 0, 5); p.r(x, y, 164, 50, RED, .02, 0, 5)
    if old: p.r(x + 8, y + 56, 148, 112, '#fff', .02, 0, 2); p.t(x + 82, y + 35, 'JANUARY 1900', 22, INK, 'middle', 'Oswald', 600, .6); p.t(x + 82, y + 148, '2', 106, INK, 'middle', 'Ultra', 400, 0)
    else: p.t(x + 82, y + 36, 'jan 2027', 32, PAPER, 'middle'); p.t(x + 82, y + 150, '2', 116, NAVY, 'middle')
    # the clock: two minutes to
    x, y = 950, 432; p.c(x, y, 84, NAVY if not old else INK, .85, 1, 5); p.c(x, y, 68, PAPER, .02, 0, 4)
    if old:
        for k, s in enumerate(('XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI')): a = k * math.pi / 6; p.t(x + 53 * math.sin(a), y - 53 * math.cos(a) + 7, s, 18, INK, 'middle', 'Oswald', 600, 0)
    else: p.ln(''.join(f'M{x+60*math.sin(k*math.pi/6):.1f} {y-60*math.cos(k*math.pi/6):.1f}L{x+(50 if k%3 else 44)*math.sin(k*math.pi/6):.1f} {y-(50 if k%3 else 44)*math.cos(k*math.pi/6):.1f}' for k in range(12)), NAVY, 6)
    p.ln(f'M{x} {y}L{x + 30} {y + 1}', RED if not old else INK, 9); p.ln(f'M{x} {y}L{x - 10} {y - 42}', NAVY, 7)
    # the desk
    dy = 868
    if old:
        for lx in (470, 994): p.d(f'M{lx-15} {dy+30}h30l-6 60q14 16 0 34l4 92q12 14 -2 30l6 {FLOOR+44-dy-246}h-34l6 -{FLOOR+44-dy-246}q-14 -16 -2 -30l4 -92q-14 -18 0 -34z', '#fff', .55, 2, 4)
        p.r(456, dy + 26, 552, 58, '#fff', .5, 0, 4); [p.r(bx, dy + 36, 150, 38, '#fff', .36, 0, 3) for bx in (480, 657, 834)]; [p.c(bx + 75, dy + 55, 6, '#fff', .9, 0, 2) for bx in (480, 657, 834)]; p.r(436, dy, 592, 28, '#fff', .34, 0, 5, 6)
    else: p.r(466, dy + 24, 22, FLOOR + 44 - dy - 24, NAVY); p.r(986, dy + 24, 22, FLOOR + 44 - dy - 24, NAVY); p.r(836, dy + 24, 150, 210, '#ffffff'); p.r(852, dy + 40, 118, 82, '#e9e2d2', rx=6); p.r(852, dy + 134, 118, 84, '#e9e2d2', rx=6); p.r(892, dy + 54, 38, 9, NAVY, rx=4); p.r(892, dy + 148, 38, 9, NAVY, rx=4); p.r(436, dy, 592, 26, '#e8a765', rx=6)
    # the machine
    if old:   # a typewriter, with a letter in it
        x = 652; p.r(x - 62, dy - 268, 124, 126, '#fff', .0, 0, 4); [p.ln(f'M{x-46} {dy-224+k*20}h{(92, 80, 88, 40)[k]}', INK, 4) for k in range(4)]; p.t(x - 48, dy - 236, 'dear sirs,', 22, INK, 'start', 'Oswald', 400, .2)
        p.r(x - 118, dy - 152, 236, 30, '#fff', .82, 0, 4, 10); p.r(x - 136, dy - 148, 22, 22, '#fff', .3, 2, 4, 5); p.r(x + 114, dy - 148, 22, 22, '#fff', .3, 2, 4, 5); p.d(f'M{x-94} {dy-124}h188l22 124h-232z', '#fff', .72, 1, 5); p.d(f'M{x-58} {dy-112}q58 44 116 0l4 20h-124z', '#fff', .2, 2, 3)
        for r in range(3):
            for k in range(8 + r): p.c(x - (7 + r) * 11.2 + k * 22.4, dy - 72 + r * 25, 9, '#fff', .02, 0, 3)
    else:
        x = 652; p.r(x - 20, dy - 60, 40, 48, '#b9c0d2'); p.r(x - 74, dy - 16, 148, 16, '#b9c0d2', rx=7); p.r(x - 146, dy - 236, 292, 182, NAVY, rx=14); p.r(x - 132, dy - 222, 264, 154, '#eaf6f2')
        for r in range(6):
            for k in range(5): p.r(x - 128 + k * 52, dy - 218 + r * 25, 49, 22, RED if (r, k) == (3, 3) else '#ffffff' if r and k else MINT)
    # the lamp
    x = 946
    if old: p.d(f'M{x-42} {dy}q0 -18 28 -22v-10h28v10q28 4 28 22z', '#fff', .6, 0, 4); p.d(f'M{x-40} {dy-62}q0 -30 40 -30t40 30t-40 30t-40 -30z', '#fff', .34, 1, 4); p.r(x - 17, dy - 106, 34, 16, '#fff', .8, 0, 4); p.d(f'M{x-15} {dy-106}q-22 -34 -2 -66l3 -52h28l3 52q20 32 -2 66z', '#fff', .02, 0, 4); p.d(f'M{x} {dy-112}q-16 -18 0 -44q16 26 0 44z', '#fff', .3, 2, 3)
    else: p.d(f'M{x-24} {dy-150}L{x-92} {dy-12}H{x+24}z', '#fff2c4'); p.r(x - 10, dy - 12, 76, 12, RED, rx=5); p.ln(f'M{x+34} {dy-12}L{x+52} {dy-104}L{x+4} {dy-164}', RED, 10); p.d(f'M{x-32} {dy-146}l20 -44l46 21l-14 42z', RED)
    # the telephone
    x = 846
    if old: p.d(f'M{x-32} {dy}q0 -16 20 -20h24q20 4 20 20z', '#fff', .8, 0, 4); p.r(x - 7, dy - 122, 14, 104, '#fff', .75, 2, 4); p.d(f'M{x-6} {dy-150}l-12 0l-26 -18v60l26 -16h12z', '#fff', .8, 1, 4); p.c(x + 2, dy - 134, 15, '#fff', .75, 1, 4); p.ln(f'M{x+6} {dy-104}h22', INK, 7); p.d(f'M{x+22} {dy-120}h16l5 44q2 14 -13 14t-13 -14z', '#fff', .85, 2, 4); p.ln(f'M{x+30} {dy-60}q10 40 -10 52', INK, 4)
    else: p.d(f'M{x-32} {dy}l8 -118q1 -9 10 -9h36q9 0 9 9l-1 118z', DEEP); p.d(f'M{x-22} {dy-10}l7 -104h40l0 104z', SKY); p.r(x - 10, dy - 92, 28, 20, PAPER, rx=5); p.r(x - 12, dy - 64, 30, 20, PAPER, rx=5)
    # the coffee
    x = 480
    if old: p.d(f'M{x-34} {dy-6}q34 12 68 0l-8 -6h-52z', '#fff', .12, 0, 4); p.d(f'M{x-24} {dy-54}h48q0 44 -24 44t-24 -44z', '#fff', .08, 1, 4); p.ln(f'M{x+22} {dy-46}q20 0 12 18q-6 10 -18 9', INK, 5)
    else: p.d(f'M{x-22} {dy-72}h44l-6 72h-32z', PAPER); p.d(f'M{x-20} {dy-52}h40l-3 32h-34z', '#b97a45'); p.r(x - 26, dy - 84, 52, 13, NAVY, rx=4)
    p.ln(f'M{x-8} {dy-(70 if old else 98)}q-10 -14 0 -26t0 -26', '#ffffff' if not old else INK, 4); p.ln(f'M{x+10} {dy-(70 if old else 98)}q-10 -14 0 -26t0 -26', '#ffffff' if not old else INK, 4)
    # the cat. no change
    x, y = 640, FLOOR + 40; p.d(f'M{x-40} {y}q-16 -78 18 -104l-6 -40l24 18h22l24 -18l-4 42q34 30 24 102z', '#2b2f45', .84, 1, 4); p.d(f'M{x+58} {y-2}q44 4 40 -44q-3 -18 -18 -14q8 30 -24 32z', '#2b2f45', .84, 1, 4); p.c(x - 6, y - 104, 5, SUN, .0, 0, 0); p.c(x + 20, y - 104, 5, SUN, .0, 0, 0)
    # and whoever's on today
    p.noun('computerblue', 'crt-bsod', 'red', 234, FLOOR + 46, 14)
    # the strip at the bottom
    p.r(0, STRIP, W, H - STRIP, NAVY, .0, 0, 5); p.t(54, STRIP + 60, 'january 2, 1900.' if old else 'january 2, 2027.', 50, CREAM, 'start', 'Ultra' if old else 'J', 400 if old else 700, -.5 if old else None); p.t(1026, STRIP + 58, '@officenoun', 38, CREAM, 'end', 'Oswald' if old else 'J', 600 if old else 700, .5 if old else 0)
F = '/tmp/wk/presents/public/lights/jost-latin-%d-normal.woff2'; CSS = f'<style>@font-face{{font-family:J;src:url(file://{F % 700});font-weight:700}}@font-face{{font-family:J;src:url(file://{F % 500});font-weight:500}}body{{margin:0;background:white}}svg{{display:block}}</style>'
def sheets():
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files', '--disable-lcd-text']); g = b.new_page(viewport={'width': W, 'height': H}, device_scale_factor=2)
        for m in ('now', 'tone', 'way', 'line'):
            p = Pen(m); room(p, m != 'now'); open(TMP + '/p.html', 'w').write(CSS + f'<svg width="{W}" height="{H}" viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg">{"".join(p.o)}</svg>'); g.goto(f'file://{TMP}/p.html'); g.evaluate('document.fonts.ready'); g.wait_for_timeout(200); g.screenshot(path=f'{TMP}/{m}.png')
        b.close()
def engrave():
    """tone into lines: thicker where it's darker, crossed where it's darkest, the way they did banknotes"""
    rd = lambda n: cv2.imread(f'{TMP}/{n}.png', 0); T, D, L = 1 - rd('tone').astype(np.float32) / 255, np.round(rd('way') / 80.).astype(np.uint8), rd('line').astype(np.float32) / 255; h, w = T.shape
    T = cv2.GaussianBlur(T, (0, 0), 1.2); yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); wob = 1.6 * np.sin(yy / 61) + 1.3 * np.sin(xx / 47 + yy / 90); ink = np.zeros_like(T)
    def lines(a, per, width): s = (xx * math.sin(a) + yy * math.cos(a) + wob) / per; d = np.abs(s - np.round(s)) * per; return np.clip(width * per / 2 - d + .5, 0, 1)
    for k, a in enumerate((0, -math.pi / 4, math.pi / 2, math.pi / 4)):
        m = D == k; per = 11.0 if k == 0 else 12.5; ink = np.where(m, np.maximum(lines(a, per, np.where(T > .035, np.clip(.05 + T * .82, 0, .92), 0)), lines(a + math.pi / 2, per, np.clip((T - .52) * 1.25, 0, .8))), ink)
    ink = np.maximum(ink, 1 - L); r = np.random.default_rng(1900); n = cv2.GaussianBlur(cv2.resize(r.normal(0, 1, (h // 3, w // 3)).astype(np.float32), (w, h)), (0, 0), 1.5); ink = np.clip(ink * (1.02 - .22 * np.clip(n * 1.8 - .7, 0, 1)), 0, 1)
    hexc = lambda c: np.array([int(c[i:i + 2], 16) for i in (5, 3, 1)], np.float32); stain = cv2.GaussianBlur(cv2.resize(r.normal(0, 1, (12, 10)).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC), (0, 0), 60) * 5 + n * 1.4
    im = (hexc(OLD) + stain[..., None]) * (1 - ink[..., None]) + hexc(INK) * ink[..., None]; return cv2.resize(np.clip(im, 0, 255).astype(np.uint8), (W, H), interpolation=cv2.INTER_AREA)
sheets(); NOW = cv2.resize(cv2.imread(TMP + '/now.png'), (W, H), interpolation=cv2.INTER_AREA); THEN = engrave(); cv2.imwrite(TMP + '/then.png', THEN); cv2.imwrite(TMP + '/now1.png', NOW)
# ------------------------------------------------ the bug
def bug(step, flip):
    s = 4; im = np.zeros((90 * s, 150 * s, 4), np.uint8); c = lambda h: tuple(int(h[i:i + 2], 16) for i in (5, 3, 1)) + (255,); q = lambda x, y: (int(x * s), int(y * s)); K = c('#1b1420')
    for i, lx in enumerate((48, 72, 96)): a = 9 * math.sin(step * 2 * math.pi + i * 2.1); up = 5 * max(0, math.cos(step * 2 * math.pi + i * 2.1)); cv2.polylines(im, [np.array([q(lx, 54), q(lx - 6 + a * .5, 68 - up), q(lx + a, 84 - up)])], False, K, 5 * s, cv2.LINE_AA)
    cv2.ellipse(im, q(118, 52), q(17, 15), 0, 0, 360, K, -1, cv2.LINE_AA); cv2.ellipse(im, q(72, 56), q(46, 38), 0, 180, 360, c('#c92c12'), -1, cv2.LINE_AA); cv2.ellipse(im, q(72, 56), q(46, 38), 0, 180, 360, K, 4 * s, cv2.LINE_AA); cv2.line(im, q(26, 56), q(118, 56), K, 4 * s, cv2.LINE_AA)
    for x, y, r_ in ((52, 40, 7), (76, 30, 8), (94, 44, 6)): cv2.circle(im, q(x, y), r_ * s, K, -1, cv2.LINE_AA)
    w = 3 * math.sin(step * 2 * math.pi); cv2.polylines(im, [np.array([q(124, 42), q(134, 26 + w), q(144, 24 + w)])], False, K, 3 * s, cv2.LINE_AA); cv2.polylines(im, [np.array([q(118, 40), q(124, 22 - w), q(133, 14 - w)])], False, K, 3 * s, cv2.LINE_AA); cv2.circle(im, q(122, 49), int(3.4 * s), c('#ffffff'), -1, cv2.LINE_AA)
    im = cv2.resize(im, (150, 90), interpolation=cv2.INTER_AREA); return im[:, ::-1] if flip else im
BUG = [[bug(k / 8, f) for k in range(8)] for f in (False, True)]
# where it's got to, over the film: walk, stop to read the note, walk on; a rest; and all the way home
KEY = [(0, -90), (.9, -90), (3.1, 470), (4.3, 470), (6.5, 1190), (9.0, 1190), (12.0, -90), (12.8, -90)]; DUR = 12.8
def where(t):
    for (a, x), (b, y) in zip(KEY, KEY[1:]):
        if t <= b: u = (t - a) / (b - a); return x + (y - x) * (u * u * (3 - 2 * u) * .5 + u * .5), y != x, y < x
    return KEY[-1][1], False, False
def frame(t):
    x, going, back = where(t); e = int(round(min(W, max(0, x)))); fr = NOW.copy(); fr[:, :e] = THEN[:, :e]
    if 0 < e < W: fr[:, max(0, e - 3):e + 3] = (20, 29, 42)
    im = BUG[int(back)][int(x / 9) % 8 if going else 0]; X = int(x + (8 if not back else -158)); Y = STRIP - 86; x0, x1 = max(0, X), min(W, X + 150)
    if x1 > x0:
        a = im[:, x0 - X:x1 - X]; m = a[..., 3:].astype(np.uint16); r = fr[Y:Y + 90, x0:x1]; r[:] = ((a[..., :3].astype(np.uint16) * m + r.astype(np.uint16) * (255 - m)) // 255).astype(np.uint8)
    return fr
if AT: cv2.imwrite(OUT, cv2.hconcat([cv2.resize(frame(a), (W * 2 // 3, H * 2 // 3), interpolation=cv2.INTER_AREA) for a in AT])); sys.exit()
from scipy.signal import butter, lfilter
y = np.zeros(int(SR * (DUR + 2))); r = np.random.default_rng(2)
def add(at, x): i = int(at * SR); y[i:i + len(x)] += x
def env(n, a=.002): q = np.arange(int(n * SR)) / SR; return q, np.minimum(1, q / a)
for n in range(int(DUR / .066)):      # six feet
    t = n * .066; x, going, back = where(t)
    if going and -80 < x < 1170: q, e = env(.03, .0008); add(t + r.random() * .01, (.10 + .06 * r.random()) * e * np.sin(2 * np.pi * (2300 + 900 * r.random()) * q) * np.exp(-q * 190))
n = np.arange(len(y)) / SR; X = np.array([where(t)[0] for t in np.arange(0, DUR + 2, .02)]); share = np.clip(np.interp(n, np.arange(len(X)) * .02, X) / W, 0, 1)
hum = sum(a * np.sin(2 * np.pi * f * n) for f, a in ((120, 1), (240, .45), (360, .2))) * .018 + r.normal(0, 1, len(y)) * .0035       # 2027 hums
b, a = butter(2, [1200 / (SR / 2), 5200 / (SR / 2)], 'band'); hiss = lfilter(b, a, r.normal(0, 1, len(y))) * .020 + (r.random(len(y)) < .0004) * r.normal(0, .35, len(y))                                          # 1900 crackles
y += hum * (1 - share) + hiss * share
for k in range(int(DUR)): q, e = env(.05, .0008); add(k + .02, (.05 + .16 * share[min(len(share) - 1, int((k + .02) * SR))]) * e * np.sin(2 * np.pi * (1500 if k % 2 else 1180) * q) * np.exp(-q * 110))     # the clock, louder in 1900
for t0 in (6.62,):                    # the bell at the end of a line
    q, e = env(1.6, .001); add(t0, .14 * e * sum(g * np.sin(2 * np.pi * 2093 * m * q) * np.exp(-q * d) for m, g, d in ((1, 1, 3), (2.7, .4, 6))))
y = y[:int(SR * DUR)]; y = np.tanh(y * 3.2 / np.abs(y).max()) * .72; sf.write(TMP + '/a.wav', np.stack([y, np.roll(y, 11)], 1).astype(np.float32), SR, subtype='PCM_16')
ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', TMP + '/a.wav', '-c:v', 'libx264', '-crf', '19', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-shortest', TMP + '/tmp.mp4'], stdin=subprocess.PIPE)
for n in range(int(round(DUR * FPS))): ff.stdin.write(cv2.cvtColor(frame(n / FPS), cv2.COLOR_BGR2RGB).tobytes())
ff.stdin.close(); assert ff.wait() == 0; os.replace(TMP + '/tmp.mp4', OUT); print(OUT, DUR, 's')
