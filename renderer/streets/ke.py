"""kenya: a kanga, with its border, its middle and its saying.   python3 ke.py"""
from common3 import *
fonts('oswald/700', 'ibm-plex-mono/700')
BK, RED, YEL, WHITE, TURQ, DRED = '#160d0b', '#d63a1a', '#ffc41f', '#fffaf0', '#0f8f8a', '#8e1f0e'
OS, DM, M = 'Oswald', "'DM Sans'", "'IBM Plex Mono'"
def C(x, y, s, size, fill, fam=DM, wt=700, mx=None): return T(x, y, s, size, fill, fam, wt, 'middle', mx)
def S(x, y, s, size, fill, wt=700, mx=None): return T(x, y, s, size, fill, DM, wt, 'start', mx)
def korosho(x, y, k, a, c1=YEL, c2=RED, c3=WHITE):      # the cashew nut
    d = 'M6 -50C40 -46 52 -6 34 24C16 52 -30 50 -40 20C-48 -6 -26 -24 -10 -12C2 -3 -4 12 -15 8C-14 24 10 24 18 4C28 -18 22 -40 6 -50Z'
    dots = ''.join(f'<circle cx="{48 * math.cos(t):.0f}" cy="{48 * math.sin(t) - 2:.0f}" r="4" fill="{c3}"/>' for t in (i * .42 - 1.5 for i in range(9)))
    return f'<g transform="translate({x} {y}) rotate({a}) scale({k})"><path d="{d}" fill="{c1}" stroke="{c3}" stroke-width="3"/><path d="M14 -34C34 -16 34 14 12 30C-6 42 -28 32 -30 16" fill="none" stroke="{c2}" stroke-width="6" stroke-dasharray="2 9" stroke-linecap="round"/>{dots}</g>'
def flower(x, y, r, c, core, n=8): return ''.join(f'<ellipse cx="{x}" cy="{y - r * .55:.1f}" rx="{r * .26:.1f}" ry="{r * .5:.1f}" fill="{c}" transform="rotate({i * 360 / n} {x} {y})"/>' for i in range(n)) + f'<circle cx="{x}" cy="{y}" r="{r * .3:.1f}" fill="{core}"/>'
# a whitewashed wall, a line, the cloth
o = f'<rect width="{W}" height="{H}" fill="#e9e2d2"/>'
o += '<path d="M0 46Q600 84 1200 46" stroke="#5b4a3a" stroke-width="5" fill="none"/>'
cloth = 'M30 68Q300 84 600 80Q900 84 1170 66L1176 1470Q900 1486 600 1474Q300 1464 24 1480Z'
o += f'<path d="{cloth}" transform="translate(12 12)" fill="#000" opacity=".18"/><path d="{cloth}" fill="{RED}"/>'
# pindo: the border
o += f'<rect x="52" y="104" width="1096" height="1346" fill="{BK}"/><rect x="62" y="114" width="1076" height="1326" fill="none" stroke="{YEL}" stroke-width="5" stroke-dasharray="3 13" stroke-linecap="round"/><rect x="132" y="184" width="936" height="1186" fill="{YEL}"/>'
o += f'<rect x="124" y="176" width="952" height="1202" fill="none" stroke="{WHITE}" stroke-width="6"/>'
for i in range(10):
    x = 138 + i * 102.7; o += korosho(x, 146, .56, 90 if i % 2 else -90) + korosho(x, 1408, .56, -90 if i % 2 else 90)
for i in range(11):
    y = 250 + i * 104; o += korosho(92, y, .56, 180 if i % 2 else 0) + korosho(1108, y, .56, 0 if i % 2 else 180)
for x, y in ((92, 146), (1108, 146), (92, 1408), (1108, 1408)): o += flower(x, y, 44, WHITE, RED)
# the field's little print
for j in range(29):
    for i in range(23): o += f'<circle cx="{150 + i * 41 + (j % 2) * 20}" cy="{202 + j * 41}" r="4" fill="{RED}" opacity=".55"/>'
