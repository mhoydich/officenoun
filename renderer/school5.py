"""night school, wednesday: true things about offices"""
from school4 import *
import ephem
def moons(top):
    M = []; d = ephem.Date('2026/1/1')
    while d < ephem.Date('2027/1/1'):
        f = ephem.next_full_moon(d); m = ephem.Moon(); m.compute(f); M.append((m.earth_distance * 149597870.7, f)); d = ephem.Date(f + 1)
    M = [x for x in M if x[1] < ephem.Date('2027/1/1')]; near = min(M)[0]; far = max(M); cx, cy, R0 = 640, top + 640, 560; r = random.Random(5)
    o = [O(r.randrange(1600), r.randrange(int(top), 1660), r.choice((1.5, 2, 3)), CREAM, 'opacity=".5"') for _ in range(150)] + [O(cx, cy, R0 + 40, SUN, 'opacity=".12"'), O(cx, cy, R0, SUN)]
    rest = sorted(M)[1:]
    for i, (km, f) in enumerate(rest): o.append(O(cx, cy, round(R0 * near / km, 1), CREAM if i % 2 == 0 else '#f3dba2'))
    for x, y, q in ((-150, -190, 110), (150, -120, 84), (-40, 60, 60), (200, 150, 104), (-230, 170, 78), (40, 290, 50), (-20, -330, 46), (300, -30, 40)): o.append(O(cx + x, cy + y, q, '#e0c284', 'opacity=".55"'))
    fr = R0 * near / far[0]; a = -.42; o.append(D(f'M{cx + R0 * math.cos(a)} {cy + R0 * math.sin(a)}L{cx + R0 * math.cos(a) + 110} {cy + R0 * math.sin(a) - 60}', 'none', S_(5, SUN)) + T(1536, cy + R0 * math.sin(a) - 130, 'tonight', 66, 700, SUN, 'end', sp=-2) + T(1536, cy + R0 * math.sin(a) - 80, f'{near:,.0f} km', 34, 600, SUN, 'end', fam='Plex'))
    a = .5; o.append(D(f'M{cx + fr * math.cos(a)} {cy + fr * math.sin(a)}L{cx + R0 * math.cos(a) + 90} {cy + R0 * math.sin(a) + 60}', 'none', S_(5, LIT)) + T(1536, cy + R0 * math.sin(a) + 120, ephem.localtime(far[1]).strftime('%B').lower(), 66, 700, LIT, 'end', sp=-2) + T(1536, cy + R0 * math.sin(a) + 168, f'{far[0]:,.0f} km', 34, 600, LIT, 'end', fam='Plex'))
    moons.n = len(M); moons.far = str(far[1]); return ''.join(o)
def fax(top):
    x0, x1, y = 300, 1300, 1340; o = [R(64, y, 1472, 14, INK)]
    for i in range(34): X = x0 + (x1 - x0) * i / 33; o.append(R(X - 4, y - (70 if i in (0, 33) else 34), 8, (70 if i in (0, 33) else 34), INK))
    for X, h_, b_, g_, yr, n in ((x0, 'fax-machine', 'body-red', 'square-blue', '1843', 'fax'), (x1, 'cordlessphone', 'body-computerblue', 'square-black', '1876', 'phone')): o.append(f'<image href="{N(h_, b_, "none", g_)}" x="{X - 270}" y="{y - 70 - 540}" width="540" height="540" {PIX}/>' + T(X, y + 106, yr, 100, 600, INK, 'middle', fam='Plex') + T(X, y + 164, n, 52, 700, INK, 'middle', sp=-1))
    o.append(T(800, y - 150, '33', 260, 700, RED, 'middle', sp=-10) + T(800, y - 86, 'years', 64, 700, RED, 'middle', sp=-2)); return ''.join(o)
POT = ['............................', '......################......', '.....##################.....', '.....##..............##.....', '.....##################.....', '.....##################.....', '.........########...........', '...........####.............', '...........o..o.............', '.......##############.......', '......#..............###....', '......#..............#..#...', '......#..............#..#...', '......#oooooooooooooo#..#...', '......#oooooooooooooo#..#...', '......#oooooooooooooo#..#...', '......#oooooooooooooo###....', '......#oooooooooooooo#......', '.......##############.......', '....####################....', '....####################....', '............................']
def coffee(top):
    c = 46; w = 28 * c; x0 = 800 - w / 2; y0 = top + 96; h = 22 * c; r = random.Random(2); o = [R(x0 - 14, y0 - 66, w + 28, h + 80, INK) + ''.join(O(x0 + 24 + i * 40, y0 - 32, 12, k) for i, k in enumerate((CORAL, SUN, MINT)))]
    for j, row in enumerate(POT):
        for i, q in enumerate(row): v = {'.': 196, '#': 58, 'o': 96}[q] + r.randint(-9, 9); o.append(R(x0 + i * c, y0 + j * c, c + .6, c + .6, f'#{v:02x}{v:02x}{min(255, v + 6):02x}'))
    o.append(T(x0 + w - 6, y0 - 20, 'is there any?', 38, 600, CREAM, 'end', fam='Plex')); return ''.join(o)
