"""A person's Noun: whole CC0 Noun parts picked by their handle, so the same name always gets the same one."""
import hashlib, json, random
import numpy as np
D = json.load(open('data/image-data.json')); PAL, IMGS = D['palette'], D['images']

def grid(parts):
    g = [[None] * 32 for _ in range(32)]
    for p in parts:
        b = bytes.fromhex(p['data'][2:]); top, right, left = b[1], b[2], b[4]; x, y, i = left, top, 5
        while i < len(b):
            ln, c = b[i], b[i + 1]; i += 2
            while ln > 0:
                run = min(ln, right - x)
                if c:
                    for k in range(run): g[y][x + k] = PAL[c]
                x += run; ln -= run
                if x >= right: x = left; y += 1
    return g

def spr(h):
    q = random.Random(int(hashlib.sha256(h.lower().encode()).hexdigest()[:8], 16))
    p = [q.choice(IMGS[k]) for k in ('bodies', 'accessories', 'heads', 'glasses')]
    if p[2]['filename'] == 'head-void': p[2] = IMGS['heads'][(IMGS['heads'].index(p[2]) + 1) % len(IMGS['heads'])]  # the dotted head looks like glasses on their own
    g = grid(p); a = np.zeros((32, 32, 4), np.uint8)
    for y in range(32):
        for x in range(32):
            if g[y][x]: a[y, x] = [int(g[y][x][i:i + 2], 16) for i in (4, 2, 0)] + [255]
    return a
