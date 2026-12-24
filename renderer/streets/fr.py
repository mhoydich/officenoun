"""france: a belle epoque lithograph for a cafe-concert.   python3 fr.py"""
from common3 import *
fonts('berkshire-swash/400', 'ibm-plex-mono/700')
INK, CREAM, TEAL, OCHRE, BRICK, ROSE, SAGE = '#2a1c22', '#f3e6c4', '#1f5f63', '#e3a430', '#a93a2a', '#e08a72', '#8da885'
BS, M = "'Berkshire Swash'", "'IBM Plex Mono'"
def L(x, y, s, size, fill, fam="'Crimson Text'", a='middle', mx=None, wt=700): return T(x, y, s, size, fill, fam, wt, a, mx)
def fat(x, y, s, size, fill, shade, mx=None):
    o = ''.join(T(x + k * .8, y + k, s, size, shade, BS, 400, 'middle', mx, extra=f'stroke="{shade}" stroke-width="10" stroke-linejoin="round"') for k in range(12, 0, -2))
    o += T(x, y, s, size, INK, BS, 400, 'middle', mx, extra=f'stroke="{INK}" stroke-width="16" stroke-linejoin="round"')
    o += T(x, y, s, size, CREAM, BS, 400, 'middle', mx, extra=f'stroke="{CREAM}" stroke-width="7" stroke-linejoin="round"')
    return o + T(x, y, s, size, fill, BS, 400, 'middle', mx)
def curl(d, w=9, c=INK): return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round"/>'
def both(s): return s + f'<g transform="translate({W} 0) scale(-1 1)">{s}</g>'
r = random.Random(5)
o = f'<rect width="{W}" height="{H}" fill="{CREAM}"/>'
o += f'<rect x="34" y="34" width="1132" height="760" fill="{TEAL}"/>'
# the great disc behind the name, with its rays
o += '<clipPath id="sky"><rect x="34" y="34" width="1132" height="760"/></clipPath><g clip-path="url(#sky)">'
o += f'<circle cx="600" cy="300" r="330" fill="{OCHRE}"/><circle cx="600" cy="300" r="296" fill="none" stroke="{CREAM}" stroke-width="5"/>'
for i in range(31):
    a = math.pi + i * math.pi / 30; o += f'<path d="M{600 + 345 * math.cos(a):.0f} {300 + 345 * math.sin(a):.0f}L{600 + (390 + 45 * (i % 2)) * math.cos(a):.0f} {300 + (390 + 45 * (i % 2)) * math.sin(a):.0f}" stroke="{OCHRE}" stroke-width="9" stroke-linecap="round"/>' if 300 + 435 * math.sin(a) > 40 else ''
o += '</g>'
# whiplash vines in both corners
o += both(curl('M62 420C40 300 180 290 150 200C130 140 64 160 84 204C98 234 140 214 122 196', 10, SAGE) + curl('M62 330C70 170 130 90 290 76C350 72 352 130 306 130C280 130 278 104 298 102', 8, SAGE) + ''.join(f'<path d="M{x} {y}q34 -34 62 -6q-38 30 -62 6z" fill="{SAGE}" transform="rotate({a} {x} {y})"/>' for x, y, a in ((150, 204, -20), (96, 150, -70), (230, 82, 10), (64, 268, -115))))
o += fat(600, 218, 'Le Bureau', 196, BRICK, '#123c40', mx=860)
o += f'<path d="M322 252H878L856 283L878 314H322L344 283Z" fill="{INK}"/>' + L(600, 297, 'CAFÉ-CONCERT · ENTRÉE LIBRE', 36, CREAM, mx=490)
o += fat(600, 400, 'Montez donc,', 82, OCHRE, INK, mx=620) + fat(600, 486, 'il reste une chaise !', 82, OCHRE, INK, mx=900)
# the stage: boards, curtains and five of the troupe
o += f'<path d="M34 724H1166V794H34Z" fill="#8a5a32"/>' + ''.join(f'<path d="M{600 + (x - 600) * .86:.0f} 724L{x} 794" stroke="{INK}" stroke-width="3"/>' for x in range(60, 1180, 80)) + f'<path d="M34 724H1166" stroke="{INK}" stroke-width="6"/>'
cur = f'<path d="M34 34H250C160 60 190 110 120 130C170 260 120 430 175 560C205 640 130 690 190 752C120 772 80 760 34 778Z" fill="{BRICK}" stroke="{INK}" stroke-width="6"/>' + ''.join(curl(d, 6, '#7c2419') for d in ('M76 76C60 250 108 440 90 560C76 660 90 720 70 760', 'M122 82C92 190 142 340 130 520C124 640 130 700 122 748')) + f'<path d="M34 540C80 570 130 570 178 548C170 570 172 580 182 590C120 612 80 606 34 586Z" fill="{OCHRE}" stroke="{INK}" stroke-width="5"/>'
o += both(cur)
for spec, x in ((('magenta', 'flamingo', 'square-black'), 206), (('darkpink', 'wine', 'square-black'), 366), (('gold', 'piano', 'square-red'), 520), (('computerblue', 'queencrown', 'square-black'), 690), (('green', 'moon', 'square-black'), 850)):
    s = 7 if x == 520 else 6; bx = x if x != 520 else 488; bx = {206: 196, 366: 342, 520: 488, 690: 666, 850: 812}[x]
    o += f'<ellipse cx="{bx + 16 * s}" cy="{742}" rx="{9 * s}" ry="9" fill="{INK}" opacity=".35"/>' + nsvg(spec, bx, 742 - 32 * s, s)
