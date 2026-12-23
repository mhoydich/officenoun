"""how many lines a thread full of wallets already has in it.   python3 thread.py out.png N 'their name' [title]"""
import sys
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/penny']
from serious import *
def lines(n, who, l1, l2=''):
    cx, cy, r = 800, 1010, 610; P = ring(n, cx, cy, r); s = [R(0, 0, W, H, NIGHT)]; z = min(172, 1430 / max(sum(.27 if c in "iljI.,'! " else .36 if c in 'ftr' else .84 if c in 'mw' else .57 for c in t) for t in (l1, l2 or l1)) / .955)
    s += [T(84, 60 + z * .78, l1, z, 700, PALE, sp=-z * .045)] + ([T(84, 60 + z * 1.74, l2, z, 700, PALE, sp=-z * .045)] if l2 else [])
    if l2: cy += 70; P = ring(n, cx, cy, r - 30)
    w = max(1.1, 4.4 - n * .045); o = max(.42, .95 - n * .009)
    for i in range(n):
        for j in range(i): d = min(i - j, n - i + j); s.append(f'<path d="M{P[i][0]:.1f} {P[i][1]:.1f}L{P[j][0]:.1f} {P[j][1]:.1f}" stroke="{CU[3] if d % 2 else CU[4]}" stroke-width="{w:.1f}" opacity="{o:.2f}"/>')
    s += [O(round(x, 1), round(y, 1), max(8, 19 - n * .11), PALE) for x, y in P]; k = f'{n*(n-1)//2:,} lines.'
    return s + [T(84, 1916, k, 150, 700, CU[4], sp=-6.8)] + [M(1516, 1862 + i * 46, t, 34, FINE, 'end', 500) for i, t in enumerate(who.split('|'))]
if __name__ == '__main__': out, n, who = sys.argv[1], int(sys.argv[2]), sys.argv[3]; save(lines(n, who, *sys.argv[4:6]), out)
