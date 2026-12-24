"""the parts of a token page, as a biology classroom wall chart.   python3 page-parts.py out.png"""
from _s2 import *
W, H = 1200, 1500; OUT = sys.argv[1]; r = random.Random(8)
INK, CANVAS, RED, GREEN, TINT = '#2a1f14', '#efe3c4', '#a5301c', '#2f6b52', '#fbf5e4'
o = []; a = o.append
a(R(0, 0, W, H, '#35564c'))                                                         # classroom wall
for x in range(0, W, 24): a(R(x, 0, 2, H, '#3c6056'))
# the hanging chart
a(P('M300 40L600 8L900 40', s='#caa36a', w=5) + C(600, 10, 9, '#c9c9c9', f'stroke="{INK}" stroke-width="3"'))
a(R(28, 52, 1144, 1396, '#000', 4, 'opacity=".3" transform="translate(8 10)"') + R(28, 52, 1144, 1396, CANVAS))
for _ in range(2600):
    x, y = r.randint(30, 1160), r.randint(56, 1440); a(R(x, y, r.randint(3, 14), 1, '#8a7650', 0, 'opacity=".22"'))
a(R(46, 70, 1108, 1360, 'none', 0, f'stroke="{INK}" stroke-width="3"') + R(54, 78, 1092, 1344, 'none', 0, f'stroke="{INK}" stroke-width="1"'))
for y in (36, 1436):
    a(R(10, y, 1180, 34, '#8a5a30', 17, f'stroke="{INK}" stroke-width="3"') + R(24, y + 7, 1150, 6, '#b98550', 3) + C(14, y + 17, 17, '#5f3b1c', f'stroke="{INK}" stroke-width="3"') + C(1186, y + 17, 17, '#5f3b1c', f'stroke="{INK}" stroke-width="3"'))
a(T(600, 120, 28, 'the office explains · no. 8', RED, 400, 'middle', 'Fell', 'letter-spacing="1"'))
a(T(600, 190, 76, 'the parts of a token page', INK, 400, 'middle', 'Fell'))
a(T(600, 230, 30, 'plate 1. our own drawing of one, opened up for study', INK, 400, 'middle', 'Fell', 'font-style="italic"'))
# the specimen: a token page
X, Y, PW = 366, 254, 468
a(R(X, Y, PW, 1030, '#000', 26, 'opacity=".22" transform="translate(7 9)"') + R(X, Y, PW, 1030, TINT, 26, f'stroke="{INK}" stroke-width="5"'))
def box(x, y, w, h, c='#fff', rx=12): return R(x, y, w, h, c, rx, f'stroke="{INK}" stroke-width="2.5"')
def lab(x, y, s, an='start'): return T(x, y, 25, s, '#6b5a3c', 500, an)
# 1 picture and name
a(box(X + 24, Y + 24, 108, 108, '#8fb4ff') + N(('red', 'stapler', 'square-black'), X + 78, Y + 126, 3, 0))
a(T(X + 154, Y + 72, 40, 'office nouns', INK) + lab(X + 154, Y + 112, 'our own coin'))
# 2 address
a(box(X + 24, Y + 150, PW - 48, 58, '#f3ead2') + T(X + 44, Y + 188, 29, '8eR2JE36…8UKu', INK, 600, fam=M))
a(R(X + PW - 82, Y + 164, 22, 24, 'none', 4, f'stroke="{INK}" stroke-width="3"') + R(X + PW - 74, Y + 172, 22, 24, '#f3ead2', 4, f'stroke="{INK}" stroke-width="3"'))
# 3 price
a(box(X + 24, Y + 224, PW - 48, 104) + lab(X + 44, Y + 258, 'price') + T(X + PW / 2, Y + 308, 54, '$0.0000796', INK, 700, 'middle'))
# 4 liquidity, 6 age, 5 market cap, 7 txns and makers
hw = (PW - 62) / 2; x2 = X + 38 + hw
a(box(X + 24, Y + 342, hw, 112) + lab(X + 42, Y + 376, 'liquidity'))
a(R(X + 44, Y + 396, hw - 40, 42, '#2b86b5', 8) + P(f'M{X + 48} {Y + 408}' + 'q10 -8 20 0q10 8 20 0' * 3 + 'q10 -8 20 0', s='#d5f0f7', w=3))
a(box(x2, Y + 342, hw, 112) + lab(x2 + 18, Y + 376, 'age'))
a(C(x2 + 46, Y + 414, 25, TINT, f'stroke="{INK}" stroke-width="3"') + P(f'M{x2 + 46} {Y + 398}v17l13 8', s=INK, w=4) + T(x2 + 92, Y + 427, 34, '· ·', INK))
a(box(X + 24, Y + 468, hw, 112) + lab(X + 42, Y + 502, 'market cap') + T(X + 24 + hw / 2, Y + 558, 44, '$79,600', INK, 700, 'middle'))
a(box(x2, Y + 468, hw, 112) + lab(x2 + 18, Y + 502, 'txns') + lab(x2 + hw - 18, Y + 502, 'makers', 'end'))
a(P(f'M{x2 + 22} {Y + 548}h44M{x2 + 52} {Y + 536}l14 12l-14 12M{x2 + 66} {Y + 564}h-44M{x2 + 36} {Y + 552}l-14 12l14 12', s=GREEN, w=4))
for k in range(3):
    wx = x2 + 90 + k * 27; a(R(wx, Y + 536 + k * 5, 50, 34, ['#c98f6b', '#b4774f', '#9e6240'][k], 6, f'stroke="{INK}" stroke-width="2.5"') + C(wx + 39, Y + 553 + k * 5, 4, '#ffd45a'))
