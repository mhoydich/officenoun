"""the wallet directory. page one, and what fifty names on it are worth.   python3 serious.py page|rose|grow|million out.png"""
import sys, math, json
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/penny']; import os; os.chdir('/tmp/live/renderer')
from badge import *
from coin import CU
W, H = 1600, 2000
NIGHT, PALE, GREY, FINE = '#0b1533', '#f7f3e8', '#8a836f', '#cfc7b2'
M = lambda x, y, s, z, c, a='start', w=600: T(x, y, s, z, w, c, a, fam='Plex', sp=-z * .02)
esc = lambda s: s.replace('&', '&amp;').replace('<', '&lt;')
def page(names, hi=0, date='december 22, 2026', no=1, pencil={}):
    """fifty lines. names only, the way the first one was"""
    word = {1: 'one', 2: 'two', 3: 'three', 4: 'four', 5: 'five'}[no]; s = [R(0, 0, W, H, PALE), T(84, 236, f'page {word}.', 214 if no != 3 else 186, 700, INK, sp=-10 if no != 3 else -8.6), M(1516, 128, 'the wallet directory', 38, INK, 'end'), M(1516, 182, date, 38, GREY, 'end', 500), R(88, 296, 1428, 8, INK)]
    for i in range(50):
        c, r = divmod(i, 25); x = 88 + c * 738; y = 372 + r * 49.6; k = i + 1 + (no - 1) * 50; n = names[i] if i < len(names) else None; on = k == hi
        if on: s.append(R(x - 10, y - 37, 710, 48, SUN))
        s += [M(x + 50, y, str(k), 28, INK if n else '#b5ad97', 'end', 600 if n else 500), R(x + 72, y + 11, 618, 2.4, INK if n else FINE)]
        if not n and k in pencil: s.append(f'<text x="{x+78}" y="{y-1}" font-family="Jost" font-weight="500" font-size="36" letter-spacing="-.8" fill="#8f8772" transform="skewX(-9) translate({(y-1)*.1584:.1f} 0)">{esc(pencil[k])}</text>')
        if n: s.append(f'<text x="{x+78}" y="{y}" font-family="Jost, Noto Sans CJK SC" font-weight="700" font-size="{min(38, 600 / max(1, len(n)) / .53):.1f}" letter-spacing="-1" fill="{INK}">{esc(n)}</text>' if any(ord(q) > 0x2e80 for q in n) else T(x + 78, y, esc(n), min(38, 600 / max(1, len(n)) / .53), 700, INK, sp=-1))
    s += [R(88, 1622, 1428, 8, INK)]
    s += [T(88, 1712, 'the first phone book was a single sheet. fifty names, no numbers,', 47, 500, INK, sp=-1.2), T(88, 1768, 'new haven, 1878. this one is for wallets.', 47, 500, INK, sp=-1.2)]
    s += [T(88, 1868, 'leave a solana address and you’re on it.', 62, 700, INK, sp=-2.2), T(88, 1938, 'it comes with the holiday special.', 62, 700, '#c92c12', sp=-2.2), O(1440, 1880, 62, CU[1]), O(1440, 1880, 56, CU[3]), O(1440, 1880, 50, CU[2]), T(1440, 1900, '2¢', 58, 700, CU[4], 'middle', sp=-2)]
    return s