# the middle: a medallion with three of the office
pts = ''.join(f'<circle cx="{600 + 392 * math.cos(t):.0f}" cy="{330 + 138 * math.sin(t):.0f}" r="30" fill="{TURQ}"/>' for t in (i * 2 * math.pi / 40 for i in range(40)))
o += pts + f'<ellipse cx="600" cy="330" rx="392" ry="138" fill="{TURQ}"/><ellipse cx="600" cy="330" rx="372" ry="122" fill="#a9ddd6" stroke="{BK}" stroke-width="5"/>'
for i, (spec, x) in enumerate(((('darkpink', 'pineapple', 'square-black'), 300), (('computerblue', 'mug', 'square-black'), 488), (('green', 'chilli', 'square-black'), 676))):
    o += nsvg(spec, x, 214, 7)
o += korosho(195, 236, .9, -35, RED, YEL, BK) + korosho(1005, 236, .9, 35, RED, YEL, BK) + flower(188, 434, 40, RED, BK) + flower(1012, 434, 40, RED, BK)
# the four steps
def panel(y, h): return f'<rect x="156" y="{y}" width="888" height="{h}" rx="22" fill="{WHITE}" stroke="{BK}" stroke-width="5"/>'
def num(y, n): return flower(206, y, 48, RED, BK, 10) + f'<circle cx="206" cy="{y}" r="28" fill="{BK}"/>' + C(206, y + 17, n, 48, WHITE, OS, 700)
o += panel(496, 108) + num(550, '1') + S(270, 540, 'Fungua anwani ya Solana', 37, BK, mx=750) + T(270, 588, 'phantom.com/download', 38, DRED, M, 700)
o += panel(612, 108) + num(666, '2') + S(270, 656, 'Fungua anwani ya Tezos', 37, BK) + T(270, 704, 'wallet.kukai.app', 38, DRED, M, 700)
o += panel(728, 214) + num(835, '3') + S(270, 772, 'Jibu ukiweka anwani mojawapo.', 37, BK, mx=750) + S(270, 818, 'Kifurushi cha sikukuu ni bure, kimoja kwa mtu.', 34, DRED, mx=755)
o += S(270, 872, 'Solana: 1 OFFICENOUN, 1 TEAMMOON, 100 TEAMOO, senti mbili', 27, BK, 500, mx=755) + S(270, 912, 'Tezos: picha moja ya Office Noun', 27, BK, 500)
o += panel(950, 122) + num(1011, '4') + S(270, 994, 'Tupo pia pump.fun', 37, BK) + T(270, 1044, CA, 30, BK, M, 700, mx=750)
# jina: the saying, in its box
o += f'<rect x="150" y="1086" width="900" height="200" fill="{BK}"/><rect x="160" y="1096" width="880" height="180" fill="{WHITE}" stroke="{RED}" stroke-width="7"/>'
o += C(600, 1178, 'KARIBU KITI, USIWE MGENI', 78, BK, OS, 700, mx=840)
o += C(600, 1220, 'Si kazi ya kweli: hakuna mshahara,', 33, DRED, mx=840) + C(600, 1260, 'hakuna usaili, hakuna fomu ya kujaza.', 33, DRED, mx=840)
o += f'<rect x="150" y="1292" width="900" height="74" rx="8" fill="{BK}"/>' + C(600, 1321, 'Hii ni memecoin, haiahidi chochote.  @officenoun', 25, YEL, mx=870) + C(600, 1355, 'Hakuna mtu wa ofisi atakayekuomba nenosiri wala maneno ya siri.', 25, WHITE, mx=870)
# two pegs
for x in (210, 990): o += f'<rect x="{x - 15}" y="34" width="30" height="92" rx="7" fill="#c9954f" stroke="#6e4c24" stroke-width="4"/><path d="M{x} 40V120" stroke="#6e4c24" stroke-width="3"/><rect x="{x - 19}" y="66" width="38" height="11" fill="#9aa0a6"/>'
im = render(o)
# cotton: the weave, and the folds of a cloth that hangs
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
inside = np.zeros((H, W), np.float32); cv2.fillPoly(inside, [np.int32([(30, 70), (600, 80), (1170, 68), (1176, 1470), (600, 1474), (24, 1480)])], 1)
weave = (np.sin(xx * 2.1) + np.sin(yy * 2.1)) * .018
fold = .035 * np.sin(xx / 63 + np.sin(yy / 420)) + .02 * np.sin(xx / 29 + yy / 700)
f = im.astype(np.float32) * (1 + (weave + fold) * inside)[..., None]
save(paper(np.clip(f, 0, 255).astype(np.uint8), 9, .025))