# 8 the bolt
def bolt(x, y, s): return f'<g transform="translate({x} {y}) scale({s})">' + P('M8 -30L-16 6H-1L-8 30L18 -8H3Z', '#ffb81f', INK, 2.5) + '</g>'
a(box(X + 24, Y + 596, PW - 48, 74, '#ffe9a8') + bolt(X + PW / 2 - 40, Y + 633, 1.05) + T(X + PW / 2 + 2, Y + 649, 46, '10', INK))
# 9 banner and links
a(box(X + 24, Y + 686, PW - 48, 96, '#ff8a6f'))
for k in range(9): a(P(f'M{X + 36 + k * 46} {Y + 690}l-30 88', s='#ffb19d', w=12, ex='opacity=".7"')) if k > 0 else None
a(T(X + PW / 2, Y + 747, 40, 'a banner', '#fff', 700, 'middle'))
for k, s in enumerate(['website', 'x', 'more']):
    bx = X + 24 + k * (PW - 48 + 10) / 3; a(box(bx, Y + 794, (PW - 68) / 3, 48, '#dfe9ff', 24) + T(bx + (PW - 68) / 6, Y + 826, 26, s, INK, 500, 'middle'))
# 10 the chart
a(box(X + 24, Y + 856, PW - 48, 150, '#13204d'))
v = [70, 62, 80, 54, 60, 42, 58, 36, 48, 30, 52, 44, 66, 50]
for k in range(13):
    op, cl = v[k], v[k + 1]; cx = X + 50 + k * 30; up = cl < op; c = '#79d3bd' if up else '#ff5f3f'; y0 = Y + 874
    a(P(f'M{cx} {y0 + min(op, cl) - r.randint(6, 16)}V{y0 + max(op, cl) + r.randint(6, 30)}', s=c, w=3) + R(cx - 9, y0 + min(op, cl), 18, max(abs(op - cl), 5), c))
# the labels and their leader lines
def label(n, x, y, head, body, to):
    left = x < 600; lines = len(body)
    ex = 336 if left else 864; ax, ay = to
    s = P(f'M{x + 26} {y - 10}', s=INK)
    s += P(f'M{ex} {y - 10}L{ax} {ay}', s=INK, w=2.5) + P(f'M{x + 56 if left else x + 56} {y - 10}', s=INK)
    s += C(ax, ay, 6, INK)
    s += C(x + 24, y - 10, 24, INK) + T(x + 24, y - 1, 27, n, CANVAS, 700, 'middle')
    s += T(x + 58, y, 32, head[0], RED, 400, fam='Fell')
    yy = y + 36
    for h in head[1:]: s += T(x + 58, yy - 4, 32, h, RED, 400, fam='Fell'); yy += 32
    s += L(x, yy + 8, 25, body, INK, 500, 1.22)
    return s
