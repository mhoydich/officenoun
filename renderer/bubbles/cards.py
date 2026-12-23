"""memo 005: how to read a bubble map. ten pictures.   python3 bubbles/cards.py [1 2 …]  -> /tmp/bub/N.png
the numbers are our own coin's: bubblemaps' snapshot of december 23, 2:45 am pacific, and the pool as the chain had it at 10:45."""
import sys, os
sys.path[:0] = ['/tmp/live/renderer']; os.chdir('/tmp/live/renderer')
from calls import *
from PIL import Image
W, H = 1600, 2000; NIGHT = '#0b1533'; C = dict(m='#79d3bd', y=SUN, c='#ff5f3f', p='#ff9fb0', v='#b79bff', b='#8fb4ff', k='#ffeecb', r='#c92c12')
D = dict(m='#4fae97', y='#dd9408', c='#d23c1f', p='#e06d83', v='#8a6adf', b='#5e86dc', k='#e2c98f', r='#8f1c0a')
def bub(x, y, r, c, who=None, k=1.0, dash=False, look='black'):
    s = O(x, y, r, 'none', f'stroke="{C[c]}" stroke-width="{max(5,r*.03):.0f}" stroke-dasharray="{r*.13:.0f} {r*.1:.0f}"') if dash else O(x, y, r, D[c]) + O(x - r * .045, y - r * .045, r * .955, C[c])
    if who: z = r * 1.36 * k / 32; s += im(who[0], who[1], look, x - 16 * z, y - 16 * z + r * .03, z)
    a = lambda t: (x + r * .8 * math.cos(t), y + r * .8 * math.sin(t)); p, q = a(3.55), a(4.25); return s + ('' if dash else f'<path d="M{p[0]:.0f} {p[1]:.0f}A{r*.8:.0f} {r*.8:.0f} 0 0 1 {q[0]:.0f} {q[1]:.0f}" fill="none" stroke="#fff" stroke-width="{max(4,r*.06):.0f}" stroke-linecap="round" opacity=".75"/>')
line = lambda x1, y1, x2, y2, c='#ffeecb', w=9, d='': f'<path d="M{x1} {y1}L{x2} {y2}" stroke="{c}" stroke-width="{w}" stroke-linecap="round" {d}/>'
LV = {1: ('for anybody', C['m']), 2: ('for people with a wallet', C['y']), 3: ('for people with three screens', C['c'])}
def base(n, lv, bg=NIGHT, dots=True):
    r = np.random.default_rng(n); s = [R(0, 0, W, H, bg)] + ([O(int(r.integers(0, W)), int(r.integers(0, H - 130)), int(r.integers(5, 20)), '#1b2a5c') for _ in range(46)] if dots else [])
    t, c = LV[lv]; return s + [R(0, H - 118, W, 118, c), T(60, H - 40, f'{n} of 10, {t}', 54, 700, INK, sp=-1.7), sig(W - 56, H - 42, INK, 42)]
hd = lambda a, b, z=226, y=236, c2=SUN: [T(48, y, a, z, 700, CREAM, sp=-z * .046), T(48, y + z * .93, b, z, 700, c2, sp=-z * .046)]
tx = lambda x, y, ls, z=66, c=CREAM, w=500, a='start': [T(x, y + i * z * 1.14, l, z, w, c, a, sp=-z * .03) for i, l in enumerate(ls)]
def one():
    s = base(1, 1); s += [line(1080, 1010, 560, 1420, '#5f74b8'), line(1080, 1010, 1340, 1560, '#5f74b8'), line(560, 1420, 230, 1180, '#5f74b8')]
    s += [bub(1080, 1010, 400, 'y', ('mug', 'red')), bub(520, 1440, 285, 'p', ('cat', 'teal')), bub(1330, 1580, 232, 'm', ('watch', 'purple')), bub(220, 1130, 170, 'v', ('bonsai', 'gold')), bub(930, 1690, 128, 'c', ('mouse', 'green')), bub(180, 1720, 96, 'b')]
    return s + [T(48, 216, 'how to read', 236, 700, CREAM, sp=-10.8), T(48, 436, 'a bubble', 236, 700, SUN, sp=-10.8), T(48, 656, 'map.', 236, 700, SUN, sp=-10.8)]
def two():
    s = base(2, 1) + hd("every bubble's", 'a wallet.'); g = 1690
    s += [bub(1110, g - 420, 420, 'y', ('cash-register', 'computerblue')), bub(400, g - 220, 220, 'c', ('toaster', 'gold')), bub(150, g - 100, 100, 'm', ('mouse', 'red'))]
    return s + tx(52, 640, ['the bigger it is,', 'the more it holds.'], 84, C['b'], 700) + [T(1110, g + 100, 'has a lot', 62, 700, CREAM, 'middle', sp=-2), T(400, g + 100, 'has some', 62, 700, CREAM, 'middle', sp=-2), T(150, g + 100, 'a little', 56, 700, CREAM, 'middle', sp=-2)]
