"""lost: one ocean. a flyer on the side of a lifeguard tower, for the minute the tide's all the way out.   python3 lost.py big.png small.png"""
import sys, math, random
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/penny']
from crates import *
W4, H4 = 1600, 2000; BOARD, BLACK, WHITE = '#8fc3cf', '#17181c', '#fbf9f2'; CR = 'Comic Relief'
def tx(x, y, s, z, w=700, f=BLACK, a='start', fam=CR, e=''): return f'<text x="{x}" y="{y}" font-family="{fam}" font-weight="{w}" font-size="{z}" fill="{f}" text-anchor="{a}" {e}>{html.escape(s, quote=False)}</text>'
def photo(w, h):
    """us, with it. this morning"""
    q = random.Random(744); hz = 132
    o = [f'<linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fd0ea"/><stop offset=".7" stop-color="#fde3b8"/><stop offset="1" stop-color="#fff1d2"/></linearGradient>', f'<linearGradient id="se" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2d6fa8"/><stop offset=".55" stop-color="#1f86a8"/><stop offset="1" stop-color="#58b9b4"/></linearGradient>',
         f'<clipPath id="ph"><rect width="{w}" height="{h}"/></clipPath><g clip-path="url(#ph)">', f'<rect width="{w}" height="{hz}" fill="url(#sk)"/>', f'<rect y="{hz}" width="{w}" height="{h-hz}" fill="url(#se)"/>',
         f'<path d="M0 {hz}L0 {hz-26}Q90 {hz-52} 190 {hz-20}T360 {hz}Z" fill="#7d8fb8"/>']
    y = hz + 12
    while y < h:
        k = (y - hz) / (h - hz)
        for _ in range(int(20 - 9 * k)):
            x = q.uniform(-60, w); L = q.uniform(26, 74) * (.5 + 1.9 * k); o.append(f'<path d="M{x:.0f} {y:.0f}q{L/2:.0f} {-5-11*k:.0f} {L:.0f} 0" fill="none" stroke="{q.choice(("#ffffff", "#bfe6ea", "#164f80"))}" stroke-width="{2+5*k:.1f}" stroke-linecap="round" opacity="{.35+.5*q.random():.2f}"/>')
        y += 13 + 20 * k
    # a wave that's pleased to see you
    o += [f'<path d="M-20 {h-52}Q90 {h-176} 236 {h-206}Q372 {h-226} 420 {h-150}Q352 {h-176} 330 {h-128}Q322 {h-88} 392 {h-64}T700 {h-40}T900 {h-30}V{h+20}H-20Z" fill="#1a7596"/>', f'<path d="M-20 {h-52}Q90 {h-176} 236 {h-206}Q372 {h-226} 420 {h-150}" fill="none" stroke="#fff" stroke-width="22" stroke-linecap="round" stroke-dasharray="58 17 30 14"/>']
    for _ in range(60): a = q.random() * 6.28; r = q.uniform(8, 62); o.append(f'<circle cx="{406+r*math.cos(a):.0f}" cy="{h-160+r*.72*math.sin(a):.0f}" r="{q.uniform(4,15):.0f}" fill="#fff" opacity="{q.uniform(.6,1):.2f}"/>')
    o += [f'<path d="M-20 {h-22}' + ''.join(f'q22 -26 44 0' for _ in range(30)) + f'V{h+30}H-20Z" fill="#fff" opacity=".92"/>']
    o += [f'<rect x="{w-372}" y="{h-86}" width="400" height="110" fill="#cbb994"/><rect x="{w-372}" y="{h-86}" width="400" height="15" fill="#e7d9b7"/>'] + [f'<path d="M{w-372+i*96} {h-70}v96" stroke="#a8956d" stroke-width="5"/>' for i in range(1, 5)] + [f'<path d="M{w-396} {h-20}q26 -58 54 -30t44 6t38 -4t30 30Z" fill="#fff"/>']
    z = 9.2; o += [im('whale', 'gold', 'black', w - 330, h - 86 - 32 * z + 2, z), '</g>']
    return ''.join(o)
