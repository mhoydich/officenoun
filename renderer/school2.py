"""night school, second shift: six more plates"""
import random
from school import *
from school import _t
def voyager(top):
    ex, ey, k = 176, 1508, 54; o = [f'<clipPath id="vc"><rect y="{top + 6}" width="1600" height="{1512 - top}"/></clipPath><g clip-path="url(#vc)">']
    for h in range(24, 0, -1): o.append(O(ex, ey, h * k, ['#13204d', '#182860'][h % 2] if h < 24 else '#1d2f70', S_(3, '#3b56ad') if h % 6 else S_(6, '#8fb4ff')))
    o.append('</g>' + R(0, 1508, W, 6, '#8fb4ff'))
    o.append(D(f'M{ex} {ey}L{ex + 24 * k * math.cos(-.62)} {ey + 24 * k * math.sin(-.62)}', 'none', f'stroke="{SUN}" stroke-width="7" stroke-dasharray="4 20" stroke-linecap="round"'))
    vx, vy = ex + 24 * k * math.cos(-.62), ey + 24 * k * math.sin(-.62)
    o.append(f'<image href="{N("satellite", "body-gold", "none", "square-red")}" x="{vx - 60}" y="{vy - 190}" width="300" height="300" {PIX}/>')
    o.append(D(f'M{ex - 46} 1508A46 46 0 0 1 {ex + 46} 1508Z', MINT, S_(6, CREAM)) + T(64, 1572, 'us. the moon is 1.3 seconds away and the sun is 8 minutes.', 38, 700, CREAM))
    o.append(O(ex + 4.1 * k * math.cos(-.5), ey + 4.1 * k * math.sin(-.5), 13, LIT) + T(ex + 4.1 * k * math.cos(-.5) + 26, ey + 4.1 * k * math.sin(-.5) + 12, 'neptune, 4 hours', 40, 700, LIT))
    o.append(T(ex + 12 * k * math.cos(-.28) + 20, ey + 12 * k * math.sin(-.28), '12 hours', 40, 700, '#6f8be0') + T(1484, 1330, '24 hours', 40, 700, LIT, 'end'))
    return ''.join(o)
OPS = '×−+÷÷−−+÷×+−−+÷×−+÷××+−++'
def ada(top):
    w, h, g = 272, 196, 28; y0 = top + 44; o = []
    for i, c in enumerate(OPS):
        x, y = 64 + (i % 5) * (w + g), y0 + i // 5 * (h + g); bad = i == 3
        o.append(D(f'M{x} {y}H{x + w - 34}L{x + w} {y + 34}V{y + h}H{x}Z', CORAL if bad else PAPER) + ''.join(R(x + 20 + q * 26, y + h - 26, 12, 14, INK, 'opacity=".25"') for q in range(9) if (i * 7 + q * 3) % 4))
        o.append(T(x + 20, y + 46, str(i + 1), 36, 600, INK, fam='Plex') + T(x + w / 2 + 8, y + 146, c, 150, 700, INK, 'middle'))
    x, y = 64 + 3 * (w + g), y0; o.append(f'<path d="M{x + 60} {y + 92}C{x + 20} {y + 140} {x + 62} {y + 178} {x + 104} {y + 160}M{x + 214} {y + 150}C{x + 262} {y + 110} {x + 220} {y + 58} {x + 176} {y + 74}" fill="none" stroke="{PAPER}" stroke-width="11" stroke-linecap="round"/><path d="M{x + 88} {y + 138}l24 20l-30 14M{x + 194} {y + 54}l-26 20l30 14" fill="none" stroke="{PAPER}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>')
    return ''.join(o)
