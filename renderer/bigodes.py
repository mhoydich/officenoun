"""bigodes. from his photos: white, black over both ears, and the moustache he was named for.   python3 bigodes.py out.png"""
import sys, random
from badge import *
import folk
P = {k: {p['filename']: p for p in folk.IMGS[k]} for k in ('bodies', 'heads', 'glasses')}
B, B2, WH, SH, PK = '1c1b22', '33313d', 'ffffff', 'e4e2e6', 'e9a6a0'
def grid():
    g = folk.grid([P['bodies']['body-foggrey'], P['heads']['head-cat'], P['glasses']['glasses-square-frog-green']])
    for y in range(32):
        for x in range(32):
            c = g[y][x]
            if c: g[y][x] = {'1f1d29': B, 'caeff9': 'cfaea3' if y < 10 else WH, '8dd122': 'b7c26b', '7cc4f2': WH, 'fa6fe2': PK, '5a6b7b': WH, 'cbc1bc': WH}.get(c, c)
    def put(y, xs, c, force=False):
        for x in xs:
            if g[y][x] or force: g[y][x] = c
    put(7, (16,), WH); put(8, (15, 16, 17), WH); put(9, (14, 15, 16, 17, 18), WH); put(10, (14, 15, 16, 17, 18), WH)
    for y in (11, 12, 14, 15, 16): put(y, (16,), WH)
    put(7, (12, 20), B2); put(8, (11, 21), B2)
    for y in (14, 15, 16): put(y, (7, 8, 9, 23), WH)
    put(16, (8, 23), SH); put(20, (8, 23), SH)
    put(17, (16, 17), PK); put(17, (11, 22), B); put(18, range(11, 23), B); put(18, (11, 22), B); put(19, range(13, 21), B); put(19, (16, 17), B2)
    for y, xs in ((23, (20, 21, 22)), (24, (19, 20, 21, 22)), (25, (19, 20, 21, 22)), (26, (20, 21, 22)), (27, (21, 22)), (27, (9,)), (28, (9, 10)), (29, (9,))): put(y, xs, B)
    for y in (24, 25, 26, 30): put(y, (9,), SH)
    for x, y in ((23, 30), (24, 30), (24, 29), (25, 29), (25, 28), (26, 28), (26, 27), (26, 26), (26, 25), (25, 25), (25, 24)): g[y][x] = B
    return g
def art(): g = grid(); return ''.join(f'<rect x="{x}" y="{y}" width="1.02" height="1.02" fill="#{g[y][x]}"/>' for y in range(32) for x in range(32) if g[y][x])
def scene(W=1600, H=2000):
    r = random.Random(15); z = 25; seat = 1330
    s = [R(0, 0, W, H, '#101a42')] + [O(r.randint(20, W - 20), r.randint(20, 1300), r.choice([2.5, 3.5, 5]), '#ffeecb') for _ in range(90)]
    s += [f'<circle cx="800" cy="700" r="600" fill="#1b2a63"/><circle cx="800" cy="700" r="520" fill="#ffeecb"/>', O(520, 470, 62, '#f3dfb2'), O(1130, 520, 88, '#f3dfb2'), O(1190, 860, 44, '#f3dfb2'), O(420, 800, 36, '#f3dfb2'), O(700, 290, 40, '#f3dfb2')]
    s += [R(420, seat + 60, 26, 170, '#0b1230'), R(1154, seat + 60, 26, 170, '#0b1230'), f'<rect x="392" y="{seat-430}" width="816" height="470" rx="70" fill="#c9462c"/><rect x="432" y="{seat-392}" width="736" height="400" rx="46" fill="{CORAL}"/><rect x="340" y="{seat-20}" width="920" height="104" rx="52" fill="#c9462c"/><rect x="340" y="{seat-34}" width="920" height="88" rx="44" fill="{CORAL}"/>']
    s += [R(0, seat + 228, W, 500, '#0b1230'), f'<g transform="translate({800-16*z+10} {seat-30-32*z+z}) scale({z})" shape-rendering="crispEdges">{art()}</g>', f'<rect x="340" y="{seat-34}" width="920" height="26" rx="13" fill="{CORAL}" opacity="0"/>']
    s += [T(800, 1742, 'bigodes', 236, 700, CREAM, 'middle', sp=-11), T(800, 1878, 'one of the kindest cats on tezos', 76, 500, SUN, 'middle', sp=-2.3), T(800, 1960, "this chair's his.", 60, 500, CREAM, 'middle', sp=-1.6)]
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(), 1600, 2000, '/tmp/bg.png')]); Image.open('/tmp/bg.png').convert('RGB').quantize(230, dither=0).save(sys.argv[1])
