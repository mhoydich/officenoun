"""roll call: every office day's Noun, one at a time, each walking to its own square on the org chart.
six minutes: 15 s of title, 130 Nouns at 2.5 s each, 20 s of everybody. nothing about the coin is in it.

    python3 film.py NOUNS.json at 0 20 100 345 OUT.png     a few frames, side by side, to look at
    python3 film.py NOUNS.json film OUT.mp4                the whole thing (needs ffmpeg on PATH or in FFMPEG)
"""
import json, os, subprocess, sys, time
from PIL import Image, ImageDraw, ImageFont

W, H, FPS, T = 1280, 720, 30, 360
INTRO, EACH, DAYS = 15.0, 2.5, 130
OUTRO = INTRO + EACH * DAYS  # 340
PAPER, INK, MUTED, RED, RULE = '#f4ecdc', '#1f1b16', '#7a6f5d', '#cf3a2b', '#e3d8c1'
TY = '/System/Library/Fonts/Supplemental/AmericanTypewriter.ttc'; MONO = '/System/Library/Fonts/Menlo.ttc'
font = lambda size, index=0, path=TY: ImageFont.truetype(path, size, index=index)
F_DAY, F_DATE, F_TITLE, F_TRAIT, F_HEAD = font(62, 2), font(26), font(32), font(17, 0, MONO), font(17, 0, MONO)
F_BIG, F_LINE, F_SMALL = font(92, 2), font(34), font(24)
BX, BY, BS = 64, 36, 480          # the big picture
GX, GY, PITCH, CELL = 704, 64, 48, 44   # the chart: ten departments across, thirteen rows down
MONTHS = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(); WEEK = 'mon tue wed thu fri sat sun'.split()

D = json.load(open(sys.argv[1])); BG = D['background']; N = D['days']; assert len(N) == DAYS

def picture(n):
    im = Image.new('RGB', (32, 32), BG); px = im.load()
    for y, row in enumerate(n['grid']):
        for x, c in enumerate(row):
            if c: px[x, y] = tuple(int(c[i:i + 2], 16) for i in (1, 3, 5))
    return im
