"""somebody asked for dark blue on the tree.   python3 darkblue.py out.png"""
import sys, json, random
from badge import *
W, H = 1600, 2000
D = json.load(open('/tmp/treefilm/pts.json'))
def scene():
    random.seed(4); s = [R(0, 0, W, H, '#0b1533'), T(56, 262, 'dark blue.', 268, 700, CREAM, sp=-13), T(60, 366, "it's yours.", 104, 700, '#8fb4ff', sp=-4.4)]
    cx, top, th = 1010, 470, 1230; tw = th * .42
    for y0, y1, a, q in reversed(D['tiers']):
        for k, m in (('#1c7a68', -1), ('#155f55', 1)): s.append(f'<path d="M{cx} {top+y0*th:.0f}L{cx+m*a*tw:.0f} {top+y0*th:.0f}L{cx+m*q*tw:.0f} {top+y1*th:.0f}L{cx} {top+y1*th:.0f}Z" fill="{k}"/>')
    s += [R(cx - 34, top + th, 68, 74, '#a4552f'), R(cx - tw * 1.02, top + th + 74, tw * 2.04, 12, '#33488f')]
    P = [p for p in D['p']]; col = ['#ffb81f', '#ff9fb0', '#ff5f3f']; s += [O(cx + x * tw, top + y * th, 6.4, col[k] if random.random() > .02 else '#b79bff') for x, y, k in P]
    st = []; import math
    for i in range(16): a = i * math.pi / 8 - math.pi / 2; r = 84 * (.2 if i % 2 else .55 if i % 4 else 1); st.append(f'{cx+math.cos(a)*r:.1f} {top-14+math.sin(a)*r:.1f}')
    s += [f'<path d="M{"L".join(st)}Z" fill="#ffeecb"/>']
    lx, ly = min(((cx + x * tw, top + y * th) for x, y, k in P), key=lambda q: abs(q[0] - (cx - 150)) + abs(q[1] - (top + .53 * th))); s += [O(lx, ly, 92, '#2b4be0').replace('/>', ' opacity=".28"/>'), O(lx, ly, 58, '#2b4be0').replace('/>', ' opacity=".5"/>'), O(lx, ly, 30, '#2b4be0'), f'<circle cx="{lx:.0f}" cy="{ly:.0f}" r="30" fill="none" stroke="#ffeecb" stroke-width="7"/>', f'<path d="M{lx-46:.0f} {ly:.0f}H{506}" stroke="#ffeecb" stroke-width="5"/>']
    s += [T(60, ly + 2, "there's one on", 66, 700, CREAM, sp=-2.6), T(60, ly + 70, 'already.', 66, 700, CREAM, sp=-2.6), T(60, ly + 164, "it's for bigodes.", 66, 700, '#8fb4ff', sp=-2.6)]
    s += [T(60, 1930, 'officenoun.xyz/lastchristmas', 60, 700, SUN, sp=-2), sig(1540, 1930, CREAM, 46)]
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(), W, H, '/tmp/db.png')]); Image.open('/tmp/db.png').convert('RGB').quantize(200, dither=0).save(sys.argv[1])