def typew(top):
    o = []; y0 = top + 330; k = 136; g = 12; word = 'typewriter'; rows = ('qwertyuiop', 'asdfghjkl', 'zxcvbnm'); pos = {}
    for j, row in enumerate(rows):
        for i, ch in enumerate(row): x = 64 + i * (k + g) + j * 58; y = y0 + 240 + j * (k + g); on = ch in word; pos[ch] = (x + k / 2, y + k / 2); o.append(f'<rect x="{x}" y="{y}" width="{k}" height="{k}" rx="26" fill="{SUN if on else "#33488f"}"/>' + T(x + k / 2, y + 92, ch, 78, 700, INK if on else '#7f97dd', 'middle'))
    x = 64
    for i, ch in enumerate(word): o.append(flap(ch, x + i * 148, top + 90, 136, 200, 168, '#22336f'))
    pts = [pos[c] for c in word]; o.append(''.join(D(f'M{a[0]} {a[1] - 78}C{a[0]} {a[1] - 78 - abs(a[0] - b[0]) * .3 - 30} {b[0]} {b[1] - 78 - abs(a[0] - b[0]) * .3 - 30} {b[0]} {b[1] - 78}', 'none', f'stroke="{CORAL}" stroke-width="7" stroke-linecap="round" opacity=".9"') for a, b in zip(pts, pts[1:]))); return ''.join(o)
def eliza(top):
    y = top + 40; o = [R(0, 1560, 1600, 14, INK)]
    o.append(R(910, y + 70, 560, 1560 - y - 70, '#a4561f') + R(950, y + 110, 480, 1560 - y - 110, SUN) + R(990, y + 170, 400, 330, '#8a4517', 'opacity=".25"') + R(990, y + 560, 400, 440, '#8a4517', 'opacity=".25"') + O(1000, y + 640, 26, INK))
    o.append(f'<image href="{N("hair", "body-grayscale-7", "tie-red", "square-black")}" x="430" y="{1560 - 430}" width="430" height="430" {PIX}/>')
    o.append(f'<rect x="64" y="{y + 60}" width="790" height="350" rx="46" fill="{PAPER}"/>' + D(f'M700 {y + 380}l170 120l-60 -170z', PAPER) + T(110, y + 180, 'would you mind', 92, 700, INK, sp=-3) + T(110, y + 278, 'leaving the', 92, 700, INK, sp=-3) + T(110, y + 366, 'room, please?', 92, 700, INK, sp=-3)); return ''.join(o)
def cubicle(top):
    n = 9; s = 1472 / n; y0 = top + 40; r = random.Random(21); o = [R(64, y0, 1472, s * 7, PAPER)]
    for j in range(7):
        for i in range(n):
            x, y = 64 + i * s, y0 + j * s; g = r.randrange(4); o.append(D([f'M{x} {y + s}V{y}H{x + s}V{y + s * .42}', f'M{x} {y}H{x + s}V{y + s}H{x + s * .58}', f'M{x + s} {y}V{y + s}H{x}V{y + s * .58}', f'M{x + s} {y + s}H{x}V{y}H{x + s * .42}'][g], 'none', S_(13, INK)))
            if (i, j) != (5, 3): o.append(R(x + s * .28, y + s * .34, s * .44, s * .2, ['#c9d3ee', '#ffd994', '#ffc3cd', '#a9e0d1'][(i * 3 + j) % 4]))
    x, y = 64 + 5 * s, y0 + 3 * s; o.append(R(x + 8, y + 8, s - 16, s - 16, SUN) + f'<image href="{N("maze", "body-red", "none", "square-black")}" x="{x + 12}" y="{y + 12}" width="{s - 24:.0f}" height="{s - 24:.0f}" {PIX}/>'); return ''.join(o)
