"""a midnight's own reel, starting on it.
   python3 night.py still OFFSET SECONDS out.png [...] [--notes notes.json]     OFFSET as in map.py: 8 is shanghai, -8 is us
   python3 night.py reel OFFSET name [--notes notes.json]                        -> /tmp/y27/name.mp4 and name.wav
   python3 night.py check                                                       el segundo: nobody in front of anybody
   python3 night.py words                                                        every line of every reel, wrapped as drawn
   (air.py makes these into channel reels)"""
import sys, math, json, hashlib, re
from datetime import datetime
from lib import *
from places import midnights
import ready
import sound, soundfile as sf

G = json.load(open(HERE + '/grid.json'))
PEOPLE = {float(k): v for k, v in json.load(open(HERE + '/people.json')).items()}
LINES = json.load(open('/tmp/wk/y27/lines.json'))
NAMES = midnights()
ORDER = sorted(NAMES, reverse=True)
ANYWHERE = json.load(open(HERE + '/anywhere.json'))
OURS = ["it got here. we'd saved it a chair.", "everybody else went first, to check it was all right.", "so this is it. it looks good on us."]     # el segundo's own, in place of anywhere's
SHARED = [o for o in ORDER if o not in (-8, -11)]                              # the midnights that borrow from anywhere.json
ROOM = 930                                                                     # how wide words can be in somebody's bubble


