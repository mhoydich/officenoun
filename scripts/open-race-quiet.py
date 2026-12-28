#!/usr/bin/env python3
"""The quiet bit between one race and the next, so the join doesn't jump.

    python3 scripts/open-race-quiet.py FILMS OUT          FILMS has race-1.mp4 to race-8.mp4, OUT gets raw pictures to encode

From 4:42 everybody's gone and the camera's drifting over empty grass. So the owl comes out and mows a stripe, and then the
picture closes to the same navy as the card's box. The next race opens out of that navy in its first second. The clock doesn't
move: a race is still five minutes, to the picture. It writes OUT/N.y4m (4:42 to 5:00 of race N, three pieces) and OUT/all.y4m
(0:00 to 0:06, one piece, the same for everybody). scripts/open-race-encode.sh has the settings for x264 after that.
Needs numpy and ffmpeg. The owl's the guard off our walls, and he's CC0.
"""
import json, os, subprocess, sys
import numpy as np

W, H, FPS = 1280, 720, 30
FROM, SECS = 282, 18                      # 4:42, and eighteen seconds of it
BOX = (640, 0, 1280, 336)                 # the card's. it's never touched
DRIFT = 38 / FPS                          # how far the grass goes by in a picture
Z, STEP, START, GROUND = 4, 4, 30, 688    # an art pixel, how far he gets in a picture, when he sets off, where his feet are
SHUT, OPEN = (16.4, 17.6), (0.15, 1.2)    # when it closes, and when the next one opens

def yuv(c):
    r, g, b = (int(c.lstrip("#")[i:i + 2], 16) / 255 for i in (0, 2, 4)); y = .2126 * r + .7152 * g + .0722 * b
    return round(16 + 219 * y), round(128 + 224 * (b - y) / 1.8556), round(128 + 224 * (r - y) / 1.5748)

# the mower, one letter to an art pixel. d dark, r red, R lighter red, g grey, w white
MOWER = ["..............", "...gg.........", "..rrrrrrrr....", ".rRRRRRRRRr...", ".rrrrrrrrrrr..", ".rrrrrrrrrrrr.", "ddd.....rrddd.", "dwd.......dwd.", "ddd.......ddd."]
INK = {"d": "#1d1f33", "r": "#d8382f", "R": "#ff6b5c", "g": "#8b8fa8", "w": "#d9dbe8", "o": "#7a5a3a"}

def sprite(owl):
    """him, the handle and the mower, as a grid of colours or None. he's on the left, pushing right"""
    g = [[None] * 62 for _ in range(34)]
    for i, c in enumerate(owl):
        if c: g[i // 32 + 1][i % 32] = c
    for k in range(13):                                             # the handle, from his hand down to the engine
        x, y = 27 + k, 21 + (k * 9) // 13
        for q in (y, y + 1): g[q][x] = INK["g"]
    for y, row in enumerate(MOWER):
        for x, c in enumerate(row):
            if c != ".": g[y + 24][x + 39] = INK[c]
    return g

def put(planes, x, y, w, h, c):
    x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + w), min(H, y + h)
    if x0 >= x1 or y0 >= y1: return
    for p, v, k in zip(planes, c, (1, 2, 2)): p[y0 // k:y1 // k, x0 // k:x1 // k] = v

def close(planes, a, navy):
    if a <= 0: return
    for p, v, k in zip(planes, navy, (1, 2, 2)):
        keep = p[BOX[1] // k:BOX[3] // k, BOX[0] // k:BOX[2] // k].copy(); p[:] = np.rint(p * (1 - a) + v * a).astype(np.uint8); p[BOX[1] // k:BOX[3] // k, BOX[0] // k:BOX[2] // k] = keep

ease = lambda t, a, b: (lambda k: k * k * (3 - 2 * k))(min(1, max(0, (t - a) / (b - a))))

def pictures(path, at, n):
    size = W * H * 3 // 2
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-ss", str(at), "-i", path, "-frames:v", str(n), "-f", "rawvideo", "-pix_fmt", "yuv420p", "-"], stdout=subprocess.PIPE, bufsize=size)
    for _ in range(n):
        b = np.frombuffer(p.stdout.read(size), np.uint8).copy(); y = b[:W * H].reshape(H, W); u = b[W * H:W * H * 5 // 4].reshape(H // 2, W // 2); v = b[W * H * 5 // 4:].reshape(H // 2, W // 2)
        yield b, (y, u, v)
    p.stdout.close(); p.wait()

def mow(planes, n, him, parts):
    """n is the picture, counting from 4:42"""
    k = n - START
    if k < 0: return
    left = (-62 * Z + k * STEP); blade = left + 50 * Z                # where he is, and how far he's cut
    y, u, v = planes
    if blade > 0:
        a, b = GROUND - 13 * Z, GROUND + 2 * Z; cut = min(W, blade // 2 * 2); y[a:b, :cut] = np.clip(y[a:b, :cut].astype(np.int16) + 11, 16, 235); u[a // 2:b // 2, :cut // 2] = np.clip(u[a // 2:b // 2, :cut // 2].astype(np.int16) - 5, 16, 240)
    if left >= W: return
    bob = Z if (n // 7) % 2 else 0; top = GROUND - 33 * Z
    for r, c, wide, col, is_owl in parts: put(planes, left + c * Z, top + r * Z - (bob if is_owl else 0), wide * Z, Z, col)
    for j in range(5):                                               # clippings
        q = (n * 3 + j * 11) % 26; put(planes, left + (40 - q // 2 - j) * Z, GROUND - (2 + int(9 * np.sin(np.pi * q / 26)) + j % 3) * Z, Z, Z, yuv("#2f7d3b" if j % 2 else "#8be08a"))

def main(films, out):
    here = os.path.dirname(os.path.abspath(__file__)); owl = json.load(open(os.path.join(here, "open-race-owl.json"))); him = sprite(owl); parts = []
    for r, row in enumerate(him):
        c = 0
        while c < len(row):
            if row[c] is None: c += 1; continue
            e = c
            while e < len(row) and row[e] == row[c] and (e < 32) == (c < 32): e += 1
            parts.append((r, c, e - c, yuv(row[c]), c < 32 and r < 34)); c = e
    os.makedirs(out, exist_ok=True); head = f"YUV4MPEG2 W{W} H{H} F{FPS}:1 Ip A1:1 C420mpeg2\n".encode(); navy = None
    for k in range(1, 9):
        with open(f"{out}/{k}.y4m", "wb") as f:
            f.write(head)
            for n, (b, pl) in enumerate(pictures(f"{films}/race-{k}.mp4", FROM, SECS * FPS)):
                navy = navy or (int(pl[0][100, 960]), int(pl[1][50, 480]), int(pl[2][50, 480])); keep = pl[0][:336, 640:].copy()
                mow(pl, n, him, parts); close(pl, ease(n / FPS, *SHUT), navy); assert np.array_equal(keep, pl[0][:336, 640:]); f.write(b"FRAME\n" + b.tobytes())
        print(k, "done", flush=True)
    with open(f"{out}/all.y4m", "wb") as f:
        f.write(head)
        for n, (b, pl) in enumerate(pictures(f"{films}/race-1.mp4", 0, 6 * FPS)): close(pl, 1 - ease(n / FPS, *OPEN), navy); f.write(b"FRAME\n" + b.tobytes())
    print("navy", navy)

if __name__ == "__main__": main(*sys.argv[1:3])
