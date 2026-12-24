"""a page torn out of a small old dictionary.   python3 dictionary.py out.png"""
from _s2 import *
W, H = 1200, 1500; OUT = sys.argv[1]; r = random.Random(16)
INK, PAGE, OX = '#2b2016', '#eee0bd', '#8c2a1a'
o = []; a = o.append
# green desk cloth
a(R(0, 0, W, H, '#1e3b34'))
for _ in range(9000):
    a(R(r.randint(0, W), r.randint(0, H), r.randint(2, 7), 2, r.choice(['#2a4d43', '#15302a']), 0, 'opacity=".55"'))
# the page, torn down its left side
left = [(46 + r.uniform(-9, 9) + 7 * math.sin(i / 4.1), 34 + i * 17.0) for i in range(84)]
edge = 'M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in left)
page = edge + 'L1160 1445L1164 34Z'
a('<defs><radialGradient id="age" cx=".52" cy=".48" r=".72"><stop offset=".55" stop-color="#8a5a1c" stop-opacity="0"/><stop offset="1" stop-color="#8a5a1c" stop-opacity=".42"/></radialGradient></defs>')
a(P(page, '#000', ex='opacity=".4" transform="translate(10 14)"') + P(page, PAGE) + P(edge, s='#fbf4e0', w=7) + P(page, 'url(#age)'))
for _ in range(1500):
    a(C(r.randint(62, 1154), r.randint(40, 1440), r.choice([.7, 1, 1.4]), '#7a5a2a', 'opacity=".3"'))
for _ in range(14):
    a(C(r.randint(90, 1130), r.randint(60, 1420), r.randint(3, 11), '#9a6a2a', 'opacity=".12"'))
F = 'Fell'
def t(x, y, z, s, c=INK, an='start', fam=F, w=400, ex=''): a(T(x, y, z, s, c, w, an, fam, ex))
t(92, 88, 34, 'ape'); t(600, 88, 30, 'the office explains · no. 9', OX, 'middle'); t(1122, 88, 34, 'wen', an='end')
a(R(88, 104, 1040, 3, INK) + R(88, 111, 1040, 1, INK))
t(608, 200, 86, 'a small dictionary', an='middle')
t(608, 248, 32, 'of words heard around coins, for the newly arrived', an='middle', ex='font-style="italic"')
a(R(88, 274, 1040, 1, INK) + R(607, 296, 2, 1070, INK))
Z, LH = 31, 36
def entry(x, y, word, pos, lines, ex=None, pre=None):
    head = f'<text x="{x}" y="{y}" font-size="{Z}" fill="{INK}" font-family="Fell"><tspan font-family="Corm" font-weight="700" font-size="41">{word}</tspan><tspan dx="10" font-style="italic" fill="{OX}">{pos}</tspan>' + (f'<tspan dx="10" font-size="28" font-style="italic">[{pre}]</tspan>' if pre else f'<tspan dx="12">{lines[0]}</tspan>') + '</text>'
    a(head); y += LH
    for s in (lines if pre else lines[1:]): t(x + 26, y, Z, s); y += LH
    if ex: t(x + 26, y, 29, ex, '#5a4126', ex='font-style="italic"'); y += LH
    return y
