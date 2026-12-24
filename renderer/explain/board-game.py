"""launch day, the board game.   python3 board-game.py out.png"""
from _s2 import *
W, H = 1200, 1500; OUT = sys.argv[1]; r = random.Random(58)
INK, CREAM, PAPER = '#1a1a3a', '#ffeecb', '#fbf4e0'
SUN, CORAL, RED, MINT, BLUE, PINK, VIOLET = '#ffb81f', '#ff5f3f', '#c92c12', '#79d3bd', '#8fb4ff', '#ff9fb0', '#b79bff'
o = []; a = o.append
# the table, then the board lying on it
a(R(0, 0, W, H, '#4a2a1c'))
for i in range(70):
    y = r.randint(0, H); a(P(f'M0 {y}C300 {y + r.randint(-14, 14)} 800 {y + r.randint(-14, 14)} 1200 {y + r.randint(-10, 10)}', s=r.choice(['#3b1f14', '#5a3524']), w=r.randint(2, 6), ex='opacity=".6"'))
a(R(30, 30, 1140, 1420, '#000', 26, 'opacity=".35" transform="translate(6 10)"') + R(30, 30, 1140, 1420, PAPER, 26) + R(42, 42, 1116, 1396, 'none', 18, f'stroke="{INK}" stroke-width="4"'))
a(T(600, 90, 28, 'the office explains · no. 7', RED, 700, 'middle'))
a(T(600, 160, 74, 'launch day, the board game', INK, 400, 'middle', 'Lilita'))
# 58 squares: five rows of ten, joined by four steps of two
X0, SW, SH, Y0, PITCH = 60, 108, 80, 188, 248
sq = []
for row in range(5):
    y = Y0 + row * PITCH; cols = range(10) if row % 2 == 0 else range(9, -1, -1)
    sq += [(X0 + c * SW, y, SW, SH) for c in cols]
    if row < 4:
        x = X0 + (9 if row % 2 == 0 else 0) * SW; g = (PITCH - SH) / 2
        sq += [(x, y + SH, SW, g), (x, y + SH + g, SW, g)]
assert len(sq) == 58
MARK = {1: MINT, 5: SUN, 17: CORAL, 31: BLUE, 43: VIOLET, 40: PINK}
for i, (x, y, w, h) in enumerate(sq[:-1], 1):
    a(R(x, y, w, h, MARK.get(i, '#f2dfae' if i % 2 else '#fff9ea'), 0, f'stroke="{INK}" stroke-width="3"'))
    a(T(x + 9, y + 28, 25, i, INK, 700 if i in MARK else 500, fam='Osw', ex='' if i in MARK else 'opacity=".55"'))
def die(x, y, pips, rot):
    s = f'<g transform="translate({x} {y}) rotate({rot})">' + R(-22, -22, 44, 44, '#fff', 9, f'stroke="{INK}" stroke-width="3"')
    for dx, dy in {2: ((-1, -1), (1, 1)), 3: ((-1, -1), (0, 0), (1, 1)), 5: ((-1, -1), (1, -1), (0, 0), (-1, 1), (1, 1))}[pips]: s += C(dx * 11, dy * 11, 4.5, INK)
    return s + '</g>'
def pawn(x, y, c): return f'<g transform="translate({x} {y})">' + P('M-16 20Q-14 6 -5 -2H5Q14 6 16 20Z', c, INK, 3) + C(0, -12, 11, c, f'stroke="{INK}" stroke-width="3"') + '</g>'
def mid(i): x, y, w, h = sq[i - 1]; return x + w / 2, y + h / 2
def coin(x, y, q=20): return C(x, y, q, SUN, f'stroke="{INK}" stroke-width="3"') + C(x, y, q * .6, 'none', f'stroke="{INK}" stroke-width="2"')
for i, kind in ((3, 'd5'), (8, 'pa'), (14, 'c'), (20, 'd2'), (26, 'pb'), (32, 'c'), (38, 'd3'), (50, 'pc'), (53, 'c'), (55, 'd5')):
    x, y = mid(i); x += 10; y += 6
    a(die(x, y, int(kind[1]), r.randint(-18, 18)) if kind[0] == 'd' else coin(x, y) if kind == 'c' else pawn(x, y, {'pa': CORAL, 'pb': VIOLET, 'pc': MINT}[kind]))
a(T(sq[0][0] + 56, sq[0][1] + 66, 29, 'start', INK, 400, 'middle', 'Lilita'))
# the arrows along the way
for i in (2, 10, 22, 34, 46):
    x, y = mid(i)
    d = {2: 'M-16 4H18M6 -8L20 4L6 16', 10: 'M-6 -4V26M-18 14L-6 28L6 14', 22: 'M-6 -4V26M-18 14L-6 28L6 14', 34: 'M-6 -4V26M-18 14L-6 28L6 14', 46: 'M-6 -4V26M-18 14L-6 28L6 14'}[i]
    a(f'<g transform="translate({x + 10} {y})">' + P(d, s=INK, w=5) + '</g>')
