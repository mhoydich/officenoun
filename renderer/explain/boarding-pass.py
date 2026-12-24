"""how to read a transaction, as a boarding pass.   python3 boarding-pass.py out.png"""
import random
from _x import *
W, H = 1200, 1500; OUT = sys.argv[1]; r = random.Random(55)
INK, PAPER, BLUE, SOFT, RED, SUN, GREEN, NAVY = '#14214a', '#fdf9ee', '#33488f', '#5d6685', '#c92c12', '#ffb81f', '#12805a', '#0b1533'
o = []; a = o.append
a('<defs><linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1533"/><stop offset=".55" stop-color="#26356e"/><stop offset="1" stop-color="#e0765a"/></linearGradient></defs>')
a(f'<rect width="{W}" height="{H}" fill="url(#dusk)"/>')
for _ in range(90): a(f'<circle cx="{r.randint(0, W)}" cy="{r.randint(0, 420)}" r="{r.uniform(1, 2.6):.1f}" fill="#fff" opacity="{r.uniform(.2, .7):.2f}"/>')
a(T(40, 56, 26, 'the office explains · no. 6', SUN, 700))
a(T(600, 144, 76, 'how to read a transaction', '#ffeecb', 700, 'middle', ex='letter-spacing="-1.5"'))
a(T(600, 196, 31, 'think boarding pass. this one’s real:', '#cdd9ff', 500, 'middle'))
a(T(600, 236, 31, 'the night our coin paid for its own ad.', '#cdd9ff', 500, 'middle'))
# the ticket, torn along its stub
X, Y, TW, CUT, END = 40, 268, 1120, 1178, 1356
shape = f'M{X + 26} {Y}H{X + TW - 26}Q{X + TW} {Y} {X + TW} {Y + 26}V{CUT - 26}a26 26 0 0 0 0 52V{END - 26}Q{X + TW} {END} {X + TW - 26} {END}H{X + 26}Q{X} {END} {X} {END - 26}V{CUT + 26}a26 26 0 0 0 0 -52V{Y + 26}Q{X} {Y} {X + 26} {Y}Z'
a(f'<path d="{shape}" transform="translate(8 14)" fill="#050a1c" opacity=".4"/><path d="{shape}" fill="{PAPER}"/><clipPath id="tk"><path d="{shape}"/></clipPath>')
a(f'<g clip-path="url(#tk)"><rect x="{X}" y="{Y}" width="{TW}" height="86" fill="{RED}"/></g>')
a(T(76, Y + 57, 34, 'BOARDING PASS', '#fff', 700, ex='letter-spacing="5"'))
a(T(1124, Y + 56, 30, 'airline:', '#ffd7cc', 500, 'end', ex='transform="translate(-156 0)"')); a(T(1124, Y + 58, 46, 'solana', '#fff', 700, 'end'))
a(f'<path d="M{X + 26} {CUT}H{X + TW - 26}" stroke="#b7ac8e" stroke-width="4" stroke-dasharray="3 14" stroke-linecap="round"/>')
def rule(y): a(f'<path d="M76 {y}H1124" stroke="#ddd3b8" stroke-width="3"/>')
def lab(x, y, name, means=''): a(T(x, y, 30, name, RED, 700) + (f'<tspan/>' if False else ''))  ;  a(T(x, y + 33, 26, means, SOFT, 500)) if means else None
def val(x, y, t, z=44, fill=INK): a(T(x, y, z, t, fill, 700, 'start', MONO))
# passenger
a(f'<rect x="58" y="370" width="1084" height="130" rx="18" fill="#fff0bd" stroke="{SUN}" stroke-width="5"/>')
lab(82, 414, 'passenger', '(the signer)')
a(T(330, 424, 40, 'whoever pressed the button.', INK, 700)); a(T(330, 473, 34, 'look at this one first.', RED, 700))
# flight number
lab(76, 550, 'flight number', '(the signature)'); val(330, 560, '55hb2nUB…CVyuFxx', 52); a(T(330, 599, 27, 'it’s how you look it up.', SOFT, 500))
rule(624)
# from and to
lab(76, 668, 'from'); val(76, 724, '4MwB…vReh', 50); a(T(76, 766, 28, 'our wallet', SOFT, 500))
lab(660, 668, 'to'); val(660, 724, '23vE…j5ft', 50); a(T(660, 766, 28, 'who DexScreener’s checkout', SOFT, 500)); a(T(660, 800, 28, 'asked us to pay', SOFT, 500))
a(f'<g transform="translate(520 710)"><path d="M-60 0H20" stroke="{BLUE}" stroke-width="7" stroke-linecap="round" stroke-dasharray="4 16"/><path d="M36 -8L62 -10L44 -40L56 -40L90 -10L116 -8Q128 0 116 8L90 10L56 40L44 40L62 10L36 8L24 22L16 22L22 0L16 -22L24 -22Z" fill="{BLUE}" transform="translate(-6 0) scale(.82)"/></g>')
rule(822)
# carrying and fare
lab(76, 866, 'carrying'); val(76, 926, '299 USDC', 56)
lab(660, 866, 'fare'); a(T(744, 866, 26, '(the network’s fee)', SOFT, 500)); val(660, 922, '0.0000856 SOL', 44); a(T(660, 960, 28, 'about half a cent', SOFT, 500))
rule(982)
# gate and time
lab(76, 1024, 'gate'); a(T(158, 1024, 26, '(the slot)', SOFT, 500)); val(76, 1078, '485,298,163', 42)
lab(470, 1024, 'departed'); val(470, 1074, '23 dec 2026', 36); val(470, 1118, '10:27:20 pm', 36); a(T(470, 1152, 26, 'pacific', SOFT, 500))
lab(846, 1024, 'status')
a(f'<g transform="rotate(-6 984 1080)"><rect x="844" y="1040" width="280" height="84" rx="14" fill="none" stroke="{GREEN}" stroke-width="8"/>' + T(984, 1100, 56, 'success', GREEN, 700, 'middle') + '</g>')
a(T(1124, 1164, 27, 'which means landed.', GREEN, 700, 'end'))
# the stub
a(T(76, 1224, 31, '“failed” means it never left.', RED, 700)); a(T(76, 1260, 31, 'and it still charges the fare.', RED, 700))
x = 800
while x < 1110:
    w = r.choice((3, 5, 8, 11)); a(f'<rect x="{x}" y="1200" width="{w}" height="66" fill="{INK}"/>'); x += w + r.choice((4, 6, 9))
a(f'<path d="M76 1282H1124" stroke="#ddd3b8" stroke-width="3"/>')
a(T(600, 1314, 28, 'anybody can look up anybody’s, forever. paste a wallet', INK, 700, 'middle'))
a(T(600, 1346, 28, 'or a flight number into solscan.io', INK, 700, 'middle'))
# below the ticket
a(T(40, 1406, 26, 'our own coin. we made it, we hold some,', '#fff6e4', 700)); a(T(40, 1440, 26, 'it promises nothing.', '#fff6e4', 700))
a(N(('red', 'plane', 'square-black'), 750, 1490, 4, .3))
a(T(40, 1476, 17, 'serial no. ' + CA, '#fff6e4', 500, 'start', MONO)); a(T(1160, 1476, 30, '@officenoun', '#fff', 700, 'end'))
render(''.join(o), OUT)
