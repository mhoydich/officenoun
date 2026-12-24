"""turkey: a page of the corner grocer's credit book.   python3 tr.py"""
from common3 import *
fonts('caveat/500', 'caveat/700', 'oswald/600', 'oswald/400', 'ibm-plex-mono/600', 'ibm-plex-mono/700')
INK, RED, PRINT, PAPER = '#17309c', '#b92d23', '#4d5c67', '#f6f1df'
HAND, P, M = 'Caveat', 'Oswald', "'IBM Plex Mono'"
def hand(x, y, s, size, fill=INK, **k): return T(x, y, s, size, fill, HAND, 700, extra=k.pop('extra', '') + ' filter="url(#pen)"', **k)
def stroke(d, w=3.4, c=INK): return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" filter="url(#pen)"/>'
def tick(x, y): return stroke(f'M{x - 26} {y - 4}q10 8 18 22q14 -40 46 -66', 6)

r = random.Random(7)
o = '<defs><filter id="pen" filterUnits="userSpaceOnUse" x="0" y="0" width="1200" height="1500"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="2.4"/></filter></defs>'
o += f'<rect width="{W}" height="{H}" fill="#6d4426"/>'
for i in range(150):
    y = r.randint(0, H); o += f'<path d="M0 {y}C300 {y + r.randint(-14, 14)} 800 {y + r.randint(-14, 14)} {W} {y + r.randint(-10, 10)}" stroke="{r.choice(["#5a3419", "#7d5231", "#4f2d16"])}" stroke-width="{r.randint(1, 5)}" fill="none" opacity=".7"/>'
o += '<g transform="rotate(-.5 600 750)">'
o += '<rect x="40" y="44" width="1138" height="1438" rx="6" fill="#000" opacity=".3"/><rect x="26" y="26" width="1144" height="1442" rx="6" fill="#d9d1b8"/>'
o += f'<rect x="34" y="24" width="1140" height="1436" rx="5" fill="{PAPER}"/>'
o += ''.join(f'<path d="M{x} 24V1460" stroke="#a9c3d6" stroke-width="1.6"/>' for x in range(64, 1170, 34))
o += ''.join(f'<path d="M34 {y}H1174" stroke="#a9c3d6" stroke-width="1.6"/>' for y in range(58, 1456, 34))
o += f'<path d="M166 24V1460M173 24V1460" stroke="{RED}" stroke-width="1.8" opacity=".75"/>'
o += '<rect x="34" y="24" width="30" height="1436" fill="#8a7a58" opacity=".16"/>' + ''.join(f'<path d="M50 {y}v92" stroke="#efe8d2" stroke-width="5" stroke-linecap="round"/><circle cx="50" cy="{y}" r="4" fill="#57482f"/><circle cx="50" cy="{y + 92}" r="4" fill="#57482f"/>' for y in (170, 690, 1210))
o += T(196, 88, 'VERESİYE DEFTERİ', 42, PRINT, P, 600) + T(1140, 88, 'SAHİFE 24', 30, PRINT, P, 400, 'end')
o += f'<path d="M190 104H1146" stroke="{PRINT}" stroke-width="3"/>'
o += T(196, 148, 'MÜŞTERİNİN ADI:', 28, PRINT, P, 400) + hand(408, 150, 'komşu', 56)
o += hand(196, 262, 'Çaylar şirketten,', 130, mx=690)
o += hand(206, 362, 'sen de gel ofise.', 112, mx=680)
# the plain line, in the red pen
o += '<path d="M192 384H1146V452H192Z" fill="#ffe66b" opacity=".75"/>'
o += hand(212, 436, 'İş ilanı değil: maaş yok, mülakat yok, form da yok.', 60, RED, mx=910)
o += '<g fill="none" stroke="#8a4a14"><circle cx="1012" cy="248" r="118" stroke-width="9" opacity=".34"/><circle cx="1015" cy="245" r="112" stroke-width="3" opacity=".5"/><path d="M908 302a118 118 0 0 0 92 63" stroke-width="15" opacity=".3"/></g><circle cx="866" cy="352" r="7" fill="#8a4a14" opacity=".35"/>'
o += f'<path d="M190 472H1146M190 520H1146" stroke="{PRINT}" stroke-width="2.4"/><path d="M290 472V1206M900 472V1206M1056 472V1206" stroke="{PRINT}" stroke-width="2"/>'
o += T(240, 506, 'TARİH', 24, PRINT, P, 600, 'middle') + T(595, 506, 'NE ALDIN', 24, PRINT, P, 600, 'middle') + T(978, 506, 'TUTAR', 24, PRINT, P, 600, 'middle') + T(1101, 506, 'TAMAM', 24, PRINT, P, 600, 'middle')
def entry(y0, y1, title, amount='bizden'):
    s = f'<path d="M190 {y1}H1146" stroke="{PRINT}" stroke-width="1.6"/>' + hand(236, y0 + 64, '24/12', 38, a='middle') + hand(308, y0 + 56, title, 54, mx=574)
    return s + hand(978, y0 + 68, amount, 56, a='middle', mx=140) + tick(1096, y0 + 54)
def link(y, s): return T(308, y, s, 40, '#0c1c66', M, 700, mx=574)
o += entry(520, 642, '1) Solana adresi aç') + link(622, 'phantom.com/download')
o += entry(642, 764, '2) Tezos adresi aç') + link(744, 'wallet.kukai.app')
o += entry(764, 1022, '3) Adreslerden birini cevap yaz')
o += hand(308, 872, 'yılbaşı sepeti bedava, kişi başı bir tane', 46, RED, mx=574)
o += hand(308, 922, "Solana'ya: 1 OFFICENOUN + 1 TEAMMOON", 40, mx=580) + hand(308, 964, '+ 100 TEAMOO + iki sent', 40, mx=580) + hand(308, 1006, "Tezos'a: bir Office Noun resmi", 40, mx=580)
o += entry(1022, 1206, "4) pump.fun'da da varız")
o += '<g transform="rotate(.7 594 1148)"><path d="M186 1106H1020l-8 14 8 14-8 14 8 14-8 14 8 14H186l8-14-8-14 8-14-8-14 8-14Z" fill="#fffefa" stroke="#c9c3b2" stroke-width="2"/>'
o += T(603, 1138, 'PUMP.FUN ADRESİ', 24, '#333', M, 600, 'middle') + T(603, 1174, CA, 30, '#111', M, 700, 'middle', mx=790) + '<path d="M204 1114l34 6M968 1110l34-5" stroke="#8d949b" stroke-width="7" stroke-linecap="round"/></g>'
o += hand(308, 1270, 'TOPLAM:', 70) + hand(566, 1276, '0 TL', 96) + stroke('M556 1298h170M562 1312h162', 4.5)
o += hand(742, 1242, '(deftere yazma,', 40, RED) + hand(762, 1282, 'bu bizden)', 40, RED)
o += hand(196, 1368, 'Bu bir memecoin, hiçbir şey vaat etmez.', 43, mx=700)
o += hand(196, 1414, 'Ofisten kimse senden şifre ya da gizli kelime istemez.', 43, mx=700)
o += T(196, 1450, '@officenoun', 27, INK, M, 700)
def sticker(spec, x, y, s, a):
    w = 32 * s; return f'<g transform="rotate({a} {x + w / 2} {y + w / 2})"><rect x="{x - 10}" y="{y - 6}" width="{w + 20}" height="{w + 16}" rx="14" fill="#000" opacity=".18"/><rect x="{x - 14}" y="{y - 12}" width="{w + 20}" height="{w + 14}" rx="14" fill="#fff"/><rect x="{x - 4}" y="{y - 4}" width="{w}" height="{w}" fill="#cfe4ee"/>{nsvg(spec, x - 4, y - 4, s)}</g>'
o += sticker(('red', 'mug', 'square-black'), 950, 168, 5, 4)
o += sticker(('computerblue', 'calculator', 'square-red'), 932, 1256, 6, -5)
o += '</g>'
im = render(o)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); v = 1.04 - .16 * (((xx - 500) / 900) ** 2 + ((yy - 560) / 1150) ** 2)
im = np.clip(im * v[..., None], 0, 255).astype(np.uint8)
save(paper(im, 3, .03))