CENT = [(5, 1074), (10, 1109), (15, 1126), (20, 1148), (25, 1162), (30, 1174), (35, 1181), (40, 1188), (45, 1197), (50, 1207), (55, 1214), (60, 1219), (65, 1225), (70, 1230), (75, 1236), (80, 1243), (85, 1254), (90, 1267), (95, 1293)]
def ox(top):
    lo_, hi, bw = 1072, 1296, 4; p = 1472 / ((hi - lo_) / bw); base = 1570; cnt = {}; n = 0; o = []
    for i in range(787):
        q = (i + .5) / 787 * 100
        if q < 5 or q > 95: continue
        for (a, u), (b, v) in zip(CENT, CENT[1:]):
            if a <= q <= b: lb = u + (v - u) * (q - a) / (b - a); break
        k = int((lb - lo_) // bw); cnt[k] = cnt.get(k, 0) + 1; n += 1
    X = lambda lb: 64 + (lb - lo_) / bw * p
    for k, c in cnt.items():
        for j in range(c): o.append(O(round(64 + p * (k + .5), 1), round(base - p * (j + .5), 1), round(p * .41, 1), CORAL if k == int((1207 - lo_) // bw) else INK))
    o.append(R(64, base + 6, 1472, 8, INK) + ''.join(T(X(q), base + 60, f'{q:,}', 34, 600, INK, 'middle', fam='Plex') for q in (1100, 1150, 1250)))
    hi_ = max(cnt.values()) * p; yy = base - hi_ - 150
    o.append(R(X(1198) - 4, yy + 110, 8, base - yy - 104, RED) + R(X(1207) + 4, yy - 6, 8, base - yy + 12, INK))
    o.append(R(X(1198) - 470, yy + 74, 474, 82, RED) + T(X(1198) - 24, yy + 132, 'the ox: 1,198 lb', 58, 700, PAPER, 'end', sp=-1.5) + R(X(1207) + 4, yy - 26, 556, 82, INK) + T(X(1207) + 28, yy + 32, 'middle guess: 1,207', 58, 700, PAPER, sp=-1.5))
    return ''.join(o)
def two(top):
    o = []; y = top + 26; heads = [x for x in ('lips', 'bubble-speech', 'cordlessphone', 'bell', 'mug', 'taco-classic', 'frog', 'moon', 'watermelon', 'owl', 'toaster', 'rainbow', 'crab', 'pineapple', 'boombox', 'snowman', 'cherry', 'whale', 'doughnut', 'bonsai', 'cat', 'pizza', 'robot', 'sunset', 'duck', 'paintbrush', 'tiger', 'mailbox', 'cloud', 'fox', 'egg')]
    bod = ['body-red', 'body-computerblue', 'body-gold', 'body-green', 'body-teal', 'body-purple', 'body-orange']; gl = ['square-red', 'square-blue', 'square-black', 'square-orange', 'square-teal']; i = 0; prev = None
    for r, z in enumerate((184, 180, 172, 154, 84)):
        n = 2 ** r; pt = 1472 / n; xs = [64 + pt * (c + .5) for c in range(n)]
        if prev: o.append(''.join(D(f'M{prev[0][c // 2]:.0f} {prev[1]}V{y - 22}H{x:.0f}V{y + 14}', 'none', S_(7 if r < 4 else 5, INK)) for c, x in enumerate(xs)))
        for x in xs: o.append(f'<image href="{N(heads[i % 31], bod[i % 7], "none", gl[i % 5])}" x="{x - z / 2:.0f}" y="{y}" width="{z}" height="{z}" {PIX}/>'); i += 1
        prev = (xs, y + z + 2); y += z + 42
    y -= 20
    for r, rad in ((5, 15), (6, 8), (7, 4.4), (8, 2.5), (9, 1.4)):
        n = 2 ** r; pt = 1472 / n; o.append(''.join(O(round(64 + pt * (c + .5), 1), round(y + rad, 1), rad, INK) for c in range(n))); y += rad * 2 + 15
    o.append(R(64, y, 1472, 4, INK) + R(64, y + 12, 1472, 3, INK) + R(64, y + 22, 1472, 2, INK))
    return ''.join(o)
def pyth(top):
    a, b = 250, 446; s = a + b; o = []; y = top + 96; C = [CORAL, INK, '#33488f', MINT]
    for i, x in enumerate((64, 1536 - s)): o.append(R(x, y, s, s, PAPER) + f'<rect x="{x}" y="{y}" width="{s}" height="{s}" fill="none" stroke="{INK}" stroke-width="8"/>')
    x = 64; tri = [f'M{x} {y}h{b}L{x} {y + a}Z', f'M{x + s} {y}v{b}L{x + b} {y}Z', f'M{x + s} {y + s}h{-b}L{x + s} {y + b}Z', f'M{x} {y + s}v{-b}L{x + a} {y + s}Z']
    o += [D(t, C[i], S_(6, INK)) for i, t in enumerate(tri)]
    x = 1536 - s; tri = [f'M{x} {y + a}h{b}L{x} {y + s - b + b}Z', f'M{x + b} {y + a}V{y + s}H{x}Z', f'M{x + b} {y}h{a}V{y + a}Z', f'M{x + b} {y}V{y + a}H{x + s}Z']
    return ''.join(o)
PL.update({
 'voyager': lambda: frame(6, INK, CREAM, ['say hi to voyager 1', 'and it hears you tomorrow.'], ['since november 18 it takes light a whole day to get', 'there. say hi to us and it was seven minutes last time.'], 'distance: nasa/jpl. rings are hours, to scale', 'officenoun.xyz/live', N('wave', 'body-orange', 'sunset', 'square-blue'), voyager),
 'ada': lambda: frame(7, MINT, INK, ['the first computer program', 'had a bug in it. line 4.'], ['ada lovelace, 1843. it divides the wrong way round. nobody', "could run it to check, because the computer didn't exist."], 'taylor\'s scientific memoirs, note g', 'officenoun.xyz/board', N('computer' if False else 'laptop', 'body-red', 'none', 'square-black'), ada, ac=CORAL, tail='ours has bugs too. tell us what to fix. the coin promises nothing.'),
 'ox': lambda: frame(8, '#ffd994', INK, ['787 people guessed what an', 'ox weighed. the middle guess', 'was off by nine pounds.'], ["plymouth, england. galton wrote it up in 1907. so we're", 'asking everybody too: what would you fix first?'], 'galton, vox populi. the middle 90%', 'officenoun.xyz/board', N('cow', 'body-computerblue', 'none', 'square-red'), ox, ac=CORAL),
 'two': lambda: frame(9, PINK, INK, ['tell two people. they each', 'tell two people. after 32', "rounds it's everybody on earth."], ['round one is the hard one.'], 'round 32 alone is 4.3 billion people', 'officenoun.xyz/two', None, two, coin=False, tail='no prize. nobody gets paid.', ac=CORAL),
})
if __name__ == '__main__':
    out = sys.argv[1]; pick = sys.argv[2:]
    shoot([(PL[k](), W, H, f'/tmp/ns-{k}.png') for k in pick])
    for k in pick: Image.open(f'/tmp/ns-{k}.png').convert('RGB').quantize(200, dither=0).save(f'{out}/school-{k}.png')
