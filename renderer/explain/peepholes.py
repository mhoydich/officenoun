"""six knocks at the door.   python3 peepholes.py out.png"""
from _s2 import *
W, H = 1200, 1500; OUT = sys.argv[1]; r = random.Random(6)
INK, CREAM, SUN, DOOR = '#1c1018', '#ffeecb', '#ffb81f', '#4a1f33'
o = []; a = o.append
a('<defs><linearGradient id="br" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0b0"/><stop offset=".35" stop-color="#d9a640"/><stop offset=".65" stop-color="#8a5e1c"/><stop offset="1" stop-color="#f0cc70"/></linearGradient>'
  '<radialGradient id="lens" cx=".5" cy=".5" r=".5"><stop offset=".62" stop-color="#000" stop-opacity="0"/><stop offset=".88" stop-color="#000" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity=".7"/></radialGradient>'
  '<radialGradient id="lamp" cx=".5" cy="0" r=".9"><stop offset="0" stop-color="#fff3c4" stop-opacity=".75"/><stop offset="1" stop-color="#fff3c4" stop-opacity="0"/></radialGradient></defs>')
a(R(0, 0, W, H, DOOR))
for x in range(0, W, 7): a(R(x, 0, r.randint(1, 3), H, r.choice(['#3e182a', '#55273c']), 0, f'opacity="{r.uniform(.3, .7):.2f}"'))
def panel(x, y, w, h):
    a(R(x, y, w, h, 'none', 6, 'stroke="#2c0f1d" stroke-width="12"') + R(x + 8, y + 8, w - 16, h - 16, 'none', 4, 'stroke="#70394f" stroke-width="4"'))
panel(26, 174, 568, 1138); panel(606, 174, 568, 1138)
a(T(600, 66, 29, 'the office explains · no. 10', SUN, 700, 'middle'))
a(T(600, 152, 80, 'six knocks at the door', CREAM, 700, 'middle'))
RR = 116
def clip_board(x, y, rows=5):
    s = R(x, y, 56, 74, '#b4773f', 6, f'stroke="{INK}" stroke-width="3"') + R(x + 6, y + 10, 44, 58, '#fffaf0') + R(x + 16, y - 6, 24, 14, '#c9ccd4', 3, f'stroke="{INK}" stroke-width="2.5"')
    return s + ''.join(P(f'M{x + 12} {y + 20 + i * 10}h{30 - (i % 3) * 6}', s=INK, w=2.5) for i in range(rows))
def two_col(x, y):                                                                   # twelve blanks
    s = R(x, y, 62, 80, '#b4773f', 6, f'stroke="{INK}" stroke-width="3"') + R(x + 6, y + 10, 50, 64, '#fffaf0') + R(x + 19, y - 6, 24, 14, '#c9ccd4', 3, f'stroke="{INK}" stroke-width="2.5"')
    return s + ''.join(P(f'M{x + 11 + c * 23} {y + 20 + i * 9.6:.0f}h17', s=INK, w=2.5) for i in range(6) for c in (0, 1))
def gift(x, y):
    s = R(x, y + 16, 66, 54, '#ff5f3f', 3, f'stroke="{INK}" stroke-width="3"') + R(x - 5, y + 4, 76, 18, '#ff7a5c', 3, f'stroke="{INK}" stroke-width="3"') + R(x + 27, y + 4, 13, 66, SUN, 0, f'stroke="{INK}" stroke-width="2"')
    return s + P(f'M{x + 33} {y + 4}C{x + 4} {y - 24} {x - 4} {y + 2} {x + 33} {y + 4}C{x + 70} {y + 2} {x + 62} {y - 24} {x + 33} {y + 4}Z', SUN, INK, 3)
def coin(x, y, q=19): return C(x, y, q, SUN, f'stroke="{INK}" stroke-width="3"') + C(x, y, q * .58, 'none', f'stroke="#8a5e1c" stroke-width="2.5"')
def coins(x, y): return coin(x + 20, y + 20) + T(x + 52, y + 30, 30, '→', INK, 700, 'middle') if False else coin(x + 22, y + 12) + coin(x + 12, y + 56) + coin(x + 46, y + 48)
def hat(x, y):                                                                       # held out, upside down, for the fee
    s = P(f'M{x + 8} {y + 26}Q{x + 6} {y + 66} {x + 38} {y + 66}Q{x + 70} {y + 66} {x + 68} {y + 26}Z', '#33488f', INK, 3) + f'<ellipse cx="{x + 38}" cy="{y + 26}" rx="44" ry="11" fill="#4a62b0" stroke="{INK}" stroke-width="3"/><ellipse cx="{x + 38}" cy="{y + 26}" rx="28" ry="6" fill="{INK}"/>'
    return s + P(f'M{x + 11} {y + 48}Q{x + 38} {y + 56} {x + 65} {y + 48}', s=SUN, w=7) + coin(x + 34, y - 6, 14)