def three():
    s = base(3, 1) + hd('a line means', "they've met."); s += [line(380, 1130, 1220, 1130, CREAM, 16), bub(360, 1130, 330, 'p', ('ducky', 'purple')), bub(1240, 1130, 330, 'b', ('ducky', 'purple'), look='red')]
    return s + tx(52, 1600, ['one of them sent the other something, once.', "it could be friends. it could be", 'the same person in two pairs of glasses.'], 70)
def four():
    x, y, w, h = 90, 900, 1420, 640; s = base(4, 1) + hd("that isn't a whale.", "it's the pool.", 190, 216)
    s += tx(52, 540, ['the biggest bubble is often just', 'the place where people swap.', 'on ours that\'s about a tenth.'], 70)
    s += [R(x - 40, y - 40, w + 80, h + 80, '#ffeecb'), R(x, y, w, h, '#3d7fe0')] + [f'<path d="M{x} {y+60+i*92}' + ''.join(f'q35 -34 71 0t71 0' for _ in range(10)) + f'" fill="none" stroke="#7fb2ff" stroke-width="13" stroke-linecap="round"/>' for i in range(7)]
    s += [R(x + w - 210, y - 110, 18, 330, '#c9d3ea'), R(x + w - 100, y - 110, 18, 330, '#c9d3ea')] + [R(x + w - 210, y + 20 + i * 62, 128, 14, '#c9d3ea') for i in range(3)]
    z = 20; s += [im('whale-alive', 'red', 'black', 640, H - 118 - 32 * z + 2, z) if False else im('whale-alive', 'red', 'black', 480, y + h - 32 * z + 40, z)]; return s + [T(60, 1762, 'he just works here.', 88, 700, SUN, sp=-3.4)]
TOP = (4.95, 3.69, 3.39, 3.27, 2.95, 2.42, 2.31, 1.91, 1.73, 1.64)
def five():
    s = base(5, 2) + [T(48, 196, 'add up the top ten.', 178, 700, CREAM, sp=-8), T(40, 560, '28%', 420, 700, C['m'], sp=-20)] + tx(956, 372, ['is what our', 'ten biggest came', 'to this morning.'], 70)
    H_ = ('crown', 'taxi', 'piano', 'stapler', 'pizza', 'goldfish', 'laptop', 'cone', 'pickle', 'mouse'); B_ = ('red', 'computerblue', 'purple', 'green', 'gold', 'teal'); P_ = [(300, 880), (740, 830), (1120, 930), (1400, 1210), (1040, 1310), (690, 1250), (330, 1330), (560, 1560), (850, 1620), (1130, 1650)]
    s += [bub(x, y, 96 * math.sqrt(v), 'ycpmvbkypm'[i], (h, B_[i % 6])) for i, (v, h, (x, y)) in enumerate(zip(TOP, H_, P_))]
    return s + tx(52, 1842, ["is that good? do five other coins, and then you'll know."], 58, CREAM, 700)
def six():
    s = base(6, 2) + hd('same color,', 'same crowd.', c2=C['c']); r = [(800, 1090, 226)] + [(800 + 570 * math.cos(a), 1090 + 448 * math.sin(a), 126) for a in [2 * math.pi * k / 9 - math.pi / 2 for k in range(9)]]
    s += [line(800, 1090, x, y, C['c'], 9) for x, y, _ in r[1:]] + [bub(x, y, q, 'c', ('fox', 'gold')) for x, y, q in r]
    return s + tx(52, 1730, ['one person with ten wallets looks like ten people,', 'until somebody draws the lines.'], 66, CREAM, 700)