def card(x, y, w, c, to, h=140):
    cx, cy = mid(to); s = ''
    tx = min(max(cx, x + 30), x + w - 30); up = cy < y
    s += P(f'M{tx - 17} {y + 2 if up else y + h - 2}L{cx} {sq[to - 1][1] + sq[to - 1][3] - 3 if up else sq[to - 1][1] + 3}L{tx + 17} {y + 2 if up else y + h - 2}Z', c, INK, 3)
    s += R(x, y, w, h, c, 14, f'stroke="{INK}" stroke-width="3"') + P(f'M{tx - 14} {y + 2 if up else y + h - 2}H{tx + 14}', s=c, w=5)
    return s
def band(k): return Y0 + SH + k * PITCH + 14
# band 1: start, the curve
y = band(0)
a(card(62, y, 448, MINT, 1) + L(82, y + 42, 27, ['making a coin on pump.fun', 'is free. everybody gets', 'the same billion coins.'], INK, 700, 1.3))
a(card(528, y, 486, SUN, 5) + L(548, y + 40, 26, ['the curve: price goes up when', 'people buy, down when they sell.', '1.25% of every trade is the fee.'], INK, 700, 1.32))
# band 2: the two hard squares
y = band(1)
def num(x, y, w, big, lines, bz=54):
    return T(x + w / 2, y + 45, bz, big, INK, 400, 'middle', 'Alfa') + L(x + w / 2, y + 74, 25, lines, INK, 500, 1.14, an='middle')
a(card(184, y, 470, CORAL, 17) + num(184, y, 470, '49 in 100', ['launches: the maker sells inside', 'a minute. 380,245 launches,', 'dec 14 to 20, 2026.'], 46))
a(card(668, y, 472, BLUE, 31) + num(668, y, 472, '79 in 100', ['stop trading after their first day.', '8.98 million pump.fun coins,', 'nov 2025 to oct 2026.'], 46))
# band 3: graduating
y = band(2)
a(card(62, y, 444, VIOLET, 43) + num(62, y, 444, 'about 1 in 58', ['graduates to its own pool.', 'that’s the house.'], 44))
a(card(520, y, 494, PINK, 40) + num(520, y, 494, 'under 4 minutes', ['for half of those. 207 seconds', 'in the middle. coins made', 'nov 26 to dec 2, 2026.'], 40))
# band 4: the billion, and us
y = band(3)
a(R(184, y, 492, 140, '#fff9ea', 14, f'stroke="{INK}" stroke-width="3" stroke-dasharray="10 8"'))
a(T(430, y + 52, 42, 'none so far', RED, 400, 'middle', 'Alfa') + L(430, y + 90, 25, ['coins launched in 2026 that reached', 'a billion dollars. as of dec 22, 2026.'], INK, 500, 1.2, an='middle'))
# us, by the house
a(L(836, y + 62, 29, ['we got to the house.', 'it took a while.'], INK, 700, 1.25, fam='Patrick', an='middle'))
a(P(f'M880 {y + 108}q40 34 112 30M978 {y + 126}l18 12l-19 10', s=INK, w=3))
# square 58, the house
x, y, w, h = sq[-1]
a(R(x, y, w, h, SUN, 0, f'stroke="{INK}" stroke-width="3"'))
a(P(f'M{x + 2} {y - 40}H{x + w - 2}V{y + h - 2}H{x + 2}Z', '#fff9ea', INK, 4) + P(f'M{x - 14} {y - 36}L{x + w / 2} {y - 108}L{x + w + 14} {y - 36}Z', RED, INK, 4))
a(R(x + 76, y - 96, 14, 32, INK) + R(x + 37, y + 22, 36, h - 24, '#7a4a2a', 4, f'stroke="{INK}" stroke-width="3"') + R(x + 16, y - 24, 30, 28, BLUE, 0, f'stroke="{INK}" stroke-width="3"') + R(x + 62, y - 24, 30, 28, BLUE, 0, f'stroke="{INK}" stroke-width="3"') + T(x + 9, y + 70, 25, '58', INK, 700, fam='Osw'))
# after the finish: the pool next door
y = Y0 + 4 * PITCH + SH + 22
a(R(62, y, 1076, 112, '#1f7fb0', 20, f'stroke="{INK}" stroke-width="4"'))
for k, wy in enumerate((y + 20, y + 92)):
    a(P(f'M84 {wy}' + 'q17 -12 34 0q17 12 34 0' * 15, s='#bfeaf4', w=3, ex='opacity=".55"'))
a(N(('teal', 'house', 'square-black'), 150, y + 104, 3, .2))
a(L(604, y + 50, 29, ['after the finish: the pool’s keys get burned,', 'and trading carries on over there.'], '#fff', 700, 1.3, an='middle'))
a(P(f'M1084 {y - 14}V{y + 34}M1068 {y + 20}l16 18l16 -18', s=CREAM, w=7))
a(T(600, 1426, 25, 'sources: bitquery, financefeeds, dev.to/guoqing_feng', INK, 500, 'middle'))
a(serial(32, 1481, CREAM) + T(1170, 1483, 29, '@officenoun', CREAM, 700, 'end'))
render(''.join(o), OUT)
