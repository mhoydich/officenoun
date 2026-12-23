"""spithas the cat, from his photo: tabby on top, white blaze, green eyes. he chews legs.   python3 spithas.py out.png"""
import sys
from badge import *
import folk, pets
P = {k: {p['filename']: p for p in folk.IMGS[k]} for k in ('bodies', 'heads', 'glasses')}
def grid():
    g = folk.grid([P['bodies']['body-foggrey'], P['heads']['head-cat'], P['glasses']['glasses-square-frog-green']]); T1, T2, T3, W_, S_ = '8b7763', '40352c', '6b5949', 'ffffff', 'e6e1d8'
    for y in range(32):
        for x in range(32):
            c = g[y][x]
            if not c: continue
            if c == '1f1d29': c = T1
            elif c == 'caeff9': c = 'e3b79c' if y < 10 else W_
            elif c == '8dd122': c = '6fbf95'
            elif c == '7cc4f2': c = W_
            elif c == 'fa6fe2': c = 'ef9a9a'
            elif c == '5a6b7b': c = 'b9574f'
            elif c == 'cbc1bc': c = W_
            g[y][x] = c
    def put(y, xs, c):
        for x in xs:
            if g[y][x]: g[y][x] = c
    put(3, (7, 8, 22, 23), T2); put(4, (7, 23), T2); put(5, (7, 23), T3); put(6, (7, 23), T3)          # ear tips
    for y in (7, 8, 9): put(y, (13, 14, 18, 19), T2 if y != 9 else T3)                                  # stripes over the eyes
    for y in (9, 10): put(y, (10, 11, 21, 22), T2 if y == 9 else T3)
    put(7, (16,), T2); put(8, (16,), W_); put(9, (15, 16, 17), W_); put(10, (15, 16, 17), W_)            # the blaze, down between the noggles
    for y in (11, 12, 14, 15, 16): put(y, (16,), W_)
    for y in (11, 12, 14, 15, 16): put(y, (7, 8, 9, 23), T2 if y in (12, 15) else T1)                     # cheeks
    put(20, (8, 23), S_)
    for y in range(21, 32):                                                                               # the back's tabby, the front's white
        put(y, (9,), T1 if y % 3 else T2); put(y, (10,), T1 if y % 3 != 1 else T3); put(y, (21, 22), T1 if y % 3 else T2)
        if y in (21, 22): put(y, (11, 20), T3)
    return g
def art(): g = grid(); return ''.join(f'<rect x="{x}" y="{y}" width="1.02" height="1.02" fill="#{g[y][x]}"/>' for y in range(32) for x in range(32) if g[y][x])
if __name__ == '__main__':
    a = pets.badge('spithas', '__', 'leg inspector, whenever possible', CORAL).replace('</svg>', '') ; z = 30
    # pets.badge draws the noun by name, so put his own over an empty wall
    s = pets.badge.__globals__; s['noun'] = lambda k: art(); a = pets.badge('spithas', '__', 'leg inspector, whenever possible', CORAL)
    shoot([(a, 1600, 2000, '/tmp/sp.png')]); Image.open('/tmp/sp.png').convert('RGB').quantize(220, dither=0).save(sys.argv[1])
