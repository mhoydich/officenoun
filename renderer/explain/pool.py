"""the pool: liquidity as a swimming pool cut in half, three divers.   python3 pool.py out.png"""
import math, random
from _x import *
W, H = 1200, 1500; OUT = sys.argv[1]; r = random.Random(11)
INK, CREAM, SUN, CORAL, RED = '#0b2a4a', '#fff6dc', '#ffc22e', '#ff5f3f', '#c92c12'
o = []; a = o.append
a('<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd978"/><stop offset="1" stop-color="#fff0c4"/></linearGradient>'
  '<linearGradient id="wat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#46c3e0"/><stop offset="1" stop-color="#0e5c8c"/></linearGradient>'
  '<pattern id="tile" width="44" height="44" patternUnits="userSpaceOnUse"><rect width="44" height="44" fill="#e9fbff"/><rect x="2" y="2" width="40" height="40" fill="#bfeaf2"/></pattern></defs>')
a(f'<rect width="{W}" height="{H}" fill="url(#sky)"/>')
a(T(40, 56, 26, 'the office explains · no. 3', RED, 700))
a(T(600, 144, 124, 'the pool', INK, 700, 'middle', ex='letter-spacing="-3"'))
a(T(600, 212, 38, '(which is what liquidity is)', RED, 700, 'middle'))
a(T(600, 270, 31, 'a small coin has no shopkeeper. it has a pool with two things in it:', INK, 500, 'middle'))
a(T(600, 310, 31, 'the coin and SOL. you put one in and take the other out. that’s a trade.', INK, 500, 'middle'))
WL = 770  # water line
# deck and pool shell, cut in half
a(f'<rect x="0" y="{WL - 26}" width="1200" height="420" fill="#d8a86a"/>')
a(f'<rect x="60" y="{WL - 26}" width="1080" height="392" fill="url(#tile)"/><rect x="60" y="{WL}" width="1080" height="366" fill="url(#wat)" opacity=".94"/>')
for x0 in (0, 1140): a(f'<rect x="{x0}" y="{WL - 40}" width="60" height="18" fill="#f4e2c0" stroke="#9a7243" stroke-width="3"/>')
for y in range(WL - 18, 1160, 34):
    for x in (6, 1146): a(f'<path d="M{x} {y}h48" stroke="#b9874c" stroke-width="3"/>')
a(f'<rect x="0" y="1136" width="1200" height="30" fill="#b9874c"/>')
# light in the water
for i in range(26):
    x, y = r.randint(90, 1060), r.randint(WL + 40, 1110)
    a(f'<path d="M{x} {y}q14 -10 28 0t28 0" fill="none" stroke="#dff8ff" stroke-width="4" opacity=".28" stroke-linecap="round"/>')
def wave(y, c, w, op, ph):
    a(f'<path d="M60 {y}' + ''.join(f'q22 {-10 if (i + ph) % 2 else 10} 45 0' for i in range(24)) + f'" fill="none" stroke="{c}" stroke-width="{w}" opacity="{op}"/>')
# divers and their splashes
def splash(cx, hgt, wid, n, seed):
    q = random.Random(seed); s = []
    pts = f'M{cx - wid} {WL + 4}'
    for i in range(n):
        x0 = cx - wid + 2 * wid * i / n; x1 = cx - wid + 2 * wid * (i + 1) / n; m = (x0 + x1) / 2; k = 1 - abs(m - cx) / wid * .55
        tip = m + (m - cx) * .35
        pts += f'Q{x0 + (x1 - x0) * .4} {WL - hgt * k * .35} {tip} {WL - hgt * k}Q{x1 - (x1 - x0) * .4} {WL - hgt * k * .35} {x1} {WL - hgt * .12}'
    pts += f'L{cx + wid} {WL + 4}Z'
    s.append(f'<path d="{pts}" fill="#fff" stroke="#3fb4d8" stroke-width="4" stroke-linejoin="round"/>')
    for i in range(n * 2):
        x = cx + q.uniform(-wid * 1.25, wid * 1.25); y = WL - q.uniform(hgt * .45, hgt * 1.12); z = q.uniform(4, 6 + hgt / 22)
        s.append(f'<path d="M{x} {y - z * 1.7}Q{x + z} {y - z * .2} {x + z} {y + z * .2}a{z} {z} 0 0 1 {-2 * z} 0Q{x - z} {y - z * .2} {x} {y - z * 1.7}Z" fill="#fff" stroke="#3fb4d8" stroke-width="3"/>')
    s.append(f'<ellipse cx="{cx}" cy="{WL + 3}" rx="{wid * 1.3}" ry="{7 + hgt * .05}" fill="#fff" opacity=".85"/>')
    return ''.join(s)
