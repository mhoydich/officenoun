"""where ten dollars goes: a coin sorter.   python3 ten-dollars.py out.png"""
from _s2 import *
W, H = 1200, 1500; OUT = sys.argv[1]
INK, CREAM, SUN, WOOD, WOODL, BG, COPPER = '#15213c', '#ffeecb', '#ffb81f', '#b9783f', '#dba266', '#79d3bd', '#e08a4e'
o = []; a = o.append
a(R(0, 0, W, H, BG))
for y in range(30, H, 48):                                                           # pegboard
    for x in range(24, W, 48): a(C(x, y, 5, '#4fae98') + C(x, y + 1.5, 3, '#3a907c'))
def card(x, y, w, h, c='#fbf8f0', rx=18): return R(x + 6, y + 9, w, h, '#000', rx, 'opacity=".2"') + R(x, y, w, h, c, rx, f'stroke="{INK}" stroke-width="4"')
def t(x, y, z, s, c=INK, w=700, an='middle', fam='J', ex=''): a(T(x, y, z, s, c, w, an, fam, ex))
a(card(54, 30, 1092, 208, CREAM))
t(600, 78, 29, 'the office explains · no. 11', '#c92c12')
t(600, 161, 84, 'where ten dollars goes')
t(600, 213, 31, 'one $10 trade on our own coin, 24 dec 2026', INK, 500)
def beam(x0, y0, x1, y1, th=28):
    s = P(f'M{x0} {y0}L{x1} {y1}', s=INK, w=th + 8) + P(f'M{x0} {y0}L{x1} {y1}', s=WOOD, w=th) + P(f'M{x0} {y0 - 7}L{x1} {y1 - 7}', s=WOODL, w=6)
    return s + ''.join(C(x, y, 5, INK) for x, y in ((x0, y0), (x1, y1)))
# you, the ten, the ramp
a(beam(54, 386, 190, 386))
a(N(('blue-sky', 'capybara', 'square-black'), 122, 372, 4, .25))
t(122, 436, 30, 'you')
a(beam(206, 376, 452, 440))
a(P('M344 292q14 12 16 30M362 280q20 18 22 44', s=INK, w=5))
a(C(272, 326, 60, SUN, f'stroke="{INK}" stroke-width="4"') + C(272, 326, 50, 'none', 'stroke="#b07a10" stroke-width="3"'))
t(272, 342, 44, '$10')
# the rest rolls on
a(beam(752, 440, 1130, 482))
a(card(800, 280, 340, 104))
t(970, 325, 31, 'the rest rolls on:'); t(970, 364, 31, 'that’s your trade.')
a(P('M970 394v36M952 414l18 20l18 -20', s=INK, w=6))
# three tubes
def tube(d): return P(d, s=INK, w=66) + P(d, s='#d8f4ee', w=56)
a(tube('M450 552C450 612 292 590 292 664') + tube('M652 552C652 612 696 600 696 664') + tube('M772 552C772 612 993 590 993 664'))
# the sorter
a(P('M386 396H814L784 444H416Z', '#33488f', INK, 4))
a(card(340, 440, 520, 108, '#33488f'))
t(600, 512, 52, '12 cents comes off', CREAM)
def penny(x, y, q=35, half=False):
    if half: return P(f'M{x} {y - q}A{q} {q} 0 0 0 {x} {y + q}Z', COPPER, INK, 3.5) + T(x - q * .45, y + 10, 29, '½', INK, 700, 'middle')
    return C(x, y, q, COPPER, f'stroke="{INK}" stroke-width="3.5"') + C(x, y, q - 7, 'none', 'stroke="#9c5424" stroke-width="2.5"') + T(x, y + 10, 29, '1¢', INK, 700, 'middle')
def jar(x, y, w, h):
    a(P(f'M{x} {y}V{y + h - 30}Q{x} {y + h} {x + 30} {y + h}H{x + w - 30}Q{x + w} {y + h} {x + w} {y + h - 30}V{y}', '#eafaf6', INK, 4) + R(x - 10, y - 12, w + 20, 20, '#fbf8f0', 9, f'stroke="{INK}" stroke-width="4"') + R(x + 9, y + 20, 8, h - 56, '#fff', 4))
jar(94, 664, 396, 186); jar(586, 664, 220, 186); jar(886, 664, 214, 186)
# nine and a half pennies, two, and a half
for i in range(5): a(penny(142 + i * 75, 810))
for i in range(4): a(penny(142 + i * 75, 737))
a(penny(142 + 4 * 75 + 8, 737, half=True))
for i in range(2): a(penny(656 + i * 80, 810))
a(penny(1010, 810, half=True))
def under(x, big, lines):
    t(x + 0, 906, 46, big)
    for i, s in enumerate(lines): t(x, 944 + i * 34, 28, s, INK, 500)
def plate(x, w, h): a(R(x, 862, w, h, '#fbf8f0', 14, f'stroke="{INK}" stroke-width="3"'))
plate(92, 400, 134); plate(584, 224, 100); plate(862, 262, 100)
under(292, '9.5 cents', ['to whoever made', 'the coin. that’s us.'])
under(696, '2 cents', ['into the pool.'])
under(993, 'half a cent', ['to pump.fun.'])
# the network
a(card(610, 1004, 530, 62, CREAM))
t(875, 1045, 27, '+ network fee, usually under a cent')
# on the curve it's different
a(card(56, 1096, 530, 190))
t(321, 1138, 29, 'still on the curve? 12.5 cents.')
x0, wd = 80, 482
a(R(x0, 1160, wd * 9.5 / 12.5, 60, '#b79bff', 0, f'stroke="{INK}" stroke-width="3"') + R(x0 + wd * 9.5 / 12.5, 1160, wd * 3 / 12.5, 60, SUN, 0, f'stroke="{INK}" stroke-width="3"'))
t(x0 + wd * 4.75 / 12.5, 1201, 34, '9.5'); t(x0 + wd * 11 / 12.5, 1201, 34, '3')
t(x0 + wd * 4.75 / 12.5, 1258, 28, 'pump.fun’s', INK, 500); t(x0 + wd * 11 / 12.5, 1258, 28, 'maker’s', INK, 500)
# the bigger, the smaller
a(card(614, 1096, 530, 190))
t(879, 1138, 29, 'bigger coin, smaller cut:')
a(P('M740 1158L1018 1200V1222H740Z', COPPER, INK, 3))
t(682, 1201, 30, '1.25%'); t(1074, 1220, 30, '0.3%')
t(879, 1264, 25, 'pump.fun’s own fee page, dec 2026', INK, 500)
# what ours goes on, and the question
a(card(56, 1310, 1088, 116, INK))
t(600, 1356, 31, 'ours goes on ads, and free coins for people who ask.', CREAM, 500)
t(600, 1408, 39, 'this is the one everybody forgets to ask.', SUN)
a(R(160, 1438, 880, 34, BG))
t(600, 1463, 25, 'our own coin. we made it, we hold some, it promises nothing.')
a(R(12, 1476, 1176, 24, BG) + serial(24, 1493, INK, 17) + T(1176, 1493, 26, '@officenoun', INK, 700, 'end'))
render(''.join(o), OUT, 2.0)