def borrowed(at):
    """three from anywhere, by place in the order. neighbours never share; the extra step each time round changes who goes together"""
    p = SHARED.index(at); return [ANYWHERE[(3 * p + p // 8 + k) % len(ANYWHERE)] for k in range(3)]


def chinese(t): return any('\u2e80' <= c <= '\uffef' for c in t)


def wrap_zh(t, z, room):
    """chinese has no spaces. break between characters (never inside a number, never before a full stop), after a comma if it can"""
    bits = re.findall(r'[A-Za-z0-9.]+[,。，、：；！？]?|.[,。，、：；！？”）]*', t)
    if width(t, z) <= room: return [t]
    two = [(''.join(bits[:i]), ''.join(bits[i:])) for i in range(1, len(bits))]
    a, b = min(two, key=lambda q: max(width(q[0], z), width(q[1], z)) - (260 if q[0][-1] in '。，、' else 0))
    if max(width(a, z), width(b, z)) <= room: return [a, b]
    out = ['']
    for bit in bits:
        if out[-1] and width(out[-1] + bit, z) > room: out.append('')
        out[-1] += bit
    return out


def wrap_any(t, z, room):
    if chinese(t): return wrap_zh(t, z, room)
    greedy = ['']                                                              # wrap() tries every way there is; not for a long note
    for w in t.split(' '):
        if greedy[-1] and width(greedy[-1] + ' ' + w, z) > room: greedy.append(w)
        else: greedy[-1] = (greedy[-1] + ' ' + w).strip()
    return greedy if len(greedy) > 4 else list(wrap(t, z, room))


def bubble_words(t, top, room, low, most):
    """the biggest size from top at which t takes no more than `most` lines"""
    z = top
    while z > low and (len(wrap_any(t, z, room)) > most or max(width(l, z) for l in wrap_any(t, z, room)) > room): z -= 2
    return z, wrap_any(t, z, room)
MX, MY, CELL = 40, 112, 5
LAND = np.array([[99. if z is None else z for z in row] for row in G['lines']], np.float32)
ROWS, COLS = LAND.shape
GAP = np.ones((ROWS * CELL, COLS * CELL), np.uint8); GAP[CELL - 1::CELL] = 0; GAP[:, CELL - 1::CELL] = 0


def at_map(lon, lat): return MX + (lon + 180) / G['step'] * CELL, MY + (G['top'] - lat) / G['step'] * CELL


def pct_of(k):
    """never typed by hand"""
    p = 100 * sum(v for o, v in PEOPLE.items() if o >= k) / sum(PEOPLE.values())
    return p


def say_pct(p):
    """never typed by hand; too little to have a figure is 'a few', and all of it is 'everybody'"""
    return 'nobody' if p <= 0 else 'a few' if p < .05 else 'everybody' if p > 99.99 else f'{p:.0f}%' if 1 <= p < 99 else f'{int(p * 10) / 10}%' if p > 99 else f'{p:.1f}%'


def fit(t, z, room, w=700, low=40):
    while z > low and width(t, z, w) > room: z -= 2
    return z


def stranger(name, where):
    """somebody's noun, the same every time"""
    h = hashlib.sha256(f'{name}|{where}'.encode()).digest()
    heads = sorted(k for k in PART['heads'] if k not in LEFT_OUT)
    bodies = sorted(PART['bodies']); glasses = sorted(k[7:] for k in PART['glasses'] if k.startswith('square-'))
    return heads[int.from_bytes(h[:2], 'big') % len(heads)], bodies[h[2] % len(bodies)], glasses[h[3] % len(glasses)]


SPEAKERS = [('mug', 'green', 'blue'), ('index-card', 'computerblue', 'red'), ('stapler', 'red', 'black'), ('goldfish', 'gold', 'black'), ('pillow', 'green', 'blue-med-saturated'), ('watch', 'gold', 'black')]
# twenty of everybody: whole nouns, at twice
CROWD = 'mug stapler frog ducky toaster watch owl pillow goldfish couch pufferfish index-card calendar piano cone tuba pizza cat crown faberge'.split()
BODIES = 'red computerblue green gold teal-light redpinkish purple orange'.split()
TWENTY = [Noun(h, BODIES[i % 8], ('black', 'red', 'blue')[i % 3], z=2) for i, h in enumerate(CROWD)]
SMALLHATS = [Sp(cv2.resize(h.rgba, (35, 40), interpolation=cv2.INTER_AREA)) for h in ready.HATS]
def silhouette(n):
    a = n.sp.rgba.copy(); a[:, :, :3] = rgb('#5570b8'); return Sp(a)
UNLIT = [silhouette(n) for n in TWENTY]


class Night:
    def __init__(s, at, notes=()):
        s.at = at; s.names = NAMES[at]; s.where = s.names[0]; s.notes = list(notes)[:4]
        i = ORDER.index(at); s.next = ORDER[i + 1] if i + 1 < len(ORDER) else None
        s.before = pct_of(ORDER[i - 1]) if i else 0.; s.after = pct_of(at)
        new = np.argwhere(LAND == at); s.new = new[np.lexsort((new[:, 0], -new[:, 1]))]            # east first
        s.owl = Noun('owl', 'computerblue', 'red', z=4)
        own = LINES[str(int(at) if at == int(at) else at)]
        more = OURS if at == -8 else [] if at == -11 else borrowed(at)
        s.lines = [(e, own['zh'][i] if at == 8 else None) for i, e in enumerate(own['en'])] + [(e, None) for e in more]      # each said once
        s.cache = {}
        s.mid = 180 if at in (13.75, 8.75, 5.75) else 0
        end = DUR - s.mid; queue = list(s.notes); n = len(s.lines)
        if at == -11:                                                          # that's everybody, and then quiet
            plan = [('line', 0, 16), ('line', 1, 16), ('pct', 0, 24), ('hush', 0, end - 86)]
        else:
            spare = end - 30 - 15 * len(queue); fill = ['pct'] + (['next'] if s.next is not None else [])
            if spare / (3 * n) >= 9: kinds = [(k, i) for i in range(n) for k in ['line'] + fill]
            else: kinds = [q for i in range(n) for q in (('line', i), (fill[i % len(fill)], i))]
            plan = [(k, i, spare / len(kinds)) for k, i in kinds]
        s.turns = []; t = 30.0
        for kind, arg, long in plan:
            s.turns.append((t, long, kind, arg)); t += long
            if queue: s.turns.append((t, 15.0, 'note', queue.pop(0))); t += 15

    def map(s, lit):
        """the world with the first `lit` of tonight's squares gone over"""
        if lit in s.cache: return s.cache[lit]
        state = np.zeros((ROWS, COLS), np.uint8); state[LAND != 99] = 1; state[(LAND > s.at) & (LAND != 99)] = 2
        r = s.new[:lit]; state[r[:, 0], r[:, 1]] = 3
        if 0 < lit < len(s.new): front = r[r[:, 1] <= r[-1, 1] + 2]; state[front[:, 0], front[:, 1]] = 4
        pal = np.array([rgb(DEEP), rgb(BLUE), rgb(SUN), rgb(CREAM), (255, 255, 255)], np.uint8)
        big = np.repeat(np.repeat(pal[state], CELL, 0), CELL, 1)
        im = np.zeros((H, W, 3), np.uint8); im[:] = rgb(DEEP)
        cv2.copyTo(big, GAP, im[MY:MY + ROWS * CELL, MX:MX + COLS * CELL])
        if len(s.cache) > 4: s.cache.clear()
        s.cache[lit] = im; return im

    # ---- the gold
    def squares(s, im, t, seed=7, n=150):
        r = np.random.default_rng(seed)
        ang = r.random(n) * 2 * np.pi; sp = 180 + r.random(n) * 720; size = r.integers(9, 24, n); c = r.integers(0, 4, n); born = (r.random(n) * 3) ** 1.6
        for i in range(n):
            u = t - born[i]
            if u < 0: continue
            x = int(640 + math.cos(ang[i]) * sp[i] * u * .8); y = int(360 + math.sin(ang[i]) * sp[i] * u * .55 + 70 * u * u); z = int(size[i])
            if -z < x < W and -z < y < H: im[max(0, y):y + z, max(0, x):x + z] = rgb((CREAM, CORAL, PAPER, MINT)[c[i]])

    def gold(s, t):
        im = np.zeros((H, W, 3), np.uint8); im[:] = rgb(SUN)
        s.squares(im, t)
        lines = s.gold_words()
        boxes = [font(z).getbbox(a, anchor='ls') for a, z in lines]
        gap = 40; tall = sum(b[3] - b[1] for b in boxes) + gap * (len(lines) - 1); y = 360 - tall / 2
        for (a, z), b in zip(lines, boxes):
            text(a, z, DEEP).on(im, 640, y - b[1], 'm'); y += b[3] - b[1] + gap
        return im

    def gold_words(s):
        name = s.where + '.'
        lines = [(n, fit(n, 400, 1190)) for n in [name]]
        if lines[0][1] < 220 and ' ' in name:                                    # a long one goes over two lines
            two = wrap(name, 200, 1190)
            if len(two) == 1: w = name.split(' '); two = [' '.join(w[:-1]), w[-1]]
            z = min(fit(n, 250, 1190) for n in two); lines = [(n, z) for n in two]
        if s.at != 14: lines = [(f"it's 2027 in", fit("it's 2027 in", 230 if len(lines) == 1 else 170, 1190))] + lines
        return lines

    def home(s, t):
        """el segundo: everybody who's been getting ready, all at once"""
        im = np.zeros((H, W, 3), np.uint8); im[:] = rgb(SUN)
        s.squares(im, t, 11, 110)
        im[392:] = rgb(NAVY); im[392:402] = rgb(CORAL)                                # a floor for everybody to stand out against
        for i, (x0, sp) in enumerate(((56, 95), (1214, 120), (96, 70), (1182, 82), (1248, 64))):
            ready.BALL[i % 5, 30].on(im, x0 - 40, 800 - sp * ((t + i * .9) % 9) - 44)
        text("it's 2027.", 210, DEEP, sp=-.02).on(im, 640, 172, 'm')
        text("it's us.", 236, RED, sp=-.02).on(im, 640, 366, 'm')
        for k, x, y, noun in s.party(t):
            noun.on(im, x, y)
            if k in [w for w, *_ in ready.WEAR]:
                cx, top = noun.crown(x, y, 36); h = SMALLHATS[[w for w, *_ in ready.WEAR].index(k)]; h.on(im, cx - h.w // 2, top - h.h)
        return im

    def party(s, t):
        who = ready.WHO
        rows = (['pillow', 'card', 'duckl', 'owl', 'duckr', 'fish', 'frog'], ['toaster', 'couch', 'stapler', 'mug', 'watch', 'puff'])
        for r, row in enumerate(rows):
            for i, k in enumerate(row):
                x = 640 + (i - (len(row) - 1) / 2) * 178; jump = 18 * abs(math.sin(t * 4.4 + i * 1.3 + r * 2))
                yield k, x, (538 if r == 0 else 716) - jump, Noun(*who[k], z=5)

    # ---- the map and what's under it
    def corner(s, im):
        text('@officenoun', 40, CREAM).on(im, W - 34, 48, 'r'); text('officenoun.xyz/2027', 40, CREAM, 500).on(im, W - 34, 96, 'r')

    def us(s, im):
        x, y = at_map(-118.4, 33.9); x, y = int(x), int(y)
        cv2.rectangle(im, (x - 6, y - 6), (x + 6, y + 6), rgb(MINT), 3)
        s.owl.on(im, x - 74, y + 44)
        lines, c, top = s.us_words()
        if s.at <= -8: w = int(width('us.', 40) / 2) + 10; im[top - 34:top + 10, x - 74 - w:x - 74 + w] = rgb(DEEP)      # gold words on gold land need a gap round them
        for i, l in enumerate(lines):
            for dx, dy in ((-3, 0), (3, 0), (0, -3), (0, 3), (-2, -2), (2, 2), (-2, 2), (2, -2)): text(l, 40, DEEP).on(im, x - 74 + dx, top + 42 * i + dy, 'm')
            text(l, 40, c).on(im, x - 74, top + 42 * i, 'm')

    def us_words(s):
        x, y = at_map(-118.4, 33.9); x, y = int(x), int(y); h = s.at + 8
        if h <= 0: lines, c = ('us.',), SUN
        else:
            when = 'half an hour' if h == .5 else 'an hour' if h == 1 else f"{int(h)}{ {.25: '¼', .5: '½', .75: '¾'}.get(h % 1, '')} hours"
            lines, c = ('us,', f'in {when}'), SKY
        nx, ny = MX + np.median(s.new[:, 1]) * CELL, MY + np.median(s.new[:, 0]) * CELL
        top = y - 70 if len(s.new) < 60 and x - 230 < nx < x + 40 and y + 30 < ny < y + 170 else y + 88      # tonight's squares are under the words
        if top < y: top = y - 84 - 42 * (len(lines) - 1) - 8                            # above the owl's head, never on it
        return lines, c, top

    def ring(s, im, r):
        """where to look, when tonight's squares are only a few"""
        ys, xs = s.new[:, 0], s.new[:, 1]; cv2.circle(im, (int(MX + np.median(xs) * CELL), int(MY + np.median(ys) * CELL)), int(r), rgb(PAPER), 4, cv2.LINE_AA)

    def bubble(s, im, x, y, w, h, fill, tail_y):
        def d(c):
            rect(c, 24, 0, w, h, fill, 26); poly(c, [(0, tail_y), (26, tail_y - 18), (26, tail_y + 18)], fill)
        ready.shape(w + 24, h, d).on(im, x - 24, y)

    def waiting(s, t):
        """three minutes to go, somewhere in particular"""
        left = max(1, math.ceil(s.mid - t - 1e-6))
        im = s.map(0).copy()
        k = .5 + .5 * math.cos(t * 2 * math.pi)                                     # tonight's squares, breathing
        c = tuple(int(a * k + b * (1 - k)) for a, b in zip(rgb(PAPER), rgb(SKY)))
        big = np.zeros((ROWS, COLS), np.uint8); big[s.new[:, 0], s.new[:, 1]] = 255
        big = np.repeat(np.repeat(big, CELL, 0), CELL, 1) * GAP
        im[MY:MY + ROWS * CELL, MX:MX + COLS * CELL][big > 0] = c
        s.ring(im, 26 + 14 * (1 - k))
        s.us(im); s.corner(im)
        head, z = s.head_words(True); text(head, z, CREAM, sp=-.01).on(im, 40, 84)
        clock = f'{left // 60}:{left % 60:02d}'; z = 172 if left > 10 else 190
        dw = max(width(d, z) for d in '0123456789') - 4; ws = [width(c, z) if c == ':' else dw for c in clock]; x = 640 - sum(ws) / 2
        for c, w in zip(clock, ws): text(c, z, SUN if left > 10 else CORAL).on(im, x + w / 2, 702 - (12 if c == ':' else 0), 'm'); x += w
        return im

    def note_words(s, n):
        z, L = bubble_words(n['note'], 70, 880, 46, 2)
        if len(L) > 2: z, L = bubble_words(n['note'], 52, 880, 46, 3)
        return z, L, f"{n['name'].strip()}, in {n['where'].strip()}:"

    def say_words(s, line):
        """two lines if they can be, or three in a taller bubble: size, lines, the bubble's top and height"""
        z, L = bubble_words(line, 62, ROOM, 46, 2)
        if len(L) <= 2: return z, L, 556, 156
        z, L = bubble_words(line, 50, ROOM, 44, 3); return z, L, 516, 196

    def pct_words(s):
        big = say_pct(s.after); return '2027, so far:', big, 'people' if big == 'a few' else '' if big == 'everybody' else 'of everybody'

    def next_words(s, clock):
        lead = f'next: {NAMES[s.next][0]}, in'
        spaced = lambda q: [width(c, q) if c == ':' else max(width(d, q) for d in '0123456789') - 3 for c in clock]
        ws = spaced(124); cw = sum(ws); z = fit(lead, 68, 1180 - cw - 30, low=30)
        if z >= 56: return lead, z, spaced(124), 680
        return lead, fit(lead, 60, 1190), spaced(108), 710                        # a long name has the line to itself

    def head_words(s, soon=False):
        t = f"{'nearly' if soon else chr(105) + 't' + chr(39) + 's'} 2027 in {s.where}."; return t, fit(t, 72, 790, low=44)

    def frame(s, t):
        if s.mid:
            if t < s.mid: return s.waiting(t)
            t -= s.mid
        if t < 8: return s.home(t) if s.at == -8 else s.gold(t)
        rolling = seg(t, 9, 26)
        im = s.map(int(round(len(s.new) * rolling)) if t < 26 else len(s.new)).copy()
        if len(s.new) < 60 and t >= 10: s.ring(im, 26 + 30 * max(0, 1 - (t - 10) / .6))
        s.us(im); s.corner(im)
        if t < 30:
            p = say_pct(s.before + (s.after - s.before) * rolling)
            if p == 'a few': tail = 'people'
            elif p == 'everybody': tail = ''
            else: tail = 'of everybody'
            text(p, 112, SUN, sp=-.03).on(im, 40, 96); text(tail, 48, CREAM).on(im, 40 + width(p, 112, sp=-.03) + 24, 94)
            each = 18.0 / len(s.names); j = int((t - 11) / each)
            if j >= 0:
                name = s.names[min(j, len(s.names) - 1)] + '.'; z = fit(name, 132, 1200)
                text(name, z, CREAM, sp=-.02).on(im, 640, 686, 'm')
            return im
        head, z = s.head_words(); text(head, z, CREAM, sp=-.01).on(im, 40, 84)
        start, long, kind, arg = next(q for q in s.turns if q[0] <= t < q[0] + q[1])
        if kind == 'line':
            en, zh = s.lines[arg]
            line_ = zh if zh and t - start >= long / 2 else en
            Noun(*SPEAKERS[(ORDER.index(s.at) + arg) % len(SPEAKERS)], z=6).on(im, 130, 716)
            z, L, top, high = s.say_words(line_)
            s.bubble(im, 258, top, 992, high, NAVY, 644 - top)
            for j, l in enumerate(L): text(l, z, CREAM).on(im, 286, top + high / 2 + z * .34 + (j - (len(L) - 1) / 2) * z * 1.14)
        elif kind == 'note':
            n = arg
            Noun(*stranger(n['name'], n['where']), z=8).on(im, 148, 716)
            z, L, who = s.note_words(n)
            s.bubble(im, 300, 450, 950, 262, PAPER, 184)
            text(who, fit(who, 44, 890), RED).on(im, 334, 508)
            for j, l in enumerate(L): text(l, z, NAVY).on(im, 334, 624 + z * .1 + (j - (len(L) - 1) / 2) * z * 1.16)
        elif kind == 'pct':
            lead, big, tail = s.pct_words()
            total = width(lead, 52) + width(big, 92) + (width(tail, 52) + 20 if tail else 0) + 20; x = 640 - total / 2
            for a, z, c in ((lead, 52, CREAM), (big, 92, SUN), (tail, 52, CREAM)): text(a, z, c).on(im, x, 636); x += width(a, z) + 20
            lit = s.after / 5
            for i, (on, off) in enumerate(zip(TWENTY, UNLIT)):
                x = 40 + i * 60; off.on(im, x, 652)
                top, bot = on.box[1], on.box[3]; k = clip(lit - i) * clip((t - start) * 4 - i * .35 + 1)
                cut = int(round((bot - k * (bot - top)) / 2) * 2)
                if cut < bot: Sp(on.sp.rgba[cut:]).on(im, x, 652 + cut)
        elif kind == 'next':
            left = max(0, math.ceil((s.at - s.next) * 3600 - t - 1e-6))
            clock = f'{left // 3600}:{left % 3600 // 60:02d}:{left % 60:02d}' if left >= 3600 else f'{left // 60}:{left % 60:02d}'
            lead, z, ws, base = s.next_words(clock); cw = sum(ws)
            if base == 680: x = 640 - (width(lead, z) + cw + 30) / 2; text(lead, z, CREAM).on(im, x, 678); x += width(lead, z) + 30
            else: text(lead, z, CREAM).on(im, 640, 612, 'm'); x = 640 - cw / 2
            for c, w in zip(clock, ws):                                          # each figure in its own place
                text(c, 124 if base == 680 else 108, SUN).on(im, x + w / 2, base - (8 if c == ':' else 0), 'm'); x += w
        return im


def reel(at, slug, notes=(), crf=29):
    N = Night(at, notes); i = ORDER.index(at)
    y = sound.night((i % 7) - 3, N.mid, seed=100 + i)
    f = f'/tmp/y27/{slug}.wav'; sf.write(f, y, sound.SR, subtype='PCM_16')
    film(lambda n: N.frame(n / FPS), 0, DUR * FPS, f'/tmp/y27/{slug}.mp4', f, crf=crf)


def words(notes=()):
    """every line of every reel, as it'll be drawn. anything past its box stops it."""
    bad, used = [], {}
    def ok(c, what):
        if not c: bad.append(what)
    def inside(t, z, room, where, sp=0.): ok(width(t, z, sp=sp) <= room, f'{where}: {t!r} at {z} is {width(t, z, sp=sp):.0f} of {room}'); return f'[{z}] {t}'
    before = []
    for i, at in enumerate(ORDER):
        N = Night(at, notes); print(f"\n== r{45 + i}  {at:+g}  {N.where}")
        g = N.gold_words() if at != -8 else [("it's 2027.", 210), ("it's us.", 236)]
        print('  gold :', ' / '.join(inside(t, z, 1190, N.where) for t, z in g))
        ok(sum(font(z).getbbox(t, anchor='ls')[3] - font(z).getbbox(t, anchor='ls')[1] for t, z in g) + 40 * (len(g) - 1) <= 710, N.where + ': gold too tall')
        for soon in ([True] if N.mid else []) + [False]:
            t, z = N.head_words(soon); print('  head :', inside(t, z, 830, N.where, sp=-.01))
        lines, _, top = N.us_words(); x = at_map(-118.4, 33.9)[0] - 74
        for k, l in enumerate(lines): ok(x - width(l, 40) / 2 >= 3 and 0 < top + 42 * k < 715, f'{N.where}: us label off the page')
        print('  map  :', ' '.join(lines), '|', ' '.join(inside(n + '.', fit(n + '.', 132, 1200), 1200, N.where, sp=-.02) for n in N.names))
        mine = []
        for en, zh in N.lines:
            for t in (en, zh) if zh else (en,):
                z, L, top, high = N.say_words(t); mine.append(t)
                ok(len(L) <= 3 and len(L) * z * 1.14 <= high - 12 and max(width(l, z) for l in L) <= ROOM and ''.join(L).replace(' ', '') == t.replace(' ', ''), f'{N.where}: {t!r} does not fit')
                print(f'  says : [{z}] ' + '  |  '.join(L))
        ok(len(set(mine)) == len(mine), N.where + ': a line comes back')
        ok(not set(mine) & set(before), N.where + ': shares with the one before'); before = mine
        ok(sorted(a for _, _, k, a in N.turns if k == 'line') == list(range(len(N.lines))), N.where + ': a line not said once')
        for t in mine:
            if t in ANYWHERE: used[t] = used.get(t, 0) + 1
        ok(not (at == 14 and any('owl' in t for t in mine)), 'the owl is in kiritimati')
        ok(not (at in (-8, -11) and set(mine) & set(ANYWHERE)), N.where + ': has an anywhere line')
        lead, big, tail = N.pct_words(); w = width(lead, 52) + width(big, 92) + width(tail, 52) + 60; ok(w <= 1220, N.where + ': share too wide'); print('  share:', lead, big, tail)
        if N.next is not None:
            left = int((at - N.next) * 3600); clock = f'{left // 3600}:{left % 3600 // 60:02d}:{left % 60:02d}' if left >= 3600 else f'{left // 60}:{left % 60:02d}'
            lead, z, ws, base = N.next_words(clock); w = width(lead, z) + (sum(ws) + 30 if base == 680 else 0); ok(w <= 1200 and sum(ws) <= 1200, N.where + ': next too wide')
            print(f'  next : [{z}] {lead} {clock}' + ('' if base == 680 else '   (two lines)'))
        for n in N.notes:
            z, L, who = N.note_words(n); ok(width(who, fit(who, 44, 890)) <= 890, 'name too long: ' + who); ok(len(L) <= 3 and max(width(l, z) for l in L) <= 880 and ''.join(L).replace(' ', '') == n['note'].replace(' ', ''), 'note too long: ' + n['note'])
            print(f'  note : {who} [{z}] ' + '  |  '.join(L))
    print(f"\nanywhere lines used {min(used.values())} to {max(used.values())} times each, {len(used)} of {len(ANYWHERE)}")
    print('PROBLEMS:' if bad else 'nothing runs past its box.', *sorted(set(bad)), sep='\n  ')
    return not bad


def check():
    N = Night(-8); bad = 0
    for n in range(0, 240, 2):
        im = [(k, int(x) - 80, int(y) - 160, nn) for k, x, y, nn in N.party(n / 30)]
        for i, (a, ax, ay, na) in enumerate(im):
            for b, bx, by, nb in im[i + 1:]:
                x0, y0, x1, y1 = max(ax, bx), max(ay, by), min(ax, bx) + 160, min(ay, by) + 160
                if x1 > x0 and y1 > y0: bad += int((na.sp.m[y0 - ay:y1 - ay, x0 - ax:x1 - ax].astype(bool) & nb.sp.m[y0 - by:y1 - by, x0 - bx:x1 - bx].astype(bool)).sum() > 0)
    print(bad, 'overlaps')


if __name__ == '__main__':
    cv2.setNumThreads(1); a = sys.argv[1:]; notes = []
    if '--notes' in a: i = a.index('--notes'); notes = json.load(open(a[i + 1])); del a[i:i + 2]
    if a[0] == 'check': check()
    elif a[0] == 'words': sys.exit(0 if words(notes) else 1)
    elif a[0] == 'reel': reel(float(a[1]), a[2], notes)
    elif a[0] == 'still':
        N = Night(float(a[1]), notes)
        for t, o in zip(a[2::2], a[3::2]): save(o, N.frame(float(t)))