def view(i, cx, cy, wall, floor, spec, prop):
    s = f'<clipPath id="v{i}"><circle cx="{cx}" cy="{cy}" r="{RR}"/></clipPath><g clip-path="url(#v{i})">'
    s += R(cx - RR, cy - RR, 2 * RR, 2 * RR, wall)
    # a corridor bent by the lens
    s += P(f'M{cx - RR} {cy + 100}Q{cx} {cy + 30} {cx + RR} {cy + 100}V{cy + RR}H{cx - RR}Z', floor)
    for k in (-2, -1, 0, 1, 2): s += P(f'M{cx + k * 18} {cy + 66}Q{cx + k * 46} {cy + 88} {cx + k * 80} {cy + RR}', s='#000', w=2.5, ex='opacity=".25"')
    for sgn in (-1, 1):
        s += P(f'M{cx + sgn * 128} {cy - 66}Q{cx + sgn * 98} {cy - 60} {cx + sgn * 92} {cy - 46}V{cy + 66}Q{cx + sgn * 98} {cy + 76} {cx + sgn * 128} {cy + 100}', '#000', ex='opacity=".22"')
        s += C(cx + sgn * 101, cy + 4, 4, SUN)
    s += R(cx - RR, cy - RR, 2 * RR, 170, 'url(#lamp)') + P(f'M{cx - 26} {cy - RR}Q{cx} {cy - 90} {cx + 26} {cy - RR}Z', '#fff3c4', INK, 2.5)
    s += N(spec, cx - 24, cy + 82, 5, .3) + prop
    s += C(cx, cy, RR, 'url(#lens)') + P(f'M{cx - 96} {cy - 40}Q{cx - 80} {cy - 88} {cx - 30} {cy - 106}', s='#fff', w=9, ex='opacity=".35"') + '</g>'
    s = C(cx + 6, cy + 10, RR + 16, '#000', 'opacity=".4"') + C(cx, cy, RR + 16, 'url(#br)', f'stroke="{INK}" stroke-width="3"') + C(cx, cy, RR + 4, '#2a170c') + s
    for k in range(4): th = math.pi / 4 + k * math.pi / 2; x, y = cx + (RR + 10) * math.cos(th), cy + (RR + 10) * math.sin(th); s += C(x, y, 4.5, '#7a5418') + P(f'M{x - 3} {y - 2}l6 4', s='#fff0b0', w=1.5)
    return s
K = [ # wall, floor, noun, prop, what they'll say, the small print
 ('#8fb4ff', '#33488f', ('computerblue', 'cordlessphone', 'square-black'), lambda x, y: clip_board(x + 40, y - 4), ['“support here.', 'what’s your problem?”'], 'support never messages first'),
 ('#ffb0a0', '#8a3a4a', ('grayscale-7', 'lock', 'square-red'), lambda x, y: clip_board(x + 42, y - 4), ['“your wallet’s been flagged.', 'connect to verify.”'], ''),
 ('#79d3bd', '#2f6b60', ('magenta', 'smile', 'square-black'), lambda x, y: gift(x + 33, y + 8), ['“you’ve won.', 'just sign here.”'], 'signing can empty it'),
 ('#ffd98a', '#9a6a2a', ('green', 'goldcoin', 'square-blue'), lambda x, y: coins(x + 36, y + 6), ['“send one,', 'get two back.”'], ''),
 ('#cbb8ff', '#53408a', ('red', 'dictionary', 'square-black'), lambda x, y: two_col(x + 36, y - 10), ['“read me your twelve words', 'so i can fix it.”'], 'nobody ever needs them'),
 ('#ffc0cf', '#8a4a66', ('teal', 'lightning-bolt', 'square-black'), lambda x, y: hat(x + 24, y + 8), ['“we’ll make your coin', 'trend. small fee.”'], '')]
for i, (wall, floor, spec, prop, say, note) in enumerate(K):
    cx, cy = (316, 884)[i % 2], 322 + (i // 2) * 370
    a(view(i, cx, cy, wall, floor, spec, prop(cx, cy)))
    y = cy + RR + 50
    a(L(cx, y, 31, say, CREAM, 700, 1.14, an='middle'))
    if note: a(T(cx, y + 68, 27, '(' + note + ')', SUN, 500, 'middle'))
a(R(0, 1314, W, 134, '#ffeecb') + R(0, 1314, W, 7, SUN))
a(T(600, 1385, 58, 'you don’t have to open the door.', INK, 700, 'middle'))
a(T(600, 1430, 29, 'the office never messages first, and never asks for your words.', '#c92c12', 700, 'middle'))
a(serial(32, 1481, CREAM) + T(1170, 1483, 29, '@officenoun', CREAM, 700, 'end'))
render(''.join(o), OUT)