def seven():
    leaf = lambda x, y, k: f'<g transform="translate({x} {y}) scale({k})"><path d="M0 0V-70" stroke="#2f8d5b" stroke-width="16" stroke-linecap="round"/><path d="M0 -58C-70 -60 -96 -110 -92 -150C-40 -146 -4 -116 0 -58Z" fill="#3fbf7a"/><path d="M0 -72C60 -70 96 -116 96 -164C40 -164 4 -132 0 -72Z" fill="#59d892"/></g>'
    s = base(7, 2) + hd('a seedling', "means it's new.", c2='#59d892'); s += [bub(470, 1130, 380, 'b', ('egg', 'teal')), leaf(470, 768, 1.5)]
    for i in range(12): x, y = 1000 + (i % 3) * 210, 830 + (i // 3) * 226; s += [bub(x, y, 88, 'v', ('egg', 'red')), leaf(x, y - 84, .42)]
    return s + tx(52, 1640, ["one's fine. everybody was new on some tuesday.", 'twelve that all turned up in the same minute', 'is another matter.'], 68, CREAM, 700)
def eight():
    s = base(8, 3) + hd('now go back', 'to the first day.', 212, 226, C['c']); s += [bub(420, 1190, 356, 'y', ('watch', 'purple'))]
    P_ = [(1010, 930, 130), (1310, 850, 104), (1450, 1120, 120), (1330, 1410, 110), (1020, 1470, 128)]; c = (1190, 1170)
    s += [line(c[0], c[1], x, y, '#8fb4ff', 8, 'stroke-dasharray="4 24"') for x, y, _ in P_] + [bub(*c, 118, 'k', dash=True)] + [bub(x, y, r, 'pmvbc'[i], (('cat', 'fox', 'owl', 'crab', 'frog')[i], ('red', 'gold', 'teal', 'purple', 'computerblue')[i])) for i, (x, y, r) in enumerate(P_)]
    return s + tx(52, 1650, ["today's map is manners.", 'the first ten minutes is character.'], 92, SUN, 700) + tx(52, 1846, ['dotted ones hold nothing now, but they introduced everybody.'], 52)
def nine():
    s = base(9, 3, dots=False) + hd('how big', 'is the door?', c2=C['c']); x, y, w, h = 60, 560, 1480, 860; s += [R(x, y, w, h, '#ffd36b'), R(x, y + h - 90, w, 90, '#dd9408')]
    N_ = ('crown', 'taxi', 'piano', 'cat', 'pizza', 'goldfish', 'laptop', 'cone', 'fox', 'owl', 'crab', 'mug', 'cheese', 'banana'); B_ = ('red', 'computerblue', 'purple', 'green', 'gold', 'teal')
    for i, n in enumerate(N_): row = i // 7; s.append(im(n, B_[i % 6], ('black', 'red')[i % 2], x + 26 + (i % 7) * 178 + row * 30, y + 210 + row * 268 - 18, 8.2))
    s += [R(x + w - 128, y + h - 90 - 148, 86, 148, NIGHT), R(x + w - 120, y + h - 90 - 140, 70, 140, C['r']), O(x + w - 62, y + h - 90 - 68, 6, SUN)]
    return s + tx(52, 1526, ["the map's who is in the room. the pool's the door."], 64, CREAM, 700) + [T(52, 1700, '$4,600', 170, 700, C['m'], sp=-8), T(860, 1700, '$3,200', 170, 700, C['c'], sp=-8)] + tx(58, 1780, ['what our biggest bubble says'], 52) + tx(866, 1780, ["what'd fit through the door"], 52) + tx(58, 1846, ['ours is a small door.'], 52, SUN, 700)
def ten():
    s = base(10, 3) + hd('the kit.', '', 260, 262); L = [('bubblemaps.io', 'who knows who', 'magnifying-glass'), ('rugcheck.xyz', "what the coin's allowed to do", 'x'), ('solscan.io', 'every move, with the date', 'x'), ('dexscreener.com', 'the price, and the size of the pool', 'x')]
    N_ = ('crystalball', 'lock', 'camcorder', 'chart-bars'); K_ = 'ypmv'
    for i, (a, b, _) in enumerate(L): y = 560 + i * 322; s += [bub(190, y, 138, K_[i], (N_[i], ('purple', 'red', 'computerblue', 'gold')[i])), T(376, y - 6, a, 116, 700, CREAM, sp=-5), T(380, y + 78, b, 62, 500, C['b'], sp=-1.8)]
    return s + [T(W - 56, 262, 'free to look.', 92, 700, SUN, 'end', sp=-3.6)] + tx(58, 1822, ['none of this is advice. bring a friend.'], 62, CREAM, 700)
A = [one, two, three, four, five, six, seven, eight, nine, ten]
if __name__ == '__main__':
    q = [int(a) for a in sys.argv[1:]] or range(1, 11); shoot([(svg(''.join(A[i - 1]()), W, H), W, H, f'/tmp/bub/{i}.big.png') for i in q])
    for i in q: Image.open(f'/tmp/bub/{i}.big.png').convert('RGB').resize((1080, 1350), Image.LANCZOS).save(f'/tmp/bub/{i}.png')
    o = Image.new('RGB', (5 * 480 + 40, 2 * 600 + 10), '#888'); [o.paste(Image.open(f'/tmp/bub/{i}.png').resize((480, 600), Image.LANCZOS), (((i - 1) % 5) * 490, ((i - 1) // 5) * 610)) for i in range(1, 11) if os.path.exists(f'/tmp/bub/{i}.png')]; o.save('/tmp/bub/all.jpg', quality=88)
