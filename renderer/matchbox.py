"""a short walk round tezos, in matchbox labels. nobody else's art is in here, only their names.   python3 matchbox.py [key ...] [--to dir]"""
import sys, math, random
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/penny']
from crates import *
from striker import pull
WB, HB = 1600, 2000; INK, PAPR, RD, YL, CR = '#15193a', '#efe4cb', '#d2301f', '#f7b92e', '#fff3d6'
BOX = {
 'walk':   dict(bg=RD, a=YL, big='TEZOS', sub='A SHORT WALK. SIX STOPS.', n=('average contents', '7'), foot='it’s a blockchain. the artists got there first.', who=('firehydrant', 'computerblue', 'black'), side='SAFETY MATCHES'),
 'skeles': dict(bg='#1b1f45', a='#f0802a', big='SKELES', sub='RANDOMLY COMMON. BY JOHN KAREL.', n=('average contents', '37,807'), foot='halloween, 2021. five tez each.', who=('skeleton-hat', 'purple', 'black'), side='KEEP OUT OF THE SUN'),
 'froggos':dict(bg='#1f7a45', a='#ffd84a', big='FROGGOS', sub='THE TEZOS ONES.', n=('average contents', '850'), foot='january, 2022. do not strike a froggo.', who=('frog', 'red', 'black'), side='KEEP DAMP'),
 'dozen':  dict(bg='#2467ad', a='#ff8f6b', big='TEZ DOZEN', sub='BY INCA PAN AND ILEIVOIVM.', n=('average contents', '3,360'), foot='november, 2021. it’s a large dozen.', who=('egg', 'gold', 'red'), side='THIS WAY UP'),
 'wallet': dict(bg='#e7a321', a='#fff0b0', big='A WALLET', sub='KUKAI. TEMPLE. UMAMI.', n=('average contents', '24 words'), foot='they’re all free. don’t show anybody the words.', who=('wallet', 'red', 'black'), side='KEEP DRY'),
 'shops':  dict(bg='#137c7c', a='#ffcf6b', big='THE SHOPS', sub='OBJKT. TEIA. TEZOS.COM/ART.', n=('average contents', 'art'), foot='nobody minds if you’re just looking.', who=('cash-register', 'purple', 'black'), side='OPEN ALL NIGHT'),
 'ours':   dict(bg='#e8657a', a='#ffe3a1', big='NOUN TOWN', sub='EL SEGUNDO, CALIFORNIA.', n=('average contents', '1 noun'), foot='leave a tz address. it walks over by itself.', who=('wave', 'teal', 'black'), side='FREE. ONE EACH.'),
}
T = lambda x, y, s, z, fam, f, a='middle', sp=0, w=400, e='': f'<text x="{x}" y="{y}" font-family="{fam}" font-weight="{w}" font-size="{z:.1f}" fill="{f}" text-anchor="{a}" letter-spacing="{sp}" {e}>{html.escape(s, quote=False)}</text>'
def prop(k, cx, fy, a):
    """whatever's standing next to them"""
    P = lambda d, f, s=INK, w=9: f'<path d="{d}" fill="{f}" stroke="{s}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round"/>'
    if k == 'walk':       # one very large match
        x = cx + 210; return P(f'M{x-17} {fy}V{fy-330}H{x+17}V{fy}Z', '#e9c98f') + P(f'M{x} {fy-392}c46 0 40 74 0 74s-46 -74 0 -74Z', INK) + P(f'M{x} {fy-560}c18 62 96 96 72 176c-14 48 -44 62 -72 62s-60 -16 -72 -62c-12 -48 24 -66 34 -112c14 18 18 26 20 44c20 -32 26 -62 18 -108Z', YL) + P(f'M{x} {fy-452}c10 34 44 52 32 92c-6 20 -20 28 -32 28s-26 -8 -32 -28c-6 -30 26 -42 32 -92Z', RD, w=6)
    if k == 'skeles':     # a pumpkin
        x, y = cx + 215, fy - 92; return ''.join(P(f'M{x+d} {y-84}c{r} 0 {r} 172 0 172s-{r} -172 0 -172Z', '#f0802a') for d, r in ((-62, 74), (62, 74), (0, 88))) + P(f'M{x-6} {y-80}q-6 -44 26 -64l22 14q-22 18 -20 52Z', '#3f7f46') + f'<path d="M{x-62} {y-16}l26 -34 26 34ZM{x+10} {y-16}l26 -34 26 34ZM{x-66} {y+22}q66 52 132 0l-20 34 -20 -14 -20 22 -20 -22 -22 14Z" fill="{INK}"/>'
    if k == 'froggos':    # its lily pad, and a reed
        return P(f'M{cx-70} {fy-4}m-250 0a250 46 0 1 0 500 0a250 46 0 1 0 -330 -44l110 40Z', '#7cc243') + P(f'M{cx+240} {fy+10}q-14 -200 10 -330', 'none', '#7cc243', 14) + f'<rect x="{cx+226}" y="{fy-452}" width="48" height="138" rx="24" fill="#7a4a22" stroke="{INK}" stroke-width="9"/>'
    if k == 'dozen':      # most of the dozen
        o = [P(f'M{cx-352} {fy-150}H{cx+352}L{cx+318} {fy-30}H{cx-318}Z', '#cdb58a')]; o += [P(f'M{cx+x} {fy-254}c44 0 62 66 62 100c0 40 -28 56 -62 56s-62 -16 -62 -56c0 -34 18 -100 62 -100Z', '#fff6e4') for x in (-284, 142, 284)]
        return ''.join(o[1:]) + o[0] + ''.join(f'<path d="M{cx+x} {fy-144}v106" stroke="{INK}" stroke-width="7"/>' for x in (-213, -71, 71, 213))
    if k == 'wallet':     # one door, three keyholes
        x = cx + 206; return P(f'M{x-112} {fy}V{fy-420}q112 -96 224 0V{fy}Z', RD) + ''.join(f'<circle cx="{x-54}" cy="{fy-y}" r="17" fill="{INK}"/><path d="M{x-54} {fy-y}l-14 48h28Z" fill="{INK}"/>' for y in (330, 230, 130)) + f'<circle cx="{x+66}" cy="{fy-212}" r="20" fill="{YL}" stroke="{INK}" stroke-width="7"/>'
    if k == 'shops':      # an awning and a door left open
        x = cx + 206; return P(f'M{x-128} {fy}V{fy-330}H{x+128}V{fy}Z', CR) + P(f'M{x-22} {fy}V{fy-220}H{x+92}V{fy}Z', INK) + P(f'M{x-104} {fy-90}V{fy-220}H{x-44}V{fy-90}Z', YL) + ''.join(P(f'M{x-150+i*50} {fy-420}h50l6 100q-28 40 -56 0Z', RD if i % 2 else CR, w=7) for i in range(6))
    if k == 'ours':       # the water tower, near enough
        x = cx + 210; return P(f'M{x-84} {fy}L{x-50} {fy-250}M{x+84} {fy}L{x+50} {fy-250}M{x-72} {fy-90}L{x+62} {fy-168}M{x+72} {fy-90}L{x-62} {fy-168}', 'none', INK, 15) + P(f'M{x-104} {fy-250}V{fy-400}q104 -92 208 0V{fy-250}q-104 52 -208 0Z', CR) + T(x, fy - 312, 'es', 88, 'Alfa Slab One', RD)
    return ''