def flyer(w):
    q = random.Random(311); pw, ph = w - 120, 560; T0 = 1420; n = 9; tw = w / n; o = []
    # nine tabs. two people have already taken one
    edge = [f'M0 0H{w}V{T0}']; gone = {2, 5, 8}
    shape = f'M0 0H{w}V{T0}H0Z'; o += [f'<path d="{shape}" fill="#1b3f4a" opacity=".28" transform="translate(14 20)"/>']
    for i in range(n):
        if i in gone: continue
        r = {4: 3.2, 7: -2.4, 0: 1.4}.get(i, 0); o += [f'<g transform="translate({i*tw:.1f} {T0-1}) rotate({r} {tw/2:.0f} 0)"><rect x="12" y="8" width="{tw-3:.1f}" height="262" fill="#1b3f4a" opacity=".24"/><rect x="0" y="0" width="{tw:.1f}" height="262" fill="{WHITE}"/><path d="M{tw:.1f} 0V262" stroke="#b9b6ab" stroke-width="3"/><path d="M0 0V262" stroke="#b9b6ab" stroke-width="3"/>',
              f'<g transform="translate({tw*.43:.0f} 248) rotate(-90)">' + tx(0, 0, 'the ocean', 47) + tx(0, 53, 'back 9:43 pm', 38, 400) + '</g></g>']
    o += [f'<path d="{shape}" fill="{WHITE}"/>']
    for i in gone:
        x = i * tw; pts = [(x + 3 + (tw - 6) * k / 9, T0 + q.uniform(-7, 15)) for k in range(10)]; o.append('<path d="M' + f'{x+3:.0f} {T0-20}L' + 'L'.join(f'{a:.0f} {b:.0f}' for a, b in pts) + f'L{x+tw-3:.0f} {T0-20}Z" fill="{WHITE}"/>')
    o += [f'<path d="M0 {T0}H{w}" stroke="#b9b6ab" stroke-width="3" stroke-dasharray="14 10"/>']
    z = (w - 128) / (ImageFont.truetype('/tmp/crt/archivo.ttf', 200).getlength('LOST') / 200) if False else 446
    o += [tx(w / 2, 372, 'LOST', z, 400, BLACK, 'middle', 'Archivo Black', f'textLength="{w-120}" lengthAdjust="spacingAndGlyphs"')]
    o += [f'<g transform="translate(60 420)">{photo(pw, ph)}<rect width="{pw}" height="{ph}" fill="none" stroke="{BLACK}" stroke-width="7"/></g>']
    # somebody's pointed it out, in marker
    o += [tx(250, 502, 'this is it', 78, 700, '#d42a1c', 'start', CR, 'transform="rotate(-5 250 502)"'), f'<path d="M430 524C414 580 436 620 486 658" fill="none" stroke="#d42a1c" stroke-width="12" stroke-linecap="round"/><path d="M432 662L490 660L484 602" fill="none" stroke="#d42a1c" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>']
    y = 1068
    for s, z_, w_, d in (('one ocean. large, blue, a bit salty.', 65, 700, 74), ('last seen 7:44 this morning, right up by the wall.', 47.5, 400, 62), ('answers to pacific. reward: one sand dollar.', 47.5, 400, 84), ('please don’t chase it. it usually comes', 57, 700, 66), ('home by itself, around 9:43 tonight.', 57, 700, 0)):
        o.append(tx(62, y, s, z_, w_)); y += d
    return ''.join(o)
def art():
    q = random.Random(29); o = [R(0, 0, W4, H4, BOARD)]; x = -40; k = 0
    while x < W4:
        w = 224; o += [R(x, 0, w, H4, ('#93c6d2', '#8bbfcc', '#98cad5')[k % 3])]
        for _ in range(9): a = x + q.uniform(16, w - 16); y = q.uniform(-100, 1700); o.append(f'<path d="M{a:.0f} {y:.0f}q{q.uniform(-9,9):.0f} {q.uniform(90,240):.0f} 0 {q.uniform(220,460):.0f}" fill="none" stroke="#79aebc" stroke-width="{q.uniform(2,5):.1f}" opacity=".55"/>')
        o += [f'<path d="M{x} 0V{H4}" stroke="#5d95a5" stroke-width="9"/><path d="M{x+8} 0V{H4}" stroke="#b9dde4" stroke-width="4"/>'] + [f'<circle cx="{x+w/2:.0f}" cy="{yy}" r="9" fill="#5d95a5"/>' for yy in (40, 1846)]; x += w; k += 1
    # the beach, a great deal of it
    o += [f'<rect x="0" y="1806" width="{W4}" height="26" fill="#3f7b8c"/>', f'<path d="M0 1846Q220 1818 470 1838T980 1826T1330 1838T{W4} 1822V{H4}H0Z" fill="#ead2a0"/>', f'<path d="M0 1896Q300 1874 620 1894T1180 1888T{W4} 1896V{H4}H0Z" fill="#dcbf88"/>']
    for _ in range(150): o.append(f'<circle cx="{q.uniform(0,W4):.0f}" cy="{q.uniform(1852,1990):.0f}" r="{q.uniform(2,4.6):.1f}" fill="{q.choice(("#c5a56c","#f7e8c4","#b8935a"))}"/>')
    fw = 1240; o += [f'<g transform="translate(98 74) rotate(-1.3 620 800)">{flyer(fw)}']
    for tx_, ty, r in ((-40, 60, -38), (fw - 150, 6, 36)): o.append(f'<g transform="translate({tx_} {ty}) rotate({r} 100 34)"><rect width="230" height="72" fill="#f0e2b4" opacity=".86"/><path d="M0 0l7 9-7 9 7 9-7 9 7 9-7 9 7 9-7 9M230 0l-7 9 7 9-7 9 7 9-7 9 7 9-7 9 7 9" fill="none" stroke="#d9c88e" stroke-width="3"/></g>')
    o += ['</g>']
    # it put the flyer up. it's still here
    z = 12.4; nx, ny = 1176, 1926 - 32 * z; o += [f'<ellipse cx="{nx+16*z:.0f}" cy="1928" rx="176" ry="20" fill="#a8874f" opacity=".6"/>', im('whale', 'gold', 'black', nx, ny, z)]
    o += [f'<text x="60" y="1966" font-family="Jost" font-weight="700" font-size="44" fill="#13204d" letter-spacing="-.6">@officenoun</text>']
    return svg(''.join(o), W4, H4)
if __name__ == '__main__':
    shoot([(art(), W4, H4, '/tmp/crt/lost.png')]); a = cv2.imread('/tmp/crt/lost.png'); cv2.imwrite(sys.argv[1], a, [cv2.IMWRITE_PNG_COMPRESSION, 6]); cv2.imwrite(sys.argv[2], cv2.resize(a, (1080, 1350), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_PNG_COMPRESSION, 6])
