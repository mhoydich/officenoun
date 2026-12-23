"""a notice about the supply closet: nine thousand fake tools at the top of the list.   python3 staplers.py out.png"""
import sys, random
from badge import *
W, H = 1600, 2000
cache = {}
def im(h, b, g, x, y, z):
    k = (h, b, g)
    if k not in cache: cache[k] = N(h, 'body-' + b, 'none', 'square-' + g)
    return f'<image href="{cache[k]}" x="{x:.1f}" y="{y:.1f}" width="{32*z:.1f}" height="{32*z:.1f}" {PIX}/>'
def scene():
    s = [R(0, 0, W, H, '#ffb81f'), T(56, 214, "popular isn't", 236, 700, INK, sp=-11.4), T(56, 424, 'the same as safe.', 205, 700, INK, sp=-10)]
    x0, y0, w, h = 60, 500, 1480, 960; s += [R(x0 + 14, y0 + 20, w, h, '#b87f0c'), R(x0, y0, w, h, '#13204d'), R(x0 + 22, y0 + 22, w - 44, h - 44, '#22356f')]
    z, cols, rows = 6.1, 6, 3; cw = (w - 80) / cols; ch = (h - 60) / rows
    for r in range(rows):
        fy = y0 + 30 + (r + 1) * ch - 40
        for c in range(cols):
            cx = x0 + 40 + (c + .5) * cw; bad = not (r == 1 and c == 4); s += [im('stapler', 'red' if bad else 'green', 'fullblack' if bad else 'black', cx - 16 * z, fy - 32 * z, z)]
            tag = 'top rated' if bad else 'ours'; tw = 176; s += [R(cx - tw / 2, fy + 10, tw, 38, '#ffeecb' if bad else '#79d3bd'), T(cx, fy + 38, tag, 32, 700, INK, 'middle', sp=-1)]
        s += [R(x0 + 22, fy, w - 44, 10, '#8fb4ff')]
    s += [T(60, 1580, 'if you run ai agents: this week about 9,100 fake skills', 57, 500, INK, sp=-1.9), T(60, 1650, 'climbed to the top of skills.sh. they were after passwords.', 57, 500, INK, sp=-1.9), T(60, 1764, 'open it and read it before your agent does.', 72, 700, '#c92c12', sp=-3)]
    s += [T(60, 1940, 'found by jfrog security research, december 21, 2026', 38, 500, INK, sp=-.9), sig(1540, 1940, INK, 40)]
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(), W, H, '/tmp/st.png')]); Image.open('/tmp/st.png').convert('RGB').quantize(200, dither=0).save(sys.argv[1])
