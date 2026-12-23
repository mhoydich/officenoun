"""five answers for tuesday night.   python3 replies1.py pizza|surf|ox|riddle|packed out.png"""
import sys, random, math
from badge import *
DEEP = '#0b1533'
fit = lambda s, z, w, k=.485: min(z, w / (len(s) * k))
im = lambda a, x, y, s: f'<image href="{a}" x="{x}" y="{y}" width="{s}" height="{s}" {PIX}/>'
P = lambda d, f, more='': f'<path d="{d}" fill="{f}" {more}/>'
mine = lambda h, x, y, z: f'<g transform="translate({x} {y}) scale({z})" shape-rendering="crispEdges">{noun(h)}</g>'
def pizza(W=1600, H=1240):
    fl = 1010; col = lambda x: R(x, 226, 74, fl - 226, '#3d549f') + R(x - 14, 226, 102, 26, '#4a62b3') + R(x - 14, fl - 26, 102, 26, '#4a62b3')
    s = [R(0, 0, W, H, '#33488f'), col(60), col(760), col(1466), R(0, 0, W, 226, INK), T(56, 162, 'the pizza takes the stand.', 134, 700, CREAM, sp=-6.4)]
    s += [R(110, fl - 190, 600, 190, CREAM), R(98, fl - 190, 624, 24, '#e7cf9a'), T(410, fl - 64, 'the pizza', 62, 700, INK, 'middle', sp=-1.8), im(N('pizza', 'body-red', 'tie-red', 'square-green-blue-multi'), 410 - 184, fl - 190 - 368, 368)]
    s += [P(f'M700 300H1540V700H900L700 790L760 700H700Z', '#fff', f'stroke="{INK}" stroke-width="16" stroke-linejoin="round"'), T(1120, 432, "nobody's ever", 112, 700, INK, 'middle', sp=-5), T(1120, 552, 'asked me before.', 98, 700, INK, 'middle', sp=-4.4), T(1120, 646, "i don't mind. i was cold.", 58, 500, INK, 'middle', sp=-1.4)]
    s += [R(0, fl, W, H - fl, SUN), T(56, fl + 154, 'let the record show.', 150, 700, INK, sp=-7)]
    return svg(''.join(s), W, H), W, H
def surf(W=1600, H=2000):
    r = random.Random(9); s = [R(0, 0, W, H, INK)] + [O(r.randint(0, W), r.randint(430, 900), r.choice([2.4, 3.4, 4.2]), CREAM) for _ in range(60)]
    s += [T(56, 206, 'el porto,', 230, 700, CREAM, sp=-11), T(56, 410, 'tuesday night.', 230, 700, CREAM, sp=-12.4)]
    s += [R(0, 900, W, 60, '#33488f'), R(0, 960, W, 40, '#8a5fa8'), R(0, 1000, W, 22, PINK)] + [R(1250 + i * 96, 690 + i * 16, 34, 332 - i * 16, '#0b1533') + R(1243 + i * 96, 690 + i * 16, 48, 14, '#0b1533') + O(1267 + i * 96, 676 + i * 16, 9, CORAL) for i in range(3)] + [R(1170, 984, 430, 38, '#0b1533'), R(0, 1022, W, 330, '#1f3a86')]
    for y, a, c, w in ((1064, 7, '#5b7fd8', 6), (1120, 12, '#8fb4ff', 9), (1186, 17, CREAM, 14), (1262, 22, '#fff', 22)):
        s.append(P('M-40 ' + str(y) + ''.join(f'q{100} {-a*2} {200} 0t200 0' for _ in range(5)), 'none', f'stroke="{c}" stroke-width="{w}" stroke-linecap="round"'))
    s.append(P(f'M0 1330C420 1286 1100 1290 1600 1346V{H}H0Z', '#e9c68a')); z = 15; s.append(im(N('wave', 'body-orange', 'sunset', 'square-blue'), 40, 1420 - 32 * z + 60, 32 * z))
    def fact(x, y, w, a, b, bg, fg=INK): return R(x + 9, y + 11, w, 190, DEEP) + R(x, y, w, 190, bg) + T(x + 30, y + 110, a, fit(a, 104, w - 60, .5), 700, fg, sp=-4.4) + T(x + 32, y + 162, b, fit(b, 40, w - 60, .47), 500, fg, sp=-.8)
    s += [fact(56, 1520, 724, '4 to 7 feet', 'west swell and south swell, mixed', CREAM), fact(820, 1520, 724, '70 degrees', 'the water. in december.', SUN), fact(56, 1740, 724, 'low at 3:11', 'tomorrow, minus 1.8 feet. so much beach', '#8fb4ff'), fact(820, 1740, 724, 'rip currents: high', "if you're not sure, you're sure.", RED, CREAM)]
    return svg(''.join(s), W, H), W, H