for cx, head, body, amt, res, sub, foot, sh, sw, n in ((215, 'goldfish', 'gold', '$100 in', 'price up about 2%', '', 626, 34, 70, 4),
        (565, 'ducky', 'teal', '$1,000 in', 'up about 22%', '', 626, 72, 115, 6), (945, 'whale-alive', 'red', '$10,000 in', 'about 4× the price', '', 626, 112, 170, 8)):
    a(splash(cx, sh, sw, n, cx))
    a(N((body, head, 'square-black'), cx, foot, 5, 0))
    for d in (-56, 56): a(f'<path d="M{cx + d} {foot - 150}v52M{cx + d * 1.3} {foot - 118}v46" stroke="{INK}" stroke-width="4" stroke-linecap="round" opacity=".3"/>')
def tag(cx, y, amt, res, w):
    return (f'<rect x="{cx - w / 2}" y="{y}" width="{w}" height="98" rx="16" fill="{INK}"/>' + T(cx, y + 36, 28, amt, SUN, 700, 'middle') + T(cx, y + 80, 37, res, CREAM, 700, 'middle'))
a(tag(215, 340, '$100 in', 'up about 2%', 300))
a(tag(565, 340, '$1,000 in', 'up about 22%', 320))
a(tag(945, 340, '$10,000 in', 'about 4× the price', 410))
wave(WL, '#e8fbff', 6, .95, 0)
# the pool's contents
a(T(600, 822, 33, 'our pool, 24 dec 2026, 12:10 am pacific', CREAM, 700, 'middle'))
def coin(x, y, q, c, e, label):
    return (f'<ellipse cx="{x}" cy="{y + 7}" rx="{q}" ry="{q * .42}" fill="{e}"/><ellipse cx="{x}" cy="{y}" rx="{q}" ry="{q * .42}" fill="{c}" stroke="{e}" stroke-width="3"/>' + T(x, y + 7, 19, label, e, 700, 'middle'))
def pile(cx, base, rows, c, e, label, seed):
    q = random.Random(seed); s = []
    for k, n in enumerate(rows):
        for i in range(n): s.append(coin(cx + (i - (n - 1) / 2) * 64 + q.randint(-5, 5), base - k * 23 + q.randint(-3, 3), 35, c, e, label))
    return ''.join(s)
a(pile(285, 1108, (6, 5, 3, 2), '#c9a8ff', '#3d2580', 'SOL', 1))
a(pile(915, 1108, (6, 5, 4, 3), '#ffd45a', '#7a4a00', 'ON', 2))
a(T(285, 910, 58, '154.6 SOL', CREAM, 700, 'middle')); a(T(285, 956, 34, '(about $9,700)', '#e4d6ff', 500, 'middle'))
a(T(915, 910, 58, '128 million', CREAM, 700, 'middle')); a(T(915, 956, 34, 'office nouns', '#ffe59a', 500, 'middle'))
a(f'<circle cx="600" cy="940" r="31" fill="{CREAM}"/>' + T(600, 954, 44, '+', INK, 700, 'middle'))
for i, l in enumerate(('the price is', 'just how much', 'of each is left.')): a(T(600, 1018 + i * 36, 29, l, CREAM, 700, 'middle'))
# depth marks
for k, y in enumerate((850, 940, 1030)): a(f'<path d="M60 {y}h26M1140 {y}h-26" stroke="#fff" stroke-width="5"/>')
# the small print of the splashes
a(f'<rect x="0" y="1166" width="1200" height="334" fill="{CREAM}"/>')
a(T(600, 1208, 29, 'every trade is a splash. in a small pool it’s a big one. at $10,000', INK, 700, 'middle'))
a(T(600, 1245, 29, 'you’ve paid for most of that yourself. (all before fees.)', INK, 700, 'middle'))
a(T(600, 1282, 29, 'selling does the same thing downwards.', INK, 500, 'middle'))
# the deep pool
a(f'<rect x="40" y="1306" width="560" height="112" rx="14" fill="{INK}"/>')
a(T(64, 1348, 28, 'the same $1,000 in a', CREAM, 500)); a(T(64, 1388, 28, '$10 million pool:', CREAM, 500))
a(T(576, 1383, 62, '0.04%', SUN, 700, 'end'))
# the sign
a(f'<rect x="628" y="1306" width="532" height="112" rx="14" fill="{RED}"/><rect x="637" y="1315" width="514" height="94" rx="9" fill="none" stroke="#fff" stroke-width="3"/>')
a(T(894, 1356, 37, 'check the depth', '#fff', 700, 'middle')); a(T(894, 1397, 37, 'before you dive', '#fff', 700, 'middle'))
a(T(40, 1449, 25, 'our own coin. we made it, we hold some, it promises nothing.', INK, 500))
a(marks(W, H, INK, INK))
render(''.join(o), OUT)
