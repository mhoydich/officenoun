"""ninety-nine dollars a swing. a fairground poster for one ad, with other people's results on the board.   python3 striker.py out.png [our number, or: dollars before, dollars after, price change]"""
import sys
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/penny']
from crates import *
W2, H2 = 1600, 2000; RED2 = '#c8291c'; BLU = '#1d3557'; PAP = '#f3e6c4'; YEL = '#f2b632'
def t(x, y, s, z, fam='Ultra', f=BLU, a='middle', sp=0, w=400, e=''): return f'<text x="{x}" y="{y}" font-family="{fam}" font-weight="{w}" font-size="{z}" fill="{f}" text-anchor="{a}" letter-spacing="{sp}" {e}>{html.escape(s, quote=False)}</text>'
def fit(s, fam, w, zmax): return min(zmax, w / wid(s, fam))
def star(x, y, r, c): return f'<path d="M' + 'L'.join(f'{x + (r if i % 2 == 0 else r * .42) * math.sin(i * math.pi / 5):.1f} {y - (r if i % 2 == 0 else r * .42) * math.cos(i * math.pi / 5):.1f}' for i in range(10)) + f'Z" fill="{c}"/>'
def bulb(x, y, on=True): return f'<circle cx="{x}" cy="{y}" r="11" fill="{"#ffe9a0" if on else "#c89b3c"}" stroke="{BLU}" stroke-width="4"/>'
def board(ours=None):
    o = [R(0, 0, W2, H2, PAP), f'<rect x="38" y="38" width="{W2-76}" height="{H2-76}" fill="none" stroke="{RED2}" stroke-width="16"/>', f'<rect x="64" y="64" width="{W2-128}" height="{H2-128}" fill="none" stroke="{BLU}" stroke-width="5"/>']
    o += [t(800, 150, 'THE COIN BOUGHT ITS OWN AD', 62, 'Oswald', RED2, sp=9), t(800, 352, '$99 a swing', fit('$99 a swing', 'Ultra', 1330, 230), 'Ultra', BLU)]
    o += [R(110, 424, 1380, 8, RED2), R(110, 440, 1380, 3, BLU)]
    # the machine. 1.00 on the scale is "the same as the hour before"
    X, T_, B_ = 400, 690, 1610; val = lambda v: B_ - 60 - v * (B_ - T_ - 200) / 1.25
    o += [f'<path d="M{X-128} {B_+44}L{X-96} {T_-20}H{X+96}L{X+128} {B_+44}Z" fill="{BLU}" transform="translate(16 14)" opacity=".28"/>', f'<path d="M{X-128} {B_+44}L{X-96} {T_-20}H{X+96}L{X+128} {B_+44}Z" fill="{RED2}" stroke="{BLU}" stroke-width="10"/>', f'<path d="M{X-34} {B_}L{X-26} {T_+30}H{X+26}L{X+34} {B_}Z" fill="#fff8e2" stroke="{BLU}" stroke-width="6"/>']
    for i in range(11):
        k = i / 10; y = B_ - 10 - k * (B_ - T_ - 30); hw = 128 - 32 * (B_ + 44 - y) / (B_ + 64 - T_) - 22; o += [bulb(X - hw, y, i % 2 == 0), bulb(X + hw, y, i % 2 == 1)]
    # the bell
    o += [f'<path d="M{X-92} {T_-34}q0 -118 92 -118t92 118Z" fill="{YEL}" stroke="{BLU}" stroke-width="10"/>', R(X - 112, T_ - 40, 224, 22, BLU), f'<circle cx="{X}" cy="{T_-160}" r="16" fill="{BLU}"/>', t(X, T_ - 62, 'DING', 46, 'Alfa Slab One', BLU)]
    def tick(v, ly, big, small, c):
        y = val(v); return ''.join([f'<path d="M{X+40} {y}L{X+190} {ly}H{X+240}" fill="none" stroke="{PAP}" stroke-width="22" stroke-linejoin="round"/>', f'<path d="M{X+40} {y}L{X+190} {ly}H{X+240}" fill="none" stroke="{c}" stroke-width="9" stroke-linejoin="round"/>', f'<path d="M{X-4} {y}l46 -24v48Z" fill="{c}"/>', t(X + 262, ly + 42, big, 118, 'Alfa Slab One', c, 'start'), t(X + 562, ly - 6, small[0], 50, 'Oswald', c, 'start', sp=.5), t(X + 562, ly + 50, small[1], 50, 'Oswald', c, 'start', sp=.5)])
    L = [(1.0, '1.00', ('the same as', 'the hour before'), BLU), (.82, '0.82', ('coins that', 'didn’t buy an ad'), BLU), (.70, '0.70', ('coins that bought', 'this same ad'), RED2)]
    if ours is not None: L.append((ours, f'{ours:.2f}', ('ours, from 12:38 to', '1:38, december 23'), '#0f7a5a'))
    o += [tick(v, 790 + 170 * i, b_, sm, c) for i, (v, b_, sm, c) in enumerate(sorted(L, key=lambda q: -q[0]))]
    # the base and the weight
    o += [f'<rect x="{X-196}" y="{B_+40}" width="392" height="58" rx="10" fill="{BLU}"/>', f'<ellipse cx="{X}" cy="{B_+38}" rx="70" ry="18" fill="{YEL}" stroke="{BLU}" stroke-width="7"/>']
    py = val(0.03) if ours is None else val(ours); o += [f'<rect x="{X-44}" y="{py-22}" width="88" height="44" rx="12" fill="{YEL}" stroke="{BLU}" stroke-width="8"/>']
    if ours is None:
        o += [f'<path d="M{X+60} {val(.03)}C{X+150} {val(.03)-4} {X+150} 1300 {X+240} 1300" fill="none" stroke="{BLU}" stroke-width="8" stroke-dasharray="3 17" stroke-linecap="round"/>', t(X + 262, 1342, 'ours', 118, 'Alfa Slab One', BLU, 'start'), t(X + 560, 1294, 'went up at 12:38 pm.', 50, 'Oswald', BLU, 'start', sp=.5), t(X + 560, 1350, 'we mark it here at 1:38.', 50, 'Oswald', BLU, 'start', sp=.5)]
    # somebody who's paid
    z = 9.6; nx, ny = 1290 - 16 * z, B_ + 98 - 32 * z; o += [im('fax-machine', 'computerblue', 'red', nx, ny, z)]
    o += [f'<g transform="translate({nx-92} {B_+98})"><g transform="rotate(16)"><rect x="-11" y="-300" width="22" height="250" rx="8" fill="#a86f34" stroke="{BLU}" stroke-width="7"/></g><g transform="rotate(16) translate(0 -52)"><rect x="-84" y="-46" width="168" height="94" rx="15" fill="{RED2}" stroke="{BLU}" stroke-width="9"/><rect x="-98" y="-36" width="26" height="74" rx="6" fill="{YEL}" stroke="{BLU}" stroke-width="7"/><rect x="72" y="-36" width="26" height="74" rx="6" fill="{YEL}" stroke="{BLU}" stroke-width="7"/></g></g>']
    o += [star(150, 520, 34, RED2), star(150, 616, 22, BLU), star(1450, 520, 34, RED2), star(1450, 616, 22, BLU)]
    o += [t(X + 262, 560, 'how much trading is there,', 58, 'Oswald', BLU, 'start', sp=.6), t(X + 262, 630, 'an hour after the ad goes up?', 58, 'Oswald', BLU, 'start', sp=.6)] if ours is None else [t(X + 262, 560, 'an hour after ours went up,', 58, 'Oswald', BLU, 'start', sp=.6), t(X + 262, 630, 'here’s where it landed.', 58, 'Oswald', BLU, 'start', sp=.6)]
    o += [R(110, 1736, 1380, 3, BLU), R(110, 1746, 1380, 8, RED2)]
    o += [t(800, 1806, '51 ads like ours on 22 coins, and coins like them that didn’t buy one. the middle result of each.', 35, 'Jost', BLU, w=500, sp=-.4), t(800, 1852, 'the two are too close to call. measured december 23, 2026, from public records.', 35, 'Jost', BLU, w=500, sp=-.4)]
    o += [t(112, 1914, 'we made the coin and we hold it. it promises nothing.', 35, 'Jost', RED2, 'start', w=700, sp=-.4), t(1488, 1914, '@officenoun', 40, 'Jost', RED2, 'end', w=700, sp=-.6)]
    return svg(''.join(o), W2, H2)