def ox(W=1600, H=1600):
    card = lambda x, y, a, body: f'<g transform="translate({x} {y}) rotate({a})"><rect x="10" y="14" width="560" height="350" fill="{INK}" opacity=".28"/><rect width="560" height="350" fill="{PAPER}"/><rect width="560" height="64" fill="{CORAL}"/>' + T(28, 46, 'guess the weight', 38, 700, CREAM, sp=-1) + T(532, 46, '6d.', 38, 700, CREAM, 'end') + body + '</g>'
    r = random.Random(4)
    def scrawl(x, y, w, n=11, a=34): 
        d = f'M{x} {y}'; 
        for i in range(n): d += f'q{w/n*r.uniform(.2,1.1):.0f} {-a*r.uniform(.4,2):.0f} {w/n*r.uniform(.4,1):.0f} {a*r.uniform(-.3,.5):.0f}t{w/n*r.uniform(-.2,.5):.0f} {a*r.uniform(-.2,.4):.0f}'
        return P(d, 'none', f'stroke="{INK}" stroke-width="7" stroke-linecap="round"')
    s = [R(0, 0, W, H, MINT), T(56, 196, 'thirteen more guessed.', 150, 700, INK, sp=-7.4), T(60, 296, 'nobody could read their handwriting.', 78, 500, INK, sp=-2.4)]
    for i, (x, y, a) in enumerate(((70, 420, -7), (640, 372, 5), (960, 520, -4), (150, 700, 6), (700, 740, -9), (980, 860, 8))): s.append(card(x, y, a, scrawl(40, 180, 440) + scrawl(60, 290, 330, 8, 26)))
    s += [R(0, 1330, W, 270, INK), im(N('cow', 'body-green', 'none', 'square-black'), 1180, 1330 - 352, 352), T(56, 1452, 'butchers, farmers, and people', 86, 700, CREAM, sp=-3.6), T(56, 1546, 'who just liked the ox.', 86, 700, SUN, sp=-3.6)]
    return svg(''.join(s), W, H), W, H
def riddle(W=1600, H=1600):
    s = [R(0, 0, W, H, '#ff9fb0'), T(56, 210, "it isn't.", 210, 700, INK, sp=-10), T(60, 330, "but here's one.", 96, 500, INK, sp=-3), R(0, 420, W, 640, INK)]
    s += [T(56, 580, 'what can you tell', 160, 700, CREAM, sp=-7.6), T(56, 750, 'two people,', 160, 700, CREAM, sp=-7.6), T(56, 920, 'and still have?', 160, 700, SUN, sp=-7.6), R(0, 1500, W, 100, INK)]
    z = 13.6; s += [mine('rcnouns', 120, 1500 - 32 * z, z), im(N('bubble-speech', 'body-green', 'txt-yay', 'square-orange'), 820, 1500 - 32 * z, 32 * z)]
    return svg(''.join(s), W, H), W, H
def packed(W=1600, H=1240):
    case = lambda x, y, c, d: R(x + 26, y - 26, 58, 30, 'none" stroke="' + INK + '" stroke-width="10') + R(x, y, 110, 84, c) + R(x + 18, y, 10, 84, d) + R(x + 82, y, 10, 84, d)
    s = [R(0, 0, W, H, '#79d3bd'), O(1330, 420, 170, SUN), R(0, 740, W, 330, '#33488f')] + [P(f'M-40 {y}' + 'q100 -18 200 0t200 0' * 5, 'none', f'stroke="{c}" stroke-width="{w}" stroke-linecap="round"') for y, c, w in ((800, '#5b7fd8', 8), (872, '#8fb4ff', 10))]
    s += [P('M1050 760Q1330 640 1610 760Z', '#e9c68a'), P('M1318 716Q1350 560 1300 430L1322 426Q1378 560 1346 716Z', '#7d4a2a')] + [P(f'M1310 430Q{1310+a} {430+b} {1310+c} {430+d}Q{1310+a*.7:.0f} {430+b*.3:.0f} 1310 430Z', '#1c7a68') for a, b, c, d in ((-110, -90, -190, 10), (-70, -150, -120, -110), (90, -120, 170, -30), (120, -50, 180, 60), (-120, -10, -150, 90))]
    s += [T(56, 196, "they've packed.", 206, 700, INK, sp=-10), T(62, 300, 'nobody asked how long.', 86, 500, INK, sp=-2.8), R(0, 1070, W, 170, '#e9c68a'), R(0, 1070, W, 14, '#d3ab68'), T(56, 1192, 'cc0. take as many as you need.', 78, 700, INK, sp=-3)]
    z = 8.4; S = 32 * z
    for i, (a, c, d) in enumerate(((N('stapler', 'body-red', 'none', 'square-black'), CORAL, INK), (N('fax-machine', 'body-computerblue', 'tie-red', 'square-red'), SUN, INK), (N('mug', 'body-gold', 'none', 'square-blue'), '#8fb4ff', INK), (N('retainer', 'body-purple', 'tie-black-on-white', 'square-black'), PINK, INK))): x = 34 + i * 385; s += [im(a, x, 1070 - S, S), case(x + S - 18, 1070 - 84, c, d)]
    return svg(''.join(s), W, H), W, H
if __name__ == '__main__':
    a, W, H = globals()[sys.argv[1]](); shoot([(a, W, H, f'/tmp/r1-{sys.argv[1]}.png')]); Image.open(f'/tmp/r1-{sys.argv[1]}.png').convert('RGB').quantize(220, dither=0).save(sys.argv[2])