def two_s(top):
    o = [R(130, top + 40, 1340, 1190, INK, 'opacity=".16"') + R(110, top + 20, 1340, 1190, PAPER)]; y = top + 250
    t = [('27', INK), ('84', INK), ('110', INK), ('133', INK)]; x = 190
    def num(x, y, n, z, c): return T(x, y, n, z, 700, c, sp=-z * .04) + T(x + wide(n, z, 700, -z * .04) + 8, y - z * .42, '5', z * .5, 700, CORAL)
    for i, (n, c) in enumerate(t): X = 180 + (i % 2) * 650; Y = y + i // 2 * 290; o.append(num(X, Y, n, 236, c) + (T(X + (500 if i % 2 == 0 else 430), Y - 24, '+', 150, 700, RED) if i < 3 else ''))
    o.append(R(210, y + 372, 1140, 14, INK) + num(210, y + 660, '144', 340, INK) + T(1000, y + 640, 'exactly.', 100, 700, RED, sp=-3) + ''.join(R(210, y + 740 + i * 40, q, 14, '#c9d3ee') for i, q in enumerate((1120, 640)))); return ''.join(o)
def pitch(top):
    cx = 470; y = top + 60; o = []; o.append(D(f'M{cx - 250} {y}H{cx + 250}L{cx + 40} {y + 430}V{y + 560}H{cx - 40}V{y + 430}Z', PAPER, 'opacity=".28"') + D(f'M{cx - 200} {y + 100}H{cx + 200}L{cx + 40} {y + 430}V{y + 560}H{cx - 40}V{y + 430}Z', '#06091a') + D(f'M{cx - 40} {y + 556}C{cx - 34} {y + 640} {cx - 74} {y + 690} {cx - 74} {y + 740}A74 74 0 0 0 {cx + 74} {y + 740}C{cx + 74} {y + 690} {cx + 34} {y + 640} {cx + 40} {y + 556}Z', '#06091a') + D(f'M{cx - 30} {y + 750}a40 40 0 0 0 30 30', 'none', S_(9, LIT)))
    o.append(D(f'M{cx - 190} {y + 860}V{y + 1110}H{cx + 190}V{y + 860}', 'none', S_(14, PAPER)) + f'<ellipse cx="{cx}" cy="{y + 1072}" rx="170" ry="36" fill="#06091a"/>')
    Y = [1938, 1947, 1954, 1962, 1970, 1979, 1988, 2000, 2014]
    for i, v in enumerate(Y): yy = y + 24 + i * 118; o.append(D(f'M950 {yy + 8}C950 {yy + 34} 930 {yy + 44} 930 {yy + 60}a20 20 0 0 0 40 0C970 {yy + 44} 950 {yy + 34} 950 {yy + 8}Z', SUN) + T(1010, yy + 74, str(v), 78, 600, CREAM, fam='Plex') + T(1230, yy + 70, 'nobody saw' if i % 2 == 0 else 'missed it', 44, 700, LIT, sp=-1))
    return ''.join(o)
GUN = "........................O...........|......................O.O...........|............OO......OO............OO|...........O...O....OO............OO|OO........O.....O...OO..............|OO........O...O.OO....O.O...........|..........O.....O.......O...........|...........O...O....................|............OO......................".split('|')
def life(top):
    W_, H_ = 46, 34; g = {(x + 2, y + 2) for y, l in enumerate(GUN) for x, c in enumerate(l) if c == 'O'}; age = {}
    for t in range(120):
        nb = {}
        for x, y in g:
            for a in (-1, 0, 1):
                for b in (-1, 0, 1):
                    if a or b: nb[(x + a, y + b)] = nb.get((x + a, y + b), 0) + 1
        g = {c for c, n in nb.items() if n == 3 or (n == 2 and c in g)}
        for c in g: age[c] = t
    s = 32; x0 = 64; y0 = top + 40; o = [R(x0, y0, W_ * s, H_ * s, DEEP)]
    for (x, y), t in age.items():
        if 0 <= x < W_ and 0 <= y < H_ and (x, y) not in g: q = t / 120; o.append(R(x0 + x * s + 2, y0 + y * s + 2, s - 4, s - 4, '#33488f', f'opacity="{.18 + .5 * q:.2f}"'))
    for x, y in g:
        if 0 <= x < W_ and 0 <= y < H_: o.append(R(x0 + x * s + 1, y0 + y * s + 1, s - 2, s - 2, SUN if y < 13 else CORAL))
    return ''.join(o)