SMALL = [picture(n) for n in N]
BIG = [p.resize((BS, BS), Image.NEAREST) for p in SMALL]
MINI = [b.resize((CELL, CELL), Image.BOX) for b in BIG]
cell = lambda i: (GX + (i % 10) * PITCH + 2, GY + (i // 10) * PITCH + 2)

def when(n):
    import datetime
    d = datetime.date.fromisoformat(n['date']); return f'{WEEK[d.weekday()]} · {MONTHS[d.month - 1]} {d.day}'

def paper():
    im = Image.new('RGB', (W, H), PAPER); d = ImageDraw.Draw(im)
    for y in range(40, H, 32): d.line([(0, y), (W, y)], RULE, 1)   # ledger lines
    d.line([(640, 0), (640, H)], '#e8b8ae', 2)                      # the margin
    d.text((GX + 2, 30), 'the org chart', INK, F_HEAD); t = 'ten departments · 130 desks'; d.text((GX + 480 - d.textlength(t, F_HEAD), 30), t, MUTED, F_HEAD)
    for i in range(DAYS):
        x, y = cell(i); d.rectangle([x, y, x + CELL - 1, y + CELL - 1], '#efe5d0', '#d8ccb3')
    return im
BLANK = paper()
_chart = [BLANK.copy(), 0]
def chart(k):
    """the paper with the first k Nouns already at their desks. only ever grows, so it is kept."""
    if k < _chart[1]: _chart[0], _chart[1] = BLANK.copy(), 0
    while _chart[1] < k: _chart[0].paste(MINI[_chart[1]], cell(_chart[1])); _chart[1] += 1
    return _chart[0]

ease = lambda x: 1 - (1 - min(1, max(0, x))) ** 3
smooth = lambda x: (lambda v: v * v * (3 - 2 * v))(min(1, max(0, x)))
def faded(color, a):
    c, p = (tuple(int(s[i:i + 2], 16) for i in (1, 3, 5)) for s in (color, PAPER)); return tuple(round(p[i] + (c[i] - p[i]) * a) for i in range(3))

def typed(d, xy, text, f, color, t, start, rate=22):
    """a line that types itself from `start`, with the key still down on the last letter"""
    k = int((t - start) * rate)
    if k > 0: d.text(xy, text[:k], color, f)
    return start + len(text) / rate + .35

def frame(t):
    if t < INTRO:
        im = BLANK.copy(); d = ImageDraw.Draw(im); a = 1 - smooth((t - 13.9) / .9); ink, mut, red = faded(INK, a), faded(MUTED, a), faded(RED, a)
        s = typed(d, (BX, 150), 'roll call.', F_BIG, ink, t, .6, 9)
        s = typed(d, (BX, 290), 'everybody who worked at', F_LINE, ink, t, s); s = typed(d, (BX, 336), 'the office in 2026.', F_LINE, ink, t, s - .2)
        s = typed(d, (BX, 420), 'one Noun a day', F_LINE, ink, t, s + .3); s = typed(d, (BX, 466), 'since august 24.', F_LINE, ink, t, s - .2)
        typed(d, (BX, 560), 'say "here" when you see your day.', F_SMALL, red, t, s + .4, 26)
        return im
    if t < OUTRO:
        i = int((t - INTRO) / EACH); u = t - INTRO - i * EACH; n = N[i]; im = chart(i).copy(); d = ImageDraw.Draw(im)
        go = smooth((u - 1.95) / .5)        # the walk to the desk
        cx, cy = cell(i)
        if go > 0:
            s = round(BS + (CELL - BS) * go); x = round(BX + (cx - BX) * go); y = round(BY + (cy - BY) * go)
            im.paste(BIG[i].resize((s, s), Image.NEAREST if s > 120 else Image.BOX), (x, y))
        else:
            k = ease(u / .28); x = round(BX - 90 * (1 - k)); hop = round(-10 * max(0, 1 - abs(u - .34) / .12)) if u > .22 else 0
            d.rectangle([x + 10, BY + 10, x + BS + 9, BY + BS + 9], faded('#cdbf9f', k)); im.paste(BIG[i] if k >= 1 else Image.blend(BLANK.crop((x, BY + hop, x + BS, BY + hop + BS)), BIG[i], k), (x, BY + hop))
            d.rectangle([cx - 3, cy - 3, cx + CELL + 2, cy + CELL + 2], outline=RED, width=3)     # the desk that is waiting
        a = min(ease(u / .3), 1 - smooth((u - 1.9) / .35)); ink, mut, red = faded(INK, a), faded(MUTED, a), faded(RED, a)
        d.text((BX, 536), f'day {n["day"]}', ink, F_DAY); w = when(n); d.text((BX + BS - d.textlength(w, F_DATE), 566), w, mut, F_DATE)
        d.text((BX, 610), n['title'], red, F_TITLE); d.text((BX, 660), n['traits'].lower(), mut, F_TRAIT)
        return im
    v = t - OUTRO; im = BLANK.copy(); d = ImageDraw.Draw(im)
    for i in range(DAYS):   # a wave goes round the room
        x, y = cell(i); p = (v * 1.6 - (i % 10) * .12 - (i // 10) * .09) % 5.0; im.paste(MINI[i], (x, y - round(7 * max(0, 1 - abs(p - .25) / .25))))
    a = 1 - smooth((v - 19.2) / .8); ink, mut, red = faded(INK, a), faded(MUTED, a), faded(RED, a)
    s = typed(d, (BX, 120), '130 days.', F_BIG, ink, v, .5, 9); s = typed(d, (BX, 226), '130 Nouns.', F_BIG, ink, v, s, 9)
    s = typed(d, (BX, 370), 'nobody was late.', F_LINE, red, v, s + .3)
    s = typed(d, (BX, 470), 'day 131 is the first one of 2027.', F_SMALL, ink, v, s + .8, 26)
    typed(d, (BX, 610), 'officenoun.xyz/org', F_SMALL, mut, v, s + .5, 26)
    return im

if __name__ == '__main__':
    if sys.argv[2] == 'at':
        ts = [float(x) for x in sys.argv[3:-1]]; sheet = Image.new('RGB', (W * min(2, len(ts)), H * ((len(ts) + 1) // 2)))
        for k, t in enumerate(ts): sheet.paste(frame(t), (W * (k % 2), H * (k // 2)))
        sheet.save(sys.argv[-1]); sys.exit()
    out = sys.argv[3]; ff = os.environ.get('FFMPEG', 'ffmpeg'); t0 = time.time()
    p = subprocess.Popen([ff, '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv',
                          '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'medium', '-crf', '19', '-maxrate', '2800k', '-bufsize', '5600k', '-g', '90', '-keyint_min', '90', '-sc_threshold', '0', '-bf', '2',
                          '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-video_track_timescale', '90000', out + '.tmp.mp4'], stdin=subprocess.PIPE)
    for k in range(T * FPS):
        p.stdin.write(frame(k / FPS).tobytes())
        if k % 1800 == 0: print(k, round(k / max(.01, time.time() - t0)), 'fps', flush=True)
    p.stdin.close(); assert p.wait() == 0; os.replace(out + '.tmp.mp4', out); print(out, os.path.getsize(out) // 1000, 'kB', round(time.time() - t0), 's')
