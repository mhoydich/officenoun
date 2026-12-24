"""nigeria: the painted board outside a barbing saloon.   python3 ng.py"""
from common3 import *
fonts('oswald/700', 'ibm-plex-mono/700')
BK, WHITE, RED, YEL, BLUE, SKY, GRN, PINK, CREAM = '#14100e', '#fffdf2', '#d5261d', '#ffd21c', '#1747a8', '#62c4ea', '#0f8a4a', '#f5729a', '#fff3cf'
BOW, CHA, OSW, M = "'Bowlby One'", 'Chango', 'Oswald', "'IBM Plex Mono'"
def P(x, y, s, size, fill, fam=BOW, a='middle', mx=None, line=BK, lw=None, deep=None, d=7, wt=400):
    """sign-painter letters: a dropped side, a black keyline, then the enamel"""
    lw = size * .14 if lw is None else lw; o = ''
    if deep:
        for k in range(d, 0, -1): o += T(x + k, y + k, s, size, deep, fam, wt, a, mx, extra=f'stroke="{deep}" stroke-width="{lw:.1f}" stroke-linejoin="round"')
    if lw: o += T(x, y, s, size, line, fam, wt, a, mx, extra=f'stroke="{line}" stroke-width="{lw:.1f}" stroke-linejoin="round"')
    return o + T(x, y, s, size, fill, fam, wt, a, mx)
r = random.Random(11)
def frame(x, y, w, h, fill, edge=BK, ew=7): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="10" fill="{fill}" stroke="{edge}" stroke-width="{ew}" filter="url(#brush)"/>'
o = '<defs><filter id="brush" x="-3%" y="-3%" width="106%" height="106%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="6"/><feDisplacementMap in="SourceGraphic" scale="5"/></filter></defs>'
o += f'<rect width="{W}" height="{H}" fill="{CREAM}"/>'
# the painted border: red and yellow teeth all round
o += f'<rect x="0" y="0" width="{W}" height="{H}" fill="{RED}"/>'
for x in range(0, W, 48): o += f'<path d="M{x} 0l24 30 24-30z M{x} {H}l24-30 24 30z" fill="{YEL}"/>'
for y in range(6, H - 40, 48): o += f'<path d="M0 {y}l30 24-30 24z M{W} {y}l-30 24 30 24z" fill="{YEL}"/>'
o += frame(36, 36, 1128, 1428, CREAM, BK, 8) + f'<rect x="52" y="52" width="1096" height="1396" fill="none" stroke="{BLUE}" stroke-width="6" filter="url(#brush)"/>'
# the shop
o += frame(66, 66, 1068, 108, BLUE) + P(600, 143, 'OFFICE NOUN BARBING SALOON', 56, YEL, CHA, mx=1020, deep='#06153a', d=6)
o += P(600, 300, 'COME JOIN OFFICE', 108, RED, BOW, mx=1030, line=BK, lw=16, deep=BK, d=11)
# the plain line
o += frame(78, 334, 1044, 118, YEL, BK, 6)
o += P(600, 388, 'NO BE REAL WORK O.', 52, BK, BOW, mx=1000, lw=0) + P(600, 434, 'No salary, no interview, nothing to fill.', 38, RED, OSW, mx=990, lw=0, wt=700)
# four styles
def style(x, y, bg, num, name, spec, lines, link=None):
    s = frame(x, y, 522, 388 if link else 366, bg)
    s += f'<circle cx="{x + 261}" cy="{y + 118}" r="106" fill="{WHITE}" stroke="{BK}" stroke-width="6" filter="url(#brush)"/>' + nsvg(spec, x + 165, y + 20, 6)
    s += f'<circle cx="{x + 66}" cy="{y + 66}" r="46" fill="{RED}" stroke="{WHITE}" stroke-width="7"/>' + P(x + 66, y + 88, num, 60, WHITE, BOW, lw=8)
    s += P(x + 261, y + 260, name, 40, YEL, CHA, mx=490, deep=BK, d=5)
    for i, l in enumerate(lines): s += P(x + 261, y + 302 + i * 36, l, 30, WHITE, OSW, mx=494, lw=6, wt=700)
    if link: s += f'<rect x="{x + 20}" y="{y + 327}" width="482" height="49" rx="8" fill="{WHITE}" stroke="{BK}" stroke-width="4"/>' + T(x + 261, y + 362, link, 32, BK, M, 700, 'middle', mx=466)
    return s
o += style(72, 466, GRN, '1', 'SOLANA CUT', ('teal', 'pineapple', 'square-black'), ['Get Solana address'], 'phantom.com/download')
o += style(606, 466, BLUE, '2', 'TEZOS LOW', ('redpinkish', 'hair', 'square-blue'), ['Get Tezos address'], 'wallet.kukai.app')
o += style(72, 862, '#c4245f', '3', 'HOLIDAY SPECIAL', ('gold', 'cotton-candy', 'square-black'), ['Reply with either address.', 'Holiday bundle na free, one each.'])
o += style(606, 862, '#5b2a8c', '4', 'PUMP.FUN FADE', ('computerblue', 'mushroom', 'square-red'), ['We dey pump.fun too.', 'Full address dey below.'])
# what's in the bundle, and the address
o += frame(72, 1240, 1056, 54, WHITE, BK, 4) + T(600, 1277, 'SOLANA: 1 OFFICENOUN, 1 TEAMMOON, 100 TEAMOO, 2 CENTS  •  TEZOS: 1 OFFICE NOUN PICTURE', 27, BK, OSW, 700, 'middle', mx=1028)
o += frame(72, 1306, 1056, 56, BK, BK, 3) + T(600, 1345, CA, 34, YEL, M, 700, 'middle', mx=1020)
o += T(600, 1394, 'Na memecoin, e no promise anything.  •  NO CREDIT: everything na free.', 28, BLUE, OSW, 700, 'middle', mx=1070)
o += T(600, 1430, 'Nobody for office go ask you for password or secret words.  @officenoun', 28, RED, OSW, 700, 'middle', mx=1070)
im = render(o)
# sun, rain and rust
rng = np.random.default_rng(8); f = im.astype(np.float32)
blot = cv2.resize(rng.normal(0, 1, (38, 30)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC); f *= 1 + blot[..., None] * .025
streak = cv2.resize(rng.normal(0, 1, (8, 220)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC); f *= 1 + streak[..., None] * .018
for x, y in ((20, 20), (1180, 20), (20, 1480), (1180, 1480)):
    cv2.circle(im := f, (x, y), 9, (20, 40, 70), -1, cv2.LINE_AA); cv2.circle(f, (x - 2, y - 2), 3, (150, 160, 170), -1, cv2.LINE_AA)
save(paper(np.clip(f, 0, 255).astype(np.uint8), 8, .03))