def ring(n, cx, cy, r, N=None): N = N or n; return [(cx + r * math.sin(2 * math.pi * i / N), cy - r * math.cos(2 * math.pi * i / N)) for i in range(n)]
def rose(n=50):
    P = ring(n, 800, 1010, 640); s = [R(0, 0, W, H, NIGHT), T(84, 190, 'fifty wallets.', 172, 700, PALE, sp=-7.8), T(84, 1908, '1,225 lines.', 172, 700, CU[4], sp=-7.8)]
    for i in range(n):
        for j in range(i): d = min(i - j, n - i + j); s.append(f'<path d="M{P[i][0]:.1f} {P[i][1]:.1f}L{P[j][0]:.1f} {P[j][1]:.1f}" stroke="{CU[3] if d % 2 else CU[4]}" stroke-width="1.5" opacity=".5"/>')
    s += [O(round(x, 1), round(y, 1), 13, PALE) for x, y in P]
    return s + [M(1516, 1836, 'everybody on the page', 36, FINE, 'end', 500), M(1516, 1884, 'can reach everybody', 36, FINE, 'end', 500), M(1516, 1932, 'else on it', 36, FINE, 'end', 500)]
def grow():
    s = [R(0, 0, W, H, NIGHT), T(84, 200, 'a wallet on its own', 146, 700, PALE, sp=-6.4), T(84, 344, 'is only an address.', 146, 700, PALE, sp=-6.4)]
    for k, (n, cx, cy, r) in enumerate(((2, 320, 640, 150), (5, 1130, 640, 190), (12, 800, 1350, 350))):
        P = [(cx - r, cy), (cx + r, cy)] if n == 2 else ring(n, cx, cy, r); s += [f'<path d="M{P[i][0]:.1f} {P[i][1]:.1f}L{P[j][0]:.1f} {P[j][1]:.1f}" stroke="{CU[3]}" stroke-width="{5 if n < 12 else 3.4}"/>' for i in range(n) for j in range(i)] + [O(round(x, 1), round(y, 1), 21 if n < 12 else 18, PALE) for x, y in P]
    s += [M(320, 900, '2 wallets, 1 line', 42, PALE, 'middle'), M(1130, 900, '5 wallets, 10 lines', 42, PALE, 'middle'), M(800, 1790, '12 wallets, 66 lines', 42, PALE, 'middle')]
    return s + [T(84, 1930, 'we send two cents to connect the next one.', 72, 700, CU[4], sp=-2.8)]
def million():
    """you name two, they each name two. nine rounds drawn, twenty is a million"""
    s = [R(0, 0, W, H, NIGHT)]; cx, cy, R0 = 800, 1060, 78; L = [[(cx, cy, 0., 2 * math.pi)]]
    for d in range(1, 10):
        row = []
        for x, y, a, b in L[-1]:
            for q in range(2): u, v = a + (b - a) * q / 2, a + (b - a) * (q + 1) / 2; m = (u + v) / 2; r = R0 * d ** .985; X, Y = cx + r * math.sin(m), cy - r * math.cos(m); s.append(f'<path d="M{x:.1f} {y:.1f}L{X:.1f} {Y:.1f}" stroke="{CU[3]}" stroke-width="{max(1.3, 6 - d * .55):.1f}" opacity="{.95 - d * .035:.2f}"/>'); row.append((X, Y, u, v))
        L.append(row)
    for d, row in enumerate(L): s += [O(round(x, 1), round(y, 1), max(2.6, 24 - d * 2.7), PALE if d else CU[4]) for x, y, *_ in row]
    return s + [T(84, 176, 'name two people.', 140, 700, PALE, sp=-6.2), T(84, 312, 'they name two.', 140, 700, PALE, sp=-6.2), M(1516, 1792, 'nine rounds drawn, 512 at the edge', 34, FINE, 'end', 500), T(84, 1922, 'round twenty is a million.', 118, 700, CU[4], sp=-5)]
def save(s, out): shoot([(svg(''.join(s), W, H), W, H, '/tmp/sr.png')]); Image.open('/tmp/sr.png').convert('RGB').quantize(255, dither=0).save(out)
if __name__ == '__main__':
    k, out = sys.argv[1:3]; save(page(json.loads(sys.argv[3]) if len(sys.argv) > 3 else ['office noun', 'nouns money'], int(sys.argv[4]) if len(sys.argv) > 4 else 0) if k == 'page' else dict(rose=rose, grow=grow, million=million)[k](), out)
