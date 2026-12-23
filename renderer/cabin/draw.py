"""a cabin in the mountains, everything that keeps still. drawn twice the size and brought down, so the edges are soft. RGB."""
import sys, math
sys.dont_write_bytecode = True
sys.path.insert(0, '/tmp/live/renderer/fire')
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H = 1080, 1350
S = 2
J7 = '/home/claude/pc-two/public/printer/type/jost-700.ttf'
FX = 660                                                  # the middle of the fireplace
OP = (458, 770, 863, 1060)                                # its opening
MANTEL = 640
WIN = (58, 380, 388, 748)


def C(h, k=1.0):
    return tuple(min(255, int(int(h[i:i + 2], 16) * k)) for i in (1, 3, 5))


class Pen:
    """draws in final pixels on a canvas S times bigger"""
    def __init__(s, mode='RGB', fill=None):
        s.im = Image.new(mode, (W * S, H * S), fill if fill is not None else 0)
        s.d = ImageDraw.Draw(s.im)

    def _p(s, pts): return [(x * S, y * S) for x, y in pts]
    def poly(s, pts, c): s.d.polygon(s._p(pts), fill=c)
    def rect(s, x0, y0, x1, y1, c): s.d.rectangle((x0 * S, y0 * S, x1 * S, y1 * S), fill=c)
    def rr(s, x0, y0, x1, y1, r, c): s.d.rounded_rectangle((x0 * S, y0 * S, x1 * S, y1 * S), r * S, fill=c)
    def ell(s, cx, cy, rx, ry, c): s.d.ellipse(((cx - rx) * S, (cy - ry) * S, (cx + rx) * S, (cy + ry) * S), fill=c)
    def line(s, pts, c, w=2): s.d.line(s._p(pts), fill=c, width=max(1, int(w * S)), joint='curve')

    def soft(s, cx, cy, rx, ry, colour, alpha, blur):
        """a soft shadow or a soft light, only where something is already drawn if the canvas has alpha"""
        x0, y0 = int((cx - rx - blur * 2) * S), int((cy - ry - blur * 2) * S)
        w, h = int((rx + blur * 2) * 2 * S), int((ry + blur * 2) * 2 * S)
        m = Image.new('L', (w, h), 0)
        ImageDraw.Draw(m).ellipse((blur * 2 * S, blur * 2 * S, w - blur * 2 * S, h - blur * 2 * S), fill=int(255 * alpha))
        m = m.filter(ImageFilter.GaussianBlur(blur * S))
        if s.im.mode == 'RGBA':
            layer = Image.new('RGBA', (w, h), colour + (0,)); layer.putalpha(m)
            full = Image.new('RGBA', s.im.size); full.paste(layer, (x0, y0))
            s.im = Image.alpha_composite(s.im, full); s.d = ImageDraw.Draw(s.im)
        else:
            s.im.paste(Image.new('RGB', (w, h), colour), (x0, y0), m)

    def down(s):
        return np.array(s.im.resize((W, H), Image.LANCZOS))


def stone(p, pts, colour, r):
    """one stone: a rounded lump with a lit top and a shaded foot"""
    pts = np.array(pts, float)
    c = pts.mean(0)
    def ring(k, dy=0):
        q = c + (pts - c) * k
        out = []
        for i in range(len(q)):
            a, b = q[i], q[(i + 1) % len(q)]
            out += [tuple(a * .8 + b * .2 + (0, dy)), tuple(a * .2 + b * .8 + (0, dy))]
        return out
    p.poly(ring(1.0), C(colour, .72))
    p.poly(ring(.91, -2), C(colour, 1.0))
    p.poly(ring(.66, -4), C(colour, 1.09))
    for _ in range(9):
        x, y = c + r.normal(0, 1, 2) * (pts.max(0) - pts.min(0)) * .14
        p.ell(x, y, 2, 1.5, C(colour, r.choice((.84, 1.2))))


STONES = ('#a99c92', '#968a86', '#b4a294', '#8d8484', '#a89284', '#9d9690')