def lead(n, x, y, head, body, frm, to):
    ax, ay = to
    s = P(f'M{frm[0]} {frm[1]}L{ax} {ay}', s=INK, w=2.5) + C(ax, ay, 6.5, RED, f'stroke="{CANVAS}" stroke-width="2"')
    s += C(x + 23, y - 10, 23, INK) + T(x + 23, y - 1, 27, n, CANVAS, 700, 'middle')
    s += T(x + 54, y, 32, head, RED, 400, fam='Fell')
    return s + L(x, y + 40, 25, body, INK, 500, 1.22)
a(lead(1, 66, 286, 'name, picture', ['somebody typed', 'those. anybody can', 'type the same ones.'], (318, 274), (X + 30, Y + 52)))
a(lead(2, 66, 430, 'the address', ['the only part that', 'can’t be faked. check', 'it against the one', 'the makers posted.'], (300, 418), (X + 28, Y + 178)))
a(lead(3, 66, 610, 'the price', ['what the last trade', 'paid for one.'], (245, 600), (X + 34, Y + 278)))
a(lead(4, 66, 732, 'liquidity', ['how deep the pool', 'is. (see no. 3)'], (240, 720), (X + 28, Y + 416)))
a(lead(5, 66, 860, 'market cap', ['price times every', 'coin. (see no. 4)'], (268, 850), (X + 26, Y + 486)))
RX = 866
a(R(RX - 6, 262, 282, 250, '#f9efd2', 6, f'stroke="{INK}" stroke-width="2.5" stroke-dasharray="9 7"'))
a(T(RX + 135, 304, 30, 'a note on “trending”', RED, 400, 'middle', 'Fell'))
a(L(RX + 135, 342, 25, ['it’s a score. dexscreener', 'says what goes in it', '(volume, liquidity,', 'trades, visitors,', 'boosts) and not', 'how it’s mixed.'], INK, 500, 1.2, an='middle'))
a(lead(6, RX, 556, 'the age', ['how long the pool’s', 'been open. hours is', 'different from', 'months.'], (RX - 4, 548), (X + PW - 24, Y + 374)))
a(lead(7, RX, 742, 'txns, makers', ['trades, and the', 'wallets that made', 'them. a wallet isn’t', 'a person. one person', 'can have fifty.'], (RX - 4, 734), (X + PW - 24, Y + 522)))
a(lead(8, RX, 956, 'bolt, number', ['somebody paid for', 'that. (we did.', '$99 for ten.)'], (RX - 4, 948), (X + PW - 24, Y + 633)))
a(lead(9, RX, 1106, 'links, banner', ['usually somebody', 'paid for those too.', '(we did. it’s $299.)'], (RX - 4, 1098), (X + PW - 24, Y + 762)))
a(lead(10, RX, 1252, 'the chart', ['see no. 2.'], (RX - 4, 1244), (X + PW - 24, Y + 940)))
# the class frog
a(N(('slimegreen', 'frog', 'square-black'), 200, 1210, 6, .25))
a(P('M262 1150L360 1092', s='#8a5a30', w=8) + C(362, 1091, 5, INK))
a(T(200, 1244, 27, 'the class frog', INK, 400, 'middle', 'Fell', 'font-style="italic"'))
a(R(76, 1310, 1048, 2, INK))
a(T(600, 1352, 26, 'our own coin. we made it, we hold some, it promises nothing.', INK, 700, 'middle'))
a(T(600, 1392, 25, 'price and market cap: 24 dec 2026, 12:10 am pacific', '#6b5a3c', 500, 'middle'))
a(serial(30, 1490, TINT, 18) + T(1172, 1492, 27, '@officenoun', TINT, 700, 'end'))
render(''.join(o), OUT, 2.0)
