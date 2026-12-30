"""what both kinds of midnight reel share: whole Nouns, Jost, flat shapes, blitting, encoding. everything is RGB."""
import os, sys, math, subprocess, functools
HERE = os.path.dirname(os.path.abspath(__file__))
sys.dont_write_bytecode = True
sys.path[:0] = [HERE, '/tmp/live/renderer', '/tmp/live/renderer/receipts']
import numpy as np, cv2, cairocffi as cairo
_cwd = os.getcwd(); os.chdir('/tmp/live/renderer'); import folk; os.chdir(_cwd)      # folk reads its parts from where it lives
from PIL import Image, ImageDraw, ImageFont

W, H, FPS, DUR = 1280, 720, 30, 360
NAVY, DEEP, CREAM, SUN, CORAL, MINT, PINK, RED, PAPER, SKY, BLUE = '#13204d', '#0b1533', '#ffeecb', '#ffb81f', '#ff5f3f', '#79d3bd', '#ff9fb0', '#c92c12', '#fbf8f0', '#8fb4ff', '#33488f'
rgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
clip = lambda v, a=0., b=1.: max(a, min(b, v))
ease = lambda k: k * k * (3 - 2 * k)
seg = lambda t, a, b: ease(clip((t - a) / (b - a)))
FONT = '/home/claude/pc-two/public/printer/type/jost-%d.ttf'
PART = {k: {p['filename'].split('-', 1)[1]: p for p in v} for k, v in folk.IMGS.items()}
# the office's own rule, and nobody unwell, drinking or alight
LEFT_OUT = set('void bomb chainsaw beer wine wine-barrel weed pill pipe peyote scorpion undead skeleton-hat trashcan toiletpaper-full goldcoin glasses-big'.split())