def rang(before, after, price, need=11000):
    """the result, when the number is far too big for the machine"""
    r = after / before; o = [R(0, 0, W2, H2, PAP), f'<rect x="38" y="38" width="{W2-76}" height="{H2-76}" fill="none" stroke="{RED2}" stroke-width="16"/>', f'<rect x="64" y="64" width="{W2-128}" height="{H2-128}" fill="none" stroke="{BLU}" stroke-width="5"/>']
    X, T_, B_ = 345, 640, 1610; val = lambda v: B_ - 70 - v * (B_ - T_ - 90) / r
    # rays off the bell, then the machine
    o += [f'<g transform="translate({X} {T_-90})">' + ''.join(f'<path d="M0 0L{math.sin(a - .05) * L:.0f} {-math.cos(a - .05) * L:.0f}L{math.sin(a + .05) * L:.0f} {-math.cos(a + .05) * L:.0f}Z" fill="{YEL}"/>' for a, L in [((i - 8) * .196, 262 if i % 2 else 224) for i in range(17)]) + f'<circle r="140" fill="{PAP}"/></g>']
    o += [f'<path d="M{X-128} {B_+44}L{X-96} {T_-20}H{X+96}L{X+128} {B_+44}Z" fill="{BLU}" transform="translate(16 14)" opacity=".28"/>', f'<path d="M{X-128} {B_+44}L{X-96} {T_-20}H{X+96}L{X+128} {B_+44}Z" fill="{RED2}" stroke="{BLU}" stroke-width="10"/>', f'<path d="M{X-34} {B_}L{X-26} {T_-20}H{X+26}L{X+34} {B_}Z" fill="#fff8e2" stroke="{BLU}" stroke-width="6"/>']
    for i in range(12):
        k = i / 11; y = B_ - 10 - k * (B_ - T_ - 40); hw = 128 - 32 * (B_ + 44 - y) / (B_ + 64 - T_) - 22; o += [bulb(X - hw, y), bulb(X + hw, y)]
    # the bell, tipped, and the weight on its way out
    o += [f'<g transform="rotate(-9 {X} {T_-34})"><path d="M{X-104} {T_-34}q0 -132 104 -132t104 132Z" fill="{YEL}" stroke="{BLU}" stroke-width="10"/>', R(X - 126, T_ - 42, 252, 26, BLU), t(X, T_ - 62, 'DING', 56, 'Alfa Slab One', BLU), '</g>']
    o += [f'<path d="M{X+8} {T_-212}L{X+26} 262" stroke="{BLU}" stroke-width="10" stroke-dasharray="4 24" stroke-linecap="round"/>', f'<g transform="translate({X+34} 196) rotate(17)"><rect x="-58" y="-29" width="116" height="58" rx="15" fill="{YEL}" stroke="{BLU}" stroke-width="10"/></g>'] + [f'<path d="M{X+34+dx} {262+dy}v44" stroke="{BLU}" stroke-width="8" stroke-linecap="round"/>' for dx, dy in ((-46, 2), (52, 22))]
    # what it did
    L = 640; WW = 1490 - L
    o += [t(L, 158, 'THE COIN BOUGHT ITS OWN AD', 58, 'Oswald', RED2, 'start', sp=5.5), t(L - 6, 372, 'it rang.', fit('it rang.', 'Ultra', WW, 236), 'Ultra', BLU, 'start'), R(L, 424, WW, 8, RED2), R(L, 440, WW, 3, BLU)]
    o += [t(L, 510, 'trading in the hour before', 48, 'Oswald', BLU, 'start', sp=.5), t(L - 4, 654, f'${before:,.0f}', 122, 'Alfa Slab One', BLU, 'start'), t(L, 734, 'and in the hour after', 48, 'Oswald', BLU, 'start', sp=.5), t(L - 6, 938, f'${after:,.0f}', fit(f'${after:,.0f}', 'Alfa Slab One', WW, 196), 'Alfa Slab One', RED2, 'start')]
    o += [t(L, 1016, f'{r:.1f} times as much. the price slipped {abs(price):.0f}%.', fit('3.4 times as much. the price slipped 8%.', 'Oswald', WW, 54), 'Oswald', BLU, 'start'), R(L, 1044, WW, 3, BLU)]
    # the ones that stayed on the machine
    for i, (v, b_, sm, c) in enumerate([(1.0, '1.0', ('the same as', 'the hour before'), BLU), (.82, '0.8', ('coins that didn’t', 'buy an ad'), BLU), (.70, '0.7', ('coins that bought', 'this same ad'), RED2)]):
        y, ly = val(v), 1130 + 142 * i; q = f'M{X+44} {y}L{L-130} {ly}H{L-26}'
        o += [f'<path d="{q}" fill="none" stroke="{PAP}" stroke-width="20" stroke-linejoin="round"/>', f'<path d="{q}" fill="none" stroke="{c}" stroke-width="8" stroke-linejoin="round"/>', f'<path d="M{X} {y}l46 -22v44Z" fill="{c}"/>', t(L, ly + 38, b_, 104, 'Alfa Slab One', c, 'start'), t(L + 200, ly - 6, sm[0], 44, 'Oswald', c, 'start', sp=.4), t(L + 200, ly + 46, sm[1], 44, 'Oswald', c, 'start', sp=.4)]
    o += [f'<rect x="{X-196}" y="{B_+40}" width="392" height="58" rx="10" fill="{BLU}"/>', f'<ellipse cx="{X}" cy="{B_+38}" rx="70" ry="18" fill="{YEL}" stroke="{BLU}" stroke-width="7"/>']
    z = 9.6; nx, ny = 1330 - 16 * z, B_ + 98 - 32 * z; o += [im('fax-machine', 'computerblue', 'red', nx, ny, z)]
    o += [f'<g transform="translate({nx-92} {B_+98})"><g transform="rotate(16)"><rect x="-11" y="-190" width="22" height="150" rx="8" fill="#a86f34" stroke="{BLU}" stroke-width="7"/></g><g transform="rotate(16) translate(0 -52)"><rect x="-84" y="-46" width="168" height="94" rx="15" fill="{RED2}" stroke="{BLU}" stroke-width="9"/><rect x="-98" y="-36" width="26" height="74" rx="6" fill="{YEL}" stroke="{BLU}" stroke-width="7"/><rect x="72" y="-36" width="26" height="74" rx="6" fill="{YEL}" stroke="{BLU}" stroke-width="7"/></g></g>']
    o += [R(110, 1736, 1380, 3, BLU), R(110, 1746, 1380, 8, RED2)]
    A = f'one swing isn’t a study. the other two numbers are, from 51 ads like ours on 22 coins.'; B = f'to pay for itself it has to bring in about ${need:,} of extra trading. so far: about ${round((after - before) / 100) * 100:,.0f}.'
    o += [t(800, 1806, A, 34.5, 'Jost', BLU, w=500), t(800, 1854, B, 34.5, 'Jost', BLU, w=500)]
    o += [t(112, 1914, 'we made the coin and we hold it. it promises nothing.', 35, 'Jost', RED2, 'start', w=700, sp=-.4), t(1488, 1914, '@officenoun', 40, 'Jost', RED2, 'end', w=700, sp=-.6)]
    return svg(''.join(o), W2, H2)