def room():
    """walls, ceiling, window frame, the fireplace and its mantel"""
    p = Pen('RGB', C('#8a5a38'))
    r = np.random.default_rng(12)
    # log walls
    for i, y in enumerate(range(300, 1070, 58)):
        base = ('#96623c', '#8c5a36', '#9d6841')[i % 3]
        p.rect(0, y, W, y + 58, C(base))
        p.rect(0, y + 4, W, y + 16, C(base, 1.13)); p.rect(0, y + 42, W, y + 53, C(base, .82)); p.rect(0, y + 53, W, y + 58, C('#4a2c1c'))
        for _ in range(16):
            x = r.integers(0, W); yy = y + r.integers(18, 40)
            p.line([(x, yy), (x + r.integers(20, 90), yy + r.integers(-2, 3))], C(base, .86), 2)
        for _ in range(2):
            x = r.integers(0, W); yy = y + r.integers(20, 40)
            p.ell(x, yy, 9, 5, C(base, .68)); p.ell(x, yy, 4, 2, C(base, .55))
    # the roof: dark boards and rafters
    p.rect(0, 0, W, 300, C('#3f2619'))
    for x in range(0, W, 90):
        p.rect(x, 0, x + 86, 300, C(('#432819', '#3b2316', '#472b1b')[(x // 90) % 3]))
        p.line([(x + 20, 0), (x + 26, 300)], C('#371f13'), 2)
    for x0 in (-10, 1036):
        p.poly([(x0, 0), (x0 + 54, 0), (x0 + 54, 300), (x0, 300)], C('#583620')); p.rect(x0, 0, x0 + 8, 300, C('#6d452a'))
    # the floor
    p.rect(0, 1060, W, H, C('#8a5634'))
    ys = [1060, 1084, 1114, 1150, 1193, 1244, 1305, 1350]
    for i, (a, b) in enumerate(zip(ys, ys[1:])):
        p.rect(0, a, W, b, C(('#8f5a37', '#855231', '#95603c')[i % 3]))
        p.line([(0, a), (W, a)], C('#5a3520'), 2.5)
        x = int(r.integers(0, 240))
        while x < W:
            p.line([(x, a), (x - (540 - x) * .03, b)], C('#5a3520'), 2); x += int(r.integers(240, 420))
        for _ in range(10):
            x = r.integers(0, W); yy = r.integers(a + 4, b - 3)
            p.line([(x, yy), (x + r.integers(20, 80), yy)], C('#7b4a2c'), 1.5)
    p.rect(0, 1054, W, 1066, C('#4f3020'))
    # the chimney, stone by stone
    p.poly([(452, 300), (868, 300), (900, MANTEL), (420, MANTEL)], C('#5d514d'))
    y = 342
    row = 0
    while y < MANTEL:
        h = int(r.integers(42, 58))
        u = (y - 300) / (MANTEL - 300)
        x0, x1 = 452 - 32 * u, 868 + 32 * u
        x = x0 + 2
        while x < x1 - 20:
            w = int(r.integers(58, 108))
            if x1 - x - w < 44: w = x1 - x - 3
            j = lambda: r.integers(-4, 5)
            stone(p, [(x + j(), y + 3), (x + w * .5, y + 1 + j() * .5), (x + w - 3, y + 4 + j()), (x + w - 2 + j(), y + h - 5), (x + w * .45, y + h - 2), (x + 2, y + h - 4 + j())], STONES[r.integers(6)], r)
            x += w
        y += h; row += 1
    # the round body of the fireplace
    ox0, oy0, ox1, oy1 = OP
    cx, spring = (ox0 + ox1) / 2, 965.0
    rx, ry = (ox1 - ox0) / 2, spring - oy0
    def arch(t, grow): return (cx - math.cos(t) * (rx + grow), spring - math.sin(t) * (ry + grow))
    body = [(cx - rx - 92, 1062)] + [arch(math.pi * i / 40, 92) for i in range(41)] + [(cx + rx + 92, 1062)]
    p.poly(body, C('#5d514d'))
    def ring(g0, g1, n, shift):
        for i in range(n):
            a, b = math.pi * (i + .02) / n, math.pi * (i + .98) / n
            m = (a + b) / 2
            stone(p, [arch(a, g0 + 3), arch(m, g0 + 2), arch(b, g0 + 3), arch(b, g1), arch(m, g1 + r.integers(-3, 4)), arch(a, g1)], STONES[(i + shift) % 6], r)
    ring(0, 48, 13, 0)
    ring(48, 90, 17, 3)
    for side, x0 in ((-1, cx - rx - 92), (1, cx + rx)):
        y = spring
        i = 0
        while y < 1052:
            h = 1058 - y if 1058 - y < 56 else 48
            for a, b in ((0, 46), (46, 92)):
                stone(p, [(x0 + a + 2, y + 2), (x0 + b - 2, y + 3), (x0 + b - 2, y + h - 3), (x0 + a + 3, y + h - 2)], STONES[(i + a // 40 + (side > 0) * 2) % 6], r)
            y += h; i += 1
    # keystone
    stone(p, [(cx - 34, oy0 - 62), (cx + 34, oy0 - 62), (cx + 25, oy0 + 2), (cx - 25, oy0 + 2)], '#c2ae9c', r)
    # the hearth slab
    p.rr(350, 1056, 972, 1094, 8, C('#6e625e'))
    p.rr(354, 1056, 968, 1078, 8, C('#a2948a'))
    for x in (480, 624, 772, 890): p.line([(x, 1058), (x - 4, 1092)], C('#6e625e'), 3)
    # the mantel: one thick timber
    p.rr(374, MANTEL, 946, MANTEL + 40, 9, C('#6b4128'))
    p.rr(374, MANTEL, 946, MANTEL + 12, 6, C('#a9714a'))
    for x in (392, 930): p.ell(x, MANTEL + 24, 8, 9, C('#4e2e1c')); p.ell(x, MANTEL + 24, 4, 5, C('#7b4e30'))
    for x in range(430, 900, 74): p.line([(x, MANTEL + 24), (x + 40, MANTEL + 26)], C('#57341f'), 2)
    p.soft(660, MANTEL + 52, 270, 8, C('#2a1810'), .5, 8)
    # the beam across
    p.rect(0, 298, W, 346, C('#5c3822'))
    p.rect(0, 298, W, 308, C('#8a5a38'))
    p.rect(0, 340, W, 346, C('#3a2214'))
    for x in range(40, W, 130): p.line([(x, 322 + (x % 3) * 4), (x + 80, 323 + (x % 3) * 4)], C('#492c1a'), 2)
    for x in (150, 540, 898): p.ell(x, 325, 5, 5, C('#2c1a10'))
    # window frame
    x0, y0, x1, y1 = WIN
    p.rr(x0 - 22, y0 - 22, x1 + 22, y1 + 12, 8, C('#4d2f1d'))
    p.rr(x0 - 16, y0 - 16, x1 + 16, y1 + 6, 5, C('#a2704a'))
    p.rect(x0 - 4, y0 - 4, x1 + 4, y1 + 4, C('#5a3822'))
    # things on the mantel
    for x, h in ((410, 62), (436, 88), (463, 48)):                          # candles
        p.ell(x, MANTEL, 17, 5, C('#c79a4a'))
        p.rr(x - 10, MANTEL - h, x + 10, MANTEL, 3, C('#f6e7c4'))
        p.rect(x + 3, MANTEL - h + 3, x + 10, MANTEL - 2, C('#ddc89c'))
        p.ell(x - 4, MANTEL - h + 7, 3, 8, C('#fff6de'))
        p.line([(x, MANTEL - h), (x, MANTEL - h - 7)], C('#3a2a20'), 2)
    # the card, folded, standing open
    p.poly([(542, MANTEL - 92), (556, MANTEL - 98), (562, MANTEL - 4), (548, MANTEL)], C('#d9bf92'))
    p.poly([(556, MANTEL - 98), (706, MANTEL - 92), (704, MANTEL), (562, MANTEL - 2)], C('#fff3d6'))
    p.line([(566, MANTEL - 88), (697, MANTEL - 83), (695, MANTEL - 10), (571, MANTEL - 11), (566, MANTEL - 88)], C('#e2a48c'), 1.5)
    p.d.text((634 * S, (MANTEL - 52) * S), 'christina', font=ImageFont.truetype(J7, 30 * S), fill=C('#a4301c'), anchor='mm')
    for dx in (-12, 0, 12): p.ell(634 + dx, MANTEL - 25, 3, 3, C(('#d8705c', '#5f9e8c', '#e0a42c')[(dx + 12) // 12]))
    # mug
    p.d.arc(((786 - 4) * S, (MANTEL - 42) * S, (786 + 24) * S, (MANTEL - 12) * S), -100, 100, fill=C('#c8563e'), width=7 * S)
    p.rr(742, MANTEL - 52, 790, MANTEL, 9, C('#d8644a'))
    p.ell(766, MANTEL - 50, 23, 5, C('#7a3a28')); p.rect(744, MANTEL - 30, 788, MANTEL - 21, C('#f6e7c4')); p.rect(748, MANTEL - 46, 753, MANTEL - 8, C('#ee8a70'))
    # a very small tree
    p.rr(852, MANTEL - 24, 884, MANTEL, 4, C('#b06a3c'))
    for i, (w, y) in enumerate(((36, MANTEL - 24), (29, MANTEL - 50), (21, MANTEL - 74))):
        p.poly([(868 - w, y), (868, y - 40), (868 + w, y)], C(('#2f6b4a', '#367955', '#3f8a60')[i]))
        p.poly([(868 - w * .45, y - 22), (868, y - 40), (868 + w * .45, y - 22), (868 + 4, y - 26), (868 - 5, y - 21)], C('#4f9a6c'))
    for x, y, c in ((854, -34, '#e0a42c'), (880, -42, '#e56b55'), (866, -60, '#8fb4ff'), (875, -78, '#e0a42c'), (860, -84, '#e56b55'), (852, -26, '#8fb4ff')): p.ell(x, MANTEL + y, 3.5, 3.5, C(c))
    p.poly([(868, MANTEL - 128), (872, MANTEL - 117), (883, MANTEL - 115), (874, MANTEL - 109), (877, MANTEL - 98), (868, MANTEL - 105), (859, MANTEL - 98), (862, MANTEL - 109), (853, MANTEL - 115), (864, MANTEL - 117)], C('#ffd45a'))
    # the woodpile, ends outward, split
    p.soft(1014, 1070, 68, 10, C('#2a1810'), .6, 7)
    p.rect(950, 860, 958, 1064, C('#2c2624')); p.rect(1070, 860, 1078, 1064, C('#2c2624'))
    rw = 0
    y = 1046
    while y > 866:
        x = 976 + (rw % 2) * 16
        while x < 1062:
            rad = float(r.uniform(17, 20))
            a0 = float(r.uniform(0, 6.28))
            def wedge(k, n=r.integers(3, 6)):
                return [(x + math.cos(a0 + i * 6.283 / 7) * rad * k * (1 if i % 3 else .86), y + math.sin(a0 + i * 6.283 / 7) * rad * k * (1 if i % 3 else .86)) for i in range(7)]
            p.poly(wedge(1.12), C('#4a2c1a'))
            p.poly(wedge(.9), C(('#e4b878', '#dca866', '#ecc48a')[r.integers(3)]))
            for k in (.55, .3): p.d.arc(((x - rad * k) * S, (y - rad * k) * S, (x + rad * k) * S, (y + rad * k) * S), 0, 360, fill=C('#b98048'), width=S)
            p.line([(x, y), (x + math.cos(a0 + 1) * rad * .8, y + math.sin(a0 + 1) * rad * .8)], C('#8f5e34'), 1.5)
            x += 32
        y -= 29; rw += 1
    return p.down()


# ------------------------------------------------------------------ granny squares
YARN = ('#d9533f', '#eaa22c', '#f3e3bf', '#2f8a7a', '#3f5f9e', '#d9798e', '#7d4f86', '#7f9b45', '#a83a4a')


def granny(seq, size, seed):
    """a square worked from the middle out: each round is little clusters of three stitches with a gap between"""
    k = 4
    n = size * k
    im = Image.new('RGB', (n, n), C(YARN[seq[-1]], .62))
    d = ImageDraw.Draw(im)
    r = np.random.default_rng(seed)
    c = n / 2

    def stitch(x, y, ux, uy, ln, wd, colour):
        """one double crochet: a fat short stroke, lit along one side"""
        a, b = (x - ux * ln / 2, y - uy * ln / 2), (x + ux * ln / 2, y + uy * ln / 2)
        for w_, col, off in ((wd * 1.3, C(colour, .66), 0), (wd, C(colour), 0), (wd * .36, C(colour, 1.22), -wd * .17)):
            p0 = (a[0] - uy * off, a[1] + ux * off); p1 = (b[0] - uy * off, b[1] + ux * off)
            d.line((p0, p1), fill=col, width=max(1, int(w_)))
            for q in (p0, p1): d.ellipse((q[0] - w_ / 2, q[1] - w_ / 2, q[0] + w_ / 2, q[1] + w_ / 2), fill=col)

    rounds = len(seq)
    step = (n * .5 - n * .02) / rounds
    for i in range(rounds - 1, 0, -1):                       # outer rounds first
        colour = YARN[seq[i]]
        h = step * (i + .5)
        d.rounded_rectangle((c - h - step * .5, c - h - step * .5, c + h + step * .5, c + h + step * .5), int(step * .5), fill=C(colour, .56))
        per = i                                              # clusters along a side, corners apart
        for side in range(4):
            tx, ty = ((1, 0), (0, 1), (-1, 0), (0, -1))[side]
            nx, ny = ty, -tx
            for j in range(per):
                u = (j + .5) / per * 2 - 1
                u *= h * .70
                for m in (-1, 0, 1):
                    x = c + nx * h + tx * (u + m * step * .29); y = c + ny * h + ty * (u + m * step * .29)
                    stitch(x, y, nx + tx * m * .22, ny + ty * m * .22, step * .56, step * .25, colour)
            # the corner: two clusters turning
            qx, qy = c + (nx + tx) * h, c + (ny + ty) * h
            for m, (vx, vy) in enumerate(((1, .15), (.72, .72), (.15, 1))):
                ux, uy = nx * vx + tx * vy, ny * vx + ty * vy
                ln = math.hypot(ux, uy)
                stitch(qx - step * .2 * (nx + tx) + ux / ln * step * .2, qy - step * .2 * (ny + ty) + uy / ln * step * .2, ux / ln, uy / ln, step * .52, step * .25, colour)
    colour = YARN[seq[0]]                                    # the middle: a ring of petals round a small hole
    d.ellipse((c - step * .98, c - step * .98, c + step * .98, c + step * .98), fill=C(colour, .6))
    for j in range(10):
        a = j * math.tau / 10 + seed
        stitch(c + math.cos(a) * step * .56, c + math.sin(a) * step * .56, math.cos(a), math.sin(a), step * .48, step * .27, colour)
    d.ellipse((c - step * .2, c - step * .2, c + step * .2, c + step * .2), fill=C(colour, .42))
    return im.resize((size, size), Image.LANCZOS)


def blanket_flat(cell=92, cols=3, rows=4):
    seqs = [(1, 0, 2, 3), (2, 3, 1, 4), (5, 2, 6, 0), (3, 2, 5, 8), (0, 1, 4, 2), (7, 2, 0, 1),
            (6, 5, 1, 7), (1, 8, 2, 5), (2, 4, 3, 6), (8, 1, 7, 2), (4, 2, 8, 3), (2, 0, 5, 4)]
    join = 5
    w, h = cols * cell + (cols + 1) * join, rows * cell + (rows + 1) * join
    im = Image.new('RGB', (w, h), C('#f1dfb8'))
    d = ImageDraw.Draw(im)
    for j in range(rows):
        for i in range(cols):
            im.paste(granny(seqs[j * cols + i], cell, j * cols + i + 1), (join + i * (cell + join), join + j * (cell + join)))
    for i in range(cols + 1):                                 # sewn together
        x = i * (cell + join) + join // 2
        for y in range(2, h, 7): d.line((x - 3, y, x + 3, y + 3), fill=C('#b9996a'), width=1)
    for j in range(rows + 1):
        y = j * (cell + join) + join // 2
        for x in range(2, w, 7): d.line((x, y - 3, x + 3, y + 3), fill=C('#b9996a'), width=1)
    return np.array(im)


def drape(tex, pts_l, pts_r):
    """lay the flat blanket along two edges (left and right), row of squares by row, with a few soft folds. RGBA full frame at 2x"""
    th, tw = tex.shape[:2]
    out = np.zeros((H * S, W * S, 4), np.uint8)
    NU, NV = 24, 40
    def along(pts, v):
        ts = np.array([t for t, _, _ in pts]); return np.interp(v, ts, [x for _, x, _ in pts]), np.interp(v, ts, [y for _, _, y in pts])
    def at(u, v):
        lx, ly = along(pts_l, v); rx, ry = along(pts_r, v)
        hang = max(0, v - .34) / .66
        return (lx + (rx - lx) * u + math.sin(u * 7.5 + 1) * 5 * hang, ly + (ry - ly) * u + math.sin(u * 9.4) * 9 * hang + math.sin(u * 3.1) * 3)
    for j in range(NV):
        for i in range(NU):
            u0, u1, v0, v1 = i / NU, (i + 1) / NU, j / NV, (j + 1) / NV
            src = np.float32([(u0 * tw, v0 * th), (u1 * tw, v0 * th), (u1 * tw, v1 * th), (u0 * tw, v1 * th)])
            dst = np.float32([at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)]) * S
            x0, y0 = np.floor(dst.min(0)).astype(int) - 2; x1, y1 = np.ceil(dst.max(0)).astype(int) + 2
            M = cv2.getPerspectiveTransform(src, np.float32(dst - np.array((x0, y0), np.float32)))
            piece = cv2.warpPerspective(tex, M, (int(x1 - x0), int(y1 - y0)), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
            m = np.zeros(piece.shape[:2], np.uint8)
            cv2.fillConvexPoly(m, np.int32(np.round(dst - (x0, y0))), 255)
            m = cv2.dilate(m, np.ones((2, 2), np.uint8))
            um, vm = (u0 + u1) / 2, (v0 + v1) / 2
            hang = min(1, max(0, vm - .34) / .2)
            shade = 1.08 - .10 * hang + .13 * math.sin(um * 14 + .6) * hang + (.08 if .27 < vm < .34 else 0) - (.1 if .36 < vm < .41 else 0)
            piece = np.clip(piece * shade, 0, 255).astype(np.uint8)
            roi = out[y0:y1, x0:x1]
            roi[m > 0, :3] = piece[m > 0]; roi[m > 0, 3] = 255
    edge = [at(u, 1) for u in np.linspace(0, 1, 27)]
    return Image.fromarray(out), edge


def front():
    """the chair, the blanket, the table, the rug and the slippers. RGBA"""
    p = Pen('RGBA', (0, 0, 0, 0))
    r = np.random.default_rng(4)
    A = lambda h, k=1.0: C(h, k) + (255,)
    shadow = C('#1e0e08')
    # round crocheted rug
    cx, cy, rx, ry = 588, 1262, 296, 76
    p.soft(cx, cy + 6, rx, ry, shadow, .45, 8)
    cols = ('#f1dfb8', '#d9533f', '#eaa22c', '#f1dfb8', '#2f8a7a', '#d9798e', '#f1dfb8', '#3f5f9e', '#eaa22c')
    for i, c in enumerate(cols):
        k = 1 - i / len(cols)
        p.ell(cx, cy, rx * k, ry * k, A(c, .72))
        kk = k - .5 / len(cols)
        n = max(8, int(115 * kk))
        for j in range(n):
            a = j / n * math.tau + i * .3
            x, y = cx + math.cos(a) * rx * kk, cy + math.sin(a) * ry * kk
            tx, ty = -math.sin(a) * rx, math.cos(a) * ry
            L = math.hypot(tx, ty); tx, ty = tx / L, ty / L
            p.line([(x - tx * 3 + ty * 4, y - ty * 3 - tx * 2.4), (x + tx * 3 - ty * 4, y + ty * 3 + tx * 2.4)], A(c, 1.04), 4.5)
    # the little table
    p.soft(100, 1222, 92, 16, shadow, .55, 9)
    p.poly([(48, 1070), (66, 1070), (52, 1220), (38, 1220)], A('#5a3520')); p.poly([(136, 1070), (154, 1070), (166, 1220), (152, 1220)], A('#5a3520'))
    p.poly([(92, 1080), (108, 1080), (107, 1200), (94, 1200)], A('#452818'))
    p.rect(50, 1150, 154, 1159, A('#4e2e1c'))
    p.ell(100, 1070, 90, 20, A('#6b4128')); p.ell(100, 1062, 90, 20, A('#b07a50')); p.ell(100, 1061, 74, 14, A('#bb855a'))
    # two books
    for y, c, x0, x1 in ((1042, '#2f6b6e', 26, 112), (1023, '#b8485a', 33, 108)):
        p.rr(x0, y, x1, y + 20, 4, A(c)); p.rect(x0 + 8, y + 4, x1 - 2, y + 16, A('#f3e8cc')); p.line([(x0 + 10, y + 10), (x1 - 4, y + 10)], A('#cdbd98'), 1); p.rect(x0, y, x0 + 9, y + 20, A(c, 1.2))
    # teapot on the books
    tx, ty = 90, 992
    p.d.arc(((tx + 20) * S, (ty - 20) * S, (tx + 62) * S, (ty + 22) * S), -110, 100, fill=A('#d9a23a'), width=8 * S)
    p.poly([(tx - 30, ty + 8), (tx - 58, ty - 20), (tx - 66, ty - 22), (tx - 62, ty - 14), (tx - 34, ty + 24)], A('#eab548'))
    p.ell(tx, ty + 3, 40, 30, A('#eab548')); p.rr(tx - 26, ty + 26, tx + 26, ty + 34, 3, A('#c48f2c'))
    p.ell(tx, ty - 24, 22, 8, A('#c48f2c')); p.ell(tx, ty - 33, 7, 6, A('#eab548'))
    for dx, dy in ((-18, 0), (2, 10), (20, -3), (-4, -12)): p.ell(tx + dx, ty + dy, 4.5, 4.5, A('#f8ecd0'))
    p.ell(tx - 22, ty - 9, 7, 11, A('#f7ce72'))
    # ---- the armchair, hers. it faces the fire
    CH, HI, LO, DK = '#3e7479', '#54929530', '#2f5b62', '#234750'
    p.soft(318, 1236, 215, 24, shadow, .65, 12)
    for x, y in ((180, 1204), (440, 1220)):
        p.poly([(x, y), (x + 24, y), (x + 18, y + 32), (x + 7, y + 32)], A('#4a2a18'))
    # the back, tall, leaning away, with a wing
    back = [(166, 1150), (142, 1040), (130, 930), (132, 850), (146, 806), (172, 782), (206, 770), (248, 768), (286, 776), (316, 796), (334, 824), (336, 854), (322, 874), (304, 882), (298, 930), (300, 1030), (306, 1120)]
    p.poly(back, A(CH))
    p.poly([(166, 1150), (142, 1040), (130, 930), (132, 850), (146, 806), (172, 782), (196, 774), (168, 806), (158, 850), (156, 930), (168, 1040), (186, 1150)], A(LO))
    p.poly([(184, 842), (192, 812), (216, 798), (248, 795), (274, 804), (288, 828), (290, 856), (280, 920), (280, 1000), (284, 1064), (196, 1074), (182, 940)], A('#4a868a'))
    for y in (866, 930):
        for x in (224, 258): p.ell(x, y, 4.5, 4.5, A(DK)); p.line([(x - 9, y - 7), (x, y), (x + 9, y - 7)], A(LO), 1.5)
    p.line([(150, 806), (174, 784), (207, 773), (248, 771), (285, 779), (314, 798), (331, 825)], A('#6aa6a6'), 4)
    # far arm
    p.rr(268, 968, 446, 1016, 24, A(LO)); p.rr(286, 968, 440, 988, 10, A('#4a868a')); p.rect(286, 1000, 432, 1070, A(DK))
    p.ell(436, 992, 22, 24, A(CH)); p.ell(436, 992, 12, 14, A(LO))
    # seat cushion
    p.rr(206, 1028, 466, 1098, 26, A(CH)); p.rr(212, 1028, 462, 1060, 18, A('#4f8c90')); p.line([(230, 1062), (452, 1062)], A(LO), 2.5)
    # a small cushion leaning on the back
    p.poly([(236, 958), (262, 946), (316, 952), (336, 966), (340, 1032), (322, 1048), (258, 1046), (238, 1034), (230, 990)], A('#e2705a'))
    p.poly([(250, 966), (316, 964), (324, 1030), (254, 1032)], A('#ea806a'))
    for i in range(3):
        for j in range(3):
            x, y = 268 + i * 22, 980 + j * 18
            p.line([(x - 5, y), (x, y + 5), (x + 5, y)], A('#f8d6a0'), 2)
    # front of the chair and the near arm
    p.rr(152, 1084, 486, 1212, 26, A(CH))
    p.rr(160, 1178, 478, 1212, 12, A(LO))
    p.line([(170, 1184), (470, 1184)], A(DK), 2)
    p.rr(146, 1042, 482, 1118, 36, A('#4a868a'))
    p.rr(158, 1042, 476, 1070, 14, A('#5a9a9c'))
    p.ell(465, 1080, 33, 37, A(CH)); p.ell(465, 1080, 21, 25, A('#4a868a')); p.ell(465, 1080, 7, 8, A(LO))
    p.line([(468, 1116), (470, 1178)], A(DK), 2)
    p.soft(312, 1140, 104, 60, shadow, .34, 16)
    # the blanket, over the near arm
    tex = blanket_flat(cell=88)
    cloth, edge = drape(tex, [(0, 182, 1028), (.33, 158, 1066), (.42, 156, 1098), (1, 140, 1262)], [(0, 378, 1040), (.33, 388, 1080), (.42, 390, 1112), (1, 398, 1278)])
    p.im = Image.alpha_composite(p.im, cloth); p.d = ImageDraw.Draw(p.im)
    for i, (x, y) in enumerate(edge):                          # a tasselled edge
        c = A(YARN[(i * 2) % 9])
        for dx in (-3, 0, 3): p.line([(x, y - 1), (x + dx + math.sin(i) * 2, y + 17 + (i % 2) * 3)], c, 2)
        p.ell(x, y, 3.6, 3.6, c)
    # slippers, waiting
    for x, y, s in ((500, 1258, 1.0), (546, 1283, 1.06)):
        p.soft(x + 12, y + 12, 36 * s, 11, shadow, .55, 5)
        sole = [(x - 24 * s, y - 2), (x - 6 * s, y - 14 * s), (x + 30 * s, y - 14 * s), (x + 48 * s, y - 2), (x + 40 * s, y + 10 * s), (x - 16 * s, y + 11 * s)]
        p.poly(sole, A('#8a4a3a'))
        p.ell(x + 20 * s, y - 5 * s, 29 * s, 15 * s, A('#e98ea0'))
        p.ell(x + 26 * s, y - 10 * s, 16 * s, 6 * s, A('#f4aab8'))
        p.ell(x - 7 * s, y - 6 * s, 18 * s, 10 * s, A('#f6e9d0'))
        p.ell(x - 7 * s, y - 6 * s, 11 * s, 5.5 * s, A('#7a3a3c'))
        for a in range(0, 360, 24):
            p.ell(x - 7 * s + math.cos(math.radians(a)) * 16 * s, y - 6 * s + math.sin(math.radians(a)) * 8.5 * s, 5 * s, 5 * s, A('#fbf2df'))
        p.ell(x + 30 * s, y - 12 * s, 7 * s, 7 * s, A('#fbf2df'))
    # soft shadows under the friends
    out = np.array(p.im.resize((W, H), Image.LANCZOS))
    return out


def view():
    """out of the window: moon, mountains, pines under snow. RGB, the size of the window"""
    x0, y0, x1, y1 = WIN
    w, h = x1 - x0, y1 - y0
    k = 3
    im = Image.new('RGB', (w * k, h * k))
    d = ImageDraw.Draw(im)
    for y in range(h):
        u = y / h
        d.rectangle((0, y * k, w * k, (y + 1) * k), fill=(int(14 + 50 * u), int(24 + 66 * u), int(62 + 88 * u)))
    r = np.random.default_rng(6)
    P = lambda pts: [(x * k, y * k) for x, y in pts]
    def E(cx, cy, rx, ry, c): d.ellipse(((cx - rx) * k, (cy - ry) * k, (cx + rx) * k, (cy + ry) * k), fill=c)
    for _ in range(60):
        x, y = r.integers(3, w), r.integers(3, 160); E(x, y, .9, .9, (190, 204, 235))
    glow = Image.new('L', im.size, 0)
    ImageDraw.Draw(glow).ellipse(((232 - 66) * k, (78 - 66) * k, (232 + 66) * k, (78 + 66) * k), fill=90)
    im.paste((180, 196, 232), (0, 0), glow.filter(ImageFilter.GaussianBlur(24 * k)))
    d = ImageDraw.Draw(im)
    E(232, 78, 40, 40, (255, 244, 214))
    for cx, cy, rr_ in ((218, 68, 9), (245, 88, 7), (236, 60, 5), (222, 94, 4)): E(cx, cy, rr_, rr_, (238, 224, 196))
    def ridge(pts, rock, snow, depth):
        d.polygon(P(pts + [(w, h), (0, h)]), fill=rock)
        for i in range(1, len(pts) - 1):
            (ax, ay), (bx, by), (cx, cy) = pts[i - 1], pts[i], pts[i + 1]
            if by < ay and by < cy:
                L = (bx + (ax - bx) * .55, by + (ay - by) * .55); R = (bx + (cx - bx) * .55, by + (cy - by) * .55)
                d.polygon(P([(bx, by), R, (bx + (R[0] - bx) * .45, R[1] - depth * .4), (bx + 2, by + depth * 1.3), (bx - (bx - L[0]) * .3, L[1] - depth * .3), (bx - (bx - L[0]) * .6, L[1] + depth * .25), L]), fill=snow)
                d.polygon(P([(bx, by), R, (bx + (R[0] - bx) * .45, R[1] - depth * .4), (bx + 2, by + depth * 1.3)]), fill=tuple(int(c * .82) for c in snow))
    ridge([(0, 190), (52, 128), (88, 168), (146, 104), (206, 182), (262, 138), (330, 196)], (62, 78, 130), (196, 210, 244), 34)
    ridge([(0, 238), (64, 196), (120, 240), (190, 176), (252, 238), (300, 210), (330, 232)], (46, 60, 108), (164, 182, 224), 28)
    def ground(y, amp, c, ph):
        d.polygon(P([(x, y + math.sin(x / 61 + ph) * amp) for x in range(0, w + 6, 6)] + [(w, h), (0, h)]), fill=c)
    ground(258, 9, (134, 154, 204), 1)
    def pine(x, base, ht, green, snow):
        d.rectangle(((x - 3) * k, (base - 10) * k, (x + 3) * k, base * k), fill=(30, 26, 34))
        tiers = 5
        for i in range(tiers):
            u = i / tiers
            top = base - ht + i * ht * .17
            bot = base - ht * .62 + i * ht * .145
            half = ht * (.11 + .055 * i)
        for i in range(tiers - 1, -1, -1):
            top = base - ht + i * ht * .16
            bot = top + ht * .30
            half = ht * (.12 + .045 * i)
            d.polygon(P([(x, top), (x + half, bot), (x + half * .4, bot - 3), (x, bot + 2), (x - half * .45, bot - 3), (x - half, bot)]), fill=green)
            lay = [(x, top - 1), (x + half * .72, top + (bot - top) * .70)]
            n = 4
            for j in range(n + 1):
                xx = x + half * .72 - j * half * 1.44 / n
                lay.append((xx, top + (bot - top) * (.70 if j % 2 == 0 else .50)))
                if j < n: E(xx - half * .18, top + (bot - top) * .62, half * .13, half * .1, snow)
            lay.append((x - half * .72, top + (bot - top) * .70))
            d.polygon(P(lay), fill=snow)
    for x, b, ht in ((24, 282, 74), (62, 270, 56), (102, 286, 66), (140, 272, 46), (262, 276, 58), (296, 286, 82)):
        pine(x, b, ht, (36, 58, 84), (168, 188, 228))
    ground(292, 6, (170, 190, 234), 4)
    pine(46, 336, 172, (22, 46, 58), (214, 228, 252))
    pine(294, 344, 140, (22, 46, 58), (214, 228, 252))
    pine(106, 322, 84, (26, 52, 68), (200, 216, 246))
    ground(326, 7, (196, 212, 248), 2)
    # deep snow piled on the sill
    top = [(x, h - 34 - 13 * math.sin(x / 47 + .7) - 7 * math.sin(x / 19) - 26 * math.exp(-(x / 46) ** 2) - 20 * math.exp(-((x - w) / 54) ** 2)) for x in range(0, w + 4, 4)]
    d.polygon(P([(x, y - 7) for x, y in top] + [(w, h), (0, h)]), fill=(112, 136, 196))
    d.polygon(P(top + [(w, h), (0, h)]), fill=(244, 248, 255))
    d.polygon(P([(x, y + 17 + 4 * math.sin(x / 31)) for x, y in top] + [(w, h), (0, h)]), fill=(204, 218, 250))
    for _ in range(70):
        x = r.integers(0, w); y = h - r.integers(3, 34); E(x, y, 1.1, 1.1, (255, 255, 255))
    return np.array(im.resize((w, h), Image.LANCZOS))


def frame_over():
    """the window's bars and its inner ledge, to go on top of the falling snow. RGBA"""
    p = Pen('RGBA', (0, 0, 0, 0))
    x0, y0, x1, y1 = WIN
    A = lambda h, k=1.0: C(h, k) + (255,)
    mx, my = (x0 + x1) / 2, y0 + 150
    for dx, c in ((0, '#9a6a46'),):
        p.rect(mx - 6, y0, mx + 6, y1, A(c)); p.rect(x0, my - 5, x1, my + 5, A(c))
        p.rect(mx - 6, y0, mx - 3, y1, A('#c08c60')); p.rect(x0, my - 5, x1, my - 2, A('#c08c60'))
    for cx, cy, sx, sy in ((x0, y1, 1, -1), (x1, y1, -1, -1)):   # frost in the corners
        p.poly([(cx, cy), (cx + sx * 26, cy), (cx + sx * 10, cy + sy * 5), (cx + sx * 6, cy + sy * 14), (cx, cy + sy * 24)], (224, 236, 255, 150))
    p.rr(x0 - 34, y1 + 8, x1 + 34, y1 + 30, 6, A('#b07c54')); p.rect(x0 - 28, y1 + 26, x1 + 28, y1 + 31, A('#5a3822'))
    # red check curtains tied back
    for side, ex in ((1, x0 - 24), (-1, x1 + 24)):
        pts = [(ex, y0 - 26), (ex + side * 62, y0 - 24), (ex + side * 44, y0 + 70), (ex + side * 16, y0 + 196), (ex + side * 30, y0 + 236), (ex + side * 40, y1 + 6), (ex, y1 + 6)]
        p.poly(pts, A('#a93a30'))
        p.poly([(ex + side * 20, y0 - 24), (ex + side * 34, y0 - 24), (ex + side * 8, y0 + 196), (ex + side * 2, y0 + 190)], A('#bd4a3c'))
        p.poly([(ex + side * 10, y0 + 210), (ex + side * 18, y0 + 232), (ex + side * 22, y1 + 4), (ex + side * 10, y1 + 4)], A('#8a2c26'))
        p.rr(min(ex, ex + side * 24), y0 + 196, max(ex, ex + side * 24), y0 + 214, 6, A('#eab548'))
    p.rr(x0 - 40, y0 - 34, x1 + 40, y0 - 22, 6, A('#3a2214'))
    return np.array(p.im.resize((W, H), Image.LANCZOS))