def carbon(top):
    y = top + 60; o = []
    for i, (c, t, f) in enumerate((('#ffc3cd', 'cc', INK), ('#2b3f86', '', INK), (PAPER, 'you', INK))): o.append(f'<g transform="rotate({(-7, -2, 4)[i]} 760 1000)">' + R(150 + i * 130, y + 20 + i * 70, 860, 960, INK, 'opacity=".15"') + R(136 + i * 130, y + i * 70, 860, 960, c) + ''.join(R(210 + i * 130, y + 250 + i * 70 + q * 62, w, 16, '#c9d3ee' if i == 2 else '#e79aa8') for q, w in enumerate((640, 700, 560, 690, 420)) if i != 1) + T(206 + i * 130, y + 180 + i * 70, t, 130, 700, f, sp=-5) + '</g>')
    return ''.join(o)
PL.update({
 'moons': lambda: frame(19, INK, CREAM, ['every full moon of 2026,', 'one on top of the other.'], ["tonight's is the biggest one, and the closest since", 'january 2018. go outside, it came up at 4:30.'], 'distances worked out from the almanac', 'officenoun.xyz/moon', N('moon', 'body-purple', 'none', 'square-yellow-saturated'), moons),
 'fax': lambda: frame(20, '#ffd994', INK, ['the fax machine is older', 'than the telephone.'], ['a scottish clockmaker, alexander bain, patented it', 'in 1843. bell got the telephone in 1876.'], 'patents, 1843 and 1876', 'officenoun.xyz/network', None, fax, ac=CORAL),
 'coffee': lambda: frame(21, MINT, INK, ['the first webcam was', 'pointed at a coffee pot.'], ['cambridge, 1991. they were tired of walking down', "the hall for nothing. it ran for ten years."], 'the trojan room, 128 x 128 pixels. our drawing', 'officenoun.xyz/live', N('coffeebean', 'body-red', 'none', 'square-black'), coffee, ac=CORAL),
 'typew': lambda: frame(22, INK, CREAM, ['you can type typewriter', 'with the top row alone.'], ['go on, try it. nobody has proved', 'it was on purpose.'], 'qwerty', 'officenoun.xyz', N('laptop', 'body-red', 'none', 'square-blue'), typew, ac=CORAL),
 'eliza': lambda: frame(23, '#8fb4ff', INK, ['1966. a man builds the', "first chatbot. it's his", 'secretary who says this.'], ["she'd watched him write it for months. she knew it", 'was only a program, and she still wanted privacy.'], 'joseph weizenbaum on eliza, mit', 'officenoun.xyz/crew', N('robot', 'body-gold', 'none', 'square-red'), eliza, ac=CORAL),
 'cubicle': lambda: frame(24, PINK, INK, ['the man behind the cubicle', 'called it "monolithic insanity."'], ['robert propst wanted people to move around and have', "room to think. offices bought the walls and skipped that."], 'action office, herman miller, 1964 and 1968', 'officenoun.xyz/network', N('box', 'body-computerblue', 'tie-red', 'square-black'), cubicle, ac=CORAL),
 'two_s': lambda: frame(25, SUN, INK, ['a whole published math', "paper. it's two sentences."], ['euler said it took five. in 1966 a computer found four,', "so the paper just says so and stops."], 'lander and parkin, bull. ams 72, 1966', 'officenoun.xyz/memo', N('ruler-triangular', 'body-red', 'none', 'square-blue'), two_s, ac=CORAL),
 'pitch': lambda: frame(26, INK, CREAM, ['nine drops in 99 years.', 'nobody has seen one fall.'], ["queensland, australia. it's tar in a funnel, and it's", 'still going. the tenth is on its way.'], 'the pitch drop experiment, since 1927', 'officenoun.xyz/plant', N('watch', 'body-gold', 'none', 'square-red'), pitch),
 'life': lambda: frame(27, INK, CREAM, ['four rules. no boss.', 'it never stops making things.'], ["conway's game of life, 1970. every coral shape was", 'made by the yellow one, and it can do this forever.'], "gosper's glider gun, 120 steps in", 'officenoun.xyz/crew', N('robot', 'body-gold', 'none', 'square-red'), life, ac=CORAL),
 'carbon': lambda: frame(28, MINT, INK, ['cc means carbon copy.', 'cc0 means go ahead.'], ['you used to press hard and get two. the nouns are', 'cc0, so you can have as many as you like.'], 'creative commons zero', 'officenoun.xyz/manual', N('pencil-tip', 'body-red', 'none', 'square-blue'), carbon, ac=CORAL),
})
if __name__ == '__main__':
    out = sys.argv[1]; pick = sys.argv[2:]
    shoot([(PL[k](), W, H, f'/tmp/ns-{k}.png') for k in pick])
    for k in pick: Image.open(f'/tmp/ns-{k}.png').convert('RGB').quantize(220, dither=0).save(f'{out}/school-{k}.png')
    if 'moons' in pick: print('full moons', moons.n, 'farthest', moons.far)
