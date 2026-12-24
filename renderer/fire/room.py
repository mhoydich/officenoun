"""the break room: everything that doesn't move, drawn once. flat shapes in daylight colours; the light is added afterwards."""
import os, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
import words
from words import show

W, H = 1280, 720
OX, OY, GW, GH, CELL = 430, 360, 105, 60, 4            # the fireplace opening, and the fire's little grid
OW, OH = GW * CELL, GH * CELL
STRIP = 672
MANTEL = 306
WIN = (36, 42, 346, 200)
BULBS = []
for i in range(34):
    x = 14 + i * 38.0
    u = (x % 214) / 214
    BULBS.append((int(x), int(9 + 17 * 4 * u * (1 - u)) + 4, ('#ff5f3f', '#ffb81f', '#79d3bd', '#8fb4ff', '#ff9fb0')[i % 5]))

rgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def brick(d, box, seed, bw=46, bh=20):
    r = np.random.default_rng(seed)
    x0, y0, x1, y1 = box
    d.rectangle(box, fill=rgb('#a98a78'))
    for row, y in enumerate(range(y0, y1, bh)):
        for x in range(x0 - (bw // 2 if row % 2 else 0), x1, bw):
            a, b = max(x0, x + 1), min(x1, x + bw - 2)
            if b <= a: continue
            c = np.array(rgb(('#a8452f', '#9a3d2b', '#b24e33', '#8e3a2c', '#a6492f')[r.integers(5)]))
            d.rectangle((a, y + 1, b, min(y1, y + bh - 2)), fill=tuple(c))
            d.line((a, y + 2, b, y + 2), fill=tuple(np.minimum(255, c + 24)))


def build():
    im = Image.new('RGB', (W, H), rgb('#6d7fa6'))
    d = ImageDraw.Draw(im)
    for x in range(0, W, 64): d.rectangle((x, 0, x + 27, 610), fill=rgb('#687aa0'))
    d.rectangle((0, 596, W, 610), fill=rgb('#d9c8a8'))                                  # skirting
    d.rectangle((0, 610, W, H), fill=rgb('#96603c'))
    r = np.random.default_rng(3)
    for k, y in enumerate((610, 626, 646, 668)):
        d.line((0, y, W, y), fill=rgb('#6e4228'), width=2)
        for x in range(int(r.integers(0, 200)), W, 230): d.line((x, y, x, y + 22), fill=rgb('#6e4228'), width=2)
    # a rug
    d.polygon([(372, 634), (908, 634), (952, 668), (328, 668)], fill=rgb('#c65a48'))
    d.polygon([(388, 640), (892, 640), (920, 662), (360, 662)], outline=rgb('#ffcf86'))
    # chimney and surround
    brick(d, (390, 0, 890, MANTEL), 11)
    d.line((390, 0, 390, MANTEL), fill=rgb('#5e2a20'), width=4); d.line((890, 0, 890, MANTEL), fill=rgb('#5e2a20'), width=4)
    brick(d, (340, MANTEL + 26, 940, 604), 12)
    d.rectangle((OX - 14, OY - 16, OX + OW + 13, OY - 1), fill=rgb('#4a2a22'))
    for x in range(OX - 14, OX + OW + 14, 20): d.rectangle((x, OY - 16, x + 17, OY - 3), fill=rgb(('#8e3a2c', '#7c3226')[(x // 20) % 2]))
    d.rectangle((OX - 6, OY, OX + OW + 5, OY + OH), fill=rgb('#3a2420'))
    d.rectangle((318, 600, 962, 628), fill=rgb('#b8a594'))                              # the hearth stone
    d.rectangle((318, 600, 962, 605), fill=rgb('#d5c4b0'))
    for x in range(318, 962, 92): d.line((x, 606, x, 628), fill=rgb('#8f7d6e'), width=2)
    d.rectangle((318, 628, 962, 633), fill=rgb('#6e5f54'))
    # the mantel
    d.rectangle((318, MANTEL, 962, MANTEL + 18), fill=rgb('#a4683c'))
    d.rectangle((318, MANTEL, 962, MANTEL + 4), fill=rgb('#cd915a'))
    d.rectangle((330, MANTEL + 19, 950, MANTEL + 27), fill=rgb('#7a4a2a'))
    # lanyards, hung like stockings
    for i, (x, col, drop) in enumerate(((364, '#c92c12', 76), (402, '#2f8f78', 92), (878, '#33488f', 92), (916, '#d99410', 76))):
        y = MANTEL + 24
        d.line((x - 13, y, x - 1, y + drop - 40), fill=rgb(col), width=6); d.line((x + 13, y, x + 1, y + drop - 40), fill=rgb(col), width=6)
        d.rectangle((x - 5, y + drop - 44, x + 4, y + drop - 36), fill=rgb('#c7ccd6'))
        d.rounded_rectangle((x - 16, y + drop - 36, x + 15, y + drop + 8), 4, fill=rgb('#f4efe2'), outline=rgb(col), width=3)
        d.rectangle((x - 9, y + drop - 27, x + 8, y + drop - 12), fill=rgb(('#8fb4ff', '#ff9fb0', '#79d3bd', '#ffb81f')[i]))
        d.line((x - 10, y + drop - 6, x + 9, y + drop - 6), fill=rgb('#4a5070'), width=2); d.line((x - 10, y + drop, x + 3, y + drop), fill=rgb('#4a5070'), width=2)
    # the mug
    d.rounded_rectangle((452, MANTEL - 40, 486, MANTEL - 1), 6, fill=rgb('#fbf8f0'))
    d.arc((476, MANTEL - 33, 500, MANTEL - 11), -90, 90, fill=rgb('#fbf8f0'), width=6)
    d.rectangle((452, MANTEL - 26, 485, MANTEL - 17), fill=rgb('#ff5f3f'))
    # cards
    for x, w_, h_, c, k in ((522, 36, 46, '#fbf8f0', 0), (566, 44, 34, '#ffb81f', 1), (618, 32, 42, '#ff9fb0', 2)):
        d.polygon([(x, MANTEL - h_), (x + w_, MANTEL - h_ + 3), (x + w_ - 2, MANTEL), (x + 2, MANTEL)], fill=rgb(c))
        cx, cy = x + w_ // 2, MANTEL - h_ // 2 - 2
        if k == 0: d.polygon([(cx - 9, cy + 9), (cx, cy - 12), (cx + 9, cy + 9)], fill=rgb('#2f8f78'))
        elif k == 1: d.ellipse((cx - 9, cy - 9, cx + 9, cy + 9), fill=rgb('#c92c12'))
        else:
            d.line((x + 7, cy - 5, x + w_ - 7, cy - 5), fill=rgb('#33488f'), width=3); d.line((x + 9, cy + 5, x + w_ - 11, cy + 5), fill=rgb('#33488f'), width=3)
    # a tree made of sticky notes
    y = MANTEL - 15
    for n, row in enumerate((4, 3, 2, 1)):
        for i in range(row):
            x = 726 - row * 10 + i * 20
            d.polygon([(x, y - 17), (x + 18, y - 18), (x + 19, y), (x + 1, y)], fill=rgb(('#6fc46a', '#4fae62', '#85d172')[(n + i) % 3]))
        y -= 17
    d.rectangle((718, MANTEL - 14, 733, MANTEL - 1), fill=rgb('#a4683c'))
    d.rectangle((721, y - 6, 730, y + 3), fill=rgb('#ffd54a'))
    # the desk bell
    d.rectangle((796, MANTEL - 8, 848, MANTEL - 1), fill=rgb('#2a2f45'))
    d.pieslice((800, MANTEL - 34, 844, MANTEL + 18), 180, 360, fill=rgb('#d9c178'))
    d.rectangle((819, MANTEL - 42, 825, MANTEL - 34), fill=rgb('#d9c178')); d.ellipse((815, MANTEL - 47, 829, MANTEL - 41), fill=rgb('#efe0a8'))
    d.arc((808, MANTEL - 28, 836, MANTEL + 6), 200, 250, fill=rgb('#fff6cf'), width=4)
    # a calendar, open at the right day
    d.rectangle((1118, 82, 1210, 190), fill=rgb('#fbf8f0')); d.rectangle((1118, 82, 1210, 108), fill=rgb('#c92c12'))
    d.text((1164, 96), 'december', font=ImageFont.truetype(show.J7, 17), fill=rgb('#fbf8f0'), anchor='mm')
    d.text((1164, 150), os.environ.get('FIREDAY', '24'), font=ImageFont.truetype(show.J7, 58), fill=rgb('#13204d'), anchor='mm')
    d.line((1164, 62, 1138, 82), fill=rgb('#2a2f45'), width=2); d.line((1164, 62, 1190, 82), fill=rgb('#2a2f45'), width=2)
    # the sofa
    d.rounded_rectangle((950, 424, 1300, 566), 30, fill=rgb('#3f8f86'))
    for x in (1108,): d.line((x, 436, x, 500), fill=rgb('#2f716a'), width=4)
    d.rounded_rectangle((944, 496, 1300, 548), 16, fill=rgb('#55aaa0'))
    d.rectangle((944, 540, 1300, 622), fill=rgb('#35807a'))
    d.rounded_rectangle((926, 466, 966, 612), 16, fill=rgb('#4a9a91'))
    d.rectangle((940, 622, 952, 640), fill=rgb('#4a2a1a')); d.rectangle((1262, 622, 1274, 640), fill=rgb('#4a2a1a'))
    # the window frame (the view is drawn after the light)
    x0, y0, x1, y1 = WIN
    d.rectangle((x0 - 10, y0 - 10, x1 + 10, y1 + 4), fill=rgb('#e6d8ba'))
    # the wire the lights hang on
    pts = [(x, int(9 + 17 * 4 * ((x % 214) / 214) * (1 - (x % 214) / 214))) for x in range(0, W + 1, 6)]
    d.line(pts, fill=rgb('#1c2036'), width=2)
    return np.array(im)[:, :, ::-1].copy()


def view():
    """out of the window: night over the sea, the airport's lights, the moon, a palm"""
    x0, y0, x1, y1 = WIN
    w, h = x1 - x0, y1 - y0
    a = np.zeros((h, w, 3), np.uint8)
    top, low = np.array((52, 24, 14)), np.array((112, 66, 44))
    for y in range(h): a[y] = (top + (low - top) * (y // 8 * 8) / h).astype(np.uint8)
    r = np.random.default_rng(8)
    for _ in range(38):
        x, y = int(r.integers(2, w - 3)), int(r.integers(3, 100))
        a[y:y + 2, x:x + 2] = (150, 170, 190) if r.random() < .7 else (235, 235, 235)
    cv2.circle(a, (58, 40), 30, (112, 82, 68), -1, cv2.LINE_AA)
    cv2.circle(a, (58, 40), 22, (205, 236, 250), -1, cv2.LINE_AA)
    for cx, cy, rr in ((50, 34, 5), (66, 46, 4), (62, 29, 3)): cv2.circle(a, (cx, cy), rr, (180, 214, 232), -1, cv2.LINE_AA)
    a[126:] = (66, 36, 20)
    for _ in range(46):                                                                  # the moon on the water
        y = int(r.integers(128, h - 3)); x = int(r.normal(58, 6 + (y - 126) * .5))
        if 0 < x < w - 10: a[y:y + 2, x:x + int(r.integers(4, 10))] = (170, 160, 130)
    for x in range(150, w - 4, 11):
        y = 124 + int(r.integers(-1, 2)); a[y:y + 3, x:x + 3] = ((60, 180, 255), (210, 225, 235), (80, 200, 255), (100, 100, 235))[r.integers(4)]
    ink = (30, 16, 10)
    trunk = np.array([(98 + int(16 * (1 - u) ** 2), int(h - u * 98)) for u in np.linspace(0, 1, 12)], np.int32)
    cv2.polylines(a, [trunk], False, ink, 7, cv2.LINE_AA)
    cx, cy = trunk[-1]
    for ang, ln in ((-175, 46), (-140, 42), (-105, 30), (-65, 34), (-30, 44), (5, 40), (168, 30)):
        t = np.radians(ang)
        pts = [(cx + np.cos(t) * ln * u, cy + np.sin(t) * ln * u + 24 * u * u) for u in np.linspace(0, 1, 9)]
        up = [(x, y - 7 * np.sin(np.pi * i / 8)) for i, (x, y) in enumerate(pts)]
        dn = [(x, y + 3 * np.sin(np.pi * i / 8) + (3 if i % 2 else 0)) for i, (x, y) in enumerate(pts)]
        cv2.fillPoly(a, [np.array(up + dn[::-1], np.int32)], ink, cv2.LINE_AA)
    return a


def mullions(im):
    x0, y0, x1, y1 = WIN
    c = (122, 150, 168)
    cv2.rectangle(im, ((x0 + x1) // 2 - 3, y0), ((x0 + x1) // 2 + 2, y1), c, -1)


def sill(im):
    x0, y0, x1, y1 = WIN
    cv2.rectangle(im, (x0 - 18, y1), (x1 + 18, y1 + 12), (150, 180, 200), -1)
    cv2.rectangle(im, (x0 - 18, y1 + 9), (x1 + 18, y1 + 12), (96, 116, 134), -1)


def light():
    """how much firelight reaches each pixel"""
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    d = ((x - 640) / 470) ** 2 + ((y - 500) / np.where(y < 500, 300, 250)) ** 2
    L = 1.3 / (1 + 1.6 * d ** 1.15)
    L[y >= 604] *= 1.0 + .35 * np.exp(-((x[y >= 604] - 640) / 300) ** 2)             # it pools on the floor
    L[:MANTEL, 390:891] *= .78
    L[MANTEL + 19:MANTEL + 30, 318:962] *= .75
    return np.minimum(L, 1.15)


def strip():
    im = Image.new('RGB', (W, H - STRIP), rgb('#0b1533'))
    d = ImageDraw.Draw(im)
    f = ImageFont.truetype(show.J5, 23)
    d.text((34, 30), "the fire's on. reply with one thing from this year you're done with, and we'll put it on.", font=f, fill=rgb('#d9cfb4'), anchor='ls')
    d.text((W - 34, 30), '@officenoun', font=ImageFont.truetype(show.J7, 23), fill=rgb('#ffb81f'), anchor='rs')
    d.line((0, 0, W, 0), fill=rgb('#2a355f'), width=2)
    return np.array(im)[:, :, ::-1].copy()


def tray():
    """a big wire in-tray, seen a little from above, with its label. BGRA"""
    w, h = 344, 66
    a = np.zeros((h, w, 4), np.uint8)
    steel, shine, dim = (170, 165, 160, 255), (232, 236, 240, 255), (96, 90, 92, 255)
    def ln(p, q, c, t=3): cv2.line(a, p, q, c, t, cv2.LINE_8)
    ln((28, 8), (w - 29, 8), dim, 3)                      # back rim
    for p, q in (((28, 8), (6, 26)), ((w - 29, 8), (w - 7, 26))): ln(p, q, steel)
    for x in range(20, w - 14, 24): ln((x, 27), (int(x + (w / 2 - x) * .05), h - 5), steel, 2)
    ln((4, 26), (w - 5, 26), shine, 4)                    # front rim
    ln((14, h - 4), (w - 15, h - 4), steel, 4)
    ln((4, 26), (14, h - 4), steel, 4); ln((w - 5, 26), (w - 15, h - 4), steel, 4)
    x, y = w // 2 - 34, 33
    cv2.rectangle(a, (x, y), (x + 68, y + 27), (203, 238, 255, 255), -1)
    cv2.rectangle(a, (x, y), (x + 68, y + 27), (60, 40, 30, 255), 2)
    t = Image.fromarray(a[:, :, [2, 1, 0, 3]])
    ImageDraw.Draw(t).text((w // 2, y + 14), 'IN', font=ImageFont.truetype(show.J7, 23), fill=(19, 32, 77, 255), anchor='mm')
    return np.array(t)[:, :, [2, 1, 0, 3]].copy()


def log_cells(w, h, seed, lit=1.0):
    """a log in fire-sized squares: dark bark in streaks, a pale end, glowing along the bottom and in a few long cracks"""
    r = np.random.default_rng(seed)
    c = np.zeros((h, w, 3), np.uint8); m = np.zeros((h, w), bool); g = np.zeros((h, w), np.float32)
    for y in range(h):
        cut = 1 if y in (0, h - 1) else 0
        m[y, cut:w - cut] = True
        x = cut
        while x < w - cut:
            n = int(r.integers(4, 12))
            c[y, x:min(w - cut, x + n)] = ((16, 26, 50), (21, 35, 64), (11, 19, 36))[r.integers(3)]
            x += n
    c[0, 1:w - 1] = (30, 56, 100)
    g[h - 1, 1:w - 1] = .72
    for k in range(max(2, w // 13)):                                                     # cracks
        x, y = int(5 + k * (w - 8) / max(2, w // 13)), int(r.integers(2, h - 2))
        for i in range(int(r.integers(5, 10))):
            if x + i < w - 1:
                g[y, x + i] = .9 if 0 < i < 4 else .6
                if i == 3: y = min(h - 2, max(1, y + (1 if r.random() < .5 else -1)))
    for y in range(1, h - 1):                                                            # the cut end
        for x in range(0, 4):
            m[y, x] = True; g[y, x] = .12
            c[y, x] = (76, 138, 196) if 0 < x < 3 and 1 < y < h - 2 else (44, 88, 142)
    return c, m, g * lit