cols = [(94, [('ape', 'v.', ['to put money in before', 'reading anything.'], '“he aped it on the bus.”'),
    ('bag', 'n.', ['the coins you’re holding,', 'often longer than planned.']),
    ('bundle', 'n.', ['several wallets buying', 'the instant a coin’s born.', 'often one person.']),
    ('chart', 'n.', ['a picture of what', 'already happened.']),
    ('CTO', 'n.', ['the maker left. the regulars', 'kept the lights on.'], None, 'community takeover'),
    ('degen', 'n.', ['one who takes wild', 'risks and says so proudly.']),
    ('dev', 'n.', ['whoever made the coin.', 'developing is optional.']),
    ('FUD', 'n.', ['scary talk. also any news', 'you don’t like.'], None, 'fear, uncertainty, doubt')]),
  (634, [('gm', 'interj.', ['good morning, said', 'at any hour of the day.'], '“gm,” she typed, at 11 pm.'),
    ('graduate', 'v.', ['to fill the curve', 'and get your own pool.']),
    ('KOL', 'n.', ['somebody paid to have an', 'opinion, or who’d like to be.'], None, 'key opinion leader'),
    ('LP', 'n.', ['what’s in the pool, or the', 'slips saying whose it is.']),
    ('paper hands', 'n.', ['one who sells', 'at the first wobble.']),
    ('rug', 'n.', ['the maker takes the money', 'and leaves you the coin.'], '“it was a rug by lunch.”'),
    ('sniper', 'n.', ['a program that buys', 'in the first second.']),
    ('wen', 'adv.', ['when. usually asked', 'about something that', 'hasn’t happened.'])])]
ends = []
for x, es in cols:
    y = 328
    for e in es: y = entry(x, y, *e) + 17
    ends.append(y)
print('column ends', ends)
# the engraving: a rug, leaving
def S(d, w=2.4, f='none'): a(P(d, f, INK, w))
gx, gy = 92, ends[0] - 10
a(f'<g transform="translate({gx} {gy})">')
a(f'<clipPath id="rg"><path d="M70 96L330 92Q372 90 392 62Q404 44 428 52L412 84Q392 128 340 132L40 138Z"/></clipPath>')
S('M70 96L330 92Q372 90 392 62Q404 44 428 52L412 84Q392 128 340 132L40 138Z', 3, '#e6d3a6')
a('<g clip-path="url(#rg)">' + ''.join(P(f'M{x} 40l-60 110', s=INK, w=1.2) for x in range(60, 520, 9)) + '</g>')
S('M92 104L322 100L312 123L76 128Z', 2.6, '#eee0bd'); S('M112 111L300 108L294 117L104 120Z', 1.6)
for k in range(5): S(f'M{140 + k * 34} 108l9 5l-10 5l-9 -5Z', 1.6, INK)
for k in range(9): S(f'M{70 - k * 3.6:.0f} {97 + k * 5}l-22 {3 + k % 3}', 2)
S('M424 56Q448 40 440 24Q470 12 492 20', 3); S('M424 56Q452 62 474 40Q482 30 498 34', 2)
# the cup and two coins, not yet landed
S('M168 14L214 4L224 40Q206 54 182 49Z', 2.8, '#eee0bd'); S('M218 14q22 -4 18 14q-3 10 -16 10', 2.8)
for k in range(5): S(f'M{197 + k * 5} {18 + k}l6 25', 1.2)
for cx, cy in ((120, 46), (272, 34)):
    a(f'<ellipse cx="{cx}" cy="{cy}" rx="17" ry="12" fill="#eee0bd" stroke="{INK}" stroke-width="2.6" transform="rotate(-24 {cx} {cy})"/><ellipse cx="{cx}" cy="{cy}" rx="9" ry="6" fill="none" stroke="{INK}" stroke-width="1.6" transform="rotate(-24 {cx} {cy})"/>')
S('M100 66l-8 18M134 68l-3 17M180 60l-6 20M212 62l2 20M262 56l-6 19M292 58l4 19', 1.8)
for k in range(9): S(f'M{60 + k * 36} {152 + (k % 2) * 6}h{24 + (k % 3) * 6}', 1.4)
a('</g>')
t(gx + 240, gy + 188, 27, 'fig. 1. a rug, leaving.', an='middle', ex='font-style="italic"')
a(P('M640 1244H860', s=INK, w=2.5))
t(874, 1244, Z, 'n.', OX, ex='font-style="italic"')
t(666, 1284, Z, 'the word we missed.')
a(serial(46, 1484, '#eee0bd', 18) + T(1164, 1487, 28, '@officenoun', '#eee0bd', 700, 'end'))
render(''.join(o), OUT, 3.0)