def pull(src, dst, size=(1080, 1350)):
    """one pull off the letterpress: tooth, a little salt in the big type, inks a hair apart"""
    a = cv2.imread(src); h, w = a.shape[:2]; q = np.random.default_rng(11)
    f = lambda s, k: cv2.GaussianBlur(cv2.resize(q.normal(0, 1, (h // s, w // s)).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC), (0, 0), k)
    n = f(1, .8) * 1.0 + f(5, 3) * 1.6; b, g, r = cv2.split(a); M = lambda c, x, y: cv2.warpAffine(c, np.float32([[1, 0, x], [0, 1, y]]), (w, h), borderMode=cv2.BORDER_REPLICATE)
    a = cv2.merge([M(b, 1.2, .8), g, M(r, -1.0, -.7)]); pap = np.full_like(a, (196, 230, 243)); m = np.clip((n - 1.15) * 170, 0, 150).astype(np.uint8); m3 = cv2.merge([m] * 3)
    a = cv2.add(cv2.multiply(a, 255 - m3, scale=1 / 255), cv2.multiply(pap, m3, scale=1 / 255)); t8 = np.clip(128 + n * 6 + f(70, 35) * 14, 0, 255).astype(np.uint8); a = cv2.addWeighted(a, 1, cv2.merge([t8] * 3), .32, -.32 * 128)
    cv2.imwrite(dst, cv2.resize(a, size, interpolation=cv2.INTER_AREA), [cv2.IMWRITE_PNG_COMPRESSION, 6])
if __name__ == '__main__':
    n = [float(x) for x in sys.argv[2:]]; shoot([(rang(*n) if len(n) > 1 else board(n[0] if n else None), W2, H2, '/tmp/crt/striker.png')]); pull('/tmp/crt/striker.png', sys.argv[1])