class Sp:
    """a picture with see-through in it, ready to be put down many times"""
    def __init__(s, a):
        s.h, s.w = a.shape[:2]; al = a[:, :, 3]; s.rgba = a
        s.hard = bool(((al == 0) | (al == 255)).all())
        if s.hard: s.c, s.m = a[:, :, :3].copy(), al.copy()
        else: s.a = al[:, :, None].astype(np.uint16); s.c = a[:, :, :3].astype(np.uint16) * s.a; s.i = 255 - s.a

    def on(s, im, x, y):
        x, y = int(round(x)), int(round(y)); x0, y0, x1, y1 = max(0, x), max(0, y), min(im.shape[1], x + s.w), min(im.shape[0], y + s.h)
        if x1 <= x0 or y1 <= y0: return
        a, b = slice(y0 - y, y1 - y), slice(x0 - x, x1 - x); r = im[y0:y1, x0:x1]
        if s.hard: cv2.copyTo(s.c[a, b], s.m[a, b], r)
        else: r[:] = ((r * s.i[a, b] + s.c[a, b] + 127) // 255).astype(np.uint8)


_nouns = {}
def noun_px(head, body, glasses, acc=None):
    assert head not in LEFT_OUT, head
    gr = folk.grid([PART['bodies'][body]] + ([PART['accessories'][acc]] if acc else []) + [PART['heads'][head], PART['glasses']['square-' + glasses]])
    a = np.zeros((32, 32, 4), np.uint8)
    for y in range(32):
        for x in range(32):
            if gr[y][x]: a[y, x] = [int(gr[y][x][i:i + 2], 16) for i in (0, 2, 4)] + [255]
    return a


class Noun:
    """a whole noun at 32 z. put down by the middle of its feet. flip: looking the other way"""
    def __init__(s, head, body, glasses, z=6, flip=False):
        key = (head, body, glasses, z, flip)
        if key not in _nouns:
            a = noun_px(head, body, glasses); w = np.zeros((32, 32), np.uint8)
            for y, row in enumerate(folk.grid([PART['glasses']['square-' + glasses]])):
                for x, c in enumerate(row):
                    if c and c.lower() == 'ffffff': w[y, x] = 255
            if flip: a, w = a[:, ::-1].copy(), w[:, ::-1].copy()
            big = lambda q: np.repeat(np.repeat(q, z, 0), z, 1)
            ys, xs = np.nonzero(a[:, :, 3]); _nouns[key] = (Sp(big(a)), (xs.min() * z, ys.min() * z, (xs.max() + 1) * z, (ys.max() + 1) * z), big(w), a[:, :, 3])
        s.sp, s.box, s.whites, s.cells = _nouns[key]; s.z, s.size, s.head = z, 32 * z, head

    def at(s, x, feet): x, feet = int(round(x)), int(round(feet)); return (x - s.size // 2 + s.box[0], feet - s.size + s.box[1], x - s.size // 2 + s.box[2], feet - s.size + s.box[3])
    def on(s, im, x, feet): s.sp.on(im, int(round(x)) - s.size // 2, int(round(feet)) - s.size)
    def crown(s, x, feet, wide):
        """where something `wide` sits on the head without covering any of it: (middle, lowest it may come)"""
        cols = np.nonzero(s.cells[:19].any(0))[0]; mid = (cols.min() + cols.max() + 1) / 2; half = wide / s.z / 2
        span = s.cells[:, max(0, int(mid - half)):int(np.ceil(mid + half))]; top = int(np.argmax(span.any(1)))
        return int(round(x)) - s.size // 2 + int(mid * s.z), int(round(feet)) - s.size + top * s.z


def shape(w, h, draw, ss=1):
    """draw(ctx) in cairo, handed back as a Sp"""
    su = cairo.ImageSurface(cairo.FORMAT_ARGB32, int(w), int(h)); c = cairo.Context(su); draw(c); su.flush()
    a = np.frombuffer(su.get_data(), np.uint8).reshape(int(h), su.get_stride() // 4, 4)[:, :int(w)].copy()
    al = a[:, :, 3:].astype(np.float32); col = np.where(al > 0, a[:, :, 2::-1] * 255.0 / np.maximum(al, 1), 0)
    return Sp(np.dstack([np.clip(col, 0, 255).astype(np.uint8), a[:, :, 3]]))


def col(c, h, a=1.0): r, g, b = rgb(h); c.set_source_rgba(r / 255, g / 255, b / 255, a)
def rect(c, x, y, w, h, colr, r=0, a=1.0):
    col(c, colr, a)
    if r:
        c.new_sub_path(); c.arc(x + w - r, y + r, r, -math.pi / 2, 0); c.arc(x + w - r, y + h - r, r, 0, math.pi / 2); c.arc(x + r, y + h - r, r, math.pi / 2, math.pi); c.arc(x + r, y + r, r, math.pi, 1.5 * math.pi); c.close_path()
    else: c.rectangle(x, y, w, h)
    c.fill()
def poly(c, pts, colr, a=1.0):
    col(c, colr, a); c.move_to(*pts[0])
    for p in pts[1:]: c.line_to(*p)
    c.close_path(); c.fill()
def disc(c, x, y, r, colr, a=1.0): col(c, colr, a); c.arc(x, y, r, 0, 2 * math.pi); c.fill()
def line(c, pts, colr, width, a=1.0):
    col(c, colr, a); c.set_line_width(width); c.set_line_cap(cairo.LINE_CAP_ROUND); c.set_line_join(cairo.LINE_JOIN_ROUND); c.move_to(*pts[0])
    for p in pts[1:]: c.line_to(*p)
    c.stroke()


CJK = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
_has = set(__import__('fontTools.ttLib', fromlist=['TTFont']).TTFont(FONT % 700).getBestCmap())
_fonts, _texts = {}, {}
def font(z, w=700, t=''):
    """Jost, unless somebody's written in letters it hasn't got"""
    other = any(ord(c) not in _has for c in t); k = (z, w, other)
    if k not in _fonts: _fonts[k] = ImageFont.truetype(CJK, int(z * .94), index=2) if other else ImageFont.truetype(FONT % w, z)
    return _fonts[k]
@functools.lru_cache(maxsize=4096)
def width(s, z, w=700, sp=0.): return font(z, w, s).getlength(s) + sp * z * max(0, len(s) - 1)


class Text:
    """words, placed by their baseline: on(im, x, base, anchor) with anchor l, m or r"""
    def __init__(s, t, z, colr, w=700, sp=0.):
        f = font(z, w, t); s.wd = width(t, z, w, sp); pad = int(z * .2) + 4
        im = Image.new('L', (int(s.wd) + 2 * pad, int(z * 1.5))); d = ImageDraw.Draw(im); s.base, s.pad = int(z * 1.12), pad
        if sp:
            x = float(pad)
            for i, ch in enumerate(t): d.text((x, s.base), ch, font=f, fill=255, anchor='ls'); x += f.getlength(ch) + sp * z
        else: d.text((pad, s.base), t, font=f, fill=255, anchor='ls')
        a = np.array(im); o = np.zeros(a.shape + (4,), np.uint8); o[:, :, :3] = rgb(colr); o[:, :, 3] = a; s.sp = Sp(o)

    def on(s, im, x, base, anchor='l'):
        x -= {'l': 0, 'm': s.wd / 2, 'r': s.wd}[anchor]; s.sp.on(im, x - s.pad, base - s.base)


def text(t, z, colr, w=700, sp=0.):
    k = (t, z, colr, w, sp)
    if k not in _texts:
        if len(_texts) > 400: _texts.clear()
        _texts[k] = Text(t, z, colr, w, sp)
    return _texts[k]


@functools.lru_cache(maxsize=512)
def wrap(t, z, room, w=700):
    """as few lines as will do, evened up"""
    words = t.split(' ')
    def split(n):
        if n == 1: return [[t]]
        out = []
        def go(i, left, acc):
            if left == 1: out.append(acc + [' '.join(words[i:])]); return
            for j in range(i + 1, len(words) - left + 2): go(j, left - 1, acc + [' '.join(words[i:j])])
        go(0, n, []); return out
    for n in range(1, len(words) + 1):
        best = min(split(n), key=lambda L: max(width(l, z, w) for l in L))
        if max(width(l, z, w) for l in best) <= room: return best
    return words


CH = ['-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-profile:v', 'high', '-level', '4.0', '-preset', 'veryfast', '-crf', '25', '-maxrate', '4M', '-bufsize', '8M', '-bf', '0', '-g', '450', '-sc_threshold', '0', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709']   # show.CH: the channel's own settings


def film(frame, n0, n1, out, wav=None, wav_from=0., crf=25):
    """frames n0..n1 straight into ffmpeg, a key frame every six seconds"""
    cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-']
    if wav: cmd += ['-ss', str(wav_from), '-t', str((n1 - n0) / FPS), '-i', wav, '-c:a', 'aac', '-b:a', '96k']
    cmd += [*CH, '-crf', str(crf), '-force_key_frames', ','.join(str(k) for k in range(0, (n1 - n0) // FPS, 6)), '-movflags', '+faststart', out]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    try:
        for n in range(n0, n1): p.stdin.write(frame(n).data)
        p.stdin.close(); assert p.wait() == 0, 'ffmpeg failed'
    finally:
        if p.poll() is None: p.kill(); p.wait()


def save(path, im): cv2.imwrite(path, cv2.cvtColor(im, cv2.COLOR_RGB2BGR))