for x in range(230, 1000, 110): o += f'<path d="M{x - 30} 794a30 30 0 0 1 60 0Z" fill="{OCHRE}" stroke="{INK}" stroke-width="5"/><circle cx="{x}" cy="783" r="7" fill="{CREAM}"/>'
o += f'<rect x="34" y="34" width="1132" height="760" fill="none" stroke="{INK}" stroke-width="7"/>'
# the plain line
o += f'<rect x="34" y="802" width="1132" height="100" fill="{INK}"/>'
o += L(600, 846, 'Ceci n’est pas une offre d’emploi.', 46, OCHRE, mx=1080) + L(600, 888, 'Ni salaire, ni entretien, rien à remplir.', 36, CREAM, mx=1080)
# the programme
o += f'<rect x="46" y="914" width="1108" height="468" fill="none" stroke="{BRICK}" stroke-width="5"/>'
o += both(curl('M46 970C46 930 70 914 108 914C132 914 134 946 112 948C98 949 94 934 106 930', 5, BRICK) + curl('M46 1326C46 1366 70 1382 108 1382C132 1382 134 1350 112 1348C98 1347 94 1362 106 1366', 5, BRICK))
def act(y, n): return f'<circle cx="112" cy="{y}" r="36" fill="{TEAL}" stroke="{INK}" stroke-width="5"/>' + L(112, y + 17, n, 50, CREAM, BS)
o += act(968, '1') + L(172, 963, 'Prenez une adresse Solana', 38, INK, a='start', mx=940) + T(172, 1008, 'phantom.com/download', 38, BRICK, M, 700)
o += act(1060, '2') + L(172, 1055, 'Prenez une adresse Tezos', 38, INK, a='start') + T(172, 1100, 'wallet.kukai.app', 38, BRICK, M, 700)
o += act(1152, '3') + L(172, 1148, 'Répondez avec l’une ou l’autre.', 38, INK, a='start', mx=940) + L(172, 1192, 'Le colis des fêtes est offert, un par personne.', 38, BRICK, a='start', mx=950)
o += L(172, 1230, 'Solana : 1 OFFICENOUN, 1 TEAMMOON, 100 TEAMOO et deux cents de dollar', 28, INK, "'Crimson Text'", a='start', mx=950) + L(172, 1262, 'Tezos : une image Office Noun', 28, INK, "'Crimson Text'", a='start')
o += act(1318, '4') + L(172, 1310, 'Aussi sur pump.fun', 38, INK, a='start') + T(172, 1356, CA, 31, INK, M, 700, mx=950)
o += L(600, 1422, 'C’est un memecoin : il ne promet rien.', 30, INK, mx=1100)
o += L(600, 1458, 'Personne au bureau ne vous demandera de mot de passe ni de mots secrets.', 30, BRICK, mx=1100)
o += L(600, 1488, '@officenoun', 24, TEAL)
im = render(o)
# stone grain, and each colour a hair out of register
f = im.astype(np.float32); rng = np.random.default_rng(3)
f[..., 2] = np.roll(f[..., 2], 1, 1)
tooth = cv2.resize(rng.normal(0, 1, (500, 400)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC); f *= 1 + tooth[..., None] * .022
save(paper(np.clip(f, 0, 255).astype(np.uint8), 4, .022))