def box(k):
    b = BOX[k]; bg, a = b['bg'], b['a']; q = random.Random(k); o = [R(0, 0, WB, HB, PAPR)]; w, h, sx = 1130, 1640, 96; x, y = (WB - w - sx) / 2, (HB - h) / 2 - 26; cx = x + w / 2; dark = k in ('wallet',)
    lt = INK if dark else CR; rot = {'walk': -2.2, 'skeles': 1.8, 'froggos': -1.4, 'dozen': 2.1, 'wallet': -1.9, 'shops': 1.5, 'ours': -1.2}[k]; o.append(f'<g transform="rotate({rot} {WB/2} {HB/2})">')
    o += [f'<rect x="{x+22}" y="{y+30}" width="{w+sx}" height="{h}" rx="10" fill="#3b2f22" opacity=".26"/>', f'<rect x="{x}" y="{y}" width="{w+sx}" height="{h}" rx="8" fill="#5b3526"/>'] + [f'<circle cx="{q.uniform(x+w+6, x+w+sx-6):.0f}" cy="{q.uniform(y+8, y+h-8):.0f}" r="{q.uniform(2, 4.4):.1f}" fill="{q.choice(("#3d2118", "#7e503a", "#8f6047"))}"/>' for _ in range(900)] + [f'<path d="M{x+w+20+i*13} {y+520+i*22}l{34} {190}" stroke="#d9b99a" stroke-width="{4-i*.6:.1f}" opacity=".5" stroke-linecap="round"/>' for i in range(3)]
    o += [R(x, y, w, h, CR), f'<clipPath id="lab"><rect x="{x+26}" y="{y+26}" width="{w-52}" height="{h-52}"/></clipPath><g clip-path="url(#lab)">', R(x, y, w, h, bg)]
    ey = y + 850; o += [rays(cx, ey, 24, a, .34 if k != 'wallet' else .5), f'<circle cx="{cx}" cy="{ey}" r="428" fill="{a}"/>', f'<circle cx="{cx}" cy="{ey}" r="398" fill="none" stroke="{bg}" stroke-width="9"/>', '</g>']
    o += [f'<rect x="{x+50}" y="{y+50}" width="{w-100}" height="{h-100}" fill="none" stroke="{lt}" stroke-width="7"/>', f'<rect x="{x+26}" y="{y+26}" width="{w-52}" height="{h-52}" fill="none" stroke="{INK}" stroke-width="6"/>']
    z = min(300, (w - 190) / wid(b['big'], 'Alfa Slab One')); ty = y + 118 + z * .74; o += [T(cx + 9, ty + 9, b['big'], z, 'Alfa Slab One', INK if not dark else CR), T(cx, ty, b['big'], z, 'Alfa Slab One', lt)]
    o += [T(cx, ty + 78, b['sub'], min(50, (w - 170) / (wid(b['sub'], 'Oswald') + .06 * len(b['sub']))), 'Oswald', lt, sp=3)]
    # who's on it
    fy = ey + 318; o += [f'<clipPath id="em"><circle cx="{cx}" cy="{ey}" r="393"/></clipPath><g clip-path="url(#em)"><rect x="{cx-430}" y="{fy}" width="860" height="200" fill="{bg}"/></g>']; hd, bd, gl = b['who']; nz = 15.4; nx = cx - (118 if k != 'dozen' else 66) - 16 * nz
    if k == 'dozen': o += [prop(k, cx, fy, a), im(hd, bd, gl, cx - 71 - 16 * nz, fy - 32 * nz, nz)]
    else: o += [prop(k, cx, fy, a), im(hd, bd, gl, nx, fy - 32 * nz + (4 if k == 'froggos' else 0), nz)]
    # the contents
    by = y + h - 344; o += [f'<path d="M{x+92} {by}H{x+w-92}L{x+w-122} {by+92}L{x+w-92} {by+184}H{x+92}L{x+122} {by+92}Z" fill="{CR}" stroke="{INK}" stroke-width="9" stroke-linejoin="round"/>']
    l, r_ = b['n']; zr = min(148, 560 / wid(r_, 'Alfa Slab One')); wr = wid(r_, 'Alfa Slab One') * zr; wl = max(wid(s, 'Oswald') for s in l.split(' ')) * 62; gap = 34; x0 = cx - (wl + gap + wr) / 2
    o += [T(x0 + wl, by + 80, l.split(' ')[0], 62, 'Oswald', INK, 'end'), T(x0 + wl, by + 146, l.split(' ')[1], 62, 'Oswald', INK, 'end'), T(x0 + wl + gap, by + 92 + zr * .36, r_, zr, 'Alfa Slab One', RD, 'start')]
    zf = min(47, (w - 176) / wid(b['foot'], 'Oswald')); o += [T(cx, by + 262, b['foot'], zf, 'Oswald', lt, sp=.6)]
    for s_, xx, rr in ((b['side'], x + 86, -90), (b['side'], x + w - 86, 90)): o.append(T(0, 0, s_, 31, 'Oswald', lt, sp=7, e=f'transform="translate({xx+(10 if rr<0 else -10)} {ey+470 if False else ey}) rotate({rr})"'))
    o += ['</g>', T(WB - 60, HB - 46, '@officenoun', 44, 'Jost', INK, 'end', sp=-.6, w=700)]
    return svg(''.join(o), WB, HB)
if __name__ == '__main__':
    a = sys.argv[1:]; to = '/tmp/live/public/live/cards'
    if '--to' in a: i = a.index('--to'); to = a[i + 1]; del a[i:i + 2]
    ks = a or list(BOX); shoot([(box(k), WB, HB, f'/tmp/crt/match-{k}.png') for k in ks]); [pull(f'/tmp/crt/match-{k}.png', f'{to}/match-{k}.png', (1080, 1350)) for k in ks]; print(len(ks), 'boxes')
